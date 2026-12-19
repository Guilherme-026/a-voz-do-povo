import {
  CategoryCatalogItem,
  DossierResponse,
  EnrichedSignal,
  EvidenceType,
  EvidenceVerifyResponse,
  GovernmentSphere,
  MunicipalityCatalogItem,
  OfficialIndicator,
  PiiViolation,
  ReliabilityLevel,
  SignalCategory,
  SignalStatus,
  SignalsListResponse,
  SimilarSignalSummary,
  TimeShift
} from '../types/api';

const DEFAULT_API_BASE = 'https://a-voz-do-povo-api-1005703407988.us-east1.run.app/api';

export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || DEFAULT_API_BASE).replace(/\/+$/, '');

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
        ...(init?.headers || {})
      }
    });
  } catch {
    throw new ApiClientError(
      0,
      'NETWORK_ERROR',
      'Não foi possível conectar ao servidor no momento. Verifique sua conexão e tente novamente (falha de consulta não significa ausência de registros).'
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
    ibgeCode?: string;
    category?: SignalCategory | '';
    sphere?: GovernmentSphere | '';
    status?: SignalStatus | '';
    reliabilityLevel?: ReliabilityLevel | '';
    search?: string;
  }) => {
    const params = new URLSearchParams();
    if (filters.ibgeCode) params.set('ibgeCode', filters.ibgeCode);
    if (filters.category) params.set('category', filters.category);
    if (filters.sphere) params.set('sphere', filters.sphere);
    if (filters.status) params.set('status', filters.status);
    if (filters.reliabilityLevel) params.set('reliabilityLevel', filters.reliabilityLevel);
    if (filters.search?.trim()) params.set('search', filters.search.trim());
    const qs = params.toString();
    return requestJson<SignalsListResponse>(`/signals${qs ? `?${qs}` : ''}`);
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

  updateSignalStatus: (id: string, body: { newStatus: SignalStatus; publicNote: string }) =>
    requestJson<EnrichedSignal>(`/signals/${encodeURIComponent(id)}/status`, {
      method: 'PATCH',
      body: JSON.stringify(body)
    }),

  getDossier: (id: string) => requestJson<DossierResponse>(`/signals/${encodeURIComponent(id)}/dossier`),

  verifyEvidence: (id: string) =>
    requestJson<EvidenceVerifyResponse>(`/signals/${encodeURIComponent(id)}/evidence/verify`)
};
