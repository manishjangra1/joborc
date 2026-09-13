/**
 * @joborc/domain-notifications — Domain Errors
 */

export class NotificationsDomainError extends Error {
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

export class WebhookUrlInvalidError extends NotificationsDomainError {
  constructor(reason: string) {
    super(
      `Webhook URL is invalid or violates security policies: ${reason}`,
      'JOBORC-WEBHOOK-URL-INVALID',
      400,
      false
    );
  }
}

export class WebhookEndpointNotFoundError extends NotificationsDomainError {
  constructor(id: string) {
    super(`Webhook endpoint '${id}' not found.`, 'JOBORC-NOT-FOUND', 404, false);
  }
}

export class DeliveryNotFoundError extends NotificationsDomainError {
  constructor(id: string) {
    super(`Webhook delivery '${id}' not found.`, 'JOBORC-NOT-FOUND', 404, false);
  }
}

export class InvalidWebhookEventFilterError extends NotificationsDomainError {
  constructor(invalidFilters: string[]) {
    super(
      `Invalid webhook event filter(s): ${invalidFilters.join(', ')}. Events must exist in the authoritative registry or use valid wildcard syntax.`,
      'JOBORC-WEBHOOK-EVENT-INVALID',
      400,
      false
    );
  }
}

