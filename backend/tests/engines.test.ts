import test from 'node:test';
import assert from 'node:assert/strict';
import { assertNoPii, PiiGuardrailError, scanFieldsForPii } from '../src/engines/piiGuardrail';
import {
  EvidenceValidationError,
  sanitizeEvidence,
  verifyEvidenceIntegrity
} from '../src/engines/evidenceSanitizer';
import { classifySignalDePara } from '../src/engines/deParaEngine';
import { evaluateReliability } from '../src/engines/reliabilityEngine';
import { evaluateSlaAndEscalation, isTransitionAllowed } from '../src/engines/slaEscalationEngine';
import { findMunicipalityByIbge } from '../src/data/municipalities';
import { matchOfficialIndicators } from '../src/data/officialIndicators';

function buildMinimalJpegWithExifAndComment(secretExifPayload: string): Buffer {
  const soi = Buffer.from([0xff, 0xd8]);
  // APP1 EXIF segment
  const exifData = Buffer.from(`Exif\0\0${secretExifPayload}`, 'ascii');
  const app1Len = Buffer.alloc(2);
  app1Len.writeUInt16BE(exifData.length + 2, 0);
  const app1 = Buffer.concat([Buffer.from([0xff, 0xe1]), app1Len, exifData]);

  // COM comment segment
  const comData = Buffer.from('DEVICE_SERIAL_XYZ', 'ascii');
  const comLen = Buffer.alloc(2);
  comLen.writeUInt16BE(comData.length + 2, 0);
  const com = Buffer.concat([Buffer.from([0xff, 0xfe]), comLen, comData]);

  // Minimal SOS + dummy scan + EOI
  const sos = Buffer.from([0xff, 0xda, 0x00, 0x08, 0x01, 0x01, 0x00, 0x00, 0x3f, 0x00, 0xaa, 0xbb]);
  const eoi = Buffer.from([0xff, 0xd9]);

  return Buffer.concat([soi, app1, com, sos, eoi]);
}

function buildMinimalPngWithExifAndText(): Buffer {
  const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

  const makeChunk = (type: string, data: Buffer) => {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length, 0);
    const typeBuf = Buffer.from(type, 'ascii');
    const crc = Buffer.alloc(4); // Dummy CRC sufficient for structural parser test
    return Buffer.concat([len, typeBuf, data, crc]);
  };

  const ihdr = makeChunk('IHDR', Buffer.alloc(13));
  const exif = makeChunk('eXIf', Buffer.from('GPS_LAT_-23.5505_LON_-46.6333', 'ascii'));
  const text = makeChunk('tEXt', Buffer.from('Author\0SecretUser', 'ascii'));
  const idat = makeChunk('IDAT', Buffer.from([0x08, 0xd7, 0x63, 0x00]));
  const iend = makeChunk('IEND', Buffer.alloc(0));

  return Buffer.concat([sig, ihdr, exif, text, idat, iend]);
}

test('PII Guardrail bloqueia CPF, e-mail, telefone, placa, @perfil e número residencial', () => {
  const violations = scanFieldsForPii({
    description:
      'Meu CPF 123.456.789-00, telefone (11) 98765-4321, email teste@exemplo.com, placa ABC1D23, @usuario_sp, perto da casa nº 452.'
  });

  const types = new Set(violations.map((v) => v.type));
  assert.ok(types.has('CPF'));
  assert.ok(types.has('TELEFONE'));
  assert.ok(types.has('EMAIL'));
  assert.ok(types.has('PLACA_VEICULO'));
  assert.ok(types.has('PERFIL_SOCIAL'));
  assert.ok(types.has('ENDERECO_RESIDENCIAL'));

  assert.throws(() => assertNoPii({ description: 'Contato 11 99888-7766' }), PiiGuardrailError);
});

test('PII Guardrail permite referências públicas e números de emergência/serviço (190, 156, 181)', () => {
  assert.doesNotThrow(() =>
    assertNoPii({
      locationReference: 'Passarela de acesso à Estação Itaquera e ponto de ônibus da avenida principal',
      description:
        'Poste apagado há 15 dias próximo à praça. Já foram abertos pedidos no 156 sem retorno; emergências continuam no 190 e 181.'
    })
  );
});

test('Evidence Sanitizer remove EXIF/GPS e COM de JPEG e gera hash SHA-256 verificável', () => {
  const rawJpeg = buildMinimalJpegWithExifAndComment('GPS_LAT_SECRET_999');
  const base64DataUrl = `data:image/jpeg;base64,${rawJpeg.toString('base64')}`;

  const sanitized = sanitizeEvidence({
    type: 'IMAGEM_AMBIENTE',
    base64DataUrl,
    caption: 'Poste apagado na passarela de acesso',
    impersonalConfirmation: true
  });

  assert.equal(sanitized.exifStripped, true);
  assert.ok(sanitized.removedMetadataTags.includes('JPEG_APP1_EXIF_GPS_XMP'));
  assert.ok(sanitized.removedMetadataTags.includes('JPEG_COM_COMMENT'));
  assert.ok((sanitized.sanitizedBytes ?? 0) < (sanitized.originalBytes ?? 0));

  const decodedOut = Buffer.from(sanitized.dataUrl!.split(',')[1], 'base64');
  assert.equal(decodedOut.includes(Buffer.from('GPS_LAT_SECRET_999', 'ascii')), false);
  assert.equal(decodedOut.includes(Buffer.from('DEVICE_SERIAL_XYZ', 'ascii')), false);

  const check = verifyEvidenceIntegrity(sanitized);
  assert.equal(check.valid, true);
  assert.equal(check.expectedSha256, check.computedSha256);
});

test('Evidence Sanitizer remove chunks eXIf e tEXt de PNG e exige confirmação impessoal', () => {
  const rawPng = buildMinimalPngWithExifAndText();
  const base64DataUrl = `data:image/png;base64,${rawPng.toString('base64')}`;

  assert.throws(
    () =>
      sanitizeEvidence({
        type: 'IMAGEM_AMBIENTE',
        base64DataUrl,
        caption: 'Entorno escolar sem iluminação',
        impersonalConfirmation: false
      }),
    EvidenceValidationError
  );

  const sanitized = sanitizeEvidence({
    type: 'IMAGEM_AMBIENTE',
    base64DataUrl,
    caption: 'Entorno escolar sem iluminação',
    impersonalConfirmation: true
  });

  assert.ok(sanitized.removedMetadataTags.includes('PNG_eXIf'));
  assert.ok(sanitized.removedMetadataTags.includes('PNG_tEXt'));

  const decodedOut = Buffer.from(sanitized.dataUrl!.split(',')[1], 'base64');
  assert.equal(decodedOut.includes(Buffer.from('GPS_LAT_-23.5505', 'ascii')), false);
  assert.equal(decodedOut.includes(Buffer.from('SecretUser', 'ascii')), false);
  assert.equal(verifyEvidenceIntegrity(sanitized).valid, true);
});

test('Motor De/Para classifica corretamente competência Município vs. Estado e escala SLA', () => {
  const sp = findMunicipalityByIbge('3550308')!;
  const ilum = classifySignalDePara('ILUMINACAO_PUBLICA', sp);
  const furto = classifySignalDePara('REINCIDENCIA_FURTO_ROUBO_VIA', sp);

  assert.equal(ilum.primarySphere, 'MUNICIPIO');
  assert.equal(ilum.technicalTaxonomyCode, 'CPTED-ILUM-01');
  assert.equal(furto.primarySphere, 'ESTADO');
  assert.equal(furto.technicalTaxonomyCode, 'SEG-PAT-06');

  // 1. Sem protocolo confirmado (confirmedStage = 0): mesmo após 25 dias, NÃO finge que avançou de órgão!
  const created25DaysAgo = new Date(Date.now() - 25 * 24 * 60 * 60 * 1000).toISOString();
  const slaWithoutProtocol = evaluateSlaAndEscalation(
    {
      status: 'CONSOLIDADO',
      createdAt: created25DaysAgo,
      resolvedAt: null,
      corroborationCount: 4,
      dePara: ilum
    },
    sp
  );

  assert.equal(slaWithoutProtocol.reminderStatus, 'SEM_PROTOCOLO');
  assert.equal(slaWithoutProtocol.isOverdue, false);
  assert.equal(slaWithoutProtocol.escalationLadder[0].status, 'ATUAL');
  assert.equal(slaWithoutProtocol.escalationLadder[1].status, 'FUTURO');
  assert.equal(slaWithoutProtocol.escalationLadder[2].status, 'FUTURO');

  // 2. Com protocolo confirmado no Passo 1 há 15 dias (prazo 10d): Passo 1 concluído, Passo 2 liberado como lembrete, Passo 3 segue futuro!
  const confirmed15DaysAgo = new Date(Date.now() - 15 * 24 * 60 * 60 * 1000).toISOString();
  const slaWithProtocol = evaluateSlaAndEscalation(
    {
      status: 'COMPETENCIA_MAPEADA',
      createdAt: created25DaysAgo,
      resolvedAt: null,
      corroborationCount: 4,
      dePara: ilum,
      protocolTracking: {
        confirmedStage: 1,
        lastConfirmedAt: confirmed15DaysAgo,
        lastConfirmedChannel: 'Portal SP156',
        lastConfirmedNote: 'Protocolado há 15 dias sem resposta.'
      }
    },
    sp
  );

  assert.equal(slaWithProtocol.reminderStatus, 'HORA_DE_COBRAR_PROXIMO');
  assert.equal(slaWithProtocol.isOverdue, true);
  assert.ok(slaWithProtocol.overdueDays >= 4);
  assert.equal(slaWithProtocol.recommendedStatus, 'ESCALONAVEL');
  assert.equal(slaWithProtocol.escalationLadder[0].status, 'CONCLUIDO');
  assert.equal(slaWithProtocol.escalationLadder[1].status, 'DISPONIVEL_ESCALONAMENTO');
  assert.equal(slaWithProtocol.escalationLadder[2].status, 'FUTURO');
  assert.equal(isTransitionAllowed('RESOLVIDO', 'PRAZO_VENCIDO'), false);
  assert.equal(isTransitionAllowed('ESCALONAVEL', 'RESOLVIDO'), true);
});

test('Motor de Confiabilidade calcula pontuação explicável e cruza indicador oficial', () => {
  const matched = matchOfficialIndicators('3550308', 'SP', 'ILUMINACAO_PUBLICA');
  assert.ok(matched.length > 0);

  const initial = evaluateReliability(
    {
      corroborationCount: 1,
      evidence: null,
      category: 'ILUMINACAO_PUBLICA',
      ibgeCode: '3550308',
      uf: 'SP'
    },
    matched
  );
  assert.equal(initial.level, 'SINAL_INICIAL');

  const corroborated = evaluateReliability(
    {
      corroborationCount: 3,
      evidence: null,
      category: 'ILUMINACAO_PUBLICA',
      ibgeCode: '3550308',
      uf: 'SP'
    },
    matched
  );
  assert.equal(corroborated.level, 'CRUZADO_DADO_OFICIAL');
  assert.ok(corroborated.score > initial.score);
});
