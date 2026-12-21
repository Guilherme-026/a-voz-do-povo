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
  OfficialIndicator,
  PostType,
  ProtocolCheckinInput,
  ProtocolTracking,
  ReliabilityLevel,
  SignalCategory,
  SignalStatus,
  TerritorialSignal,
  UpdateStatusInput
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
}

function inferPostType(category: SignalCategory, status: SignalStatus): PostType {
  if (status === 'RESOLVIDO') return 'CONQUISTA';
  if (category === 'PONTO_ONIBUS_ESTACAO') return 'TRANSPORTE_VIA';
  if (category === 'REINCIDENCIA_FURTO_ROUBO_VIA' || category === 'CONFLITO_PERTURBACAO_ORDEM') {
    return 'ALERTA_AGORA';
  }
  return 'COBRANCA_BAIRRO';
}

export class SignalService {
  constructor(private readonly repository: SignalRepository) {}

  async init(): Promise<void> {
    await this.repository.init();
  }

  getStorageMode(): 'memory' | 'firestore' {
    return this.repository.mode;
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

  private async enrichSignal(signal: TerritorialSignal): Promise<EnrichedSignal> {
    const municipality = await this.resolveMunicipalityForSignal(signal);
    const officialContext = matchOfficialIndicators(signal.ibgeCode, signal.uf, signal.category);
    const reliability = evaluateReliability(signal, officialContext);
    const sla = evaluateSlaAndEscalation(signal, municipality);
    const corroborations = await this.repository.listCorroborations(signal.id);

    const resolvedPortalId =
      signal.portalId || inferPortalForLegacySignal(signal.ibgeCode, signal.zone, signal.category);
    const portal = findPortalById(resolvedPortalId);
    const postType: PostType =
      signal.status === 'RESOLVIDO' ? 'CONQUISTA' : signal.postType || inferPostType(signal.category, signal.status);
    const authorRole: AuthorRole = signal.authorRole || 'SEGUIDOR_ANONIMO';
    const headline =
      signal.headline?.trim() || `${signal.dePara.categoryLabel} — ${signal.zone}`;
    const protocolTracking: ProtocolTracking = signal.protocolTracking ?? {
      confirmedStage: 0,
      lastConfirmedAt: null,
      lastConfirmedChannel: null,
      lastConfirmedNote: null
    };

    return {
      ...signal,
      portalId: portal.id,
      portal,
      postType,
      authorRole,
      headline,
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

      if (item.status === 'RESOLVIDO') {
        resolvedSignals++;
      } else {
        activeSignals++;
        if (item.sla.isOverdue) overdueSignals++;
        if (item.status === 'ESCALONAVEL' || item.sla.recommendedStatus === 'ESCALONAVEL') {
          escalatableSignals++;
        }
      }

      if (item.reliability.level !== 'SINAL_INICIAL') {
        corroboratedSignals++;
      }
    }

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
      byCategory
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
    const normZone = (params.zone || '').trim().toLowerCase();
    const normMunName = (params.municipalityName || '').trim().toLowerCase();

    const matches = existing
      .filter((s) => {
        if (s.status === 'RESOLVIDO') return false;
        if (params.category && s.category !== params.category) return false;
        if (params.ibgeCode && s.ibgeCode !== params.ibgeCode) return false;
        if (!params.ibgeCode && normMunName && s.municipalityName.toLowerCase() !== normMunName) return false;
        return true;
      })
      .sort((a, b) => {
        const aZoneMatch = normZone && a.zone.toLowerCase().includes(normZone) ? 1 : 0;
        const bZoneMatch = normZone && b.zone.toLowerCase().includes(normZone) ? 1 : 0;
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

    return matches;
  }

  async listSignals(filters: SignalListFilters = {}): Promise<{
    items: EnrichedSignal[];
    total: number;
    summary: DashboardSummary;
    emptyStateMessage: string | null;
    dataNotice: string;
  }> {
    const rawSignals = await this.repository.listSignals();
    const allEnriched = await Promise.all(rawSignals.map((s) => this.enrichSignal(s)));

    const filtered = allEnriched.filter((item) => {
      if (filters.portalId && item.portal.id !== filters.portalId) return false;
      if (filters.postType && item.postType !== filters.postType) return false;
      if (filters.ibgeCode && item.ibgeCode !== filters.ibgeCode) return false;
      if (filters.zone && !item.zone.toLowerCase().includes(filters.zone.toLowerCase())) return false;
      if (filters.category && item.category !== filters.category) return false;
      if (filters.sphere && item.dePara.primarySphere !== filters.sphere) return false;
      if (filters.status && item.status !== filters.status) return false;
      if (filters.reliabilityLevel && item.reliability.level !== filters.reliabilityLevel) return false;

      if (filters.search && filters.search.trim().length > 0) {
        const q = filters.search.trim().toLowerCase();
        const haystack = [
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
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }

      return true;
    });

    const sortMode = filters.sort || 'recentes';
    const sorted = [...filtered].sort((a, b) => {
      if (sortMode === 'populares') {
        if (b.corroborationCount !== a.corroborationCount) {
          return b.corroborationCount - a.corroborationCount;
        }
        return b.createdAt.localeCompare(a.createdAt);
      }
      if (sortMode === 'cobranca') {
        const rank = (r: EnrichedSignal['sla']['reminderStatus']) => {
          if (r === 'HORA_DE_COBRAR_PROXIMO') return 0;
          if (r === 'SEM_PROTOCOLO') return 1;
          if (r === 'AGUARDANDO_PRAZO') return 2;
          return 3;
        };
        const diff = rank(a.sla.reminderStatus) - rank(b.sla.reminderStatus);
        if (diff !== 0) return diff;
        if (b.corroborationCount !== a.corroborationCount) {
          return b.corroborationCount - a.corroborationCount;
        }
        return b.createdAt.localeCompare(a.createdAt);
      }
      return b.createdAt.localeCompare(a.createdAt);
    });

    const summary = this.buildSummary(sorted);
    const emptyStateMessage =
      sorted.length === 0
        ? 'Nenhuma publicação encontrada nesse filtro. Limpe a busca ou envie um novo relato para este portal/bairro.'
        : null;

    return {
      items: sorted,
      total: sorted.length,
      summary,
      emptyStateMessage,
      dataNotice:
        'Publicações com selo DEMO são exemplos demonstrativos (sem dados pessoais). Números oficiais vêm de fontes públicas agregadas (FBSP / IBGE / MJSP).'
    };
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

    // 1. Privacy by Design: block personal data before any processing or persistence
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

    // 4. Cluster detection (similar active signals in same municipality + zone + category)
    const existing = await this.repository.listSignals();
    const similarActiveSignals = existing
      .filter(
        (s) =>
          s.ibgeCode === municipality!.ibgeCode &&
          s.zone.toLowerCase() === input.zone.trim().toLowerCase() &&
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
        lastConfirmedNote: null
      },
      corroborationCount: 1,
      isSyntheticDemo: false,
      syntheticOriginNote: null,
      createdAt: now,
      updatedAt: now,
      resolvedAt: null,
      resolutionSummary: null,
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

  async corroborateSignal(id: string, input: CorroborateSignalInput): Promise<EnrichedSignal> {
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
    const nextStatus: SignalStatus =
      signal.status === 'SINALIZADO' && nextCount >= 2 ? 'CONSOLIDADO' : signal.status;

    const updated: TerritorialSignal = {
      ...signal,
      corroborationCount: nextCount,
      status: nextStatus,
      updatedAt: now,
      auditLog: [
        ...signal.auditLog,
        {
          id: `aud_${crypto.randomBytes(4).toString('hex')}`,
          timestamp: now,
          action: 'CORROBORACAO_COMUNITARIA',
          actorType: 'CIDADAO_ANONIMO',
          summary: `Confirmação comunitária ("Também passo por isso") registrada para o turno ${input.shiftObserved}. Total acumulado: ${nextCount}.`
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

    assertNoPii({
      channelName: input.channelName,
      note: input.note
    });

    const now = new Date().toISOString();
    const channelLabel = input.channelName?.trim() || `Passo ${input.stage} (canal oficial)`;

    const updated: TerritorialSignal = {
      ...signal,
      status: 'COMPETENCIA_MAPEADA',
      updatedAt: now,
      protocolTracking: {
        confirmedStage: input.stage,
        lastConfirmedAt: now,
        lastConfirmedChannel: channelLabel,
        lastConfirmedNote: input.note.trim()
      },
      auditLog: [
        ...signal.auditLog,
        {
          id: `aud_${crypto.randomBytes(4).toString('hex')}`,
          timestamp: now,
          action: 'PROTOCOLO_CONFIRMADO',
          actorType: 'CIDADAO_ANONIMO',
          summary: `Protocolo real confirmado no Passo ${input.stage} (${channelLabel}): ${input.note.trim()}`
        }
      ]
    };

    await this.repository.updateSignal(updated);
    return this.enrichSignal(updated);
  }

  async updateSignalStatus(id: string, input: UpdateStatusInput): Promise<EnrichedSignal> {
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

    assertNoPii({ publicNote: input.publicNote });

    const now = new Date().toISOString();
    const isResolved = input.newStatus === 'RESOLVIDO';

    const updated: TerritorialSignal = {
      ...signal,
      status: input.newStatus,
      postType: isResolved ? 'CONQUISTA' : signal.postType,
      updatedAt: now,
      resolvedAt: isResolved ? now : signal.resolvedAt,
      resolutionSummary: isResolved ? input.publicNote.trim() : signal.resolutionSummary,
      auditLog: [
        ...signal.auditLog,
        {
          id: `aud_${crypto.randomBytes(4).toString('hex')}`,
          timestamp: now,
          action: 'STATUS_ATUALIZADO',
          actorType: 'REVISAO_DEMO',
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
}
