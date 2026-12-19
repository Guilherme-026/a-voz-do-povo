import { DeParaClassification, SignalCategory } from '../types/domain';

export const COMPETENCY_MATRIX: Record<SignalCategory, DeParaClassification> = {
  ILUMINACAO_PUBLICA: {
    category: 'ILUMINACAO_PUBLICA',
    categoryLabel: 'Iluminação pública deficiente / ponto escuro',
    technicalTaxonomyCode: 'CPTED-ILUM-01',
    technicalTaxonomyLabel: 'Prevenção Situacional — Infraestrutura de Iluminação Urbana',
    primarySphere: 'MUNICIPIO',
    primaryOrgan: 'Prefeitura de {MUNICIPIO} — Secretaria de Infraestrutura / Iluminação Pública',
    secondaryOrgan: 'Guarda Civil Municipal de {MUNICIPIO} (apoio preventivo no trecho)',
    competencyExplanation:
      'A manutenção e ampliação da iluminação pública são atribuições diretas do Município. Estudos da FGV mostram que melhorar a iluminação em pontos de concentração noturna contribui para a prevenção situacional.',
    bureaucracyGapNote:
      'Moradores frequentemente cobram a Polícia Militar em ruas escuras, mas a PM não conserta postes. Sem integração de dados entre Prefeitura e Estado, o ponto segue escuro e vulnerável.',
    legalBasis: [
      'CF/1988, Art. 30, V e Art. 149-A (serviços públicos de interesse local e iluminação pública)',
      'Lei nº 13.675/2018 (SUSP — integração da prevenção situacional)',
      'Lei nº 12.527/2011 (LAI — transparência de contratos e prazos)'
    ],
    defaultSlaDays: 10
  },
  ENTORNO_ESCOLAR: {
    category: 'ENTORNO_ESCOLAR',
    categoryLabel: 'Entorno escolar sem zeladoria ou vulnerável',
    technicalTaxonomyCode: 'CPTED-ESC-02',
    technicalTaxonomyLabel: 'Prevenção Situacional — Proteção de Entorno Escolar',
    primarySphere: 'MUNICIPIO',
    primaryOrgan: 'Prefeitura de {MUNICIPIO} (Zeladoria / Subprefeitura) e Guarda Municipal',
    secondaryOrgan: 'Polícia Militar ({UF}) — Ronda Escolar',
    competencyExplanation:
      'O ordenamento do entorno (calçadas, poda, iluminação, sinalização viária) e a proteção de equipamentos municipais cabem à Prefeitura e à Guarda Municipal, em cooperação com a Ronda Escolar estadual.',
    bureaucracyGapNote:
      'Escolas estaduais ficam em ruas mantidas pelo Município: a falta de troca de dados entre Secretaria Municipal, Guarda e PM gera jogo de empurra nos horários de entrada e saída.',
    legalBasis: [
      'CF/1988, Art. 144, §8º e EC nº 142/2026 (segurança urbana municipal)',
      'STF Tema 656 / RE 608.588 (policiamento ostensivo comunitário municipal)',
      'Lei nº 13.675/2018 (SUSP — atuação integrada)'
    ],
    defaultSlaDays: 7
  },
  PONTO_ONIBUS_ESTACAO: {
    category: 'PONTO_ONIBUS_ESTACAO',
    categoryLabel: 'Ponto de ônibus ou acesso à estação ermo / de risco',
    technicalTaxonomyCode: 'CPTED-MOB-03',
    technicalTaxonomyLabel: 'Prevenção Situacional — Corredores de Mobilidade e Transporte',
    primarySphere: 'CONJUNTA',
    primaryOrgan: 'Prefeitura de {MUNICIPIO} (Mobilidade/Iluminação) + Guarda Municipal',
    secondaryOrgan: 'Polícia Militar ({UF}) — Policiamento Ostensivo em Corredores',
    competencyExplanation:
      'A infraestrutura do ponto e do trajeto (iluminação, abrigo, visibilidade) é competência municipal, enquanto o policiamento ostensivo preventivo no entorno de corredores e estações exige ação coordenada com a Polícia Militar estadual.',
    bureaucracyGapNote:
      'Trechos entre estações estaduais (trem/metrô) e ruas municipais concentram falhas de comunicação entre concessionárias, Prefeitura e PM.',
    legalBasis: [
      'CF/1988, Art. 144 (competência estadual ostensiva e municipal urbana)',
      'Lei nº 13.675/2018 (SUSP — compartilhamento de informações territoriais)',
      'Lei nº 12.527/2011 (LAI)'
    ],
    defaultSlaDays: 10
  },
  TERRENO_IMOVEL_ABANDONADO: {
    category: 'TERRENO_IMOVEL_ABANDONADO',
    categoryLabel: 'Terreno baldio, matagal ou imóvel abandonado',
    technicalTaxonomyCode: 'CPTED-ZEL-04',
    technicalTaxonomyLabel: 'Prevenção Situacional — Zeladoria Urbana e Controle de Espaços Degradados',
    primarySphere: 'MUNICIPIO',
    primaryOrgan: 'Prefeitura de {MUNICIPIO} — Fiscalização de Posturas e Zeladoria Urbana',
    secondaryOrgan: 'Guarda Municipal de {MUNICIPIO} (apoio à fiscalização)',
    competencyExplanation:
      'A fiscalização de terrenos sem muro/limpeza, notificação de manutenção e conservação de áreas públicas compete exclusivamente ao Município (poder de polícia administrativa urbanística).',
    bureaucracyGapNote:
      'Espaços degradados reduzem a vigilância natural do bairro, mas raramente entram na pauta das reuniões de segurança pública estadual por serem tratados como "mero problema de limpeza".',
    legalBasis: [
      'CF/1988, Art. 30, VIII (ordenamento territorial municipal)',
      'Lei nº 13.675/2018 (SUSP — prevenção social e situacional)'
    ],
    defaultSlaDays: 15
  },
  AUSENCIA_RONDA_PREVENTIVA: {
    category: 'AUSENCIA_RONDA_PREVENTIVA',
    categoryLabel: 'Ausência recorrente de ronda preventiva no trecho',
    technicalTaxonomyCode: 'SEG-OST-05',
    technicalTaxonomyLabel: 'Segurança Urbana — Planejamento de Patrulhamento Preventivo',
    primarySphere: 'CONJUNTA',
    primaryOrgan: 'Polícia Militar ({UF}) — Comando de Área / Batalhão Local',
    secondaryOrgan: 'Guarda Municipal de {MUNICIPIO} (policiamento ostensivo comunitário)',
    competencyExplanation:
      'O policiamento ostensivo e a preservação da ordem pública competem à Polícia Militar estadual (Art. 144, §5º), complementados pelo policiamento comunitário municipal (STF Tema 656 e EC 142/2026).',
    bureaucracyGapNote:
      'Como Estado e Município são entes autônomos sem hierarquia, a escala de rondas da PM e da Guarda frequentemente não cruza os micro-lugares sinalizados pelos moradores da periferia.',
    legalBasis: [
      'CF/1988, Art. 144, §5º e §8º',
      'STF Tema 656 (policiamento comunitário municipal)',
      'EC nº 142/2026 (ampliação da integração operacional)'
    ],
    defaultSlaDays: 12
  },
  REINCIDENCIA_FURTO_ROUBO_VIA: {
    category: 'REINCIDENCIA_FURTO_ROUBO_VIA',
    categoryLabel: 'Reincidência de furtos/roubos em via pública',
    technicalTaxonomyCode: 'SEG-PAT-06',
    technicalTaxonomyLabel: 'Segurança Pública — Padrão Recorrente de Crimes Patrimoniais em Via',
    primarySphere: 'ESTADO',
    primaryOrgan: 'Polícia Militar ({UF}) e Polícia Civil ({UF}) — Delegacia da Área',
    secondaryOrgan: 'Prefeitura de {MUNICIPIO} (prevenção situacional complementar)',
    competencyExplanation:
      'A prevenção ostensiva compete à Polícia Militar e a investigação criminal (inquérito e identificação de quadrilhas/receptação) compete exclusivamente à Polícia Civil estadual. Guardas Municipais não podem conduzir investigação criminal.',
    bureaucracyGapNote:
      'A subnotificação (quando moradores deixam de registrar B.O.) faz o trecho parecer "sem ocorrências" nos mapas oficiais, reduzindo o envio de viaturas e investigações.',
    legalBasis: [
      'CF/1988, Art. 144, §4º e §5º (Polícia Civil judiciária e PM ostensiva)',
      'STF Tema 656 (vedação de polícia judiciária às Guardas Municipais)',
      'Lei nº 13.675/2018 (SUSP)'
    ],
    defaultSlaDays: 10
  },
  CONFLITO_PERTURBACAO_ORDEM: {
    category: 'CONFLITO_PERTURBACAO_ORDEM',
    categoryLabel: 'Perturbação recorrente / ocupação desordenada de via',
    technicalTaxonomyCode: 'SEG-ORD-07',
    technicalTaxonomyLabel: 'Ordem Urbana — Fiscalização Integrada e Mediação Comunitária',
    primarySphere: 'CONJUNTA',
    primaryOrgan: 'Prefeitura de {MUNICIPIO} (Fiscalização Urbana / Guarda Municipal)',
    secondaryOrgan: 'Polícia Militar ({UF}) — Apoio à Ordem Pública',
    competencyExplanation:
      'A fiscalização de posturas municipais, ruído urbano e uso do espaço público cabe ao Município, com apoio da Polícia Militar quando há risco à integridade ou infração penal.',
    bureaucracyGapNote:
      'Cidadãos ficam presos no ciclo em que o 190 informa ser assunto da Prefeitura e a Prefeitura informa depender de apoio da PM — sem protocolo integrado visível.',
    legalBasis: [
      'CF/1988, Art. 30 e Art. 144',
      'Lei nº 13.675/2018 (SUSP — mediação de conflitos e atuação integrada)'
    ],
    defaultSlaDays: 10
  }
};
