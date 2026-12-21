import {
  AuthorRole,
  CategoryCatalogItem,
  CommunityPortal,
  DossierResponse,
  EnrichedSignal,
  EvidenceType,
  EvidenceVerifyResponse,
  GovernmentSphere,
  MunicipalityCatalogItem,
  OfficialIndicator,
  PiiViolation,
  PostType,
  ReliabilityLevel,
  SignalCategory,
  SignalSortMode,
  SignalStatus,
  SignalsListResponse,
  SimilarSignalSummary,
  TimeShift
} from '../types/api';

const DEFAULT_API_BASE = 'https://a-voz-do-povo-api-1005703407988.us-east1.run.app/api';

export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || DEFAULT_API_BASE).replace(/\/+$/, '');

const ANON_SESSION_KEY = 'avp_anon_session_token_v1';

function getAnonymousSessionToken(): string {
  try {
    const existing = window.localStorage.getItem(ANON_SESSION_KEY);
    if (existing && existing.length >= 12) return existing;
    const generated =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `avp_${Math.random().toString(36).slice(2)}_${Date.now().toString(36)}`;
    window.localStorage.setItem(ANON_SESSION_KEY, generated);
    return generated;
  } catch {
    return 'avp_ephemeral_session';
  }
}

export class ApiClientError extends Error {
  public readonly status: number;
  public readonly code: string;
  public readonly violations?: PiiViolation[];
  public readonly details?: Array<{ field: string; message: string }>;

  constructor(
    status: number,
    code: string,
    message: string,
    violations?: PiiViolation[],
    details?: Array<{ field: string; message: string }>
  ) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.code = code;
    this.violations = violations;
    this.details = details;
  }
}

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...init,
      headers: {
        'Content-Type': 'application/json',
        'X-AVP-Session': getAnonymousSessionToken(),
        ...(init?.headers || {})
      }
    });
  } catch {
    throw new ApiClientError(
      0,
      'NETWORK_ERROR',
      'Não foi possível conectar ao servidor no momento. Verifique sua conexão e tente novamente.'
    );
  }

  let payload: Record<string, unknown> | null = null;
  try {
    payload = (await response.json()) as Record<string, unknown>;
  } catch {
    payload = null;
  }

  if (!response.ok) {
    const errObj = (payload?.error as Record<string, unknown> | undefined) || {};
    throw new ApiClientError(
      response.status,
      String(errObj.code || `HTTP_${response.status}`),
      String(errObj.message || 'Erro ao processar a solicitação.'),
      errObj.violations as PiiViolation[] | undefined,
      errObj.details as Array<{ field: string; message: string }> | undefined
    );
  }

  return payload as unknown as T;
}

export const api = {
  getPortals: () =>
    requestJson<{ total: number; items: CommunityPortal[] }>('/catalog/portals'),

  getMunicipalities: () =>
    requestJson<{ total: number; standard: string; items: MunicipalityCatalogItem[] }>(
      '/catalog/municipalities'
    ),

  getCategories: () =>
    requestJson<{ total: number; items: CategoryCatalogItem[] }>('/catalog/categories'),

  getIndicators: (ibgeCode?: string) => {
    const qs = ibgeCode ? `?ibgeCode=${encodeURIComponent(ibgeCode)}` : '';
    return requestJson<{
      total: number;
      dataClassification: string;
      methodologicalNote: string;
      items: OfficialIndicator[];
    }>(`/indicators${qs}`);
  },

  listSignals: (filters: {
    portalId?: string;
    postType?: PostType | '';
    ibgeCode?: string;
    zone?: string;
    category?: SignalCategory | '';
    sphere?: GovernmentSphere | '';
    status?: SignalStatus | '';
    reliabilityLevel?: ReliabilityLevel | '';
    search?: string;
    sort?: SignalSortMode;
    limit?: number;
    offset?: number;
  }) => {
    const params = new URLSearchParams();
    if (filters.portalId) params.set('portalId', filters.portalId);
    if (filters.postType) params.set('postType', filters.postType);
    if (filters.ibgeCode) params.set('ibgeCode', filters.ibgeCode);
    if (filters.zone) params.set('zone', filters.zone);
    if (filters.category) params.set('category', filters.category);
    if (filters.sphere) params.set('sphere', filters.sphere);
    if (filters.status) params.set('status', filters.status);
    if (filters.reliabilityLevel) params.set('reliabilityLevel', filters.reliabilityLevel);
    if (filters.search?.trim()) params.set('search', filters.search.trim());
    if (filters.sort) params.set('sort', filters.sort);
    if (typeof filters.limit === 'number') params.set('limit', String(filters.limit));
    if (typeof filters.offset === 'number') params.set('offset', String(filters.offset));
    const qs = params.toString();
    return requestJson<SignalsListResponse>(`/signals${qs ? `?${qs}` : ''}`);
  },

  getExportCsvUrl: (filters: {
    portalId?: string;
    postType?: PostType | '';
    ibgeCode?: string;
    search?: string;
  }) => {
    const params = new URLSearchParams();
    if (filters.portalId) params.set('portalId', filters.portalId);
    if (filters.postType) params.set('postType', filters.postType);
    if (filters.ibgeCode) params.set('ibgeCode', filters.ibgeCode);
    if (filters.search?.trim()) params.set('search', filters.search.trim());
    const qs = params.toString();
    return `${API_BASE_URL}/signals/export${qs ? `?${qs}` : ''}`;
  },

  findSimilarSignals: (params: {
    ibgeCode?: string;
    municipalityName?: string;
    zone?: string;
    category?: SignalCategory;
  }) => {
    const qs = new URLSearchParams();
    if (params.ibgeCode) qs.set('ibgeCode', params.ibgeCode);
    if (params.municipalityName?.trim()) qs.set('municipalityName', params.municipalityName.trim());
    if (params.zone?.trim()) qs.set('zone', params.zone.trim());
    if (params.category) qs.set('category', params.category);
    const str = qs.toString();
    return requestJson<{ total: number; items: SimilarSignalSummary[] }>(
      `/signals/similar${str ? `?${str}` : ''}`
    );
  },

  getSignal: (id: string) => requestJson<EnrichedSignal>(`/signals/${encodeURIComponent(id)}`),

  createSignal: (body: {
    portalId?: string;
    postType?: PostType;
    authorRole?: AuthorRole;
    headline?: string;
    ibgeCode?: string;
    customMunicipality?: {
      name: string;
      uf: string;
      hasMunicipalGuard?: boolean;
    };
    zone: string;
    locationReference: string;
    category: SignalCategory;
    shift: TimeShift;
    description: string;
    evidence?: {
      type: EvidenceType;
      base64DataUrl?: string;
      publicUrl?: string;
      caption: string;
      impersonalConfirmation: boolean;
    };
  }) =>
    requestJson<{
      signal: EnrichedSignal;
      similarActiveSignals: Array<{
        id: string;
        protocolCode: string;
        locationReference: string;
        corroborationCount: number;
      }>;
    }>('/signals', {
      method: 'POST',
      body: JSON.stringify(body)
    }),

  corroborateSignal: (id: string, body: { shiftObserved: TimeShift; contextNote?: string }) =>
    requestJson<EnrichedSignal>(`/signals/${encodeURIComponent(id)}/corroborate`, {
      method: 'POST',
      body: JSON.stringify(body)
    }),

  normalizeSignal: (id: string, body: { reason: 'JA_NORMALIZOU' | 'POSSIVEL_BOATO'; note?: string }) =>
    requestJson<EnrichedSignal>(`/signals/${encodeURIComponent(id)}/normalize`, {
      method: 'POST',
      body: JSON.stringify(body)
    }),

  recordProtocolCheckin: (
    id: string,
    body: { stage: 1 | 2 | 3 | 4; channelName?: string; externalProtocolCode?: string; note: string }
  ) =>
    requestJson<EnrichedSignal>(`/signals/${encodeURIComponent(id)}/protocol-checkin`, {
      method: 'POST',
      body: JSON.stringify(body)
    }),

  updateSignalStatus: (
    id: string,
    body: {
      newStatus: SignalStatus;
      publicNote: string;
      afterEvidence?: {
        type: EvidenceType;
        base64DataUrl?: string;
        publicUrl?: string;
        caption: string;
        impersonalConfirmation: boolean;
      };
    }
  ) =>
    requestJson<EnrichedSignal>(`/signals/${encodeURIComponent(id)}/status`, {
      method: 'PATCH',
      body: JSON.stringify(body)
    }),

  getDossier: (id: string) => requestJson<DossierResponse>(`/signals/${encodeURIComponent(id)}/dossier`),

  verifyEvidence: (id: string) =>
    requestJson<EvidenceVerifyResponse>(`/signals/${encodeURIComponent(id)}/evidence/verify`),

  sendWhatsAppBotMessage: (body: {
    message: string;
    sourceMode?: 'TEXT' | 'VOICE_TRANSCRIPT' | 'IMAGE_CAPTION';
    preferredPortalId?: string;
    preferredIbgeCode?: string;
    imageBase64DataUrl?: string;
    imageCaption?: string;
  }) =>
    requestJson<import('../types/api').WhatsAppWebhookResponse>('/webhooks/whatsapp', {
      method: 'POST',
      body: JSON.stringify(body)
    })
};
