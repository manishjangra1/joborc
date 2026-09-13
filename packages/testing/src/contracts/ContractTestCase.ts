/**
 * ContractTestCase — schema and definitions for API contract tests
 * Strictly per /docs/09-testing/04-contract-testing.md and /docs/01-engineering/09-api-standards.md
 */

export interface ProblemDetails {
  type: string;
  title: string;
  status: number;
  detail?: string;
  instance?: string;
  code?: string; // e.g. JOBORC-CONFLICT-IDEMPOTENCY
  invalidParams?: Array<{
    name: string;
    reason: string;
  }>;
}

export interface ContractTestCase<TReq = unknown, TRes = unknown> {
  id: string;
  description: string;
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  path: string;
  headers?: Record<string, string>;
  params?: Record<string, string>;
  requestBody?: TReq;
  expectedStatus: number;
  expectedProblemCode?: string;
  validateResponse?: (body: TRes, headers: Headers | Record<string, string>) => void | Promise<void>;
}
