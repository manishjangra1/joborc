import pg from 'pg';

const { Pool } = pg;

export function createPgPool(connectionString?: string): pg.Pool {
  const dsn = connectionString || process.env.DATABASE_URL || 'postgresql://joborc:joborc_dev_password@localhost:5432/joborc';
  return new Pool({
    connectionString: dsn,
    max: 20,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 5000,
  });
}
