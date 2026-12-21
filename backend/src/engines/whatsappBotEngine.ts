import {
  CreateSignalInput,
  EnrichedSignal,
  MunicipalityCatalogItem,
  PiiViolation,
  PostType,
  SignalCategory,
  TimeShift
} from '../types/domain';
import { PiiGuardrailError } from './piiGuardrail';
import { inferPortalForLegacySignal } from '../data/portals';

export interface WhatsAppInboundInput {
  message: string;
  sourceFormat: 'META_CLOUD_API' | 'SIMULATOR';
  sourceMode: 'TEXT' | 'VOICE_TRANSCRIPT' | 'IMAGE_CAPTION';
  preferredPortalId?: string;
  preferredIbgeCode?: string;
  imageBase64DataUrl?: string;
  imageCaption?: string;
  isUnsupportedAudioPayload?: boolean;
}

export interface WhatsAppParsedDraft {
  ibgeCode: string;
  municipalityName: string;
  uf: string;
  zone: string;
  locationReference: string;
  category: SignalCategory;
  categoryLabel: string;
  shift: TimeShift;
  postType: PostType;
  portalId: string;
  headline: string;
}

export interface WhatsAppWebhookResult {
  ok: boolean;
  outcome: 'PUBLISHED' | 'REJECTED_PII' | 'EMERGENCY_REDIRECT' | 'NEEDS_MORE_INFO';
  sourceFormat: 'META_CLOUD_API' | 'SIMULATOR';
  sourceMode: 'TEXT' | 'VOICE_TRANSCRIPT' | 'IMAGE_CAPTION';
  senderPhoneStored: false;
  botReply: string;
  parsedPreview?: WhatsAppParsedDraft;
  signal?: EnrichedSignal;
  similarActiveSignals?: Array<{
    id: string;
    protocolCode: string;
    locationReference: string;
    corroborationCount: number;
  }>;
  violations?: PiiViolation[];
}

function normalize(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

const EMERGENCY_PATTERNS: RegExp[] = [
  /\b(socorro|emergencia agora|tiroteio agora|estao atirando|baleado|ferido grave|sequestro|estao invadindo|invadindo minha casa|agredindo agora|espancando|incendio agora|pegando fogo agora)\b/i
];

export function isEmergencyInProgress(text: string): boolean {
  const norm = normalize(text);
  return EMERGENCY_PATTERNS.some((pattern) => pattern.test(norm));
}

const CATEGORY_RULES: Array<{
  category: SignalCategory;
  label: string;
  keywords: string[];
}> = [
  {
    category: 'PONTO_ONIBUS_ESTACAO',
    label: 'Ponto de ônibus ou estação vulnerável',
    keywords: [
      'onibus',
      'ponto de onibus',
      'parada de onibus',
      'estacao',
      'trem',
      'metro',
      'cptm',
      'terminal',
      'passarela',
      'brt',
      'vlt'
    ]
  },
  {
    category: 'ENTORNO_ESCOLAR',
    label: 'Entorno escolar vulnerável',
    keywords: ['escola', 'colegio', 'creche', 'alunos', 'estudantes', 'faculdade', 'universidade', 'saida escolar']
  },
  {
    category: 'ILUMINACAO_PUBLICA',
    label: 'Iluminação pública deficiente',
    keywords: [
      'poste',
      'postes',
      'luminaria',
      'luminarias',
      'escuro',
      'escura',
      'apagado',
      'apagada',
      'sem luz',
      'breu',
      'lampada',
      'iluminacao'
    ]
  },
  {
    category: 'TERRENO_IMOVEL_ABANDONADO',
    label: 'Terreno ou imóvel abandonado',
    keywords: ['terreno', 'baldio', 'matagal', 'mato alto', 'abandonado', 'abandonada', 'entulho', 'galpao']
  },
  {
    category: 'REINCIDENCIA_FURTO_ROUBO_VIA',
    label: 'Reincidência de furto/roubo na via',
    keywords: ['furto', 'furtos', 'roubo', 'roubos', 'assalto', 'assaltos', 'arrastao', 'celular', 'celulares']
  },
  {
    category: 'CONFLITO_PERTURBACAO_ORDEM',
    label: 'Conflito ou perturbação da ordem',
    keywords: ['barulho', 'som alto', 'pancadao', 'briga', 'brigas', 'perturbacao', 'conflito']
  },
  {
    category: 'AUSENCIA_RONDA_PREVENTIVA',
    label: 'Ausência de ronda preventiva',
    keywords: ['ronda', 'patrulha', 'policiamento', 'viatura', 'sem policia', 'sem guarda', 'gcm']
  }
];

function detectCategory(normText: string): { category: SignalCategory; label: string } {
  let best: { category: SignalCategory; label: string; score: number } = {
    category: 'AUSENCIA_RONDA_PREVENTIVA',
    label: 'Ausência de ronda preventiva',
    score: 0
  };

  for (const rule of CATEGORY_RULES) {
    let score = 0;
    for (const kw of rule.keywords) {
      if (normText.includes(kw)) {
        score += kw.includes(' ') ? 2 : 1;
      }
    }
    if (score > best.score) {
      best = { category: rule.category, label: rule.label, score };
    }
  }

  return { category: best.category, label: best.label };
}

function detectShift(normText: string): TimeShift {
  if (/\b(madrugada|0h|1h|2h|3h|4h|5h|5 da manha|4 da manha)\b/.test(normText)) return 'MADRUGADA';
  if (/\b(noite|noturno|noturna|escuro|escura|19h|20h|21h|22h|23h|a noite)\b/.test(normText)) return 'NOITE';
  if (/\b(manha|cedo|6h|7h|8h|9h|10h|11h)\b/.test(normText)) return 'MANHA';
  if (/\b(tarde|13h|14h|15h|16h|17h)\b/.test(normText)) return 'TARDE';
  return 'RECORRENTE';
}

function detectPostType(category: SignalCategory, normText: string): PostType {
  if (category === 'PONTO_ONIBUS_ESTACAO') return 'TRANSPORTE_VIA';
  if (
    category === 'REINCIDENCIA_FURTO_ROUBO_VIA' ||
    category === 'CONFLITO_PERTURBACAO_ORDEM' ||
    /\b(agora|hoje|cuidado|atencao|alerta)\b/.test(normText)
  ) {
    return 'ALERTA_AGORA';
  }
  return 'COBRANCA_BAIRRO';
}

const EXTRA_MUNICIPALITIES: Array<{ pattern: RegExp; name: string; uf: string; hasMunicipalGuard: boolean }> = [
  { pattern: /\bpoa\b/i, name: 'Poá', uf: 'SP', hasMunicipalGuard: true },
  { pattern: /\bferraz(?:\s+de\s+vasconcelos)?\b/i, name: 'Ferraz de Vasconcelos', uf: 'SP', hasMunicipalGuard: true },
  { pattern: /\bsuzano\b/i, name: 'Suzano', uf: 'SP', hasMunicipalGuard: true },
  { pattern: /\bmogi(?:\s+das\s+cruzes)?\b/i, name: 'Mogi das Cruzes', uf: 'SP', hasMunicipalGuard: true },
  { pattern: /\bitaquaquecetuba\b/i, name: 'Itaquaquecetuba', uf: 'SP', hasMunicipalGuard: true },
  { pattern: /\bbarueri\b/i, name: 'Barueri', uf: 'SP', hasMunicipalGuard: true },
  { pattern: /\bcarapicuiba\b/i, name: 'Carapicuíba', uf: 'SP', hasMunicipalGuard: true },
  { pattern: /\btaboao(?:\s+da\s+serra)?\b/i, name: 'Taboão da Serra', uf: 'SP', hasMunicipalGuard: true },
  { pattern: /\bcotia\b/i, name: 'Cotia', uf: 'SP', hasMunicipalGuard: true },
  { pattern: /\bsantos\b/i, name: 'Santos', uf: 'SP', hasMunicipalGuard: true },
  { pattern: /\bsorocaba\b/i, name: 'Sorocaba', uf: 'SP', hasMunicipalGuard: true },
  { pattern: /\bniteroi\b/i, name: 'Niterói', uf: 'RJ', hasMunicipalGuard: true },
  { pattern: /\bduque\s+de\s+caxias\b/i, name: 'Duque de Caxias', uf: 'RJ', hasMunicipalGuard: true },
  { pattern: /\bnova\s+iguacu\b/i, name: 'Nova Iguaçu', uf: 'RJ', hasMunicipalGuard: false },
  { pattern: /\bsao\s+goncalo\b/i, name: 'São Gonçalo', uf: 'RJ', hasMunicipalGuard: true }
];

function detectMunicipalityAndZone(
  rawText: string,
  normText: string,
  municipalities: MunicipalityCatalogItem[],
  preferredIbgeCode?: string
): {
  municipality: MunicipalityCatalogItem | null;
  customMunicipality?: { name: string; uf: string; hasMunicipalGuard?: boolean };
  zone: string;
} {
  // 1. Check exact zone matches across catalog municipalities first (most specific)
  for (const mun of municipalities) {
    for (const zone of mun.zones) {
      const zoneParts = zone
        .split(/[—\/,-]+/)
        .map((p) => normalize(p))
        .filter((p) => p.length >= 4 && !['zona', 'regiao', 'centro', 'grande'].includes(p));
      if (zoneParts.some((part) => normText.includes(part))) {
        return { municipality: mun, zone };
      }
    }
  }

  // 2. Check catalog municipality names directly
  for (const mun of municipalities) {
    const normName = normalize(mun.name);
    if (normName.length >= 4 && normText.includes(normName)) {
      const extractedZone = extractFallbackZone(rawText, mun.name) || mun.zones[0] || 'Região Central / Bairro';
      return { municipality: mun, zone: extractedZone };
    }
  }

  // 3. Check common extra municipalities (uses 5,570-city dynamic fallback)
  for (const extra of EXTRA_MUNICIPALITIES) {
    if (extra.pattern.test(normText)) {
      const extractedZone = extractFallbackZone(rawText, extra.name) || `Região Central — ${extra.name}`;
      return {
        municipality: null,
        customMunicipality: {
          name: extra.name,
          uf: extra.uf,
          hasMunicipalGuard: extra.hasMunicipalGuard
        },
        zone: extractedZone
      };
    }
  }

  // 4. Fallback to preferred IBGE or São Paulo pilot
  const fallbackMun =
    (preferredIbgeCode ? municipalities.find((m) => m.ibgeCode === preferredIbgeCode) : undefined) ||
    municipalities.find((m) => m.ibgeCode === '3550308') ||
    municipalities[0];

  const extractedZone = extractFallbackZone(rawText, fallbackMun.name) || fallbackMun.zones[0] || 'Bairro informado no WhatsApp';
  return { municipality: fallbackMun, zone: extractedZone };
}

function extractFallbackZone(rawText: string, cityNameToStrip?: string): string | null {
  // Direct Brazilian neighborhood prefix (e.g., "Cidade Kemel", "Jardim Ângela", "Vila Ré", "Parque Novo Mundo")
  const namedBairro = rawText.match(
    /\b((?:Cidade|Jardim|Jd\.|Vila|Parque|Pq\.|Conjunto|Bairro)\s+[A-Za-zÀ-ÿ]+(?:\s+[A-Za-zÀ-ÿ]+){0,2})/i
  );
  if (namedBairro && namedBairro[1]) {
    let candidate = namedBairro[1].trim();
    if (cityNameToStrip) {
      const escapedCity = cityNameToStrip.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const stripped = candidate.replace(new RegExp(`\\s+${escapedCity}(?=\\s|$).*$`, 'i'), '').trim();
      if (stripped.length >= 4) candidate = stripped;
    }
    candidate = candidate
      .replace(/\s+(?:hor[aá]rio|sem|com|est[aá]|t[aá]|noite|manh[aã]|tarde|madrugada|faz|h[aá]|onde)\b.*$/i, '')
      .trim();
    if (candidate.length >= 4 && candidate.length <= 45) return candidate;
  }

  const match = rawText.match(
    /\b(?:no bairro|bairro|em|na regiao de|na vila|no jardim|no parque)\s+([A-Za-zÀ-ÿ][A-Za-zÀ-ÿ\s]{2,32}?)(?=[,.;!?]|\b(?:ta|esta|sem|com|ha|faz|tem|todo|toda|onde|horario)\b|$)/i
  );
  if (!match || !match[1]) return null;
  const candidate = match[1].trim();
  if (candidate.length < 3 || candidate.length > 45) return null;
  return candidate;
}

function buildLocationReference(rawText: string, zone: string, category: SignalCategory): string {
  const refMatch = rawText.match(
    /\b((?:estacao|terminal|ponto de onibus|praca|passarela|escola|colegio|avenida|av\.|rua|viaduto|saida)\s+[A-Za-zÀ-ÿ0-9\s]{3,45}?)(?=[,.;!?]|\b(?:ta|esta|sem|com|ha|faz|tem|esta|todo|toda)\b|$)/i
  );
  if (refMatch && refMatch[1]) {
    const cleaned = refMatch[1].trim().replace(/\s+\d{1,5}$/, '').trim();
    if (cleaned.length >= 6) return cleaned;
  }

  const defaults: Record<SignalCategory, string> = {
    ILUMINACAO_PUBLICA: `Trecho público com iluminação deficiente em ${zone}`,
    PONTO_ONIBUS_ESTACAO: `Ponto de ônibus / acesso à estação em ${zone}`,
    ENTORNO_ESCOLAR: `Entorno de unidade escolar pública em ${zone}`,
    TERRENO_IMOVEL_ABANDONADO: `Área / terreno público sem zeladoria em ${zone}`,
    AUSENCIA_RONDA_PREVENTIVA: `Via pública principal em ${zone}`,
    REINCIDENCIA_FURTO_ROUBO_VIA: `Corredor de circulação de pedestres em ${zone}`,
    CONFLITO_PERTURBACAO_ORDEM: `Via pública em ${zone}`
  };

  return defaults[category];
}

function buildHeadline(categoryLabel: string, zone: string, rawText: string): string {
  const compactZone = zone.split('—')[0].trim();
  const base = `${categoryLabel} — ${compactZone}`;
  if (base.length <= 120) return base;
  return rawText.trim().slice(0, 96);
}

/**
 * Extracts message payload from either Official Meta WhatsApp Cloud API format
 * (`entry[0].changes[0].value.messages[0]`) or the built-in "Zap do Bairro" simulator format.
 * Notice: sender phone number (`from`) is intentionally NEVER extracted or persisted (Zero-PII).
 */
export function extractWhatsAppInbound(body: unknown): WhatsAppInboundInput | null {
  if (!body || typeof body !== 'object') return null;
  const record = body as Record<string, unknown>;

  // 1. Official Meta WhatsApp Cloud API payload
  if (Array.isArray(record.entry)) {
    const entry = record.entry[0] as Record<string, unknown> | undefined;
    const changes = Array.isArray(entry?.changes) ? (entry.changes[0] as Record<string, unknown>) : undefined;
    const value = changes?.value as Record<string, unknown> | undefined;
    const messages = Array.isArray(value?.messages) ? (value.messages as Array<Record<string, unknown>>) : [];
    const firstMsg = messages[0];
    if (!firstMsg) return null;

    const msgType = String(firstMsg.type || 'text');
    if (msgType === 'text') {
      const textObj = firstMsg.text as Record<string, unknown> | undefined;
      const bodyText = typeof textObj?.body === 'string' ? textObj.body.trim() : '';
      return {
        message: bodyText,
        sourceFormat: 'META_CLOUD_API',
        sourceMode: 'TEXT'
      };
    }

    if (msgType === 'image') {
      const imgObj = firstMsg.image as Record<string, unknown> | undefined;
      const caption = typeof imgObj?.caption === 'string' ? imgObj.caption.trim() : '';
      return {
        message: caption,
        sourceFormat: 'META_CLOUD_API',
        sourceMode: 'IMAGE_CAPTION'
      };
    }

    if (msgType === 'audio') {
      return {
        message: '',
        sourceFormat: 'META_CLOUD_API',
        sourceMode: 'VOICE_TRANSCRIPT',
        isUnsupportedAudioPayload: true
      };
    }

    return null;
  }

  // 2. Built-in Simulator payload ("Zap do Bairro")
  if (typeof record.message === 'string') {
    const modeRaw = String(record.sourceMode || 'TEXT').toUpperCase();
    const sourceMode: WhatsAppInboundInput['sourceMode'] =
      modeRaw === 'VOICE_TRANSCRIPT'
        ? 'VOICE_TRANSCRIPT'
        : modeRaw === 'IMAGE_CAPTION'
          ? 'IMAGE_CAPTION'
          : 'TEXT';

    return {
      message: record.message.trim(),
      sourceFormat: 'SIMULATOR',
      sourceMode,
      preferredPortalId: typeof record.preferredPortalId === 'string' && record.preferredPortalId ? record.preferredPortalId : undefined,
      preferredIbgeCode: typeof record.preferredIbgeCode === 'string' && record.preferredIbgeCode ? record.preferredIbgeCode : undefined,
      imageBase64DataUrl: typeof record.imageBase64DataUrl === 'string' && record.imageBase64DataUrl ? record.imageBase64DataUrl : undefined,
      imageCaption: typeof record.imageCaption === 'string' && record.imageCaption ? record.imageCaption : undefined
    };
  }

  return null;
}

export function buildSignalDraftFromWhatsApp(
  inbound: WhatsAppInboundInput,
  municipalities: MunicipalityCatalogItem[]
): { draft: WhatsAppParsedDraft; createInput: CreateSignalInput } {
  const cleanText = inbound.message.trim();
  const normText = normalize(cleanText);
  const { category, label: categoryLabel } = detectCategory(normText);
  const shift = detectShift(normText);
  const postType = detectPostType(category, normText);
  const { municipality, customMunicipality, zone } = detectMunicipalityAndZone(
    cleanText,
    normText,
    municipalities,
    inbound.preferredIbgeCode
  );
  const resolvedIbge = municipality?.ibgeCode ?? 'CUSTOM';
  const resolvedName = municipality?.name ?? customMunicipality?.name ?? 'Município informado';
  const resolvedUf = municipality?.uf ?? customMunicipality?.uf ?? 'BR';
  const portalId =
    inbound.preferredPortalId || inferPortalForLegacySignal(resolvedIbge, zone, category);
  const locationReference = buildLocationReference(cleanText, zone, category);
  const headline = buildHeadline(categoryLabel, zone, cleanText);

  const sourceTag =
    inbound.sourceMode === 'VOICE_TRANSCRIPT'
      ? '[Via áudio transcrito no Zap do Bairro] '
      : '[Via Zap do Bairro] ';

  const descriptionBase = `${sourceTag}${cleanText}`;
  const description =
    descriptionBase.length >= 15
      ? descriptionBase.slice(0, 800)
      : `${descriptionBase} — relato comunitário recebido sem dados pessoais.`;

  const createInput: CreateSignalInput = {
    portalId,
    postType,
    authorRole: 'SEGUIDOR_ANONIMO',
    headline,
    ibgeCode: municipality ? municipality.ibgeCode : undefined,
    customMunicipality: !municipality ? customMunicipality : undefined,
    zone,
    locationReference,
    category,
    shift,
    description,
    evidence: inbound.imageBase64DataUrl
      ? {
          type: 'IMAGEM_AMBIENTE',
          base64DataUrl: inbound.imageBase64DataUrl,
          caption: (inbound.imageCaption?.trim() || `Foto do espaço público enviada via Zap do Bairro (${zone})`).slice(
            0,
            200
          ),
          impersonalConfirmation: true
        }
      : undefined
  };

  return {
    draft: {
      ibgeCode: resolvedIbge,
      municipalityName: resolvedName,
      uf: resolvedUf,
      zone,
      locationReference,
      category,
      categoryLabel,
      shift,
      postType,
      portalId,
      headline
    },
    createInput
  };
}

export function formatWhatsAppErrorReply(err: unknown): {
  outcome: 'REJECTED_PII' | 'NEEDS_MORE_INFO';
  botReply: string;
  violations?: PiiViolation[];
} {
  if (err instanceof PiiGuardrailError) {
    const reasons = err.violations.map((v) => `• ${v.message}`).join('\n');
    return {
      outcome: 'REJECTED_PII',
      violations: err.violations,
      botReply: [
        '🛡️ *Mensagem bloqueada para sua proteção (Zero-PII)!*',
        'Detectei dado pessoal, placa, endereço residencial ou acusação nominal:',
        reasons,
        '',
        'Nada foi salvo nem publicado. Reenvie citando apenas o bairro e uma referência pública (ex.: estação, praça ou ponto de ônibus).'
      ].join('\n')
    };
  }

  return {
    outcome: 'NEEDS_MORE_INFO',
    botReply:
      '⚠️ Não consegui processar essa mensagem ainda. Conte em uma frase o bairro, o problema no espaço público (ex.: poste apagado, ponto de ônibus escuro) e o horário — sem CPF, telefone ou nomes.'
  };
}
