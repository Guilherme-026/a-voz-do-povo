import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { AddressInfo } from 'node:net';
import { MemorySignalRepository } from '../src/repositories/signalRepository';
import { SignalService } from '../src/services/signalService';
import { createApp } from '../src/app';

async function startTestServer() {
  const repository = new MemorySignalRepository();
  const service = new SignalService(repository);
  await service.init();
  const app = createApp(service);

  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address() as AddressInfo;
  const baseUrl = `http://127.0.0.1:${port}`;

  return {
    baseUrl,
    close: () => new Promise<void>((resolve, reject) => server.close((err) => (err ? reject(err) : resolve())))
  };
}

function buildTinyJpegBase64WithExif(): string {
  const soi = Buffer.from([0xff, 0xd8]);
  const exifData = Buffer.from('Exif\0\0GPS_PRIVATE_TEST', 'ascii');
  const app1Len = Buffer.alloc(2);
  app1Len.writeUInt16BE(exifData.length + 2, 0);
  const app1 = Buffer.concat([Buffer.from([0xff, 0xe1]), app1Len, exifData]);
  const sos = Buffer.from([0xff, 0xda, 0x00, 0x08, 0x01, 0x01, 0x00, 0x00, 0x3f, 0x00, 0x11, 0x22]);
  const eoi = Buffer.from([0xff, 0xd9]);
  return `data:image/jpeg;base64,${Buffer.concat([soi, app1, sos, eoi]).toString('base64')}`;
}

test('API Integration: fluxo ponta a ponta (health, seed, PII 422, criação com EXIF strip, corroboração, status, dossiê e busca vazia)', async () => {
  const srv = await startTestServer();
  try {
    // 1. Healthcheck
    const healthRes = await fetch(`${srv.baseUrl}/api/health`);
    assert.equal(healthRes.status, 200);
    const health = (await healthRes.json()) as { status: string; privacyMode: string };
    assert.equal(health.status, 'ok');
    assert.equal(health.privacyMode, 'ZERO_PII_GUARDRAIL_ACTIVE');

    // 2. Catálogo nacional IBGE + indicadores oficiais reais
    const munRes = await fetch(`${srv.baseUrl}/api/catalog/municipalities`);
    assert.equal(munRes.status, 200);
    const munJson = (await munRes.json()) as { total: number; items: Array<{ ibgeCode: string }> };
    assert.ok(munJson.total >= 5);

    const indRes = await fetch(`${srv.baseUrl}/api/indicators?ibgeCode=3550308`);
    assert.equal(indRes.status, 200);
    const indJson = (await indRes.json()) as { total: number; dataClassification: string };
    assert.ok(indJson.total >= 4);
    assert.equal(indJson.dataClassification, 'DADOS_PUBLICOS_OFICIAIS_AGREGADOS_SEM_PII');

    // 3. Seed sintético + Placar de Pequenas Vitórias
    const listRes = await fetch(`${srv.baseUrl}/api/signals`);
    assert.equal(listRes.status, 200);
    const listJson = (await listRes.json()) as {
      total: number;
      summary: { resolvedSignals: number; syntheticDemoCount: number };
    };
    assert.equal(listJson.total, 6);
    assert.equal(listJson.summary.resolvedSignals, 1);
    assert.equal(listJson.summary.syntheticDemoCount, 6);

    // 4. Caso de borda: filtro sem resultados retorna estado vazio explícito (não erro)
    const emptyRes = await fetch(`${srv.baseUrl}/api/signals?search=TERMO_INEXISTENTE_XYZ`);
    assert.equal(emptyRes.status, 200);
    const emptyJson = (await emptyRes.json()) as { total: number; emptyStateMessage: string | null };
    assert.equal(emptyJson.total, 0);
    assert.ok(emptyJson.emptyStateMessage && emptyJson.emptyStateMessage.length > 10);

    // 5. Caso de borda crítico: PII Guardrail bloqueia CPF com HTTP 422
    const piiRes = await fetch(`${srv.baseUrl}/api/signals`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ibgeCode: '3550308',
        zone: 'Zona Leste — Itaquera / Guaianases',
        locationReference: 'Acesso principal da estação de trem',
        category: 'ILUMINACAO_PUBLICA',
        shift: 'NOITE',
        description: 'Trecho escuro na saída. Meu CPF é 123.456.789-00 e telefone (11) 99999-8888.'
      })
    });
    assert.equal(piiRes.status, 422);
    const piiJson = (await piiRes.json()) as { error: { code: string; violations: Array<{ type: string }> } };
    assert.equal(piiJson.error.code, 'PII_DETECTED');
    assert.ok(piiJson.error.violations.length >= 2);

    // 6. Criação válida com foto JPEG contendo EXIF → EXIF removido + SHA-256 íntegro
    const createRes = await fetch(`${srv.baseUrl}/api/signals`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ibgeCode: '3550308',
        zone: 'Zona Leste — Itaquera / Guaianases',
        locationReference: 'Corredor de acesso ao terminal de ônibus',
        category: 'ILUMINACAO_PUBLICA',
        shift: 'NOITE',
        description: 'Três luminárias apagadas há duas semanas comprometendo a visibilidade dos pedestres no retorno do trabalho.',
        evidence: {
          type: 'IMAGEM_AMBIENTE',
          base64DataUrl: buildTinyJpegBase64WithExif(),
          caption: 'Poste sem iluminação na calçada pública (imagem de teste)',
          impersonalConfirmation: true
        }
      })
    });
    assert.equal(createRes.status, 201);
    const createdJson = (await createRes.json()) as {
      signal: {
        id: string;
        protocolCode: string;
        dePara: { primarySphere: string };
        evidence: { exifStripped: boolean; sha256: string };
        reliability: { score: number; level: string };
      };
      similarActiveSignals: Array<{ id: string }>;
    };
    const newId = createdJson.signal.id;
    assert.equal(createdJson.signal.dePara.primarySphere, 'MUNICIPIO');
    assert.equal(createdJson.signal.evidence.exifStripped, true);
    assert.equal(createdJson.signal.evidence.sha256.length, 64);
    assert.ok(createdJson.similarActiveSignals.length >= 1);

    // 7. Verificar integridade SHA-256 via endpoint dedicado
    const verifyRes = await fetch(`${srv.baseUrl}/api/signals/${newId}/evidence/verify`);
    assert.equal(verifyRes.status, 200);
    const verifyJson = (await verifyRes.json()) as { hasEvidence: boolean; integrity: { valid: boolean } };
    assert.equal(verifyJson.hasEvidence, true);
    assert.equal(verifyJson.integrity.valid, true);

    // 8. Corroboração comunitária ("Também passo por isso")
    const corRes = await fetch(`${srv.baseUrl}/api/signals/${newId}/corroborate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        shiftObserved: 'NOITE',
        contextNote: 'Também passo neste trecho por volta das 21h e segue totalmente escuro.'
      })
    });
    assert.equal(corRes.status, 200);
    const corJson = (await corRes.json()) as { corroborationCount: number; reliability: { level: string } };
    assert.equal(corJson.corroborationCount, 2);
    assert.equal(corJson.reliability.level, 'CRUZADO_DADO_OFICIAL');

    // 9. Gerar Dossiê Técnico de Cobrança (JSON e Markdown)
    const dossierJsonRes = await fetch(`${srv.baseUrl}/api/signals/${newId}/dossier`);
    assert.equal(dossierJsonRes.status, 200);
    const dossierJson = (await dossierJsonRes.json()) as { protocolCode: string; markdown: string };
    assert.equal(dossierJson.protocolCode, createdJson.signal.protocolCode);
    assert.ok(dossierJson.markdown.includes('Dossiê Técnico de Cobrança Cívica'));

    const dossierMdRes = await fetch(`${srv.baseUrl}/api/signals/${newId}/dossier?format=markdown`);
    assert.equal(dossierMdRes.status, 200);
    assert.ok((dossierMdRes.headers.get('content-type') || '').includes('text/markdown'));

    // 10. Avançar status para RESOLVIDO (Pequena Vitória) e bloquear transição inválida depois
    const resolveRes = await fetch(`${srv.baseUrl}/api/signals/${newId}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        newStatus: 'RESOLVIDO',
        publicNote: 'Luminárias substituídas pela equipe municipal após cobrança comunitária.'
      })
    });
    assert.equal(resolveRes.status, 200);

    const invalidTransRes = await fetch(`${srv.baseUrl}/api/signals/${newId}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        newStatus: 'PRAZO_VENCIDO',
        publicNote: 'Tentativa inválida após resolução.'
      })
    });
    assert.equal(invalidTransRes.status, 400);
  } finally {
    await srv.close();
  }
});
