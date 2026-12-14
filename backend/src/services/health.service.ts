import type { HealthResponse } from '../types/api.js';

/** Returns process liveness information without depending on PostgreSQL. */
export function getHealth(): HealthResponse {
  return {
    status: 'ok',
    service: 'book-library-api',
    checkedAt: new Date().toISOString(),
  };
}
