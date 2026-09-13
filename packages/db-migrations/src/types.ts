/**
 * Configuration options for JobOrc database migrations runner.
 * Sourced strictly from environment variables per JOBORC-P3-11 & JOBORC-P12-03.
 */
export interface MigrationRunnerConfig {
  databaseUrl: string;
  migrationsDir: string;
  migrationsTable: string;
  lockTimeoutMs?: number;
  statementTimeoutMs?: number;
  verbose?: boolean;
}

export interface MigrationResult {
  success: boolean;
  appliedCount: number;
  direction: 'up' | 'down' | 'status';
  error?: Error;
}
