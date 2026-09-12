'use client';

import * as React from 'react';
import { useState, useEffect } from 'react';
import { Dialog } from '@jobinn/ui';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { schedulesCopy } from '@/config/observe-manage';
import type { Schedule } from '@/types/models';
import { Loader2 } from 'lucide-react';

interface ScheduleDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  schedule?: Schedule | null;
  onSubmit: (data: {
    name: string;
    cronExpression: string;
    queue: string;
    jobType: string;
  }) => Promise<void>;
}

const COMMON_CRON_PRESETS = [
  { label: 'Every minute', cron: '* * * * *' },
  { label: 'Every 5m', cron: '*/5 * * * *' },
  { label: 'Every hour', cron: '0 * * * *' },
  { label: 'Every day (midnight)', cron: '0 0 * * *' },
  { label: 'Every Monday', cron: '0 0 * * 1' },
];

export function ScheduleDialog({
  open,
  onOpenChange,
  schedule,
  onSubmit,
}: ScheduleDialogProps) {
  const isEditing = Boolean(schedule);
  const [name, setName] = useState('');
  const [cronExpression, setCronExpression] = useState('0 * * * *');
  const [queue, setQueue] = useState('default');
  const [jobType, setJobType] = useState('scheduled.job');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (schedule) {
      setName(schedule.name || '');
      setCronExpression(schedule.cron || '0 * * * *');
      setQueue(schedule.queue || 'default');
      setJobType(schedule.jobType || '');
    } else {
      setName('');
      setCronExpression('0 * * * *');
      setQueue('default');
      setJobType('scheduled.job');
    }
    setError(null);
  }, [schedule, open]);

  const handleSubmit = async () => {
    if (!name.trim()) {
      setError('Schedule name is required');
      return;
    }
    if (!cronExpression.trim()) {
      setError('Cron expression is required');
      return;
    }
    if (!jobType.trim()) {
      setError('Job type is required');
      return;
    }

    try {
      setIsSubmitting(true);
      setError(null);
      await onSubmit({
        name: name.trim(),
        cronExpression: cronExpression.trim(),
        queue: queue.trim() || 'default',
        jobType: jobType.trim(),
      });
      onOpenChange(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save schedule');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={() => {
        if (!isSubmitting) {
          onOpenChange(false);
          setError(null);
        }
      }}
      title={isEditing ? schedulesCopy.dialog.editTitle : schedulesCopy.dialog.title}
      footer={
        <div className="flex justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onOpenChange(false)}
            disabled={isSubmitting}
          >
            {schedulesCopy.dialog.cancel}
          </Button>
          <Button
            type="button"
            variant="primary"
            size="sm"
            disabled={isSubmitting || !name.trim() || !cronExpression.trim() || !jobType.trim()}
            onClick={handleSubmit}
            className="gap-1.5"
          >
            {isSubmitting && <Loader2 className="h-3 w-3 animate-spin" />}
            <span>{isEditing ? schedulesCopy.dialog.save : schedulesCopy.dialog.submit}</span>
          </Button>
        </div>
      }
    >
      <div className="space-y-4 p-1">
        <p className="text-xs text-fg-muted">
          {isEditing
            ? 'Update the cron expression or targeted queue for this recurring schedule.'
            : 'Configure a recurring cron trigger to automatically dispatch jobs into a queue.'}
        </p>
        {error && (
          <div className="rounded-md border border-danger/30 bg-danger/10 p-2.5 text-xs text-danger font-mono">
            {error}
          </div>
        )}

        <div className="space-y-3">
          <div>
            <label className="mb-1 block text-xs font-mono text-fg-muted">
              {schedulesCopy.dialog.nameLabel} <span className="text-danger">*</span>
            </label>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={schedulesCopy.dialog.namePlaceholder}
              disabled={isEditing}
              className="font-mono text-xs"
              required
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-mono text-fg-muted">
              {schedulesCopy.dialog.cronLabel} <span className="text-danger">*</span>
            </label>
            <Input
              value={cronExpression}
              onChange={(e) => setCronExpression(e.target.value)}
              placeholder={schedulesCopy.dialog.cronPlaceholder}
              className="font-mono text-xs"
              required
            />
            {/* Quick Presets */}
            <div className="mt-1.5 flex flex-wrap gap-1">
              {COMMON_CRON_PRESETS.map((p) => (
                <button
                  key={p.cron}
                  type="button"
                  onClick={() => setCronExpression(p.cron)}
                  className="rounded border border-border/80 bg-surface-elevated px-1.5 py-0.5 text-[10px] font-mono text-fg-muted hover:border-brand hover:text-fg cursor-pointer"
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-mono text-fg-muted">
                {schedulesCopy.dialog.queueLabel}
              </label>
              <Input
                value={queue}
                onChange={(e) => setQueue(e.target.value)}
                placeholder={schedulesCopy.dialog.queuePlaceholder}
                className="font-mono text-xs"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-mono text-fg-muted">
                {schedulesCopy.dialog.jobTypeLabel} <span className="text-danger">*</span>
              </label>
              <Input
                value={jobType}
                onChange={(e) => setJobType(e.target.value)}
                placeholder={schedulesCopy.dialog.jobTypePlaceholder}
                className="font-mono text-xs"
                required
              />
            </div>
          </div>
        </div>
      </div>
    </Dialog>
  );
}
