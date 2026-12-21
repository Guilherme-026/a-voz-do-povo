import React from 'react';
import { CommunityPortal, EnrichedSignal } from '../types/api';

interface PortalsDirectoryProps {
  portals: CommunityPortal[];
  signals: EnrichedSignal[];
  onOpenPortalTimeline: (portalId: string) => void;
  onPublishToPortal: (portalId: string) => void;
}

export const PortalsDirectory: React.FC<PortalsDirectoryProps> = ({
  portals,
  signals,
  onOpenPortalTimeline,
  onPublishToPortal
}) => {
  return (
    <div className="form-stack">
      <section className="panel">
        <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '24px', margin: '0 0 6px', color: 'var(--bg-navy)' }}>
          Portais e Canais Comunitários
        </h1>
        <p className="panel-sub" style={{ marginBottom: 0 }}>
          Em vez de relatos se perderem em mensagens diretas ou grupos fechados, cada portal local concentra os
          avisos dos seguidores numa timeline pública, organizada por bairro e com lembrete real de cobrança.
        </p>
      </section>

      <section className="portals-grid" aria-label="Lista de portais comunitários">
        {portals.map((portal) => {
          const count = signals.filter((s) => s.portal.id === portal.id).length;
          return (
            <article key={portal.id} className="portal-dir-card">
              <div className="portal-dir-head">
                <div className="portal-avatar" style={{ background: portal.accentColor }}>
                  {portal.badgeInitials}
                </div>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                    <strong style={{ fontSize: '15.5px' }}>{portal.name}</strong>
                    {portal.isDemoPortal && <span className="badge badge-demo">PORTAL DEMO</span>}
                  </div>
                  <div className="helper-text">
                    {portal.handle} · {portal.cityScope}
                  </div>
                </div>
              </div>

              <p style={{ margin: 0, fontSize: '13.5px', color: 'var(--text-secondary)' }}>
                {portal.tagline}
              </p>

              <div className="portal-dir-footer">
                <span className="helper-text">
                  <strong>{count}</strong> publicação(ões) no recorte
                </span>
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => onOpenPortalTimeline(portal.id)}
                  >
                    Ver timeline
                  </button>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => onPublishToPortal(portal.id)}
                  >
                    + Enviar aviso
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </section>

      <section className="panel" style={{ background: 'var(--bg-canvas)' }}>
        <h2 className="section-title">Como funciona para páginas de bairro, transporte e escolas?</h2>
        <p style={{ margin: 0, fontSize: '14px', color: 'var(--text-secondary)', lineHeight: 1.55 }}>
          Moradores enviam alertas e fotos do espaço público <strong>sem cadastro e sem dados pessoais</strong>{' '}
          (o sistema bloqueia CPF/telefone e limpa dados ocultos de câmera/GPS automaticamente). O portal pode
          compartilhar o link direto da publicação no Instagram, TikTok ou WhatsApp para somar confirmações e
          acompanhar o lembrete real de quando cobrar a Prefeitura, Ouvidoria ou PM.
        </p>
      </section>
    </div>
  );
};
