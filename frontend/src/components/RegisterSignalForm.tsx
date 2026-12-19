import React, { useEffect, useMemo, useState } from 'react';
import {
  CategoryCatalogItem,
  EnrichedSignal,
  EvidenceType,
  MunicipalityCatalogItem,
  PiiViolation,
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
  municipalities,
  categories,
  onCreated,
  onSelectExisting,
  onCancel
}) => {
  const defaultMun = municipalities[0];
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

  // Busca prévia de pontos semelhantes antes do envio para concentrar força coletiva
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
        `${file.name} (${Math.round(prepared.sizeBytes / 1024)} KB${prepared.wasCompressed ? ', ajustada para envio leve' : ''}) — metadados de câmera e localização (EXIF/GPS) serão removidos automaticamente.`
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
        setErrorMessage('Erro inesperado ao registrar o ponto.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="form-layout">
      <section className="panel" aria-labelledby="register-heading">
        <h2 id="register-heading">Relatar problema no seu bairro (100% anônimo)</h2>
        <p className="panel-sub">
          Sem cadastro, sem nome, sem CPF e sem número de casa. Conte o que está acontecendo no espaço público
          para descobrir qual órgão deve resolver e gerar sua cobrança pronta.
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
                <option value={CUSTOM_MUNICIPALITY_VALUE}>
                  + Outro município do Brasil (qualquer cidade)
                </option>
              </select>
            </div>

            <div className="field-group">
              <label htmlFor="reg-zone">Bairro ou região (escolha ou digite o seu)</label>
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
              <span className="helper-text">
                Você pode digitar livremente o nome exato do seu bairro ou comunidade.
              </span>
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
                    placeholder="Ex.: Ouro Preto, Cotia, Caruaru, Londrina..."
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
                  <strong>Minha cidade possui Guarda Municipal</strong>{' '}
                  <span className="helper-text">
                    (Se não tiver ou não souber, deixe desmarcado: ajustamos o roteiro direto para Prefeitura + Polícia Militar do estado.)
                  </span>
                </span>
              </label>
            </div>
          )}

          <div className="form-grid-2">
            <div className="field-group">
              <label htmlFor="reg-category">Qual é o problema no local?</label>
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
            <div className="similar-alert-card" role="region" aria-label="Pontos semelhantes já abertos">
              <div className="similar-alert-title">
                Já existem {similarMatches.length} ponto(s) parecido(s) em aberto nesta cidade!
              </div>
              <p className="similar-alert-sub">
                Em vez de dividir forças em relatos separados, você pode abrir um ponto abaixo e clicar em{' '}
                <strong>“Também passo por isso”</strong> para aumentar o peso da cobrança coletiva:
              </p>
              <ul className="similar-list">
                {similarMatches.map((sim) => (
                  <li key={sim.id} className="similar-list-item">
                    <div>
                      <span className="mono" style={{ fontWeight: 700 }}>
                        {sim.protocolCode}
                      </span>{' '}
                      · <strong>{sim.zone}</strong>
                      <div className="helper-text" style={{ color: 'var(--text-secondary)' }}>
                        {sim.locationReference} ({sim.corroborationCount} confirmação(ões))
                      </div>
                    </div>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => onSelectExisting(sim.id)}
                    >
                      Apoiar este ponto →
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="field-group">
            <label htmlFor="reg-location-ref">Onde fica o problema? (ponto público de referência, sem nº de casa)</label>
            <input
              id="reg-location-ref"
              type="text"
              className="input"
              placeholder="Ex.: Passarela da estação, esquina da escola pública ou parada de ônibus da avenida"
              value={locationReference}
              onChange={(e) => setLocationReference(e.target.value)}
              minLength={5}
              maxLength={180}
              required
            />
          </div>

          <div className="field-group">
            <label htmlFor="reg-description">Conte o que está acontecendo</label>
            <textarea
              id="reg-description"
              className="textarea"
              placeholder="Descreva a situação observada na rua ou espaço público. Não coloque nomes, CPF, telefones, placas ou números de casas."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              minLength={15}
              maxLength={800}
              required
            />
            <span className="helper-text">
              Proteção automática de privacidade ativa: dados pessoais como CPF, telefone, e-mail ou placa são
              bloqueados antes da publicação.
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
                <strong>Anexar foto ou link como prova concreta (opcional)</strong> — removemos automaticamente
                dados ocultos de câmera/GPS da foto e geramos um selo de integridade.
              </span>
            </label>

            {attachEvidence && (
              <>
                <div className="field-group">
                  <label htmlFor="reg-evidence-type">Tipo de prova</label>
                  <select
                    id="reg-evidence-type"
                    className="select"
                    value={evidenceType}
                    onChange={(e) => setEvidenceType(e.target.value as EvidenceType)}
                  >
                    <option value="IMAGEM_AMBIENTE">Foto do local / estrutura pública (JPEG, PNG ou WebP)</option>
                    <option value="LINK_PUBLICO">Link público de notícia local ou página oficial (HTTPS)</option>
                  </select>
                </div>

                {evidenceType === 'IMAGEM_AMBIENTE' ? (
                  <div className="field-group">
                    <label htmlFor="reg-evidence-file">Escolher foto do ambiente (até 250 KB)</label>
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
                      <img src={imageDataUrl} alt="Pré-visualização da foto do local" className="evidence-preview-img" />
                    )}
                  </div>
                ) : (
                  <div className="field-group">
                    <label htmlFor="reg-evidence-url">Endereço do link público (HTTPS)</label>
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
                  <label htmlFor="reg-evidence-caption">O que a foto ou link mostra?</label>
                  <input
                    id="reg-evidence-caption"
                    type="text"
                    className="input"
                    placeholder="Ex.: Três postes apagados na calçada próxima ao ponto de ônibus"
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
                    Confirmo que esta imagem mostra <strong>apenas o espaço público</strong>, sem rostos de pessoas,
                    placas de carros ou números de residências.
                  </span>
                </label>
              </>
            )}
          </div>

          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            <button id="btn-submit-signal" type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Verificando privacidade e publicando...' : 'Descobrir quem cobrar e publicar'}
            </button>
            <button id="btn-cancel-register" type="button" className="btn btn-secondary" onClick={onCancel}>
              Voltar ao mural
            </button>
          </div>
        </form>
      </section>

      <aside className="panel" aria-label="Quem é responsável por este problema">
        <h2>Quem é responsável por isso?</h2>
        <p className="panel-sub">
          Antes mesmo de publicar, veja quem a lei obriga a resolver o problema escolhido e em quanto tempo você
          pode cobrar o próximo órgão:
        </p>

        {selectedCategoryInfo ? (
          <dl className="kv-list">
            <div className="kv-item">
              <dt>Quem responde primeiro</dt>
              <dd>
                <span className={`badge badge-sphere-${selectedCategoryInfo.primarySphere.toLowerCase()}`}>
                  {selectedCategoryInfo.primarySphere === 'MUNICIPIO'
                    ? 'Prefeitura / Município'
                    : selectedCategoryInfo.primarySphere === 'ESTADO'
                      ? 'Governo do Estado (PM / PC)'
                      : 'Prefeitura + Governo do Estado'}
                </span>
              </dd>
            </div>
            <div className="kv-item">
              <dt>Prazo para cobrar o próximo nível</dt>
              <dd>Se não houver resposta em <strong>{selectedCategoryInfo.defaultSlaDays} dias</strong>, liberamos o próximo degrau (Ouvidoria, CONSEG ou Ministério Público).</dd>
            </div>
            <div className="kv-item">
              <dt>Por que esse órgão deve agir</dt>
              <dd>{selectedCategoryInfo.competencyExplanation}</dd>
            </div>
            <div className="kv-item">
              <dt>Onde o pedido costuma travar</dt>
              <dd>{selectedCategoryInfo.bureaucracyGapNote}</dd>
            </div>
            <div className="kv-item">
              <dt>Base legal</dt>
              <dd>{selectedCategoryInfo.legalBasis.join(' · ')}</dd>
            </div>
          </dl>
        ) : null}

        {selectedCategoryInfo && (
          <details className="tech-details" style={{ marginTop: '14px' }}>
            <summary>Ver classificação técnica padronizada (De/Para)</summary>
            <p className="helper-text" style={{ margin: '8px 0 0' }}>
              Código <span className="mono">{selectedCategoryInfo.technicalTaxonomyCode}</span> —{' '}
              {selectedCategoryInfo.technicalTaxonomyLabel}
            </p>
          </details>
        )}
      </aside>
    </div>
  );
};
