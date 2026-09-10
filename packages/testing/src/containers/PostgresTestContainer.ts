/**
 * PostgresTestContainer — Testcontainers and ephemeral database helper for integration tests
 * Strictly per /docs/09-testing/03-integration-testing.md
 */

export interface PostgresContainerOptions {
  image?: string;
  database?: string;
  username?: string;
  password?: string;
  port?: number;
}

export interface PostgresConnectionConfig {
  connectionString: string;
  host: string;
  port: number;
  database: string;
  user: string;
  password?: string;
}

export class PostgresTestContainer {
  private static defaultImage = 'postgres:16-alpine';

  /**
   * Resolve Postgres connection config from environment or defaults
   */
  public static getConnectionConfig(options: PostgresContainerOptions = {}): PostgresConnectionConfig {
    const host = process.env.TEST_POSTGRES_HOST || '127.0.0.1';
    const port = parseInt(process.env.TEST_POSTGRES_PORT || String(options.port || 5432), 10);
    const database = process.env.TEST_POSTGRES_DB || options.database || 'jobinn_test';
    const user = process.env.TEST_POSTGRES_USER || options.username || 'postgres';
    const password = process.env.TEST_POSTGRES_PASSWORD || options.password || 'postgres';
    const connectionString = process.env.DATABASE_URL || `postgres://${user}:${password}@${host}:${port}/${database}`;

    return {
      connectionString,
      host,
      port,
      database,
      user,
      password,
    };
  }

  /**
   * Truncate statements to cleanly reset database between test suites without dropping schema
   */
  public static getTruncateSql(tables: string[] = [
    'jobs.job_attempts',
    'jobs.jobs',
    'jobs.queues',
    'jobs.dead_letter_jobs',
    'jobs.idempotency_keys',
    'jobs.outbox_messages',
    'identity.api_keys',
    'identity.projects',
    'identity.organizations',
    'identity.users',
    'identity.sessions',
    'schedules.schedule_runs',
    'schedules.schedules'
  ]): string {
    return `TRUNCATE TABLE ${tables.join(', ')} CASCADE;`;
  }
}
