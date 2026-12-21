import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { SignalService, SignalSortMode } from '../services/signalService';
import {
  GovernmentSphere,
  PostType,
  ReliabilityLevel,
  SignalCategory,
  SignalStatus
} from '../types/domain';

const evidenceInputSchema = z.object({
  type: z.enum(['IMAGEM_AMBIENTE', 'LINK_PUBLICO']),
  base64DataUrl: z.string().optional(),
  publicUrl: z.string().optional(),
  caption: z.string().min(5, 'Descreva brevemente o que a evidência mostra.').max(200),
  impersonalConfirmation: z.boolean()
});

const createSignalSchema = z
  .object({
    portalId: z.string().min(2).max(80).optional(),
    postType: z
      .enum(['ALERTA_AGORA', 'COBRANCA_BAIRRO', 'TRANSPORTE_VIA', 'NOTICIA_PORTAL', 'CONQUISTA'])
      .optional(),
    authorRole: z.enum(['SEGUIDOR_ANONIMO', 'PORTAL_COMUNITARIO']).optional(),
    headline: z.string().min(5, 'Informe um título curto (mínimo 5 caracteres).').max(140).optional(),
    ibgeCode: z.string().regex(/^\d{7}$/, 'Código IBGE deve conter exatamente 7 dígitos numéricos.').optional(),
    customMunicipality: z
      .object({
        name: z.string().min(2, 'Informe o nome do município (mínimo 2 caracteres).').max(100),
        uf: z.string().regex(/^[A-Za-z]{2}$/, 'UF deve conter exatamente 2 letras (ex.: SP, MG, BA).'),
        hasMunicipalGuard: z.boolean().optional()
      })
      .optional(),
    zone: z.string().min(2, 'Informe o bairro ou região (mínimo 2 caracteres).').max(120),
    locationReference: z
      .string()
      .min(5, 'Informe uma referência pública do local (ex.: estação, praça, ponto de ônibus).')
      .max(180),
    category: z.enum([
      'ILUMINACAO_PUBLICA',
      'ENTORNO_ESCOLAR',
      'PONTO_ONIBUS_ESTACAO',
      'TERRENO_IMOVEL_ABANDONADO',
      'AUSENCIA_RONDA_PREVENTIVA',
      'REINCIDENCIA_FURTO_ROUBO_VIA',
      'CONFLITO_PERTURBACAO_ORDEM'
    ]),
    shift: z.enum(['MANHA', 'TARDE', 'NOITE', 'MADRUGADA', 'RECORRENTE']),
    description: z
      .string()
      .min(15, 'Descreva brevemente a condição territorial observada (mínimo 15 caracteres).')
      .max(800, 'Descrição deve ter no máximo 800 caracteres.'),
    evidence: evidenceInputSchema.optional()
  })
  .refine((data) => Boolean(data.ibgeCode || data.customMunicipality), {
    message: 'Selecione um município da lista ou informe o nome e UF de qualquer município brasileiro.',
    path: ['ibgeCode']
  });

const corroborateSchema = z.object({
  shiftObserved: z.enum(['MANHA', 'TARDE', 'NOITE', 'MADRUGADA', 'RECORRENTE']),
  contextNote: z.string().max(300, 'Observação deve ter no máximo 300 caracteres.').optional()
});

const normalizeSchema = z.object({
  reason: z.enum(['JA_NORMALIZOU', 'POSSIVEL_BOATO']),
  note: z.string().max(300, 'Observação deve ter no máximo 300 caracteres.').optional()
});

const protocolCheckinSchema = z.object({
  stage: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4)]),
  channelName: z.string().max(120).optional(),
  externalProtocolCode: z.string().max(60).optional(),
  note: z
    .string()
    .min(5, 'Descreva rapidamente onde foi protocolado (ex.: aberto no SP156 hoje).')
    .max(300)
});

const updateStatusSchema = z.object({
  newStatus: z.enum([
    'SINALIZADO',
    'CONSOLIDADO',
    'COMPETENCIA_MAPEADA',
    'PRAZO_VENCIDO',
    'ESCALONAVEL',
    'ACAO_REGISTRADA',
    'RESOLVIDO'
  ]),
  publicNote: z
    .string()
    .min(8, 'Informe uma justificativa pública curta para a trilha de auditoria (mínimo 8 caracteres).')
    .max(400),
  afterEvidence: evidenceInputSchema.optional()
});

function asyncHandler(fn: (req: Request, res: Response, next: NextFunction) => Promise<void>) {
  return (req: Request, res: Response, next: NextFunction) => {
    fn(req, res, next).catch(next);
  };
}

function resolveAnonymousSessionKey(req: Request): string {
  const headerToken = req.header('x-avp-session');
  if (headerToken && headerToken.trim().length >= 6) {
    return `sess:${headerToken.trim().slice(0, 80)}`;
  }
  const forwarded = req.header('x-forwarded-for')?.split(',')[0]?.trim();
  const ip = forwarded || req.ip || 'anonymous';
  return `ip:${ip}`;
}

export function createApiRouter(service: SignalService): Router {
  const router = Router();

  router.get('/', (_req, res) => {
    res.json({
      name: 'A Voz do Povo — Central Comunitária de Portais de Bairro e Lembrete Real de Cobrança',
      version: '2.3.0',
      hackathon: 'Hackathon de Natal — Papo de Dev RJ 2026 (Segurança Pública)',
      disclaimer:
        'Projeto cívico demonstrativo sem coleta de dados pessoais. Não substitui canais oficiais de emergência (190 / 180 / 181).',
      endpoints: [
        'GET /api/health',
        'GET /api/catalog/portals',
        'GET /api/catalog/municipalities',
        'GET /api/catalog/categories',
        'GET /api/indicators?ibgeCode=3550308',
        'GET /api/signals?portalId=&postType=&ibgeCode=&zone=&category=&sphere=&status=&search=&sort=recentes|populares|cobranca&limit=20&offset=0',
        'GET /api/signals/export?format=csv',
        'GET /api/signals/similar?ibgeCode=&municipalityName=&zone=&category=',
        'POST /api/signals',
        'GET /api/signals/:id',
        'POST /api/signals/:id/corroborate',
        'POST /api/signals/:id/normalize',
        'POST /api/signals/:id/protocol-checkin',
        'PATCH /api/signals/:id/status',
        'GET /api/signals/:id/dossier?format=json|markdown',
        'GET /api/signals/:id/evidence/verify',
        'GET /api/webhooks/whatsapp (Meta Cloud API challenge verification)',
        'POST /api/webhooks/whatsapp (Meta Cloud API + Zap do Bairro simulator ingestion)'
      ]
    });
  });

  router.get(
    '/health',
    asyncHandler(async (_req, res) => {
      await service.init();
      res.json({
        status: 'ok',
        service: 'a-voz-do-povo-api',
        version: '2.3.0',
        storageMode: service.getStorageMode(),
        timestamp: new Date().toISOString(),
        privacyMode: 'ZERO_PII_GUARDRAIL_ACTIVE',
        disclaimer:
          'Protótipo demonstrativo (Hackathon de Natal Papo de Dev RJ 2026). Em emergências, acione 190, 180 ou 181.'
      });
    })
  );

  router.get('/catalog/portals', (_req, res) => {
    const portals = service.listPortals();
    res.json({
      total: portals.length,
      items: portals
    });
  });

  router.get(
    '/catalog/municipalities',
    asyncHandler(async (_req, res) => {
      const municipalities = await service.listMunicipalities();
      res.json({
        total: municipalities.length,
        standard: 'Código IBGE de 7 dígitos + suporte dinâmico a qualquer um dos 5.570 municípios brasileiros',
        items: municipalities
      });
    })
  );

  router.get('/catalog/categories', (_req, res) => {
    const categories = service.listCategories();
    res.json({
      total: categories.length,
      items: categories
    });
  });

  router.get(
    '/indicators',
    asyncHandler(async (req, res) => {
      const ibgeCode = typeof req.query.ibgeCode === 'string' ? req.query.ibgeCode.trim() : undefined;
      const uf = typeof req.query.uf === 'string' ? req.query.uf.trim().toUpperCase() : undefined;
      const items = await service.listIndicators(ibgeCode, uf);
      res.json({
        total: items.length,
        dataClassification: 'DADOS_PUBLICOS_OFICIAIS_AGREGADOS_SEM_PII',
        methodologicalNote:
          'Cada indicador declara explicitamente seu escopo (MUNICIPAL, ESTADUAL ou NACIONAL), unidade e fonte oficial. Não atribua causalidade isolada a partir de um único número.',
        items
      });
    })
  );

  router.get(
    '/signals/export',
    asyncHandler(async (req, res) => {
      const csv = await service.exportSignalsCsv({
        portalId: typeof req.query.portalId === 'string' && req.query.portalId ? req.query.portalId : undefined,
        postType:
          typeof req.query.postType === 'string' && req.query.postType
            ? (req.query.postType as PostType)
            : undefined,
        ibgeCode: typeof req.query.ibgeCode === 'string' && req.query.ibgeCode ? req.query.ibgeCode : undefined,
        zone: typeof req.query.zone === 'string' && req.query.zone ? req.query.zone : undefined,
        search: typeof req.query.search === 'string' ? req.query.search : undefined
      });
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', 'attachment; filename="a-voz-do-povo-dados-abertos.csv"');
      res.send(csv);
    })
  );

  router.get(
    '/signals/similar',
    asyncHandler(async (req, res) => {
      const items = await service.findSimilarSignals({
        ibgeCode: typeof req.query.ibgeCode === 'string' && req.query.ibgeCode ? req.query.ibgeCode : undefined,
        municipalityName:
          typeof req.query.municipalityName === 'string' && req.query.municipalityName
            ? req.query.municipalityName
            : undefined,
        zone: typeof req.query.zone === 'string' ? req.query.zone : undefined,
        category:
          typeof req.query.category === 'string' && req.query.category
            ? (req.query.category as SignalCategory)
            : undefined
      });
      res.json({ total: items.length, items });
    })
  );

  router.get(
    '/signals',
    asyncHandler(async (req, res) => {
      const sortRaw = typeof req.query.sort === 'string' ? req.query.sort : undefined;
      const sort: SignalSortMode | undefined =
        sortRaw === 'recentes' || sortRaw === 'populares' || sortRaw === 'cobranca' ? sortRaw : undefined;

      const limitRaw = typeof req.query.limit === 'string' ? Number.parseInt(req.query.limit, 10) : undefined;
      const offsetRaw = typeof req.query.offset === 'string' ? Number.parseInt(req.query.offset, 10) : undefined;

      const result = await service.listSignals({
        portalId: typeof req.query.portalId === 'string' && req.query.portalId ? req.query.portalId : undefined,
        postType:
          typeof req.query.postType === 'string' && req.query.postType
            ? (req.query.postType as PostType)
            : undefined,
        ibgeCode: typeof req.query.ibgeCode === 'string' && req.query.ibgeCode ? req.query.ibgeCode : undefined,
        zone: typeof req.query.zone === 'string' && req.query.zone ? req.query.zone : undefined,
        category:
          typeof req.query.category === 'string' && req.query.category
            ? (req.query.category as SignalCategory)
            : undefined,
        sphere:
          typeof req.query.sphere === 'string' && req.query.sphere
            ? (req.query.sphere as GovernmentSphere)
            : undefined,
        status:
          typeof req.query.status === 'string' && req.query.status
            ? (req.query.status as SignalStatus)
            : undefined,
        reliabilityLevel:
          typeof req.query.reliabilityLevel === 'string' && req.query.reliabilityLevel
            ? (req.query.reliabilityLevel as ReliabilityLevel)
            : undefined,
        search: typeof req.query.search === 'string' ? req.query.search : undefined,
        sort,
        limit: Number.isFinite(limitRaw) ? limitRaw : undefined,
        offset: Number.isFinite(offsetRaw) ? offsetRaw : undefined
      });
      res.json(result);
    })
  );

  router.post(
    '/signals',
    asyncHandler(async (req, res) => {
      const parsed = createSignalSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Dados de entrada inválidos. Confira os campos obrigatórios.',
            details: parsed.error.issues.map((issue) => ({
              field: issue.path.join('.'),
              message: issue.message
            }))
          }
        });
        return;
      }

      const created = await service.createSignal(parsed.data);
      res.status(201).json(created);
    })
  );

  router.get(
    '/signals/:id',
    asyncHandler(async (req, res) => {
      const signal = await service.getSignalById(String(req.params.id));
      res.json(signal);
    })
  );

  router.post(
    '/signals/:id/corroborate',
    asyncHandler(async (req, res) => {
      const parsed = corroborateSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Dados inválidos para confirmação comunitária.',
            details: parsed.error.issues.map((issue) => ({
              field: issue.path.join('.'),
              message: issue.message
            }))
          }
        });
        return;
      }

      const updated = await service.corroborateSignal(
        String(req.params.id),
        parsed.data,
        resolveAnonymousSessionKey(req)
      );
      res.json(updated);
    })
  );

  router.post(
    '/signals/:id/normalize',
    asyncHandler(async (req, res) => {
      const parsed = normalizeSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Dados inválidos para sinalizar normalização ou contestação.',
            details: parsed.error.issues.map((issue) => ({
              field: issue.path.join('.'),
              message: issue.message
            }))
          }
        });
        return;
      }

      const updated = await service.normalizeOrContestSignal(
        String(req.params.id),
        parsed.data,
        resolveAnonymousSessionKey(req)
      );
      res.json(updated);
    })
  );

  router.post(
    '/signals/:id/protocol-checkin',
    asyncHandler(async (req, res) => {
      const parsed = protocolCheckinSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Dados inválidos para confirmar protocolo real.',
            details: parsed.error.issues.map((issue) => ({
              field: issue.path.join('.'),
              message: issue.message
            }))
          }
        });
        return;
      }

      const updated = await service.recordProtocolCheckin(String(req.params.id), parsed.data);
      res.json(updated);
    })
  );

  router.patch(
    '/signals/:id/status',
    asyncHandler(async (req, res) => {
      const parsed = updateStatusSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Dados inválidos para atualização de status.',
            details: parsed.error.issues.map((issue) => ({
              field: issue.path.join('.'),
              message: issue.message
            }))
          }
        });
        return;
      }

      const updated = await service.updateSignalStatus(
        String(req.params.id),
        parsed.data,
        resolveAnonymousSessionKey(req)
      );
      res.json(updated);
    })
  );

  router.get(
    '/signals/:id/dossier',
    asyncHandler(async (req, res) => {
      const dossier = await service.generateDossier(String(req.params.id));
      const format = typeof req.query.format === 'string' ? req.query.format.toLowerCase() : 'json';

      if (format === 'markdown' || format === 'md') {
        res.setHeader('Content-Type', 'text/markdown; charset=utf-8');
        res.setHeader(
          'Content-Disposition',
          `attachment; filename="dossie-${dossier.protocolCode}.md"`
        );
        res.send(dossier.markdown);
        return;
      }

      res.json(dossier);
    })
  );

  router.get(
    '/signals/:id/evidence/verify',
    asyncHandler(async (req, res) => {
      const verification = await service.verifyEvidence(String(req.params.id));
      res.json(verification);
    })
  );

  // Meta WhatsApp Cloud API Webhook Challenge Verification
  router.get('/webhooks/whatsapp', (req, res) => {
    const mode = typeof req.query['hub.mode'] === 'string' ? req.query['hub.mode'] : '';
    const token = typeof req.query['hub.verify_token'] === 'string' ? req.query['hub.verify_token'] : '';
    const challenge = typeof req.query['hub.challenge'] === 'string' ? req.query['hub.challenge'] : '';
    const expectedToken = process.env.WHATSAPP_VERIFY_TOKEN || 'avozdopovo_demo_verify_token';

    if (mode === 'subscribe' && token === expectedToken && challenge) {
      res.status(200).type('text/plain').send(challenge);
      return;
    }

    res.status(403).json({
      error: {
        code: 'WEBHOOK_VERIFICATION_FAILED',
        message: 'Verificação do webhook WhatsApp falhou. Confira hub.mode, hub.verify_token e hub.challenge.'
      }
    });
  });

  // Meta WhatsApp Cloud API + Built-in "Zap do Bairro" Simulator Ingestion
  router.post(
    '/webhooks/whatsapp',
    asyncHandler(async (req, res) => {
      const result = await service.ingestWhatsAppWebhook(req.body);
      // HTTP 200 for Meta webhook compatibility (avoids infinite retries on PII rejection or emergency redirect)
      const statusCode = result.outcome === 'PUBLISHED' ? 201 : 200;
      res.status(statusCode).json(result);
    })
  );

  return router;
}
