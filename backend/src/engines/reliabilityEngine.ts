import {
  OfficialIndicator,
  ReliabilityBreakdown,
  ReliabilityLevel,
  TerritorialSignal
} from '../types/domain';

export function evaluateReliability(
  signal: Pick<TerritorialSignal, 'corroborationCount' | 'evidence' | 'category' | 'ibgeCode' | 'uf'>,
  matchedIndicators: OfficialIndicator[]
): ReliabilityBreakdown {
  const hasEvidence = Boolean(signal.evidence);
  const hasInitialCorroboration = signal.corroborationCount >= 1;
  const hasStrongCorroboration = signal.corroborationCount >= 3;
  const hasOfficialCrossRef = matchedIndicators.length > 0;

  const factors = [
    {
      code: 'STRUCTURED_TERRITORIAL_SIGNAL',
      label: 'Sinal territorial estruturado (sem PII)',
      points: 20,
      applied: true,
      detail: 'Registro validado pelo PII Guardrail e classificado na taxonomia de prevenção situacional.'
    },
    {
      code: 'SANITIZED_EVIDENCE_SHA256',
      label: 'Prova concreta higienizada (EXIF removido / SHA-256)',
      points: 25,
      applied: hasEvidence,
      detail: hasEvidence
        ? `Evidência do tipo ${signal.evidence!.type} com integridade verificada via SHA-256.`
        : 'Nenhuma prova concreta anexada até o momento.'
    },
    {
      code: 'COMMUNITY_CORROBORATION_BASE',
      label: 'Confirmação comunitária inicial ("Também passo por isso")',
      points: 15,
      applied: hasInitialCorroboration,
      detail: hasInitialCorroboration
        ? `${signal.corroborationCount} confirmação(ões) independente(s) registrada(s) na mesma região.`
        : 'Aguardando confirmação de outros moradores para reduzir risco de ruído isolado.'
    },
    {
      code: 'COMMUNITY_CORROBORATION_HIGH',
      label: 'Convergência comunitária recorrente (3+ confirmações)',
      points: 20,
      applied: hasStrongCorroboration,
      detail: hasStrongCorroboration
        ? 'Múltiplos relatos convergentes reforçam padrão territorial recorrente.'
        : `Faltam ${Math.max(0, 3 - signal.corroborationCount)} confirmação(ões) para atingir convergência alta.`
    },
    {
      code: 'OFFICIAL_DATA_CROSSREF',
      label: 'Cruzamento contextual com dado público oficial (SINESP / FBSP)',
      points: 20,
      applied: hasOfficialCrossRef,
      detail: hasOfficialCrossRef
        ? `${matchedIndicators.length} indicador(es) público(s) oficial(is) correlacionado(s) no recorte territorial.`
        : 'Sem indicador oficial diretamente associado no catálogo atual para esta categoria.'
    }
  ];

  const score = factors.reduce((acc, item) => acc + (item.applied ? item.points : 0), 0);

  let level: ReliabilityLevel = 'SINAL_INICIAL';
  let levelLabel = 'Sinal inicial';

  const isCommunityCorroborated = signal.corroborationCount >= 2 || (signal.corroborationCount >= 1 && hasEvidence);

  if (isCommunityCorroborated && hasOfficialCrossRef) {
    level = 'CRUZADO_DADO_OFICIAL';
    levelLabel = 'Cruzado com dado oficial';
  } else if (isCommunityCorroborated) {
    level = 'CORROBORADO_COMUNIDADE';
    levelLabel = 'Corroborado pela comunidade';
  }

  return {
    level,
    levelLabel,
    score,
    maxScore: 100,
    factors,
    matchedOfficialIndicatorIds: matchedIndicators.map((i) => i.id),
    methodologicalWarning:
      'Sinais comunitários representam percepção e condições urbanas no território; não substituem boletins oficiais nem comprovam relação isolada de causa e efeito sobre índices criminais.'
  };
}
