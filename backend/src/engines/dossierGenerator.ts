import { EnrichedSignal, MunicipalityCatalogItem } from '../types/domain';

export interface CivicAccountabilityDossier {
  generatedAt: string;
  protocolCode: string;
  isSyntheticDemo: boolean;
  disclaimer: string;
  territory: {
    ibgeCode: string;
    municipality: string;
    uf: string;
    zone: string;
    locationReference: string;
    shift: string;
  };
  deParaRouting: {
    taxonomyCode: string;
    taxonomyLabel: string;
    primarySphere: string;
    primaryOrgan: string;
    secondaryOrgan: string | null;
    competencyExplanation: string;
    bureaucracyGapNote: string;
    legalBasis: string[];
  };
  reliabilityAndEvidence: {
    level: string;
    score: number;
    corroborationCount: number;
    evidenceType: string | null;
    evidenceSha256: string | null;
    exifStripped: boolean;
    methodologicalWarning: string;
  };
  slaAndNextStep: {
    currentStatus: string;
    daysOpen: number;
    slaDays: number;
    isOverdue: boolean;
    overdueDays: number;
    recommendedNextOrgan: string;
    recommendedAction: string;
    officialChannelUrl: string;
  };
  officialPublicContext: Array<{
    indicatorName: string;
    scope: string;
    value: number;
    unit: string;
    referenceYear: number;
    sourceTitle: string;
    sourceUrl: string;
  }>;
  auditTrailSummary: Array<{
    timestamp: string;
    action: string;
    summary: string;
  }>;
  plainTextProtocol: string;
  whatsappMessage: string;
  markdown: string;
}

export function generateAccountabilityDossier(
  signal: EnrichedSignal,
  municipality: MunicipalityCatalogItem
): CivicAccountabilityDossier {
  const generatedAt = new Date().toISOString();
  const nextStep = signal.sla.nextEscalationStep ?? signal.sla.escalationLadder[0];
  const disclaimer = signal.isSyntheticDemo
    ? 'DOCUMENTO DEMONSTRATIVO COM DADOS COMUNITÁRIOS SINTÉTICOS (Hackathon de Natal — Papo de Dev RJ 2026). Não representa ocorrência real nem substitui 190/180/181.'
    : 'Documento cívico gerado pelo A Voz do Povo (sem dados pessoais). Não substitui canais de emergência (190/180/181) nem boletim de ocorrência policial.';

  const statusPrazoTexto =
    signal.status === 'RESOLVIDO'
      ? 'Resolvido'
      : signal.sla.isOverdue
        ? `Em atraso há ${signal.sla.overdueDays} dia(s) (aberto há ${signal.sla.daysOpen} dias; prazo de referência: ${signal.sla.slaDays} dias)`
        : `Aberto há ${signal.sla.daysOpen} dia(s) (prazo de referência: ${signal.sla.slaDays} dias)`;

  const plainTextLines: string[] = [
    `SOLICITAÇÃO COLETIVA DE PROVIDÊNCIAS — PROTOCOLO ${signal.protocolCode}`,
    `${signal.isSyntheticDemo ? '[AVISO: REGISTRO DEMONSTRATIVO COM DADOS SINTÉTICOS]\n' : ''}`,
    `Município/UF: ${signal.municipalityName}/${signal.uf} (IBGE: ${signal.ibgeCode})`,
    `Bairro/Região: ${signal.zone}`,
    `Local de referência pública: ${signal.locationReference}`,
    `Problema relatado: ${signal.dePara.categoryLabel} (Turno mais crítico: ${signal.shift})`,
    `Descrição: ${signal.description}`,
    '',
    `QUEM DEVE AGIR: ${signal.dePara.primaryOrgan} (Esfera: ${signal.dePara.primarySphere})`,
    ...(signal.dePara.secondaryOrgan ? [`Apoio complementar: ${signal.dePara.secondaryOrgan}`] : []),
    `Motivo legal: ${signal.dePara.competencyExplanation}`,
    `Situação do prazo: ${statusPrazoTexto}`,
    `Confirmações de moradores no local: ${signal.corroborationCount} pessoa(s) confirmaram a situação.`,
    ...(signal.evidence
      ? [
          `Prova concreta anexada: ${signal.evidence.caption} (Integridade SHA-256: ${signal.evidence.sha256.slice(0, 16)}...${signal.evidence.exifStripped ? ', metadados EXIF/GPS removidos' : ''}).`
        ]
      : []),
    '',
    `PRÓXIMO PASSO DE COBRANÇA: ${nextStep.organ}`,
    `Orientação: ${nextStep.actionGuidance}`,
    `Canal oficial: ${nextStep.url}`,
    `Base legal: ${signal.dePara.legalBasis.join('; ')}`,
    '',
    `Obs.: Este documento foi gerado sem coleta de dados pessoais pelo projeto cívico A Voz do Povo e não substitui atendimento policial de emergência (190 / 180 / 181).`
  ];

  const whatsappMessage = [
    `📢 *Cobrança comunitária em ${signal.zone} (${signal.municipalityName}/${signal.uf})*`,
    `Protocolo: ${signal.protocolCode}`,
    `Problema: ${signal.dePara.categoryLabel} — ${signal.locationReference}.`,
    `👥 *${signal.corroborationCount} morador(es)* já confirmaram este ponto.`,
    signal.sla.isOverdue
      ? `⏱️ Já são *${signal.sla.daysOpen} dias* aberto (${signal.sla.overdueDays} dias de atraso sobre o prazo de ${signal.sla.slaDays}d).`
      : `⏱️ Aberto há *${signal.sla.daysOpen} dia(s)* (prazo de referência: ${signal.sla.slaDays}d).`,
    `🏛️ Quem deve resolver: ${signal.dePara.primaryOrgan}.`,
    `👉 Você também passa por aí? Confirme anonimamente (sem cadastro e sem dados pessoais) para fortalecer a cobrança!`
  ].join('\n');

  const lines: string[] = [
    `# Dossiê Técnico de Cobrança Cívica — ${signal.protocolCode}`,
    '',
    `> **Aviso:** ${disclaimer}`,
    '',
    `- **Gerado em:** ${generatedAt}`,
    `- **Território:** ${signal.municipalityName}/${signal.uf} (IBGE ${signal.ibgeCode}) — ${signal.zone}`,
    `- **Referência de espaço público:** ${signal.locationReference}`,
    `- **Turno crítico:** ${signal.shift}`,
    `- **Origem do registro comunitário:** ${signal.isSyntheticDemo ? 'DADO SINTÉTICO (DEMO)' : 'Registro anônimo validado pelo PII Guardrail'}`,
    '',
    '## 1. Classificação Técnica (De/Para Institucional)',
    `- **Taxonomia:** \`${signal.dePara.technicalTaxonomyCode}\` — ${signal.dePara.technicalTaxonomyLabel}`,
    `- **Esfera primária:** ${signal.dePara.primarySphere}`,
    `- **Órgão responsável:** ${signal.dePara.primaryOrgan}`,
    ...(signal.dePara.secondaryOrgan ? [`- **Órgão complementar:** ${signal.dePara.secondaryOrgan}`] : []),
    `- **Justificativa de competência:** ${signal.dePara.competencyExplanation}`,
    `- **Ponto de atenção federativa:** ${signal.dePara.bureaucracyGapNote}`,
    `- **Base legal:** ${signal.dePara.legalBasis.join('; ')}`,
    '',
    '## 2. Descrição da Condição Territorial e Confiabilidade',
    `> ${signal.description}`,
    '',
    `- **Nível de confiabilidade:** ${signal.reliability.levelLabel} (${signal.reliability.score}/${signal.reliability.maxScore} pts)`,
    `- **Confirmações da comunidade ("Também passo por isso"):** ${signal.corroborationCount}`,
    `- **Prova concreta anexada:** ${
      signal.evidence
        ? `${signal.evidence.type} | SHA-256: \`${signal.evidence.sha256}\` | EXIF removido: ${signal.evidence.exifStripped ? 'Sim' : 'N/A'}`
        : 'Não anexada'
    }`,
    `- **Ressalva metodológica:** ${signal.reliability.methodologicalWarning}`,
    '',
    '## 3. Situação de Prazo (SLA) e Próximo Passo de Cobrança',
    `- **Status atual:** ${signal.status} (recomendado pelo SLA: ${signal.sla.recommendedStatus})`,
    `- **Tempo em aberto:** ${signal.sla.daysOpen} dia(s) | **Prazo de referência:** ${signal.sla.slaDays} dia(s) | **Em atraso:** ${signal.sla.isOverdue ? `Sim (${signal.sla.overdueDays} dias)` : 'Não'}`,
    `- **Próximo órgão para cobrança/escalonamento:** ${nextStep.organ} (${nextStep.label})`,
    `- **Orientação:** ${nextStep.actionGuidance}`,
    `- **Canal oficial:** ${nextStep.url}`,
    '',
    '## 4. Contexto de Indicadores Públicos Oficiais (Sem Dados Pessoais)',
    ...(signal.officialContext.length > 0
      ? signal.officialContext.map(
          (ind) =>
            `- **${ind.indicatorName}** (${ind.scope} — ${ind.territoryName}, ${ind.referenceYear}): **${ind.value} ${ind.unit}** — Fonte: ${ind.sourceTitle} (${ind.sourceUrl})`
        )
      : ['- Nenhum indicador oficial diretamente vinculado a esta categoria no recorte atual.']),
    '',
    '## 5. Vozes da Comunidade Registradas',
    ...(signal.corroborations.length > 0
      ? signal.corroborations.map(
          (c) =>
            `- \`${c.createdAt}\` (Turno ${c.shiftObserved}): ${c.contextNote || 'Confirmação sem observação adicional.'}`
        )
      : ['- Nenhuma observação complementar registrada além do relato inicial.']),
    '',
    '## 6. Trilha de Auditoria',
    ...signal.auditLog.map((entry) => `- \`${entry.timestamp}\` **[${entry.action}]** ${entry.summary}`),
    '',
    `---`,
    `Canais oficiais (${municipality.name}/${municipality.uf}): Ouvidoria (${municipality.officialChannels.ouvidoriaMunicipal.url}) | CONSEG (${municipality.officialChannels.conseg.url}) | LAI (${municipality.officialChannels.laiPortal.url})`
  ];

  return {
    generatedAt,
    protocolCode: signal.protocolCode,
    isSyntheticDemo: signal.isSyntheticDemo,
    disclaimer,
    territory: {
      ibgeCode: signal.ibgeCode,
      municipality: signal.municipalityName,
      uf: signal.uf,
      zone: signal.zone,
      locationReference: signal.locationReference,
      shift: signal.shift
    },
    deParaRouting: {
      taxonomyCode: signal.dePara.technicalTaxonomyCode,
      taxonomyLabel: signal.dePara.technicalTaxonomyLabel,
      primarySphere: signal.dePara.primarySphere,
      primaryOrgan: signal.dePara.primaryOrgan,
      secondaryOrgan: signal.dePara.secondaryOrgan,
      competencyExplanation: signal.dePara.competencyExplanation,
      bureaucracyGapNote: signal.dePara.bureaucracyGapNote,
      legalBasis: signal.dePara.legalBasis
    },
    reliabilityAndEvidence: {
      level: signal.reliability.levelLabel,
      score: signal.reliability.score,
      corroborationCount: signal.corroborationCount,
      evidenceType: signal.evidence?.type ?? null,
      evidenceSha256: signal.evidence?.sha256 ?? null,
      exifStripped: signal.evidence?.exifStripped ?? false,
      methodologicalWarning: signal.reliability.methodologicalWarning
    },
    slaAndNextStep: {
      currentStatus: signal.status,
      daysOpen: signal.sla.daysOpen,
      slaDays: signal.sla.slaDays,
      isOverdue: signal.sla.isOverdue,
      overdueDays: signal.sla.overdueDays,
      recommendedNextOrgan: nextStep.organ,
      recommendedAction: nextStep.actionGuidance,
      officialChannelUrl: nextStep.url
    },
    officialPublicContext: signal.officialContext.map((ind) => ({
      indicatorName: ind.indicatorName,
      scope: ind.scope,
      value: ind.value,
      unit: ind.unit,
      referenceYear: ind.referenceYear,
      sourceTitle: ind.sourceTitle,
      sourceUrl: ind.sourceUrl
    })),
    auditTrailSummary: signal.auditLog.map((e) => ({
      timestamp: e.timestamp,
      action: e.action,
      summary: e.summary
    })),
    plainTextProtocol: plainTextLines.join('\n'),
    whatsappMessage,
    markdown: lines.join('\n')
  };
}
