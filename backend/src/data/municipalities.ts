import crypto from 'node:crypto';
import { MunicipalityCatalogItem } from '../types/domain';

export const BRAZILIAN_UFS = [
  'AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO',
  'MA', 'MT', 'MS', 'MG', 'PA', 'PB', 'PR', 'PE', 'PI',
  'RJ', 'RN', 'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO'
] as const;

const STATE_SECURITY_LINKS: Record<string, { pmUrl: string; pcUrl: string; mpUrl: string; consegUrl: string }> = {
  SP: {
    pmUrl: 'https://www.policiamilitar.sp.gov.br/',
    pcUrl: 'https://www.delegaciaeletronica.policiacivil.sp.gov.br/',
    mpUrl: 'https://www.mpsp.mp.br/ouvidoria',
    consegUrl: 'https://www.conseg.sp.gov.br/'
  },
  RJ: {
    pmUrl: 'https://sepm.rj.gov.br/',
    pcUrl: 'https://delegaciaonline.pcivil.rj.gov.br/',
    mpUrl: 'https://www.mprj.mp.br/comunicacao/ouvidoria',
    consegUrl: 'https://www.isp.rj.gov.br/'
  },
  MG: {
    pmUrl: 'https://www.policiamilitar.mg.gov.br/',
    pcUrl: 'https://delegaciavirtual.sids.mg.gov.br/',
    mpUrl: 'https://www.mpmg.mp.br/portal/menu/servicos/ouvidoria/',
    consegUrl: 'https://www.seguranca.mg.gov.br/'
  },
  BA: {
    pmUrl: 'https://www.pm.ba.gov.br/',
    pcUrl: 'https://delegaciavirtual.sinesp.gov.br/',
    mpUrl: 'https://www.mpba.mp.br/ouvidoria',
    consegUrl: 'https://www.ssp.ba.gov.br/'
  },
  PE: {
    pmUrl: 'https://www.pm.pe.gov.br/',
    pcUrl: 'https://delegaciavirtual.sinesp.gov.br/',
    mpUrl: 'https://portal.mppe.mp.br/ouvidoria',
    consegUrl: 'https://www.sds.pe.gov.br/'
  },
  RS: {
    pmUrl: 'https://www.brigadamilitar.rs.gov.br/',
    pcUrl: 'https://www.delegaciaonline.rs.gov.br/',
    mpUrl: 'https://www.mprs.mp.br/ouvidoria/',
    consegUrl: 'https://ssp.rs.gov.br/'
  }
};

function getStateLinks(uf: string) {
  return (
    STATE_SECURITY_LINKS[uf.toUpperCase()] || {
      pmUrl: 'https://www.gov.br/mj/pt-br/assuntos/sua-seguranca/seguranca-publica',
      pcUrl: 'https://delegaciavirtual.sinesp.gov.br/',
      mpUrl: 'https://www.cnmp.mp.br/portal/institucional/ouvidoria',
      consegUrl: 'https://falabr.cgu.gov.br/'
    }
  );
}

function makeSpMunicipality(params: {
  ibgeCode: string;
  name: string;
  regionLabel: string;
  prefeituraUrl: string;
  ouvidoriaUrl: string;
  camaraUrl: string;
  zones: string[];
  hasMunicipalGuard?: boolean;
}): MunicipalityCatalogItem {
  const sp = getStateLinks('SP');
  return {
    ibgeCode: params.ibgeCode,
    name: params.name,
    uf: 'SP',
    regionLabel: params.regionLabel,
    isPilot: true,
    hasMunicipalGuard: params.hasMunicipalGuard ?? true,
    zones: params.zones,
    officialChannels: {
      prefeituraZeladoria: {
        level: 1,
        label: `Atendimento Municipal — Prefeitura de ${params.name}`,
        organ: `Prefeitura de ${params.name} (Zeladoria / Iluminação)`,
        sphere: 'MUNICIPIO',
        description: 'Canal oficial municipal para iluminação pública, limpeza, poda, fiscalização urbana e zeladoria.',
        url: params.prefeituraUrl,
        legalBasis: 'CF/1988, Art. 30',
        triggerAfterDays: 0
      },
      guardaMunicipal: {
        level: 1,
        label: `GCM ${params.name} (153)`,
        organ: `Guarda Civil Municipal de ${params.name}`,
        sphere: 'MUNICIPIO',
        description: 'Atuação preventiva em praças, escolas e policiamento ostensivo comunitário.',
        url: params.prefeituraUrl,
        legalBasis: 'CF/1988, Art. 144, §8º; STF Tema 656; EC 142/2026',
        triggerAfterDays: 0
      },
      policiaMilitar: {
        level: 1,
        label: 'Polícia Militar do Estado de São Paulo (PMESP)',
        organ: 'Polícia Militar de São Paulo (PMESP)',
        sphere: 'ESTADO',
        description: 'Policiamento ostensivo estadual. Emergências imediatas: ligue 190.',
        url: sp.pmUrl,
        legalBasis: 'CF/1988, Art. 144, §5º',
        triggerAfterDays: 0
      },
      policiaCivil: {
        level: 1,
        label: 'Delegacia Eletrônica — Polícia Civil SP',
        organ: 'Polícia Civil do Estado de São Paulo',
        sphere: 'ESTADO',
        description: 'Registro oficial de Boletim de Ocorrência e investigação criminal.',
        url: sp.pcUrl,
        legalBasis: 'CF/1988, Art. 144, §4º',
        triggerAfterDays: 0
      },
      ouvidoriaMunicipal: {
        level: 2,
        label: `Ouvidoria Municipal de ${params.name}`,
        organ: `Ouvidoria Geral de ${params.name}`,
        sphere: 'CONTROLE_EXTERNO',
        description: 'Cobrança formal quando solicitações de zeladoria/iluminação vencem sem resposta.',
        url: params.ouvidoriaUrl,
        legalBasis: 'Lei nº 13.460/2017',
        triggerAfterDays: 10
      },
      conseg: {
        level: 2,
        label: `CONSEG ${params.name} (SSP-SP)`,
        organ: 'Conselhos Comunitários de Segurança — SP',
        sphere: 'CONTROLE_EXTERNO',
        description: 'Fórum mensal que reúne moradores, PM, Polícia Civil e Prefeitura para cobrança territorial.',
        url: sp.consegUrl,
        legalBasis: 'Lei nº 13.675/2018 (SUSP)',
        triggerAfterDays: 10
      },
      camaraMunicipal: {
        level: 3,
        label: `Câmara Municipal de ${params.name}`,
        organ: `Câmara Municipal de ${params.name}`,
        sphere: 'CONTROLE_EXTERNO',
        description: 'Fiscalização legislativa de serviços públicos e contratos municipais.',
        url: params.camaraUrl,
        legalBasis: 'CF/1988, Art. 31',
        triggerAfterDays: 20
      },
      laiPortal: {
        level: 3,
        label: 'Fala.BR / Pedido via Lei de Acesso à Informação (LAI)',
        organ: 'Serviço de Informação ao Cidadão (LAI)',
        sphere: 'CONTROLE_EXTERNO',
        description: 'Pedido oficial de informações e cronogramas com prazo legal de resposta de 20 dias.',
        url: 'https://falabr.cgu.gov.br/',
        legalBasis: 'Lei nº 12.527/2011 (LAI)',
        triggerAfterDays: 20
      },
      ministerioPublico: {
        level: 4,
        label: 'Ouvidoria do Ministério Público de São Paulo',
        organ: 'Ministério Público do Estado de São Paulo (MPSP)',
        sphere: 'CONTROLE_EXTERNO',
        description: 'Representação coletiva em casos de omissão persistente ou controle externo.',
        url: sp.mpUrl,
        legalBasis: 'CF/1988, Art. 129, II e VII',
        triggerAfterDays: 30
      }
    }
  };
}

export function buildFallbackMunicipality(params: {
  name: string;
  uf: string;
  ibgeCode?: string;
  hasMunicipalGuard?: boolean;
}): MunicipalityCatalogItem {
  const cleanName = params.name.trim();
  const uf = params.uf.trim().toUpperCase();
  const stateLinks = getStateLinks(uf);
  const hashSuffix = crypto.createHash('sha1').update(`${cleanName.toLowerCase()}-${uf}`).digest('hex').slice(0, 4).toUpperCase();
  const ibgeCode = params.ibgeCode && /^\d{7}$/.test(params.ibgeCode) ? params.ibgeCode : `BR-${uf}-${hashSuffix}`;
  const hasGm = params.hasMunicipalGuard ?? false;

  return {
    ibgeCode,
    name: cleanName,
    uf,
    regionLabel: `Município brasileiro (${uf}) — Padrão Nacional`,
    isPilot: false,
    hasMunicipalGuard: hasGm,
    isCustomFallback: true,
    zones: ['Centro', 'Zona Norte', 'Zona Sul', 'Zona Leste', 'Zona Oeste', 'Região Periférica / Entorno'],
    officialChannels: {
      prefeituraZeladoria: {
        level: 1,
        label: `Prefeitura de ${cleanName}/${uf} (Ouvidoria / Fala.BR)`,
        organ: `Prefeitura de ${cleanName} (Zeladoria / Iluminação)`,
        sphere: 'MUNICIPIO',
        description: 'Canal de solicitação de manutenção urbana, iluminação pública e zeladoria municipal.',
        url: 'https://falabr.cgu.gov.br/',
        legalBasis: 'CF/1988, Art. 30',
        triggerAfterDays: 0
      },
      guardaMunicipal: {
        level: 1,
        label: hasGm ? `Guarda Municipal de ${cleanName} (153)` : `Policiamento Preventivo (${uf})`,
        organ: hasGm ? `Guarda Municipal de ${cleanName}` : `Polícia Militar (${uf}) + Prefeitura de ${cleanName}`,
        sphere: hasGm ? 'MUNICIPIO' : 'CONJUNTA',
        description: hasGm
          ? 'Atuação preventiva em equipamentos públicos e policiamento comunitário.'
          : 'Município sem Guarda Municipal cadastrada: prevenção urbana articulada com a PM estadual.',
        url: stateLinks.pmUrl,
        legalBasis: 'CF/1988, Art. 144; STF Tema 656; EC 142/2026',
        triggerAfterDays: 0
      },
      policiaMilitar: {
        level: 1,
        label: `Polícia Militar do Estado (${uf})`,
        organ: `Polícia Militar (${uf})`,
        sphere: 'ESTADO',
        description: 'Policiamento ostensivo estadual. Emergências imediatas: ligue 190.',
        url: stateLinks.pmUrl,
        legalBasis: 'CF/1988, Art. 144, §5º',
        triggerAfterDays: 0
      },
      policiaCivil: {
        level: 1,
        label: `Delegacia Virtual — Polícia Civil (${uf})`,
        organ: `Polícia Civil (${uf})`,
        sphere: 'ESTADO',
        description: 'Registro de Boletim de Ocorrência e investigação criminal.',
        url: stateLinks.pcUrl,
        legalBasis: 'CF/1988, Art. 144, §4º',
        triggerAfterDays: 0
      },
      ouvidoriaMunicipal: {
        level: 2,
        label: `Ouvidoria / Fala.BR (${cleanName}/${uf})`,
        organ: `Ouvidoria Pública / Fala.BR (${cleanName})`,
        sphere: 'CONTROLE_EXTERNO',
        description: 'Registro formal de cobrança quando solicitações municipais não recebem retorno no prazo.',
        url: 'https://falabr.cgu.gov.br/',
        legalBasis: 'Lei nº 13.460/2017',
        triggerAfterDays: 10
      },
      conseg: {
        level: 2,
        label: `Conselho Comunitário / Ouvidoria de Segurança (${uf})`,
        organ: `Conselho de Segurança / SSP (${uf})`,
        sphere: 'CONTROLE_EXTERNO',
        description: 'Canal de diálogo e cobrança comunitária junto às forças de segurança estaduais.',
        url: stateLinks.consegUrl,
        legalBasis: 'Lei nº 13.675/2018 (SUSP)',
        triggerAfterDays: 10
      },
      camaraMunicipal: {
        level: 3,
        label: `Câmara Municipal de ${cleanName} / Pedido via LAI`,
        organ: `Câmara Municipal de ${cleanName} / e-SIC`,
        sphere: 'CONTROLE_EXTERNO',
        description: 'Fiscalização do Executivo municipal e requerimentos formais com prazo legal.',
        url: 'https://falabr.cgu.gov.br/',
        legalBasis: 'CF/1988, Art. 31 e Lei nº 12.527/2011 (LAI)',
        triggerAfterDays: 20
      },
      laiPortal: {
        level: 3,
        label: 'Fala.BR — Lei de Acesso à Informação (LAI)',
        organ: 'Plataforma Integrada de Ouvidoria e Acesso à Informação',
        sphere: 'CONTROLE_EXTERNO',
        description: 'Pedido oficial de informação pública com prazo legal de resposta de 20 dias.',
        url: 'https://falabr.cgu.gov.br/',
        legalBasis: 'Lei nº 12.527/2011 (LAI)',
        triggerAfterDays: 20
      },
      ministerioPublico: {
        level: 4,
        label: `Ouvidoria do Ministério Público (${uf})`,
        organ: `Ministério Público (${uf})`,
        sphere: 'CONTROLE_EXTERNO',
        description: 'Tutela coletiva e controle externo diante de omissão persistente do poder público.',
        url: stateLinks.mpUrl,
        legalBasis: 'CF/1988, Art. 129',
        triggerAfterDays: 30
      }
    }
  };
}

export const MUNICIPALITIES_CATALOG: MunicipalityCatalogItem[] = [
  {
    ...makeSpMunicipality({
      ibgeCode: '3550308',
      name: 'São Paulo',
      regionLabel: 'Região Metropolitana de São Paulo (Piloto)',
      prefeituraUrl: 'https://sp156.prefeitura.sp.gov.br/',
      ouvidoriaUrl: 'https://prefeitura.sp.gov.br/web/controladoria_geral/w/ouvidoria_geral_do_municipio',
      camaraUrl: 'https://www.saopaulo.sp.leg.br/',
      zones: [
        'Zona Leste — Itaquera / Guaianases',
        'Zona Leste — Cidade Tiradentes / São Mateus',
        'Zona Sul — Capão Redondo / Jardim Ângela',
        'Zona Sul — Grajaú / Parelheiros',
        'Zona Norte — Brasilândia / Cachoeirinha',
        'Zona Oeste — Butantã / Rio Pequeno',
        'Região Central — Sé / República / Luz'
      ]
    }),
    officialChannels: {
      ...makeSpMunicipality({
        ibgeCode: '3550308',
        name: 'São Paulo',
        regionLabel: 'Região Metropolitana de São Paulo (Piloto)',
        prefeituraUrl: 'https://sp156.prefeitura.sp.gov.br/',
        ouvidoriaUrl: 'https://prefeitura.sp.gov.br/web/controladoria_geral/w/ouvidoria_geral_do_municipio',
        camaraUrl: 'https://www.saopaulo.sp.leg.br/',
        zones: []
      }).officialChannels,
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
      laiPortal: {
        level: 3,
        label: 'e-SIC / Lei de Acesso à Informação (SP)',
        organ: 'Serviço de Informações ao Cidadão (LAI — SP)',
        sphere: 'CONTROLE_EXTERNO',
        description: 'Pedido formal de dados sobre escalas, contratos ou execução de serviços com prazo legal de 20 dias.',
        url: 'https://esic.prefeitura.sp.gov.br/',
        legalBasis: 'Lei nº 12.527/2011 (LAI)',
        triggerAfterDays: 20
      }
    }
  },
  makeSpMunicipality({
    ibgeCode: '3518800',
    name: 'Guarulhos',
    regionLabel: 'Região Metropolitana de São Paulo',
    prefeituraUrl: 'https://www.guarulhos.sp.gov.br/',
    ouvidoriaUrl: 'https://www.guarulhos.sp.gov.br/ouvidoria',
    camaraUrl: 'https://www.guarulhos.sp.leg.br/',
    zones: ['Pimentas / Bonsucesso', 'Jardim Presidente Dutra / Cumbica', 'Taboão / São João', 'Centro / Vila Galvão']
  }),
  makeSpMunicipality({
    ibgeCode: '3534401',
    name: 'Osasco',
    regionLabel: 'Região Metropolitana de São Paulo',
    prefeituraUrl: 'https://osasco.sp.gov.br/',
    ouvidoriaUrl: 'https://osasco.sp.gov.br/',
    camaraUrl: 'https://www.osasco.sp.leg.br/',
    zones: ['Zona Norte — Helena Maria / Munhoz Jr.', 'Zona Sul — Novo Osasco / Conceição', 'Jardim Veloso / Quitaúna', 'Centro / Entorno Estação Osasco']
  }),
  makeSpMunicipality({
    ibgeCode: '3547809',
    name: 'Santo André',
    regionLabel: 'ABC Paulista (RMSP)',
    prefeituraUrl: 'https://www.santoandre.sp.gov.br/',
    ouvidoriaUrl: 'https://www.santoandre.sp.gov.br/',
    camaraUrl: 'https://www.cmsandre.sp.gov.br/',
    zones: ['Jardim Santo André / Recreio da Borda', 'Parque Capuava / Utinga', 'Vila Luzita / Cata Preta', 'Centro / Entorno Estação Prefeito Celso Daniel']
  }),
  makeSpMunicipality({
    ibgeCode: '3548708',
    name: 'São Bernardo do Campo',
    regionLabel: 'ABC Paulista (RMSP)',
    prefeituraUrl: 'https://www.saobernardo.sp.gov.br/',
    ouvidoriaUrl: 'https://www.saobernardo.sp.gov.br/',
    camaraUrl: 'https://www.camarasbc.sp.gov.br/',
    zones: ['Alvarenga / Cooperativa', 'Montanhão / Ferrazópolis', 'Riacho Grande', 'Centro / Rudge Ramos']
  }),
  makeSpMunicipality({
    ibgeCode: '3529401',
    name: 'Mauá',
    regionLabel: 'ABC Paulista (RMSP)',
    prefeituraUrl: 'https://www.maua.sp.gov.br/',
    ouvidoriaUrl: 'https://www.maua.sp.gov.br/',
    camaraUrl: 'https://www.camaramaua.sp.gov.br/',
    zones: ['Jardim Zaíra', 'Parque São Vicente', 'Jardim Itapark / Feital', 'Centro / Entorno Estação Mauá']
  }),
  makeSpMunicipality({
    ibgeCode: '3513801',
    name: 'Diadema',
    regionLabel: 'ABC Paulista (RMSP)',
    prefeituraUrl: 'https://portal.diadema.sp.gov.br/',
    ouvidoriaUrl: 'https://portal.diadema.sp.gov.br/',
    camaraUrl: 'https://www.cmdiadema.sp.gov.br/',
    zones: ['Eldorado / Inamar', 'Serraria / Conceição', 'Piraporinha / Canhema', 'Centro / Terminal Diadema']
  }),
  makeSpMunicipality({
    ibgeCode: '3509502',
    name: 'Campinas',
    regionLabel: 'Região Metropolitana de Campinas (SP)',
    prefeituraUrl: 'https://portal.campinas.sp.gov.br/',
    ouvidoriaUrl: 'https://portal.campinas.sp.gov.br/',
    camaraUrl: 'https://www.campinas.sp.leg.br/',
    zones: ['Região Ouro Verde', 'Região Campo Grande', 'Região Noroeste / Satélite Íris', 'Centro / Entorno Terminal Central']
  }),
  makeSpMunicipality({
    ibgeCode: '3548500',
    name: 'Santos',
    regionLabel: 'Baixada Santista (SP)',
    prefeituraUrl: 'https://www.santos.sp.gov.br/',
    ouvidoriaUrl: 'https://www.santos.sp.gov.br/',
    camaraUrl: 'https://www.camarasantos.sp.gov.br/',
    zones: ['Zona Noroeste — Bom Retiro / Rádio Clube', 'Morros — Nova Cintra / São Bento', 'Centro Histórico / Valongo', 'Orla / Gonzaga']
  }),
  {
    ibgeCode: '3304557',
    name: 'Rio de Janeiro',
    uf: 'RJ',
    regionLabel: 'Região Metropolitana do Rio de Janeiro (Nacional)',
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
  },
  {
    ...buildFallbackMunicipality({
      ibgeCode: '3106200',
      name: 'Belo Horizonte',
      uf: 'MG',
      hasMunicipalGuard: true
    }),
    regionLabel: 'Região Metropolitana de Belo Horizonte (Nacional)',
    isCustomFallback: false,
    zones: ['Venda Nova', 'Barreiro', 'Norte / Aarão Reis', 'Centro / Rodoviária']
  },
  {
    ...buildFallbackMunicipality({
      ibgeCode: '2927408',
      name: 'Salvador',
      uf: 'BA',
      hasMunicipalGuard: true
    }),
    regionLabel: 'Região Metropolitana de Salvador (Nacional)',
    isCustomFallback: false,
    zones: ['Subúrbio Ferroviário', 'Cajazeiras', 'Liberdade / San Martin', 'Centro / Estação da Lapa']
  },
  {
    ...buildFallbackMunicipality({
      ibgeCode: '2611606',
      name: 'Recife',
      uf: 'PE',
      hasMunicipalGuard: true
    }),
    regionLabel: 'Região Metropolitana do Recife (Nacional)',
    isCustomFallback: false,
    zones: ['Ibura / Cohab', 'Casa Amarela / Alto José do Pinho', 'Afogados / Estância', 'Centro / Joana Bezerra']
  },
  {
    ...buildFallbackMunicipality({
      ibgeCode: '4314902',
      name: 'Porto Alegre',
      uf: 'RS',
      hasMunicipalGuard: true
    }),
    regionLabel: 'Região Metropolitana de Porto Alegre (Nacional)',
    isCustomFallback: false,
    zones: ['Restinga / Extremo Sul', 'Rubem Berta / Zona Norte', 'Lomba do Pinheiro', 'Centro Histórico']
  }
];

export function findMunicipalityByIbge(ibgeCode: string): MunicipalityCatalogItem | undefined {
  return MUNICIPALITIES_CATALOG.find((m) => m.ibgeCode === ibgeCode);
}
