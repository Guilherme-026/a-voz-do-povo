import React from 'react';

interface EmergencyModalProps {
  onClose: () => void;
}

export const EmergencyModal: React.FC<EmergencyModalProps> = ({ onClose }) => {
  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="emergency-modal-title">
      <div className="modal-card" style={{ maxWidth: '560px' }}>
        <div className="modal-header" style={{ background: '#fef2f2' }}>
          <div>
            <h2 id="emergency-modal-title" style={{ margin: 0, fontSize: '18px', color: '#991b1b', fontFamily: 'var(--font-display)' }}>
              Ajuda Imediata — Canais Oficiais de Emergência
            </h2>
            <span className="helper-text" style={{ color: '#7f1d1d' }}>
              Se algo está acontecendo agora ou há risco imediato, acione diretamente os órgãos oficiais:
            </span>
          </div>
          <button id="btn-close-emergency" type="button" className="btn btn-secondary btn-sm" onClick={onClose}>
            Fechar
          </button>
        </div>

        <div className="modal-body">
          <div className="emergency-grid">
            <a href="tel:190" className="emergency-card urgent">
              <strong>190</strong>
              <span>Polícia Militar</span>
              <small>Crime em andamento ou emergência na rua</small>
            </a>
            <a href="tel:180" className="emergency-card">
              <strong>180</strong>
              <span>Central da Mulher</span>
              <small>Violência doméstica e orientação 24h (sigiloso)</small>
            </a>
            <a href="tel:181" className="emergency-card">
              <strong>181</strong>
              <span>Disque-Denúncia</span>
              <small>Denúncia criminal 100% anônima por telefone</small>
            </a>
            <a href="tel:192" className="emergency-card">
              <strong>192</strong>
              <span>SAMU</span>
              <small>Emergência médica e socorro imediato</small>
            </a>
            <a href="tel:193" className="emergency-card">
              <strong>193</strong>
              <span>Bombeiros</span>
              <small>Incêndio, resgate, queda de árvore ou risco</small>
            </a>
            <a href="tel:100" className="emergency-card">
              <strong>100</strong>
              <span>Direitos Humanos</span>
              <small>Crianças, idosos e violações graves</small>
            </a>
          </div>

          <div className="emergency-links">
            <strong style={{ display: 'block', marginBottom: '6px', fontSize: '13.5px' }}>
              Registrar Boletim de Ocorrência pela internet:
            </strong>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              <a
                href="https://www.delegaciaeletronica.policiacivil.sp.gov.br/"
                target="_blank"
                rel="noreferrer"
                className="btn btn-secondary btn-sm"
              >
                Delegacia Eletrônica SP →
              </a>
              <a
                href="https://delegaciaonline.pcivil.rj.gov.br/"
                target="_blank"
                rel="noreferrer"
                className="btn btn-secondary btn-sm"
              >
                Delegacia Online RJ →
              </a>
              <a
                href="https://www.gov.br/mj/pt-br/assuntos/sua-seguranca/seguranca-publica/delegacia-virtual"
                target="_blank"
                rel="noreferrer"
                className="btn btn-secondary btn-sm"
              >
                Delegacia Virtual (Outros Estados) →
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
