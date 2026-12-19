import React from 'react';
import {
  CategoryCatalogItem,
  DashboardSummary,
  EnrichedSignal,
  GovernmentSphere,
  MunicipalityCatalogItem,
  ReliabilityLevel,
  SignalCategory,
  SignalStatus
} from '../types/api';

interface SignalBoardProps {
  items: EnrichedSignal[];
  summary: DashboardSummary | null;
  emptyStateMessage: string | null;
  dataNotice: string;
  loading: boolean;
  municipalities: MunicipalityCatalogItem[];
  categories: CategoryCatalogItem[];
  filters: {
    ibgeCode: string;
    category: SignalCategory | '';
    sphere: GovernmentSphere | '';
    status: SignalStatus | '';
    reliabilityLevel: ReliabilityLevel | '';
    search: string;
  };
  onChangeFilter: (patch: Partial<SignalBoardProps['filters']>) => void;
  onClearFilters: () => void;
  onSelectSignal: (id: string) => void;
  onGoRegister: () => void;
  onGoOfficialData: () => void;
}

const STATUS_LABELS: Record<SignalStatus, string> = {
  SINALIZADO: 'Sinalizado',
  CONSOLIDADO: 'Consolidado',
  COMPETENCIA_MAPEADA: 'Competência mapeada',
  PRAZO_VENCIDO: 'Prazo vencido',
  ESCALONAVEL: 'Pronto para escalonar',
  ACAO_REGISTRADA: 'Ação registrada',
  RESOLVIDO: 'Resolvido'
};

const SPHERE_LABELS: Record<GovernmentSphere, string> = {
  MUNICIPIO: 'Município',
  ESTADO: 'Estado',
  CONJUNTA: 'Município + Estado'
};

export const SignalBoard: React.FC<SignalBoardProps> = ({
  items,
  summary,
  emptyStateMessage,
  dataNotice,
  loading,
  municipalities,
  categories,
  filters,
  onChangeFilter,
  onClearFilters,
  onSelectSignal,
  onGoRegister,
  onGoOfficialData
}) => {
  const hasActiveFilters = Boolean(
    filters.ibgeCode ||
      filters.category ||
      filters.sphere ||
      filters.status ||
      filters.reliabilityLevel ||
      filters.search.trim()
  );

  return (
    <div>
      <section className="hero-section" aria-labelledby="hero-heading">
        <div>
          <h1 id="hero-heading">A voz da periferia traduzida em dado confiável e cobrança pública</h1>
          <p>
            Registre pontos críticos do seu bairro sem expor dados pessoais, descubra se a responsabilidade
            é da Prefeitura ou do Estado, acompanhe prazos vencidos e gere dossiês prontos para cobrar
            Ouvidorias, CONSEGs e o Ministério Público.
          </p>
          <div className="hero-actions">
            <button id="hero-btn-register" type="button" className="btn btn-light" onClick={onGoRegister}>
              + Registrar sinal anônimo
            </button>
            <button
              id="hero-btn-official"
              type="button"
              className="btn btn-outline-light"
              onClick={onGoOfficialData}
            >
              Ver dados oficiais e mapa da burocracia
            </button>
          </div>
        </div>

        <aside className="hero-victories-panel" aria-label="Placar de Pequenas Vitórias e visibilidade">
          <div className="hero-victories-label">Placar de Visibilidade e Pequenas Vitórias</div>
          <div className="hero-metrics-grid">
            <div className="hero-metric victory">
              <strong>{summary ? summary.resolvedSignals : '—'}</strong>
              <span>Pequenas vitórias resolvidas</span>
            </div>
            <div className="hero-metric alert">
              <strong>{summary ? summary.overdueSignals : '—'}</strong>
              <span>Pontos com prazo vencido</span>
            </div>
            <div className="hero-metric">
              <strong>{summary ? summary.totalSignals : '—'}</strong>
              <span>Pontos no recorte atual</span>
            </div>
            <div className="hero-metric">
              <strong>{summary ? summary.totalCorroborations : '—'}</strong>
              <span>Confirmações da comunidade</span>
            </div>
          </div>
        </aside>
      </section>

      <section className="filter-panel" aria-label="Filtros do mural territorial">
        <div className="filter-grid">
          <div className="field-group">
            <label htmlFor="filter-municipality">Município (IBGE)</label>
            <select
              id="filter-municipality"
              className="select"
              value={filters.ibgeCode}
              onChange={(e) => onChangeFilter({ ibgeCode: e.target.value })}
            >
              <option value="">Todos os municípios ({municipalities.length})</option>
              {municipalities.map((m) => (
                <option key={m.ibgeCode} value={m.ibgeCode}>
                  {m.name}/{m.uf} — {m.ibgeCode}
                </option>
              ))}
            </select>
          </div>

          <div className="field-group">
            <label htmlFor="filter-sphere">Esfera responsável (De/Para)</label>
            <select
              id="filter-sphere"
              className="select"
              value={filters.sphere}
              onChange={(e) => onChangeFilter({ sphere: e.target.value as GovernmentSphere | '' })}
            >
              <option value="">Todas as esferas</option>
              <option value="MUNICIPIO">Município (Prefeitura / Guarda)</option>
              <option value="ESTADO">Estado (PM / Polícia Civil)</option>
              <option value="CONJUNTA">Conjunta (Município + Estado)</option>
            </select>
          </div>

          <div className="field-group">
            <label htmlFor="filter-category">Categoria situacional</label>
            <select
              id="filter-category"
              className="select"
              value={filters.category}
              onChange={(e) => onChangeFilter({ category: e.target.value as SignalCategory | '' })}
            >
              <option value="">Todas as categorias</option>
              {categories.map((cat) => (
                <option key={cat.category} value={cat.category}>
                  {cat.categoryLabel}
                </option>
              ))}
            </select>
          </div>

          <div className="field-group">
            <label htmlFor="filter-status">Situação / Prazo</label>
            <select
              id="filter-status"
              className="select"
              value={filters.status}
              onChange={(e) => onChangeFilter({ status: e.target.value as SignalStatus | '' })}
            >
              <option value="">Todos os status</option>
              <option value="ESCALONAVEL">Pronto para escalonar</option>
              <option value="PRAZO_VENCIDO">Prazo vencido</option>
              <option value="COMPETENCIA_MAPEADA">Competência mapeada</option>
              <option value="CONSOLIDADO">Consolidado</option>
              <option value="ACAO_REGISTRADA">Ação registrada</option>
              <option value="RESOLVIDO">Resolvido (Pequena Vitória)</option>
            </select>
          </div>

          <div className="field-group">
            <label htmlFor="filter-search">Buscar bairro, trecho ou protocolo</label>
            <input
              id="filter-search"
              type="search"
              className="input"
              placeholder="Ex.: Itaquera, iluminação, AVP..."
              value={filters.search}
              onChange={(e) => onChangeFilter({ search: e.target.value })}
            />
          </div>
        </div>
      </section>

      {dataNotice && (
        <div className="data-notice">
          <span>{dataNotice}</span>
          {hasActiveFilters && (
            <button id="btn-clear-filters-top" type="button" className="btn btn-secondary btn-sm" onClick={onClearFilters}>
              Limpar filtros
            </button>
          )}
        </div>
      )}

      {loading ? (
        <div className="state-card" role="status" aria-live="polite">
          <h3>Carregando sinais territoriais...</h3>
          <p>Consultando o mural público e os indicadores de contexto.</p>
        </div>
      ) : items.length === 0 ? (
        <div className="state-card" role="status">
          <h3>Nenhum ponto encontrado neste filtro</h3>
          <p>{emptyStateMessage || 'Nenhum sinal territorial corresponde à seleção atual.'}</p>
          <div style={{ display: 'flex', gap: '10px', justifyContent: 'center', marginTop: '14px' }}>
            {hasActiveFilters && (
              <button id="btn-clear-filters-empty" type="button" className="btn btn-secondary" onClick={onClearFilters}>
                Limpar filtros
              </button>
            )}
            <button id="btn-register-empty" type="button" className="btn btn-primary" onClick={onGoRegister}>
              Registrar novo sinal anônimo
            </button>
          </div>
        </div>
      ) : (
        <section className="signals-grid" aria-label="Lista de pontos territoriais">
          {items.map((signal) => {
            const sphereClass = `badge-sphere-${signal.dePara.primarySphere.toLowerCase()}`;
            const statusClass =
              signal.status === 'RESOLVIDO'
                ? 'badge-resolved'
                : signal.sla.isOverdue || signal.status === 'ESCALONAVEL' || signal.status === 'PRAZO_VENCIDO'
                  ? 'badge-overdue'
                  : 'badge-active';

            return (
              <article key={signal.id} className="signal-card">
                <div className="signal-card-head">
                  <span className="signal-protocol">{signal.protocolCode}</span>
                  <div className="badge-row">
                    {signal.isSyntheticDemo && <span className="badge badge-demo">DADO SINTÉTICO (DEMO)</span>}
                    <span className={`badge ${statusClass}`}>{STATUS_LABELS[signal.status]}</span>
                  </div>
                </div>

                <div>
                  <h2 className="signal-title">{signal.dePara.categoryLabel}</h2>
                  <p className="signal-location">
                    <strong>
                      {signal.municipalityName}/{signal.uf}
                    </strong>{' '}
                    · {signal.zone}
                  </p>
                </div>

                <p className="signal-desc">{signal.description}</p>

                <div className="badge-row">
                  <span className={`badge ${sphereClass}`}>
                    Competência: {SPHERE_LABELS[signal.dePara.primarySphere]}
                  </span>
                  <span className="badge badge-official">
                    {signal.reliability.levelLabel} ({signal.reliability.score}/100)
                  </span>
                  {signal.evidence && (
                    <span className="badge badge-demo">Prova concreta (SHA-256)</span>
                  )}
                </div>

                <div className="signal-meta-bar">
                  <span>
                    <strong>{signal.corroborationCount}</strong> confirmação(ões)
                  </span>
                  <span>
                    {signal.status === 'RESOLVIDO'
                      ? 'Concluído no Placar de Vitórias'
                      : signal.sla.isOverdue
                        ? `Em atraso há ${signal.sla.overdueDays} dia(s)`
                        : `${signal.sla.daysOpen} dia(s) aberto · prazo ${signal.sla.slaDays}d`}
                  </span>
                </div>

                <div className="signal-card-actions">
                  <button
                    id={`btn-open-signal-${signal.id}`}
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => onSelectSignal(signal.id)}
                  >
                    Abrir De/Para, Cobrança e Dossiê
                  </button>
                </div>
              </article>
            );
          })}
        </section>
      )}
    </div>
  );
};
