'use client';

import * as React from 'react';
import { Dialog } from '@jobinn/ui';
import { Button } from '@/components/ui/button';
import type { WebhookEndpoint } from './types';
import { RotateCw, AlertTriangle, ShieldCheck, Loader2 } from 'lucide-react';

interface RotateSecretDialogProps {
  open: boolean;
  endpoint: WebhookEndpoint | null;
  onClose: () => void;
  onConfirm: (endpointId: string) => Promise<void>;
  isPending: boolean;
}

export function RotateSecretDialog({
  open,
  endpoint,
  onClose,
  onConfirm,
  isPending,
}: RotateSecretDialogProps) {
  if (!endpoint) return null;

  return (
    <Dialog
      open={open}
      onClose={() => {
        if (!isPending) onClose();
      }}
      title={
        <div className="flex items-center gap-2">
          <RotateCw className="h-4 w-4 text-warning" />
          <span className="text-sm font-semibold text-fg">Rotate Signing Secret</span>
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
            onClick={() => onConfirm(endpoint.id)}
            disabled={isPending}
            className="bg-warning hover:bg-warning/90 text-black font-semibold"
          >
            {isPending ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />
                Rotating secret...
              </>
            ) : (
              'Rotate secret now'
            )}
          </Button>
        </div>
      }
    >
      <div className="space-y-3 max-w-md text-xs">
        <div className="flex items-start gap-2.5 rounded-lg border border-warning/30 bg-warning/10 p-3 text-warning">
          <AlertTriangle className="h-5 w-5 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <span className="font-semibold text-fg">Are you sure you want to rotate this secret?</span>
            <p className="text-[11px] text-fg-muted leading-relaxed">
              Rotating creates a new signing secret for <span className="font-mono text-fg">{endpoint.url}</span>.
            </p>
          </div>
        </div>

        <div className="rounded-md border border-border bg-surface p-3 space-y-2">
          <div className="flex items-center gap-2 text-fg font-medium">
            <ShieldCheck className="h-4 w-4 text-success" />
            <span>24-Hour Zero-Downtime Grace Period</span>
          </div>
          <p className="text-[11px] text-fg-muted leading-relaxed">
            Jobinn will dual-sign webhook payloads with both the new secret and the previous secret (ending in …{endpoint.secretLast4}) for 24 hours, giving your backend time to update without dropping webhook deliveries.
          </p>
        </div>

        <p className="text-[11px] text-fg-muted">
          The plaintext secret will be presented to you <strong>once</strong> immediately following rotation.
        </p>
      </div>
    </Dialog>
  );
}
