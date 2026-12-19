import React, { useState } from 'react';
import {
  DossierResponse,
  EnrichedSignal,
  EvidenceVerifyResponse,
  PiiViolation,
  SignalStatus,
  TimeShift
} from '../types/api';
import { api, ApiClientError } from '../services/api';

interface SignalDetailViewProps {
  signal: EnrichedSignal;
  similarHint?: Array<{ id: string; protocolCode: string; locationReference: string; corroborationCount: number }>;
  onUpdated: (updated: EnrichedSignal) => void;
  onBack: () => void;
  onSelectOther: (id: string) => void;
}

const STEP_STATUS_LABEL: Record<string, string> = {
  CONCLUIDO: 'Etapa percorrida',
  ATUAL: 'Órgão atual (no prazo)',
  DISPONIVEL_ESCALONAMENTO: 'Liberado para cobrança agora',
  FUTURO: 'Próximo degrau se seguir sem resposta'
};

export const SignalDetailView: React.FC<SignalDetailViewProps> = ({
  signal,
  similarHint,
  onUpdated,
  onBack,
  onSelectOther
}) => {
  const [shiftObserved, setShiftObserved] = useState<TimeShift>(signal.shift);
  const [contextNote, setContextNote] = useState('');
  const [corroborating, setCorroborating] = useState(false);

  const [newStatus, setNewStatus] = useState<SignalStatus>(
    signal.status === 'RESOLVIDO' ? 'RESOLVIDO' : 'ACAO_REGISTRADA'
  );
  const [publicNote, setPublicNote] = useState('');
  const [updatingStatus, setUpdatingStatus] = useState(false);

  const [dossier, setDossier] = useState<DossierResponse | null>(null);
  const [loadingDossier, setLoadingDossier] = useState(false);
  const [copiedDossier, setCopiedDossier] = useState(false);

  const [verifyResult, setVerifyResult] = useState<EvidenceVerifyResponse | null>(null);
  const [verifying, setVerifying] = useState(false);

  const [actionMessage, setActionMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [piiViolations, setPiiViolations] = useState<PiiViolation[]>([]);

  const handleCorroborate = async (e: React.FormEvent) => {
    e.preventDefault();
    setCorroborating(true);
    setErrorMessage(null);
    setActionMessage(null);
    setPiiViolations([]);

    try {
      const updated = await api.corroborateSignal(signal.id, {
        shiftObserved,
        contextNote: contextNote.trim() || undefined
      });
      onUpdated(updated);
      setContextNote('');
      setActionMessage(
        `Confirmação registrada! Confiabilidade atualizada para "${updated.reliability.levelLabel}" (${updated.reliability.score}/100).`
      );
    } catch (err) {
      if (err instanceof ApiClientError) {
        setErrorMessage(err.message);
        setPiiViolations(err.violations || []);
      } else {
        setErrorMessage('Falha ao registrar confirmação comunitária.');
      }
    } finally {
      setCorroborating(false);
    }
  };

  const handleUpdateStatus = async (e: React.FormEvent) => {
    e.preventDefault();
    setUpdatingStatus(true);
    setErrorMessage(null);
    setActionMessage(null);
    setPiiViolations([]);

    try {
      const updated = await api.updateSignalStatus(signal.id, {
        newStatus,
        publicNote
      });
      onUpdated(updated);
      setPublicNote('');
      setActionMessage(
        newStatus === 'RESOLVIDO'
          ? 'Pequena Vitória registrada! O ponto agora soma no Placar de Vitórias do município.'
          : `Status atualizado para ${newStatus} na trilha de auditoria.`
      );
    } catch (err) {
      if (err instanceof ApiClientError) {
        setErrorMessage(err.message);
        setPiiViolations(err.violations || []);
      } else {
        setErrorMessage('Falha ao atualizar status.');
      }
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleGenerateDossier = async () => {
    setLoadingDossier(true);
    setErrorMessage(null);
    try {
      const result = await api.getDossier(signal.id);
      setDossier(result);
      // Refresh signal so DOSSIE_GERADO appears immediately in audit log
      const refreshed = await api.getSignal(signal.id);
      onUpdated(refreshed);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Erro ao gerar Dossiê de Cobrança.');
    } finally {
      setLoadingDossier(false);
    }
  };

  const handleVerifyEvidence = async () => {
    setVerifying(true);
    setErrorMessage(null);
    try {
      const res = await api.verifyEvidence(signal.id);
      setVerifyResult(res);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Erro ao verificar integridade da evidência.');
    } finally {
      setVerifying(false);
    }
  };

  const handleCopyDossier = async () => {
    if (!dossier) return;
    await navigator.clipboard.writeText(dossier.markdown);
    setCopiedDossier(true);
    setTimeout(() => setCopiedDossier(false), 2500);
  };

  const handleDownloadDossier = () => {
    if (!dossier) return;
    const blob = new Blob([dossier.markdown], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `dossie-${dossier.protocolCode}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div>
      <div className="detail-header">
        <div>
          <button id="btn-back-to-board" type="button" className="btn btn-secondary btn-sm" onClick={onBack}>
            ← Voltar ao mural
          </button>
          <div className="badge-row" style={{ marginTop: '12px' }}>
            <span className="signal-protocol">{signal.protocolCode}</span>
            {signal.isSyntheticDemo && <span className="badge badge-demo">DADO SINTÉTICO (DEMO)</span>}
            <span className={`badge badge-sphere-${signal.dePara.primarySphere.toLowerCase()}`}>
              {signal.dePara.primarySphere}
            </span>
            {signal.status === 'RESOLVIDO' ? (
              <span className="badge badge-resolved">Resolvido · Pequena Vitória</span>
            ) : signal.sla.isOverdue ? (
              <span className="badge badge-overdue">Prazo vencido há {signal.sla.overdueDays} dia(s)</span>
            ) : (
              <span className="badge badge-active">
                {signal.sla.daysOpen}d aberto · prazo {signal.sla.slaDays}d
              </span>
            )}
          </div>
          <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '24px', margin: '8px 0 4px' }}>
            {signal.dePara.categoryLabel}
          </h1>
          <p style={{ margin: 0, color: 'var(--text-secondary)' }}>
            <strong>
              {signal.municipalityName}/{signal.uf}
            </strong>{' '}
            (IBGE <span className="mono">{signal.ibgeCode}</span>) · {signal.zone} · Turno:{' '}
            <strong>{signal.shift}</strong>
          </p>
        </div>

        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <button
            id="btn-generate-dossier"
            type="button"
            className="btn btn-primary"
            onClick={handleGenerateDossier}
            disabled={loadingDossier}
          >
            {loadingDossier ? 'Gerando dossiê...' : 'Gerar Dossiê de Cobrança'}
          </button>
        </div>
      </div>

      {signal.isSyntheticDemo && signal.syntheticOriginNote && (
        <div className="alert-box alert-warning">
          <strong>Aviso de demonstração:</strong> {signal.syntheticOriginNote}
        </div>
      )}

      {similarHint && similarHint.length > 0 && (
        <div className="alert-box alert-warning">
          <strong>Pontos semelhantes já ativos nesta zona:</strong> você também pode corroborar registros
          existentes para concentrar força coletiva:
          <ul style={{ margin: '6px 0 0', paddingLeft: '18px' }}>
            {similarHint.map((sim) => (
              <li key={sim.id}>
                <button
                  type="button"
                  style={{
                    background: 'none',
                    border: 'none',
                    padding: 0,
                    color: 'var(--brand-primary)',
                    textDecoration: 'underline',
                    cursor: 'pointer',
                    fontWeight: 600
                  }}
                  onClick={() => onSelectOther(sim.id)}
                >
                  {sim.protocolCode}
                </button>{' '}
                — {sim.locationReference} ({sim.corroborationCount} confirmações)
              </li>
            ))}
          </ul>
        </div>
      )}

      {actionMessage && (
        <div className="alert-box alert-success" role="status">
          {actionMessage}
        </div>
      )}

      {errorMessage && (
        <div className="alert-box alert-danger" role="alert">
          <strong>Erro: </strong>
          {errorMessage}
          {piiViolations.length > 0 && (
            <ul style={{ margin: '8px 0 0', paddingLeft: '18px' }}>
              {piiViolations.map((v, i) => (
                <li key={`${v.field}-${i}`}>
                  <strong>{v.type}:</strong> {v.message}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      <div className="detail-grid">
        {/* Left Column: Description, De/Para, Escalation Ladder, Audit Log */}
        <div className="form-stack">
          <section className="panel">
            <h2 className="section-title">Relato Territorial e De/Para Institucional</h2>
            <p style={{ marginTop: 0 }}>
              <strong>Referência pública:</strong> {signal.locationReference}
            </p>
            <p style={{ color: 'var(--text-secondary)' }}>{signal.description}</p>

            {signal.resolutionSummary && (
              <div className="alert-box alert-success" style={{ marginBottom: '12px' }}>
                <strong>Desfecho registrado (Pequena Vitória):</strong> {signal.resolutionSummary}
              </div>
            )}

            <dl className="kv-list" style={{ marginTop: '14px', paddingTop: '14px', borderTop: '1px solid var(--bg-subtle)' }}>
              <div className="kv-item">
                <dt>Taxonomia técnica padronizada</dt>
                <dd>
                  <span className="mono">{signal.dePara.technicalTaxonomyCode}</span> —{' '}
                  {signal.dePara.technicalTaxonomyLabel}
                </dd>
              </div>
              <div className="kv-item">
                <dt>Órgão primário competente (quem cobrar agora)</dt>
                <dd>
                  <strong>{signal.dePara.primaryOrgan}</strong>
                </dd>
              </div>
              {signal.dePara.secondaryOrgan && (
                <div className="kv-item">
                  <dt>Órgão complementar</dt>
                  <dd>{signal.dePara.secondaryOrgan}</dd>
                </div>
              )}
              <div className="kv-item">
                <dt>Explicação da burocracia</dt>
                <dd>{signal.dePara.competencyExplanation}</dd>
              </div>
              <div className="kv-item">
                <dt>Ponto de atenção federativa (onde dados costumam se perder)</dt>
                <dd>{signal.dePara.bureaucracyGapNote}</dd>
              </div>
              <div className="kv-item">
                <dt>Base legal</dt>
                <dd>{signal.dePara.legalBasis.join(' · ')}</dd>
              </div>
            </dl>
          </section>

          <section className="panel">
            <h2 className="section-title">Régua da Burocracia: Quem e Quando Cobrar</h2>
            <p className="panel-sub" style={{ marginBottom: '14px' }}>
              Se o órgão de 1º nível não age dentro de {signal.sla.slaDays} dias, a régua abaixo indica o
              próximo canal oficial com base legal para escalonar a cobrança.
            </p>

            <div className="ladder">
              {signal.sla.escalationLadder.map((step) => (
                <div key={step.level} className={`ladder-step status-${step.status}`}>
                  <div className="ladder-step-head">
                    <span className="ladder-step-title">
                      Nível {step.level} — {step.organ}
                    </span>
                    <span className="badge badge-demo">
                      {step.triggerAfterDays === 0 ? 'Dia 0' : `Após ${step.triggerAfterDays}d`} ·{' '}
                      {STEP_STATUS_LABEL[step.status]}
                    </span>
                  </div>
                  <p>{step.actionGuidance}</p>
                  <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: '8px', fontSize: '12.5px' }}>
                    <span style={{ color: 'var(--text-muted)' }}>{step.legalBasis}</span>
                    <a href={step.url} target="_blank" rel="noreferrer">
                      Acessar canal oficial →
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {signal.evidence && (
            <section className="panel">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                <h2 className="section-title" style={{ margin: 0 }}>
                  Prova Concreta Higienizada
                </h2>
                <button
                  id="btn-verify-evidence"
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={handleVerifyEvidence}
                  disabled={verifying}
                >
                  {verifying ? 'Verificando...' : 'Verificar integridade SHA-256'}
                </button>
              </div>

              <p style={{ margin: '10px 0', fontSize: '14px' }}>{signal.evidence.caption}</p>

              {signal.evidence.type === 'IMAGEM_AMBIENTE' && signal.evidence.dataUrl && (
                <img
                  src={signal.evidence.dataUrl}
                  alt={signal.evidence.caption}
                  className="evidence-preview-img"
                  style={{ marginBottom: '10px' }}
                />
              )}

              {signal.evidence.type === 'LINK_PUBLICO' && signal.evidence.publicUrl && (
                <p>
                  <a href={signal.evidence.publicUrl} target="_blank" rel="noreferrer">
                    {signal.evidence.publicUrl} →
                  </a>
                </p>
              )}

              <div className="badge-row" style={{ marginBottom: '8px' }}>
                {signal.evidence.exifStripped && (
                  <span className="badge badge-resolved">EXIF/GPS removido no servidor</span>
                )}
                {signal.evidence.removedMetadataTags.map((tag) => (
                  <span key={tag} className="badge badge-demo">
                    Removido: {tag}
                  </span>
                ))}
              </div>

              <p className="mono" style={{ wordBreak: 'break-all', margin: 0, color: 'var(--text-secondary)' }}>
                SHA-256: {signal.evidence.sha256}
              </p>

              {verifyResult?.integrity && (
                <div
                  className={`alert-box ${verifyResult.integrity.valid ? 'alert-success' : 'alert-danger'}`}
                  style={{ marginTop: '10px', marginBottom: 0 }}
                >
                  {verifyResult.integrity.valid
                    ? 'Integridade criptográfica confirmada: o hash SHA-256 recalculado coincide 100% com o registro original.'
                    : 'Alerta: divergência detectada no hash SHA-256.'}
                </div>
              )}
            </section>
          )}

          <section className="panel">
            <h2 className="section-title">Trilha de Auditoria ({signal.auditLog.length} registros)</h2>
            <ul className="audit-list">
              {signal.auditLog.map((entry) => (
                <li key={entry.id}>
                  <div className="audit-item-time">
                    {new Date(entry.timestamp).toLocaleString('pt-BR')} · {entry.action}
                  </div>
                  <p className="audit-item-text">{entry.summary}</p>
                </li>
              ))}
            </ul>
          </section>
        </div>

        {/* Right Column: Reliability, Corroboration, Official Context, Status Update */}
        <div className="form-stack">
          <section className="panel">
            <h2 className="section-title">Confiabilidade Explicável (Anti-Ruído)</h2>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
              <strong>{signal.reliability.levelLabel}</strong>
              <span className="mono">
                {signal.reliability.score} / {signal.reliability.maxScore} pts
              </span>
            </div>
            <div className="score-bar-track" aria-hidden="true">
              <div className="score-bar-fill" style={{ width: `${signal.reliability.score}%` }} />
            </div>

            <ul className="factor-list">
              {signal.reliability.factors.map((f) => (
                <li key={f.code} className={`factor-item ${f.applied ? 'applied' : ''}`}>
                  <span>
                    {f.applied ? '✓ ' : '○ '}
                    {f.label}
                  </span>
                  <strong>{f.applied ? `+${f.points}` : `0/${f.points}`}</strong>
                </li>
              ))}
            </ul>

            <p className="helper-text" style={{ marginTop: '10px', marginBottom: 0 }}>
              {signal.reliability.methodologicalWarning}
            </p>
          </section>

          {signal.status !== 'RESOLVIDO' && (
            <section className="panel">
              <h2 className="section-title">Também passo por isso (Corroborar)</h2>
              <p className="panel-sub" style={{ marginBottom: '12px' }}>
                Confirme anonimamente que esta condição persiste no trecho para aumentar o peso técnico da
                cobrança ({signal.corroborationCount} confirmações até agora).
              </p>

              <form className="form-stack" onSubmit={handleCorroborate}>
                <div className="field-group">
                  <label htmlFor="cor-shift">Turno em que você observou</label>
                  <select
                    id="cor-shift"
                    className="select"
                    value={shiftObserved}
                    onChange={(e) => setShiftObserved(e.target.value as TimeShift)}
                  >
                    <option value="NOITE">Noite</option>
                    <option value="MADRUGADA">Madrugada</option>
                    <option value="MANHA">Manhã</option>
                    <option value="TARDE">Tarde</option>
                    <option value="RECORRENTE">Recorrente</option>
                  </select>
                </div>

                <div className="field-group">
                  <label htmlFor="cor-note">Observação curta opcional (sem dados pessoais)</label>
                  <input
                    id="cor-note"
                    type="text"
                    className="input"
                    placeholder="Ex.: Segue apagado neste fim de semana no trajeto do ponto."
                    value={contextNote}
                    onChange={(e) => setContextNote(e.target.value)}
                    maxLength={300}
                  />
                </div>

                <button id="btn-corroborate-submit" type="submit" className="btn btn-primary" disabled={corroborating}>
                  {corroborating ? 'Registrando confirmação...' : 'Confirmar: também passo por isso'}
                </button>
              </form>
            </section>
          )}

          <section className="panel">
            <h2 className="section-title">Contexto de Dados Públicos Oficiais</h2>
            <p className="panel-sub" style={{ marginBottom: '12px' }}>
              Indicadores agregados reais (sem dados pessoais) que contextualizam esta categoria no território:
            </p>
            {signal.officialContext.length === 0 ? (
              <p className="helper-text">Sem indicador oficial vinculado para este recorte.</p>
            ) : (
              <div className="form-stack">
                {signal.officialContext.map((ind) => (
                  <div
                    key={ind.id}
                    style={{
                      padding: '10px 12px',
                      background: 'var(--bg-canvas)',
                      borderRadius: 'var(--radius-sm)',
                      border: '1px solid var(--border-subtle)'
                    }}
                  >
                    <div className="badge-row" style={{ marginBottom: '4px' }}>
                      <span className="badge badge-official">DADO OFICIAL · {ind.scope}</span>
                      <span className="helper-text">{ind.referenceYear}</span>
                    </div>
                    <strong style={{ display: 'block', fontSize: '14px' }}>{ind.indicatorName}</strong>
                    <div style={{ fontSize: '15px', fontWeight: 700, color: 'var(--brand-primary)', margin: '2px 0' }}>
                      {ind.value.toLocaleString('pt-BR')} {ind.unit}
                    </div>
                    <p className="helper-text" style={{ margin: '4px 0' }}>
                      {ind.methodologicalNote}
                    </p>
                    <a href={ind.sourceUrl} target="_blank" rel="noreferrer" style={{ fontSize: '12px' }}>
                      Fonte: {ind.sourceTitle} →
                    </a>
                  </div>
                ))}
              </div>
            )}
          </section>

          {signal.status !== 'RESOLVIDO' && (
            <section className="panel">
              <h2 className="section-title">Registrar Retorno / Pequena Vitória</h2>
              <p className="panel-sub" style={{ marginBottom: '12px' }}>
                Demonstração da máquina de estados auditável: registre uma resposta institucional ou marque o
                ponto como resolvido no placar público.
              </p>

              <form className="form-stack" onSubmit={handleUpdateStatus}>
                <div className="field-group">
                  <label htmlFor="status-select">Novo status</label>
                  <select
                    id="status-select"
                    className="select"
                    value={newStatus}
                    onChange={(e) => setNewStatus(e.target.value as SignalStatus)}
                  >
                    <option value="ACAO_REGISTRADA">Ação registrada pelo órgão</option>
                    <option value="RESOLVIDO">Resolvido (somar no Placar de Pequenas Vitórias)</option>
                  </select>
                </div>

                <div className="field-group">
                  <label htmlFor="status-note">Justificativa pública para auditoria</label>
                  <input
                    id="status-note"
                    type="text"
                    className="input"
                    placeholder="Ex.: Troca de luminárias concluída após protocolo na Ouvidoria."
                    value={publicNote}
                    onChange={(e) => setPublicNote(e.target.value)}
                    minLength={8}
                    maxLength={400}
                    required
                  />
                </div>

                <button id="btn-update-status" type="submit" className="btn btn-success" disabled={updatingStatus}>
                  {updatingStatus ? 'Salvando na auditoria...' : 'Registrar na linha do tempo'}
                </button>
              </form>
            </section>
          )}
        </div>
      </div>

      {dossier && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="dossier-modal-title">
          <div className="modal-card">
            <div className="modal-header">
              <div>
                <h2 id="dossier-modal-title" style={{ margin: 0, fontSize: '18px', fontFamily: 'var(--font-display)' }}>
                  Dossiê Técnico de Cobrança — {dossier.protocolCode}
                </h2>
                <span className="helper-text">
                  Pronto para protocolar em {dossier.slaAndNextStep.recommendedNextOrgan}
                </span>
              </div>
              <button
                id="btn-close-dossier"
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setDossier(null)}
              >
                Fechar
              </button>
            </div>
            <div className="modal-body">
              <pre className="dossier-pre">{dossier.markdown}</pre>
            </div>
            <div className="modal-footer">
              <a
                href={dossier.slaAndNextStep.officialChannelUrl}
                target="_blank"
                rel="noreferrer"
                className="btn btn-secondary btn-sm"
              >
                Abrir canal oficial →
              </a>
              <button id="btn-copy-dossier" type="button" className="btn btn-secondary btn-sm" onClick={handleCopyDossier}>
                {copiedDossier ? '✓ Copiado!' : 'Copiar texto'}
              </button>
              <button id="btn-download-dossier" type="button" className="btn btn-primary btn-sm" onClick={handleDownloadDossier}>
                Baixar Dossiê (.md)
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
