/**
 * @joborc/contracts-billing — Invoice DTOs
 */

export type InvoiceStatus = 'draft' | 'open' | 'paid' | 'void' | 'uncollectible';

export interface InvoiceLineItemDto {
  id: string;
  lineType: string;
  dimension?: string | null;
  description: string;
  quantity: number;
  unitAmountCents: number;
  amountCents: number;
  metadata: Record<string, unknown>;
}

export interface InvoiceDto {
  id: string;
  organizationId: string;
  status: InvoiceStatus;
  currency: string;
  periodStart: string;
  periodEnd: string;
  subtotalCents: number;
  totalCents: number;
  stripeInvoiceId?: string | null;
  hostedInvoiceUrl?: string | null;
  pdfBlobKey?: string | null;
  lineItems: InvoiceLineItemDto[];
  createdAt: string;
  finalizedAt?: string | null;
  paidAt?: string | null;
}

export interface InvoicePreviewRequestDto {
  targetPlanCode?: string;
  targetPlanVersion?: number;
  periodStart?: string;
  periodEnd?: string;
}

export interface InvoicePreviewResponseDto {
  organizationId: string;
  estimatedTotalCents: number;
  currency: string;
  lineItems: InvoiceLineItemDto[];
}
