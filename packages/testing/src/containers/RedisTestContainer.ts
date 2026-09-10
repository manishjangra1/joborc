/**
 * RedisTestContainer — Testcontainers and ephemeral Redis helper for integration tests
 * Strictly per /docs/09-testing/03-integration-testing.md
 */

export interface RedisContainerOptions {
  image?: string;
  port?: number;
  dbIndex?: number;
}

export interface RedisConnectionConfig {
  url: string;
  host: string;
  port: number;
  dbIndex: number;
}

export class RedisTestContainer {
  private static defaultImage = 'redis:7-alpine';

  /**
   * Resolve Redis connection config from environment or defaults
   */
  public static getConnectionConfig(options: RedisContainerOptions = {}): RedisConnectionConfig {
    const host = process.env.TEST_REDIS_HOST || '127.0.0.1';
    const port = parseInt(process.env.TEST_REDIS_PORT || String(options.port || 6379), 10);
    const dbIndex = options.dbIndex ?? (process.env.TEST_REDIS_DB ? parseInt(process.env.TEST_REDIS_DB, 10) : 0);
    const url = process.env.REDIS_URL || `redis://${host}:${port}/${dbIndex}`;

    return {
      url,
      host,
      port,
      dbIndex,
    };
  }

  /**
   * Return Redis command for clean test teardown
   */
  public static getFlushCommand(): string {
    return 'FLUSHDB';
  }
}
