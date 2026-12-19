import React, { useCallback, useEffect, useState } from 'react';
import {
  CategoryCatalogItem,
  DashboardSummary,
  EnrichedSignal,
  GovernmentSphere,
  MunicipalityCatalogItem,
  OfficialIndicator,
  ReliabilityLevel,
  SignalCategory,
  SignalStatus
} from './types/api';
import { api, ApiClientError } from './services/api';
import { SignalBoard } from './components/SignalBoard';
import { RegisterSignalForm } from './components/RegisterSignalForm';
import { SignalDetailView } from './components/SignalDetailView';
import { OfficialDataGuide } from './components/OfficialDataGuide';

type ActiveTab = 'board' | 'register' | 'official' | 'detail';

const EMPTY_FILTERS = {
  ibgeCode: '',
  category: '' as SignalCategory | '',
  sphere: '' as GovernmentSphere | '',
  status: '' as SignalStatus | '',
  reliabilityLevel: '' as ReliabilityLevel | '',
  search: ''
};

export const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<ActiveTab>('board');
  const [municipalities, setMunicipalities] = useState<MunicipalityCatalogItem[]>([]);
  const [categories, setCategories] = useState<CategoryCatalogItem[]>([]);
  const [indicators, setIndicators] = useState<OfficialIndicator[]>([]);
  const [indicatorNote, setIndicatorNote] = useState('');
  const [indicatorIbge, setIndicatorIbge] = useState('');

  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [signals, setSignals] = useState<EnrichedSignal[]>([]);
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [emptyStateMessage, setEmptyStateMessage] = useState<string | null>(null);
  const [dataNotice, setDataNotice] = useState('');
  const [loadingBoard, setLoadingBoard] = useState(true);

  const [selectedSignal, setSelectedSignal] = useState<EnrichedSignal | null>(null);
  const [similarHint, setSimilarHint] = useState<
    Array<{ id: string; protocolCode: string; locationReference: string; corroborationCount: number }>
  >([]);

  const [globalError, setGlobalError] = useState<string | null>(null);

  const loadCatalogs = useCallback(async () => {
    try {
      const [munRes, catRes] = await Promise.all([api.getMunicipalities(), api.getCategories()]);
      setMunicipalities(munRes.items);
      setCategories(catRes.items);
    } catch (err) {
      setGlobalError(
        err instanceof ApiClientError
          ? err.message
          : 'Não foi possível carregar os catálogos públicos. Tente novamente.'
      );
    }
  }, []);

  const loadSignals = useCallback(async () => {
    setLoadingBoard(true);
    setGlobalError(null);
    try {
      const res = await api.listSignals(filters);
      setSignals(res.items);
      setSummary(res.summary);
      setEmptyStateMessage(res.emptyStateMessage);
      setDataNotice(res.dataNotice);
    } catch (err) {
      setGlobalError(
        err instanceof ApiClientError
          ? err.message
          : 'Falha ao consultar o mural público. Erro de conexão não equivale a ausência de registros.'
      );
    } finally {
      setLoadingBoard(false);
    }
  }, [filters]);

  const loadIndicators = useCallback(async (ibge: string) => {
    try {
      const res = await api.getIndicators(ibge || undefined);
      setIndicators(res.items);
      setIndicatorNote(res.methodologicalNote);
    } catch (err) {
      setGlobalError(
        err instanceof ApiClientError ? err.message : 'Falha ao carregar indicadores públicos oficiais.'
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

  const handleOpenSignal = useCallback(async (id: string) => {
    setGlobalError(null);
    setSimilarHint([]);
    try {
      const detail = await api.getSignal(id);
      setSelectedSignal(detail);
      setActiveTab('detail');
      updateUrlPointParam(detail.id);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setGlobalError(err instanceof ApiClientError ? err.message : 'Não foi possível abrir o detalhe do ponto.');
    }
  }, [updateUrlPointParam]);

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
    void loadSignals();
  };

  return (
    <div>
      <div className="compliance-bar" role="region" aria-label="Aviso institucional e canais de emergência">
        <div className="compliance-bar-inner">
          <span>
            Projeto cívico demonstrativo — Hackathon de Natal Papo de Dev RJ 2026 · Sem coleta de dados pessoais
          </span>
          <span className="compliance-emergency">
            Não substitui canais oficiais: 190 Polícia · 180 Mulher · 181 Disque-Denúncia
          </span>
        </div>
      </div>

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
                  stroke="#FFFFFF"
                  strokeWidth="1.8"
                  strokeLinejoin="round"
                />
                <path d="M8.5 9V12M12 7.5V13.5M15.5 9V12" stroke="#6EE7B7" strokeWidth="2" strokeLinecap="round" />
              </svg>
            </div>
            <div>
              <div className="brand-title">A Voz do Povo</div>
              <p className="brand-subtitle">Relato anônimo do bairro, quem é responsável e cobrança pública</p>
            </div>
          </div>

          <nav className="main-nav" aria-label="Navegação principal">
            <button
              id="nav-board"
              type="button"
              className={`nav-btn ${activeTab === 'board' || activeTab === 'detail' ? 'active' : ''}`}
              onClick={() => handleGoTab('board')}
            >
              Mural e Cobrança
            </button>
            <button
              id="nav-official"
              type="button"
              className={`nav-btn ${activeTab === 'official' ? 'active' : ''}`}
              onClick={() => handleGoTab('official')}
            >
              Dados Oficiais e Burocracia
            </button>
            <button
              id="nav-register"
              type="button"
              className={`nav-btn cta ${activeTab === 'register' ? 'active' : ''}`}
              onClick={() => handleGoTab('register')}
            >
              + Relatar Problema
            </button>
          </nav>
        </div>
      </header>

      <main className="main-container">
        {globalError && (
          <div className="alert-box alert-danger" role="alert" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
            <span>
              <strong>Falha de consulta:</strong> {globalError}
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
            summary={summary}
            emptyStateMessage={emptyStateMessage}
            dataNotice={dataNotice}
            loading={loadingBoard}
            municipalities={municipalities}
            categories={categories}
            filters={filters}
            onChangeFilter={(patch) => setFilters((prev) => ({ ...prev, ...patch }))}
            onClearFilters={() => setFilters(EMPTY_FILTERS)}
            onSelectSignal={handleOpenSignal}
            onGoRegister={() => handleGoTab('register')}
            onGoOfficialData={() => handleGoTab('official')}
          />
        )}

        {activeTab === 'register' && (
          <RegisterSignalForm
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
            <strong>A Voz do Povo</strong> — Padrão nacional por código IBGE · Piloto São Paulo · Transparência e
            prevenção situacional sem dados pessoais.
          </span>
          <span>Em emergências reais, ligue 190 (PM), 192 (SAMU), 193 (Bombeiros), 180 ou 181.</span>
        </div>
      </footer>
    </div>
  );
};

export default App;
