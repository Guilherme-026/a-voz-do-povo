import React, { useEffect, useMemo, useState } from 'react';
import {
  AuthorRole,
  CategoryCatalogItem,
  CommunityPortal,
  EnrichedSignal,
  EvidenceType,
  MunicipalityCatalogItem,
  PiiViolation,
  PostType,
  SignalCategory,
  SimilarSignalSummary,
  TimeShift
} from '../types/api';
import { api, ApiClientError } from '../services/api';
import { prepareImageForUpload } from '../utils/imageHelper';

const CUSTOM_MUNICIPALITY_VALUE = '__CUSTOM__';

const BRAZILIAN_UFS = [
  'AC', 'AL', 'AM', 'AP', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA',
  'MG', 'MS', 'MT', 'PA', 'PB', 'PE', 'PI', 'PR', 'RJ', 'RN',
  'RO', 'RR', 'RS', 'SC', 'SE', 'SP', 'TO'
];

interface RegisterSignalFormProps {
  portals: CommunityPortal[];
  initialPortalId?: string;
  municipalities: MunicipalityCatalogItem[];
  categories: CategoryCatalogItem[];
  onCreated: (
    signal: EnrichedSignal,
    similar: Array<{ id: string; protocolCode: string; locationReference: string; corroborationCount: number }>
  ) => void;
  onSelectExisting: (id: string) => void;
  onCancel: () => void;
}

export const RegisterSignalForm: React.FC<RegisterSignalFormProps> = ({
  portals,
  initialPortalId,
  municipalities,
  categories,
  onCreated,
  onSelectExisting,
  onCancel
}) => {
  const defaultMun = municipalities[0];
  const [portalId, setPortalId] = useState(initialPortalId || portals[0]?.id || 'portal-geral-brasil');
  const [authorRole, setAuthorRole] = useState<AuthorRole>('SEGUIDOR_ANONIMO');
  const [postType, setPostType] = useState<PostType>('ALERTA_AGORA');
  const [headline, setHeadline] = useState('');

  const [ibgeCode, setIbgeCode] = useState(defaultMun?.ibgeCode || '3550308');
  const [customCityName, setCustomCityName] = useState('');
  const [customUf, setCustomUf] = useState('SP');
  const [customHasGuard, setCustomHasGuard] = useState(false);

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

  const [similarMatches, setSimilarMatches] = useState<SimilarSignalSummary[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [piiViolations, setPiiViolations] = useState<PiiViolation[]>([]);

  const isCustomCity = ibgeCode === CUSTOM_MUNICIPALITY_VALUE;

  const selectedMunicipality = useMemo(
    () => (isCustomCity ? undefined : municipalities.find((m) => m.ibgeCode === ibgeCode) || defaultMun),
    [municipalities, ibgeCode, defaultMun, isCustomCity]
  );

  const selectedCategoryInfo = useMemo(
    () => categories.find((c) => c.category === category),
    [categories, category]
  );

  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(async () => {
      try {
        if (isCustomCity && customCityName.trim().length < 2) {
          if (active) setSimilarMatches([]);
          return;
        }
        const res = await api.findSimilarSignals({
          ibgeCode: isCustomCity ? undefined : ibgeCode,
          municipalityName: isCustomCity ? customCityName.trim() : undefined,
          zone: zone.trim() || undefined,
          category
        });
        if (active) setSimilarMatches(res.items);
      } catch {
        if (active) setSimilarMatches([]);
      }
    }, 300);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [ibgeCode, isCustomCity, customCityName, zone, category]);

  const handleMunicipalityChange = (nextValue: string) => {
    setIbgeCode(nextValue);
    if (nextValue === CUSTOM_MUNICIPALITY_VALUE) {
      setZone('');
      return;
    }
    const mun = municipalities.find((m) => m.ibgeCode === nextValue);
    if (mun && mun.zones.length > 0) {
      setZone(mun.zones[0]);
    } else {
      setZone('');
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
        `${file.name} (${Math.round(prepared.sizeBytes / 1024)} KB) — dados ocultos de câmera/GPS removidos automaticamente.`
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
        portalId,
        authorRole,
        postType,
        headline: headline.trim() || undefined,
        ibgeCode: isCustomCity ? undefined : ibgeCode,
        customMunicipality: isCustomCity
          ? {
              name: customCityName.trim(),
              uf: customUf,
              hasMunicipalGuard: customHasGuard
            }
          : undefined,
        zone: zone.trim(),
        locationReference: locationReference.trim(),
        category,
        shift,
        description: description.trim(),
        evidence: attachEvidence
          ? {
              type: evidenceType,
              base64DataUrl: evidenceType === 'IMAGEM_AMBIENTE' ? imageDataUrl : undefined,
              publicUrl: evidenceType === 'LINK_PUBLICO' ? publicUrl.trim() : undefined,
              caption: evidenceCaption.trim(),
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
        setErrorMessage('Erro inesperado ao publicar na timeline.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="form-layout">
      <section className="panel" aria-labelledby="register-heading">
        <h2 id="register-heading">Publicar na timeline (100% anônimo)</h2>
        <p className="panel-sub">
          Envie um alerta de rua, transporte ou aviso para um portal da região. Sem cadastro e sem dados pessoais
          (CPF, telefone e placas são bloqueados automaticamente).
        </p>

        {errorMessage && (
          <div className="alert-box alert-danger" role="alert">
            <strong>{piiViolations.length > 0 ? 'Proteção de Privacidade ativa: ' : 'Atenção: '}</strong>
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
              <label htmlFor="reg-portal">Portal / Canal de destino</label>
              <select
                id="reg-portal"
                className="select"
                value={portalId}
                onChange={(e) => setPortalId(e.target.value)}
              >
                {portals.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.handle})
                  </option>
                ))}
              </select>
            </div>

            <div className="field-group">
              <label htmlFor="reg-post-type">Tipo de publicação</label>
              <select
                id="reg-post-type"
                className="select"
                value={postType}
                onChange={(e) => setPostType(e.target.value as PostType)}
              >
                <option value="ALERTA_AGORA">🚨 Alerta Agora (segurança na rua)</option>
                <option value="TRANSPORTE_VIA">🚌 Transporte / Estação / Ponto</option>
                <option value="COBRANCA_BAIRRO">📢 Cobrança no Bairro (luz, escola, praça)</option>
                <option value="NOTICIA_PORTAL">📰 Aviso / Boletim de Portal</option>
              </select>
            </div>
          </div>

          <div className="field-group">
            <label htmlFor="reg-headline">Título curto para a timeline</label>
            <input
              id="reg-headline"
              type="text"
              className="input"
              placeholder="Ex.: Postes apagados na saída da estação Itaquera há duas semanas"
              value={headline}
              onChange={(e) => setHeadline(e.target.value)}
              minLength={5}
              maxLength={140}
              required
            />
          </div>

          <div className="form-grid-2">
            <div className="field-group">
              <label htmlFor="reg-municipality">Cidade</label>
              <select
                id="reg-municipality"
                className="select"
                value={ibgeCode}
                onChange={(e) => handleMunicipalityChange(e.target.value)}
                required
              >
                {municipalities.map((m) => (
                  <option key={m.ibgeCode} value={m.ibgeCode}>
                    {m.name}/{m.uf}
                  </option>
                ))}
                <option value={CUSTOM_MUNICIPALITY_VALUE}>+ Outro município do Brasil (qualquer cidade)</option>
              </select>
            </div>

            <div className="field-group">
              <label htmlFor="reg-zone">Bairro ou região (digite livremente)</label>
              <input
                id="reg-zone"
                type="text"
                list="zone-suggestions"
                className="input"
                placeholder="Ex.: Cidade Tiradentes, Capão Redondo, Centro..."
                value={zone}
                onChange={(e) => setZone(e.target.value)}
                minLength={2}
                maxLength={120}
                required
              />
              {!isCustomCity && selectedMunicipality && (
                <datalist id="zone-suggestions">
                  {selectedMunicipality.zones.map((z) => (
                    <option key={z} value={z} />
                  ))}
                </datalist>
              )}
            </div>
          </div>

          {isCustomCity && (
            <div className="custom-city-box">
              <div className="form-grid-2">
                <div className="field-group">
                  <label htmlFor="reg-custom-city">Nome do município</label>
                  <input
                    id="reg-custom-city"
                    type="text"
                    className="input"
                    placeholder="Ex.: Ouro Preto, Cotia, Caruaru..."
                    value={customCityName}
                    onChange={(e) => setCustomCityName(e.target.value)}
                    minLength={2}
                    maxLength={100}
                    required
                  />
                </div>
                <div className="field-group">
                  <label htmlFor="reg-custom-uf">Estado (UF)</label>
                  <select
                    id="reg-custom-uf"
                    className="select"
                    value={customUf}
                    onChange={(e) => setCustomUf(e.target.value)}
                    required
                  >
                    {BRAZILIAN_UFS.map((uf) => (
                      <option key={uf} value={uf}>
                        {uf}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <label className="checkbox-row" htmlFor="reg-custom-guard">
                <input
                  id="reg-custom-guard"
                  type="checkbox"
                  checked={customHasGuard}
                  onChange={(e) => setCustomHasGuard(e.target.checked)}
                />
                <span>
                  <strong>Minha cidade tem Guarda Municipal</strong>{' '}
                  <span className="helper-text">(Se não tiver, ajustamos direto para Prefeitura + PM do estado.)</span>
                </span>
              </label>
            </div>
          )}

          <div className="form-grid-2">
            <div className="field-group">
              <label htmlFor="reg-category">Tema para identificar quem cobrar</label>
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
              <label htmlFor="reg-shift">Horário mais crítico</label>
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
                <option value="RECORRENTE">O dia todo / recorrente</option>
              </select>
            </div>
          </div>

          {similarMatches.length > 0 && (
            <div className="similar-alert-card" role="region" aria-label="Publicações parecidas já abertas">
              <div className="similar-alert-title">
                Já existem {similarMatches.length} post(s) parecido(s) nesta cidade!
              </div>
              <p className="similar-alert-sub">
                Você pode apoiar um post existente em vez de duplicar:
              </p>
              <ul className="similar-list">
                {similarMatches.map((sim) => (
                  <li key={sim.id} className="similar-list-item">
                    <div>
                      <strong>{sim.zone}</strong> · {sim.locationReference} ({sim.corroborationCount} confirmações)
                    </div>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => onSelectExisting(sim.id)}
                    >
                      Abrir e apoiar →
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="field-group">
            <label htmlFor="reg-location-ref">Ponto de referência público (sem nº de casa)</label>
            <input
              id="reg-location-ref"
              type="text"
              className="input"
              placeholder="Ex.: Passarela da estação, esquina da escola pública ou ponto de ônibus"
              value={locationReference}
              onChange={(e) => setLocationReference(e.target.value)}
              minLength={5}
              maxLength={180}
              required
            />
          </div>

          <div className="field-group">
            <label htmlFor="reg-description">O que está acontecendo?</label>
            <textarea
              id="reg-description"
              className="textarea"
              placeholder="Conte em poucas linhas para os moradores e para o portal. Não coloque nomes, CPF, telefone ou placas."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              minLength={15}
              maxLength={800}
              required
            />
          </div>

          <div className="field-group">
            <label htmlFor="reg-author-role">Publicando como</label>
            <select
              id="reg-author-role"
              className="select"
              value={authorRole}
              onChange={(e) => setAuthorRole(e.target.value as AuthorRole)}
            >
              <option value="SEGUIDOR_ANONIMO">Seguidor / Morador anônimo</option>
              <option value="PORTAL_COMUNITARIO">Editor de Portal / Página Comunitária</option>
            </select>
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
                <strong>Anexar foto do local ou link (opcional)</strong> — removemos EXIF/GPS automaticamente.
              </span>
            </label>

            {attachEvidence && (
              <>
                <div className="field-group">
                  <label htmlFor="reg-evidence-type">Tipo de anexo</label>
                  <select
                    id="reg-evidence-type"
                    className="select"
                    value={evidenceType}
                    onChange={(e) => setEvidenceType(e.target.value as EvidenceType)}
                  >
                    <option value="IMAGEM_AMBIENTE">Foto do espaço público (JPEG, PNG ou WebP)</option>
                    <option value="LINK_PUBLICO">Link público HTTPS (notícia ou página oficial)</option>
                  </select>
                </div>

                {evidenceType === 'IMAGEM_AMBIENTE' ? (
                  <div className="field-group">
                    <label htmlFor="reg-evidence-file">Escolher foto (até 250 KB)</label>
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
                      <img src={imageDataUrl} alt="Prévia da foto do local" className="evidence-preview-img" />
                    )}
                  </div>
                ) : (
                  <div className="field-group">
                    <label htmlFor="reg-evidence-url">Link público (HTTPS)</label>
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
                  <label htmlFor="reg-evidence-caption">Legenda curta</label>
                  <input
                    id="reg-evidence-caption"
                    type="text"
                    className="input"
                    placeholder="Ex.: Três postes apagados na saída da estação"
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
                    Confirmo que a imagem mostra <strong>apenas o espaço público</strong>, sem rostos, placas ou
                    números de residências.
                  </span>
                </label>
              </>
            )}
          </div>

          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            <button id="btn-submit-signal" type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Publicando...' : 'Publicar na timeline'}
            </button>
            <button id="btn-cancel-register" type="button" className="btn btn-secondary" onClick={onCancel}>
              Cancelar
            </button>
          </div>
        </form>
      </section>

      <aside className="panel" aria-label="Quem cobrar por este assunto">
        <h2>Quem resolve isso?</h2>
        {selectedCategoryInfo && (
          <div className="form-stack">
            <div>
              <span className={`badge badge-sphere-${selectedCategoryInfo.primarySphere.toLowerCase()}`}>
                {selectedCategoryInfo.primarySphere === 'MUNICIPIO'
                  ? 'Prefeitura / Município'
                  : selectedCategoryInfo.primarySphere === 'ESTADO'
                    ? 'Governo do Estado (PM / PC)'
                    : 'Prefeitura + Estado'}
              </span>
            </div>
            <p style={{ margin: 0, fontSize: '14px', color: 'var(--text-secondary)' }}>
              {selectedCategoryInfo.competencyExplanation}
            </p>
            <div className="reminder-strip reminder-none">
              📌 Lembrete sugerido: após alguém protocolar no 1º órgão, avisamos para cobrar o próximo se passar de{' '}
              <strong>{selectedCategoryInfo.defaultSlaDays} dias</strong> sem resposta.
            </div>
            <details className="tech-details">
              <summary>Ver detalhes legais e classificação técnica</summary>
              <p className="helper-text" style={{ margin: '8px 0 4px' }}>
                <strong>Base legal:</strong> {selectedCategoryInfo.legalBasis.join(' · ')}
              </p>
              <p className="helper-text" style={{ margin: 0 }}>
                <strong>Código:</strong> <span className="mono">{selectedCategoryInfo.technicalTaxonomyCode}</span> —{' '}
                {selectedCategoryInfo.technicalTaxonomyLabel}
              </p>
            </details>
          </div>
        )}
      </aside>
    </div>
  );
};
