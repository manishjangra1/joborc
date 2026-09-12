'use client';

import * as React from 'react';
import { useState, useEffect } from 'react';
import { Drawer } from '@/components/ui/drawer';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { EventMultiSelect } from './event-multiselect';
import type { WebhookEndpoint } from './types';
import { Webhook, Loader2, AlertCircle, Pencil } from 'lucide-react';

interface EditEndpointDrawerProps {
  open: boolean;
  endpoint: WebhookEndpoint | null;
  onClose: () => void;
  onSubmit: (params: {
    url?: string;
    description?: string;
    status?: 'enabled' | 'disabled';
    eventFilters?: string[];
  }) => Promise<void>;
  isPending: boolean;
}

export function EditEndpointDrawer({
  open,
  endpoint,
  onClose,
  onSubmit,
  isPending,
}: EditEndpointDrawerProps) {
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

  if (!endpoint) return null;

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
    <Drawer
      open={open}
      onClose={() => {
        if (!isPending) {
          onClose();
          setValidationError(null);
        }
      }}
      size="lg"
      title={
        <div className="flex items-center gap-2">
          <Webhook className="h-4 w-4 text-brand" />
          <span>Edit Webhook Endpoint</span>
        </div>
      }
      description={`Update configuration and subscribed events for ${endpoint.url}`}
    >
      <form onSubmit={handleSubmit} className="flex h-full flex-col justify-between space-y-5">
        <div className="space-y-4">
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
              placeholder="https://api.yourdomain.com/webhooks/jobinn"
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
                  name="endpoint-status"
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
                  name="endpoint-status"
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

        {/* Footer Actions */}
        <div className="flex items-center justify-end gap-2 border-t border-border/70 pt-4 bg-surface">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onClose}
            disabled={isPending}
            className="h-8 px-3 text-xs"
          >
            Cancel
          </Button>
          <Button
            type="submit"
            variant="primary"
            size="sm"
            disabled={isPending || !url.trim()}
            className="h-8 gap-1.5 px-4 text-xs font-medium"
          >
            {isPending ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span>Saving...</span>
              </>
            ) : (
              <span>Save changes</span>
            )}
          </Button>
        </div>
      </form>
    </Drawer>
  );
}

// Export alias for backward compatibility
export const EditEndpointDialog = EditEndpointDrawer;
