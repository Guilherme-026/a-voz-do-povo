import { OfficialIndicator, SignalCategory } from '../types/domain';

/**
 * Indicadores públicos oficiais agregados (100% sem dados pessoais),
 * consultados em fontes institucionais verificadas em 18/12/2026.
 * Cada item declara explicitamente seu escopo (MUNICIPAL, ESTADUAL ou NACIONAL),
 * unidade, ano de referência, link da fonte e nota metodológica.
 */
export const OFFICIAL_INDICATORS: OfficialIndicator[] = [
  {
    id: 'ind_br_celulares_2025',
    ibgeCode: null,
    uf: 'BR',
    territoryName: 'Brasil',
    scope: 'NACIONAL',
    indicatorCode: 'FBSP_CELULAR_TAXA_2025',
    indicatorName: 'Taxa nacional de roubos e furtos de celulares',
    value: 371.2,
    unit: 'ocorrências por 100 mil hab.',
    referenceYear: 2025,
    sourceTitle: '20º Anuário Brasileiro de Segurança Pública (FBSP, 2026)',
    sourceUrl: 'https://publicacoes.forumseguranca.org.br/items/bb542342-3cf8-47a5-a51d-a0eb911914b9',
    consultedAt: '2026-12-18',
    methodologicalNote:
      'Total nacional de 830 mil aparelhos subtraídos em 2025 (~95 por hora), sendo 60% furtos. Indicador agregado nacional usado apenas como contexto.',
    relatedCategories: ['PONTO_ONIBUS_ESTACAO', 'REINCIDENCIA_FURTO_ROUBO_VIA', 'AUSENCIA_RONDA_PREVENTIVA']
  },
  {
    id: 'ind_sp_estelionato_2025',
    ibgeCode: null,
    uf: 'SP',
    territoryName: 'Estado de São Paulo',
    scope: 'ESTADUAL',
    indicatorCode: 'FBSP_SP_ESTELIONATO_2025',
    indicatorName: 'Taxa estadual de registros de estelionato em São Paulo',
    value: 1808.3,
    unit: 'ocorrências por 100 mil hab.',
    referenceYear: 2025,
    sourceTitle: '20º Anuário Brasileiro de Segurança Pública (FBSP, 2026)',
    sourceUrl: 'https://publicacoes.forumseguranca.org.br/items/bb542342-3cf8-47a5-a51d-a0eb911914b9',
    consultedAt: '2026-12-18',
    methodologicalNote:
      '833.277 ocorrências registradas no estado de SP em 2025. O dado é estadual (não municipal) e evidencia a expansão dos crimes patrimoniais e digitais.',
    relatedCategories: ['REINCIDENCIA_FURTO_ROUBO_VIA']
  },
  {
    id: 'ind_sp_capital_podio_celular_2025',
    ibgeCode: '3550308',
    uf: 'SP',
    territoryName: 'São Paulo (Capital)',
    scope: 'MUNICIPAL',
    indicatorCode: 'FBSP_SP_CAP_RANK_CELULAR_2025',
    indicatorName: 'Posição no ranking nacional de taxa de roubo/furto de celulares',
    value: 3,
    unit: 'º lugar entre municípios brasileiros',
    referenceYear: 2025,
    sourceTitle: '20º Anuário Brasileiro de Segurança Pública (FBSP, 2026)',
    sourceUrl: 'https://publicacoes.forumseguranca.org.br/items/bb542342-3cf8-47a5-a51d-a0eb911914b9',
    consultedAt: '2026-12-18',
    methodologicalNote:
      'São Paulo aparece entre os 3 municípios com maior taxa de roubo/furto de celulares por 100 mil hab. no país (dados 2025). Não deve ser lido isoladamente para classificar bairros específicos.',
    relatedCategories: ['PONTO_ONIBUS_ESTACAO', 'REINCIDENCIA_FURTO_ROUBO_VIA', 'ILUMINACAO_PUBLICA', 'AUSENCIA_RONDA_PREVENTIVA']
  },
  {
    id: 'ind_br_iluminacao_fgv',
    ibgeCode: null,
    uf: 'BR',
    territoryName: 'Referência Empírica Nacional/Internacional (FGV)',
    scope: 'NACIONAL',
    indicatorCode: 'FGV_CPTED_ILUMINACAO',
    indicatorName: 'Potencial de redução em crimes noturnos ao ar livre com iluminação priorizada',
    value: 36,
    unit: '% (referência de literatura — Policy Brief FGV)',
    referenceYear: 2025,
    sourceTitle: 'Policy Brief FGV — Iluminação pública, segurança urbana e uso do espaço noturno',
    sourceUrl: 'https://repositorio.fgv.br/items/5c619ad4-d257-4d66-9e02-50e547cb017c',
    consultedAt: '2026-12-18',
    methodologicalNote:
      'O efeito não é automático: depende de priorização de hotspots noturnos, qualidade técnica, manutenção contínua e integração urbanística, evitando captura do investimento por áreas já favorecidas.',
    relatedCategories: ['ILUMINACAO_PUBLICA', 'PONTO_ONIBUS_ESTACAO', 'ENTORNO_ESCOLAR', 'TERRENO_IMOVEL_ABANDONADO']
  },
  {
    id: 'ind_br_gm_prevencao_mjsp',
    ibgeCode: null,
    uf: 'BR',
    territoryName: 'Municípios Brasileiros (CidadeSusp / MJSP)',
    scope: 'NACIONAL',
    indicatorCode: 'MJSP_GM_SEM_PREVENCAO',
    indicatorName: 'Guardas Municipais sem atuação em programas estruturados de prevenção',
    value: 60,
    unit: '% das Guardas Municipais',
    referenceYear: 2022,
    sourceTitle: 'Programa CidadeSusp — Ministério da Justiça e Segurança Pública (MJSP)',
    sourceUrl: 'https://www.gov.br/mj/pt-br/assuntos/sua-seguranca/seguranca-publica/cidadesusp/cidadesusp',
    consultedAt: '2026-12-18',
    methodologicalNote:
      'Diagnóstico nacional do MJSP sobre lacuna de programas preventivos estruturados na esfera municipal.',
    relatedCategories: ['ENTORNO_ESCOLAR', 'AUSENCIA_RONDA_PREVENTIVA', 'CONFLITO_PERTURBACAO_ORDEM', 'TERRENO_IMOVEL_ABANDONADO']
  },
  {
    id: 'ind_br_munic_gm_cobertura_2023',
    ibgeCode: null,
    uf: 'BR',
    territoryName: 'Brasil (IBGE MUNIC 2023)',
    scope: 'NACIONAL',
    indicatorCode: 'IBGE_MUNIC_GM_2023',
    indicatorName: 'Municípios brasileiros que possuem Guarda Municipal',
    value: 1322,
    unit: 'municípios (de 5.570 — ~23,7%)',
    referenceYear: 2023,
    sourceTitle: 'Pesquisa de Informações Básicas Municipais (MUNIC 2023) — IBGE',
    sourceUrl: 'https://agenciadenoticias.ibge.gov.br/agencia-noticias/2012-agencia-de-noticias/noticias/41699-de-2019-a-2023-cai-o-numero-de-municipios-com-estrutura-organizacional-para-direitos-humanos',
    consultedAt: '2026-12-18',
    methodologicalNote:
      'No mesmo período (2019–2023), a ESTADIC/IBGE registrou queda de 4,4% no efetivo das Polícias Militares e de 7,9% nas Polícias Civis.',
    relatedCategories: ['AUSENCIA_RONDA_PREVENTIVA', 'ENTORNO_ESCOLAR', 'CONFLITO_PERTURBACAO_ORDEM']
  },
  {
    id: 'ind_br_medo_celular_2026',
    ibgeCode: null,
    uf: 'BR',
    territoryName: 'Brasil (Pesquisa FBSP / Datafolha)',
    scope: 'NACIONAL',
    indicatorCode: 'FBSP_DATAFOLHA_MEDO_CELULAR_2026',
    indicatorName: 'População brasileira que afirma temer roubo ou furto de celular',
    value: 78.8,
    unit: '% dos entrevistados',
    referenceYear: 2026,
    sourceTitle: '20º Anuário Brasileiro de Segurança Pública / Pesquisa FBSP-Datafolha (2026)',
    sourceUrl: 'https://publicacoes.forumseguranca.org.br/items/bb542342-3cf8-47a5-a51d-a0eb911914b9',
    consultedAt: '2026-12-18',
    methodologicalNote:
      'Indicador de percepção de segurança (medo de vitimização), que influencia o uso do espaço público e a rotina em horários noturnos.',
    relatedCategories: ['PONTO_ONIBUS_ESTACAO', 'REINCIDENCIA_FURTO_ROUBO_VIA', 'ILUMINACAO_PUBLICA']
  },
  {
    id: 'ind_br_mvi_2025',
    ibgeCode: null,
    uf: 'BR',
    territoryName: 'Brasil',
    scope: 'NACIONAL',
    indicatorCode: 'FBSP_MVI_TOTAL_2025',
    indicatorName: 'Mortes Violentas Intencionais (MVI) no Brasil',
    value: 40775,
    unit: 'vítimas (menor taxa desde 2012)',
    referenceYear: 2025,
    sourceTitle: '20º Anuário Brasileiro de Segurança Pública (FBSP, 2026)',
    sourceUrl: 'https://publicacoes.forumseguranca.org.br/items/bb542342-3cf8-47a5-a51d-a0eb911914b9',
    consultedAt: '2026-12-18',
    methodologicalNote:
      'Agregado nacional que inclui homicídio doloso, latrocínio, lesão corporal seguida de morte e mortes decorrentes de intervenção policial.',
    relatedCategories: ['AUSENCIA_RONDA_PREVENTIVA', 'REINCIDENCIA_FURTO_ROUBO_VIA']
  }
];

export function matchOfficialIndicators(
  ibgeCode: string,
  uf: string,
  category: SignalCategory
): OfficialIndicator[] {
  return OFFICIAL_INDICATORS.filter((ind) => {
    const categoryMatches = ind.relatedCategories.includes(category);
    if (!categoryMatches) return false;

    const territoryMatches =
      ind.ibgeCode === ibgeCode ||
      (ind.scope === 'ESTADUAL' && ind.uf === uf) ||
      ind.scope === 'NACIONAL';

    return territoryMatches;
  });
}

export function listIndicatorsForTerritory(ibgeCode?: string, uf?: string): OfficialIndicator[] {
  if (!ibgeCode && !uf) {
    return OFFICIAL_INDICATORS;
  }
  return OFFICIAL_INDICATORS.filter((ind) => {
    if (ibgeCode && ind.ibgeCode === ibgeCode) return true;
    if (uf && ind.scope === 'ESTADUAL' && ind.uf === uf) return true;
    if (ind.scope === 'NACIONAL') return true;
    return false;
  });
}
