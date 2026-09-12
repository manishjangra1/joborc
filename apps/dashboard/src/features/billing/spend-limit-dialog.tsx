'use client';

import * as React from 'react';
import { useState, useEffect } from 'react';
import { Dialog } from '@jobinn/ui';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { AlertCircle, DollarSign, Loader2, Sliders } from 'lucide-react';
import { billingCopy } from '@/config/observe-manage';
import type { SpendLimitConfig } from './types';

interface SpendLimitDialogProps {
  open: boolean;
  onClose: () => void;
  currentSpendLimit?: SpendLimitConfig | null;
  onSave: (config: SpendLimitConfig) => Promise<void>;
}

export function SpendLimitDialog({
  open,
  onClose,
  currentSpendLimit,
  onSave,
}: SpendLimitDialogProps) {
  const [dollars, setDollars] = useState('');
  const [mode, setMode] = useState<'alert_only' | 'hard_stop'>('alert_only');
  const [overageEnabled, setOverageEnabled] = useState(true);
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      if (currentSpendLimit?.monthlySpendCapCents != null) {
        setDollars(String(currentSpendLimit.monthlySpendCapCents / 100));
      } else {
        setDollars('');
      }
      setMode(currentSpendLimit?.mode || 'alert_only');
      setOverageEnabled(currentSpendLimit?.overageEnabled ?? true);
      setError(null);
    }
  }, [open, currentSpendLimit]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmed = dollars.trim();
    let capCents: number | null = null;

    if (trimmed !== '') {
      const num = Number(trimmed);
      if (Number.isNaN(num) || num < 0) {
        setError('Please enter a valid positive dollar amount');
        return;
      }
      capCents = Math.round(num * 100);
    }

    setIsPending(true);
    try {
      await onSave({
        monthlySpendCapCents: capCents,
        mode,
        overageEnabled,
      });
      onClose();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to update spend limit';
      setError(msg);
    } finally {
      setIsPending(false);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={() => {
        if (!isPending) onClose();
      }}
      title={
        <div className="flex items-center gap-2">
          <Sliders className="h-4 w-4 text-brand" />
          <span>{billingCopy.dialog.spendLimitTitle}</span>
        </div>
      }
      footer={
        <div className="flex items-center justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onClose}
            disabled={isPending}
            className="h-8 text-xs font-mono"
          >
            {billingCopy.dialog.cancel}
          </Button>
          <Button
            type="submit"
            form="spend-limit-form"
            variant="primary"
            size="sm"
            disabled={isPending}
            className="h-8 text-xs font-medium"
          >
            {isPending ? (
              <>
                <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                {billingCopy.dialog.saving}
              </>
            ) : (
              billingCopy.dialog.saveSettings
            )}
          </Button>
        </div>
      }
    >
      <form id="spend-limit-form" onSubmit={handleSubmit} className="space-y-4 text-xs">
        {error ? (
          <div className="flex items-center gap-2 rounded-[var(--jobinn-radius-sm)] border border-danger/20 bg-danger/10 p-2.5 text-danger font-mono text-[11px]">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        ) : null}

        <div className="space-y-1.5">
          <label className="block font-medium text-fg">{billingCopy.dialog.monthlyCapLabel}</label>
          <div className="relative">
            <DollarSign className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-fg-muted" />
            <Input
              type="number"
              min="0"
              step="1"
              value={dollars}
              onChange={(e) => setDollars(e.target.value)}
              placeholder={billingCopy.dialog.monthlyCapPlaceholder}
              className="pl-8 text-xs font-mono"
            />
          </div>
          <p className="text-[11px] text-fg-muted">
            {billingCopy.dialog.monthlyCapHint}
          </p>
        </div>

        <div className="space-y-1.5">
          <label className="block font-medium text-fg">{billingCopy.dialog.enforcementModeLabel}</label>
          <Select
            aria-label="Enforcement Mode"
            value={mode}
            onValueChange={(v) => setMode(v as 'alert_only' | 'hard_stop')}
            options={[
              {
                value: 'alert_only',
                label: billingCopy.dialog.alertOnlyLabel,
              },
              {
                value: 'hard_stop',
                label: billingCopy.dialog.hardStopLabel,
              },
            ]}
          />
        </div>

        <div className="pt-1">
          <label className="flex cursor-pointer items-start gap-2 text-fg">
            <Checkbox
              checked={overageEnabled}
              onChange={(e) => setOverageEnabled(e.target.checked)}
              className="mt-0.5"
            />
            <div>
              <span className="font-medium">{billingCopy.dialog.overageLabel}</span>
              <p className="text-[11px] text-fg-muted">
                {billingCopy.dialog.overageHint}
              </p>
            </div>
          </label>
        </div>
      </form>
    </Dialog>
  );
}
