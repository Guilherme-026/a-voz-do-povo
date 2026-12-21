import {
  EscalationStep,
  MunicipalityCatalogItem,
  ProtocolTracking,
  ReminderStatus,
  SignalStatus,
  SlaEvaluation,
  TerritorialSignal
} from '../types/domain';

export const ALLOWED_STATUS_TRANSITIONS: Record<SignalStatus, SignalStatus[]> = {
  SINALIZADO: ['CONSOLIDADO', 'COMPETENCIA_MAPEADA', 'ACAO_REGISTRADA', 'RESOLVIDO'],
  CONSOLIDADO: ['COMPETENCIA_MAPEADA', 'PRAZO_VENCIDO', 'ACAO_REGISTRADA', 'RESOLVIDO'],
  COMPETENCIA_MAPEADA: ['PRAZO_VENCIDO', 'ESCALONAVEL', 'ACAO_REGISTRADA', 'RESOLVIDO'],
  PRAZO_VENCIDO: ['ESCALONAVEL', 'ACAO_REGISTRADA', 'RESOLVIDO'],
  ESCALONAVEL: ['ACAO_REGISTRADA', 'RESOLVIDO'],
  ACAO_REGISTRADA: ['RESOLVIDO', 'ESCALONAVEL'],
  RESOLVIDO: []
};

export function isTransitionAllowed(from: SignalStatus, to: SignalStatus): boolean {
  if (from === to) return true;
  return ALLOWED_STATUS_TRANSITIONS[from].includes(to);
}

const HONESTY_NOTICE =
  'Portais públicos (156, PM, Ouvidoria, Câmara) não fornecem integração automática de andamento. Este painel funciona como um lembrete real baseado no que moradores ou portais confirmam ter protocolado.';

export function evaluateSlaAndEscalation(
  signal: Pick<
    TerritorialSignal,
    'status' | 'createdAt' | 'resolvedAt' | 'corroborationCount' | 'dePara' | 'protocolTracking' | 'postType'
  >,
  municipality: MunicipalityCatalogItem,
  referenceNow: Date = new Date()
): SlaEvaluation {
  const created = new Date(signal.createdAt);
  const endRef = signal.resolvedAt ? new Date(signal.resolvedAt) : referenceNow;
  const diffMs = Math.max(0, endRef.getTime() - created.getTime());
  const daysOpen = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  const slaDays = signal.dePara.defaultSlaDays;
  const isResolved = signal.status === 'RESOLVIDO';
  const isInformationalOnly = signal.postType === 'NOTICIA_PORTAL' && !isResolved;

  const tracking: ProtocolTracking = signal.protocolTracking ?? {
    confirmedStage: 0,
    lastConfirmedAt: null,
    lastConfirmedChannel: null,
    lastConfirmedNote: null,
    externalProtocolCode: null
  };

  const confirmedStage = tracking.confirmedStage;

  // Real elapsed days since the last CONFIRMED protocol (never pretends a step happened automatically!)
  let daysSinceLastProtocol: number | null = null;
  if (tracking.lastConfirmedAt) {
    const confirmedDate = new Date(tracking.lastConfirmedAt);
    const protDiffMs = Math.max(0, endRef.getTime() - confirmedDate.getTime());
    daysSinceLastProtocol = Math.floor(protDiffMs / (1000 * 60 * 60 * 24));
  }

  const activeClockDays = daysSinceLastProtocol ?? 0;
  const hasConfirmedProtocol = confirmedStage >= 1;
  const isOverdue = !isResolved && !isInformationalOnly && hasConfirmedProtocol && activeClockDays >= slaDays;
  const overdueDays = isOverdue ? Math.max(0, activeClockDays - slaDays) : 0;
  const daysRemaining = isResolved || !hasConfirmedProtocol ? slaDays : Math.max(0, slaDays - activeClockDays);

  const ch = municipality.officialChannels;

  const level1Channel =
    signal.dePara.primarySphere === 'MUNICIPIO'
      ? ch.prefeituraZeladoria
      : signal.dePara.primarySphere === 'ESTADO'
        ? ch.policiaMilitar
        : ch.guardaMunicipal;

  const level2Channel =
    signal.dePara.primarySphere === 'MUNICIPIO' ? ch.ouvidoriaMunicipal : ch.conseg;

  const level3Channel =
    signal.dePara.primarySphere === 'MUNICIPIO' ? ch.camaraMunicipal : ch.laiPortal;

  const level4Channel = ch.ministerioPublico;

  const rawSteps: Array<{
    level: 1 | 2 | 3 | 4;
    organ: string;
    label: string;
    sphere: EscalationStep['sphere'];
    triggerAfterDays: number;
    actionGuidance: string;
    url: string;
    legalBasis: string;
  }> = [
    {
      level: 1,
      organ: level1Channel.organ,
      label: level1Channel.label,
      sphere: level1Channel.sphere,
      triggerAfterDays: 0,
      actionGuidance: `Abrir pedido inicial em ${signal.dePara.primaryOrgan} e marcar aqui quando protocolar.`,
      url: level1Channel.url,
      legalBasis: level1Channel.legalBasis
    },
    {
      level: 2,
      organ: level2Channel.organ,
      label: level2Channel.label,
      sphere: level2Channel.sphere,
      triggerAfterDays: slaDays,
      actionGuidance: `Se passar de ${slaDays} dias do protocolo inicial sem solução, cobrar ${level2Channel.organ} com o texto pronto.`,
      url: level2Channel.url,
      legalBasis: level2Channel.legalBasis
    },
    {
      level: 3,
      organ: level3Channel.organ,
      label: level3Channel.label,
      sphere: level3Channel.sphere,
      triggerAfterDays: slaDays + 10,
      actionGuidance: `Persistindo sem resposta após o 2º nível, protocolar pedido pela LAI ou cobrar na Câmara.`,
      url: level3Channel.url,
      legalBasis: level3Channel.legalBasis
    },
    {
      level: 4,
      organ: level4Channel.organ,
      label: level4Channel.label,
      sphere: level4Channel.sphere,
      triggerAfterDays: slaDays + 20,
      actionGuidance: `Com protocolos anteriores sem solução, levar o dossiê consolidado ao Ministério Público.`,
      url: level4Channel.url,
      legalBasis: level4Channel.legalBasis
    }
  ];

  // HONEST ladder: a step is ONLY marked 'CONCLUIDO' if confirmedStage >= step.level!
  const escalationLadder: EscalationStep[] = rawSteps.map((step) => {
    if (isResolved) {
      return {
        ...step,
        status: step.level <= Math.max(1, confirmedStage) ? 'CONCLUIDO' : 'FUTURO'
      };
    }

    if (step.level <= confirmedStage) {
      return { ...step, status: 'CONCLUIDO' };
    }

    if (confirmedStage === 0) {
      return {
        ...step,
        status: step.level === 1 ? 'ATUAL' : 'FUTURO'
      };
    }

    if (step.level === confirmedStage + 1) {
      return {
        ...step,
        status: isOverdue ? 'DISPONIVEL_ESCALONAMENTO' : 'FUTURO'
      };
    }

    return { ...step, status: 'FUTURO' };
  });

  const nextEscalationStep = isResolved
    ? null
    : escalationLadder.find((s) => s.status === 'DISPONIVEL_ESCALONAMENTO') ??
      escalationLadder.find((s) => s.status === 'ATUAL') ??
      escalationLadder.find((s) => s.status === 'FUTURO') ??
      null;

  let reminderStatus: ReminderStatus;
  let reminderHeadline: string;

  if (isResolved) {
    reminderStatus = 'RESOLVIDO';
    reminderHeadline = 'Resolvido no bairro — conquista confirmada!';
  } else if (isInformationalOnly && confirmedStage === 0) {
    reminderStatus = 'SEM_PROTOCOLO';
    reminderHeadline = 'Comunicado comunitário do portal — agenda ou informativo local';
  } else if (confirmedStage === 0) {
    reminderStatus = 'SEM_PROTOCOLO';
    reminderHeadline = `Sem protocolo confirmado ainda — 1º passo: cobrar ${level1Channel.organ}`;
  } else if (isOverdue && nextEscalationStep) {
    reminderStatus = 'HORA_DE_COBRAR_PROXIMO';
    reminderHeadline = `Lembrete: protocolo do passo ${confirmedStage} passou de ${slaDays}d (${activeClockDays}d) — hora de cobrar ${nextEscalationStep.organ}`;
  } else {
    reminderStatus = 'AGUARDANDO_PRAZO';
    reminderHeadline = `Protocolado no passo ${confirmedStage} há ${activeClockDays}d — lembrete para próximo órgão em ${daysRemaining}d`;
  }

  let recommendedStatus: SignalStatus = signal.status;
  if (!isResolved && signal.status !== 'ACAO_REGISTRADA') {
    if (reminderStatus === 'HORA_DE_COBRAR_PROXIMO') {
      recommendedStatus = 'ESCALONAVEL';
    } else if (confirmedStage >= 1) {
      recommendedStatus = 'COMPETENCIA_MAPEADA';
    } else if (signal.corroborationCount >= 2 && signal.status === 'SINALIZADO') {
      recommendedStatus = 'CONSOLIDADO';
    }
  }

  return {
    slaDays,
    daysOpen,
    daysSinceLastProtocol,
    daysRemaining,
    isOverdue,
    overdueDays,
    isInformationalOnly,
    confirmedStage,
    reminderStatus,
    reminderHeadline,
    honestyNotice: HONESTY_NOTICE,
    recommendedStatus,
    currentResponsibleOrgan: signal.dePara.primaryOrgan,
    nextEscalationStep,
    escalationLadder
  };
}
