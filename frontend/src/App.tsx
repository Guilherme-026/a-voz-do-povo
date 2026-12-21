import React, { useCallback, useEffect, useState } from 'react';
import {
  CategoryCatalogItem,
  CommunityPortal,
  DashboardSummary,
  EnrichedSignal,
  MunicipalityCatalogItem,
  OfficialIndicator,
  PaginationMeta,
  PostType,
  SignalSortMode
} from './types/api';
import { api, ApiClientError } from './services/api';
import { SignalBoard } from './components/SignalBoard';
import { RegisterSignalForm } from './components/RegisterSignalForm';
import { SignalDetailView } from './components/SignalDetailView';
import { OfficialDataGuide } from './components/OfficialDataGuide';
import { PortalsDirectory } from './components/PortalsDirectory';
import { EmergencyModal } from './components/EmergencyModal';
import { WhatsAppBotModal } from './components/WhatsAppBotModal';

type ActiveTab = 'board' | 'portals' | 'register' | 'official' | 'detail';

const PAGE_SIZE = 10;
const CONFIRMED_STORAGE_KEY = 'avp_confirmed_signals_v1';
const NORMALIZED_STORAGE_KEY = 'avp_normalized_signals_v1';

const EMPTY_FILTERS = {
  portalId: '',
  postType: '' as PostType | '',
  ibgeCode: '',
  search: '',
  sort: 'recentes' as SignalSortMode
};

function loadMapFromStorage(key: string): Record<string, boolean> {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return {};
    return JSON.parse(raw) as Record<string, boolean>;
  } catch {
    return {};
  }
}

export const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<ActiveTab>('board');
  const [portals, setPortals] = useState<CommunityPortal[]>([]);
  const [municipalities, setMunicipalities] = useState<MunicipalityCatalogItem[]>([]);
  const [categories, setCategories] = useState<CategoryCatalogItem[]>([]);
  const [indicators, setIndicators] = useState<OfficialIndicator[]>([]);
  const [indicatorNote, setIndicatorNote] = useState('');
  const [indicatorIbge, setIndicatorIbge] = useState('');

  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [signals, setSignals] = useState<EnrichedSignal[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta | null>(null);
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [emptyStateMessage, setEmptyStateMessage] = useState<string | null>(null);
  const [dataNotice, setDataNotice] = useState('');
  const [loadingBoard, setLoadingBoard] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);

  const [selectedSignal, setSelectedSignal] = useState<EnrichedSignal | null>(null);
  const [registerPortalId, setRegisterPortalId] = useState<string | undefined>(undefined);
  const [similarHint, setSimilarHint] = useState<
    Array<{ id: string; protocolCode: string; locationReference: string; corroborationCount: number }>
  >([]);

  const [confirmedIds, setConfirmedIds] = useState<Record<string, boolean>>(() =>
    loadMapFromStorage(CONFIRMED_STORAGE_KEY)
  );
  const [normalizedIds, setNormalizedIds] = useState<Record<string, boolean>>(() =>
    loadMapFromStorage(NORMALIZED_STORAGE_KEY)
  );
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    try {
      return window.localStorage.getItem('avp_theme') === 'dark' ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  });
  const [showEmergency, setShowEmergency] = useState(false);
  const [showZapBot, setShowZapBot] = useState(false);
  const [globalError, setGlobalError] = useState<string | null>(null);

  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.dataset.theme = 'dark';
    } else {
      delete document.documentElement.dataset.theme;
    }
    const themeColorMeta = document.querySelector('meta[name="theme-color"]');
    if (themeColorMeta) {
      themeColorMeta.setAttribute('content', theme === 'dark' ? '#111418' : '#006874');
    }
    try {
      window.localStorage.setItem('avp_theme', theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  const toggleTheme = () => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));

  const markConfirmed = useCallback((id: string) => {
    setConfirmedIds((prev) => {
      const next = { ...prev, [id]: true };
      try {
        window.localStorage.setItem(CONFIRMED_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore storage quota errors
      }
      return next;
    });
  }, []);

  const markNormalized = useCallback((id: string) => {
    setNormalizedIds((prev) => {
      const next = { ...prev, [id]: true };
      try {
        window.localStorage.setItem(NORMALIZED_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore storage quota errors
      }
      return next;
    });
  }, []);

  const loadCatalogs = useCallback(async () => {
    try {
      const [portalRes, munRes, catRes] = await Promise.all([
        api.getPortals(),
        api.getMunicipalities(),
        api.getCategories()
      ]);
      setPortals(portalRes.items);
      setMunicipalities(munRes.items);
      setCategories(catRes.items);
    } catch (err) {
      setGlobalError(
        err instanceof ApiClientError
          ? err.message
          : 'Não foi possível carregar os canais e cidades. Tente novamente.'
      );
    }
  }, []);

  const loadSignals = useCallback(async () => {
    setLoadingBoard(true);
    setGlobalError(null);
    try {
      const res = await api.listSignals({ ...filters, limit: PAGE_SIZE, offset: 0 });
      setSignals(res.items);
      setPagination(
        res.pagination ?? {
          total: res.total,
          limit: PAGE_SIZE,
          offset: 0,
          hasMore: res.items.length < res.total
        }
      );
      setSummary(res.summary);
      setEmptyStateMessage(res.emptyStateMessage);
      setDataNotice(res.dataNotice);
    } catch (err) {
      setGlobalError(
        err instanceof ApiClientError
          ? err.message
          : 'Falha ao carregar a timeline. Tente novamente.'
      );
    } finally {
      setLoadingBoard(false);
    }
  }, [filters]);

  const handleLoadMore = useCallback(async () => {
    if (loadingMore || !pagination?.hasMore) return;
    setLoadingMore(true);
    setGlobalError(null);
    try {
      const res = await api.listSignals({
        ...filters,
        limit: PAGE_SIZE,
        offset: signals.length
      });
      setSignals((prev) => {
        const seen = new Set(prev.map((item) => item.id));
        const nextItems = res.items.filter((item) => !seen.has(item.id));
        return [...prev, ...nextItems];
      });
      setPagination(
        res.pagination ?? {
          total: res.total,
          limit: PAGE_SIZE,
          offset: signals.length,
          hasMore: signals.length + res.items.length < res.total
        }
      );
      setSummary(res.summary);
    } catch (err) {
      setGlobalError(
        err instanceof ApiClientError
          ? err.message
          : 'Não foi possível carregar mais publicações agora.'
      );
    } finally {
      setLoadingMore(false);
    }
  }, [filters, loadingMore, pagination, signals.length]);

  const loadIndicators = useCallback(async (ibge: string) => {
    try {
      const res = await api.getIndicators(ibge || undefined);
      setIndicators(res.items);
      setIndicatorNote(res.methodologicalNote);
    } catch (err) {
      setGlobalError(
        err instanceof ApiClientError ? err.message : 'Falha ao carregar indicadores oficiais.'
      );
    }
  }, []);

  useEffect(() => {
    void loadCatalogs();
  }, [loadCatalogs]);

  useEffect(() => {
    void loadSignals();
  }, [loadSignals]);

  useEffect(() => {
    void loadIndicators(indicatorIbge);
  }, [loadIndicators, indicatorIbge]);

  const updateUrlPointParam = useCallback((signalId: string | null) => {
    const url = new URL(window.location.href);
    if (signalId) {
      url.searchParams.set('ponto', signalId);
    } else {
      url.searchParams.delete('ponto');
    }
    window.history.replaceState({}, '', `${url.pathname}${url.search}${url.hash}`);
  }, []);

  const handleOpenSignal = useCallback(
    async (id: string) => {
      setGlobalError(null);
      setSimilarHint([]);
      try {
        const detail = await api.getSignal(id);
        setSelectedSignal(detail);
        setActiveTab('detail');
        updateUrlPointParam(detail.id);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } catch (err) {
        setGlobalError(err instanceof ApiClientError ? err.message : 'Não foi possível abrir a publicação.');
      }
    },
    [updateUrlPointParam]
  );

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const sharedPointId = params.get('ponto');
    if (sharedPointId) {
      void handleOpenSignal(sharedPointId);
    }
  }, [handleOpenSignal]);

  const handleGoTab = (tab: ActiveTab) => {
    setActiveTab(tab);
    if (tab !== 'detail') {
      updateUrlPointParam(null);
    }
  };

  const handleGoRegister = (portalId?: string) => {
    setRegisterPortalId(portalId);
    handleGoTab('register');
  };

  const handleQuickConfirm = async (signal: EnrichedSignal) => {
    if (confirmedIds[signal.id]) return;
    try {
      const updated = await api.corroborateSignal(signal.id, {
        shiftObserved: signal.shift
      });
      markConfirmed(signal.id);
      setSignals((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
      if (selectedSignal?.id === updated.id) {
        setSelectedSignal(updated);
      }
    } catch (err) {
      setGlobalError(err instanceof ApiClientError ? err.message : 'Não foi possível confirmar agora.');
    }
  };

  const handleQuickNormalize = async (signal: EnrichedSignal) => {
    if (normalizedIds[signal.id]) return;
    try {
      const updated = await api.normalizeSignal(signal.id, {
        reason: 'JA_NORMALIZOU'
      });
      markNormalized(signal.id);
      setSignals((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
      if (selectedSignal?.id === updated.id) {
        setSelectedSignal(updated);
      }
    } catch (err) {
      setGlobalError(err instanceof ApiClientError ? err.message : 'Não foi possível sinalizar agora.');
    }
  };

  const handleSignalCreated = (
    signal: EnrichedSignal,
    similar: Array<{ id: string; protocolCode: string; locationReference: string; corroborationCount: number }>
  ) => {
    setSelectedSignal(signal);
    setSimilarHint(similar);
    setActiveTab('detail');
    updateUrlPointParam(signal.id);
    void loadSignals();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSignalUpdated = (updated: EnrichedSignal) => {
    setSelectedSignal(updated);
    setSignals((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
  };

  const exportCsvUrl = api.getExportCsvUrl(filters);

  return (
    <div>
      <header className="app-header">
        <div className="app-header-inner">
          <div
            className="brand-group"
            role="button"
            tabIndex={0}
            onClick={() => handleGoTab('board')}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') handleGoTab('board');
            }}
          >
            <div className="brand-mark" aria-hidden="true">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                <path
                  d="M4 6.5C4 5.12 5.12 4 6.5 4H17.5C18.88 4 20 5.12 20 6.5V14.5C20 15.88 18.88 17 17.5 17H9.5L5.5 20.5V17H6.5C5.12 17 4 15.88 4 14.5V6.5Z"
                  stroke="currentColor"
                  strokeWidth="1.9"
                  strokeLinejoin="round"
                />
                <path d="M8.5 9V12M12 7.5V13.5M15.5 9V12" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" />
              </svg>
            </div>
            <div>
              <div className="brand-title">A Voz do Povo</div>
              <p className="brand-subtitle">Central de portais de bairro, alertas anônimos e cobrança real</p>
            </div>
          </div>

          <nav className="main-nav" aria-label="Navegação principal">
            <button
              id="nav-board"
              type="button"
              className={`nav-btn nav-desktop-only ${activeTab === 'board' || activeTab === 'detail' ? 'active' : ''}`}
              onClick={() => handleGoTab('board')}
            >
              Timeline
            </button>
            <button
              id="nav-portals"
              type="button"
              className={`nav-btn nav-desktop-only ${activeTab === 'portals' ? 'active' : ''}`}
              onClick={() => handleGoTab('portals')}
            >
              Portais ({portals.length})
            </button>
            <button
              id="nav-official"
              type="button"
              className={`nav-btn ${activeTab === 'official' ? 'active' : ''}`}
              onClick={() => handleGoTab('official')}
            >
              Dados Oficiais
            </button>
            <button
              id="btn-theme-toggle"
              type="button"
              className="nav-btn nav-theme-btn"
              onClick={toggleTheme}
              aria-pressed={theme === 'dark'}
              title={theme === 'dark' ? 'Mudar para tema claro (Abrigo Cívico)' : 'Mudar para modo noturno (Foco Noturno)'}
            >
              {theme === 'dark' ? '☀️ Claro' : '🌙 Noturno'}
            </button>
            <button
              id="nav-emergency"
              type="button"
              className="nav-btn nav-emergency-btn nav-desktop-only"
              onClick={() => setShowEmergency(true)}
            >
              🚨 Emergência
            </button>
            <button
              id="nav-register"
              type="button"
              className={`nav-btn cta nav-desktop-only ${activeTab === 'register' ? 'active' : ''}`}
              onClick={() => handleGoRegister(filters.portalId || undefined)}
            >
              + Publicar
            </button>
          </nav>
        </div>
      </header>

      <main className="main-container">
        {globalError && (
          <div className="alert-box alert-danger" role="alert" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
            <span>
              <strong>Atenção:</strong> {globalError}
            </span>
            <button
              id="btn-retry-global"
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => {
                void loadCatalogs();
                void loadSignals();
              }}
            >
              Tentar novamente
            </button>
          </div>
        )}

        {activeTab === 'board' && (
          <SignalBoard
            items={signals}
            pagination={pagination}
            summary={summary}
            emptyStateMessage={emptyStateMessage}
            dataNotice={dataNotice}
            loading={loadingBoard}
            loadingMore={loadingMore}
            portals={portals}
            municipalities={municipalities}
            exportCsvUrl={exportCsvUrl}
            filters={filters}
            confirmedIds={confirmedIds}
            normalizedIds={normalizedIds}
            onChangeFilter={(patch) => setFilters((prev) => ({ ...prev, ...patch }))}
            onClearFilters={() => setFilters(EMPTY_FILTERS)}
            onSelectSignal={handleOpenSignal}
            onQuickConfirm={handleQuickConfirm}
            onQuickNormalize={handleQuickNormalize}
            onLoadMore={handleLoadMore}
            onGoRegister={handleGoRegister}
            onOpenZapBot={() => setShowZapBot(true)}
            onOpenEmergency={() => setShowEmergency(true)}
            onGoPortals={() => handleGoTab('portals')}
          />
        )}

        {activeTab === 'portals' && (
          <PortalsDirectory
            portals={portals}
            signals={signals}
            onOpenPortalTimeline={(portalId) => {
              setFilters((prev) => ({ ...prev, portalId }));
              handleGoTab('board');
            }}
            onPublishToPortal={(portalId) => handleGoRegister(portalId)}
          />
        )}

        {activeTab === 'register' && (
          <RegisterSignalForm
            portals={portals}
            initialPortalId={registerPortalId}
            municipalities={municipalities}
            categories={categories}
            onCreated={handleSignalCreated}
            onSelectExisting={handleOpenSignal}
            onCancel={() => handleGoTab('board')}
          />
        )}

        {activeTab === 'detail' && selectedSignal && (
          <SignalDetailView
            signal={selectedSignal}
            similarHint={similarHint}
            alreadyConfirmed={Boolean(confirmedIds[selectedSignal.id])}
            alreadyNormalized={Boolean(normalizedIds[selectedSignal.id])}
            onMarkConfirmed={markConfirmed}
            onMarkNormalized={markNormalized}
            onUpdated={handleSignalUpdated}
            onBack={() => handleGoTab('board')}
            onSelectOther={handleOpenSignal}
          />
        )}

        {activeTab === 'official' && (
          <OfficialDataGuide
            indicators={indicators}
            categories={categories}
            municipalities={municipalities}
            selectedIbge={indicatorIbge}
            onChangeIbge={setIndicatorIbge}
            methodologicalNote={indicatorNote}
          />
        )}
      </main>

      <footer className="app-footer">
        <div className="app-footer-inner">
          <span>
            <strong>A Voz do Povo</strong> — Projeto demonstrativo (Hackathon de Natal Papo de Dev RJ 2026) · Sem
            coleta de dados pessoais.
          </span>
          <span>Não substitui canais oficiais: 190 (PM) · 180 (Mulher) · 181 (Disque-Denúncia) · 192 (SAMU).</span>
        </div>
      </footer>

      {/* Material Design 3 Mobile Bottom Navigation Bar (< 860px) */}
      <nav className="mobile-bottom-nav" aria-label="Navegação rápida mobile">
        <button
          id="mobile-nav-board"
          type="button"
          className={`mobile-nav-item ${activeTab === 'board' || activeTab === 'detail' ? 'active' : ''}`}
          onClick={() => handleGoTab('board')}
        >
          <span className="mobile-nav-pill" aria-hidden="true">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
              <path
                d="M4 6h16M4 12h16M4 18h10"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </svg>
          </span>
          <span className="mobile-nav-label">Timeline</span>
        </button>

        <button
          id="mobile-nav-portals"
          type="button"
          className={`mobile-nav-item ${activeTab === 'portals' ? 'active' : ''}`}
          onClick={() => handleGoTab('portals')}
        >
          <span className="mobile-nav-pill" aria-hidden="true">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
              <path
                d="M4 11a8 8 0 0 1 16 0c0 5-8 10-8 10S4 16 4 11Z"
                stroke="currentColor"
                strokeWidth="1.9"
                strokeLinejoin="round"
              />
              <circle cx="12" cy="11" r="2.5" stroke="currentColor" strokeWidth="1.9" />
            </svg>
          </span>
          <span className="mobile-nav-label">Portais</span>
        </button>

        <button
          id="mobile-nav-register"
          type="button"
          className={`mobile-nav-item ${activeTab === 'register' ? 'active' : ''}`}
          onClick={() => handleGoRegister(filters.portalId || undefined)}
        >
          <span className="mobile-nav-pill" aria-hidden="true">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
              <path
                d="M12 5v14M5 12h14"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
              />
            </svg>
          </span>
          <span className="mobile-nav-label">Publicar</span>
        </button>

        <button
          id="mobile-nav-emergency"
          type="button"
          className="mobile-nav-item emergency-item"
          onClick={() => setShowEmergency(true)}
        >
          <span className="mobile-nav-pill" aria-hidden="true">
            🚨
          </span>
          <span className="mobile-nav-label">190</span>
        </button>
      </nav>

      {showZapBot && (
        <WhatsAppBotModal
          preferredPortalId={filters.portalId || undefined}
          preferredIbgeCode={filters.ibgeCode || undefined}
          onClose={() => setShowZapBot(false)}
          onPublished={() => {
            void loadSignals();
          }}
          onOpenSignal={handleOpenSignal}
          onOpenEmergency={() => setShowEmergency(true)}
        />
      )}

      {showEmergency && <EmergencyModal onClose={() => setShowEmergency(false)} />}
    </div>
  );
};

export default App;
