import React, { useMemo, useState } from 'react';
import {
  CategoryCatalogItem,
  EnrichedSignal,
  EvidenceType,
  MunicipalityCatalogItem,
  PiiViolation,
  SignalCategory,
  TimeShift
} from '../types/api';
import { api, ApiClientError } from '../services/api';
import { prepareImageForUpload } from '../utils/imageHelper';

interface RegisterSignalFormProps {
  municipalities: MunicipalityCatalogItem[];
  categories: CategoryCatalogItem[];
  onCreated: (
    signal: EnrichedSignal,
    similar: Array<{ id: string; protocolCode: string; locationReference: string; corroborationCount: number }>
  ) => void;
  onCancel: () => void;
}

export const RegisterSignalForm: React.FC<RegisterSignalFormProps> = ({
  municipalities,
  categories,
  onCreated,
  onCancel
}) => {
  const defaultMun = municipalities[0];
  const [ibgeCode, setIbgeCode] = useState(defaultMun?.ibgeCode || '3550308');
  const [zone, setZone] = useState(defaultMun?.zones[0] || '');
  const [locationReference, setLocationReference] = useState('');
  const [category, setCategory] = useState<SignalCategory>('ILUMINACAO_PUBLICA');
  const [shift, setShift] = useState<TimeShift>('NOITE');
  const [description, setDescription] = useState('');

  const [attachEvidence, setAttachEvidence] = useState(false);
  const [evidenceType, setEvidenceType] = useState<EvidenceType>('IMAGEM_AMBIENTE');
  const [imageDataUrl, setImageDataUrl] = useState('');
  const [imageInfo, setImageInfo] = useState('');
  const [publicUrl, setPublicUrl] = useState('');
  const [evidenceCaption, setEvidenceCaption] = useState('');
  const [impersonalConfirmation, setImpersonalConfirmation] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [piiViolations, setPiiViolations] = useState<PiiViolation[]>([]);

  const selectedMunicipality = useMemo(
    () => municipalities.find((m) => m.ibgeCode === ibgeCode) || defaultMun,
    [municipalities, ibgeCode, defaultMun]
  );

  const selectedCategoryInfo = useMemo(
    () => categories.find((c) => c.category === category),
    [categories, category]
  );

  const handleMunicipalityChange = (nextIbge: string) => {
    setIbgeCode(nextIbge);
    const mun = municipalities.find((m) => m.ibgeCode === nextIbge);
    if (mun && mun.zones.length > 0) {
      setZone(mun.zones[0]);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setErrorMessage(null);
    const file = e.target.files?.[0];
    if (!file) {
      setImageDataUrl('');
      setImageInfo('');
      return;
    }

    try {
      const prepared = await prepareImageForUpload(file);
      setImageDataUrl(prepared.dataUrl);
      setImageInfo(
        `${file.name} (${Math.round(prepared.sizeBytes / 1024)} KB${prepared.wasCompressed ? ', ajustada para envio leve' : ''}) — metadados EXIF/GPS serão removidos no servidor.`
      );
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Não foi possível preparar a imagem.');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMessage(null);
    setPiiViolations([]);

    try {
      const response = await api.createSignal({
        ibgeCode,
        zone,
        locationReference,
        category,
        shift,
        description,
        evidence: attachEvidence
          ? {
              type: evidenceType,
              base64DataUrl: evidenceType === 'IMAGEM_AMBIENTE' ? imageDataUrl : undefined,
              publicUrl: evidenceType === 'LINK_PUBLICO' ? publicUrl : undefined,
              caption: evidenceCaption,
              impersonalConfirmation
            }
          : undefined
      });

      onCreated(response.signal, response.similarActiveSignals);
    } catch (err) {
      if (err instanceof ApiClientError) {
        setErrorMessage(err.message);
        if (err.violations && err.violations.length > 0) {
          setPiiViolations(err.violations);
        } else if (err.details && err.details.length > 0) {
          setErrorMessage(`${err.message} (${err.details.map((d) => d.message).join(' ')})`);
        }
      } else {
        setErrorMessage('Erro inesperado ao registrar o sinal territorial.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="form-layout">
      <section className="panel" aria-labelledby="register-heading">
        <h2 id="register-heading">Registrar sinal territorial anônimo</h2>
        <p className="panel-sub">
          Sem login, sem nome, sem CPF e sem endereço residencial. Descreva apenas a condição do espaço
          público para que o sistema faça o De/Para de competência e inicie a régua de cobrança.
        </p>

        {errorMessage && (
          <div className="alert-box alert-danger" role="alert">
            <strong>{piiViolations.length > 0 ? 'Proteção de Privacidade (PII Guardrail — HTTP 422): ' : 'Atenção: '}</strong>
            {errorMessage}
            {piiViolations.length > 0 && (
              <ul style={{ margin: '8px 0 0', paddingLeft: '18px' }}>
                {piiViolations.map((v, idx) => (
                  <li key={`${v.field}-${v.type}-${idx}`}>
                    <strong>{v.type}:</strong> {v.message}
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        <form className="form-stack" onSubmit={handleSubmit}>
          <div className="form-grid-2">
            <div className="field-group">
              <label htmlFor="reg-municipality">Município (código IBGE)</label>
              <select
                id="reg-municipality"
                className="select"
                value={ibgeCode}
                onChange={(e) => handleMunicipalityChange(e.target.value)}
                required
              >
                {municipalities.map((m) => (
                  <option key={m.ibgeCode} value={m.ibgeCode}>
                    {m.name}/{m.uf} (IBGE {m.ibgeCode})
                  </option>
                ))}
              </select>
            </div>

            <div className="field-group">
              <label htmlFor="reg-zone">Zona / Bairro</label>
              <select
                id="reg-zone"
                className="select"
                value={zone}
                onChange={(e) => setZone(e.target.value)}
                required
              >
                {(selectedMunicipality?.zones || []).map((z) => (
                  <option key={z} value={z}>
                    {z}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="form-grid-2">
            <div className="field-group">
              <label htmlFor="reg-category">Tipo de condição territorial</label>
              <select
                id="reg-category"
                className="select"
                value={category}
                onChange={(e) => setCategory(e.target.value as SignalCategory)}
                required
              >
                {categories.map((c) => (
                  <option key={c.category} value={c.category}>
                    {c.categoryLabel}
                  </option>
                ))}
              </select>
            </div>

            <div className="field-group">
              <label htmlFor="reg-shift">Turno mais crítico</label>
              <select
                id="reg-shift"
                className="select"
                value={shift}
                onChange={(e) => setShift(e.target.value as TimeShift)}
                required
              >
                <option value="NOITE">Noite (18h – 23h)</option>
                <option value="MADRUGADA">Madrugada (00h – 06h)</option>
                <option value="MANHA">Manhã (06h – 12h)</option>
                <option value="TARDE">Tarde (12h – 18h)</option>
                <option value="RECORRENTE">Recorrente ao longo do dia</option>
              </select>
            </div>
          </div>

          <div className="field-group">
            <label htmlFor="reg-location-ref">Referência de espaço público (sem número de casa)</label>
            <input
              id="reg-location-ref"
              type="text"
              className="input"
              placeholder="Ex.: Passarela de acesso à estação, entorno da escola pública ou parada de ônibus da avenida"
              value={locationReference}
              onChange={(e) => setLocationReference(e.target.value)}
              minLength={5}
              maxLength={180}
              required
            />
          </div>

          <div className="field-group">
            <label htmlFor="reg-description">Descrição objetiva da situação no local</label>
            <textarea
              id="reg-description"
              className="textarea"
              placeholder="Descreva o problema urbano ou de segurança preventiva observado. Não informe nomes, CPF, telefones, placas ou números de residências."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              minLength={15}
              maxLength={800}
              required
            />
            <span className="helper-text">
              Dica para avaliação: tente incluir um CPF fictício (ex.: 123.456.789-00) para testar o bloqueio
              automático do PII Guardrail (HTTP 422).
            </span>
          </div>

          <div className="evidence-box">
            <label className="checkbox-row" htmlFor="reg-attach-evidence">
              <input
                id="reg-attach-evidence"
                type="checkbox"
                checked={attachEvidence}
                onChange={(e) => setAttachEvidence(e.target.checked)}
              />
              <span>
                <strong>Anexar prova concreta opcional</strong> (foto do espaço público com remoção automática de
                EXIF/GPS + selo SHA-256, ou link de referência pública)
              </span>
            </label>

            {attachEvidence && (
              <>
                <div className="field-group">
                  <label htmlFor="reg-evidence-type">Formato da prova concreta</label>
                  <select
                    id="reg-evidence-type"
                    className="select"
                    value={evidenceType}
                    onChange={(e) => setEvidenceType(e.target.value as EvidenceType)}
                  >
                    <option value="IMAGEM_AMBIENTE">Foto do ambiente / infraestrutura (JPEG, PNG ou WebP)</option>
                    <option value="LINK_PUBLICO">Link público HTTPS (notícia local ou página oficial)</option>
                  </select>
                </div>

                {evidenceType === 'IMAGEM_AMBIENTE' ? (
                  <div className="field-group">
                    <label htmlFor="reg-evidence-file">Selecionar imagem do ambiente (até 250 KB)</label>
                    <input
                      id="reg-evidence-file"
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="input"
                      onChange={handleFileChange}
                      required
                    />
                    {imageInfo && <span className="helper-text">{imageInfo}</span>}
                    {imageDataUrl && (
                      <img src={imageDataUrl} alt="Pré-visualização da evidência ambiental" className="evidence-preview-img" />
                    )}
                  </div>
                ) : (
                  <div className="field-group">
                    <label htmlFor="reg-evidence-url">Link público HTTPS</label>
                    <input
                      id="reg-evidence-url"
                      type="url"
                      className="input"
                      placeholder="https://..."
                      value={publicUrl}
                      onChange={(e) => setPublicUrl(e.target.value)}
                      required
                    />
                  </div>
                )}

                <div className="field-group">
                  <label htmlFor="reg-evidence-caption">Legenda da evidência</label>
                  <input
                    id="reg-evidence-caption"
                    type="text"
                    className="input"
                    placeholder="Ex.: Luminárias apagadas no corredor de pedestres próximo à parada"
                    value={evidenceCaption}
                    onChange={(e) => setEvidenceCaption(e.target.value)}
                    minLength={5}
                    maxLength={200}
                    required
                  />
                </div>

                <label className="checkbox-row" htmlFor="reg-impersonal-confirm">
                  <input
                    id="reg-impersonal-confirm"
                    type="checkbox"
                    checked={impersonalConfirmation}
                    onChange={(e) => setImpersonalConfirmation(e.target.checked)}
                    required
                  />
                  <span>
                    Confirmo que esta evidência mostra <strong>apenas espaço público/infraestrutura</strong>, sem
                    rostos de pessoas, placas de veículos ou números de residências.
                  </span>
                </label>
              </>
            )}
          </div>

          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            <button id="btn-submit-signal" type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Validando privacidade e classificando...' : 'Classificar De/Para e publicar sinal'}
            </button>
            <button id="btn-cancel-register" type="button" className="btn btn-secondary" onClick={onCancel}>
              Voltar ao mural
            </button>
          </div>
        </form>
      </section>

      <aside className="panel" aria-label="Prévia da tradução burocrática De/Para">
        <h2>Prévia do De/Para Institucional</h2>
        <p className="panel-sub">
          Antes mesmo de enviar, veja como a burocracia divide a responsabilidade para a categoria escolhida:
        </p>

        {selectedCategoryInfo ? (
          <dl className="kv-list">
            <div className="kv-item">
              <dt>Taxonomia técnica</dt>
              <dd>
                <span className="mono">{selectedCategoryInfo.technicalTaxonomyCode}</span> —{' '}
                {selectedCategoryInfo.technicalTaxonomyLabel}
              </dd>
            </div>
            <div className="kv-item">
              <dt>Esfera primária responsável</dt>
              <dd>
                <span className={`badge badge-sphere-${selectedCategoryInfo.primarySphere.toLowerCase()}`}>
                  {selectedCategoryInfo.primarySphere}
                </span>
              </dd>
            </div>
            <div className="kv-item">
              <dt>Prazo de referência (1º nível)</dt>
              <dd>{selectedCategoryInfo.defaultSlaDays} dias corridos antes de liberar escalonamento</dd>
            </div>
            <div className="kv-item">
              <dt>Por que este órgão responde</dt>
              <dd>{selectedCategoryInfo.competencyExplanation}</dd>
            </div>
            <div className="kv-item">
              <dt>Onde a informação costuma se perder</dt>
              <dd>{selectedCategoryInfo.bureaucracyGapNote}</dd>
            </div>
            <div className="kv-item">
              <dt>Base legal</dt>
              <dd>{selectedCategoryInfo.legalBasis.join(' · ')}</dd>
            </div>
          </dl>
        ) : null}
      </aside>
    </div>
  );
};
