/**
 * OpenApiContractValidator — validates HTTP responses against OpenAPI specifications and Problem+JSON standards
 * Strictly per /docs/09-testing/04-contract-testing.md, /docs/01-engineering/09-api-standards.md, and /docs/01-engineering/06-error-handling-standards.md
 */

import { ProblemDetails } from './ContractTestCase.js';

export class OpenApiContractValidator {
  /**
   * Validate that an error response body complies with Problem+JSON and JOBINN-* code formatting
   */
  public static validateProblemDetails(
    body: unknown,
    expectedStatus?: number,
    expectedCode?: string
  ): asserts body is ProblemDetails {
    if (!body || typeof body !== 'object') {
      throw new Error(`Invalid Problem+JSON response: body must be an object, got ${typeof body}`);
    }

    const problem = body as ProblemDetails;

    if (!problem.type || typeof problem.type !== 'string') {
      throw new Error("Invalid Problem+JSON: missing or non-string 'type' field");
    }
    if (!problem.title || typeof problem.title !== 'string') {
      throw new Error("Invalid Problem+JSON: missing or non-string 'title' field");
    }
    if (typeof problem.status !== 'number' || problem.status < 400 || problem.status > 599) {
      throw new Error(`Invalid Problem+JSON: 'status' must be an HTTP error code (400-599), got ${problem.status}`);
    }
    if (expectedStatus !== undefined && problem.status !== expectedStatus) {
      throw new Error(`Problem+JSON status mismatch: expected ${expectedStatus}, got ${problem.status}`);
    }

    if (problem.code !== undefined) {
      if (typeof problem.code !== 'string' || !problem.code.startsWith('JOBINN-')) {
        throw new Error(`Invalid error code: error code must follow 'JOBINN-*' format, got '${problem.code}'`);
      }
      if (expectedCode !== undefined && problem.code !== expectedCode) {
        throw new Error(`Error code mismatch: expected '${expectedCode}', got '${problem.code}'`);
      }
    }
  }

  /**
   * Validate standard Job response schema fields (PC-01 compliance)
   */
  public static validateJobResponse(body: any): void {
    if (!body || typeof body !== 'object') {
      throw new Error('Expected Job response to be an object');
    }
    const requiredFields = ['id', 'organizationId', 'projectId', 'queueId', 'jobType', 'status', 'priority', 'runAt', 'attemptCount', 'maxAttempts', 'createdAt'];
    for (const field of requiredFields) {
      if (body[field] === undefined) {
        throw new Error(`Missing required field '${field}' in Job response`);
      }
    }
    const validStatuses = ['queued', 'running', 'succeeded', 'failed', 'retrying', 'cancelled'];
    if (!validStatuses.includes(body.status)) {
      throw new Error(`Invalid job status in response: '${body.status}'`);
    }
  }
}
