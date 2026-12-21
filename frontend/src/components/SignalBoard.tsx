import React, { useState } from 'react';
import {
  CommunityPortal,
  DashboardSummary,
  EnrichedSignal,
  MunicipalityCatalogItem,
  PaginationMeta,
  PostType,
  SignalSortMode,
  VerificationStatus
} from '../types/api';

interface SignalBoardProps {
  items: EnrichedSignal[];
  pagination: PaginationMeta | null;
  summary: DashboardSummary | null;
  emptyStateMessage: string | null;
  dataNotice: string;
  loading: boolean;
  loadingMore: boolean;
  portals: CommunityPortal[];
  municipalities: MunicipalityCatalogItem[];
  exportCsvUrl: string;
  filters: {
    portalId: string;
    postType: PostType | '';
    ibgeCode: string;
    search: string;
    sort: SignalSortMode;
  };
  confirmedIds: Record<string, boolean>;
  normalizedIds: Record<string, boolean>;
  onChangeFilter: (patch: Partial<SignalBoardProps['filters']>) => void;
  onClearFilters: () => void;
  onSelectSignal: (id: string) => void;
  onQuickConfirm: (signal: EnrichedSignal) => Promise<void>;
  onQuickNormalize: (signal: EnrichedSignal) => Promise<void>;
  onLoadMore: () => Promise<void>;
  onGoRegister: (portalId?: string) => void;
  onOpenZapBot: () => void;
  onOpenEmergency: () => void;
  onGoPortals: () => void;
}

const POST_TYPE_META: Record<PostType, { label: string; badgeClass: string }> = {
  ALERTA_AGORA: { label: '🚨 Alerta Agora', badgeClass: 'post-pill-alert' },
  TRANSPORTE_VIA: { label: '🚌 Transporte & Via', badgeClass: 'post-pill-transport' },
  COBRANCA_BAIRRO: { label: '📢 Cobrança no Bairro', badgeClass: 'post-pill-demand' },
  NOTICIA_PORTAL: { label: '📰 Aviso do Portal', badgeClass: 'post-pill-news' },
  CONQUISTA: { label: '✅ Conquista do Bairro', badgeClass: 'post-pill-victory' }
};

const VERIFICATION_META: Record<VerificationStatus, { label: string; badgeClass: string }> = {
  RELATO_INICIAL: { label: '🟡 Relato inicial', badgeClass: 'verif-initial' },
  CONFIRMADO_COMUNIDADE: { label: '🟢 Confirmado pela comunidade', badgeClass: 'verif-confirmed' },
  CONTESTADO_NORMALIZADO: { label: '⚠️ Normalizou / Contestado', badgeClass: 'verif-contested' }
};

function formatRelativeTime(iso: string): string {
  const diffMs = Math.max(0, Date.now() - new Date(iso).getTime());
  const mins = Math.floor(diffMs / 60000);
  if (mins < 60) return mins <= 1 ? 'agora há pouco' : `há ${mins} min`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `há ${hours}h`;
  const days = Math.floor(hours / 24);
  if (days === 1) return 'ontem';
  return `há ${days} dias`;
}

export const SignalBoard: React.FC<SignalBoardProps> = ({
  items,
  pagination,
  summary,
  emptyStateMessage,
  dataNotice,
  loading,
  loadingMore,
  portals,
  municipalities,
  exportCsvUrl,
  filters,
  confirmedIds,
  normalizedIds,
  onChangeFilter,
  onClearFilters,
  onSelectSignal,
  onQuickConfirm,
  onQuickNormalize,
  onLoadMore,
  onGoRegister,
  onOpenZapBot,
  onOpenEmergency,
  onGoPortals
}) => {
  const [confirmingId, setConfirmingId] = useState<string | null>(null);
  const [normalizingId, setNormalizingId] = useState<string | null>(null);

  const hasActiveFilters = Boolean(
    filters.portalId || filters.postType || filters.ibgeCode || filters.search.trim()
  );

  const selectedPortal = portals.find((p) => p.id === filters.portalId) || null;

  const handleConfirmClick = async (signal: EnrichedSignal) => {
    if (confirmedIds[signal.id] || signal.status === 'RESOLVIDO') return;
    setConfirmingId(signal.id);
    try {
      await onQuickConfirm(signal);
    } finally {
      setConfirmingId(null);
    }
  };

  const handleNormalizeClick = async (signal: EnrichedSignal) => {
    if (normalizedIds[signal.id] || signal.status === 'RESOLVIDO') return;
    setNormalizingId(signal.id);
    try {
      await onQuickNormalize(signal);
    } finally {
      setNormalizingId(null);
    }
  };

  const buildWhatsappHref = (signal: EnrichedSignal) => {
    const shareUrl = `${window.location.origin}${window.location.pathname}?ponto=${encodeURIComponent(signal.id)}`;
    const text = [
      `📢 *${signal.portal.name}* (${signal.zone} — ${signal.municipalityName}/${signal.uf})`,
      `*${signal.headline}*`,
      `👥 ${signal.corroborationCount} morador(es) confirmaram.`,
      `👉 Veja na timeline e confirme anonimamente:`,
      shareUrl
    ].join('\n');
    return `https://wa.me/?text=${encodeURIComponent(text)}`;
  };

  return (
    <div className="timeline-shell">
      {/* Horizontal Portals / Channels Strip */}
      <section className="portal-strip-wrap" aria-label="Canais e portais comunitários">
        <div className="portal-strip">
          <button
            id="portal-chip-all"
            type="button"
            className={`portal-chip ${filters.portalId === '' ? 'active' : ''}`}
            onClick={() => onChangeFilter({ portalId: '' })}
          >
            <span
              className="portal-chip-avatar"
              style={{ background: 'var(--md-primary)', color: 'var(--md-on-primary)' }}
            >
              ★
            </span>
            <span className="portal-chip-meta">
              <strong>Todos os Portais</strong>
              <small>Timeline completa</small>
            </span>
          </button>

          {portals.map((portal) => (
            <button
              key={portal.id}
              id={`portal-chip-${portal.id}`}
              type="button"
              className={`portal-chip ${filters.portalId === portal.id ? 'active' : ''}`}
              onClick={() => onChangeFilter({ portalId: portal.id })}
            >
              <span className="portal-chip-avatar" style={{ background: portal.accentColor }}>
                {portal.badgeInitials}
              </span>
              <span className="portal-chip-meta">
                <strong>{portal.name}</strong>
                <small>{portal.handle}</small>
              </span>
            </button>
          ))}
        </div>
      </section>

      <div className="timeline-layout">
        {/* Main Feed Column */}
        <div className="timeline-main">
          <div className="composer-prompt">
            <div>
              <div className="composer-prompt-title">
                {selectedPortal
                  ? `${selectedPortal.name} (${selectedPortal.handle})`
                  : 'O que está acontecendo no seu bairro agora?'}
              </div>
              <div className="helper-text">
                {selectedPortal
                  ? selectedPortal.tagline
                  : 'Envie um alerta de rua, transporte ou aviso anônimo — sem cadastro e sem dados pessoais.'}
              </div>
            </div>
            <div className="composer-prompt-actions">
              <button
                id="hero-btn-zap-bot"
                type="button"
                className="btn btn-tonal btn-sm"
                onClick={onOpenZapBot}
              >
                💬 Mande no Zap
              </button>
              <button
                id="hero-btn-register"
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => onGoRegister(filters.portalId || undefined)}
              >
                + Publicar na timeline
              </button>
            </div>
          </div>

          <div className="feed-controls">
            <div className="post-type-pills" role="tablist" aria-label="Filtrar por tipo de publicação">
              <button
                type="button"
                className={`pill-btn ${filters.postType === '' ? 'active' : ''}`}
                onClick={() => onChangeFilter({ postType: '' })}
              >
                Tudo
              </button>
              <button
                type="button"
                className={`pill-btn ${filters.postType === 'ALERTA_AGORA' ? 'active' : ''}`}
                onClick={() => onChangeFilter({ postType: 'ALERTA_AGORA' })}
              >
                🚨 Alerta Agora
              </button>
              <button
                type="button"
                className={`pill-btn ${filters.postType === 'TRANSPORTE_VIA' ? 'active' : ''}`}
                onClick={() => onChangeFilter({ postType: 'TRANSPORTE_VIA' })}
              >
                🚌 Transporte
              </button>
              <button
                type="button"
                className={`pill-btn ${filters.postType === 'COBRANCA_BAIRRO' ? 'active' : ''}`}
                onClick={() => onChangeFilter({ postType: 'COBRANCA_BAIRRO' })}
              >
                📢 Cobrança
              </button>
              <button
                type="button"
                className={`pill-btn ${filters.postType === 'NOTICIA_PORTAL' ? 'active' : ''}`}
                onClick={() => onChangeFilter({ postType: 'NOTICIA_PORTAL' })}
              >
                📰 Avisos
              </button>
              <button
                type="button"
                className={`pill-btn ${filters.postType === 'CONQUISTA' ? 'active' : ''}`}
                onClick={() => onChangeFilter({ postType: 'CONQUISTA' })}
              >
                ✅ Conquistas
              </button>
            </div>

            <div className="feed-search-row">
              <input
                id="filter-search"
                type="search"
                className="input"
                placeholder="Buscar bairro, estação ou assunto (com ou sem acento)..."
                value={filters.search}
                onChange={(e) => onChangeFilter({ search: e.target.value })}
              />

              <select
                id="filter-municipality"
                className="select"
                aria-label="Filtrar por cidade"
                value={filters.ibgeCode}
                onChange={(e) => onChangeFilter({ ibgeCode: e.target.value })}
              >
                <option value="">Todas as cidades</option>
                {municipalities.map((m) => (
                  <option key={m.ibgeCode} value={m.ibgeCode}>
                    {m.name}/{m.uf}
                  </option>
                ))}
              </select>

              <select
                id="filter-sort"
                className="select"
                aria-label="Ordenar timeline"
                value={filters.sort}
                onChange={(e) => onChangeFilter({ sort: e.target.value as SignalSortMode })}
              >
                <option value="recentes">Mais recentes</option>
                <option value="populares">Mais confirmados</option>
                <option value="cobranca">Hora de cobrar</option>
              </select>
            </div>
          </div>

          {hasActiveFilters && (
            <div className="active-filter-bar">
              <span>
                Mostrando {items.length} de {pagination?.total ?? items.length} publicação(ões) no filtro atual.
              </span>
              <button
                id="btn-clear-filters-top"
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={onClearFilters}
              >
                Limpar filtros
              </button>
            </div>
          )}

          {loading ? (
            <div className="state-card" role="status" aria-live="polite">
              <h3>Atualizando timeline...</h3>
              <p>Carregando alertas, avisos de portais e lembretes de cobrança.</p>
            </div>
          ) : items.length === 0 ? (
            <div className="state-card" role="status">
              <h3>Nada por aqui neste filtro</h3>
              <p>{emptyStateMessage || 'Nenhuma publicação encontrada.'}</p>
              <div style={{ display: 'flex', gap: '10px', justifyContent: 'center', marginTop: '14px', flexWrap: 'wrap' }}>
                {hasActiveFilters && (
                  <button id="btn-clear-filters-empty" type="button" className="btn btn-secondary" onClick={onClearFilters}>
                    Ver timeline completa
                  </button>
                )}
                <button
                  id="btn-register-empty"
                  type="button"
                  className="btn btn-primary"
                  onClick={() => onGoRegister(filters.portalId || undefined)}
                >
                  + Enviar primeiro relato
                </button>
              </div>
            </div>
          ) : (
            <>
              <section className="feed-stream" aria-label="Timeline comunitária">
                {items.map((signal) => {
                  const postMeta = signal.isStaleAlert
                    ? { label: `🕒 Alerta anterior (${signal.sla.daysOpen}d)`, badgeClass: 'post-pill-stale' }
                    : POST_TYPE_META[signal.postType] || POST_TYPE_META.COBRANCA_BAIRRO;
                  const verifMeta = VERIFICATION_META[signal.verificationStatus] || VERIFICATION_META.RELATO_INICIAL;
                  const alreadyConfirmed = Boolean(confirmedIds[signal.id]);
                  const alreadyNormalized = Boolean(normalizedIds[signal.id]);
                  const voicesCount = signal.voicesCount ?? signal.corroborations.length;

                  const reminderClass =
                    signal.sla.reminderStatus === 'RESOLVIDO'
                      ? 'reminder-resolved'
                      : signal.sla.isInformationalOnly && signal.protocolTracking.confirmedStage === 0
                        ? 'reminder-info'
                        : signal.sla.reminderStatus === 'HORA_DE_COBRAR_PROXIMO'
                          ? 'reminder-urgent'
                          : signal.sla.reminderStatus === 'AGUARDANDO_PRAZO'
                            ? 'reminder-waiting'
                            : 'reminder-none';

                  return (
                    <article key={signal.id} className="feed-card">
                      <header className="feed-card-top">
                        <button
                          type="button"
                          className="feed-portal-btn"
                          onClick={() => onChangeFilter({ portalId: signal.portal.id })}
                          title={`Filtrar pelo canal ${signal.portal.name}`}
                        >
                          <span className="portal-avatar sm" style={{ background: signal.portal.accentColor }}>
                            {signal.portal.badgeInitials}
                          </span>
                          <span className="feed-portal-info">
                            <strong>{signal.portal.name}</strong>
                            <small>
                              {signal.zone} · {signal.municipalityName}/{signal.uf} · {formatRelativeTime(signal.createdAt)}
                            </small>
                          </span>
                        </button>

                        <div className="badge-row">
                          <span className={`post-pill ${postMeta.badgeClass}`}>{postMeta.label}</span>
                          {signal.status !== 'RESOLVIDO' && (
                            <span className={`verif-pill ${verifMeta.badgeClass}`}>{verifMeta.label}</span>
                          )}
                          {signal.isSyntheticDemo && <span className="badge badge-demo">DEMO</span>}
                        </div>
                      </header>

                      <div
                        className="feed-card-body"
                        role="button"
                        tabIndex={0}
                        onClick={() => onSelectSignal(signal.id)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') onSelectSignal(signal.id);
                        }}
                      >
                        <h2 className="feed-headline">{signal.headline}</h2>
                        <p className="feed-desc">{signal.description}</p>

                        {signal.status === 'RESOLVIDO' && signal.resolutionEvidence?.dataUrl ? (
                          <img
                            src={signal.resolutionEvidence.dataUrl}
                            alt={signal.resolutionEvidence.caption}
                            className="feed-photo"
                          />
                        ) : (
                          signal.evidence?.type === 'IMAGEM_AMBIENTE' &&
                          signal.evidence.dataUrl && (
                            <img
                              src={signal.evidence.dataUrl}
                              alt={signal.evidence.caption}
                              className="feed-photo"
                            />
                          )
                        )}
                      </div>

                      {/* Honest 1-line Reminder / Portal Notice Strip */}
                      <div className={`reminder-strip ${reminderClass}`}>
                        <span>
                          {signal.sla.reminderStatus === 'HORA_DE_COBRAR_PROXIMO'
                            ? '⏰ '
                            : signal.sla.reminderStatus === 'AGUARDANDO_PRAZO'
                              ? '⏳ '
                              : signal.sla.reminderStatus === 'RESOLVIDO'
                                ? '✅ '
                                : signal.sla.isInformationalOnly
                                  ? '📰 '
                                  : '📌 '}
                          {signal.sla.reminderHeadline}
                          {signal.protocolTracking.externalProtocolCode && (
                            <>
                              {' '}
                              · <strong className="mono">Protocolo: {signal.protocolTracking.externalProtocolCode}</strong>
                            </>
                          )}
                        </span>
                      </div>

                      <footer className="feed-card-actions">
                        {signal.status !== 'RESOLVIDO' ? (
                          <>
                            <button
                              id={`btn-quick-confirm-${signal.id}`}
                              type="button"
                              className={`feed-action-btn ${alreadyConfirmed ? 'confirmed' : ''}`}
                              onClick={() => void handleConfirmClick(signal)}
                              disabled={alreadyConfirmed || confirmingId === signal.id}
                            >
                              {confirmingId === signal.id
                                ? '...'
                                : alreadyConfirmed
                                  ? `✓ Confirmado (${signal.corroborationCount})`
                                  : `👍 Ainda está (${signal.corroborationCount})`}
                            </button>

                            <button
                              id={`btn-quick-normalize-${signal.id}`}
                              type="button"
                              className={`feed-action-btn ${alreadyNormalized ? 'normalized' : ''}`}
                              onClick={() => void handleNormalizeClick(signal)}
                              disabled={alreadyNormalized || normalizingId === signal.id}
                              title="Sinalizar que a situação já normalizou ou contestar possível boato"
                            >
                              {normalizingId === signal.id
                                ? '...'
                                : alreadyNormalized
                                  ? `✓ Sinalizado (${signal.normalizationsCount})`
                                  : `✅ Normalizou (${signal.normalizationsCount})`}
                            </button>
                          </>
                        ) : (
                          <span className="feed-action-static">
                            🎉 {signal.corroborationCount} morador(es) apoiaram esta conquista
                          </span>
                        )}

                        <button
                          id={`btn-open-signal-${signal.id}`}
                          type="button"
                          className="feed-action-btn primary-tint"
                          onClick={() => onSelectSignal(signal.id)}
                        >
                          💬 Vozes ({voicesCount}) · Cobrar
                        </button>

                        <a
                          href={buildWhatsappHref(signal)}
                          target="_blank"
                          rel="noreferrer"
                          className="feed-action-btn whatsapp-tint"
                        >
                          WhatsApp ↗
                        </a>
                      </footer>
                    </article>
                  );
                })}
              </section>

              {pagination?.hasMore && (
                <div className="feed-load-more-wrap">
                  <button
                    id="btn-load-more"
                    type="button"
                    className="btn btn-tonal"
                    onClick={() => void onLoadMore()}
                    disabled={loadingMore}
                  >
                    {loadingMore
                      ? 'Carregando mais publicações...'
                      : `Carregar mais publicações (${items.length} de ${pagination.total})`}
                  </button>
                </div>
              )}
            </>
          )}

          {dataNotice && (
            <p className="helper-text" style={{ marginTop: '14px', textAlign: 'center' }}>
              {dataNotice}
            </p>
          )}
        </div>

        {/* Clean Right Sidebar */}
        <aside className="timeline-rail" aria-label="Resumo da rede, bairros em alerta e ajuda rápida">
          <div className="panel rail-card">
            <h3 className="rail-title">Resumo da Rede</h3>
            <div className="rail-stats">
              <div className="rail-stat">
                <strong>{summary ? summary.activeSignals : '—'}</strong>
                <span>Em aberto</span>
              </div>
              <div className="rail-stat warn">
                <strong>{summary ? summary.overdueSignals : '—'}</strong>
                <span>Lembretes</span>
              </div>
              <div className="rail-stat win">
                <strong>{summary ? summary.resolvedSignals : '—'}</strong>
                <span>Conquistas</span>
              </div>
            </div>
            <a
              id="btn-export-open-csv"
              href={exportCsvUrl}
              download="a-voz-do-povo-dados-abertos.csv"
              className="btn btn-secondary btn-sm"
              style={{ width: '100%', marginTop: '10px' }}
            >
              📥 Exportar Dados Abertos (CSV)
            </a>
          </div>

          {summary && summary.topZones && summary.topZones.length > 0 && (
            <div className="panel rail-card">
              <h3 className="rail-title">Bairros em foco</h3>
              <ul className="zone-rank-list">
                {summary.topZones.map((z) => (
                  <li key={`${z.municipalityName}-${z.zone}`}>
                    <button
                      type="button"
                      className="zone-rank-btn"
                      onClick={() => onChangeFilter({ search: z.zone.split('—')[0].trim() })}
                    >
                      <span>
                        <strong>{z.zone}</strong>
                        <small>
                          {z.municipalityName}/{z.uf}
                        </small>
                      </span>
                      <span className="zone-rank-counts">
                        {z.activeCount > 0 && <em className="z-active">{z.activeCount} aberto(s)</em>}
                        {z.resolvedCount > 0 && <em className="z-win">{z.resolvedCount} vitória</em>}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="panel rail-card">
            <h3 className="rail-title">Como funciona o lembrete real</h3>
            <ol className="rail-steps">
              <li>
                <strong>Seguidor ou portal publica</strong> sem cadastro e sem dados pessoais.
              </li>
              <li>
                <strong>Comunidade valida:</strong> <em>Ainda está</em> × <em>Normalizou</em> (anti-boato).
              </li>
              <li>
                <strong>Protocolou no 156/PM?</strong> Marca no post (com nº opcional) para ativar o lembrete do
                próximo órgão.
              </li>
            </ol>
            <button type="button" className="btn btn-secondary btn-sm" style={{ width: '100%' }} onClick={onGoPortals}>
              Ver todos os portais da rede →
            </button>
          </div>

          <div className="panel rail-card rail-emergency">
            <h3 className="rail-title">Acontecendo agora?</h3>
            <p className="helper-text" style={{ margin: '0 0 12px' }}>
              Esta timeline é comunitária e não aciona viaturas. Em risco imediato, ligue direto:
            </p>
            <button
              id="btn-rail-emergency"
              type="button"
              className="btn btn-danger-solid btn-sm"
              style={{ width: '100%' }}
              onClick={onOpenEmergency}
            >
              🚨 Abrir 190 · 180 · 181 e B.O. Online
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
};
