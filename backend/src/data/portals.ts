import { CommunityPortal } from '../types/domain';

export const COMMUNITY_PORTALS: CommunityPortal[] = [
  {
    id: 'portal-zl-alerta',
    name: 'Alerta Zona Leste SP',
    handle: '@alertazonaleste',
    cityScope: 'São Paulo/SP — Zona Leste',
    ibgeCodes: ['3550308'],
    tagline: 'Iluminação, estações, ruas e relatos enviados por moradores da ZL.',
    accentColor: '#0284c7',
    badgeInitials: 'ZL',
    isDemoPortal: true
  },
  {
    id: 'portal-olho-transporte',
    name: 'Olho no Trem & Ônibus',
    handle: '@olhonotransporte',
    cityScope: 'Grande SP — Estações e Terminais',
    ibgeCodes: ['3550308', '3518800', '3534401', '3547809', '3548708', '3529401', '3513801'],
    tagline: 'Movimento nas estações, paradas escuras e alertas no trajeto de quem trabalha.',
    accentColor: '#d97706',
    badgeInitials: 'OT',
    isDemoPortal: true
  },
  {
    id: 'portal-voz-sul',
    name: 'Voz da Zona Sul & Escolas',
    handle: '@vozdazonasul',
    cityScope: 'São Paulo/SP — Capão, Jd. Ângela e Grajaú',
    ibgeCodes: ['3550308'],
    tagline: 'Entorno escolar, calçadas, praças e organização de pais e moradores.',
    accentColor: '#7c3aed',
    badgeInitials: 'VS',
    isDemoPortal: true
  },
  {
    id: 'portal-abc-guarulhos',
    name: 'Radar Grande SP & ABC',
    handle: '@radargspabc',
    cityScope: 'Guarulhos, Osasco e ABC Paulista',
    ibgeCodes: ['3518800', '3534401', '3547809', '3548708', '3529401', '3513801'],
    tagline: 'Segurança nos bairros, zeladoria urbana e pequenas vitórias da região metropolitana.',
    accentColor: '#059669',
    badgeInitials: 'RG',
    isDemoPortal: true
  },
  {
    id: 'portal-rj-comunidade',
    name: 'Papo de Bairro RJ',
    handle: '@papodebairrorj',
    cityScope: 'Rio de Janeiro/RJ',
    ibgeCodes: ['3304557'],
    tagline: 'Alertas comunitários, acessos a estações e cobrança cidadã no Rio.',
    accentColor: '#dc2626',
    badgeInitials: 'RJ',
    isDemoPortal: true
  },
  {
    id: 'portal-geral-brasil',
    name: 'Mural Aberto do Brasil',
    handle: '@avozdopovo.br',
    cityScope: 'Qualquer município brasileiro',
    ibgeCodes: [],
    tagline: 'Canal aberto para moradores e portais independentes de todas as cidades do país.',
    accentColor: '#0f766e',
    badgeInitials: 'BR',
    isDemoPortal: false
  }
];

export function findPortalById(portalId?: string | null): CommunityPortal {
  if (portalId) {
    const found = COMMUNITY_PORTALS.find((p) => p.id === portalId);
    if (found) return found;
  }
  return COMMUNITY_PORTALS[COMMUNITY_PORTALS.length - 1];
}

export function inferPortalForLegacySignal(ibgeCode: string, zone: string, category: string): string {
  const z = zone.toLowerCase();
  if (ibgeCode === '3304557') return 'portal-rj-comunidade';
  if (['3518800', '3534401', '3547809', '3548708', '3529401', '3513801'].includes(ibgeCode)) {
    return 'portal-abc-guarulhos';
  }
  if (category === 'PONTO_ONIBUS_ESTACAO') return 'portal-olho-transporte';
  if (category === 'ENTORNO_ESCOLAR' || z.includes('sul') || z.includes('capão')) return 'portal-voz-sul';
  if (z.includes('leste') || z.includes('itaquera')) return 'portal-zl-alerta';
  return 'portal-geral-brasil';
}
