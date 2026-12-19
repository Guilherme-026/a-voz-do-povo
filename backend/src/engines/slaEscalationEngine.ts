import {
  EscalationStep,
  MunicipalityCatalogItem,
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

export function evaluateSlaAndEscalation(
  signal: Pick<TerritorialSignal, 'status' | 'createdAt' | 'resolvedAt' | 'corroborationCount' | 'dePara'>,
  municipality: MunicipalityCatalogItem,
  referenceNow: Date = new Date()
): SlaEvaluation {
  const created = new Date(signal.createdAt);
  const endRef = signal.resolvedAt ? new Date(signal.resolvedAt) : referenceNow;
  const diffMs = Math.max(0, endRef.getTime() - created.getTime());
  const daysOpen = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  const slaDays = signal.dePara.defaultSlaDays;
  const isResolved = signal.status === 'RESOLVIDO';
  const daysRemaining = isResolved ? 0 : Math.max(0, slaDays - daysOpen);
  const overdueDays = isResolved ? 0 : Math.max(0, daysOpen - slaDays);
  const isOverdue = !isResolved && daysOpen > slaDays;

  const ch = municipality.officialChannels;

  // Build 4-level escalation ladder tailored to responsible sphere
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
      actionGuidance: `Protocolar solicitação inicial no órgão diretamente competente (${signal.dePara.primaryOrgan}).`,
      url: level1Channel.url,
      legalBasis: level1Channel.legalBasis
    },
    {
      level: 2,
      organ: level2Channel.organ,
      label: level2Channel.label,
      sphere: level2Channel.sphere,
      triggerAfterDays: slaDays,
      actionGuidance: `Se passar de ${slaDays} dias sem ação, acionar ${level2Channel.organ} anexando o Dossiê Técnico de Cobrança.`,
      url: level2Channel.url,
      legalBasis: level2Channel.legalBasis
    },
    {
      level: 3,
      organ: level3Channel.organ,
      label: level3Channel.label,
      sphere: level3Channel.sphere,
      triggerAfterDays: slaDays + 10,
      actionGuidance: `Sem resposta após ${slaDays + 10} dias, formalizar pedido de informação pela LAI (prazo legal de 20 dias) ou representação legislativa.`,
      url: level3Channel.url,
      legalBasis: level3Channel.legalBasis
    },
    {
      level: 4,
      organ: level4Channel.organ,
      label: level4Channel.label,
      sphere: level4Channel.sphere,
      triggerAfterDays: slaDays + 20,
      actionGuidance: `Persistindo a omissão após ${slaDays + 20} dias, encaminhar dossiê consolidado ao Ministério Público para tutela coletiva / controle externo.`,
      url: level4Channel.url,
      legalBasis: level4Channel.legalBasis
    }
  ];

  const escalationLadder: EscalationStep[] = rawSteps.map((step, idx) => {
    if (isResolved) {
      return {
        ...step,
        status: idx === 0 ? 'CONCLUIDO' : 'FUTURO'
      };
    }

    const nextTrigger = rawSteps[idx + 1]?.triggerAfterDays ?? Number.POSITIVE_INFINITY;

    if (daysOpen >= nextTrigger) {
      return { ...step, status: 'CONCLUIDO' };
    }
    if (daysOpen >= step.triggerAfterDays) {
      return {
        ...step,
        status: step.level === 1 ? 'ATUAL' : 'DISPONIVEL_ESCALONAMENTO'
      };
    }
    return { ...step, status: 'FUTURO' };
  });

  const nextEscalationStep = isResolved
    ? null
    : escalationLadder.find((s) => s.status === 'DISPONIVEL_ESCALONAMENTO') ??
      escalationLadder.find((s) => s.status === 'FUTURO') ??
      null;

  let recommendedStatus: SignalStatus = signal.status;
  if (!isResolved && signal.status !== 'ACAO_REGISTRADA') {
    if (daysOpen >= slaDays + 10) {
      recommendedStatus = 'ESCALONAVEL';
    } else if (isOverdue) {
      recommendedStatus = 'PRAZO_VENCIDO';
    } else if (signal.corroborationCount >= 2 && signal.status === 'SINALIZADO') {
      recommendedStatus = 'CONSOLIDADO';
    }
  }

  return {
    slaDays,
    daysOpen,
    daysRemaining,
    isOverdue,
    overdueDays,
    recommendedStatus,
    currentResponsibleOrgan: signal.dePara.primaryOrgan,
    nextEscalationStep,
    escalationLadder
  };
}
