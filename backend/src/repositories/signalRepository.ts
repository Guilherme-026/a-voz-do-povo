import fs from 'node:fs';
import path from 'node:path';
import { getApps, initializeApp } from 'firebase-admin/app';
import { Firestore, getFirestore } from 'firebase-admin/firestore';
import {
  CorroborationRecord,
  MunicipalityCatalogItem,
  OfficialIndicator,
  TerritorialSignal
} from '../types/domain';
import { MUNICIPALITIES_CATALOG } from '../data/municipalities';
import { OFFICIAL_INDICATORS } from '../data/officialIndicators';
import { buildSyntheticSeedData } from '../data/syntheticSeed';

export interface SignalRepository {
  readonly mode: 'memory' | 'firestore';
  init(): Promise<void>;
  listMunicipalities(): Promise<MunicipalityCatalogItem[]>;
  getMunicipality(ibgeCode: string): Promise<MunicipalityCatalogItem | undefined>;
  listOfficialIndicators(): Promise<OfficialIndicator[]>;
  listSignals(): Promise<TerritorialSignal[]>;
  getSignalById(id: string): Promise<TerritorialSignal | undefined>;
  createSignal(signal: TerritorialSignal): Promise<TerritorialSignal>;
  updateSignal(signal: TerritorialSignal): Promise<TerritorialSignal>;
  listCorroborations(signalId: string): Promise<CorroborationRecord[]>;
  addCorroboration(record: CorroborationRecord): Promise<CorroborationRecord>;
  /** Returns true if allowed (and records TTL); returns false if already interacted within TTL */
  checkAndRecordInteraction(hash: string, ttlMs: number): Promise<boolean>;
}

export class MemorySignalRepository implements SignalRepository {
  public readonly mode = 'memory' as const;
  private signals = new Map<string, TerritorialSignal>();
  private corroborations = new Map<string, CorroborationRecord[]>();
  private interactionGuards = new Map<string, number>();
  private initialized = false;

  async init(): Promise<void> {
    if (this.initialized) return;
    const seed = buildSyntheticSeedData();
    for (const signal of seed.signals) {
      this.signals.set(signal.id, signal);
    }
    for (const cor of seed.corroborations) {
      const list = this.corroborations.get(cor.signalId) ?? [];
      list.push(cor);
      this.corroborations.set(cor.signalId, list);
    }
    this.initialized = true;
  }

  async listMunicipalities(): Promise<MunicipalityCatalogItem[]> {
    return MUNICIPALITIES_CATALOG;
  }

  async getMunicipality(ibgeCode: string): Promise<MunicipalityCatalogItem | undefined> {
    return MUNICIPALITIES_CATALOG.find((m) => m.ibgeCode === ibgeCode);
  }

  async listOfficialIndicators(): Promise<OfficialIndicator[]> {
    return OFFICIAL_INDICATORS;
  }

  async listSignals(): Promise<TerritorialSignal[]> {
    await this.init();
    return Array.from(this.signals.values()).sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }

  async getSignalById(id: string): Promise<TerritorialSignal | undefined> {
    await this.init();
    return this.signals.get(id);
  }

  async createSignal(signal: TerritorialSignal): Promise<TerritorialSignal> {
    await this.init();
    this.signals.set(signal.id, signal);
    return signal;
  }

  async updateSignal(signal: TerritorialSignal): Promise<TerritorialSignal> {
    await this.init();
    this.signals.set(signal.id, signal);
    return signal;
  }

  async listCorroborations(signalId: string): Promise<CorroborationRecord[]> {
    await this.init();
    return [...(this.corroborations.get(signalId) ?? [])].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }

  async addCorroboration(record: CorroborationRecord): Promise<CorroborationRecord> {
    await this.init();
    const list = this.corroborations.get(record.signalId) ?? [];
    list.push(record);
    this.corroborations.set(record.signalId, list);
    return record;
  }

  async checkAndRecordInteraction(hash: string, ttlMs: number): Promise<boolean> {
    const now = Date.now();
    const existing = this.interactionGuards.get(hash);
    if (existing && existing > now) {
      return false;
    }
    this.interactionGuards.set(hash, now + ttlMs);
    return true;
  }
}

function resolveFirestoreConfig(): { projectId?: string; databaseId: string } {
  const envProjectId = process.env.GOOGLE_CLOUD_PROJECT || process.env.GCLOUD_PROJECT;
  const envDbId = process.env.FIRESTORE_DATABASE_ID;

  let fileConfig: { projectId?: string; firestoreDatabaseId?: string } = {};
  const candidatePaths = [
    path.resolve(process.cwd(), 'firebase-applet-config.json'),
    path.resolve(process.cwd(), '..', 'firebase-applet-config.json')
  ];

  for (const cfgPath of candidatePaths) {
    if (fs.existsSync(cfgPath)) {
      try {
        fileConfig = JSON.parse(fs.readFileSync(cfgPath, 'utf8'));
        break;
      } catch {
        // Ignore malformed config and rely on environment variables
      }
    }
  }

  return {
    projectId: envProjectId || fileConfig.projectId,
    databaseId: envDbId || fileConfig.firestoreDatabaseId || 'a-voz-do-povo-db'
  };
}

export class FirestoreSignalRepository implements SignalRepository {
  public readonly mode = 'firestore' as const;
  private db: Firestore;
  private initialized = false;

  constructor() {
    const cfg = resolveFirestoreConfig();
    const app =
      getApps().length > 0
        ? getApps()[0]
        : initializeApp(cfg.projectId ? { projectId: cfg.projectId } : undefined);
    this.db = getFirestore(app, cfg.databaseId);
    this.db.settings({ ignoreUndefinedProperties: true });
  }

  async init(): Promise<void> {
    if (this.initialized) return;

    // Ensure catalog collections and synthetic demo seed exist idempotently in Firestore
    const existingSignals = await this.db.collection('signals').limit(1).get();
    if (existingSignals.empty) {
      const seed = buildSyntheticSeedData();
      const batch = this.db.batch();

      for (const m of MUNICIPALITIES_CATALOG) {
        batch.set(this.db.collection('municipalities').doc(m.ibgeCode), m);
      }
      for (const ind of OFFICIAL_INDICATORS) {
        batch.set(this.db.collection('official_indicators').doc(ind.id), ind);
      }
      for (const s of seed.signals) {
        batch.set(this.db.collection('signals').doc(s.id), s);
      }
      for (const c of seed.corroborations) {
        batch.set(this.db.collection('corroborations').doc(c.id), c);
      }

      await batch.commit();
    } else {
      // Idempotently refresh synthetic demo docs to latest schema without touching real user posts
      const demoCheck = await this.db.collection('signals').doc('sig_demo_sp_001').get();
      const demoData = demoCheck.data() as TerritorialSignal | undefined;
      if (demoCheck.exists && (!demoData?.headline || !demoData?.protocolTracking || demoData?.voicesCount === undefined)) {
        const seed = buildSyntheticSeedData();
        const batch = this.db.batch();
        for (const s of seed.signals) {
          batch.set(this.db.collection('signals').doc(s.id), s);
        }
        await batch.commit();
      }
    }

    this.initialized = true;
  }

  async listMunicipalities(): Promise<MunicipalityCatalogItem[]> {
    await this.init();
    const snap = await this.db.collection('municipalities').get();
    const byCode = new Map<string, MunicipalityCatalogItem>();
    for (const m of MUNICIPALITIES_CATALOG) {
      byCode.set(m.ibgeCode, m);
    }
    for (const doc of snap.docs) {
      const data = doc.data() as MunicipalityCatalogItem;
      if (!byCode.has(data.ibgeCode)) {
        byCode.set(data.ibgeCode, data);
      }
    }
    return Array.from(byCode.values());
  }

  async getMunicipality(ibgeCode: string): Promise<MunicipalityCatalogItem | undefined> {
    await this.init();
    const fromStatic = MUNICIPALITIES_CATALOG.find((m) => m.ibgeCode === ibgeCode);
    if (fromStatic) return fromStatic;
    const doc = await this.db.collection('municipalities').doc(ibgeCode).get();
    if (!doc.exists) return undefined;
    return doc.data() as MunicipalityCatalogItem;
  }

  async listOfficialIndicators(): Promise<OfficialIndicator[]> {
    await this.init();
    const snap = await this.db.collection('official_indicators').get();
    if (snap.empty) return OFFICIAL_INDICATORS;
    return snap.docs.map((doc) => doc.data() as OfficialIndicator);
  }

  async listSignals(): Promise<TerritorialSignal[]> {
    await this.init();
    const snap = await this.db.collection('signals').get();
    return snap.docs
      .map((doc) => doc.data() as TerritorialSignal)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  async getSignalById(id: string): Promise<TerritorialSignal | undefined> {
    await this.init();
    const doc = await this.db.collection('signals').doc(id).get();
    if (!doc.exists) return undefined;
    return doc.data() as TerritorialSignal;
  }

  async createSignal(signal: TerritorialSignal): Promise<TerritorialSignal> {
    await this.init();
    await this.db.collection('signals').doc(signal.id).set(signal);
    return signal;
  }

  async updateSignal(signal: TerritorialSignal): Promise<TerritorialSignal> {
    await this.init();
    await this.db.collection('signals').doc(signal.id).set(signal);
    return signal;
  }

  async listCorroborations(signalId: string): Promise<CorroborationRecord[]> {
    await this.init();
    const snap = await this.db.collection('corroborations').where('signalId', '==', signalId).get();
    return snap.docs
      .map((doc) => doc.data() as CorroborationRecord)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  async addCorroboration(record: CorroborationRecord): Promise<CorroborationRecord> {
    await this.init();
    await this.db.collection('corroborations').doc(record.id).set(record);
    return record;
  }

  async checkAndRecordInteraction(hash: string, ttlMs: number): Promise<boolean> {
    await this.init();
    const now = Date.now();
    const ref = this.db.collection('interaction_guards').doc(hash);
    const snap = await ref.get();
    if (snap.exists) {
      const data = snap.data() as { expiresAt?: number } | undefined;
      if (data?.expiresAt && data.expiresAt > now) {
        return false;
      }
    }
    await ref.set({
      expiresAt: now + ttlMs,
      recordedAt: new Date(now).toISOString()
    });
    return true;
  }
}

export function createRepositoryFromEnv(): SignalRepository {
  const mode = (process.env.DATA_STORE_MODE || 'memory').toLowerCase();
  if (mode === 'firestore') {
    return new FirestoreSignalRepository();
  }
  return new MemorySignalRepository();
}
