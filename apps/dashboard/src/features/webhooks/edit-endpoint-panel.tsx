'use client';

import * as React from 'react';
import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { EventMultiSelect } from './event-multiselect';
import type { WebhookEndpoint } from './types';
import { Webhook, Loader2, AlertCircle, Pencil, X } from 'lucide-react';

interface EditEndpointPanelProps {
  endpoint: WebhookEndpoint;
  onClose: () => void;
  onSubmit: (params: {
    url?: string;
    description?: string;
    status?: 'enabled' | 'disabled';
    eventFilters?: string[];
  }) => Promise<void>;
  isPending: boolean;
}

export function EditEndpointPanel({
  endpoint,
  onClose,
  onSubmit,
  isPending,
}: EditEndpointPanelProps) {
  const [url, setUrl] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState<'enabled' | 'disabled'>('enabled');
  const [eventFilters, setEventFilters] = useState<string[]>(['*']);
  const [validationError, setValidationError] = useState<string | null>(null);

  useEffect(() => {
    if (endpoint) {
      setUrl(endpoint.url || '');
      setDescription(endpoint.description || '');
      setStatus(endpoint.status || 'enabled');
      setEventFilters(
        endpoint.eventFilters && endpoint.eventFilters.length > 0
          ? endpoint.eventFilters
          : ['*']
      );
      setValidationError(null);
    }
  }, [endpoint]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError(null);

    const trimmedUrl = url.trim();
    if (!trimmedUrl) {
      setValidationError('Endpoint URL is required.');
      return;
    }

    try {
      const parsed = new URL(trimmedUrl);
      if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
        setValidationError('URL must use HTTP or HTTPS protocol.');
        return;
      }
    } catch {
      setValidationError('Please enter a valid URL.');
      return;
    }

    if (eventFilters.length === 0) {
      setValidationError('Please select at least one event filter topic (or all events).');
      return;
    }

    try {
      await onSubmit({
        url: trimmedUrl,
        description: description.trim() || undefined,
        status,
        eventFilters: eventFilters.includes('*') ? [] : eventFilters,
      });
      onClose();
    } catch (err: unknown) {
      setValidationError(
        err instanceof Error ? err.message : 'Failed to update webhook endpoint.'
      );
    }
  };

  return (
    <div className="h-full flex flex-col rounded-lg border border-border bg-surface text-fg overflow-hidden shadow-sm">
      {/* Header */}
      <div className="shrink-0 flex items-center justify-between border-b border-border px-4 py-3 bg-surface-elevated/30">
        <div className="flex items-center gap-2 min-w-0 pr-2">
          <Pencil className="h-4 w-4 text-brand shrink-0" />
          <div className="min-w-0">
            <h3 className="text-sm font-semibold tracking-tight text-fg">Edit Webhook Endpoint</h3>
            <p className="text-[11px] text-fg-muted font-mono truncate max-w-[280px]">
              {endpoint.url}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          disabled={isPending}
          className="rounded p-1 text-fg-muted hover:bg-surface-elevated hover:text-fg transition-colors cursor-pointer"
          aria-label="Close panel"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Body */}
      <form onSubmit={handleSubmit} className="flex-1 min-h-0 flex flex-col justify-between overflow-hidden">
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 space-y-4">
          {/* URL Field */}
          <div className="space-y-1">
            <label className="block text-xs font-medium text-fg">
              Endpoint URL <span className="text-danger">*</span>
            </label>
            <Input
              value={url}
              onChange={(e) => {
                setUrl(e.target.value);
                if (validationError) setValidationError(null);
              }}
              placeholder="https://api.yourdomain.com/webhooks/joborc"
              disabled={isPending}
              className="font-mono text-xs"
            />
          </div>

          {/* Description Field */}
          <div className="space-y-1">
            <label className="block text-xs font-medium text-fg">
              Description <span className="text-fg-muted font-normal">(Optional)</span>
            </label>
            <Input
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="e.g. Production alerts service"
              disabled={isPending}
              className="text-xs"
            />
          </div>

          {/* Status Toggle */}
          <div className="space-y-1.5 rounded-md border border-border/80 bg-surface-elevated/40 p-3">
            <label className="block text-xs font-semibold text-fg">Endpoint Status</label>
            <div className="flex items-center gap-4 text-xs">
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="radio"
                  name="endpoint-status-panel"
                  value="enabled"
                  checked={status === 'enabled'}
                  onChange={() => setStatus('enabled')}
                  disabled={isPending}
                  className="text-brand focus:ring-brand"
                />
                <span className="text-fg font-medium">Enabled (Active)</span>
              </label>
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="radio"
                  name="endpoint-status-panel"
                  value="disabled"
                  checked={status === 'disabled'}
                  onChange={() => setStatus('disabled')}
                  disabled={isPending}
                  className="text-brand focus:ring-brand"
                />
                <span className="text-fg-muted">Disabled (Paused)</span>
              </label>
            </div>
          </div>

          {/* Predefined Event Selector */}
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-fg">
              Event Subscriptions <span className="text-danger">*</span>
            </label>
            <EventMultiSelect
              selectedEvents={eventFilters}
              onChange={(evs) => {
                setEventFilters(evs);
                if (validationError) setValidationError(null);
              }}
              disabled={isPending}
            />
          </div>

          {validationError && (
            <div className="flex items-center gap-2 rounded-md bg-danger/10 border border-danger/20 p-2.5 text-xs text-danger">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{validationError}</span>
            </div>
          )}
        </div>

        {/* Actions Footer */}
        <div className="shrink-0 flex items-center justify-end gap-2 border-t border-border/80 px-4 py-3 bg-surface-elevated/20">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onClose}
            disabled={isPending}
            className="h-8 px-3 text-xs font-mono"
          >
            Cancel
          </Button>
          <Button
            type="submit"
            variant="primary"
            size="sm"
            disabled={isPending || !url.trim()}
            className="h-8 gap-1.5 px-3 text-xs font-medium"
          >
            {isPending ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span>Saving…</span>
              </>
            ) : (
              <span>Save changes</span>
            )}
          </Button>
        </div>
      </form>
    </div>
  );
}
