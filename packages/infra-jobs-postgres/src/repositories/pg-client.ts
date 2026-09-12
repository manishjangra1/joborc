/**
 * Shared helpers for Postgres jobs repositories.
 */
import type { Pool, PoolClient, QueryResult, QueryResultRow } from 'pg';
import type { UnitOfWork } from '@jobinn/application-jobs';

export type PgQueryable = Pool | PoolClient;

export function resolveQueryClient(pool: Pool, uow?: UnitOfWork): PgQueryable {
  const fromUow = uow?.getClient?.();
  if (fromUow && typeof (fromUow as PoolClient).query === 'function') {
    return fromUow as PoolClient;
  }
  return pool;
}

export async function query<T extends QueryResultRow = QueryResultRow>(
  client: PgQueryable,
  text: string,
  params?: unknown[],
): Promise<QueryResult<T>> {
  return client.query<T>(text, params);
}

export function isUniqueViolation(err: unknown): boolean {
  return (
    typeof err === 'object' &&
    err !== null &&
    'code' in err &&
    (err as { code: string }).code === '23505'
  );
}

export function codedError(message: string, code: string): Error {
  const err = new Error(message);
  (err as unknown as { code: string }).code = code;
  return err;
}
