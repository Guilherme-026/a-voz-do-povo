import { MunicipalityCatalogItem } from '../types/domain';

export const MUNICIPALITIES_CATALOG: MunicipalityCatalogItem[] = [
  {
    ibgeCode: '3550308',
    name: 'São Paulo',
    uf: 'SP',
    regionLabel: 'Região Metropolitana de São Paulo (Piloto)',
    isPilot: true,
    hasMunicipalGuard: true,
    zones: [
      'Zona Leste — Itaquera / Guaianases',
      'Zona Leste — São Mateus / Sapopemba',
      'Zona Sul — Capão Redondo / Jardim Ângela',
      'Zona Sul — Grajaú / Parelheiros',
      'Zona Norte — Brasilândia / Cachoeirinha',
      'Zona Oeste — Butantã / Rio Pequeno',
      'Região Central — Sé / República / Luz'
    ],
    officialChannels: {
      prefeituraZeladoria: {
        level: 1,
        label: 'Portal SP156 — Zeladoria e Iluminação',
        organ: 'Prefeitura de São Paulo (SP156)',
        sphere: 'MUNICIPIO',
        description: 'Canal oficial municipal para iluminação pública, limpeza, poda, fiscalização urbana e zeladoria.',
        url: 'https://sp156.prefeitura.sp.gov.br/',
        legalBasis: 'CF/1988, Art. 30',
        triggerAfterDays: 0
      },
      guardaMunicipal: {
        level: 1,
        label: 'GCM São Paulo — Policiamento Comunitário (153)',
        organ: 'Guarda Civil Metropolitana de São Paulo',
        sphere: 'MUNICIPIO',
        description: 'Atuação preventiva em equipamentos públicos, escolas, praças e policiamento comunitário urbano.',
        url: 'https://prefeitura.sp.gov.br/web/seguranca_urbana/',
        legalBasis: 'CF/1988, Art. 144, §8º; STF Tema 656; EC 142/2026',
        triggerAfterDays: 0
      },
      policiaMilitar: {
        level: 1,
        label: 'Polícia Militar do Estado de São Paulo (SSP-SP)',
        organ: 'Polícia Militar de São Paulo (PMESP)',
        sphere: 'ESTADO',
        description: 'Policiamento ostensivo preventivo. Emergências imediatas: ligue 190.',
        url: 'https://www.policiamilitar.sp.gov.br/',
        legalBasis: 'CF/1988, Art. 144, §5º',
        triggerAfterDays: 0
      },
      policiaCivil: {
        level: 1,
        label: 'Delegacia Eletrônica — Polícia Civil SP',
        organ: 'Polícia Civil do Estado de São Paulo',
        sphere: 'ESTADO',
        description: 'Registro oficial de Boletim de Ocorrência e investigação criminal (polícia judiciária).',
        url: 'https://www.delegaciaeletronica.policiacivil.sp.gov.br/',
        legalBasis: 'CF/1988, Art. 144, §4º',
        triggerAfterDays: 0
      },
      ouvidoriaMunicipal: {
        level: 2,
        label: 'Ouvidoria Geral do Município (CGM-SP)',
        organ: 'Controladoria Geral do Município de São Paulo',
        sphere: 'CONTROLE_EXTERNO',
        description: 'Cobrança formal quando solicitações de zeladoria/iluminação no SP156 vencem sem resolução.',
        url: 'https://prefeitura.sp.gov.br/web/controladoria_geral/w/ouvidoria_geral_do_municipio',
        legalBasis: 'Lei nº 13.460/2017 (Código de Defesa do Usuário de Serviço Público)',
        triggerAfterDays: 10
      },
      conseg: {
        level: 2,
        label: 'CONSEG-SP — Conselho Comunitário de Segurança',
        organ: 'Coordenadoria Estadual dos CONSEGs (SSP-SP)',
        sphere: 'CONTROLE_EXTERNO',
        description: 'Fórum oficial que reúne moradores, PM, Polícia Civil e Prefeitura para cobrar ações territoriais.',
        url: 'https://www.conseg.sp.gov.br/',
        legalBasis: 'Decreto Estadual SP nº 23.455/1985 e Lei nº 13.675/2018 (SUSP)',
        triggerAfterDays: 10
      },
      camaraMunicipal: {
        level: 3,
        label: 'Câmara Municipal de São Paulo — Fiscalização',
        organ: 'Câmara Municipal de São Paulo',
        sphere: 'CONTROLE_EXTERNO',
        description: 'Fiscalização do Executivo municipal e requerimentos de informação sobre contratos de iluminação/zeladoria.',
        url: 'https://www.saopaulo.sp.leg.br/',
        legalBasis: 'CF/1988, Art. 31',
        triggerAfterDays: 20
      },
      laiPortal: {
        level: 3,
        label: 'e-SIC / Lei de Acesso à Informação (SP)',
        organ: 'Serviço de Informações ao Cidadão (LAI)',
        sphere: 'CONTROLE_EXTERNO',
        description: 'Pedido formal de dados sobre escalas, contratos ou execução de serviços com prazo legal de 20 dias.',
        url: 'https://esic.prefeitura.sp.gov.br/',
        legalBasis: 'Lei nº 12.527/2011 (LAI)',
        triggerAfterDays: 20
      },
      ministerioPublico: {
        level: 4,
        label: 'Ouvidoria do Ministério Público de São Paulo',
        organ: 'Ministério Público do Estado de São Paulo (MPSP)',
        sphere: 'CONTROLE_EXTERNO',
        description: 'Representação coletiva em casos de omissão recorrente em serviços públicos essenciais ou controle externo.',
        url: 'https://www.mpsp.mp.br/ouvidoria',
        legalBasis: 'CF/1988, Art. 129, II e VII',
        triggerAfterDays: 30
      }
    }
  },
  {
    ibgeCode: '3518800',
    name: 'Guarulhos',
    uf: 'SP',
    regionLabel: 'Região Metropolitana de São Paulo',
    isPilot: true,
    hasMunicipalGuard: true,
    zones: [
      'Pimentas / Bonsucesso',
      'Jardim Presidente Dutra / Cumbica',
      'Taboão / São João',
      'Centro / Vila Galvão'
    ],
    officialChannels: {
      prefeituraZeladoria: {
        level: 1,
        label: 'Portal Fácil Digital — Prefeitura de Guarulhos',
        organ: 'Prefeitura de Guarulhos (Zeladoria / Iluminação)',
        sphere: 'MUNICIPIO',
        description: 'Abertura de chamados de manutenção urbana, iluminação e zeladoria municipal.',
        url: 'https://www.guarulhos.sp.gov.br/',
        legalBasis: 'CF/1988, Art. 30',
        triggerAfterDays: 0
      },
      guardaMunicipal: {
        level: 1,
        label: 'GCM Guarulhos (153)',
        organ: 'Guarda Civil Municipal de Guarulhos',
        sphere: 'MUNICIPIO',
        description: 'Policiamento preventivo comunitário e proteção de espaços públicos municipais.',
        url: 'https://www.guarulhos.sp.gov.br/',
        legalBasis: 'CF/1988, Art. 144, §8º; STF Tema 656; EC 142/2026',
        triggerAfterDays: 0
      },
      policiaMilitar: {
        level: 1,
        label: 'Polícia Militar do Estado de São Paulo',
        organ: 'Polícia Militar de São Paulo (PMESP)',
        sphere: 'ESTADO',
        description: 'Policiamento ostensivo estadual. Emergências imediatas: 190.',
        url: 'https://www.policiamilitar.sp.gov.br/',
        legalBasis: 'CF/1988, Art. 144, §5º',
        triggerAfterDays: 0
      },
      policiaCivil: {
        level: 1,
        label: 'Delegacia Eletrônica — Polícia Civil SP',
        organ: 'Polícia Civil do Estado de São Paulo',
        sphere: 'ESTADO',
        description: 'Boletins de ocorrência e investigação criminal.',
        url: 'https://www.delegaciaeletronica.policiacivil.sp.gov.br/',
        legalBasis: 'CF/1988, Art. 144, §4º',
        triggerAfterDays: 0
      },
      ouvidoriaMunicipal: {
        level: 2,
        label: 'Ouvidoria Municipal de Guarulhos',
        organ: 'Ouvidoria Geral de Guarulhos',
        sphere: 'CONTROLE_EXTERNO',
        description: 'Reclamação formal quando chamados municipais ficam sem retorno.',
        url: 'https://www.guarulhos.sp.gov.br/ouvidoria',
        legalBasis: 'Lei nº 13.460/2017',
        triggerAfterDays: 10
      },
      conseg: {
        level: 2,
        label: 'CONSEG Guarulhos (SSP-SP)',
        organ: 'Conselhos Comunitários de Segurança — SP',
        sphere: 'CONTROLE_EXTERNO',
        description: 'Cobrança comunitária integrada entre moradores, PM, Polícia Civil e Prefeitura.',
        url: 'https://www.conseg.sp.gov.br/',
        legalBasis: 'Lei nº 13.675/2018 (SUSP)',
        triggerAfterDays: 10
      },
      camaraMunicipal: {
        level: 3,
        label: 'Câmara Municipal de Guarulhos',
        organ: 'Câmara Municipal de Guarulhos',
        sphere: 'CONTROLE_EXTERNO',
        description: 'Acompanhamento legislativo e cobrança de execução orçamentária municipal.',
        url: 'https://www.guarulhos.sp.leg.br/',
        legalBasis: 'CF/1988, Art. 31',
        triggerAfterDays: 20
      },
      laiPortal: {
        level: 3,
        label: 'Fala.BR / Acesso à Informação (LAI)',
        organ: 'Plataforma Integrada de Ouvidoria e LAI',
        sphere: 'CONTROLE_EXTERNO',
        description: 'Pedido oficial de informação pública com prazo legal de resposta.',
        url: 'https://falabr.cgu.gov.br/',
        legalBasis: 'Lei nº 12.527/2011 (LAI)',
        triggerAfterDays: 20
      },
      ministerioPublico: {
        level: 4,
        label: 'Ouvidoria do Ministério Público de São Paulo',
        organ: 'Ministério Público do Estado de São Paulo (MPSP)',
        sphere: 'CONTROLE_EXTERNO',
        description: 'Encaminhamento de dossiê coletivo diante de omissão persistente.',
        url: 'https://www.mpsp.mp.br/ouvidoria',
        legalBasis: 'CF/1988, Art. 129',
        triggerAfterDays: 30
      }
    }
  },
  {
    ibgeCode: '3534401',
    name: 'Osasco',
    uf: 'SP',
    regionLabel: 'Região Metropolitana de São Paulo',
    isPilot: true,
    hasMunicipalGuard: true,
    zones: [
      'Zona Norte — Helena Maria / Munhoz Jr.',
      'Zona Sul — Novo Osasco / Conceição',
      'Jardim Veloso / Quitaúna',
      'Centro / Entorno Estação Osasco'
    ],
    officialChannels: {
      prefeituraZeladoria: {
        level: 1,
        label: 'Central 156 — Prefeitura de Osasco',
        organ: 'Prefeitura de Osasco (Zeladoria / Iluminação)',
        sphere: 'MUNICIPIO',
        description: 'Solicitação de manutenção de iluminação pública e zeladoria de vias.',
        url: 'https://osasco.sp.gov.br/',
        legalBasis: 'CF/1988, Art. 30',
        triggerAfterDays: 0
      },
      guardaMunicipal: {
        level: 1,
        label: 'GCM Osasco (153)',
        organ: 'Guarda Civil Municipal de Osasco',
        sphere: 'MUNICIPIO',
        description: 'Segurança urbana preventiva e rondas comunitárias no município.',
        url: 'https://osasco.sp.gov.br/',
        legalBasis: 'CF/1988, Art. 144, §8º; STF Tema 656',
        triggerAfterDays: 0
      },
      policiaMilitar: {
        level: 1,
        label: 'Polícia Militar de São Paulo (PMESP)',
        organ: 'Polícia Militar do Estado de São Paulo',
        sphere: 'ESTADO',
        description: 'Policiamento ostensivo estadual. Emergências: 190.',
        url: 'https://www.policiamilitar.sp.gov.br/',
        legalBasis: 'CF/1988, Art. 144, §5º',
        triggerAfterDays: 0
      },
      policiaCivil: {
        level: 1,
        label: 'Delegacia Eletrônica — Polícia Civil SP',
        organ: 'Polícia Civil do Estado de São Paulo',
        sphere: 'ESTADO',
        description: 'Registro de B.O. e investigação criminal.',
        url: 'https://www.delegaciaeletronica.policiacivil.sp.gov.br/',
        legalBasis: 'CF/1988, Art. 144, §4º',
        triggerAfterDays: 0
      },
      ouvidoriaMunicipal: {
        level: 2,
        label: 'Ouvidoria Municipal de Osasco',
        organ: 'Ouvidoria Geral de Osasco',
        sphere: 'CONTROLE_EXTERNO',
        description: 'Escalonamento de demandas municipais sem atendimento no prazo.',
        url: 'https://osasco.sp.gov.br/',
        legalBasis: 'Lei nº 13.460/2017',
        triggerAfterDays: 10
      },
      conseg: {
        level: 2,
        label: 'CONSEG Osasco (SSP-SP)',
        organ: 'Conselhos Comunitários de Segurança — SP',
        sphere: 'CONTROLE_EXTERNO',
        description: 'Pauta comunitária mensal junto às polícias estaduais e prefeitura.',
        url: 'https://www.conseg.sp.gov.br/',
        legalBasis: 'Lei nº 13.675/2018 (SUSP)',
        triggerAfterDays: 10
      },
      camaraMunicipal: {
        level: 3,
        label: 'Câmara Municipal de Osasco',
        organ: 'Câmara Municipal de Osasco',
        sphere: 'CONTROLE_EXTERNO',
        description: 'Fiscalização municipal e requerimentos públicos.',
        url: 'https://www.osasco.sp.leg.br/',
        legalBasis: 'CF/1988, Art. 31',
        triggerAfterDays: 20
      },
      laiPortal: {
        level: 3,
        label: 'Fala.BR / Pedido via LAI',
        organ: 'Serviço de Informação ao Cidadão (LAI)',
        sphere: 'CONTROLE_EXTERNO',
        description: 'Solicitação formal de dados de execução e manutenção (prazo legal: 20 dias).',
        url: 'https://falabr.cgu.gov.br/',
        legalBasis: 'Lei nº 12.527/2011 (LAI)',
        triggerAfterDays: 20
      },
      ministerioPublico: {
        level: 4,
        label: 'Ouvidoria do Ministério Público de São Paulo',
        organ: 'Ministério Público do Estado de São Paulo (MPSP)',
        sphere: 'CONTROLE_EXTERNO',
        description: 'Representação coletiva por omissão continuada.',
        url: 'https://www.mpsp.mp.br/ouvidoria',
        legalBasis: 'CF/1988, Art. 129',
        triggerAfterDays: 30
      }
    }
  },
  {
    ibgeCode: '3509502',
    name: 'Campinas',
    uf: 'SP',
    regionLabel: 'Interior de São Paulo (RMC)',
    isPilot: true,
    hasMunicipalGuard: true,
    zones: [
      'Região Ouro Verde',
      'Região Campo Grande',
      'Região Noroeste / Satélite Íris',
      'Centro / Entorno Terminal Central'
    ],
    officialChannels: {
      prefeituraZeladoria: {
        level: 1,
        label: 'Portal 156 — Prefeitura de Campinas',
        organ: 'Prefeitura de Campinas (Serviços Públicos)',
        sphere: 'MUNICIPIO',
        description: 'Canal oficial de zeladoria, iluminação pública e fiscalização de terrenos.',
        url: 'https://portal.campinas.sp.gov.br/',
        legalBasis: 'CF/1988, Art. 30',
        triggerAfterDays: 0
      },
      guardaMunicipal: {
        level: 1,
        label: 'Guarda Municipal de Campinas (153)',
        organ: 'Guarda Municipal de Campinas',
        sphere: 'MUNICIPIO',
        description: 'Policiamento comunitário e proteção de equipamentos municipais.',
        url: 'https://portal.campinas.sp.gov.br/',
        legalBasis: 'CF/1988, Art. 144, §8º; STF Tema 656',
        triggerAfterDays: 0
      },
      policiaMilitar: {
        level: 1,
        label: 'Polícia Militar de São Paulo (PMESP)',
        organ: 'Polícia Militar do Estado de São Paulo',
        sphere: 'ESTADO',
        description: 'Policiamento ostensivo estadual. Emergências: 190.',
        url: 'https://www.policiamilitar.sp.gov.br/',
        legalBasis: 'CF/1988, Art. 144, §5º',
        triggerAfterDays: 0
      },
      policiaCivil: {
        level: 1,
        label: 'Delegacia Eletrônica — Polícia Civil SP',
        organ: 'Polícia Civil do Estado de São Paulo',
        sphere: 'ESTADO',
        description: 'Investigação criminal e registro de ocorrências.',
        url: 'https://www.delegaciaeletronica.policiacivil.sp.gov.br/',
        legalBasis: 'CF/1988, Art. 144, §4º',
        triggerAfterDays: 0
      },
      ouvidoriaMunicipal: {
        level: 2,
        label: 'Ouvidoria Geral de Campinas',
        organ: 'Ouvidoria da Prefeitura de Campinas',
        sphere: 'CONTROLE_EXTERNO',
        description: 'Cobrança de protocolos 156 vencidos.',
        url: 'https://portal.campinas.sp.gov.br/',
        legalBasis: 'Lei nº 13.460/2017',
        triggerAfterDays: 10
      },
      conseg: {
        level: 2,
        label: 'CONSEG Campinas (SSP-SP)',
        organ: 'Conselhos Comunitários de Segurança — SP',
        sphere: 'CONTROLE_EXTERNO',
        description: 'Reuniões territoriais com PM, PC e Prefeitura.',
        url: 'https://www.conseg.sp.gov.br/',
        legalBasis: 'Lei nº 13.675/2018 (SUSP)',
        triggerAfterDays: 10
      },
      camaraMunicipal: {
        level: 3,
        label: 'Câmara Municipal de Campinas',
        organ: 'Câmara Municipal de Campinas',
        sphere: 'CONTROLE_EXTERNO',
        description: 'Fiscalização legislativa de serviços públicos municipais.',
        url: 'https://www.campinas.sp.leg.br/',
        legalBasis: 'CF/1988, Art. 31',
        triggerAfterDays: 20
      },
      laiPortal: {
        level: 3,
        label: 'e-SIC / Fala.BR (LAI)',
        organ: 'Acesso à Informação Pública',
        sphere: 'CONTROLE_EXTERNO',
        description: 'Pedido oficial de informações e cronogramas (prazo legal: 20 dias).',
        url: 'https://falabr.cgu.gov.br/',
        legalBasis: 'Lei nº 12.527/2011 (LAI)',
        triggerAfterDays: 20
      },
      ministerioPublico: {
        level: 4,
        label: 'Ouvidoria do Ministério Público de São Paulo',
        organ: 'Ministério Público do Estado de São Paulo (MPSP)',
        sphere: 'CONTROLE_EXTERNO',
        description: 'Controle externo e tutela coletiva.',
        url: 'https://www.mpsp.mp.br/ouvidoria',
        legalBasis: 'CF/1988, Art. 129',
        triggerAfterDays: 30
      }
    }
  },
  {
    ibgeCode: '3304557',
    name: 'Rio de Janeiro',
    uf: 'RJ',
    regionLabel: 'Região Metropolitana do Rio de Janeiro (Exemplo Nacional)',
    isPilot: false,
    hasMunicipalGuard: true,
    zones: [
      'Zona Norte — Madureira / Pavuna',
      'Zona Oeste — Campo Grande / Bangu',
      'Zona Norte — Tijuca / Méier',
      'Centro / Entorno Central do Brasil'
    ],
    officialChannels: {
      prefeituraZeladoria: {
        level: 1,
        label: 'Central 1746 — Prefeitura do Rio',
        organ: 'Prefeitura do Rio de Janeiro (1746 / Rioluz / Conservação)',
        sphere: 'MUNICIPIO',
        description: 'Canal oficial para iluminação pública (Rioluz), conservação e ordem pública municipal.',
        url: 'https://www.1746.rio/',
        legalBasis: 'CF/1988, Art. 30',
        triggerAfterDays: 0
      },
      guardaMunicipal: {
        level: 1,
        label: 'Guarda Municipal do Rio de Janeiro (GM-Rio)',
        organ: 'Guarda Municipal do Rio de Janeiro',
        sphere: 'MUNICIPIO',
        description: 'Ordenamento urbano, ronda escolar e policiamento preventivo comunitário.',
        url: 'https://www.rio.rj.gov.br/web/gmrio',
        legalBasis: 'CF/1988, Art. 144, §8º; STF Tema 656; EC 142/2026',
        triggerAfterDays: 0
      },
      policiaMilitar: {
        level: 1,
        label: 'Polícia Militar do Estado do Rio de Janeiro (SEPM)',
        organ: 'Polícia Militar do Estado do Rio de Janeiro (PMERJ)',
        sphere: 'ESTADO',
        description: 'Policiamento ostensivo estadual. Emergências imediatas: 190.',
        url: 'https://sepm.rj.gov.br/',
        legalBasis: 'CF/1988, Art. 144, §5º',
        triggerAfterDays: 0
      },
      policiaCivil: {
        level: 1,
        label: 'Delegacia Online — Polícia Civil RJ',
        organ: 'Polícia Civil do Estado do Rio de Janeiro (PCERJ)',
        sphere: 'ESTADO',
        description: 'Registro de ocorrências e investigação criminal.',
        url: 'https://delegaciaonline.pcivil.rj.gov.br/',
        legalBasis: 'CF/1988, Art. 144, §4º',
        triggerAfterDays: 0
      },
      ouvidoriaMunicipal: {
        level: 2,
        label: 'Ouvidoria da Prefeitura do Rio (1746)',
        organ: 'Controladoria / Ouvidoria Geral do Município do Rio',
        sphere: 'CONTROLE_EXTERNO',
        description: 'Escalonamento para chamados 1746 sem atendimento no prazo.',
        url: 'https://www.1746.rio/',
        legalBasis: 'Lei nº 13.460/2017',
        triggerAfterDays: 10
      },
      conseg: {
        level: 2,
        label: 'Conselhos Comunitários de Segurança (CCS — ISP-RJ)',
        organ: 'Instituto de Segurança Pública do RJ (ISP-RJ / CCS)',
        sphere: 'CONTROLE_EXTERNO',
        description: 'Reuniões mensais comunitárias de cobrança e diálogo com PMERJ, PCERJ e órgãos municipais.',
        url: 'https://www.isp.rj.gov.br/',
        legalBasis: 'Lei nº 13.675/2018 (SUSP)',
        triggerAfterDays: 10
      },
      camaraMunicipal: {
        level: 3,
        label: 'Câmara Municipal do Rio de Janeiro',
        organ: 'Câmara Municipal do Rio de Janeiro',
        sphere: 'CONTROLE_EXTERNO',
        description: 'Fiscalização legislativa de serviços municipais.',
        url: 'https://www.camara.rio/',
        legalBasis: 'CF/1988, Art. 31',
        triggerAfterDays: 20
      },
      laiPortal: {
        level: 3,
        label: 'Fala.BR / Lei de Acesso à Informação (LAI)',
        organ: 'Serviço de Informação ao Cidadão (LAI)',
        sphere: 'CONTROLE_EXTERNO',
        description: 'Pedido oficial de informações públicas (prazo legal de 20 dias).',
        url: 'https://falabr.cgu.gov.br/',
        legalBasis: 'Lei nº 12.527/2011 (LAI)',
        triggerAfterDays: 20
      },
      ministerioPublico: {
        level: 4,
        label: 'Ouvidoria do Ministério Público do Rio de Janeiro',
        organ: 'Ministério Público do Estado do Rio de Janeiro (MPRJ)',
        sphere: 'CONTROLE_EXTERNO',
        description: 'Tutela coletiva e controle externo diante de omissão persistente.',
        url: 'https://www.mprj.mp.br/comunicacao/ouvidoria',
        legalBasis: 'CF/1988, Art. 129',
        triggerAfterDays: 30
      }
    }
  }
];

export function findMunicipalityByIbge(ibgeCode: string): MunicipalityCatalogItem | undefined {
  return MUNICIPALITIES_CATALOG.find((m) => m.ibgeCode === ibgeCode);
}
