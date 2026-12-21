import crypto from 'node:crypto';
import {
  AuditLogEntry,
  AuthorRole,
  CommunityPortal,
  CorroborateSignalInput,
  CorroborationRecord,
  CreateSignalInput,
  DashboardSummary,
  EnrichedSignal,
  GovernmentSphere,
  MunicipalityCatalogItem,
  NormalizeSignalInput,
  OfficialIndicator,
  PaginationMeta,
  PostType,
  ProtocolCheckinInput,
  ProtocolTracking,
  ReliabilityLevel,
  SignalCategory,
  SignalStatus,
  TerritorialSignal,
  UpdateStatusInput,
  VerificationStatus,
  ZoneRankingItem
} from '../types/domain';
import { SignalRepository } from '../repositories/signalRepository';
import { assertNoPii } from '../engines/piiGuardrail';
import { sanitizeEvidence, verifyEvidenceIntegrity } from '../engines/evidenceSanitizer';
import { classifySignalDePara } from '../engines/deParaEngine';
import { evaluateReliability } from '../engines/reliabilityEngine';
import { evaluateSlaAndEscalation, isTransitionAllowed } from '../engines/slaEscalationEngine';
import { CivicAccountabilityDossier, generateAccountabilityDossier } from '../engines/dossierGenerator';
import { listIndicatorsForTerritory, matchOfficialIndicators } from '../data/officialIndicators';
import { COMPETENCY_MATRIX } from '../data/competencyMatrix';
import { buildFallbackMunicipality } from '../data/municipalities';
import { COMMUNITY_PORTALS, findPortalById, inferPortalForLegacySignal } from '../data/portals';
import {
  buildSignalDraftFromWhatsApp,
  extractWhatsAppInbound,
  formatWhatsAppErrorReply,
  isEmergencyInProgress,
  WhatsAppWebhookResult
} from '../engines/whatsappBotEngine';

export class DomainNotFoundError extends Error {
  public readonly statusCode = 404;
  public readonly code = 'NOT_FOUND';

  constructor(message: string) {
    super(message);
    this.name = 'DomainNotFoundError';
  }
}

export class DomainValidationError extends Error {
  public readonly statusCode = 400;
  public readonly code: string;

  constructor(code: string, message: string) {
    super(message);
    this.name = 'DomainValidationError';
    this.code = code;
  }
}

export class DomainRateLimitError extends Error {
  public readonly statusCode = 429;
  public readonly code: string;

  constructor(code: string, message: string) {
    super(message);
    this.name = 'DomainRateLimitError';
    this.code = code;
  }
}

export type SignalSortMode = 'recentes' | 'populares' | 'cobranca';

export interface SignalListFilters {
  portalId?: string;
  postType?: PostType;
  ibgeCode?: string;
  zone?: string;
  category?: SignalCategory;
  sphere?: GovernmentSphere;
  status?: SignalStatus;
  reliabilityLevel?: ReliabilityLevel;
  search?: string;
  sort?: SignalSortMode;
  limit?: number;
  offset?: number;
}

export function normalizeSearchText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

function inferPostType(category: SignalCategory, status: SignalStatus): PostType {
  if (status === 'RESOLVIDO') return 'CONQUISTA';
  if (category === 'PONTO_ONIBUS_ESTACAO') return 'TRANSPORTE_VIA';
  if (category === 'REINCIDENCIA_FURTO_ROUBO_VIA' || category === 'CONFLITO_PERTURBACAO_ORDEM') {
    return 'ALERTA_AGORA';
  }
  return 'COBRANCA_BAIRRO';
}

function escapeCsvCell(value: string | number | boolean | null | undefined): string {
  const str = value == null ? '' : String(value);
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

const ALERT_STALE_MS = 24 * 60 * 60 * 1000;
const INTERACTION_TTL_MS = 24 * 60 * 60 * 1000;

export class SignalService {
  constructor(private readonly repository: SignalRepository) {}

  async init(): Promise<void> {
    await this.repository.init();
  }

  getStorageMode(): 'memory' | 'firestore' {
    return this.repository.mode;
  }

  private async assertAnonymousActionAllowed(
    action: string,
    signalId: string,
    sessionKey?: string
  ): Promise<void> {
    if (!sessionKey) return;
    const digest = crypto
      .createHash('sha256')
      .update(`${action}:${signalId}:${sessionKey}`)
      .digest('hex');
    const allowed = await this.repository.checkAndRecordInteraction(digest, INTERACTION_TTL_MS);
    if (!allowed) {
      throw new DomainRateLimitError(
        'ALREADY_INTERACTED',
        'Você já registrou esta ação neste ponto recentemente. Compartilhe o link para somar outros moradores!'
      );
    }
  }

  async listMunicipalities(): Promise<MunicipalityCatalogItem[]> {
    return this.repository.listMunicipalities();
  }

  listPortals(): CommunityPortal[] {
    return COMMUNITY_PORTALS;
  }

  listCategories() {
    return Object.values(COMPETENCY_MATRIX).map((item) => ({
      category: item.category,
      categoryLabel: item.categoryLabel,
      technicalTaxonomyCode: item.technicalTaxonomyCode,
      technicalTaxonomyLabel: item.technicalTaxonomyLabel,
      primarySphere: item.primarySphere,
      defaultSlaDays: item.defaultSlaDays,
      competencyExplanation: item.competencyExplanation,
      bureaucracyGapNote: item.bureaucracyGapNote,
      legalBasis: item.legalBasis
    }));
  }

  async listIndicators(ibgeCode?: string, uf?: string): Promise<OfficialIndicator[]> {
    if (ibgeCode) {
      const mun = await this.repository.getMunicipality(ibgeCode);
      return listIndicatorsForTerritory(ibgeCode, mun?.uf || uf);
    }
    return listIndicatorsForTerritory(undefined, uf);
  }

  private async resolveMunicipalityForSignal(signal: TerritorialSignal): Promise<MunicipalityCatalogItem> {
    const found = await this.repository.getMunicipality(signal.ibgeCode);
    if (found) return found;
    return buildFallbackMunicipality({
      ibgeCode: signal.ibgeCode,
      name: signal.municipalityName,
      uf: signal.uf,
      hasMunicipalGuard: signal.hasMunicipalGuard
    });
  }

  private async enrichSignal(
    signal: TerritorialSignal,
    options: { includeCorroborations?: boolean } = {}
  ): Promise<EnrichedSignal> {
    const includeCorroborations = options.includeCorroborations ?? true;
    const municipality = await this.resolveMunicipalityForSignal(signal);
    const officialContext = matchOfficialIndicators(signal.ibgeCode, signal.uf, signal.category);
    const reliability = evaluateReliability(signal, officialContext);
    const resolvedPostType: PostType =
      signal.status === 'RESOLVIDO' ? 'CONQUISTA' : signal.postType || inferPostType(signal.category, signal.status);
    const sla = evaluateSlaAndEscalation({ ...signal, postType: resolvedPostType }, municipality);
    const corroborations = includeCorroborations ? await this.repository.listCorroborations(signal.id) : [];

    const resolvedPortalId =
      signal.portalId || inferPortalForLegacySignal(signal.ibgeCode, signal.zone, signal.category);
    const portal = findPortalById(resolvedPortalId);
    const authorRole: AuthorRole = signal.authorRole || 'SEGUIDOR_ANONIMO';
    const headline =
      signal.headline?.trim() || `${signal.dePara.categoryLabel} — ${signal.zone}`;
    const protocolTracking: ProtocolTracking = signal.protocolTracking ?? {
      confirmedStage: 0,
      lastConfirmedAt: null,
      lastConfirmedChannel: null,
      lastConfirmedNote: null,
      externalProtocolCode: null
    };

    const voicesCount = includeCorroborations ? corroborations.length : (signal.voicesCount ?? 0);
    const normalizationsCount = signal.normalizationsCount ?? 0;
    const resolutionConfirmations =
      signal.resolutionConfirmations ?? (signal.status === 'RESOLVIDO' ? 2 : 0);

    const ageMs = Math.max(0, Date.now() - new Date(signal.createdAt).getTime());
    const isStaleAlert = resolvedPostType === 'ALERTA_AGORA' && ageMs > ALERT_STALE_MS;

    let verificationStatus: VerificationStatus = 'RELATO_INICIAL';
    if (normalizationsCount >= 2 && normalizationsCount >= signal.corroborationCount) {
      verificationStatus = 'CONTESTADO_NORMALIZADO';
    } else if (signal.corroborationCount >= 3) {
      verificationStatus = 'CONFIRMADO_COMUNIDADE';
    }

    return {
      ...signal,
      portalId: portal.id,
      portal,
      postType: resolvedPostType,
      authorRole,
      headline,
      isStaleAlert,
      verificationStatus,
      voicesCount,
      normalizationsCount,
      resolutionConfirmations,
      resolutionEvidence: signal.resolutionEvidence ?? null,
      protocolTracking,
      reliability,
      sla,
      officialContext,
      corroborations
    };
  }

  private buildSummary(items: EnrichedSignal[]): DashboardSummary {
    const bySphere: Record<GovernmentSphere, number> = {
      MUNICIPIO: 0,
      ESTADO: 0,
      CONJUNTA: 0
    };
    const byCategory: Record<string, number> = {};
    const zoneMap = new Map<string, ZoneRankingItem>();

    let activeSignals = 0;
    let corroboratedSignals = 0;
    let overdueSignals = 0;
    let escalatableSignals = 0;
    let resolvedSignals = 0;
    let totalCorroborations = 0;
    let signalsWithEvidence = 0;
    let syntheticDemoCount = 0;

    for (const item of items) {
      bySphere[item.dePara.primarySphere]++;
      byCategory[item.category] = (byCategory[item.category] ?? 0) + 1;
      totalCorroborations += item.corroborationCount;

      if (item.evidence) signalsWithEvidence++;
      if (item.isSyntheticDemo) syntheticDemoCount++;

      const zoneKey = `${item.ibgeCode}::${normalizeSearchText(item.zone)}`;
      const existingZone = zoneMap.get(zoneKey) ?? {
        zone: item.zone,
        municipalityName: item.municipalityName,
        uf: item.uf,
        activeCount: 0,
        resolvedCount: 0
      };

      if (item.status === 'RESOLVIDO') {
        resolvedSignals++;
        existingZone.resolvedCount++;
      } else {
        activeSignals++;
        existingZone.activeCount++;
        if (item.sla.isOverdue) overdueSignals++;
        if (item.status === 'ESCALONAVEL' || item.sla.recommendedStatus === 'ESCALONAVEL') {
          escalatableSignals++;
        }
      }

      zoneMap.set(zoneKey, existingZone);

      if (item.reliability.level !== 'SINAL_INICIAL') {
        corroboratedSignals++;
      }
    }

    const topZones = Array.from(zoneMap.values())
      .sort((a, b) => {
        if (b.activeCount !== a.activeCount) return b.activeCount - a.activeCount;
        return b.resolvedCount - a.resolvedCount;
      })
      .slice(0, 5);

    return {
      totalSignals: items.length,
      activeSignals,
      corroboratedSignals,
      overdueSignals,
      escalatableSignals,
      resolvedSignals,
      totalCorroborations,
      signalsWithEvidence,
      syntheticDemoCount,
      bySphere,
      byCategory,
      topZones
    };
  }

  async findSimilarSignals(params: {
    ibgeCode?: string;
    municipalityName?: string;
    zone?: string;
    category?: SignalCategory;
  }): Promise<
    Array<{
      id: string;
      protocolCode: string;
      municipalityName: string;
      uf: string;
      zone: string;
      locationReference: string;
      category: SignalCategory;
      corroborationCount: number;
      isSyntheticDemo: boolean;
    }>
  > {
    const existing = await this.repository.listSignals();
    const normZone = normalizeSearchText(params.zone || '');
    const normMunName = normalizeSearchText(params.municipalityName || '');

    return existing
      .filter((s) => {
        if (s.status === 'RESOLVIDO') return false;
        if (params.category && s.category !== params.category) return false;
        if (params.ibgeCode && s.ibgeCode !== params.ibgeCode) return false;
        if (!params.ibgeCode && normMunName && normalizeSearchText(s.municipalityName) !== normMunName) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        const aZoneMatch = normZone && normalizeSearchText(a.zone).includes(normZone) ? 1 : 0;
        const bZoneMatch = normZone && normalizeSearchText(b.zone).includes(normZone) ? 1 : 0;
        if (bZoneMatch !== aZoneMatch) return bZoneMatch - aZoneMatch;
        return b.corroborationCount - a.corroborationCount;
      })
      .slice(0, 4)
      .map((s) => ({
        id: s.id,
        protocolCode: s.protocolCode,
        municipalityName: s.municipalityName,
        uf: s.uf,
        zone: s.zone,
        locationReference: s.locationReference,
        category: s.category,
        corroborationCount: s.corroborationCount,
        isSyntheticDemo: s.isSyntheticDemo
      }));
  }

  private async getFilteredSortedSignals(filters: SignalListFilters = {}): Promise<EnrichedSignal[]> {
    const rawSignals = await this.repository.listSignals();
    // Skip subcollection N+1 queries in list views; full corroborations load only on detail/dossier.
    const allEnriched = await Promise.all(
      rawSignals.map((s) => this.enrichSignal(s, { includeCorroborations: false }))
    );

    const normZoneFilter = filters.zone ? normalizeSearchText(filters.zone) : '';
    const normQuery = filters.search ? normalizeSearchText(filters.search) : '';

    const filtered = allEnriched.filter((item) => {
      if (filters.portalId && item.portal.id !== filters.portalId) return false;
      if (filters.postType && item.postType !== filters.postType) return false;
      if (filters.ibgeCode && item.ibgeCode !== filters.ibgeCode) return false;
      if (normZoneFilter && !normalizeSearchText(item.zone).includes(normZoneFilter)) return false;
      if (filters.category && item.category !== filters.category) return false;
      if (filters.sphere && item.dePara.primarySphere !== filters.sphere) return false;
      if (filters.status && item.status !== filters.status) return false;
      if (filters.reliabilityLevel && item.reliability.level !== filters.reliabilityLevel) return false;

      if (normQuery.length > 0) {
        const haystack = normalizeSearchText(
          [
            item.protocolCode,
            item.headline,
            item.portal.name,
            item.portal.handle,
            item.municipalityName,
            item.uf,
            item.zone,
            item.locationReference,
            item.description,
            item.dePara.categoryLabel,
            item.dePara.primaryOrgan
          ].join(' ')
        );
        if (!haystack.includes(normQuery)) return false;
      }

      return true;
    });

    const sortMode = filters.sort || 'recentes';
    return [...filtered].sort((a, b) => {
      if (sortMode === 'populares') {
        if (b.corroborationCount !== a.corroborationCount) {
          return b.corroborationCount - a.corroborationCount;
        }
        return b.createdAt.localeCompare(a.createdAt);
      }
      if (sortMode === 'cobranca') {
        const rank = (s: EnrichedSignal) => {
          if (s.sla.reminderStatus === 'HORA_DE_COBRAR_PROXIMO') return 0;
          if (!s.sla.isInformationalOnly && s.sla.reminderStatus === 'SEM_PROTOCOLO') return 1;
          if (s.sla.reminderStatus === 'AGUARDANDO_PRAZO') return 2;
          if (s.sla.isInformationalOnly) return 3;
          return 4;
        };
        const diff = rank(a) - rank(b);
        if (diff !== 0) return diff;
        if (b.corroborationCount !== a.corroborationCount) {
          return b.corroborationCount - a.corroborationCount;
        }
        return b.createdAt.localeCompare(a.createdAt);
      }
      return b.createdAt.localeCompare(a.createdAt);
    });
  }

  async listSignals(filters: SignalListFilters = {}): Promise<{
    items: EnrichedSignal[];
    total: number;
    pagination: PaginationMeta;
    summary: DashboardSummary;
    emptyStateMessage: string | null;
    dataNotice: string;
  }> {
    const sorted = await this.getFilteredSortedSignals(filters);
    const summary = this.buildSummary(sorted);

    const rawLimit = typeof filters.limit === 'number' && Number.isFinite(filters.limit) ? Math.floor(filters.limit) : 20;
    const limit = Math.min(100, Math.max(1, rawLimit));
    const rawOffset = typeof filters.offset === 'number' && Number.isFinite(filters.offset) ? Math.floor(filters.offset) : 0;
    const offset = Math.max(0, rawOffset);

    const paginatedItems = sorted.slice(offset, offset + limit);
    const pagination: PaginationMeta = {
      total: sorted.length,
      limit,
      offset,
      hasMore: offset + paginatedItems.length < sorted.length
    };

    const emptyStateMessage =
      sorted.length === 0
        ? 'Nenhuma publicação encontrada nesse filtro. Limpe a busca ou envie um novo relato para este portal/bairro.'
        : null;

    return {
      items: paginatedItems,
      total: sorted.length,
      pagination,
      summary,
      emptyStateMessage,
      dataNotice:
        'Publicações com selo DEMO são exemplos demonstrativos (sem dados pessoais). Números oficiais vêm de fontes públicas agregadas (FBSP / IBGE / MJSP).'
    };
  }

  async exportSignalsCsv(filters: SignalListFilters = {}): Promise<string> {
    const items = await this.getFilteredSortedSignals(filters);
    const header = [
      'protocolo',
      'origem_demo',
      'portal',
      'tipo_post',
      'titulo',
      'municipio',
      'uf',
      'ibge',
      'bairro_regiao',
      'categoria',
      'esfera_responsavel',
      'orgao_principal',
      'confirmacoes_ainda_esta',
      'sinalizacoes_normalizou',
      'status_verificacao',
      'etapa_protocolo_confirmada',
      'protocolo_orgao_externo',
      'situacao_lembrete',
      'criado_em'
    ];

    const rows = items.map((s) =>
      [
        s.protocolCode,
        s.isSyntheticDemo ? 'DADO_SINTETICO_DEMO' : 'COMUNIDADE_ANONIMA',
        s.portal.name,
        s.postType,
        s.headline,
        s.municipalityName,
        s.uf,
        s.ibgeCode,
        s.zone,
        s.dePara.categoryLabel,
        s.dePara.primarySphere,
        s.dePara.primaryOrgan,
        s.corroborationCount,
        s.normalizationsCount,
        s.verificationStatus,
        s.protocolTracking.confirmedStage,
        s.protocolTracking.externalProtocolCode || '',
        s.sla.reminderHeadline,
        s.createdAt
      ]
        .map(escapeCsvCell)
        .join(',')
    );

    return `\uFEFF${header.join(',')}\n${rows.join('\n')}\n`;
  }

  async getSignalById(id: string): Promise<EnrichedSignal> {
    const signal = await this.repository.getSignalById(id);
    if (!signal) {
      throw new DomainNotFoundError(`Sinal territorial "${id}" não encontrado.`);
    }
    return this.enrichSignal(signal);
  }

  async createSignal(input: CreateSignalInput): Promise<{
    signal: EnrichedSignal;
    similarActiveSignals: Array<{ id: string; protocolCode: string; locationReference: string; corroborationCount: number }>;
  }> {
    let municipality: MunicipalityCatalogItem | undefined;

    if (input.ibgeCode) {
      municipality = await this.repository.getMunicipality(input.ibgeCode);
    }

    if (!municipality && input.customMunicipality) {
      municipality = buildFallbackMunicipality({
        ibgeCode: input.ibgeCode,
        name: input.customMunicipality.name,
        uf: input.customMunicipality.uf,
        hasMunicipalGuard: input.customMunicipality.hasMunicipalGuard
      });
    }

    if (!municipality) {
      throw new DomainValidationError(
        'UNKNOWN_MUNICIPALITY',
        'Informe um município do catálogo ou preencha nome e UF de qualquer município brasileiro.'
      );
    }

    // 1. Privacy by Design + Anti-Vigilante Guardrail: block PII & personal accusations
    assertNoPii({
      headline: input.headline,
      municipalityName: input.customMunicipality?.name,
      zone: input.zone,
      locationReference: input.locationReference,
      description: input.description,
      evidenceCaption: input.evidence?.caption
    });

    // 2. Evidence Sanitizer (EXIF stripping + SHA-256 integrity hash)
    const sanitizedEvidence = input.evidence ? sanitizeEvidence(input.evidence, false) : null;

    // 3. De/Para Institutional Classification
    const dePara = classifySignalDePara(input.category, municipality);

    // 4. Cluster detection (accent-insensitive)
    const existing = await this.repository.listSignals();
    const normInputZone = normalizeSearchText(input.zone);
    const similarActiveSignals = existing
      .filter(
        (s) =>
          s.ibgeCode === municipality!.ibgeCode &&
          normalizeSearchText(s.zone) === normInputZone &&
          s.category === input.category &&
          s.status !== 'RESOLVIDO'
      )
      .slice(0, 3)
      .map((s) => ({
        id: s.id,
        protocolCode: s.protocolCode,
        locationReference: s.locationReference,
        corroborationCount: s.corroborationCount
      }));

    const now = new Date().toISOString();
    const id = `sig_${crypto.randomBytes(6).toString('hex')}`;
    const seq = String(existing.length + 1).padStart(4, '0');
    const protocolCode = `AVP-${municipality.ibgeCode}-${seq}`;
    const resolvedPortal = findPortalById(
      input.portalId || inferPortalForLegacySignal(municipality.ibgeCode, input.zone, input.category)
    );
    const resolvedPostType = input.postType || inferPostType(input.category, 'SINALIZADO');
    const resolvedAuthorRole = input.authorRole || 'SEGUIDOR_ANONIMO';
    const resolvedHeadline =
      input.headline?.trim() || `${dePara.categoryLabel} — ${input.zone.trim()}`;

    const auditLog: AuditLogEntry[] = [
      {
        id: `aud_${crypto.randomBytes(4).toString('hex')}`,
        timestamp: now,
        action: 'SINAL_CRIADO',
        actorType: resolvedAuthorRole === 'PORTAL_COMUNITARIO' ? 'PORTAL_COMUNITARIO' : 'CIDADAO_ANONIMO',
        summary: `Publicado na timeline do canal ${resolvedPortal.name} (${resolvedPostType}) sem dados pessoais.`
      },
      {
        id: `aud_${crypto.randomBytes(4).toString('hex')}`,
        timestamp: now,
        action: 'DE_PARA_CLASSIFICADO',
        actorType: 'MOTOR_SISTEMA',
        summary: `Responsável mapeado: ${dePara.primarySphere} (${dePara.primaryOrgan}). Ainda sem protocolo oficial confirmado.`
      }
    ];

    if (sanitizedEvidence) {
      auditLog.push({
        id: `aud_${crypto.randomBytes(4).toString('hex')}`,
        timestamp: now,
        action: 'EVIDENCIA_HIGIENIZADA',
        actorType: 'MOTOR_SISTEMA',
        summary:
          sanitizedEvidence.type === 'IMAGEM_AMBIENTE'
            ? `Imagem higienizada (${sanitizedEvidence.mimeType}, EXIF removido: ${sanitizedEvidence.removedMetadataTags.join(', ') || 'nenhuma tag sensível encontrada'}, SHA-256: ${sanitizedEvidence.sha256.slice(0, 16)}...).`
            : `Link público HTTPS validado e registrado com hash SHA-256 (${sanitizedEvidence.sha256.slice(0, 16)}...).`,
        metadata: {
          evidenceId: sanitizedEvidence.id,
          exifStripped: sanitizedEvidence.exifStripped,
          sha256: sanitizedEvidence.sha256
        }
      });
    }

    const newSignal: TerritorialSignal = {
      id,
      protocolCode,
      portalId: resolvedPortal.id,
      postType: resolvedPostType,
      authorRole: resolvedAuthorRole,
      headline: resolvedHeadline,
      ibgeCode: municipality.ibgeCode,
      municipalityName: municipality.name,
      uf: municipality.uf,
      hasMunicipalGuard: municipality.hasMunicipalGuard,
      zone: input.zone.trim(),
      locationReference: input.locationReference.trim(),
      category: input.category,
      shift: input.shift,
      description: input.description.trim(),
      status: 'SINALIZADO',
      protocolTracking: {
        confirmedStage: 0,
        lastConfirmedAt: null,
        lastConfirmedChannel: null,
        lastConfirmedNote: null,
        externalProtocolCode: null
      },
      corroborationCount: 1,
      voicesCount: 0,
      normalizationsCount: 0,
      resolutionConfirmations: 0,
      isSyntheticDemo: false,
      syntheticOriginNote: null,
      createdAt: now,
      updatedAt: now,
      resolvedAt: null,
      resolutionSummary: null,
      resolutionEvidence: null,
      dePara,
      evidence: sanitizedEvidence,
      auditLog
    };

    await this.repository.createSignal(newSignal);
    const enriched = await this.enrichSignal(newSignal);

    return {
      signal: enriched,
      similarActiveSignals
    };
  }

  async corroborateSignal(
    id: string,
    input: CorroborateSignalInput,
    sessionKey?: string
  ): Promise<EnrichedSignal> {
    const signal = await this.repository.getSignalById(id);
    if (!signal) {
      throw new DomainNotFoundError(`Sinal territorial "${id}" não encontrado.`);
    }

    if (signal.status === 'RESOLVIDO') {
      throw new DomainValidationError(
        'SIGNAL_ALREADY_RESOLVED',
        'Este ponto já foi marcado como resolvido e não recebe novas confirmações.'
      );
    }

    assertNoPii({ contextNote: input.contextNote });
    await this.assertAnonymousActionAllowed('corroborate', id, sessionKey);

    const now = new Date().toISOString();
    const record: CorroborationRecord = {
      id: `cor_${crypto.randomBytes(5).toString('hex')}`,
      signalId: signal.id,
      createdAt: now,
      shiftObserved: input.shiftObserved,
      contextNote: input.contextNote?.trim() || null,
      isSyntheticDemo: false
    };

    await this.repository.addCorroboration(record);

    const nextCount = signal.corroborationCount + 1;
    const nextVoicesCount = (signal.voicesCount ?? 0) + 1;
    const nextStatus: SignalStatus =
      signal.status === 'SINALIZADO' && nextCount >= 2 ? 'CONSOLIDADO' : signal.status;

    const updated: TerritorialSignal = {
      ...signal,
      corroborationCount: nextCount,
      voicesCount: nextVoicesCount,
      status: nextStatus,
      updatedAt: now,
      auditLog: [
        ...signal.auditLog,
        {
          id: `aud_${crypto.randomBytes(4).toString('hex')}`,
          timestamp: now,
          action: 'CORROBORACAO_COMUNITARIA',
          actorType: 'CIDADAO_ANONIMO',
          summary: `Confirmação comunitária ("Ainda está assim / Também vi") registrada para o turno ${input.shiftObserved}. Total acumulado: ${nextCount}.`
        }
      ]
    };

    await this.repository.updateSignal(updated);
    return this.enrichSignal(updated);
  }

  async normalizeOrContestSignal(
    id: string,
    input: NormalizeSignalInput,
    sessionKey?: string
  ): Promise<EnrichedSignal> {
    const signal = await this.repository.getSignalById(id);
    if (!signal) {
      throw new DomainNotFoundError(`Sinal territorial "${id}" não encontrado.`);
    }

    if (signal.status === 'RESOLVIDO') {
      throw new DomainValidationError(
        'SIGNAL_ALREADY_RESOLVED',
        'Este ponto já foi encerrado como resolvido.'
      );
    }

    assertNoPii({ note: input.note });
    await this.assertAnonymousActionAllowed('normalize', id, sessionKey);

    const now = new Date().toISOString();
    const nextNorms = (signal.normalizationsCount ?? 0) + 1;
    const reasonLabel =
      input.reason === 'POSSIVEL_BOATO'
        ? 'Possível boato / falso alarme'
        : 'Situação já normalizou no local';

    const hasNote = Boolean(input.note?.trim());
    if (hasNote) {
      await this.repository.addCorroboration({
        id: `cor_${crypto.randomBytes(5).toString('hex')}`,
        signalId: signal.id,
        createdAt: now,
        shiftObserved: signal.shift,
        contextNote: `[${reasonLabel}] ${input.note!.trim()}`,
        isSyntheticDemo: false
      });
    }

    const updated: TerritorialSignal = {
      ...signal,
      normalizationsCount: nextNorms,
      voicesCount: (signal.voicesCount ?? 0) + (hasNote ? 1 : 0),
      updatedAt: now,
      auditLog: [
        ...signal.auditLog,
        {
          id: `aud_${crypto.randomBytes(4).toString('hex')}`,
          timestamp: now,
          action: 'SITUACAO_NORMALIZADA',
          actorType: 'CIDADAO_ANONIMO',
          summary: `${reasonLabel} sinalizado pela comunidade (${nextNorms} registro(s)).${hasNote ? ` Obs.: ${input.note!.trim()}` : ''}`
        }
      ]
    };

    await this.repository.updateSignal(updated);
    return this.enrichSignal(updated);
  }

  async recordProtocolCheckin(id: string, input: ProtocolCheckinInput): Promise<EnrichedSignal> {
    const signal = await this.repository.getSignalById(id);
    if (!signal) {
      throw new DomainNotFoundError(`Sinal territorial "${id}" não encontrado.`);
    }

    if (signal.status === 'RESOLVIDO') {
      throw new DomainValidationError(
        'SIGNAL_ALREADY_RESOLVED',
        'Este ponto já foi marcado como resolvido.'
      );
    }

    const currentStage = signal.protocolTracking?.confirmedStage ?? 0;
    if (input.stage > currentStage + 1) {
      throw new DomainValidationError(
        'OUT_OF_SEQUENCE_STAGE',
        `Para manter o lembrete honesto, confirme primeiro o Passo ${currentStage + 1} antes de avançar para o Passo ${input.stage}.`
      );
    }

    assertNoPii({
      channelName: input.channelName,
      externalProtocolCode: input.externalProtocolCode,
      note: input.note
    });

    const now = new Date().toISOString();
    const channelLabel = input.channelName?.trim() || `Passo ${input.stage} (canal oficial)`;
    const extCode = input.externalProtocolCode?.trim() || null;

    const updated: TerritorialSignal = {
      ...signal,
      status: 'COMPETENCIA_MAPEADA',
      updatedAt: now,
      protocolTracking: {
        confirmedStage: input.stage,
        lastConfirmedAt: now,
        lastConfirmedChannel: channelLabel,
        lastConfirmedNote: input.note.trim(),
        externalProtocolCode: extCode
      },
      auditLog: [
        ...signal.auditLog,
        {
          id: `aud_${crypto.randomBytes(4).toString('hex')}`,
          timestamp: now,
          action: 'PROTOCOLO_CONFIRMADO',
          actorType: 'CIDADAO_ANONIMO',
          summary: `Protocolo real confirmado no Passo ${input.stage} (${channelLabel}${extCode ? ` · Protocolo: ${extCode}` : ''}): ${input.note.trim()}`
        }
      ]
    };

    await this.repository.updateSignal(updated);
    return this.enrichSignal(updated);
  }

  async updateSignalStatus(
    id: string,
    input: UpdateStatusInput,
    sessionKey?: string
  ): Promise<EnrichedSignal> {
    const signal = await this.repository.getSignalById(id);
    if (!signal) {
      throw new DomainNotFoundError(`Sinal territorial "${id}" não encontrado.`);
    }

    if (!isTransitionAllowed(signal.status, input.newStatus)) {
      throw new DomainValidationError(
        'INVALID_STATUS_TRANSITION',
        `Transição de status inválida: não é permitido alterar de "${signal.status}" para "${input.newStatus}".`
      );
    }

    assertNoPii({
      publicNote: input.publicNote,
      afterEvidenceCaption: input.afterEvidence?.caption
    });

    const sanitizedAfterEvidence = input.afterEvidence
      ? sanitizeEvidence(input.afterEvidence, false)
      : signal.resolutionEvidence ?? null;

    const now = new Date().toISOString();

    // Anti-sabotage guard (T3): community-confirmed points (3+ confirmations) require 2 independent resolution confirmations
    if (input.newStatus === 'RESOLVIDO' && signal.corroborationCount >= 3) {
      await this.assertAnonymousActionAllowed('resolve_confirm', id, sessionKey);
      const currentResConfs = signal.resolutionConfirmations ?? 0;

      if (currentResConfs < 1) {
        const pendingResolution: TerritorialSignal = {
          ...signal,
          status: 'ACAO_REGISTRADA',
          resolutionConfirmations: 1,
          resolutionSummary: `Em verificação (1/2 confirmações): ${input.publicNote.trim()}`,
          resolutionEvidence: sanitizedAfterEvidence,
          updatedAt: now,
          auditLog: [
            ...signal.auditLog,
            {
              id: `aud_${crypto.randomBytes(4).toString('hex')}`,
              timestamp: now,
              action: 'RESOLUCAO_PROPOSTA',
              actorType: 'CIDADAO_ANONIMO',
              summary: `1ª confirmação de resolução registrada (proteção anti-sabotagem — falta 1 confirmação de outro morador): ${input.publicNote.trim()}`
            }
          ]
        };
        await this.repository.updateSignal(pendingResolution);
        return this.enrichSignal(pendingResolution);
      }
    }

    const isResolved = input.newStatus === 'RESOLVIDO';

    const updated: TerritorialSignal = {
      ...signal,
      status: input.newStatus,
      postType: isResolved ? 'CONQUISTA' : signal.postType,
      resolutionConfirmations: isResolved ? Math.max(2, (signal.resolutionConfirmations ?? 0) + 1) : signal.resolutionConfirmations ?? 0,
      updatedAt: now,
      resolvedAt: isResolved ? now : signal.resolvedAt,
      resolutionSummary: isResolved ? input.publicNote.trim() : signal.resolutionSummary,
      resolutionEvidence: sanitizedAfterEvidence,
      auditLog: [
        ...signal.auditLog,
        {
          id: `aud_${crypto.randomBytes(4).toString('hex')}`,
          timestamp: now,
          action: 'STATUS_ATUALIZADO',
          actorType: 'CIDADAO_ANONIMO',
          summary: `Status alterado de ${signal.status} para ${input.newStatus}: ${input.publicNote.trim()}`
        }
      ]
    };

    await this.repository.updateSignal(updated);
    return this.enrichSignal(updated);
  }

  async generateDossier(id: string): Promise<CivicAccountabilityDossier> {
    const signal = await this.repository.getSignalById(id);
    if (!signal) {
      throw new DomainNotFoundError(`Sinal territorial "${id}" não encontrado.`);
    }
    const municipality = await this.resolveMunicipalityForSignal(signal);

    const now = new Date().toISOString();
    const updated: TerritorialSignal = {
      ...signal,
      updatedAt: now,
      auditLog: [
        ...signal.auditLog,
        {
          id: `aud_${crypto.randomBytes(4).toString('hex')}`,
          timestamp: now,
          action: 'DOSSIE_GERADO',
          actorType: 'CIDADAO_ANONIMO',
          summary: 'Dossiê Técnico de Cobrança Cívica exportado com fontes oficiais e trilha de auditoria.'
        }
      ]
    };
    await this.repository.updateSignal(updated);

    const enriched = await this.enrichSignal(updated);
    return generateAccountabilityDossier(enriched, municipality);
  }

  async verifyEvidence(id: string): Promise<{
    signalId: string;
    protocolCode: string;
    hasEvidence: boolean;
    integrity: {
      valid: boolean;
      expectedSha256: string;
      computedSha256: string;
    } | null;
    exifStripped: boolean;
    removedMetadataTags: string[];
  }> {
    const signal = await this.repository.getSignalById(id);
    if (!signal) {
      throw new DomainNotFoundError(`Sinal territorial "${id}" não encontrado.`);
    }

    if (!signal.evidence) {
      return {
        signalId: signal.id,
        protocolCode: signal.protocolCode,
        hasEvidence: false,
        integrity: null,
        exifStripped: false,
        removedMetadataTags: []
      };
    }

    return {
      signalId: signal.id,
      protocolCode: signal.protocolCode,
      hasEvidence: true,
      integrity: verifyEvidenceIntegrity(signal.evidence),
      exifStripped: signal.evidence.exifStripped,
      removedMetadataTags: signal.evidence.removedMetadataTags
    };
  }

  async ingestWhatsAppWebhook(rawBody: unknown): Promise<WhatsAppWebhookResult> {
    const inbound = extractWhatsAppInbound(rawBody);
    if (!inbound) {
      return {
        ok: false,
        outcome: 'NEEDS_MORE_INFO',
        sourceFormat: 'SIMULATOR',
        sourceMode: 'TEXT',
        senderPhoneStored: false,
        botReply:
          '👋 Olá! Envie uma mensagem contando o bairro e o problema no espaço público (ex.: "Ponto de ônibus de Itaquera sem luz à noite") — sem nome, CPF ou telefone.'
      };
    }

    if (inbound.isUnsupportedAudioPayload) {
      return {
        ok: false,
        outcome: 'NEEDS_MORE_INFO',
        sourceFormat: inbound.sourceFormat,
        sourceMode: 'VOICE_TRANSCRIPT',
        senderPhoneStored: false,
        botReply:
          '🎙️ Recebemos seu áudio! No ambiente gratuito de demonstração, use o botão de microfone do simulador "Zap do Bairro" (transcrição gratuita no navegador) ou envie a descrição em texto curto.'
      };
    }

    if (inbound.message.length < 10) {
      return {
        ok: false,
        outcome: 'NEEDS_MORE_INFO',
        sourceFormat: inbound.sourceFormat,
        sourceMode: inbound.sourceMode,
        senderPhoneStored: false,
        botReply:
          '📝 Conte um pouquinho mais (pelo menos uma frase curta com o bairro e o que está acontecendo) para eu classificar o órgão certo e publicar anonimamente!'
      };
    }

    if (isEmergencyInProgress(inbound.message)) {
      return {
        ok: false,
        outcome: 'EMERGENCY_REDIRECT',
        sourceFormat: inbound.sourceFormat,
        sourceMode: inbound.sourceMode,
        senderPhoneStored: false,
        botReply: [
          '🚨 *EMERGÊNCIA EM ANDAMENTO? LIGUE AGORA!*',
          'Este canal comunitário NÃO aciona viaturas.',
          '• *190* — Polícia Militar',
          '• *180* — Central da Mulher',
          '• *192* — SAMU | *193* — Bombeiros',
          '',
          'Assim que estiver em segurança, você pode registrar o ponto para cobrança preventiva do bairro.'
        ].join('\n')
      };
    }

    const municipalities = await this.repository.listMunicipalities();
    const { draft, createInput } = buildSignalDraftFromWhatsApp(inbound, municipalities);

    try {
      const { signal, similarActiveSignals } = await this.createSignal(createInput);
      const exifLine = signal.evidence?.exifStripped
        ? `📸 Foto higienizada (EXIF/GPS removido · SHA-256 ${signal.evidence.sha256.slice(0, 12)}...).`
        : null;

      const replyLines = [
        `✅ *Publicado anonimamente no A Voz do Povo!*`,
        `• *Protocolo:* ${signal.protocolCode}`,
        `• *Portal:* ${signal.portal.name}`,
        `• *Local:* ${signal.zone} (${signal.municipalityName}/${signal.uf})`,
        `• *Responsável mapeado:* ${signal.dePara.primarySphere} — ${signal.dePara.primaryOrgan}`,
        exifLine,
        '🔒 Seu número de WhatsApp não foi salvo nem exibido.',
        '👉 Compartilhe o link com vizinhos para somar confirmações e abrir protocolo no órgão oficial.'
      ].filter(Boolean);

      return {
        ok: true,
        outcome: 'PUBLISHED',
        sourceFormat: inbound.sourceFormat,
        sourceMode: inbound.sourceMode,
        senderPhoneStored: false,
        botReply: replyLines.join('\n'),
        parsedPreview: draft,
        signal,
        similarActiveSignals
      };
    } catch (err) {
      const formatted = formatWhatsAppErrorReply(err);
      return {
        ok: false,
        outcome: formatted.outcome,
        sourceFormat: inbound.sourceFormat,
        sourceMode: inbound.sourceMode,
        senderPhoneStored: false,
        botReply: formatted.botReply,
        parsedPreview: draft,
        violations: formatted.violations
      };
    }
  }
}
