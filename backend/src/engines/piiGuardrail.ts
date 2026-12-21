import { PiiViolation } from '../types/domain';

interface PiiRule {
  type: PiiViolation['type'];
  regex: RegExp;
  message: string;
}

const PII_RULES: PiiRule[] = [
  {
    type: 'CPF',
    regex: /\b\d{3}\.\d{3}\.\d{3}-\d{2}\b|\bcpf\s*[:=]?\s*\d{11}\b/i,
    message: 'Possível número de CPF detectado. Por privacidade e segurança, nunca informe documentos pessoais.'
  },
  {
    type: 'EMAIL',
    regex: /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i,
    message: 'Endereço de e-mail detectado. O registro é estritamente anônimo e não aceita contatos pessoais.'
  },
  {
    type: 'TELEFONE',
    regex: /(?:\+55\s?)?(?:\(?\d{2}\)?\s?)(?:9\d{4}|\d{4})[-\s]?\d{4}\b|\b9\d{4}-\d{4}\b/,
    message: 'Número de telefone ou WhatsApp detectado. Remova telefones pessoais antes de enviar.'
  },
  {
    type: 'RG',
    regex: /\brg\s*[:=]?\s*\d{1,2}\.?\d{3}\.?\d{3}-?[0-9xX]\b/i,
    message: 'Possível número de RG detectado. Não informe documentos de identificação.'
  },
  {
    type: 'PLACA_VEICULO',
    regex: /\b[A-Z]{3}-\d{4}\b|\b[A-Z]{3}\d[A-Z]\d{2}\b/i,
    message: 'Possível placa de veículo detectada. Descreva apenas a condição do espaço público, sem identificar veículos individuais.'
  },
  {
    type: 'PERFIL_SOCIAL',
    regex: /(?:^|\s)@[a-zA-Z0-9._]{3,30}\b/,
    message: 'Menção a perfil de rede social (@usuário) detectada. Não mencione perfis ou pessoas identificáveis.'
  },
  {
    type: 'ENDERECO_RESIDENCIAL',
    regex:
      /\b(?:n\.?[º°]\s*\d{1,5}|n\.\s*\d{1,5}|n[uú]mero\s+\d{1,5}|apto\.?\s*\d+|apartamento\s+\d+|casa\s+\d+)\b|\b(?:rua|r\.|av\.|avenida|travessa|alameda|viela|estrada)\s+[a-zà-ú0-9\s.'-]{2,45},\s*\d{1,5}\b/i,
    message:
      'Número residencial ou de apartamento detectado. Use apenas referências públicas (ex.: esquina, praça, ponto de ônibus ou entorno escolar).'
  },
  {
    type: 'ACUSACAO_PESSOAL',
    regex:
      /\b(?:chamado|chamada|conhecido\s+como|vulgo|apelido\s+de?)\s+[a-zà-ú]{3,}\b|\b(?:mora\s+(?:na|no|em)\s+(?:frente|casa|rua|av|avenida|esquina))\b/i,
    message:
      'Possível identificação ou acusação nominal de pessoa detectada. Para proteger privacidade e evitar exposição de inocentes, relate apenas o problema no espaço público.'
  }
];

export function scanFieldsForPii(fields: Record<string, string | undefined | null>): PiiViolation[] {
  const violations: PiiViolation[] = [];

  for (const [fieldName, rawValue] of Object.entries(fields)) {
    if (!rawValue || typeof rawValue !== 'string') {
      continue;
    }

    const value = rawValue.trim();
    if (!value) {
      continue;
    }

    for (const rule of PII_RULES) {
      if (rule.regex.test(value)) {
        violations.push({
          field: fieldName,
          type: rule.type,
          message: rule.message
        });
      }
    }
  }

  return violations;
}

export class PiiGuardrailError extends Error {
  public readonly statusCode = 422;
  public readonly code = 'PII_DETECTED';
  public readonly violations: PiiViolation[];

  constructor(violations: PiiViolation[]) {
    super('Registro bloqueado pelo PII Guardrail: dados pessoais ou identificáveis não são permitidos.');
    this.name = 'PiiGuardrailError';
    this.violations = violations;
  }
}

export function assertNoPii(fields: Record<string, string | undefined | null>): void {
  const violations = scanFieldsForPii(fields);
  if (violations.length > 0) {
    throw new PiiGuardrailError(violations);
  }
}
