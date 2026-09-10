import pg from 'pg';

const { Pool } = pg;

export function createPgPool(connectionString?: string): pg.Pool {
  const dsn = connectionString || process.env.DATABASE_URL || 'postgresql://jobinn:jobinn_dev_password@localhost:5432/jobinn';
  return new Pool({
    connectionString: dsn,
    max: 20,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 5000,
  });
}
