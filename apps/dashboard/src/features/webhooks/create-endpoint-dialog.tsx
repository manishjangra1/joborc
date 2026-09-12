'use client';

import * as React from 'react';
import { useState } from 'react';
import { Dialog } from '@jobinn/ui';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { EventMultiSelect } from './event-multiselect';
import { Webhook, Loader2, AlertCircle, Sparkles } from 'lucide-react';

interface CreateEndpointDialogProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (params: { url: string; description?: string; eventFilters?: string[] }) => Promise<void>;
  isPending: boolean;
}

export function CreateEndpointDialog({
  open,
  onClose,
  onSubmit,
  isPending,
}: CreateEndpointDialogProps) {
  const [url, setUrl] = useState('');
  const [description, setDescription] = useState('');
  const [eventFilters, setEventFilters] = useState<string[]>(['*']);
  const [validationError, setValidationError] = useState<string | null>(null);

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
      setValidationError('Please enter a valid URL (e.g. https://api.yourdomain.com/webhooks).');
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
        eventFilters: eventFilters.includes('*') ? undefined : eventFilters,
      });
      // Reset
      setUrl('');
      setDescription('');
      setEventFilters(['*']);
      setValidationError(null);
    } catch (err: unknown) {
      setValidationError(
        err instanceof Error ? err.message : 'Failed to create webhook endpoint.'
      );
    }
  };

  return (
    <Dialog
      open={open}
      onClose={() => {
        if (!isPending) {
          onClose();
          setValidationError(null);
        }
      }}
      title={
        <div className="flex items-center gap-2">
          <Webhook className="h-4 w-4 text-brand" />
          <span className="text-sm font-semibold text-fg">Add Webhook Endpoint</span>
        </div>
      }
      footer={
        <div className="flex items-center justify-end gap-2 w-full">
          <Button
            variant="outline"
            size="sm"
            onClick={onClose}
            disabled={isPending}
          >
            Cancel
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={handleSubmit}
            disabled={isPending || !url.trim()}
          >
            {isPending ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />
                Creating endpoint...
              </>
            ) : (
              'Create endpoint'
            )}
          </Button>
        </div>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4 max-w-xl">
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
          <p className="text-[11px] text-fg-muted">
            The HTTPS destination that will receive signed POST payloads.
          </p>
        </div>

        {/* Description Field */}
        <div className="space-y-1">
          <label className="block text-xs font-medium text-fg">
            Description <span className="text-fg-muted font-normal">(Optional)</span>
          </label>
          <Input
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="e.g. Production alerts service or billing integration"
            disabled={isPending}
            className="text-xs"
          />
        </div>

        {/* Predefined Event Selector */}
        <div className="space-y-1.5">
          <label className="block text-xs font-medium text-fg">
            Event Subscriptions <span className="text-danger">*</span>
          </label>
          <p className="text-[11px] text-fg-muted">
            Select authoritative Jobinn integration events to deliver to this endpoint.
          </p>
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
      </form>
    </Dialog>
  );
}
