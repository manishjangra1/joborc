'use client';

import * as React from 'react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableHeader,
  TableBody,
  TableHead,
  TableRow,
  TableCell,
} from '@/components/ui/table';
import { formatDate } from '@/lib/format';
import { ExternalLink, FileText, Receipt } from 'lucide-react';
import { billingCopy } from '@/config/observe-manage';
import type { InvoiceItem } from './types';

interface InvoicesTableProps {
  invoices: InvoiceItem[];
  isLoading?: boolean;
}

function centsToDollars(cents?: number | null) {
  if (cents == null || Number.isNaN(cents)) return '—';
  return `$${(cents / 100).toFixed(2)}`;
}

function getInvoiceStatusBadge(status?: string) {
  const normalized = (status || 'paid').toLowerCase();
  switch (normalized) {
    case 'paid':
      return (
        <Badge variant="default" className="bg-success/10 text-success border-success/20 font-mono text-[10px]">
          Paid
        </Badge>
      );
    case 'open':
    case 'pending':
      return (
        <Badge variant="default" className="bg-warning/10 text-warning border-warning/20 font-mono text-[10px]">
          Pending
        </Badge>
      );
    case 'failed':
      return (
        <Badge variant="default" className="bg-danger/10 text-danger border-danger/20 font-mono text-[10px]">
          Failed
        </Badge>
      );
    default:
      return (
        <Badge variant="default" className="font-mono text-[10px]">
          {status || 'Draft'}
        </Badge>
      );
  }
}

export function InvoicesTable({ invoices, isLoading }: InvoicesTableProps) {
  return (
    <Card className="border-border bg-surface">
      <CardHeader className="flex flex-col gap-1 border-b border-border pb-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <CardTitle className="text-sm font-semibold tracking-tight text-fg sm:text-base">
            {billingCopy.invoices.title}
          </CardTitle>
          <CardDescription className="text-xs text-fg-muted mt-0.5">
            {billingCopy.invoices.description}
          </CardDescription>
        </div>
        <div className="flex items-center gap-1.5 text-xs font-mono text-fg-muted">
          <Receipt className="h-3.5 w-3.5" />
          <span>{invoices.length} {invoices.length === 1 ? 'statement' : 'statements'}</span>
        </div>
      </CardHeader>

      <CardContent className="p-0">
        {isLoading ? (
          <div className="space-y-2 p-4">
            <div className="h-6 w-full animate-pulse rounded bg-surface-elevated" />
            <div className="h-6 w-full animate-pulse rounded bg-surface-elevated" />
          </div>
        ) : invoices.length === 0 ? (
          <div className="flex flex-col items-center justify-center p-8 text-center space-y-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-full border border-border bg-surface-elevated text-fg-muted">
              <FileText className="h-4 w-4" />
            </div>
            <p className="text-xs font-medium text-fg">{billingCopy.invoices.emptyTitle}</p>
            <p className="max-w-xs text-[11px] text-fg-muted">
              {billingCopy.invoices.emptyDescription}
            </p>
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow className="border-b border-border bg-surface-elevated/40 text-[11px]">
                <TableHead className="font-semibold text-fg">{billingCopy.invoices.headers.invoice}</TableHead>
                <TableHead className="font-semibold text-fg">{billingCopy.invoices.headers.period}</TableHead>
                <TableHead className="font-semibold text-fg">{billingCopy.invoices.headers.date}</TableHead>
                <TableHead className="font-semibold text-fg">{billingCopy.invoices.headers.amount}</TableHead>
                <TableHead className="font-semibold text-fg">{billingCopy.invoices.headers.status}</TableHead>
                <TableHead className="text-right font-semibold text-fg">{billingCopy.invoices.headers.action}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {invoices.map((inv) => (
                <TableRow key={inv.id} className="border-b border-border/60 text-xs">
                  <TableCell className="font-mono font-medium text-fg">
                    {inv.number || `INV-${inv.id.slice(0, 8).toUpperCase()}`}
                  </TableCell>
                  <TableCell className="font-mono text-[11px] text-fg-secondary">
                    {inv.periodStart && inv.periodEnd
                      ? `${formatDate(inv.periodStart)} → ${formatDate(inv.periodEnd)}`
                      : '—'}
                  </TableCell>
                  <TableCell className="text-fg-secondary">
                    {inv.createdAt ? formatDate(inv.createdAt) : '—'}
                  </TableCell>
                  <TableCell className="font-mono font-medium text-fg">
                    {centsToDollars(inv.totalCents)} {inv.currency?.toUpperCase() || 'USD'}
                  </TableCell>
                  <TableCell>{getInvoiceStatusBadge(inv.status)}</TableCell>
                  <TableCell className="text-right">
                    {inv.hostedInvoiceUrl ? (
                      <a
                        href={inv.hostedInvoiceUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-brand hover:underline underline-offset-2"
                      >
                        <span>{billingCopy.invoices.receipt}</span>
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    ) : (
                      <span className="text-[11px] text-fg-muted">—</span>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}
