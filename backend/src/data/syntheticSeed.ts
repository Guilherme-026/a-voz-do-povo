import crypto from 'node:crypto';
import { CorroborationRecord, TerritorialSignal } from '../types/domain';
import { findMunicipalityByIbge } from './municipalities';
import { classifySignalDePara } from '../engines/deParaEngine';

function hoursAgoIso(hours: number): string {
  return new Date(Date.now() - hours * 60 * 60 * 1000).toISOString();
}

function daysAgoIso(days: number): string {
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();
}

const SYNTHETIC_NOTE =
  'DADO SINTÉTICO (DEMO): Publicação fictícia para demonstrar a timeline de portais comunitários e o lembrete real de cobrança no Hackathon de Natal — Papo de Dev RJ 2026.';

export function buildSyntheticSeedData(): {
  signals: TerritorialSignal[];
  corroborations: CorroborationRecord[];
} {
  const sp = findMunicipalityByIbge('3550308')!;
  const guarulhos = findMunicipalityByIbge('3518800')!;
  const osasco = findMunicipalityByIbge('3534401')!;
  const rio = findMunicipalityByIbge('3304557')!;

  const makeLinkEvidence = (id: string, url: string, caption: string, verifiedAt: string) => ({
    id,
    type: 'LINK_PUBLICO' as const,
    sha256: crypto.createHash('sha256').update(url, 'utf8').digest('hex'),
    mimeType: null,
    originalBytes: null,
    sanitizedBytes: null,
    exifStripped: false,
    removedMetadataTags: [],
    publicUrl: url,
    dataUrl: null,
    caption,
    isSyntheticDemo: true,
    verifiedAt
  });

  const s1Created = daysAgoIso(18);
  const s2Created = hoursAgoIso(6);
  const s3Created = hoursAgoIso(2);
  const s4Created = daysAgoIso(12);
  const s5Created = daysAgoIso(25);
  const s5Resolved = daysAgoIso(2);
  const s6Created = daysAgoIso(5);

  const signals: TerritorialSignal[] = [
    {
      id: 'sig_demo_sp_001',
      protocolCode: 'AVP-3550308-0001',
      portalId: 'portal-zl-alerta',
      postType: 'COBRANCA_BAIRRO',
      authorRole: 'PORTAL_COMUNITARIO',
      headline: 'Passarela da estação em Itaquera segue às escuras — protocolo no 156 passou do prazo',
      ibgeCode: sp.ibgeCode,
      municipalityName: sp.name,
      uf: sp.uf,
      zone: 'Zona Leste — Itaquera / Guaianases',
      locationReference: 'Passarela e corredor de pedestres no acesso norte à estação de trem (DEMO)',
      category: 'ILUMINACAO_PUBLICA',
      shift: 'NOITE',
      description:
        'Seguidores enviaram novos relatos hoje à noite: sequência de postes continua apagada no trajeto entre a estação e o ponto de ônibus. Como o protocolo no 156 já passou de 10 dias sem troca das luminárias, o lembrete liberou a cobrança na Ouvidoria.',
      status: 'ESCALONAVEL',
      protocolTracking: {
        confirmedStage: 1,
        lastConfirmedAt: daysAgoIso(14),
        lastConfirmedChannel: 'Portal SP156 (Prefeitura)',
        lastConfirmedNote: 'Moradores confirmaram abertura de chamado no SP156 há 14 dias sem troca das lâmpadas (DEMO).'
      },
      corroborationCount: 7,
      voicesCount: 2,
      isSyntheticDemo: true,
      syntheticOriginNote: SYNTHETIC_NOTE,
      createdAt: s1Created,
      updatedAt: hoursAgoIso(3),
      resolvedAt: null,
      resolutionSummary: null,
      dePara: classifySignalDePara('ILUMINACAO_PUBLICA', sp),
      evidence: makeLinkEvidence(
        'ev_demo_001',
        'https://repositorio.fgv.br/items/5c619ad4-d257-4d66-9e02-50e547cb017c',
        'Estudo público (FGV) sobre redução de vulnerabilidade com iluminação em corredores noturnos.',
        s1Created
      ),
      auditLog: [
        {
          id: 'aud_001_1',
          timestamp: s1Created,
          action: 'SINAL_CRIADO',
          actorType: 'PORTAL_COMUNITARIO',
          summary: 'Publicado no canal Alerta Zona Leste SP (DEMO).'
        },
        {
          id: 'aud_001_2',
          timestamp: daysAgoIso(14),
          action: 'PROTOCOLO_CONFIRMADO',
          actorType: 'CIDADAO_ANONIMO',
          summary: 'Protocolo real confirmado no Passo 1 (Portal SP156) há 14 dias (DEMO).'
        }
      ]
    },
    {
      id: 'sig_demo_sp_003',
      protocolCode: 'AVP-3550308-0003',
      portalId: 'portal-olho-transporte',
      postType: 'TRANSPORTE_VIA',
      authorRole: 'SEGUIDOR_ANONIMO',
      headline: 'Ponto de ônibus na saída do terminal na Brasilândia sem abrigo e sem luz na madrugada',
      ibgeCode: sp.ibgeCode,
      municipalityName: sp.name,
      uf: sp.uf,
      zone: 'Zona Norte — Brasilândia / Cachoeirinha',
      locationReference: 'Corredor de parada de ônibus em avenida de acesso ao terminal (DEMO)',
      category: 'PONTO_ONIBUS_ESTACAO',
      shift: 'MADRUGADA',
      description:
        'Quem sai às 5h da manhã está esperando no escuro e na chuva porque o abrigo está quebrado e não tem ronda por perto. Ainda ninguém confirmou protocolo na Prefeitura — quem puder copiar o texto pronto e abrir no 156 ajuda muito!',
      status: 'CONSOLIDADO',
      protocolTracking: {
        confirmedStage: 0,
        lastConfirmedAt: null,
        lastConfirmedChannel: null,
        lastConfirmedNote: null
      },
      corroborationCount: 4,
      voicesCount: 0,
      isSyntheticDemo: true,
      syntheticOriginNote: SYNTHETIC_NOTE,
      createdAt: s3Created,
      updatedAt: hoursAgoIso(1),
      resolvedAt: null,
      resolutionSummary: null,
      dePara: classifySignalDePara('PONTO_ONIBUS_ESTACAO', sp),
      evidence: null,
      auditLog: [
        {
          id: 'aud_003_1',
          timestamp: s3Created,
          action: 'SINAL_CRIADO',
          actorType: 'CIDADAO_ANONIMO',
          summary: 'Alerta de seguidor publicado no canal Olho no Trem & Ônibus (DEMO).'
        }
      ]
    },
    {
      id: 'sig_demo_sp_002',
      protocolCode: 'AVP-3550308-0002',
      portalId: 'portal-voz-sul',
      postType: 'NOTICIA_PORTAL',
      authorRole: 'PORTAL_COMUNITARIO',
      headline: 'Pais relatam árvore tampando poste na saída noturna da escola no Capão Redondo',
      ibgeCode: sp.ibgeCode,
      municipalityName: sp.name,
      uf: sp.uf,
      zone: 'Zona Sul — Capão Redondo / Jardim Ângela',
      locationReference: 'Entorno de escola pública municipal e ponto final de ônibus (DEMO)',
      category: 'ENTORNO_ESCOLAR',
      shift: 'NOITE',
      description:
        'Atenção pais e alunos do turno da noite: galhos altos estão bloqueando a luz do poste bem na esquina da escola. Ainda não há protocolo registrado — vamos juntar confirmações hoje para protocolar na Subprefeitura.',
      status: 'CONSOLIDADO',
      protocolTracking: {
        confirmedStage: 0,
        lastConfirmedAt: null,
        lastConfirmedChannel: null,
        lastConfirmedNote: null
      },
      corroborationCount: 5,
      voicesCount: 1,
      isSyntheticDemo: true,
      syntheticOriginNote: SYNTHETIC_NOTE,
      createdAt: s2Created,
      updatedAt: hoursAgoIso(4),
      resolvedAt: null,
      resolutionSummary: null,
      dePara: classifySignalDePara('ENTORNO_ESCOLAR', sp),
      evidence: null,
      auditLog: [
        {
          id: 'aud_002_1',
          timestamp: s2Created,
          action: 'SINAL_CRIADO',
          actorType: 'PORTAL_COMUNITARIO',
          summary: 'Aviso comunitário publicado no canal Voz da Zona Sul & Escolas (DEMO).'
        }
      ]
    },
    {
      id: 'sig_demo_gru_004',
      protocolCode: 'AVP-3518800-0004',
      portalId: 'portal-abc-guarulhos',
      postType: 'ALERTA_AGORA',
      authorRole: 'SEGUIDOR_ANONIMO',
      headline: 'Atenção no embarque em Pimentas (Guarulhos): relatos de furto de celular no fim da tarde',
      ibgeCode: guarulhos.ibgeCode,
      municipalityName: guarulhos.name,
      uf: guarulhos.uf,
      zone: 'Pimentas / Bonsucesso',
      locationReference: 'Trecho comercial de acesso à parada intermunicipal (DEMO)',
      category: 'REINCIDENCIA_FURTO_ROUBO_VIA',
      shift: 'TARDE',
      description:
        'Moradores alertam para aglomeração e furtos de celular entre 17h30 e 19h30 no embarque. Um grupo já levou o pedido à companhia da PM há 11 dias — lembrete ativo para cobrar pauta na próxima reunião do CONSEG Guarulhos.',
      status: 'ESCALONAVEL',
      protocolTracking: {
        confirmedStage: 1,
        lastConfirmedAt: daysAgoIso(11),
        lastConfirmedChannel: 'Polícia Militar / Companhia Local',
        lastConfirmedNote: 'Solicitação de reforço de ronda encaminhada à PM há 11 dias (DEMO).'
      },
      corroborationCount: 6,
      voicesCount: 1,
      isSyntheticDemo: true,
      syntheticOriginNote: SYNTHETIC_NOTE,
      createdAt: s4Created,
      updatedAt: daysAgoIso(1),
      resolvedAt: null,
      resolutionSummary: null,
      dePara: classifySignalDePara('REINCIDENCIA_FURTO_ROUBO_VIA', guarulhos),
      evidence: makeLinkEvidence(
        'ev_demo_004',
        'https://publicacoes.forumseguranca.org.br/items/bb542342-3cf8-47a5-a51d-a0eb911914b9',
        'Contexto oficial (20º Anuário FBSP 2026) sobre furtos e roubos de celulares no Brasil.',
        s4Created
      ),
      auditLog: [
        {
          id: 'aud_004_1',
          timestamp: s4Created,
          action: 'SINAL_CRIADO',
          actorType: 'CIDADAO_ANONIMO',
          summary: 'Alerta publicado no Radar Grande SP & ABC (DEMO).'
        },
        {
          id: 'aud_004_2',
          timestamp: daysAgoIso(11),
          action: 'PROTOCOLO_CONFIRMADO',
          actorType: 'CIDADAO_ANONIMO',
          summary: 'Protocolo confirmado no Passo 1 (PM-SP) há 11 dias (DEMO).'
        }
      ]
    },
    {
      id: 'sig_demo_osa_005',
      protocolCode: 'AVP-3534401-0005',
      portalId: 'portal-abc-guarulhos',
      postType: 'CONQUISTA',
      authorRole: 'PORTAL_COMUNITARIO',
      headline: 'Vitória no Novo Osasco: mato cortado e 3 luminárias LED trocadas perto da creche!',
      ibgeCode: osasco.ibgeCode,
      municipalityName: osasco.name,
      uf: osasco.uf,
      zone: 'Zona Sul — Novo Osasco / Conceição',
      locationReference: 'Praça comunitária e calçada de acesso a creche municipal (DEMO)',
      category: 'TERRENO_IMOVEL_ABANDONADO',
      shift: 'RECORRENTE',
      description:
        'Depois de 6 moradores confirmarem o ponto e o portal levar o dossiê pronto à Ouvidoria de Osasco, a equipe fez a capina e trocou 3 luminárias queimadas. Exemplo demonstrativo de como a pressão organizada funciona.',
      status: 'RESOLVIDO',
      protocolTracking: {
        confirmedStage: 2,
        lastConfirmedAt: daysAgoIso(10),
        lastConfirmedChannel: 'Ouvidoria Municipal de Osasco',
        lastConfirmedNote: 'Dossiê entregue na Ouvidoria após 1º protocolo sem retorno (DEMO).'
      },
      corroborationCount: 6,
      voicesCount: 0,
      isSyntheticDemo: true,
      syntheticOriginNote: SYNTHETIC_NOTE,
      createdAt: s5Created,
      updatedAt: s5Resolved,
      resolvedAt: s5Resolved,
      resolutionSummary:
        'Exemplo demonstrativo (DEMO): capina concluída e 3 luminárias LED instaladas na praça após cobrança na Ouvidoria.',
      dePara: classifySignalDePara('TERRENO_IMOVEL_ABANDONADO', osasco),
      evidence: null,
      auditLog: [
        {
          id: 'aud_005_1',
          timestamp: s5Created,
          action: 'SINAL_CRIADO',
          actorType: 'PORTAL_COMUNITARIO',
          summary: 'Publicado no Radar Grande SP & ABC (DEMO).'
        },
        {
          id: 'aud_005_2',
          timestamp: s5Resolved,
          action: 'STATUS_ATUALIZADO',
          actorType: 'REVISAO_DEMO',
          summary: 'Conquista registrada: capina e iluminação LED concluídas (DEMO).'
        }
      ]
    },
    {
      id: 'sig_demo_rj_006',
      protocolCode: 'AVP-3304557-0006',
      portalId: 'portal-rj-comunidade',
      postType: 'COBRANCA_BAIRRO',
      authorRole: 'PORTAL_COMUNITARIO',
      headline: 'Saída lateral da estação em Madureira entra na pauta do Conselho Comunitário (RJ)',
      ibgeCode: rio.ibgeCode,
      municipalityName: rio.name,
      uf: rio.uf,
      zone: 'Zona Norte — Madureira / Pavuna',
      locationReference: 'Acesso lateral a estação ferroviária e ponto de integração (DEMO)',
      category: 'AUSENCIA_RONDA_PREVENTIVA',
      shift: 'NOITE',
      description:
        'Moradores da Zona Norte relataram falta de patrulhamento na saída noturna da estação. O pedido foi protocolado na pauta do Conselho Comunitário há 3 dias — estamos dentro do prazo aguardando resposta.',
      status: 'ACAO_REGISTRADA',
      protocolTracking: {
        confirmedStage: 1,
        lastConfirmedAt: daysAgoIso(3),
        lastConfirmedChannel: 'Conselho Comunitário de Segurança (CCS / ISP-RJ)',
        lastConfirmedNote: 'Pauta protocolada no CCS há 3 dias — aguardando retorno da ronda conjunta (DEMO).'
      },
      corroborationCount: 4,
      voicesCount: 0,
      isSyntheticDemo: true,
      syntheticOriginNote: SYNTHETIC_NOTE,
      createdAt: s6Created,
      updatedAt: daysAgoIso(1),
      resolvedAt: null,
      resolutionSummary: null,
      dePara: classifySignalDePara('AUSENCIA_RONDA_PREVENTIVA', rio),
      evidence: null,
      auditLog: [
        {
          id: 'aud_006_1',
          timestamp: s6Created,
          action: 'SINAL_CRIADO',
          actorType: 'PORTAL_COMUNITARIO',
          summary: 'Publicado no canal Papo de Bairro RJ (DEMO).'
        },
        {
          id: 'aud_006_2',
          timestamp: daysAgoIso(3),
          action: 'PROTOCOLO_CONFIRMADO',
          actorType: 'PORTAL_COMUNITARIO',
          summary: 'Pauta protocolada no Passo 1 (CCS / ISP-RJ) há 3 dias (DEMO).'
        }
      ]
    }
  ];

  const corroborations: CorroborationRecord[] = [
    {
      id: 'cor_demo_001',
      signalId: 'sig_demo_sp_001',
      createdAt: daysAgoIso(6),
      shiftObserved: 'NOITE',
      contextNote: 'Passei às 20h30 ontem e continua um breu total na passarela (DEMO).',
      isSyntheticDemo: true
    },
    {
      id: 'cor_demo_002',
      signalId: 'sig_demo_sp_001',
      createdAt: daysAgoIso(2),
      shiftObserved: 'MADRUGADA',
      contextNote: 'Antes das 6h também segue apagado no caminho do trabalho (DEMO).',
      isSyntheticDemo: true
    },
    {
      id: 'cor_demo_003',
      signalId: 'sig_demo_sp_002',
      createdAt: hoursAgoIso(3),
      shiftObserved: 'NOITE',
      contextNote: 'Os galhos tampam toda a luz bem na hora da saída das 22h (DEMO).',
      isSyntheticDemo: true
    },
    {
      id: 'cor_demo_004',
      signalId: 'sig_demo_gru_004',
      createdAt: daysAgoIso(4),
      shiftObserved: 'TARDE',
      contextNote: 'Fila muito cheia no embarque sem visibilidade nem ronda (DEMO).',
      isSyntheticDemo: true
    }
  ];

  return { signals, corroborations };
}
