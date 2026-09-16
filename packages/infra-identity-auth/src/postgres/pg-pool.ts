import pg from 'pg';

const { Pool } = pg;

export function createPgPool(connectionString?: string): pg.Pool {
  const dsn = connectionString || process.env.DATABASE_URL;
  if (!dsn) {
    throw new Error('DATABASE_URL is required to create a PostgreSQL pool');
  }
  return new Pool({
    connectionString: dsn,
    max: 20,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 5000,
  });
}
