/**
 * @joborc/domain-billing — Domain Errors
 * Maps to /docs/04-backend/billing/README.md §19 and /docs/01-engineering/06-error-handling-standards.md
 */

export class BillingDomainError extends Error {
  public readonly status: number;
  constructor(
    message: string,
    public readonly code: string,
    public readonly httpStatus: number,
    public readonly retryable = false
  ) {
    super(message);
    this.name = this.constructor.name;
    this.status = httpStatus;
  }
}

export class QuotaExceededError extends BillingDomainError {
  constructor(dimension = 'executions', remaining = 0) {
    super(
      `Commercial quota limit reached for dimension '${dimension}' (remaining: ${remaining}). Please upgrade your plan or enable overage.`,
      'JOBORC-QUOTA-EXCEEDED',
      402, // HTTP 402 Payment Required per ADR
      false
    );
  }
}

export class SpendLimitHitError extends BillingDomainError {
  constructor(spentCents: number, capCents: number) {
    super(
      `Monthly spend cap hit (spent: $${(spentCents / 100).toFixed(2)}, cap: $${(capCents / 100).toFixed(2)}). Enqueue paused per spend limit mode.`,
      'JOBORC-SPEND-LIMIT-HIT',
      402,
      false
    );
  }
}

export class FeatureDisabledError extends BillingDomainError {
  constructor(featureKey: string, planCode: string) {
    super(
      `Feature '${featureKey}' is not enabled on plan '${planCode}'.`,
      'JOBORC-FEATURE-DISABLED',
      403,
      false
    );
  }
}

export class SubscriptionStateInvalidError extends BillingDomainError {
  constructor(message: string) {
    super(message, 'JOBORC-BILLING-SUBSCRIPTION-INVALID', 409, false);
  }
}

export class PaddleSignatureInvalidError extends BillingDomainError {
  constructor(message = 'Invalid Paddle webhook signature') {
    super(message, 'JOBORC-BILLING-PADDLE-SIGNATURE-INVALID', 401, false);
  }
}

/** @deprecated Use PaddleSignatureInvalidError */
export class StripeSignatureInvalidError extends BillingDomainError {
  constructor(message = 'Invalid Stripe webhook signature') {
    super(message, 'JOBORC-BILLING-STRIPE-SIGNATURE-INVALID', 401, false);
  }
}
