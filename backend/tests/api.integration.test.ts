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
    const munJson = (await munRes.json()) as { total: number; items: Array<{ ibgeCode: string; name: string }> };
    assert.ok(munJson.total >= 14);
    assert.ok(munJson.items.some((m) => m.ibgeCode === '3547809' && m.name === 'Santo André'));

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

    // 3b. Sprint 1: busca prévia de pontos semelhantes antes de criar duplicidade
    const simRes = await fetch(
      `${srv.baseUrl}/api/signals/similar?ibgeCode=3550308&category=ILUMINACAO_PUBLICA&zone=Itaquera`
    );
    assert.equal(simRes.status, 200);
    const simJson = (await simRes.json()) as {
      total: number;
      items: Array<{ id: string; protocolCode: string; zone: string; corroborationCount: number }>;
    };
    assert.ok(simJson.total >= 1);
    assert.ok(simJson.items[0].zone.toLowerCase().includes('itaquera'));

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

    // 9. Gerar Dossiê Técnico de Cobrança (JSON com texto pronto + WhatsApp + Markdown)
    const dossierJsonRes = await fetch(`${srv.baseUrl}/api/signals/${newId}/dossier`);
    assert.equal(dossierJsonRes.status, 200);
    const dossierJson = (await dossierJsonRes.json()) as {
      protocolCode: string;
      markdown: string;
      plainTextProtocol: string;
      whatsappMessage: string;
    };
    assert.equal(dossierJson.protocolCode, createdJson.signal.protocolCode);
    assert.ok(dossierJson.markdown.includes('Dossiê Técnico de Cobrança Cívica'));
    assert.ok(dossierJson.markdown.includes('Vozes da Comunidade Registradas'));
    assert.ok(dossierJson.plainTextProtocol.includes(createdJson.signal.protocolCode));
    assert.ok(!dossierJson.plainTextProtocol.includes('## '));
    assert.ok(dossierJson.whatsappMessage.includes(createdJson.signal.protocolCode));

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

    // 11. Sprint 1: Município fora do catálogo (qualquer um dos 5.570 municípios brasileiros, sem Guarda Municipal)
    const customMunRes = await fetch(`${srv.baseUrl}/api/signals`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        customMunicipality: {
          name: 'Ouro Preto',
          uf: 'MG',
          hasMunicipalGuard: false
        },
        zone: 'Bauxita — Entorno da praça central',
        locationReference: 'Passagem de pedestres próximo à escola estadual do bairro',
        category: 'ENTORNO_ESCOLAR',
        shift: 'NOITE',
        description: 'Saída noturna de estudantes sem iluminação adequada e sem patrulhamento preventivo na via.'
      })
    });
    assert.equal(customMunRes.status, 201);
    const customMunJson = (await customMunRes.json()) as {
      signal: {
        id: string;
        municipalityName: string;
        uf: string;
        dePara: { primaryOrgan: string; bureaucracyGapNote: string };
        sla: { escalationLadder: Array<{ level: number; organ: string }> };
      };
    };
    assert.equal(customMunJson.signal.municipalityName, 'Ouro Preto');
    assert.equal(customMunJson.signal.uf, 'MG');
    assert.ok(customMunJson.signal.dePara.primaryOrgan.includes('Ouro Preto'));
    assert.ok(customMunJson.signal.dePara.primaryOrgan.includes('Polícia Militar (MG)'));
    assert.ok(customMunJson.signal.dePara.bureaucracyGapNote.includes('não possui Guarda Municipal'));
    assert.equal(customMunJson.signal.sla.escalationLadder.length, 4);

    const customDossierRes = await fetch(`${srv.baseUrl}/api/signals/${customMunJson.signal.id}/dossier`);
    assert.equal(customDossierRes.status, 200);
    const customDossier = (await customDossierRes.json()) as { plainTextProtocol: string; whatsappMessage: string };
    assert.ok(customDossier.plainTextProtocol.includes('Ouro Preto/MG'));
    assert.ok(customDossier.whatsappMessage.includes('Ouro Preto/MG'));

    // 12. Versão 2.0: Catálogo de Portais Comunitários + filtro na timeline + confirmação real de protocolo (lembrete honesto)
    const portalsRes = await fetch(`${srv.baseUrl}/api/catalog/portals`);
    assert.equal(portalsRes.status, 200);
    const portalsJson = (await portalsRes.json()) as { total: number; items: Array<{ id: string; name: string }> };
    assert.ok(portalsJson.total >= 5);

    const zlFeedRes = await fetch(`${srv.baseUrl}/api/signals?portalId=portal-zl-alerta&sort=cobranca`);
    assert.equal(zlFeedRes.status, 200);
    const zlFeed = (await zlFeedRes.json()) as { total: number; items: Array<{ portal: { id: string } }> };
    assert.ok(zlFeed.total >= 1);
    assert.equal(zlFeed.items[0].portal.id, 'portal-zl-alerta');

    const checkinRes = await fetch(`${srv.baseUrl}/api/signals/${customMunJson.signal.id}/protocol-checkin`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        stage: 1,
        channelName: 'Prefeitura de Ouro Preto — Ouvidoria',
        externalProtocolCode: 'OP-2026-1042',
        note: 'Protocolo aberto hoje no portal da Prefeitura pelos pais da escola.'
      })
    });
    assert.equal(checkinRes.status, 200);
    const checkinJson = (await checkinRes.json()) as {
      protocolTracking: { confirmedStage: number; externalProtocolCode: string };
      sla: { reminderStatus: string; escalationLadder: Array<{ status: string }> };
    };
    assert.equal(checkinJson.protocolTracking.confirmedStage, 1);
    assert.equal(checkinJson.protocolTracking.externalProtocolCode, 'OP-2026-1042');
    assert.equal(checkinJson.sla.reminderStatus, 'AGUARDANDO_PRAZO');
    assert.equal(checkinJson.sla.escalationLadder[0].status, 'CONCLUIDO');
    assert.equal(checkinJson.sla.escalationLadder[1].status, 'FUTURO');

    // 13. Versão 2.1 — Validação das 10 brechas + melhorias de benchmark
    // T1 + T2 + T8: Placa minúscula, endereço "Rua X, 245" e acusação nominal bloqueados (HTTP 422)
    const hardPiiRes = await fetch(`${srv.baseUrl}/api/signals`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ibgeCode: '3550308',
        zone: 'Itaquera',
        locationReference: 'Em frente a Rua das Flores, 245',
        category: 'REINCIDENCIA_FURTO_ROUBO_VIA',
        shift: 'NOITE',
        headline: 'Alerta placa abc-1234',
        description: 'Um sujeito chamado Marcos que mora na frente da padaria passa de moto placa abc1d23.'
      })
    });
    assert.equal(hardPiiRes.status, 422);
    const hardPiiJson = (await hardPiiRes.json()) as { error: { violations: Array<{ type: string }> } };
    const vTypes = new Set(hardPiiJson.error.violations.map((v) => v.type));
    assert.ok(vTypes.has('PLACA_VEICULO'));
    assert.ok(vTypes.has('ENDERECO_RESIDENCIAL'));
    assert.ok(vTypes.has('ACUSACAO_PESSOAL'));

    // T4: Bloqueia pular direto do Passo 0 para Passo 4 no check-in
    const skipStageRes = await fetch(`${srv.baseUrl}/api/signals/sig_demo_sp_003/protocol-checkin`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ stage: 4, note: 'Tentando pular direto para o MP.' })
    });
    assert.equal(skipStageRes.status, 400);

    // T5: Bloqueio anti-spam no servidor (mesma sessão anônima tentando floodar corroborate -> 2ª dá HTTP 429)
    const flood1 = await fetch(`${srv.baseUrl}/api/signals/sig_demo_sp_003/corroborate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-avp-session': 'test-session-alpha' },
      body: JSON.stringify({ shiftObserved: 'NOITE' })
    });
    assert.equal(flood1.status, 200);
    const flood2 = await fetch(`${srv.baseUrl}/api/signals/sig_demo_sp_003/corroborate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-avp-session': 'test-session-alpha' },
      body: JSON.stringify({ shiftObserved: 'NOITE' })
    });
    assert.equal(flood2.status, 429);

    // T6: Alerta antigo (>24h) marcado automaticamente como isStaleAlert = true
    const staleRes = await fetch(`${srv.baseUrl}/api/signals/sig_demo_gru_004`);
    assert.equal(staleRes.status, 200);
    const staleJson = (await staleRes.json()) as { isStaleAlert: boolean; verificationStatus: string };
    assert.equal(staleJson.isStaleAlert, true);
    assert.equal(staleJson.verificationStatus, 'CONFIRMADO_COMUNIDADE');

    // T7: Waze-style "Normalizou / Contestar boato"
    const normRes = await fetch(`${srv.baseUrl}/api/signals/sig_demo_sp_003/normalize`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-avp-session': 'test-session-beta' },
      body: JSON.stringify({ reason: 'JA_NORMALIZOU', note: 'Voltou a funcionar hoje cedo.' })
    });
    assert.equal(normRes.status, 200);
    const normJson = (await normRes.json()) as { normalizationsCount: number };
    assert.equal(normJson.normalizationsCount, 1);

    // T3: Proteção anti-sabotagem no RESOLVIDO (ponto com 7 confirmações exige 2 confirmações independentes!)
    const sab1 = await fetch(`${srv.baseUrl}/api/signals/sig_demo_sp_001/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', 'x-avp-session': 'resolver-1' },
      body: JSON.stringify({ newStatus: 'RESOLVIDO', publicNote: 'Luminarias trocadas na passarela.' })
    });
    assert.equal(sab1.status, 200);
    const sab1Json = (await sab1.json()) as { status: string; resolutionConfirmations: number };
    assert.equal(sab1Json.status, 'ACAO_REGISTRADA');
    assert.equal(sab1Json.resolutionConfirmations, 1);

    const sab2 = await fetch(`${srv.baseUrl}/api/signals/sig_demo_sp_001/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', 'x-avp-session': 'resolver-2' },
      body: JSON.stringify({ newStatus: 'RESOLVIDO', publicNote: 'Confirmado: passei agora e esta tudo aceso!' })
    });
    assert.equal(sab2.status, 200);
    const sab2Json = (await sab2.json()) as { status: string; resolutionConfirmations: number };
    assert.equal(sab2Json.status, 'RESOLVIDO');
    assert.equal(sab2Json.resolutionConfirmations, 2);

    // T9: Aviso informativo de portal (NOTICIA_PORTAL) retorna isInformationalOnly = true
    const infoRes = await fetch(`${srv.baseUrl}/api/signals/sig_demo_sp_002`);
    assert.equal(infoRes.status, 200);
    const infoJson = (await infoRes.json()) as { sla: { isInformationalOnly: boolean } };
    assert.equal(infoJson.sla.isInformationalOnly, true);

    // T10: Busca sem acento ("Brasilandia") + topZones + Exportação CSV de Dados Abertos
    const accentRes = await fetch(`${srv.baseUrl}/api/signals?search=Brasilandia`);
    assert.equal(accentRes.status, 200);
    const accentJson = (await accentRes.json()) as { total: number; summary: { topZones: Array<{ zone: string }> } };
    assert.ok(accentJson.total >= 1);
    assert.ok(accentJson.summary.topZones.length >= 1);

    const csvRes = await fetch(`${srv.baseUrl}/api/signals/export`);
    assert.equal(csvRes.status, 200);
    assert.ok((csvRes.headers.get('content-type') || '').includes('text/csv'));
    const csvText = await csvRes.text();
    assert.ok(csvText.includes('protocolo,origem_demo,portal'));
    assert.ok(csvText.includes('AVP-3550308-0001'));

    // 14. Versão 2.2 — Paginação real (limit/offset) + zero N+1 na listagem (corroborations=[] e voicesCount populado)
    const page1Res = await fetch(`${srv.baseUrl}/api/signals?limit=2&offset=0`);
    assert.equal(page1Res.status, 200);
    const page1 = (await page1Res.json()) as {
      total: number;
      items: Array<{ id: string; voicesCount: number; corroborations: unknown[] }>;
      pagination: { total: number; limit: number; offset: number; hasMore: boolean };
    };
    assert.equal(page1.items.length, 2);
    assert.equal(page1.pagination.limit, 2);
    assert.equal(page1.pagination.offset, 0);
    assert.equal(page1.pagination.hasMore, true);
    assert.ok(page1.pagination.total >= 6);
    assert.equal(page1.items[0].corroborations.length, 0);
    assert.equal(typeof page1.items[0].voicesCount, 'number');

    const page2Res = await fetch(`${srv.baseUrl}/api/signals?limit=2&offset=2`);
    assert.equal(page2Res.status, 200);
    const page2 = (await page2Res.json()) as {
      items: Array<{ id: string }>;
      pagination: { offset: number };
    };
    assert.equal(page2.items.length, 2);
    assert.equal(page2.pagination.offset, 2);
    assert.notEqual(page2.items[0].id, page1.items[0].id);

    // Detalhe individual continua carregando corroborations[] completo e voicesCount coerente
    const detailVoicesRes = await fetch(`${srv.baseUrl}/api/signals/sig_demo_sp_001`);
    assert.equal(detailVoicesRes.status, 200);
    const detailVoices = (await detailVoicesRes.json()) as { voicesCount: number; corroborations: unknown[] };
    assert.ok(detailVoices.corroborations.length >= 2);
    assert.equal(detailVoices.voicesCount, detailVoices.corroborations.length);

    // 15. Versão 2.3 — Bot de WhatsApp (Meta Cloud API Webhook + Simulador "Zap do Bairro")
    const challengeOk = await fetch(
      `${srv.baseUrl}/api/webhooks/whatsapp?hub.mode=subscribe&hub.verify_token=avozdopovo_demo_verify_token&hub.challenge=meta_ok_999`
    );
    assert.equal(challengeOk.status, 200);
    assert.equal(await challengeOk.text(), 'meta_ok_999');

    const challengeBad = await fetch(
      `${srv.baseUrl}/api/webhooks/whatsapp?hub.mode=subscribe&hub.verify_token=wrong_token&hub.challenge=meta_ok_999`
    );
    assert.equal(challengeBad.status, 403);

    // Payload oficial Meta WhatsApp Cloud API (número do remetente descartado, Zero-PII)
    const metaWebhookRes = await fetch(`${srv.baseUrl}/api/webhooks/whatsapp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        object: 'whatsapp_business_account',
        entry: [
          {
            changes: [
              {
                value: {
                  messages: [
                    {
                      from: '5511999990000',
                      type: 'text',
                      text: {
                        body: 'Oi gente, os postes da praça em Itaquera estão todos apagados à noite faz uma semana'
                      }
                    }
                  ]
                }
              }
            ]
          }
        ]
      })
    });
    assert.equal(metaWebhookRes.status, 201);
    const metaJson = (await metaWebhookRes.json()) as {
      ok: boolean;
      outcome: string;
      sourceFormat: string;
      senderPhoneStored: boolean;
      signal: { category: string; shift: string; description: string; dePara: { primarySphere: string } };
    };
    assert.equal(metaJson.ok, true);
    assert.equal(metaJson.outcome, 'PUBLISHED');
    assert.equal(metaJson.sourceFormat, 'META_CLOUD_API');
    assert.equal(metaJson.senderPhoneStored, false);
    assert.equal(metaJson.signal.category, 'ILUMINACAO_PUBLICA');
    assert.equal(metaJson.signal.shift, 'NOITE');
    assert.equal(metaJson.signal.dePara.primarySphere, 'MUNICIPIO');
    assert.ok(!metaJson.signal.description.includes('5511999990000'));

    // Simulador com áudio transcrito + foto JPEG com EXIF -> EXIF removido + SHA-256
    const simZapRes = await fetch(`${srv.baseUrl}/api/webhooks/whatsapp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: 'Ponto de ônibus na saída da estação em Guarulhos sem luz de madrugada',
        sourceMode: 'VOICE_TRANSCRIPT',
        imageBase64DataUrl: buildTinyJpegBase64WithExif(),
        imageCaption: 'Parada sem iluminação na madrugada'
      })
    });
    assert.equal(simZapRes.status, 201);
    const simZapJson = (await simZapRes.json()) as {
      outcome: string;
      signal: {
        category: string;
        shift: string;
        municipalityName: string;
        evidence: { exifStripped: boolean; sha256: string };
      };
    };
    assert.equal(simZapJson.outcome, 'PUBLISHED');
    assert.equal(simZapJson.signal.category, 'PONTO_ONIBUS_ESTACAO');
    assert.equal(simZapJson.signal.shift, 'MADRUGADA');
    assert.equal(simZapJson.signal.municipalityName, 'Guarulhos');
    assert.equal(simZapJson.signal.evidence.exifStripped, true);
    assert.equal(simZapJson.signal.evidence.sha256.length, 64);

    // Bloqueio Zero-PII no Zap (CPF / placa) retorna resposta educativa e não salva
    const zapPiiRes = await fetch(`${srv.baseUrl}/api/webhooks/whatsapp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: 'Moro na Rua das Flores, 245 e meu CPF é 123.456.789-00, vi placa abc-1234 no escuro.'
      })
    });
    assert.equal(zapPiiRes.status, 200);
    const zapPiiJson = (await zapPiiRes.json()) as { ok: boolean; outcome: string; violations: unknown[] };
    assert.equal(zapPiiJson.ok, false);
    assert.equal(zapPiiJson.outcome, 'REJECTED_PII');
    assert.ok(zapPiiJson.violations.length >= 2);

    // Emergência em andamento redireciona para 190
    const zapEmergRes = await fetch(`${srv.baseUrl}/api/webhooks/whatsapp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: 'Socorro tem tiroteio agora na minha rua!'
      })
    });
    assert.equal(zapEmergRes.status, 200);
    const zapEmergJson = (await zapEmergRes.json()) as { ok: boolean; outcome: string; botReply: string };
    assert.equal(zapEmergJson.ok, false);
    assert.equal(zapEmergJson.outcome, 'EMERGENCY_REDIRECT');
    assert.ok(zapEmergJson.botReply.includes('190'));

    // Cidade fora do catálogo (Poá/SP) + bairro "Cidade Kemel" reconhecidos automaticamente via fallback 5.570 municípios
    const poaRes = await fetch(`${srv.baseUrl}/api/webhooks/whatsapp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: 'ponto de ônibus sem iluminação Cidade Kemel Poá horário que mais fica escuro',
        sourceMode: 'VOICE_TRANSCRIPT'
      })
    });
    assert.equal(poaRes.status, 201);
    const poaJson = (await poaRes.json()) as {
      outcome: string;
      signal: { municipalityName: string; uf: string; zone: string; shift: string };
    };
    assert.equal(poaJson.outcome, 'PUBLISHED');
    assert.equal(poaJson.signal.municipalityName, 'Poá');
    assert.equal(poaJson.signal.uf, 'SP');
    assert.equal(poaJson.signal.zone, 'Cidade Kemel');
    assert.equal(poaJson.signal.shift, 'NOITE');
  } finally {
    await srv.close();
  }
});

