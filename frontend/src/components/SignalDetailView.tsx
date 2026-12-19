import React, { useMemo, useState } from 'react';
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
  DISPONIVEL_ESCALONAMENTO: 'Liberado para cobrar agora',
  FUTURO: 'Próximo passo se continuar sem resposta'
};

const SHIFT_LABELS: Record<TimeShift, string> = {
  MANHA: 'Manhã',
  TARDE: 'Tarde',
  NOITE: 'Noite',
  MADRUGADA: 'Madrugada',
  RECORRENTE: 'O dia todo / recorrente'
};

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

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
  const [dossierTab, setDossierTab] = useState<'plain' | 'markdown'>('plain');
  const [loadingDossier, setLoadingDossier] = useState(false);
  const [copiedDossier, setCopiedDossier] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const [verifyResult, setVerifyResult] = useState<EvidenceVerifyResponse | null>(null);
  const [verifying, setVerifying] = useState(false);

  const [actionMessage, setActionMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [piiViolations, setPiiViolations] = useState<PiiViolation[]>([]);

  const directShareUrl = useMemo(() => {
    const base = `${window.location.origin}${window.location.pathname}`;
    return `${base}?ponto=${encodeURIComponent(signal.id)}`;
  }, [signal.id]);

  const whatsappShareUrl = useMemo(() => {
    const prazoTexto =
      signal.status === 'RESOLVIDO'
        ? '✅ Ponto resolvido pela cobrança coletiva!'
        : signal.sla.isOverdue
          ? `⏱️ Já são *${signal.sla.daysOpen} dias* aberto (${signal.sla.overdueDays} dias de atraso sobre o prazo de ${signal.sla.slaDays}d).`
          : `⏱️ Aberto há *${signal.sla.daysOpen} dia(s)* (prazo de referência: ${signal.sla.slaDays}d).`;

    const msg = [
      `📢 *Cobrança comunitária em ${signal.zone} (${signal.municipalityName}/${signal.uf})*`,
      `Protocolo: ${signal.protocolCode}`,
      `Problema: ${signal.dePara.categoryLabel} — ${signal.locationReference}.`,
      `👥 *${signal.corroborationCount} morador(es)* já confirmaram este ponto.`,
      prazoTexto,
      `🏛️ Quem deve resolver: ${signal.dePara.primaryOrgan}.`,
      `👉 Você também passa por aí? Confirme anonimamente (sem cadastro) para fortalecer a cobrança:`,
      directShareUrl
    ].join('\n');

    return `https://wa.me/?text=${encodeURIComponent(msg)}`;
  }, [signal, directShareUrl]);

  const handleCopyShareLink = async () => {
    try {
      await navigator.clipboard.writeText(directShareUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    } catch {
      setErrorMessage('Não foi possível copiar o link automaticamente. Copie o endereço na barra do navegador.');
    }
  };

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
        `Sua voz foi somada! Agora são ${updated.corroborationCount} confirmações neste local (força da cobrança: ${updated.reliability.score}/100).`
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
          ? 'Pequena Vitória registrada! O ponto agora soma no Placar de Vitórias da cidade.'
          : 'Retorno registrado na linha do tempo pública.'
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
      setDossierTab('plain');
      const refreshed = await api.getSignal(signal.id);
      onUpdated(refreshed);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Erro ao gerar texto de cobrança.');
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
    const textToCopy = dossierTab === 'plain' ? dossier.plainTextProtocol : dossier.markdown;
    await navigator.clipboard.writeText(textToCopy);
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

  const handlePrintPdf = () => {
    if (!dossier) return;
    const printWin = window.open('', '_blank', 'width=840,height=900');
    if (!printWin) {
      setErrorMessage('O navegador bloqueou a janela de impressão. Libere pop-ups ou copie o texto pronto.');
      return;
    }

    const bodyText = escapeHtml(dossier.plainTextProtocol).replace(/\n/g, '<br/>');
    const voicesHtml =
      signal.corroborations.length > 0
        ? `<h2>Vozes da Comunidade Registradas (${signal.corroborations.length})</h2><ul>${signal.corroborations
            .map(
              (c) =>
                `<li><strong>${escapeHtml(new Date(c.createdAt).toLocaleDateString('pt-BR'))} (${escapeHtml(SHIFT_LABELS[c.shiftObserved])}):</strong> ${escapeHtml(
                  c.contextNote || 'Confirmou que o problema persiste neste local.'
                )}</li>`
            )
            .join('')}</ul>`
        : '';

    const html = `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8" />
<title>Dossiê de Cobrança — ${escapeHtml(dossier.protocolCode)}</title>
<style>
  body { font-family: Arial, Helvetica, sans-serif; color: #111827; max-width: 760px; margin: 28px auto; line-height: 1.55; font-size: 14px; }
  h1 { font-size: 20px; color: #0b2545; border-bottom: 2px solid #0b2545; padding-bottom: 8px; }
  h2 { font-size: 15px; color: #0b2545; margin-top: 20px; }
  .box { background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 6px; padding: 14px 16px; }
  .meta { font-size: 12px; color: #475569; margin-bottom: 14px; }
  .footer { margin-top: 24px; padding-top: 10px; border-top: 1px solid #cbd5e1; font-size: 11.5px; color: #475569; }
  @media print { body { margin: 12mm; } }
</style>
</head>
<body>
  <h1>A Voz do Povo — Dossiê de Cobrança Cívica (${escapeHtml(dossier.protocolCode)})</h1>
  <div class="meta">Gerado em ${escapeHtml(new Date(dossier.generatedAt).toLocaleString('pt-BR'))} · Link direto: ${escapeHtml(directShareUrl)}</div>
  <div class="box">${bodyText}</div>
  ${voicesHtml}
  <div class="footer">${escapeHtml(dossier.disclaimer)}</div>
  <script>window.onload = function () { window.print(); };</script>
</body>
</html>`;

    printWin.document.open();
    printWin.document.write(html);
    printWin.document.close();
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
              {signal.dePara.primarySphere === 'MUNICIPIO'
                ? 'Prefeitura'
                : signal.dePara.primarySphere === 'ESTADO'
                  ? 'Estado'
                  : 'Prefeitura + Estado'}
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
            · {signal.zone} · Horário crítico: <strong>{SHIFT_LABELS[signal.shift]}</strong>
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
            {loadingDossier ? 'Preparando cobrança...' : 'Gerar Texto / Dossiê de Cobrança'}
          </button>
        </div>
      </div>

      {/* Mobilização comunitária: link direto + WhatsApp */}
      <section className="share-bar" aria-label="Mobilizar vizinhos e compartilhar cobrança">
        <div>
          <strong>Mobilize vizinhos e cobre junto</strong>
          <p className="helper-text" style={{ margin: '2px 0 0', color: 'var(--text-secondary)' }}>
            Envie no grupo do bairro ou da escola: quanto mais moradores confirmarem sem cadastro, maior o peso na
            Ouvidoria, CONSEG e Ministério Público.
          </p>
        </div>
        <div className="share-bar-actions">
          <a
            id="btn-share-whatsapp"
            href={whatsappShareUrl}
            target="_blank"
            rel="noreferrer"
            className="btn btn-whatsapp btn-sm"
          >
            Compartilhar no WhatsApp →
          </a>
          <button
            id="btn-copy-direct-link"
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={handleCopyShareLink}
          >
            {copiedLink ? '✓ Link copiado!' : 'Copiar link direto'}
          </button>
        </div>
      </section>

      {signal.isSyntheticDemo && signal.syntheticOriginNote && (
        <div className="alert-box alert-warning">
          <strong>Aviso de demonstração:</strong> {signal.syntheticOriginNote}
        </div>
      )}

      {similarHint && similarHint.length > 0 && (
        <div className="alert-box alert-warning">
          <strong>Pontos semelhantes já ativos nesta região:</strong> você também pode confirmar registros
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
        {/* Left Column: Problem & Responsible Organ, Community Voices, Escalation Ladder, Evidence, Audit */}
        <div className="form-stack">
          <section className="panel">
            <h2 className="section-title">O problema e quem deve resolver</h2>
            <p style={{ marginTop: 0 }}>
              <strong>Onde fica:</strong> {signal.locationReference}
            </p>
            <p style={{ color: 'var(--text-secondary)' }}>{signal.description}</p>

            {signal.resolutionSummary && (
              <div className="alert-box alert-success" style={{ marginBottom: '12px' }}>
                <strong>Desfecho registrado (Pequena Vitória):</strong> {signal.resolutionSummary}
              </div>
            )}

            <dl className="kv-list" style={{ marginTop: '14px', paddingTop: '14px', borderTop: '1px solid var(--bg-subtle)' }}>
              <div className="kv-item">
                <dt>Órgão responsável principal (quem cobrar agora)</dt>
                <dd>
                  <strong>{signal.dePara.primaryOrgan}</strong>
                </dd>
              </div>
              {signal.dePara.secondaryOrgan && (
                <div className="kv-item">
                  <dt>Órgão de apoio complementar</dt>
                  <dd>{signal.dePara.secondaryOrgan}</dd>
                </div>
              )}
              <div className="kv-item">
                <dt>Por que esse órgão é responsável</dt>
                <dd>{signal.dePara.competencyExplanation}</dd>
              </div>
              <div className="kv-item">
                <dt>Onde a cobrança costuma travar</dt>
                <dd>{signal.dePara.bureaucracyGapNote}</dd>
              </div>
              <div className="kv-item">
                <dt>Base legal para cobrar</dt>
                <dd>{signal.dePara.legalBasis.join(' · ')}</dd>
              </div>
            </dl>

            <details className="tech-details" style={{ marginTop: '14px' }}>
              <summary>Ver classificação técnica padronizada (IBGE e De/Para)</summary>
              <p className="helper-text" style={{ margin: '8px 0 0' }}>
                Código IBGE: <span className="mono">{signal.ibgeCode}</span> · Taxonomia:{' '}
                <span className="mono">{signal.dePara.technicalTaxonomyCode}</span> —{' '}
                {signal.dePara.technicalTaxonomyLabel}
              </p>
            </details>
          </section>

          {/* US-02: Vozes da Comunidade visíveis na tela */}
          <section className="panel" aria-labelledby="voices-heading">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px', flexWrap: 'wrap', marginBottom: '8px' }}>
              <h2 id="voices-heading" className="section-title" style={{ margin: 0 }}>
                Vozes da comunidade neste local ({signal.corroborationCount})
              </h2>
              <span className="badge badge-official">
                {signal.corroborations.length} relato(s) complementar(es)
              </span>
            </div>
            <p className="panel-sub" style={{ marginBottom: '12px' }}>
              Relatos anônimos de moradores que também passam por este trecho — tudo aparece também no dossiê de
              cobrança.
            </p>

            {signal.corroborations.length === 0 ? (
              <p className="helper-text" style={{ margin: 0 }}>
                Ainda não há relatos complementares escritos além da publicação inicial. Use o formulário{' '}
                <strong>“Confirmar: também passo por isso”</strong> ao lado para registrar o seu!
              </p>
            ) : (
              <ul className="voices-list">
                {signal.corroborations.map((voice) => (
                  <li key={voice.id} className="voice-item">
                    <div className="voice-item-head">
                      <span className="badge badge-active">Turno: {SHIFT_LABELS[voice.shiftObserved]}</span>
                      {voice.isSyntheticDemo ? (
                        <span className="badge badge-demo">DEMO</span>
                      ) : (
                        <span className="badge badge-resolved">Morador anônimo</span>
                      )}
                      <span className="voice-item-date">
                        {new Date(voice.createdAt).toLocaleString('pt-BR')}
                      </span>
                    </div>
                    <p className="voice-item-note">
                      {voice.contextNote
                        ? `“${voice.contextNote}”`
                        : 'Confirmou anonimamente que o problema continua acontecendo neste local.'}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="panel">
            <h2 className="section-title">Quem e quando cobrar (passo a passo)</h2>
            <p className="panel-sub" style={{ marginBottom: '14px' }}>
              Se o primeiro órgão não resolver em {signal.sla.slaDays} dias, a escada abaixo mostra exatamente para
              qual canal oficial você pode levar a cobrança:
            </p>

            <div className="ladder">
              {signal.sla.escalationLadder.map((step) => (
                <div key={step.level} className={`ladder-step status-${step.status}`}>
                  <div className="ladder-step-head">
                    <span className="ladder-step-title">
                      Passo {step.level} — {step.organ}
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
                  Prova Concreta Anexada (Sem Dados Pessoais)
                </h2>
                <button
                  id="btn-verify-evidence"
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={handleVerifyEvidence}
                  disabled={verifying}
                >
                  {verifying ? 'Verificando...' : 'Verificar integridade da prova'}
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
                  <span className="badge badge-resolved">Dados ocultos de câmera/GPS removidos</span>
                )}
                {signal.evidence.removedMetadataTags.map((tag) => (
                  <span key={tag} className="badge badge-demo">
                    Removido: {tag}
                  </span>
                ))}
              </div>

              <details className="tech-details">
                <summary>Ver selo criptográfico de integridade (SHA-256)</summary>
                <p className="mono" style={{ wordBreak: 'break-all', margin: '8px 0 0', color: 'var(--text-secondary)' }}>
                  SHA-256: {signal.evidence.sha256}
                </p>
              </details>

              {verifyResult?.integrity && (
                <div
                  className={`alert-box ${verifyResult.integrity.valid ? 'alert-success' : 'alert-danger'}`}
                  style={{ marginTop: '10px', marginBottom: 0 }}
                >
                  {verifyResult.integrity.valid
                    ? 'Integridade confirmada: o arquivo não sofreu nenhuma alteração desde o envio.'
                    : 'Alerta: divergência detectada na integridade do arquivo.'}
                </div>
              )}
            </section>
          )}

          <section className="panel">
            <details className="tech-details" open={signal.auditLog.length <= 4}>
              <summary style={{ fontFamily: 'var(--font-display)', fontSize: '15px', fontWeight: 700, color: 'var(--bg-navy)' }}>
                Histórico de movimentações e auditoria ({signal.auditLog.length} registros)
              </summary>
              <ul className="audit-list" style={{ marginTop: '12px' }}>
                {signal.auditLog.map((entry) => (
                  <li key={entry.id}>
                    <div className="audit-item-time">
                      {new Date(entry.timestamp).toLocaleString('pt-BR')} · {entry.action}
                    </div>
                    <p className="audit-item-text">{entry.summary}</p>
                  </li>
                ))}
              </ul>
            </details>
          </section>
        </div>

        {/* Right Column: Corroboration FIRST (actionable!), Reliability, Official Context, Status Update */}
        <div className="form-stack">
          {signal.status !== 'RESOLVIDO' && (
            <section className="panel">
              <h2 className="section-title">Confirmar: também passo por isso</h2>
              <p className="panel-sub" style={{ marginBottom: '12px' }}>
                Você também convive com esse problema? Confirme anonimamente para somar sua voz às{' '}
                <strong>{signal.corroborationCount} confirmação(ões)</strong> atuais:
              </p>

              <form className="form-stack" onSubmit={handleCorroborate}>
                <div className="field-group">
                  <label htmlFor="cor-shift">Horário em que você presenciou</label>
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
                    <option value="RECORRENTE">O dia todo / recorrente</option>
                  </select>
                </div>

                <div className="field-group">
                  <label htmlFor="cor-note">Deixe um relato curto (opcional, sem dados pessoais)</label>
                  <input
                    id="cor-note"
                    type="text"
                    className="input"
                    placeholder="Ex.: Passei ontem às 21h voltando do trabalho e continua tudo apagado."
                    value={contextNote}
                    onChange={(e) => setContextNote(e.target.value)}
                    maxLength={300}
                  />
                </div>

                <button id="btn-corroborate-submit" type="submit" className="btn btn-primary" disabled={corroborating}>
                  {corroborating ? 'Somando sua voz...' : 'Confirmar: também passo por isso'}
                </button>
              </form>
            </section>
          )}

          <section className="panel">
            <h2 className="section-title">Força e Confiabilidade da Cobrança</h2>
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

          <section className="panel">
            <h2 className="section-title">Dados Públicos Oficiais da Região</h2>
            <p className="panel-sub" style={{ marginBottom: '12px' }}>
              Números oficiais públicos que ajudam a embasar sua cobrança junto aos órgãos:
            </p>
            {signal.officialContext.length === 0 ? (
              <p className="helper-text">Sem indicador oficial vinculado diretamente a este recorte.</p>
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
              <h2 className="section-title">Registrar Retorno ou Pequena Vitória</h2>
              <p className="panel-sub" style={{ marginBottom: '12px' }}>
                O órgão respondeu ou o problema foi resolvido no bairro? Atualize a linha do tempo para registrar no
                Placar de Pequenas Vitórias:
              </p>

              <form className="form-stack" onSubmit={handleUpdateStatus}>
                <div className="field-group">
                  <label htmlFor="status-select">Situação atual</label>
                  <select
                    id="status-select"
                    className="select"
                    value={newStatus}
                    onChange={(e) => setNewStatus(e.target.value as SignalStatus)}
                  >
                    <option value="ACAO_REGISTRADA">Órgão registrou protocolo / equipe acionada</option>
                    <option value="RESOLVIDO">Resolvido! (somar no Placar de Pequenas Vitórias)</option>
                  </select>
                </div>

                <div className="field-group">
                  <label htmlFor="status-note">O que foi feito?</label>
                  <input
                    id="status-note"
                    type="text"
                    className="input"
                    placeholder="Ex.: Luminárias trocadas pela Prefeitura após cobrança na Ouvidoria."
                    value={publicNote}
                    onChange={(e) => setPublicNote(e.target.value)}
                    minLength={8}
                    maxLength={400}
                    required
                  />
                </div>

                <button id="btn-update-status" type="submit" className="btn btn-success" disabled={updatingStatus}>
                  {updatingStatus ? 'Salvando...' : 'Salvar atualização'}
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
                  Texto e Dossiê de Cobrança — {dossier.protocolCode}
                </h2>
                <span className="helper-text">
                  Pronto para colar no 156, Ouvidoria, e-mail ou levar ao {dossier.slaAndNextStep.recommendedNextOrgan}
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

            <div className="modal-tabs" role="tablist" aria-label="Formato do documento de cobrança">
              <button
                id="tab-dossier-plain"
                type="button"
                role="tab"
                aria-selected={dossierTab === 'plain'}
                className={`modal-tab-btn ${dossierTab === 'plain' ? 'active' : ''}`}
                onClick={() => setDossierTab('plain')}
              >
                Texto pronto (156 / Ouvidoria / E-mail)
              </button>
              <button
                id="tab-dossier-markdown"
                type="button"
                role="tab"
                aria-selected={dossierTab === 'markdown'}
                className={`modal-tab-btn ${dossierTab === 'markdown' ? 'active' : ''}`}
                onClick={() => setDossierTab('markdown')}
              >
                Versão Técnica Completa (Markdown)
              </button>
            </div>

            <div className="modal-body">
              <pre className="dossier-pre">
                {dossierTab === 'plain' ? dossier.plainTextProtocol : dossier.markdown}
              </pre>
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
                {copiedDossier ? '✓ Copiado!' : dossierTab === 'plain' ? 'Copiar texto pronto' : 'Copiar Markdown'}
              </button>
              <button id="btn-print-pdf" type="button" className="btn btn-primary btn-sm" onClick={handlePrintPdf}>
                Imprimir / Salvar em PDF
              </button>
              <button id="btn-download-dossier" type="button" className="btn btn-secondary btn-sm" onClick={handleDownloadDossier}>
                Baixar .md
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
