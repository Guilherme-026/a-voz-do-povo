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
import { prepareImageForUpload } from '../utils/imageHelper';

interface SignalDetailViewProps {
  signal: EnrichedSignal;
  similarHint?: Array<{ id: string; protocolCode: string; locationReference: string; corroborationCount: number }>;
  alreadyConfirmed: boolean;
  alreadyNormalized: boolean;
  onMarkConfirmed: (id: string) => void;
  onMarkNormalized: (id: string) => void;
  onUpdated: (updated: EnrichedSignal) => void;
  onBack: () => void;
  onSelectOther: (id: string) => void;
}

const STEP_STATUS_LABEL: Record<string, string> = {
  CONCLUIDO: 'Protocolo confirmado',
  ATUAL: '1º passo pendente',
  DISPONIVEL_ESCALONAMENTO: 'Lembrete ativo: cobrar agora',
  FUTURO: 'Aguardando etapa anterior'
};

const SHIFT_LABELS: Record<TimeShift, string> = {
  MANHA: 'Manhã',
  TARDE: 'Tarde',
  NOITE: 'Noite',
  MADRUGADA: 'Madrugada',
  RECORRENTE: 'Recorrente'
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
  alreadyConfirmed,
  alreadyNormalized,
  onMarkConfirmed,
  onMarkNormalized,
  onUpdated,
  onBack,
  onSelectOther
}) => {
  const [shiftObserved, setShiftObserved] = useState<TimeShift>(signal.shift);
  const [contextNote, setContextNote] = useState('');
  const [corroborating, setCorroborating] = useState(false);

  // Waze-style Normalize / Contest state
  const [showNormalizeForm, setShowNormalizeForm] = useState(false);
  const [normalizeReason, setNormalizeReason] = useState<'JA_NORMALIZOU' | 'POSSIVEL_BOATO'>('JA_NORMALIZOU');
  const [normalizeNote, setNormalizeNote] = useState('');
  const [normalizing, setNormalizing] = useState(false);

  // Honest protocol check-in state + SP156-style shared external protocol code
  const [checkinStage, setCheckinStage] = useState<1 | 2 | 3 | 4 | null>(null);
  const [checkinChannel, setCheckinChannel] = useState('');
  const [checkinProtocolCode, setCheckinProtocolCode] = useState('');
  const [checkinNote, setCheckinNote] = useState('');
  const [savingCheckin, setSavingCheckin] = useState(false);

  // Status update + FixMyStreet optional "After" photo
  const [newStatus, setNewStatus] = useState<SignalStatus>('RESOLVIDO');
  const [publicNote, setPublicNote] = useState('');
  const [afterImageDataUrl, setAfterImageDataUrl] = useState('');
  const [afterImageCaption, setAfterImageCaption] = useState('');
  const [afterImpersonalConfirm, setAfterImpersonalConfirm] = useState(false);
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
    const msg = [
      `📢 *${signal.portal.name}* — ${signal.zone} (${signal.municipalityName}/${signal.uf})`,
      `*${signal.headline}*`,
      `👥 *${signal.corroborationCount} morador(es)* já confirmaram.`,
      `📌 ${signal.sla.reminderHeadline}`,
      `👉 Veja na timeline e confirme anonimamente:`,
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
      setErrorMessage('Não foi possível copiar o link automaticamente.');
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
      onMarkConfirmed(signal.id);
      onUpdated(updated);
      setContextNote('');
      setActionMessage(`Confirmação registrada! Agora são ${updated.corroborationCount} moradores confirmando.`);
    } catch (err) {
      if (err instanceof ApiClientError) {
        setErrorMessage(err.message);
        setPiiViolations(err.violations || []);
      } else {
        setErrorMessage('Falha ao registrar confirmação.');
      }
    } finally {
      setCorroborating(false);
    }
  };

  const handleNormalizeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setNormalizing(true);
    setErrorMessage(null);
    setActionMessage(null);
    setPiiViolations([]);

    try {
      const updated = await api.normalizeSignal(signal.id, {
        reason: normalizeReason,
        note: normalizeNote.trim() || undefined
      });
      onMarkNormalized(signal.id);
      onUpdated(updated);
      setNormalizeNote('');
      setShowNormalizeForm(false);
      setActionMessage(
        normalizeReason === 'POSSIVEL_BOATO'
          ? 'Contestação de possível boato registrada na timeline.'
          : 'Aviso de que a situação já normalizou registrado!'
      );
    } catch (err) {
      if (err instanceof ApiClientError) {
        setErrorMessage(err.message);
        setPiiViolations(err.violations || []);
      } else {
        setErrorMessage('Falha ao registrar sinalização.');
      }
    } finally {
      setNormalizing(false);
    }
  };

  const handleProtocolCheckinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!checkinStage) return;
    setSavingCheckin(true);
    setErrorMessage(null);
    setActionMessage(null);
    setPiiViolations([]);

    try {
      const updated = await api.recordProtocolCheckin(signal.id, {
        stage: checkinStage,
        channelName: checkinChannel.trim() || undefined,
        externalProtocolCode: checkinProtocolCode.trim() || undefined,
        note: checkinNote.trim()
      });
      onUpdated(updated);
      setCheckinStage(null);
      setCheckinChannel('');
      setCheckinProtocolCode('');
      setCheckinNote('');
      setActionMessage(
        `Protocolo confirmado no Passo ${updated.protocolTracking.confirmedStage}! O lembrete de prazo agora conta a partir desta confirmação real.`
      );
    } catch (err) {
      if (err instanceof ApiClientError) {
        setErrorMessage(err.message);
        setPiiViolations(err.violations || []);
      } else {
        setErrorMessage('Não foi possível registrar a confirmação de protocolo.');
      }
    } finally {
      setSavingCheckin(false);
    }
  };

  const handleAfterPhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setErrorMessage(null);
    const file = e.target.files?.[0];
    if (!file) {
      setAfterImageDataUrl('');
      return;
    }
    try {
      const prepared = await prepareImageForUpload(file);
      setAfterImageDataUrl(prepared.dataUrl);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Não foi possível preparar a foto do depois.');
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
        publicNote,
        afterEvidence: afterImageDataUrl
          ? {
              type: 'IMAGEM_AMBIENTE',
              base64DataUrl: afterImageDataUrl,
              caption: afterImageCaption.trim() || 'Foto do local após solução (espaço público)',
              impersonalConfirmation: afterImpersonalConfirm
            }
          : undefined
      });
      onUpdated(updated);
      setPublicNote('');
      setAfterImageDataUrl('');
      setAfterImageCaption('');
      setAfterImpersonalConfirm(false);

      if (updated.status === 'RESOLVIDO') {
        setActionMessage('Conquista do bairro confirmada na timeline!');
      } else if (newStatus === 'RESOLVIDO' && updated.resolutionConfirmations === 1) {
        setActionMessage(
          '1ª confirmação de resolução registrada! Para evitar fechamentos indevidos, falta apenas mais 1 morador confirmar para selar como Conquista do Bairro.'
        );
      } else {
        setActionMessage('Atualização salva na linha do tempo.');
      }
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
      setErrorMessage(err instanceof Error ? err.message : 'Erro ao verificar integridade.');
    } finally {
      setVerifying(false);
    }
  };

  const handleCopyDossier = async () => {
    if (!dossier) return;
    await navigator.clipboard.writeText(dossierTab === 'plain' ? dossier.plainTextProtocol : dossier.markdown);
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
    const html = `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8" />
<title>Cobrança Comunitária — ${escapeHtml(dossier.protocolCode)}</title>
<style>
  body { font-family: Arial, Helvetica, sans-serif; color: #111827; max-width: 760px; margin: 28px auto; line-height: 1.55; font-size: 14px; }
  h1 { font-size: 20px; color: #0b2545; border-bottom: 2px solid #0b2545; padding-bottom: 8px; }
  .box { background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 6px; padding: 14px 16px; }
  .meta { font-size: 12px; color: #475569; margin-bottom: 14px; }
  .footer { margin-top: 24px; padding-top: 10px; border-top: 1px solid #cbd5e1; font-size: 11.5px; color: #475569; }
</style>
</head>
<body>
  <h1>${escapeHtml(signal.headline)} (${escapeHtml(dossier.protocolCode)})</h1>
  <div class="meta">Gerado em ${escapeHtml(new Date(dossier.generatedAt).toLocaleString('pt-BR'))} · ${escapeHtml(directShareUrl)}</div>
  <div class="box">${bodyText}</div>
  <div class="footer">${escapeHtml(dossier.disclaimer)}</div>
  <script>window.onload = function () { window.print(); };</script>
</body>
</html>`;

    printWin.document.open();
    printWin.document.write(html);
    printWin.document.close();
  };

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
    <div className="form-stack">
      <div className="detail-header" style={{ marginBottom: 0 }}>
        <div>
          <button id="btn-back-to-board" type="button" className="btn btn-secondary btn-sm" onClick={onBack}>
            ← Voltar à timeline
          </button>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginTop: '14px', flexWrap: 'wrap' }}>
            <span className="portal-avatar sm" style={{ background: signal.portal.accentColor }}>
              {signal.portal.badgeInitials}
            </span>
            <div>
              <strong>{signal.portal.name}</strong>{' '}
              <span className="helper-text">{signal.portal.handle}</span>
              <div className="helper-text">
                {signal.zone} · {signal.municipalityName}/{signal.uf} · Horário crítico: {SHIFT_LABELS[signal.shift]}
              </div>
            </div>
            {signal.isSyntheticDemo && <span className="badge badge-demo">DEMO</span>}
          </div>

          <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '23px', margin: '10px 0 4px', color: 'var(--bg-navy)' }}>
            {signal.headline}
          </h1>
        </div>

        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <a
            id="btn-share-whatsapp"
            href={whatsappShareUrl}
            target="_blank"
            rel="noreferrer"
            className="btn btn-whatsapp btn-sm"
          >
            WhatsApp ↗
          </a>
          <button
            id="btn-copy-direct-link"
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={handleCopyShareLink}
          >
            {copiedLink ? '✓ Link copiado!' : 'Copiar link'}
          </button>
          <button
            id="btn-generate-dossier"
            type="button"
            className="btn btn-primary btn-sm"
            onClick={handleGenerateDossier}
            disabled={loadingDossier}
          >
            {loadingDossier ? 'Preparando...' : 'Gerar texto pronto / PDF'}
          </button>
        </div>
      </div>

      {similarHint && similarHint.length > 0 && (
        <div className="alert-box alert-warning" style={{ marginBottom: 0 }}>
          <strong>Posts parecidos já abertos nesta região:</strong>{' '}
          {similarHint.map((sim) => (
            <button
              key={sim.id}
              type="button"
              style={{
                background: 'none',
                border: 'none',
                color: 'var(--brand-primary)',
                textDecoration: 'underline',
                cursor: 'pointer',
                fontWeight: 600,
                marginRight: '10px'
              }}
              onClick={() => onSelectOther(sim.id)}
            >
              {sim.locationReference} ({sim.corroborationCount} conf.)
            </button>
          ))}
        </div>
      )}

      {actionMessage && (
        <div className="alert-box alert-success" role="status" style={{ marginBottom: 0 }}>
          {actionMessage}
        </div>
      )}

      {errorMessage && (
        <div className="alert-box alert-danger" role="alert" style={{ marginBottom: 0 }}>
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
        {/* Left Column: Story + Before/After Photos + Honest Reminder Checklist + Community Voices */}
        <div className="form-stack">
          <section className="panel">
            <p style={{ margin: '0 0 8px', fontSize: '14px' }}>
              <strong>Local de referência:</strong> {signal.locationReference}
            </p>
            <p style={{ margin: '0 0 12px', color: 'var(--text-secondary)', fontSize: '14.5px', lineHeight: 1.6 }}>
              {signal.description}
            </p>

            {/* FixMyStreet-style Before x After Photos */}
            {signal.evidence?.dataUrl && signal.resolutionEvidence?.dataUrl ? (
              <div className="before-after-grid" style={{ marginBottom: '12px' }}>
                <div>
                  <span className="badge badge-demo" style={{ marginBottom: '6px' }}>Antes</span>
                  <img src={signal.evidence.dataUrl} alt={signal.evidence.caption} className="feed-photo" style={{ marginTop: 0 }} />
                  <div className="helper-text">{signal.evidence.caption}</div>
                </div>
                <div>
                  <span className="badge badge-resolved" style={{ marginBottom: '6px' }}>Depois</span>
                  <img src={signal.resolutionEvidence.dataUrl} alt={signal.resolutionEvidence.caption} className="feed-photo" style={{ marginTop: 0 }} />
                  <div className="helper-text">{signal.resolutionEvidence.caption}</div>
                </div>
              </div>
            ) : signal.resolutionEvidence?.dataUrl ? (
              <div style={{ marginBottom: '12px' }}>
                <span className="badge badge-resolved" style={{ marginBottom: '6px' }}>Foto do Depois (sem EXIF)</span>
                <img src={signal.resolutionEvidence.dataUrl} alt={signal.resolutionEvidence.caption} className="feed-photo" style={{ marginTop: 0 }} />
                <div className="helper-text">{signal.resolutionEvidence.caption}</div>
              </div>
            ) : signal.evidence?.type === 'IMAGEM_AMBIENTE' && signal.evidence.dataUrl ? (
              <div style={{ marginBottom: '12px' }}>
                <img
                  src={signal.evidence.dataUrl}
                  alt={signal.evidence.caption}
                  className="feed-photo"
                  style={{ maxHeight: '340px' }}
                />
                <div className="helper-text" style={{ marginTop: '4px' }}>
                  {signal.evidence.caption}{' '}
                  {signal.evidence.exifStripped && '· EXIF/GPS removido automaticamente'}
                </div>
              </div>
            ) : null}

            {signal.evidence?.type === 'LINK_PUBLICO' && signal.evidence.publicUrl && (
              <p style={{ margin: '0 0 12px', fontSize: '13.5px' }}>
                Referência pública:{' '}
                <a href={signal.evidence.publicUrl} target="_blank" rel="noreferrer">
                  {signal.evidence.caption} →
                </a>
              </p>
            )}

            {signal.resolutionSummary && (
              <div className={`alert-box ${signal.status === 'RESOLVIDO' ? 'alert-success' : 'alert-warning'}`} style={{ marginBottom: '12px' }}>
                <strong>
                  {signal.status === 'RESOLVIDO'
                    ? 'Conquista confirmada:'
                    : 'Resolução em verificação (anti-sabotagem):'}
                </strong>{' '}
                {signal.resolutionSummary}
              </div>
            )}

            <div className={`reminder-strip ${reminderClass}`}>
              <span>
                <strong>Situação real:</strong> {signal.sla.reminderHeadline}
                {signal.protocolTracking.externalProtocolCode && (
                  <>
                    {' '}
                    · <strong className="mono">Protocolo: {signal.protocolTracking.externalProtocolCode}</strong>
                  </>
                )}
              </span>
            </div>

            {signal.protocolTracking.confirmedStage > 0 && signal.protocolTracking.lastConfirmedNote && (
              <p className="helper-text" style={{ margin: '8px 0 0' }}>
                Último protocolo confirmado ({signal.protocolTracking.lastConfirmedChannel}): “
                {signal.protocolTracking.lastConfirmedNote}”
              </p>
            )}
          </section>

          {/* Honest Protocol Reminder Checklist */}
          <section className="panel" aria-labelledby="reminder-heading">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap', marginBottom: '6px' }}>
              <h2 id="reminder-heading" className="section-title" style={{ margin: 0 }}>
                Lembrete Real de Cobrança
              </h2>
              <span className={`badge badge-sphere-${signal.dePara.primarySphere.toLowerCase()}`}>
                Responsável: {signal.dePara.primaryOrgan}
              </span>
            </div>

            <p className="helper-text" style={{ margin: '0 0 14px', color: 'var(--text-secondary)' }}>
              {signal.sla.honestyNotice}
            </p>

            <div className="ladder">
              {signal.sla.escalationLadder.map((step) => {
                const canConfirmThisStep =
                  signal.status !== 'RESOLVIDO' &&
                  step.level === signal.protocolTracking.confirmedStage + 1;

                return (
                  <div key={step.level} className={`ladder-step status-${step.status}`}>
                    <div className="ladder-step-head">
                      <span className="ladder-step-title">
                        {step.status === 'CONCLUIDO' ? '✓ ' : `${step.level}. `}
                        {step.organ}
                      </span>
                      <span className="badge badge-demo">{STEP_STATUS_LABEL[step.status]}</span>
                    </div>
                    <p>{step.actionGuidance}</p>
                    <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '8px', fontSize: '12.5px' }}>
                      <a href={step.url} target="_blank" rel="noreferrer">
                        Abrir canal oficial →
                      </a>

                      {canConfirmThisStep && (
                        <button
                          id={`btn-open-checkin-${step.level}`}
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => {
                            setCheckinStage(step.level);
                            setCheckinChannel(step.organ);
                            setCheckinProtocolCode('');
                            setCheckinNote('');
                          }}
                        >
                          Já protocolamos aqui ✓
                        </button>
                      )}
                    </div>

                    {checkinStage === step.level && (
                      <form className="checkin-inline-form" onSubmit={handleProtocolCheckinSubmit}>
                        <div className="field-group">
                          <label htmlFor="checkin-protocol-code">
                            Nº público do protocolo no órgão (opcional — ajuda vizinhos a cobrar o mesmo chamado)
                          </label>
                          <input
                            id="checkin-protocol-code"
                            type="text"
                            className="input"
                            placeholder="Ex.: SP156 #2026-88412 ou Ouvidoria #4510"
                            value={checkinProtocolCode}
                            onChange={(e) => setCheckinProtocolCode(e.target.value)}
                            maxLength={60}
                          />
                        </div>
                        <div className="field-group">
                          <label htmlFor="checkin-note">Onde e como foi protocolado? (sem dados pessoais)</label>
                          <input
                            id="checkin-note"
                            type="text"
                            className="input"
                            placeholder="Ex.: Abrimos pedido hoje no portal 156 / Ouvidoria."
                            value={checkinNote}
                            onChange={(e) => setCheckinNote(e.target.value)}
                            minLength={5}
                            maxLength={300}
                            required
                          />
                        </div>
                        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                          <button
                            id="btn-submit-checkin"
                            type="submit"
                            className="btn btn-primary btn-sm"
                            disabled={savingCheckin}
                          >
                            {savingCheckin ? 'Salvando...' : 'Confirmar protocolo real'}
                          </button>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => setCheckinStage(null)}
                          >
                            Cancelar
                          </button>
                        </div>
                      </form>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          {/* Community Voices */}
          <section className="panel" aria-labelledby="voices-heading">
            <h2 id="voices-heading" className="section-title">
              Vozes de seguidores e moradores ({signal.corroborationCount})
            </h2>

            {signal.corroborations.length === 0 ? (
              <p className="helper-text" style={{ margin: 0 }}>
                Nenhum comentário adicional ainda. Deixe o seu relato curto ao lado!
              </p>
            ) : (
              <ul className="voices-list">
                {signal.corroborations.map((voice) => (
                  <li key={voice.id} className="voice-item">
                    <div className="voice-item-head">
                      <span className="badge badge-active">{SHIFT_LABELS[voice.shiftObserved]}</span>
                      {voice.isSyntheticDemo ? (
                        <span className="badge badge-demo">DEMO</span>
                      ) : (
                        <span className="badge badge-resolved">Seguidor anônimo</span>
                      )}
                      <span className="voice-item-date">
                        {new Date(voice.createdAt).toLocaleString('pt-BR')}
                      </span>
                    </div>
                    <p className="voice-item-note">
                      {voice.contextNote
                        ? `“${voice.contextNote}”`
                        : 'Confirmou anonimamente que a situação continua no local.'}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        {/* Right Column: Waze Validation + Anti-Sabotage Resolution with After Photo + Collapsible Technical Details */}
        <div className="form-stack">
          {signal.status !== 'RESOLVIDO' && (
            <section className="panel">
              <h2 className="section-title">Validação comunitária (Ainda está assim?)</h2>
              {alreadyConfirmed ? (
                <div className="alert-box alert-success" style={{ marginBottom: '10px' }}>
                  ✓ Você já confirmou este ponto ({signal.corroborationCount} confirmações).
                </div>
              ) : (
                <form className="form-stack" onSubmit={handleCorroborate}>
                  <div className="field-group">
                    <label htmlFor="cor-shift">Horário em que você viu</label>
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
                    <label htmlFor="cor-note">Comentário curto (opcional, sem dados pessoais)</label>
                    <input
                      id="cor-note"
                      type="text"
                      className="input"
                      placeholder="Ex.: Passei ontem às 20h e continua igual."
                      value={contextNote}
                      onChange={(e) => setContextNote(e.target.value)}
                      maxLength={300}
                    />
                  </div>

                  <button id="btn-corroborate-submit" type="submit" className="btn btn-primary" disabled={corroborating}>
                    {corroborating ? 'Confirmando...' : `👍 Ainda está assim (${signal.corroborationCount})`}
                  </button>
                </form>
              )}

              <div style={{ marginTop: '12px', paddingTop: '12px', borderTop: '1px solid var(--bg-subtle)' }}>
                {alreadyNormalized ? (
                  <p className="helper-text" style={{ margin: 0 }}>
                    ✓ Você já sinalizou normalização/contestação ({signal.normalizationsCount} registro(s)).
                  </p>
                ) : !showNormalizeForm ? (
                  <button
                    id="btn-toggle-normalize"
                    type="button"
                    className="btn btn-secondary btn-sm"
                    style={{ width: '100%' }}
                    onClick={() => setShowNormalizeForm(true)}
                  >
                    ✅ Já normalizou ou parece boato? ({signal.normalizationsCount})
                  </button>
                ) : (
                  <form className="form-stack" onSubmit={handleNormalizeSubmit}>
                    <div className="field-group">
                      <label htmlFor="norm-reason">O que mudou?</label>
                      <select
                        id="norm-reason"
                        className="select"
                        value={normalizeReason}
                        onChange={(e) =>
                          setNormalizeReason(e.target.value as 'JA_NORMALIZOU' | 'POSSIVEL_BOATO')
                        }
                      >
                        <option value="JA_NORMALIZOU">✅ A situação já normalizou no local</option>
                        <option value="POSSIVEL_BOATO">⚠️ Possível boato / informação desatualizada</option>
                      </select>
                    </div>
                    <div className="field-group">
                      <input
                        id="norm-note"
                        type="text"
                        className="input"
                        placeholder="Observação curta opcional (sem dados pessoais)..."
                        value={normalizeNote}
                        onChange={(e) => setNormalizeNote(e.target.value)}
                        maxLength={300}
                      />
                    </div>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <button id="btn-submit-normalize" type="submit" className="btn btn-secondary btn-sm" disabled={normalizing}>
                        {normalizing ? 'Enviando...' : 'Registrar'}
                      </button>
                      <button type="button" className="btn btn-secondary btn-sm" onClick={() => setShowNormalizeForm(false)}>
                        Cancelar
                      </button>
                    </div>
                  </form>
                )}
              </div>
            </section>
          )}

          {signal.status !== 'RESOLVIDO' && (
            <section className="panel">
              <h2 className="section-title">
                {signal.resolutionConfirmations === 1
                  ? 'Confirmar Conquista do Bairro (falta 1 confirmação!)'
                  : 'O problema foi resolvido?'}
              </h2>
              <p className="helper-text" style={{ margin: '0 0 10px' }}>
                {signal.corroborationCount >= 3
                  ? 'Proteção anti-sabotagem: pontos com 3+ confirmações exigem 2 moradores independentes para fechar como Conquista.'
                  : 'Se o órgão consertou, registre abaixo (com foto opcional do Depois) para virar Conquista na timeline:'}
              </p>
              <form className="form-stack" onSubmit={handleUpdateStatus}>
                <div className="field-group">
                  <select
                    id="status-select"
                    className="select"
                    value={newStatus}
                    onChange={(e) => setNewStatus(e.target.value as SignalStatus)}
                  >
                    <option value="RESOLVIDO">✅ Resolvido (Conquista do Bairro)</option>
                    <option value="ACAO_REGISTRADA">🛠️ Equipe acionada / retorno do órgão</option>
                  </select>
                </div>
                <div className="field-group">
                  <input
                    id="status-note"
                    type="text"
                    className="input"
                    placeholder="Conte rapidamente o que foi feito..."
                    value={publicNote}
                    onChange={(e) => setPublicNote(e.target.value)}
                    minLength={8}
                    maxLength={400}
                    required
                  />
                </div>

                {newStatus === 'RESOLVIDO' && (
                  <div className="evidence-box" style={{ padding: '10px 12px' }}>
                    <div className="field-group">
                      <label htmlFor="after-photo-file">Foto do "Depois" (opcional — EXIF removido)</label>
                      <input
                        id="after-photo-file"
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        className="input"
                        onChange={handleAfterPhotoChange}
                      />
                    </div>
                    {afterImageDataUrl && (
                      <>
                        <img src={afterImageDataUrl} alt="Prévia do depois" className="evidence-preview-img" />
                        <input
                          type="text"
                          className="input"
                          placeholder="Legenda da foto do depois (ex.: Luminárias LED acesas)"
                          value={afterImageCaption}
                          onChange={(e) => setAfterImageCaption(e.target.value)}
                          minLength={5}
                          maxLength={200}
                          required
                        />
                        <label className="checkbox-row">
                          <input
                            type="checkbox"
                            checked={afterImpersonalConfirm}
                            onChange={(e) => setAfterImpersonalConfirm(e.target.checked)}
                            required
                          />
                          <span>Confirmo que a foto mostra apenas espaço público (sem rostos ou placas).</span>
                        </label>
                      </>
                    )}
                  </div>
                )}

                <button id="btn-update-status" type="submit" className="btn btn-success btn-sm" disabled={updatingStatus}>
                  {updatingStatus
                    ? 'Salvando...'
                    : signal.resolutionConfirmations === 1 && newStatus === 'RESOLVIDO'
                      ? 'Confirmar Conquista (2/2)'
                      : 'Registrar novidade'}
                </button>
              </form>
            </section>
          )}

          {/* Clean Collapsible Technical Details */}
          <section className="panel form-stack" style={{ gap: '10px' }}>
            <h2 className="section-title" style={{ margin: 0 }}>
              Mais informações (opcional)
            </h2>

            <details className="tech-details">
              <summary>Por que esse órgão é responsável? (base legal e De/Para)</summary>
              <div style={{ marginTop: '8px', fontSize: '13px', color: 'var(--text-secondary)' }}>
                <p style={{ margin: '0 0 6px' }}>{signal.dePara.competencyExplanation}</p>
                <p style={{ margin: '0 0 6px' }}>
                  <strong>Base legal:</strong> {signal.dePara.legalBasis.join(' · ')}
                </p>
                <p style={{ margin: 0 }}>
                  <strong>Código:</strong> <span className="mono">{signal.dePara.technicalTaxonomyCode}</span> · IBGE{' '}
                  <span className="mono">{signal.ibgeCode}</span> · Protocolo{' '}
                  <span className="mono">{signal.protocolCode}</span>
                </p>
              </div>
            </details>

            <details className="tech-details">
              <summary>
                Força da cobrança ({signal.reliability.score}/100) e dados oficiais ({signal.officialContext.length})
              </summary>
              <div style={{ marginTop: '8px' }}>
                <div className="score-bar-track" aria-hidden="true">
                  <div className="score-bar-fill" style={{ width: `${signal.reliability.score}%` }} />
                </div>
                <ul className="factor-list" style={{ marginBottom: '10px' }}>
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
                {signal.officialContext.map((ind) => (
                  <div key={ind.id} style={{ fontSize: '12.5px', padding: '6px 0', borderTop: '1px solid var(--border-subtle)' }}>
                    <strong>{ind.indicatorName}</strong> ({ind.referenceYear}):{' '}
                    <span style={{ color: 'var(--brand-primary)', fontWeight: 700 }}>
                      {ind.value.toLocaleString('pt-BR')} {ind.unit}
                    </span>{' '}
                    —{' '}
                    <a href={ind.sourceUrl} target="_blank" rel="noreferrer">
                      {ind.sourceTitle}
                    </a>
                  </div>
                ))}
              </div>
            </details>

            {signal.evidence && (
              <details className="tech-details">
                <summary>Integridade da prova (SHA-256 e privacidade)</summary>
                <div style={{ marginTop: '8px' }}>
                  <p className="mono" style={{ wordBreak: 'break-all', fontSize: '11.5px', margin: '0 0 8px' }}>
                    SHA-256: {signal.evidence.sha256}
                  </p>
                  <button
                    id="btn-verify-evidence"
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={handleVerifyEvidence}
                    disabled={verifying}
                  >
                    {verifying ? 'Verificando...' : 'Verificar integridade agora'}
                  </button>
                  {verifyResult?.integrity && (
                    <p
                      className="helper-text"
                      style={{
                        marginTop: '6px',
                        color: verifyResult.integrity.valid ? 'var(--md-success)' : 'var(--md-error)'
                      }}
                    >
                      {verifyResult.integrity.valid
                        ? '✓ Integridade confirmada (sem alterações desde o envio).'
                        : '⚠ Divergência detectada no arquivo.'}
                    </p>
                  )}
                </div>
              </details>
            )}

            <details className="tech-details">
              <summary>Histórico de auditoria ({signal.auditLog.length} registros)</summary>
              <ul className="audit-list" style={{ marginTop: '10px' }}>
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
      </div>

      {dossier && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="dossier-modal-title">
          <div className="modal-card">
            <div className="modal-header">
              <div>
                <h2 id="dossier-modal-title" style={{ margin: 0, fontSize: '18px', fontFamily: 'var(--font-display)' }}>
                  Texto Pronto e Dossiê — {dossier.protocolCode}
                </h2>
                <span className="helper-text">
                  Copie para colar no 156, Ouvidoria, e-mail ou salve em PDF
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

            <div className="modal-tabs" role="tablist" aria-label="Formato do documento">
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
                Versão Técnica (Markdown)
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
                {copiedDossier ? '✓ Copiado!' : 'Copiar texto'}
              </button>
              <button id="btn-print-pdf" type="button" className="btn btn-primary btn-sm" onClick={handlePrintPdf}>
                Imprimir / PDF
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
