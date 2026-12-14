import { createPool, type DatabasePool } from 'slonik';

let pool: Promise<DatabasePool> | undefined;

/** Returns the shared Slonik pool, created on the first database operation. */
export function getPool(): Promise<DatabasePool> {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error('DATABASE_URL is not set. Copy .env.example to .env and configure PostgreSQL.');
  }

  pool ??= createPool(connectionString);
  return pool;
}

/** Closes the pool when the API server shuts down. */
export async function closePool(): Promise<void> {
  if (pool) {
    const activePool = await pool;
    await activePool.end();
    pool = undefined;
  }
}
