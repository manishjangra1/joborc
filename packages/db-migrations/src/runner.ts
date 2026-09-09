import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { runner } from 'node-pg-migrate';
import type { MigrationRunnerConfig, MigrationResult } from './types.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * Default configuration per JOBINN-P3-11.
 * Single linear version clock in `pgmigrations` table.
 */
export function getEnvConfig(): MigrationRunnerConfig {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error('DATABASE_URL environment variable is required to run migrations.');
  }

  const lockTimeoutMs = process.env.JOBINN_MIGRATE_LOCK_TIMEOUT
    ? Number.parseInt(process.env.JOBINN_MIGRATE_LOCK_TIMEOUT, 10)
    : 10000;

  const statementTimeoutMs = process.env.JOBINN_MIGRATE_STATEMENT_TIMEOUT
    ? Number.parseInt(process.env.JOBINN_MIGRATE_STATEMENT_TIMEOUT, 10)
    : 30000;

  // Resolve migrations directory relative to package root
  const migrationsDir = path.resolve(__dirname, '../migrations');

  return {
    databaseUrl,
    migrationsDir,
    migrationsTable: 'pgmigrations',
    lockTimeoutMs,
    statementTimeoutMs,
    verbose: process.env.JOBINN_MIGRATE_VERBOSE === 'true',
  };
}

/**
 * Execute migrations in the specified direction.
 */
export async function runMigrations(
  direction: 'up' | 'down' = 'up',
  customConfig?: Partial<MigrationRunnerConfig>
): Promise<MigrationResult> {
  const config = { ...getEnvConfig(), ...customConfig };

  try {
    const executedMigrations = await runner({
      databaseUrl: config.databaseUrl,
      dir: config.migrationsDir,
      migrationsTable: config.migrationsTable,
      direction,
      count: direction === 'down' ? 1 : Number.POSITIVE_INFINITY,
      verbose: config.verbose ?? false,
      singleTransaction: true,
    });

    return {
      success: true,
      appliedCount: Array.isArray(executedMigrations) ? executedMigrations.length : 0,
      direction,
    };
  } catch (err) {
    return {
      success: false,
      appliedCount: 0,
      direction,
      error: err instanceof Error ? err : new Error(String(err)),
    };
  }
}
