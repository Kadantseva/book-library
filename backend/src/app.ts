import Fastify from 'fastify';
import cors from '@fastify/cors';

export function buildApp() {
  const app = Fastify({ logger: true });
  app.register(cors, { origin: 'http://127.0.0.1:5173' });
  app.get('/api/health', async () => ({ status: 'ok' as const, service: 'book-library-api' }));
  return app;
}
