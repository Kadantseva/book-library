import cors from '@fastify/cors';
import jwt from '@fastify/jwt';
import Fastify, { type FastifyServerOptions } from 'fastify';
import { readConfig } from './config/env.js';
import { closePool } from './db/pool.js';
import { healthRoutes } from './routes/health.routes.js';
import { authRoutes } from './routes/auth.routes.js';
import { catalogRoutes } from './routes/catalog.routes.js';
import { libraryRoutes } from './routes/library.routes.js';
import type { ApiErrorResponse } from './types/api.js';
import { HttpError } from './types/http-error.js';

export interface BuildAppOptions {
  logger?: FastifyServerOptions['logger'];
}

/** Builds the API server; keeping construction separate makes routes injectable. */
export function buildApp(options: BuildAppOptions = {}) {
  const config = readConfig();
  if (!config.jwtSecret) {
    throw new Error('JWT_SECRET must be set before the API can start.');
  }
  const app = Fastify({ logger: options.logger ?? true });

  app.register(cors, { origin: config.corsOrigin });
  app.register(jwt, {
    secret: config.jwtSecret,
    sign: { algorithm: 'HS256', expiresIn: '1h', iss: 'book-library-api', aud: 'book-library-client' },
    verify: { algorithms: ['HS256'], allowedIss: 'book-library-api', allowedAud: 'book-library-client' },
  });
  app.decorate('authenticate', async function authenticate(request, reply) {
    try {
      await request.jwtVerify();
    } catch {
      const body: ApiErrorResponse = {
        error: { code: 'UNAUTHORIZED', message: 'Требуется действительный токен доступа.' },
      };
      return reply.code(401).send(body);
    }
  });
  app.register(healthRoutes);
  app.register(authRoutes);
  app.register(catalogRoutes);
  app.register(libraryRoutes);
  app.addHook('onClose', closePool);

  app.setNotFoundHandler((_request, reply) => {
    const body: ApiErrorResponse = {
      error: { code: 'NOT_FOUND', message: 'Маршрут не найден.' },
    };
    return reply.code(404).send(body);
  });

  app.setErrorHandler((error, request, reply) => {
    request.log.error({ err: error }, 'API request failed');

    if (error instanceof HttpError) {
      const body: ApiErrorResponse = {
        error: { code: error.code, message: error.message },
      };
      return reply.code(error.statusCode).send(body);
    }

    const errorRecord = typeof error === 'object' && error !== null ? error : undefined;
    const validation = errorRecord && 'validation' in errorRecord && Boolean(errorRecord.validation);

    if (validation) {
      const body: ApiErrorResponse = {
        error: { code: 'VALIDATION_ERROR', message: 'Проверьте переданные данные.' },
      };
      return reply.code(400).send(body);
    }

    const reportedStatus = errorRecord && 'statusCode' in errorRecord && typeof errorRecord.statusCode === 'number'
      ? errorRecord.statusCode
      : undefined;
    const statusCode = reportedStatus && reportedStatus >= 400 && reportedStatus < 500
      ? reportedStatus
      : 500;
    const message = error instanceof Error ? error.message : 'Неизвестная ошибка.';
    const body: ApiErrorResponse = {
      error: {
        code: statusCode === 500 ? 'INTERNAL_ERROR' : 'REQUEST_ERROR',
        message: statusCode === 500 ? 'Внутренняя ошибка сервера.' : message,
      },
    };
    return reply.code(statusCode).send(body);
  });

  return app;
}
