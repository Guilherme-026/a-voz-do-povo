import crypto from 'node:crypto';
import { EvidenceType, SanitizedEvidence } from '../types/domain';

const MAX_IMAGE_BYTES = 250 * 1024; // 250 KB limit (safe for Firestore Starter Tier and fast web loads)

export class EvidenceValidationError extends Error {
  public readonly statusCode = 400;
  public readonly code: string;

  constructor(code: string, message: string) {
    super(message);
    this.name = 'EvidenceValidationError';
    this.code = code;
  }
}

export interface EvidenceInput {
  type: EvidenceType;
  base64DataUrl?: string;
  publicUrl?: string;
  caption: string;
  impersonalConfirmation: boolean;
}

function detectImageMime(buf: Buffer): 'image/jpeg' | 'image/png' | 'image/webp' | null {
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return 'image/jpeg';
  }
  if (
    buf.length >= 8 &&
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a
  ) {
    return 'image/png';
  }
  if (
    buf.length >= 12 &&
    buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buf.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'image/webp';
  }
  return null;
}

/**
 * Strips JPEG metadata segments (APP1 EXIF/GPS/XMP, APP13 IPTC, COM comments)
 * while preserving image scan data and standard JFIF/quantization/Huffman tables.
 */
export function stripJpegMetadata(buf: Buffer): { sanitized: Buffer; removedTags: string[] } {
  const chunks: Buffer[] = [buf.subarray(0, 2)]; // SOI (0xFFD8)
  const removedTags: string[] = [];
  let offset = 2;

  while (offset + 1 < buf.length) {
    if (buf[offset] !== 0xff) {
      chunks.push(buf.subarray(offset));
      break;
    }

    // Skip padding 0xFF bytes
    while (offset < buf.length && buf[offset] === 0xff) {
      offset++;
    }
    if (offset >= buf.length) break;

    const marker = buf[offset];
    offset++;

    // EOI (0xD9) or standalone markers without length
    if (marker === 0xd9) {
      chunks.push(Buffer.from([0xff, 0xd9]));
      break;
    }
    if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
      chunks.push(Buffer.from([0xff, marker]));
      continue;
    }

    // SOS (0xDA): copy header + entire compressed scan data until EOI
    if (marker === 0xda) {
      chunks.push(Buffer.from([0xff, marker]));
      chunks.push(buf.subarray(offset));
      break;
    }

    if (offset + 2 > buf.length) break;
    const segmentLength = buf.readUInt16BE(offset);
    if (segmentLength < 2 || offset + segmentLength > buf.length) {
      chunks.push(Buffer.from([0xff, marker]));
      chunks.push(buf.subarray(offset));
      break;
    }

    const segmentEnd = offset + segmentLength;

    if (marker === 0xe1) {
      removedTags.push('JPEG_APP1_EXIF_GPS_XMP');
    } else if (marker === 0xed) {
      removedTags.push('JPEG_APP13_IPTC');
    } else if (marker === 0xfe) {
      removedTags.push('JPEG_COM_COMMENT');
    } else {
      chunks.push(Buffer.from([0xff, marker]));
      chunks.push(buf.subarray(offset, segmentEnd));
    }

    offset = segmentEnd;
  }

  return {
    sanitized: Buffer.concat(chunks),
    removedTags: Array.from(new Set(removedTags))
  };
}

/**
 * Strips PNG ancillary metadata chunks (eXIf, tEXt, zTXt, iTXt, tIME)
 * while keeping image structure and pixel chunks intact.
 */
export function stripPngMetadata(buf: Buffer): { sanitized: Buffer; removedTags: string[] } {
  const chunks: Buffer[] = [buf.subarray(0, 8)]; // PNG signature
  const removedTags: string[] = [];
  const metadataChunks = new Set(['eXIf', 'tEXt', 'zTXt', 'iTXt', 'tIME']);
  let offset = 8;

  while (offset + 8 <= buf.length) {
    const length = buf.readUInt32BE(offset);
    const chunkType = buf.subarray(offset + 4, offset + 8).toString('ascii');
    const totalChunkSize = 12 + length; // 4 len + 4 type + data + 4 CRC

    if (offset + totalChunkSize > buf.length) {
      chunks.push(buf.subarray(offset));
      break;
    }

    if (metadataChunks.has(chunkType)) {
      removedTags.push(`PNG_${chunkType}`);
    } else {
      chunks.push(buf.subarray(offset, offset + totalChunkSize));
    }

    offset += totalChunkSize;
    if (chunkType === 'IEND') break;
  }

  return {
    sanitized: Buffer.concat(chunks),
    removedTags: Array.from(new Set(removedTags))
  };
}

/**
 * Strips WebP EXIF and XMP metadata subchunks and recalculates RIFF container size.
 */
export function stripWebpMetadata(buf: Buffer): { sanitized: Buffer; removedTags: string[] } {
  const removedTags: string[] = [];
  const keptSubchunks: Buffer[] = [];
  let offset = 12; // After 'RIFF' + size + 'WEBP'

  while (offset + 8 <= buf.length) {
    const fourCC = buf.subarray(offset, offset + 4).toString('ascii');
    const chunkSize = buf.readUInt32LE(offset + 4);
    const paddedSize = chunkSize + (chunkSize % 2);
    const end = offset + 8 + paddedSize;

    if (end > buf.length) {
      keptSubchunks.push(buf.subarray(offset));
      break;
    }

    if (fourCC === 'EXIF' || fourCC === 'XMP ') {
      removedTags.push(`WEBP_${fourCC.trim()}`);
    } else {
      const subchunk = Buffer.from(buf.subarray(offset, end));
      // Clear EXIF (bit 3) and XMP (bit 2) flags in VP8X header if present
      if (fourCC === 'VP8X' && subchunk.length >= 12) {
        subchunk[8] = subchunk[8] & ~0x0c;
      }
      keptSubchunks.push(subchunk);
    }

    offset = end;
  }

  const body = Buffer.concat(keptSubchunks);
  const header = Buffer.alloc(12);
  header.write('RIFF', 0, 'ascii');
  header.writeUInt32LE(4 + body.length, 4);
  header.write('WEBP', 8, 'ascii');

  return {
    sanitized: Buffer.concat([header, body]),
    removedTags: Array.from(new Set(removedTags))
  };
}

export function sanitizeEvidence(input: EvidenceInput, isSyntheticDemo = false): SanitizedEvidence {
  if (!input.impersonalConfirmation) {
    throw new EvidenceValidationError(
      'EVIDENCE_CONFIRMATION_REQUIRED',
      'Confirme que a evidência mostra apenas o espaço público/infraestrutura, sem rostos, placas ou fachadas residenciais.'
    );
  }

  const verifiedAt = new Date().toISOString();
  const id = `ev_${crypto.randomBytes(6).toString('hex')}`;

  if (input.type === 'LINK_PUBLICO') {
    if (!input.publicUrl) {
      throw new EvidenceValidationError('MISSING_PUBLIC_URL', 'Informe a URL pública de referência.');
    }

    let parsed: URL;
    try {
      parsed = new URL(input.publicUrl.trim());
    } catch {
      throw new EvidenceValidationError('INVALID_PUBLIC_URL', 'URL pública inválida. Use um endereço completo com https://.');
    }

    if (parsed.protocol !== 'https:') {
      throw new EvidenceValidationError('INSECURE_PUBLIC_URL', 'Apenas links públicos HTTPS são aceitos como referência.');
    }

    const host = parsed.hostname.toLowerCase();
    if (host === 'localhost' || host === '127.0.0.1' || host.startsWith('192.168.') || host.startsWith('10.')) {
      throw new EvidenceValidationError('INVALID_PUBLIC_HOST', 'Links locais ou privados não são permitidos.');
    }

    const canonicalUrl = parsed.toString();
    const sha256 = crypto.createHash('sha256').update(canonicalUrl, 'utf8').digest('hex');

    return {
      id,
      type: 'LINK_PUBLICO',
      sha256,
      mimeType: null,
      originalBytes: null,
      sanitizedBytes: null,
      exifStripped: false,
      removedMetadataTags: [],
      publicUrl: canonicalUrl,
      dataUrl: null,
      caption: input.caption.trim(),
      isSyntheticDemo,
      verifiedAt
    };
  }

  // IMAGEM_AMBIENTE
  if (!input.base64DataUrl) {
    throw new EvidenceValidationError('MISSING_IMAGE_DATA', 'Envie uma imagem em formato JPEG, PNG ou WebP.');
  }

  const match = input.base64DataUrl.match(/^data:(image\/(?:jpeg|jpg|png|webp));base64,([A-Za-z0-9+/=\s]+)$/i);
  if (!match) {
    throw new EvidenceValidationError(
      'INVALID_IMAGE_FORMAT',
      'Formato de imagem inválido. Utilize data URL base64 nos formatos JPEG, PNG ou WebP.'
    );
  }

  const rawBuffer = Buffer.from(match[2].replace(/\s+/g, ''), 'base64');
  if (rawBuffer.length === 0) {
    throw new EvidenceValidationError('EMPTY_IMAGE', 'O arquivo de imagem enviado está vazio.');
  }
  if (rawBuffer.length > MAX_IMAGE_BYTES) {
    throw new EvidenceValidationError(
      'IMAGE_TOO_LARGE',
      `Imagem excede o limite de ${Math.round(MAX_IMAGE_BYTES / 1024)} KB para o MVP. Reduza ou comprima antes de enviar.`
    );
  }

  const detectedMime = detectImageMime(rawBuffer);
  if (!detectedMime) {
    throw new EvidenceValidationError(
      'INVALID_IMAGE_SIGNATURE',
      'Assinatura binária da imagem inválida. Apenas arquivos reais JPEG, PNG ou WebP são aceitos.'
    );
  }

  let stripResult: { sanitized: Buffer; removedTags: string[] };
  if (detectedMime === 'image/jpeg') {
    stripResult = stripJpegMetadata(rawBuffer);
  } else if (detectedMime === 'image/png') {
    stripResult = stripPngMetadata(rawBuffer);
  } else {
    stripResult = stripWebpMetadata(rawBuffer);
  }

  const sha256 = crypto.createHash('sha256').update(stripResult.sanitized).digest('hex');
  const sanitizedDataUrl = `data:${detectedMime};base64,${stripResult.sanitized.toString('base64')}`;

  return {
    id,
    type: 'IMAGEM_AMBIENTE',
    sha256,
    mimeType: detectedMime,
    originalBytes: rawBuffer.length,
    sanitizedBytes: stripResult.sanitized.length,
    exifStripped: true,
    removedMetadataTags: stripResult.removedTags,
    publicUrl: null,
    dataUrl: sanitizedDataUrl,
    caption: input.caption.trim(),
    isSyntheticDemo,
    verifiedAt
  };
}

export function verifyEvidenceIntegrity(evidence: SanitizedEvidence): {
  valid: boolean;
  expectedSha256: string;
  computedSha256: string;
} {
  let computedSha256 = '';
  if (evidence.type === 'LINK_PUBLICO' && evidence.publicUrl) {
    computedSha256 = crypto.createHash('sha256').update(evidence.publicUrl, 'utf8').digest('hex');
  } else if (evidence.type === 'IMAGEM_AMBIENTE' && evidence.dataUrl) {
    const base64Part = evidence.dataUrl.split(',')[1] ?? '';
    const buf = Buffer.from(base64Part, 'base64');
    computedSha256 = crypto.createHash('sha256').update(buf).digest('hex');
  }

  return {
    valid: computedSha256 === evidence.sha256,
    expectedSha256: evidence.sha256,
    computedSha256
  };
}
