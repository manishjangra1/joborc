import React, { useState, useEffect } from 'react';
import { Drawer, Button, Input, FormField, Badge } from '@jobinn/ui';
import type { QueueRowVM } from '../view-models/queuesVM.js';

export interface QueueDrawerProps {
  queue: QueueRowVM | null;
  open: boolean;
  onClose: () => void;
  onTogglePause?: (queue: QueueRowVM) => Promise<void>;
  onUpdateConcurrency?: (queue: QueueRowVM, newLimit: number) => Promise<void>;
}

export const QueueDrawer: React.FC<QueueDrawerProps> = ({
  queue,
  open,
  onClose,
  onTogglePause,
  onUpdateConcurrency,
}) => {
  const [concurrency, setConcurrency] = useState<number>(queue?.concurrencyLimit || 10);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (queue) {
      setConcurrency(queue.concurrencyLimit);
    }
  }, [queue]);

  if (!queue) return null;

  const handleSaveConcurrency = async () => {
    if (!onUpdateConcurrency || isSubmitting) return;
    setIsSubmitting(true);
    try {
      await onUpdateConcurrency(queue, concurrency);
      onClose();
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggleState = async () => {
    if (!onTogglePause || isSubmitting) return;
    setIsSubmitting(true);
    try {
      await onTogglePause(queue);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title={`Queue: ${queue.name}`}
      position="right"
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--jobinn-space-4, 16px)', padding: 'var(--jobinn-space-2, 8px) 0' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontSize: '0.875rem', color: 'var(--jobinn-color-fg-muted)' }}>Status</span>
          <Badge tone={queue.status === 'active' ? 'success' : 'warning'}>
            {queue.status.toUpperCase()}
          </Badge>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--jobinn-space-2, 8px)' }}>
          <FormField
            id="queue-concurrency-input"
            label="Concurrency Limit"
            hint="Maximum concurrent worker leases allowed on this queue."
          >
            <Input
              id="queue-concurrency-input"
              type="number"
              value={String(concurrency)}
              onChange={(e) => setConcurrency(Number(e.target.value) || 1)}
              inputSize="sm"
            />
          </FormField>
          <Button
            variant="primary"
            size="sm"
            onClick={handleSaveConcurrency}
            disabled={isSubmitting || concurrency === queue.concurrencyLimit}
          >
            Save Concurrency
          </Button>
        </div>

        <div style={{ borderTop: '1px solid var(--jobinn-color-border)', paddingTop: 'var(--jobinn-space-4, 16px)' }}>
          <span style={{ fontSize: '0.875rem', fontWeight: 600, display: 'block', marginBottom: 'var(--jobinn-space-2, 8px)' }}>
            Queue Control
          </span>
          <Button
            variant={queue.status === 'active' ? 'danger' : 'secondary'}
            size="sm"
            onClick={handleToggleState}
            disabled={isSubmitting}
          >
            {queue.status === 'active' ? 'Pause Queue Ingestion' : 'Resume Queue Ingestion'}
          </Button>
        </div>
      </div>
    </Drawer>
  );
};
