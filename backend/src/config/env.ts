import { resolve } from 'node:path';

export interface AppConfig {
  port: number;
  host: string;
  corsOrigin: string;
  jwtSecret: string | undefined;
  uploadDir: string;
}

/** Reads and validates the server settings used by the API process. */
export function readConfig(environment: NodeJS.ProcessEnv = process.env): AppConfig {
  const rawPort = environment.PORT ?? '3000';
  const port = Number(rawPort);

  if (!Number.isInteger(port) || port < 1 || port > 65_535) {
    throw new Error('PORT must be an integer between 1 and 65535.');
  }

  const jwtSecret = environment.JWT_SECRET;

  return {
    port,
    host: environment.HOST ?? '127.0.0.1',
    corsOrigin: environment.CORS_ORIGIN ?? 'http://127.0.0.1:5173',
    jwtSecret,
    uploadDir: resolve(environment.UPLOAD_DIR ?? 'uploads'),
  };
}
