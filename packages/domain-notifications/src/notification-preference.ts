/**
 * @joborc/domain-notifications — Notification Preference Entity
 */

export class NotificationPreference {
  constructor(
    public readonly organizationId: string,
    public emailSpendLimit: boolean = true,
    public emailUsageThreshold: boolean = true,
    public emailInvoiceFinalized: boolean = true,
    public emailJobFailed: boolean = false,
    public updatedAt: Date = new Date()
  ) { }

  update(params: {
    emailSpendLimit?: boolean;
    emailUsageThreshold?: boolean;
    emailInvoiceFinalized?: boolean;
    emailJobFailed?: boolean;
  }): void {
    if (params.emailSpendLimit !== undefined) this.emailSpendLimit = params.emailSpendLimit;
    if (params.emailUsageThreshold !== undefined) this.emailUsageThreshold = params.emailUsageThreshold;
    if (params.emailInvoiceFinalized !== undefined) this.emailInvoiceFinalized = params.emailInvoiceFinalized;
    if (params.emailJobFailed !== undefined) this.emailJobFailed = params.emailJobFailed;
    this.updatedAt = new Date();
  }
}
