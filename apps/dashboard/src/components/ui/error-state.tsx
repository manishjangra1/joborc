'use client';

import * as React from 'react';
import { Button } from '@/components/ui/button';
import { ApiError } from '@/lib/api';
import { errorMessage } from '@/lib/mappers';
import { AlertTriangle, Lock, LogIn, RefreshCw, WifiOff } from 'lucide-react';

export type ErrorKind =
  | 'validation'
  | 'unauthorized'
  | 'forbidden'
  | 'not_found'
  | 'conflict'
  | 'rate_limit'
  | 'server'
  | 'network'
  | 'unknown';

export function classifyApiError(error: unknown): ErrorKind {
  if (error instanceof TypeError && /fetch|network|failed/i.test(error.message)) {
    return 'network';
  }
  if (!(error instanceof ApiError)) return 'unknown';
  switch (error.status) {
    case 400:
    case 422:
      return 'validation';
    case 401:
      return 'unauthorized';
    case 403:
      return 'forbidden';
    case 404:
      return 'not_found';
    case 409:
      return 'conflict';
    case 429:
      return 'rate_limit';
    default:
      if (error.status >= 500) return 'server';
      return 'unknown';
  }
}

const KIND_COPY: Record<ErrorKind, { title: string; hint?: string }> = {
  validation: { title: 'Invalid request', hint: 'Check your inputs and try again.' },
  unauthorized: { title: 'Session expired', hint: 'Sign in again to continue.' },
  forbidden: { title: 'Permission denied', hint: 'You do not have access to this resource.' },
  not_found: {
    title: 'Not found',
    hint: 'The resource may have been deleted or moved.',
  },
  conflict: { title: 'Conflict', hint: 'Another change may have landed first. Refresh and retry.' },
  rate_limit: { title: 'Too many requests', hint: 'Wait a moment and try again.' },
  server: { title: 'Something went wrong', hint: 'Our systems hit an error. Retry shortly.' },
  network: { title: 'Network error', hint: 'Check your connection and retry.' },
  unknown: { title: 'Request failed', hint: undefined },
};

export interface ErrorStateProps {
  error: unknown;
  onRetry?: () => void;
  onSignIn?: () => void;
  className?: string;
  compact?: boolean;
}

export function ErrorState({ error, onRetry, onSignIn, className, compact }: ErrorStateProps) {
  const kind = classifyApiError(error);
  const copy = KIND_COPY[kind];
  const detail = errorMessage(error);
  const featureDisabled = /feature disabled/i.test(detail);
  const hint = featureDisabled
    ? 'This capability is disabled on the API. Enable the matching JOBORC_FF_* flag (with --env-file .env) and recreate the API container.'
    : copy.hint;
  const Icon =
    kind === 'forbidden'
      ? Lock
      : kind === 'unauthorized'
        ? LogIn
        : kind === 'network'
          ? WifiOff
          : AlertTriangle;

  return (
    <div
      role="alert"
      className={
        className ??
        (compact
          ? 'rounded-md border border-border bg-surface px-3 py-2'
          : 'rounded-lg border border-border bg-surface p-6 text-center space-y-3')
      }
    >
      <div className={`flex ${compact ? 'items-start gap-2' : 'flex-col items-center gap-2'}`}>
        <Icon className="h-4 w-4 shrink-0 text-fg-muted" aria-hidden />
        <div className={compact ? 'min-w-0 flex-1 text-left' : ''}>
          <p className="text-sm font-medium text-fg">{copy.title}</p>
          {detail && !featureDisabled ? (
            <p className="mt-0.5 text-xs text-fg-muted font-mono break-words">{detail}</p>
          ) : null}
          {hint ? <p className="mt-1 text-xs text-fg-secondary">{hint}</p> : null}
        </div>
      </div>
      <div className={`flex gap-2 ${compact ? 'mt-2' : 'justify-center'}`}>
        {kind === 'unauthorized' && onSignIn ? (
          <Button variant="primary" size="sm" onClick={onSignIn} className="h-8 text-xs">
            Sign in
          </Button>
        ) : null}
        {onRetry && kind !== 'forbidden' && kind !== 'unauthorized' ? (
          <Button variant="outline" size="sm" onClick={onRetry} className="h-8 gap-1.5 text-xs font-mono">
            <RefreshCw className="h-3 w-3" />
            Retry
          </Button>
        ) : null}
      </div>
    </div>
  );
}
