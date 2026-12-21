import React, { useEffect, useRef, useState } from 'react';
import { EnrichedSignal, WhatsAppWebhookResponse } from '../types/api';
import { api, ApiClientError } from '../services/api';

interface WhatsAppBotModalProps {
  preferredPortalId?: string;
  preferredIbgeCode?: string;
  onClose: () => void;
  onPublished: (signal: EnrichedSignal) => void;
  onOpenSignal: (id: string) => void;
  onOpenEmergency: () => void;
}

interface ChatEntry {
  id: string;
  sender: 'bot' | 'user';
  text: string;
  timestamp: string;
  imagePreview?: string | null;
  sourceMode?: 'TEXT' | 'VOICE_TRANSCRIPT' | 'IMAGE_CAPTION';
  outcome?: WhatsAppWebhookResponse['outcome'];
  signalId?: string;
  protocolCode?: string;
}

interface SpeechRecognitionEventLike {
  results: ArrayLike<ArrayLike<{ transcript: string }>>;
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((ev: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
}

const QUICK_PROMPTS = [
  {
    id: 'qp-light',
    label: '💡 Poste apagado (Itaquera)',
    text: 'Oi gente, os postes perto da praça em Itaquera estão todos apagados à noite faz uma semana.',
    mode: 'TEXT' as const
  },
  {
    id: 'qp-bus',
    label: '🚌 Ponto escuro (Guarulhos)',
    text: 'Ponto de ônibus na saída da estação em Guarulhos tá no breu total na madrugada e sem ronda.',
    mode: 'VOICE_TRANSCRIPT' as const
  },
  {
    id: 'qp-pii',
    label: '🛡️ Testar bloqueio CPF/placa',
    text: 'Moro na Rua das Flores, 245 e meu CPF é 123.456.789-00, vi carro placa abc-1234 no escuro.',
    mode: 'TEXT' as const
  }
];

function nowTimeLabel(): string {
  return new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
}

function renderWhatsAppFormatted(text: string): React.ReactNode {
  return text.split(/(\*[^*\n]+\*)/g).map((part, idx) => {
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      return <strong key={idx}>{part.slice(1, -1)}</strong>;
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

export const WhatsAppBotModal: React.FC<WhatsAppBotModalProps> = ({
  preferredPortalId,
  preferredIbgeCode,
  onClose,
  onPublished,
  onOpenSignal,
  onOpenEmergency
}) => {
  const [messages, setMessages] = useState<ChatEntry[]>([
    {
      id: 'welcome-bot',
      sender: 'bot',
      timestamp: nowTimeLabel(),
      text: [
        '👋 Olá! Eu sou o *Zap do Bairro* do A Voz do Povo.',
        '',
        'Envie uma mensagem curta, use o microfone 🎙️ ou anexe uma foto do local público (ex.: poste apagado, ponto de ônibus escuro, entorno escolar).',
        '',
        '• Eu identifico o bairro, categoria e órgão responsável sozinho.',
        '• Removo GPS/EXIF de fotos e bloqueio CPF, telefone, placas e nomes automaticamente.',
        '• Seu número nunca é salvo.'
      ].join('\n')
    }
  ]);

  const [inputText, setInputText] = useState('');
  const [sourceMode, setSourceMode] = useState<'TEXT' | 'VOICE_TRANSCRIPT'>('TEXT');
  const [attachedImage, setAttachedImage] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [listening, setListening] = useState(false);
  const [voiceNotice, setVoiceNotice] = useState<string | null>(null);

  const chatEndRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  useEffect(() => {
    return () => {
      try {
        recognitionRef.current?.stop();
      } catch {
        // ignore cleanup errors
      }
    };
  }, []);

  const handleToggleVoice = () => {
    setVoiceNotice(null);
    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;

    if (!SpeechRec) {
      setVoiceNotice('Microfone nativo indisponível neste navegador — digite ou clique em um exemplo rápido acima.');
      return;
    }

    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
      return;
    }

    try {
      const rec = new SpeechRec();
      rec.lang = 'pt-BR';
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      rec.onresult = (event) => {
        const transcript = event.results?.[0]?.[0]?.transcript?.trim();
        if (transcript) {
          setInputText((prev) => (prev ? `${prev} ${transcript}` : transcript));
          setSourceMode('VOICE_TRANSCRIPT');
        }
      };
      rec.onerror = () => {
        setListening(false);
        setVoiceNotice('Não foi possível capturar o áudio agora. Você pode digitar a mensagem normalmente.');
      };
      rec.onend = () => {
        setListening(false);
      };
      recognitionRef.current = rec;
      setListening(true);
      rec.start();
    } catch {
      setListening(false);
      setVoiceNotice('Não foi possível iniciar o microfone neste aparelho.');
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/jpeg', 'image/png'].includes(file.type)) {
      setVoiceNotice('Envie apenas foto JPEG ou PNG do espaço público.');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setVoiceNotice('A imagem deve ter no máximo 2 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setAttachedImage(reader.result);
        setVoiceNotice(null);
      }
    };
    reader.readAsDataURL(file);
  };

  const sendMessage = async (
    textToSend: string,
    modeOverride?: 'TEXT' | 'VOICE_TRANSCRIPT' | 'IMAGE_CAPTION',
    imageOverride?: string | null
  ) => {
    const trimmed = textToSend.trim();
    if (!trimmed || sending) return;

    const chosenMode = modeOverride || (imageOverride ? 'IMAGE_CAPTION' : sourceMode);
    const userEntry: ChatEntry = {
      id: `usr-${Date.now()}`,
      sender: 'user',
      text: trimmed,
      timestamp: nowTimeLabel(),
      imagePreview: imageOverride ?? null,
      sourceMode: chosenMode
    };

    setMessages((prev) => [...prev, userEntry]);
    setInputText('');
    setAttachedImage(null);
    setSourceMode('TEXT');
    setVoiceNotice(null);
    setSending(true);

    try {
      const res = await api.sendWhatsAppBotMessage({
        message: trimmed,
        sourceMode: chosenMode,
        preferredPortalId,
        preferredIbgeCode,
        imageBase64DataUrl: imageOverride || undefined,
        imageCaption: imageOverride ? `Foto do espaço público enviada via Zap do Bairro` : undefined
      });

      const botEntry: ChatEntry = {
        id: `bot-${Date.now()}`,
        sender: 'bot',
        text: res.botReply,
        timestamp: nowTimeLabel(),
        outcome: res.outcome,
        signalId: res.signal?.id,
        protocolCode: res.signal?.protocolCode
      };
      setMessages((prev) => [...prev, botEntry]);

      if (res.outcome === 'PUBLISHED' && res.signal) {
        onPublished(res.signal);
      }
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: `bot-err-${Date.now()}`,
          sender: 'bot',
          timestamp: nowTimeLabel(),
          outcome: 'NEEDS_MORE_INFO',
          text:
            err instanceof ApiClientError
              ? `⚠️ ${err.message}`
              : '⚠️ Não foi possível falar com o bot agora. Tente novamente em instantes.'
        }
      ]);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="zap-bot-title">
      <div className="modal-card zap-modal-card">
        <div className="modal-header zap-modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div className="zap-bot-avatar" aria-hidden="true">
              💬
            </div>
            <div>
              <h2 id="zap-bot-title" style={{ margin: 0, fontSize: '17px' }}>
                Zap do Bairro — Bot Comunitário
              </h2>
              <p className="helper-text" style={{ margin: '2px 0 0', fontSize: '12px' }}>
                Simulador interativo · Webhook pronto para WhatsApp oficial · Zero dados pessoais
              </p>
            </div>
          </div>
          <button id="btn-close-zap-modal" type="button" className="btn btn-secondary btn-sm" onClick={onClose}>
            Fechar
          </button>
        </div>

        <div className="zap-chat-body">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`zap-bubble-row ${msg.sender === 'user' ? 'from-user' : 'from-bot'}`}
            >
              <div
                className={`zap-bubble ${msg.sender === 'user' ? 'user-bubble' : 'bot-bubble'} ${
                  msg.outcome === 'REJECTED_PII'
                    ? 'bubble-warn'
                    : msg.outcome === 'EMERGENCY_REDIRECT'
                      ? 'bubble-danger'
                      : msg.outcome === 'PUBLISHED'
                        ? 'bubble-success'
                        : ''
                }`}
              >
                {msg.sourceMode === 'VOICE_TRANSCRIPT' && msg.sender === 'user' && (
                  <div className="zap-voice-tag">🎙️ Áudio transcrito</div>
                )}
                {msg.imagePreview && (
                  <img src={msg.imagePreview} alt="Prévia da foto enviada" className="zap-bubble-img" />
                )}
                <div className="zap-bubble-text">{renderWhatsAppFormatted(msg.text)}</div>
                <div className="zap-bubble-footer">
                  <span>{msg.timestamp}</span>
                </div>

                {msg.outcome === 'PUBLISHED' && msg.signalId && (
                  <div className="zap-bubble-cta">
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => {
                        onOpenSignal(msg.signalId!);
                        onClose();
                      }}
                    >
                      Ver publicado na timeline ({msg.protocolCode}) ↗
                    </button>
                  </div>
                )}

                {msg.outcome === 'EMERGENCY_REDIRECT' && (
                  <div className="zap-bubble-cta">
                    <button
                      type="button"
                      className="btn btn-danger-solid btn-sm"
                      onClick={() => {
                        onClose();
                        onOpenEmergency();
                      }}
                    >
                      🚨 Abrir telefones 190 · 180 · 192
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}

          {sending && (
            <div className="zap-bubble-row from-bot">
              <div className="zap-bubble bot-bubble">
                <span className="helper-text">Analisando bairro, removendo PII/EXIF e classificando órgão...</span>
              </div>
            </div>
          )}
          <div ref={chatEndRef} />
        </div>

        <div className="zap-quick-prompts" aria-label="Exemplos rápidos para testar o bot">
          {QUICK_PROMPTS.map((qp) => (
            <button
              key={qp.id}
              id={qp.id}
              type="button"
              className="pill-btn"
              disabled={sending}
              onClick={() => void sendMessage(qp.text, qp.mode, null)}
            >
              {qp.label}
            </button>
          ))}
        </div>

        {attachedImage && (
          <div className="zap-attachment-bar">
            <span>📸 Foto anexada (EXIF/GPS será removido no servidor)</span>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setAttachedImage(null)}
            >
              Remover
            </button>
          </div>
        )}

        {voiceNotice && (
          <div className="zap-voice-notice" role="status">
            {voiceNotice}
          </div>
        )}

        <form
          className="zap-composer"
          onSubmit={(e) => {
            e.preventDefault();
            void sendMessage(inputText, undefined, attachedImage);
          }}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png"
            style={{ display: 'none' }}
            onChange={handleFileChange}
          />
          <button
            id="btn-zap-photo"
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => fileInputRef.current?.click()}
            disabled={sending}
            title="Anexar foto do local público (EXIF/GPS removido automaticamente)"
          >
            📷
          </button>
          <button
            id="btn-zap-mic"
            type="button"
            className={`btn btn-sm ${listening ? 'btn-danger-solid' : 'btn-secondary'}`}
            onClick={handleToggleVoice}
            disabled={sending}
            title="Falar mensagem por voz (transcrição gratuita no navegador)"
          >
            {listening ? '⏹️' : '🎙️'}
          </button>
          <input
            id="input-zap-message"
            type="text"
            className="input"
            placeholder="Ex.: Ponto de ônibus de Itaquera sem luz à noite..."
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            disabled={sending}
          />
          <button
            id="btn-zap-send"
            type="submit"
            className="btn btn-primary btn-sm"
            disabled={sending || !inputText.trim()}
          >
            Enviar
          </button>
        </form>
      </div>
    </div>
  );
};
