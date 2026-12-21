import express, { Express, NextFunction, Request, Response } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { SignalService, DomainNotFoundError, DomainValidationError, DomainRateLimitError } from './services/signalService';
import { PiiGuardrailError } from './engines/piiGuardrail';
import { EvidenceValidationError } from './engines/evidenceSanitizer';
import { createApiRouter } from './routes/apiRouter';

export function createApp(service: SignalService): Express {
  const app = express();

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' }
    })
  );

  const corsOriginEnv = (process.env.CORS_ORIGIN || '').trim();
  const allowedOrigins = corsOriginEnv
    ? corsOriginEnv.split(',').map((origin) => origin.trim()).filter(Boolean)
    : [];

  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin || allowedOrigins.length === 0 || allowedOrigins.includes('*')) {
          callback(null, true);
          return;
        }
        if (allowedOrigins.includes(origin)) {
          callback(null, true);
          return;
        }
        callback(new Error('Origem não autorizada pelo CORS.'));
      }
    })
  );

  app.use(express.json({ limit: '512kb' }));

  app.get('/', (_req, res) => {
    res.redirect('/api');
  });

  app.use('/api', createApiRouter(service));

  app.use((_req, res) => {
    res.status(404).json({
      error: {
        code: 'ROUTE_NOT_FOUND',
        message: 'Endpoint não encontrado. Consulte GET /api para listar as rotas disponíveis.'
      }
    });
  });

  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof PiiGuardrailError) {
      res.status(err.statusCode).json({
        error: {
          code: err.code,
          message: err.message,
          violations: err.violations
        }
      });
      return;
    }

    if (err instanceof EvidenceValidationError) {
      res.status(err.statusCode).json({
        error: {
          code: err.code,
          message: err.message
        }
      });
      return;
    }

    if (
      err instanceof DomainValidationError ||
      err instanceof DomainNotFoundError ||
      err instanceof DomainRateLimitError
    ) {
      res.status(err.statusCode).json({
        error: {
          code: err.code,
          message: err.message
        }
      });
      return;
    }

    if (err instanceof SyntaxError && 'status' in err) {
      res.status(400).json({
        error: {
          code: 'INVALID_JSON',
          message: 'Corpo JSON malformado.'
        }
      });
      return;
    }

    const message = err instanceof Error ? err.message : 'Erro interno inesperado.';
    console.error('[A Voz do Povo API Error]', message);
    res.status(500).json({
      error: {
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Falha interna ao processar a requisição. Tente novamente em instantes.'
      }
    });
  });

  return app;
}
