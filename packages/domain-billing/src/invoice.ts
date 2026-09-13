/**
 * @joborc/domain-billing — Invoice Aggregate
 */

import { generateUuidV7 } from './uuid.js';

export type InvoiceStatus = 'draft' | 'open' | 'paid' | 'void' | 'uncollectible';

export interface InvoiceLineItem {
  id: string;
  invoiceId: string;
  lineType: string;
  dimension: string | null;
  description: string;
  quantity: number;
  unitAmountCents: number;
  amountCents: number;
  metadata: Record<string, unknown>;
}

export class Invoice {
  constructor(
    public readonly id: string,
    public readonly organizationId: string,
    public status: InvoiceStatus,
    public currency: string,
    public periodStart: Date,
    public periodEnd: Date,
    public subtotalCents: number,
    public totalCents: number,
    public stripeInvoiceId: string | null = null,
    public hostedInvoiceUrl: string | null = null,
    public pdfBlobKey: string | null = null,
    public lineItems: InvoiceLineItem[] = [],
    public readonly createdAt: Date = new Date(),
    public finalizedAt: Date | null = null,
    public paidAt: Date | null = null
  ) { }

  static createDraft(
    organizationId: string,
    periodStart: Date,
    periodEnd: Date,
    currency = 'usd'
  ): Invoice {
    return new Invoice(
      generateUuidV7(),
      organizationId,
      'draft',
      currency,
      periodStart,
      periodEnd,
      0,
      0
    );
  }

  addLineItem(item: Omit<InvoiceLineItem, 'id' | 'invoiceId'>): void {
    const lineItem: InvoiceLineItem = {
      id: generateUuidV7(),
      invoiceId: this.id,
      ...item,
    };
    this.lineItems.push(lineItem);
    this.recalculateTotals();
  }

  recalculateTotals(): void {
    this.subtotalCents = this.lineItems.reduce((acc, item) => acc + item.amountCents, 0);
    this.totalCents = this.subtotalCents;
  }

  finalize(): void {
    if (this.status !== 'draft') {
      throw new Error(`Cannot finalize invoice in status '${this.status}'`);
    }
    this.status = 'open';
    this.finalizedAt = new Date();
  }

  markPaid(stripeInvoiceId?: string): void {
    this.status = 'paid';
    this.paidAt = new Date();
    if (stripeInvoiceId) {
      this.stripeInvoiceId = stripeInvoiceId;
    }
  }
}
