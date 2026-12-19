import crypto from 'node:crypto';
import { CorroborationRecord, TerritorialSignal } from '../types/domain';
import { findMunicipalityByIbge } from './municipalities';
import { classifySignalDePara } from '../engines/deParaEngine';

function daysAgoIso(days: number): string {
  const date = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
  return date.toISOString();
}

const SYNTHETIC_NOTE =
  'DADO SINTÉTICO (DEMO): Registro fictício gerado para demonstrar o fluxo completo de classificação De/Para, corroboração, SLA e escalonamento no Hackathon de Natal — Papo de Dev RJ 2026. Não representa pessoa, endereço residencial ou ocorrência policial real.';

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

  const s1Created = daysAgoIso(24);
  const s2Created = daysAgoIso(14);
  const s3Created = daysAgoIso(5);
  const s4Created = daysAgoIso(19);
  const s5Created = daysAgoIso(28);
  const s5Resolved = daysAgoIso(3);
  const s6Created = daysAgoIso(12);

  const signals: TerritorialSignal[] = [
    {
      id: 'sig_demo_sp_001',
      protocolCode: 'AVP-3550308-0001',
      ibgeCode: sp.ibgeCode,
      municipalityName: sp.name,
      uf: sp.uf,
      zone: 'Zona Leste — Itaquera / Guaianases',
      locationReference: 'Passarela e corredor de pedestres no acesso norte à estação de trem (ponto demonstrativo)',
      category: 'ILUMINACAO_PUBLICA',
      shift: 'NOITE',
      description:
        'Sequência de postes apagados há semanas no trajeto de pedestres entre a estação e o ponto de ônibus. Moradores relatam baixa visibilidade após as 19h e desconhecimento sobre qual órgão acionar.',
      status: 'ESCALONAVEL',
      corroborationCount: 7,
      isSyntheticDemo: true,
      syntheticOriginNote: SYNTHETIC_NOTE,
      createdAt: s1Created,
      updatedAt: daysAgoIso(2),
      resolvedAt: null,
      resolutionSummary: null,
      dePara: classifySignalDePara('ILUMINACAO_PUBLICA', sp),
      evidence: makeLinkEvidence(
        'ev_demo_001',
        'https://repositorio.fgv.br/items/5c619ad4-d257-4d66-9e02-50e547cb017c',
        'Referência técnica ilustrativa (DEMO) sobre impacto de iluminação pública em corredores noturnos.',
        s1Created
      ),
      auditLog: [
        {
          id: 'aud_001_1',
          timestamp: s1Created,
          action: 'SINAL_CRIADO',
          actorType: 'CIDADAO_ANONIMO',
          summary: 'Sinal territorial anônimo registrado (DADO SINTÉTICO DEMO) e aprovado pelo PII Guardrail.'
        },
        {
          id: 'aud_001_2',
          timestamp: s1Created,
          action: 'DE_PARA_CLASSIFICADO',
          actorType: 'MOTOR_SISTEMA',
          summary: 'Classificado em CPTED-ILUM-01 → Esfera primária: MUNICIPIO (Prefeitura de São Paulo — Iluminação Pública).'
        },
        {
          id: 'aud_001_3',
          timestamp: daysAgoIso(12),
          action: 'CORROBORACAO_COMUNITARIA',
          actorType: 'CIDADAO_ANONIMO',
          summary: 'Convergência atingida: 7 confirmações comunitárias no mesmo corredor.'
        },
        {
          id: 'aud_001_4',
          timestamp: daysAgoIso(2),
          action: 'STATUS_ATUALIZADO',
          actorType: 'MOTOR_SISTEMA',
          summary: 'Prazo de 10 dias excedido sem retorno municipal — escalonamento liberado para Ouvidoria / Câmara / LAI.'
        }
      ]
    },
    {
      id: 'sig_demo_sp_002',
      protocolCode: 'AVP-3550308-0002',
      ibgeCode: sp.ibgeCode,
      municipalityName: sp.name,
      uf: sp.uf,
      zone: 'Zona Sul — Capão Redondo / Jardim Ângela',
      locationReference: 'Entorno de escola pública municipal e ponto final de linha de ônibus (ponto demonstrativo)',
      category: 'ENTORNO_ESCOLAR',
      shift: 'NOITE',
      description:
        'Calçada sem poda de árvores bloqueando a iluminação do poste no entorno escolar no horário de saída do período noturno, com sensação de insegurança recorrente.',
      status: 'PRAZO_VENCIDO',
      corroborationCount: 4,
      isSyntheticDemo: true,
      syntheticOriginNote: SYNTHETIC_NOTE,
      createdAt: s2Created,
      updatedAt: daysAgoIso(1),
      resolvedAt: null,
      resolutionSummary: null,
      dePara: classifySignalDePara('ENTORNO_ESCOLAR', sp),
      evidence: null,
      auditLog: [
        {
          id: 'aud_002_1',
          timestamp: s2Created,
          action: 'SINAL_CRIADO',
          actorType: 'CIDADAO_ANONIMO',
          summary: 'Sinal territorial anônimo registrado (DADO SINTÉTICO DEMO).'
        },
        {
          id: 'aud_002_2',
          timestamp: s2Created,
          action: 'DE_PARA_CLASSIFICADO',
          actorType: 'MOTOR_SISTEMA',
          summary: 'Classificado em CPTED-ESC-02 → Prefeitura (Zeladoria/GCM) com articulação da Ronda Escolar estadual.'
        },
        {
          id: 'aud_002_3',
          timestamp: daysAgoIso(1),
          action: 'STATUS_ATUALIZADO',
          actorType: 'MOTOR_SISTEMA',
          summary: 'Prazo prioritário de entorno escolar (7 dias) vencido — pronto para cobrança na Ouvidoria Municipal.'
        }
      ]
    },
    {
      id: 'sig_demo_sp_003',
      protocolCode: 'AVP-3550308-0003',
      ibgeCode: sp.ibgeCode,
      municipalityName: sp.name,
      uf: sp.uf,
      zone: 'Zona Norte — Brasilândia / Cachoeirinha',
      locationReference: 'Corredor de parada de ônibus em avenida de acesso ao terminal (ponto demonstrativo)',
      category: 'PONTO_ONIBUS_ESTACAO',
      shift: 'MADRUGADA',
      description:
        'Ponto de ônibus com abrigo danificado e sem presença preventiva no início da madrugada, horário de maior movimento de trabalhadores.',
      status: 'CONSOLIDADO',
      corroborationCount: 3,
      isSyntheticDemo: true,
      syntheticOriginNote: SYNTHETIC_NOTE,
      createdAt: s3Created,
      updatedAt: daysAgoIso(1),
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
          summary: 'Sinal territorial anônimo registrado (DADO SINTÉTICO DEMO).'
        },
        {
          id: 'aud_003_2',
          timestamp: daysAgoIso(1),
          action: 'CORROBORACAO_COMUNITARIA',
          actorType: 'CIDADAO_ANONIMO',
          summary: 'Consolidado com 3 confirmações da comunidade (competência conjunta: Município + PM-SP).'
        }
      ]
    },
    {
      id: 'sig_demo_gru_004',
      protocolCode: 'AVP-3518800-0004',
      ibgeCode: guarulhos.ibgeCode,
      municipalityName: guarulhos.name,
      uf: guarulhos.uf,
      zone: 'Pimentas / Bonsucesso',
      locationReference: 'Trecho comercial de acesso à parada intermunicipal (ponto demonstrativo)',
      category: 'REINCIDENCIA_FURTO_ROUBO_VIA',
      shift: 'TARDE',
      description:
        'Relatos recorrentes de subtração de celulares no embarque de fim de tarde; moradores relatam desistir de registrar ocorrência por não saberem como cobrar patrulhamento integrado.',
      status: 'PRAZO_VENCIDO',
      corroborationCount: 5,
      isSyntheticDemo: true,
      syntheticOriginNote: SYNTHETIC_NOTE,
      createdAt: s4Created,
      updatedAt: daysAgoIso(3),
      resolvedAt: null,
      resolutionSummary: null,
      dePara: classifySignalDePara('REINCIDENCIA_FURTO_ROUBO_VIA', guarulhos),
      evidence: makeLinkEvidence(
        'ev_demo_004',
        'https://publicacoes.forumseguranca.org.br/items/bb542342-3cf8-47a5-a51d-a0eb911914b9',
        'Referência pública (20º Anuário FBSP 2026) contextualizando furtos/roubos de celulares no Brasil.',
        s4Created
      ),
      auditLog: [
        {
          id: 'aud_004_1',
          timestamp: s4Created,
          action: 'SINAL_CRIADO',
          actorType: 'CIDADAO_ANONIMO',
          summary: 'Sinal territorial anônimo registrado (DADO SINTÉTICO DEMO).'
        },
        {
          id: 'aud_004_2',
          timestamp: s4Created,
          action: 'DE_PARA_CLASSIFICADO',
          actorType: 'MOTOR_SISTEMA',
          summary: 'Classificado em SEG-PAT-06 → Esfera primária: ESTADO (PM-SP + Polícia Civil-SP).'
        },
        {
          id: 'aud_004_3',
          timestamp: daysAgoIso(3),
          action: 'STATUS_ATUALIZADO',
          actorType: 'MOTOR_SISTEMA',
          summary: 'Prazo de 10 dias vencido — escalonamento sugerido para pauta formal no CONSEG Guarulhos.'
        }
      ]
    },
    {
      id: 'sig_demo_osa_005',
      protocolCode: 'AVP-3534401-0005',
      ibgeCode: osasco.ibgeCode,
      municipalityName: osasco.name,
      uf: osasco.uf,
      zone: 'Zona Sul — Novo Osasco / Conceição',
      locationReference: 'Praça comunitária e calçada de acesso a creche municipal (ponto demonstrativo)',
      category: 'TERRENO_IMOVEL_ABANDONADO',
      shift: 'RECORRENTE',
      description:
        'Área pública anexa à praça com mato alto e luminária queimada reduzindo visibilidade de quem atravessa a pé. Exemplo demonstrativo de pequena vitória após cobrança estruturada.',
      status: 'RESOLVIDO',
      corroborationCount: 6,
      isSyntheticDemo: true,
      syntheticOriginNote: SYNTHETIC_NOTE,
      createdAt: s5Created,
      updatedAt: s5Resolved,
      resolvedAt: s5Resolved,
      resolutionSummary:
        'Exemplo demonstrativo (DEMO): após dossiê levado à Ouvidoria municipal, registrada capina da área e substituição de 3 pontos de iluminação LED.',
      dePara: classifySignalDePara('TERRENO_IMOVEL_ABANDONADO', osasco),
      evidence: null,
      auditLog: [
        {
          id: 'aud_005_1',
          timestamp: s5Created,
          action: 'SINAL_CRIADO',
          actorType: 'CIDADAO_ANONIMO',
          summary: 'Sinal territorial anônimo registrado (DADO SINTÉTICO DEMO).'
        },
        {
          id: 'aud_005_2',
          timestamp: daysAgoIso(11),
          action: 'DOSSIE_GERADO',
          actorType: 'CIDADAO_ANONIMO',
          summary: 'Dossiê Técnico de Cobrança gerado para encaminhamento à Ouvidoria Municipal.'
        },
        {
          id: 'aud_005_3',
          timestamp: s5Resolved,
          action: 'STATUS_ATUALIZADO',
          actorType: 'REVISAO_DEMO',
          summary: 'Ponto marcado como RESOLVIDO (Pequena Vitória DEMO): zeladoria e troca de luminárias registradas.'
        }
      ]
    },
    {
      id: 'sig_demo_rj_006',
      protocolCode: 'AVP-3304557-0006',
      ibgeCode: rio.ibgeCode,
      municipalityName: rio.name,
      uf: rio.uf,
      zone: 'Zona Norte — Madureira / Pavuna',
      locationReference: 'Acesso lateral a estação ferroviária e ponto de integração (ponto demonstrativo)',
      category: 'AUSENCIA_RONDA_PREVENTIVA',
      shift: 'NOITE',
      description:
        'Demonstração de escalabilidade nacional (RJ — IBGE 3304557): ausência recorrente de patrulhamento preventivo na saída noturna da estação, exigindo articulação entre GM-Rio e PMERJ.',
      status: 'ACAO_REGISTRADA',
      corroborationCount: 4,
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
          actorType: 'CIDADAO_ANONIMO',
          summary: 'Sinal territorial anônimo registrado no recorte RJ (DADO SINTÉTICO DEMO — prova de escala nacional).'
        },
        {
          id: 'aud_006_2',
          timestamp: daysAgoIso(1),
          action: 'STATUS_ATUALIZADO',
          actorType: 'REVISAO_DEMO',
          summary: 'Ação registrada (DEMO): pauta inserida na agenda do Conselho Comunitário de Segurança (CCS / ISP-RJ).'
        }
      ]
    }
  ];

  const corroborations: CorroborationRecord[] = [
    {
      id: 'cor_demo_001',
      signalId: 'sig_demo_sp_001',
      createdAt: daysAgoIso(20),
      shiftObserved: 'NOITE',
      contextNote: 'Trecho completamente escuro na saída do trem após as 20h (DEMO).',
      isSyntheticDemo: true
    },
    {
      id: 'cor_demo_002',
      signalId: 'sig_demo_sp_001',
      createdAt: daysAgoIso(15),
      shiftObserved: 'MADRUGADA',
      contextNote: 'Mesmo problema também antes das 6h no caminho do trabalho (DEMO).',
      isSyntheticDemo: true
    },
    {
      id: 'cor_demo_003',
      signalId: 'sig_demo_sp_002',
      createdAt: daysAgoIso(10),
      shiftObserved: 'NOITE',
      contextNote: 'Galhos bloqueiam a luminária em frente ao portão principal (DEMO).',
      isSyntheticDemo: true
    },
    {
      id: 'cor_demo_004',
      signalId: 'sig_demo_gru_004',
      createdAt: daysAgoIso(12),
      shiftObserved: 'TARDE',
      contextNote: 'Aglomeração no embarque sem visibilidade nem ronda preventiva (DEMO).',
      isSyntheticDemo: true
    }
  ];

  return { signals, corroborations };
}
