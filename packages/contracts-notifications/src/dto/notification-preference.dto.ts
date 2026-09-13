/**
 * @joborc/contracts-notifications — Notification Preference DTOs
 */

export interface NotificationPreferenceDto {
  organizationId: string;
  emailSpendLimit: boolean;
  emailUsageThreshold: boolean;
  emailInvoiceFinalized: boolean;
  emailJobFailed: boolean;
  updatedAt: string;
}

export interface UpdateNotificationPreferenceRequestDto {
  emailSpendLimit?: boolean;
  emailUsageThreshold?: boolean;
  emailInvoiceFinalized?: boolean;
  emailJobFailed?: boolean;
}
