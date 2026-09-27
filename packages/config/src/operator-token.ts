import { timingSafeEqual } from 'node:crypto';

/**
 * Timing-safe operator token comparison shared by the API and the dashboard
 * operator session route. A length mismatch is rejected without comparing
 * unequal buffers (timingSafeEqual requires equal lengths).
 */
export function operatorTokensMatch(
  expected: string | undefined,
  provided: string | undefined,
): boolean {
  const exp = expected?.trim() ?? '';
  const actual = provided?.trim() ?? '';
  if (!exp || !actual) return false;
  const expectedBuf = Buffer.from(exp);
  const actualBuf = Buffer.from(actual);
  if (expectedBuf.length !== actualBuf.length) return false;
  return timingSafeEqual(expectedBuf, actualBuf);
}
