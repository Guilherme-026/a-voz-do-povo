import React from 'react';
import { CategoryCatalogItem, MunicipalityCatalogItem, OfficialIndicator } from '../types/api';

interface OfficialDataGuideProps {
  indicators: OfficialIndicator[];
  categories: CategoryCatalogItem[];
  municipalities: MunicipalityCatalogItem[];
  selectedIbge: string;
  onChangeIbge: (ibgeCode: string) => void;
  methodologicalNote: string;
}

export const OfficialDataGuide: React.FC<OfficialDataGuideProps> = ({
  indicators,
  categories,
  municipalities,
  selectedIbge,
  onChangeIbge,
  methodologicalNote
}) => {
  return (
    <div>
      <section className="panel" style={{ marginBottom: '22px' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: '14px', alignItems: 'flex-end' }}>
          <div>
            <h2>Indicadores Públicos Oficiais (Sem Dados Pessoais)</h2>
            <p className="panel-sub" style={{ marginBottom: 0 }}>
              Base agregada consultada em fontes institucionais verificadas (20º Anuário FBSP 2026, IBGE MUNIC
              2023, MJSP CidadeSusp e Policy Brief FGV).
            </p>
          </div>
          <div className="field-group" style={{ minWidth: '240px' }}>
            <label htmlFor="ind-municipality-select">Filtrar contexto por município (IBGE)</label>
            <select
              id="ind-municipality-select"
              className="select"
              value={selectedIbge}
              onChange={(e) => onChangeIbge(e.target.value)}
            >
              <option value="">Todos os territórios</option>
              {municipalities.map((m) => (
                <option key={m.ibgeCode} value={m.ibgeCode}>
                  {m.name}/{m.uf} (IBGE {m.ibgeCode})
                </option>
              ))}
            </select>
          </div>
        </div>
        {methodologicalNote && (
          <div className="data-notice" style={{ marginTop: '14px', marginBottom: 0 }}>
            <span>
              <strong>Nota metodológica:</strong> {methodologicalNote}
            </span>
          </div>
        )}
      </section>

      <section className="indicators-grid" aria-label="Cartões de indicadores públicos oficiais">
        {indicators.map((ind) => (
          <article key={ind.id} className="indicator-card">
            <div className="badge-row">
              <span className="badge badge-official">ESCOPO: {ind.scope}</span>
              <span className="badge badge-demo">Ano ref.: {ind.referenceYear}</span>
            </div>
            <strong style={{ fontSize: '15px' }}>{ind.indicatorName}</strong>
            <div>
              <div className="indicator-value">{ind.value.toLocaleString('pt-BR')}</div>
              <div className="indicator-unit">{ind.unit}</div>
            </div>
            <p style={{ margin: 0, fontSize: '13px', color: 'var(--text-secondary)' }}>
              <strong>Território:</strong> {ind.territoryName}
            </p>
            <p className="helper-text" style={{ margin: 0 }}>
              {ind.methodologicalNote}
            </p>
            <div style={{ marginTop: 'auto', paddingTop: '8px', borderTop: '1px solid var(--bg-subtle)', fontSize: '12.5px' }}>
              <a href={ind.sourceUrl} target="_blank" rel="noreferrer">
                {ind.sourceTitle} →
              </a>
              <div className="helper-text">Consultado em {ind.consultedAt}</div>
            </div>
          </article>
        ))}
      </section>

      <section className="panel" aria-labelledby="bureaucracy-guide-heading">
        <h2 id="bureaucracy-guide-heading">Mapa da Burocracia: Quem Cobrar em Cada Situação?</h2>
        <p className="panel-sub">
          No Brasil, União, Estados e Municípios são entes autônomos sem hierarquia entre si (CF/1988, Art. 18 e
          Art. 144). Veja a matriz De/Para usada pelo sistema para evitar o jogo de empurra:
        </p>

        <div className="signals-grid">
          {categories.map((cat) => (
            <article key={cat.category} className="signal-card">
              <div className="badge-row">
                <span className="mono">{cat.technicalTaxonomyCode}</span>
                <span className={`badge badge-sphere-${cat.primarySphere.toLowerCase()}`}>
                  Esfera: {cat.primarySphere}
                </span>
                <span className="badge badge-demo">SLA 1º nível: {cat.defaultSlaDays}d</span>
              </div>
              <h3 className="signal-title">{cat.categoryLabel}</h3>
              <p style={{ margin: 0, fontSize: '13.5px', color: 'var(--text-primary)' }}>
                {cat.competencyExplanation}
              </p>
              <p style={{ margin: 0, fontSize: '13px', color: 'var(--text-secondary)' }}>
                <strong>Onde ocorre a perda de dados:</strong> {cat.bureaucracyGapNote}
              </p>
              <div className="helper-text" style={{ marginTop: 'auto' }}>
                <strong>Base legal:</strong> {cat.legalBasis.join(' · ')}
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
};
