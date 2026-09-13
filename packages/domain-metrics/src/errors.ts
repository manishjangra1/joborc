/**
 * @joborc/domain-metrics — Domain Errors
 */

export class MetricsDomainError extends Error {
  constructor(
    message: string,
    public readonly code: string,
    public readonly httpStatus: number,
    public readonly retryable = false
  ) {
    super(message);
    this.name = this.constructor.name;
  }
}

export class MetricsExportNotFoundError extends MetricsDomainError {
  constructor(id: string) {
    super(`Export job '${id}' not found.`, 'JOBORC-NOT-FOUND', 404, false);
  }
}

export class MetricsValidationError extends MetricsDomainError {
  constructor(message: string) {
    super(message, 'JOBORC-VALIDATION-INVALID', 400, false);
  }
}
