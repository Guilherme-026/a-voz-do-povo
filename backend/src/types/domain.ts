export type TimeShift = 'MANHA' | 'TARDE' | 'NOITE' | 'MADRUGADA' | 'RECORRENTE';

export type SignalCategory =
  | 'ILUMINACAO_PUBLICA'
  | 'ENTORNO_ESCOLAR'
  | 'PONTO_ONIBUS_ESTACAO'
  | 'TERRENO_IMOVEL_ABANDONADO'
  | 'AUSENCIA_RONDA_PREVENTIVA'
  | 'REINCIDENCIA_FURTO_ROUBO_VIA'
  | 'CONFLITO_PERTURBACAO_ORDEM';

export type GovernmentSphere = 'MUNICIPIO' | 'ESTADO' | 'CONJUNTA';

export type SignalStatus =
  | 'SINALIZADO'
  | 'CONSOLIDADO'
  | 'COMPETENCIA_MAPEADA'
  | 'PRAZO_VENCIDO'
  | 'ESCALONAVEL'
  | 'ACAO_REGISTRADA'
  | 'RESOLVIDO';

export type ReliabilityLevel =
  | 'SINAL_INICIAL'
  | 'CORROBORADO_COMUNIDADE'
  | 'CRUZADO_DADO_OFICIAL';

export type EvidenceType = 'IMAGEM_AMBIENTE' | 'LINK_PUBLICO';

export interface OfficialChannel {
  level: 1 | 2 | 3 | 4;
  label: string;
  organ: string;
  sphere: GovernmentSphere | 'CONTROLE_EXTERNO';
  description: string;
  url: string;
  legalBasis: string;
  triggerAfterDays: number;
}

export interface MunicipalityCatalogItem {
  ibgeCode: string;
  name: string;
  uf: string;
  regionLabel: string;
  isPilot: boolean;
  hasMunicipalGuard: boolean;
  isCustomFallback?: boolean;
  zones: string[];
  officialChannels: {
    prefeituraZeladoria: OfficialChannel;
    guardaMunicipal: OfficialChannel;
    policiaMilitar: OfficialChannel;
    policiaCivil: OfficialChannel;
    ouvidoriaMunicipal: OfficialChannel;
    conseg: OfficialChannel;
    camaraMunicipal: OfficialChannel;
    ministerioPublico: OfficialChannel;
    laiPortal: OfficialChannel;
  };
}

export interface OfficialIndicator {
  id: string;
  ibgeCode: string | null;
  uf: string;
  territoryName: string;
  scope: 'MUNICIPAL' | 'ESTADUAL' | 'NACIONAL';
  indicatorCode: string;
  indicatorName: string;
  value: number;
  unit: string;
  referenceYear: number;
  sourceTitle: string;
  sourceUrl: string;
  consultedAt: string;
  methodologicalNote: string;
  relatedCategories: SignalCategory[];
}

export interface DeParaClassification {
  category: SignalCategory;
  categoryLabel: string;
  technicalTaxonomyCode: string;
  technicalTaxonomyLabel: string;
  primarySphere: GovernmentSphere;
  primaryOrgan: string;
  secondaryOrgan: string | null;
  competencyExplanation: string;
  bureaucracyGapNote: string;
  legalBasis: string[];
  defaultSlaDays: number;
}

export interface SanitizedEvidence {
  id: string;
  type: EvidenceType;
  sha256: string;
  mimeType: string | null;
  originalBytes: number | null;
  sanitizedBytes: number | null;
  exifStripped: boolean;
  removedMetadataTags: string[];
  publicUrl: string | null;
  dataUrl: string | null;
  caption: string;
  isSyntheticDemo: boolean;
  verifiedAt: string;
}

export interface ReliabilityBreakdown {
  level: ReliabilityLevel;
  levelLabel: string;
  score: number;
  maxScore: number;
  factors: Array<{
    code: string;
    label: string;
    points: number;
    applied: boolean;
    detail: string;
  }>;
  matchedOfficialIndicatorIds: string[];
  methodologicalWarning: string;
}

export interface EscalationStep {
  level: 1 | 2 | 3 | 4;
  organ: string;
  label: string;
  sphere: GovernmentSphere | 'CONTROLE_EXTERNO';
  triggerAfterDays: number;
  status: 'CONCLUIDO' | 'ATUAL' | 'DISPONIVEL_ESCALONAMENTO' | 'FUTURO';
  actionGuidance: string;
  url: string;
  legalBasis: string;
}

export interface SlaEvaluation {
  slaDays: number;
  daysOpen: number;
  daysRemaining: number;
  isOverdue: boolean;
  overdueDays: number;
  recommendedStatus: SignalStatus;
  currentResponsibleOrgan: string;
  nextEscalationStep: EscalationStep | null;
  escalationLadder: EscalationStep[];
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  action:
    | 'SINAL_CRIADO'
    | 'EVIDENCIA_HIGIENIZADA'
    | 'DE_PARA_CLASSIFICADO'
    | 'CORROBORACAO_COMUNITARIA'
    | 'STATUS_ATUALIZADO'
    | 'DOSSIE_GERADO';
  actorType: 'CIDADAO_ANONIMO' | 'MOTOR_SISTEMA' | 'REVISAO_DEMO';
  summary: string;
  metadata?: Record<string, string | number | boolean | null>;
}

export interface CorroborationRecord {
  id: string;
  signalId: string;
  createdAt: string;
  shiftObserved: TimeShift;
  contextNote: string | null;
  isSyntheticDemo: boolean;
}

export interface TerritorialSignal {
  id: string;
  protocolCode: string;
  ibgeCode: string;
  municipalityName: string;
  uf: string;
  hasMunicipalGuard?: boolean;
  zone: string;
  locationReference: string;
  category: SignalCategory;
  shift: TimeShift;
  description: string;
  status: SignalStatus;
  corroborationCount: number;
  isSyntheticDemo: boolean;
  syntheticOriginNote: string | null;
  createdAt: string;
  updatedAt: string;
  resolvedAt: string | null;
  resolutionSummary: string | null;
  dePara: DeParaClassification;
  evidence: SanitizedEvidence | null;
  auditLog: AuditLogEntry[];
}

export interface EnrichedSignal extends TerritorialSignal {
  reliability: ReliabilityBreakdown;
  sla: SlaEvaluation;
  officialContext: OfficialIndicator[];
  corroborations: CorroborationRecord[];
}

export interface PiiViolation {
  field: string;
  type: 'CPF' | 'EMAIL' | 'TELEFONE' | 'RG' | 'PLACA_VEICULO' | 'PERFIL_SOCIAL' | 'ENDERECO_RESIDENCIAL';
  message: string;
}

export interface CreateSignalInput {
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
}

export interface CorroborateSignalInput {
  shiftObserved: TimeShift;
  contextNote?: string;
}

export interface UpdateStatusInput {
  newStatus: SignalStatus;
  publicNote: string;
}

export interface DashboardSummary {
  totalSignals: number;
  activeSignals: number;
  corroboratedSignals: number;
  overdueSignals: number;
  escalatableSignals: number;
  resolvedSignals: number;
  totalCorroborations: number;
  signalsWithEvidence: number;
  syntheticDemoCount: number;
  bySphere: Record<GovernmentSphere, number>;
  byCategory: Record<string, number>;
}
