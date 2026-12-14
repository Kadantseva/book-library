import { buildApp } from './app.js';
import { readConfig } from './config/env.js';

const config = readConfig();
const app = buildApp();

try {
  await app.listen({ port: config.port, host: config.host });
} catch (error) {
  app.log.error(error);
  await app.close();
  process.exitCode = 1;
}

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.once(signal, () => {
    void app.close().catch((error: unknown) => {
      app.log.error(error, 'Failed to close API server cleanly');
      process.exitCode = 1;
    });
  });
}
