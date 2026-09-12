'use client';

import * as React from 'react';
import { useState } from 'react';
import { Dialog } from '@jobinn/ui';
import { Button } from '@/components/ui/button';
import { CodeBlock } from '@/components/ui/code-block';
import { formatRelativeTime } from '@/lib/format';
import { formatWebhookEventShort, getWebhookEventById } from '@jobinn/contracts-notifications';
import type { WebhookDelivery, WebhookEndpoint } from './types';
import {
  Activity,
  RotateCcw,
  Clock,
  Send,
  AlertCircle,
  CheckCircle2,
  Copy,
  Check,
  Code,
  FileText,
  Loader2,
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface DeliveryDetailDialogProps {
  delivery: WebhookDelivery | null;
  endpoint?: WebhookEndpoint | null;
  open: boolean;
  onClose: () => void;
  onReplay: (deliveryId: string) => void;
  isReplaying?: boolean;
}

export function DeliveryDetailDialog({
  delivery,
  endpoint,
  open,
  onClose,
  onReplay,
  isReplaying = false,
}: DeliveryDetailDialogProps) {
  const [activeTab, setActiveTab] = useState<'request' | 'response' | 'headers'>('request');
  const [copied, setCopied] = useState(false);

  if (!delivery) return null;

  const isSuccess =
    delivery.status === 'delivered' ||
    (delivery.httpStatus && delivery.httpStatus >= 200 && delivery.httpStatus < 300);

  const def = getWebhookEventById(delivery.eventType);

  const simulatedHeaders = {
    'Content-Type': 'application/json',
    'User-Agent': 'Jobinn-Webhook-Delivery/1.0',
    'Jobinn-Event-Id': delivery.eventId,
    'Jobinn-Event-Type': delivery.eventType,
    'Jobinn-Delivery-Id': delivery.id,
    'Jobinn-Timestamp': Math.floor(new Date(delivery.createdAt).getTime() / 1000).toString(),
    'Jobinn-Signature': 'v1=••••••••••••••••••••••••••••••••••••••••',
  };

  const payloadString = delivery.payload
    ? JSON.stringify(delivery.payload, null, 2)
    : JSON.stringify(
        {
          eventId: delivery.eventId,
          eventType: delivery.eventType,
          occurredAt: delivery.createdAt,
          organizationId: delivery.organizationId,
          data: {
            info: 'Delivery payload captured at time of event dispatch',
            attempt: delivery.attempt,
          },
        },
        null,
        2
      );

  const handleCopyId = () => {
    void navigator.clipboard.writeText(delivery.id);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={
        <div className="flex items-center gap-2">
          <Activity className="h-4 w-4 text-brand" />
          <span className="text-sm font-semibold text-fg">
            Webhook Delivery Inspection
          </span>
        </div>
      }
      footer={
        <div className="flex items-center justify-between w-full">
          <div className="flex items-center gap-1.5 font-mono text-xs text-fg-muted">
            <span>ID: {delivery.id}</span>
            <button
              type="button"
              onClick={handleCopyId}
              className="text-fg-muted hover:text-fg"
              title="Copy delivery ID"
            >
              {copied ? <Check className="h-3 w-3 text-success" /> : <Copy className="h-3 w-3" />}
            </button>
          </div>

          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={onClose}>
              Close
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={() => onReplay(delivery.id)}
              disabled={isReplaying}
              className="gap-1.5"
            >
              {isReplaying ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <RotateCcw className="h-3.5 w-3.5" />
              )}
              Replay delivery
            </Button>
          </div>
        </div>
      }
    >
      <div className="space-y-4 max-w-2xl">
        {/* Operational Banner */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 rounded-lg border border-border bg-surface-elevated/40 p-3 text-xs">
          <div>
            <span className="text-fg-muted text-[11px] block">Event</span>
            <span className="font-mono font-semibold text-fg">
              {formatWebhookEventShort(delivery.eventType)}
            </span>
          </div>

          <div>
            <span className="text-fg-muted text-[11px] block">Status</span>
            <span
              className={cn(
                'inline-flex items-center gap-1 font-semibold',
                isSuccess ? 'text-success' : 'text-danger'
              )}
            >
              {isSuccess ? (
                <CheckCircle2 className="h-3.5 w-3.5" />
              ) : (
                <AlertCircle className="h-3.5 w-3.5" />
              )}
              {delivery.status}
            </span>
          </div>

          <div>
            <span className="text-fg-muted text-[11px] block">HTTP Response</span>
            <span className="font-mono font-semibold text-fg">
              {delivery.httpStatus ? `HTTP ${delivery.httpStatus}` : 'No response'}
            </span>
          </div>

          <div>
            <span className="text-fg-muted text-[11px] block">Attempts</span>
            <span className="font-mono font-semibold text-fg">
              {delivery.attempt} of {delivery.maxAttempts}
            </span>
          </div>
        </div>

        {/* Destination & Timing Meta */}
        <div className="space-y-1 rounded-md border border-border/70 bg-surface p-2.5 text-xs text-fg-muted">
          {endpoint && (
            <div className="flex items-center gap-2">
              <span className="font-medium text-fg">Destination:</span>
              <span className="font-mono text-fg text-[11px] truncate">{endpoint.url}</span>
            </div>
          )}
          <div className="flex items-center gap-4 text-[11px]">
            <span>
              <strong className="text-fg">Dispatched:</strong> {formatRelativeTime(delivery.createdAt)} ({new Date(delivery.createdAt).toLocaleString()})
            </span>
            {delivery.deliveredAt && (
              <span>
                <strong className="text-fg">Delivered:</strong> {new Date(delivery.deliveredAt).toLocaleTimeString()}
              </span>
            )}
          </div>
        </div>

        {/* Tabs for Request / Response / Headers */}
        <div className="space-y-2">
          <div className="flex items-center gap-1 border-b border-border pb-1">
            <button
              type="button"
              onClick={() => setActiveTab('request')}
              className={cn(
                'flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded transition-colors',
                activeTab === 'request'
                  ? 'bg-surface-elevated text-fg font-semibold'
                  : 'text-fg-muted hover:text-fg'
              )}
            >
              <Code className="h-3.5 w-3.5 text-brand" />
              Request Payload (JSON)
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('headers')}
              className={cn(
                'flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded transition-colors',
                activeTab === 'headers'
                  ? 'bg-surface-elevated text-fg font-semibold'
                  : 'text-fg-muted hover:text-fg'
              )}
            >
              <FileText className="h-3.5 w-3.5" />
              HTTP Headers
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('response')}
              className={cn(
                'flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded transition-colors',
                activeTab === 'response'
                  ? 'bg-surface-elevated text-fg font-semibold'
                  : 'text-fg-muted hover:text-fg'
              )}
            >
              <Send className="h-3.5 w-3.5" />
              Response / Error
            </button>
          </div>

          {/* Tab Content */}
          {activeTab === 'request' && (
            <div className="rounded-lg border border-border overflow-hidden">
              <CodeBlock
                code={payloadString}
                language="json"
                filename="webhook-payload.json"
                showLineNumbers
              />
            </div>
          )}

          {activeTab === 'headers' && (
            <div className="rounded-lg border border-border overflow-hidden bg-surface p-3 font-mono text-xs space-y-1.5">
              {Object.entries(simulatedHeaders).map(([key, value]) => (
                <div key={key} className="flex items-start gap-2">
                  <span className="text-brand font-semibold min-w-[140px]">{key}:</span>
                  <span className="text-fg break-all">{value}</span>
                </div>
              ))}
            </div>
          )}

          {activeTab === 'response' && (
            <div className="rounded-lg border border-border bg-surface p-4 space-y-3 text-xs">
              <div className="flex items-center justify-between border-b border-border/60 pb-2">
                <span className="font-semibold text-fg">HTTP Status</span>
                <span className="font-mono text-fg">
                  {delivery.httpStatus ? `HTTP ${delivery.httpStatus}` : 'Connection failed / timed out'}
                </span>
              </div>

              {delivery.lastError ? (
                <div className="space-y-1">
                  <span className="font-semibold text-danger">Recorded Error Message:</span>
                  <pre className="rounded bg-danger/10 border border-danger/20 p-2.5 font-mono text-xs text-danger whitespace-pre-wrap">
                    {delivery.lastError}
                  </pre>
                </div>
              ) : isSuccess ? (
                <p className="text-success text-xs">
                  Endpoint acknowledged request successfully with 2xx HTTP response.
                </p>
              ) : (
                <p className="text-fg-muted text-xs">
                  No additional error information logged for this attempt.
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    </Dialog>
  );
}
