'use client';

import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Dialog } from '@joborc/ui';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { operateCopy } from '@/config/operate';
import { ApiError, jobsApi } from '@/lib/api';
import { queryKeys } from '@/lib/query-keys';
import { controlSurfaceClass } from '@/components/ui/control-styles';
import { cn } from '@/lib/utils';
import { Loader2 } from 'lucide-react';

interface EnqueueJobDialogProps {
  open: boolean;
  onClose: () => void;
  orgId: string;
  projectId: string;
  defaultQueue?: string;
}

const DEFAULT_PAYLOAD = '{\n  "hello": "world"\n}';

export function EnqueueJobDialog({
  open,
  onClose,
  orgId,
  projectId,
  defaultQueue = 'default',
}: EnqueueJobDialogProps) {
  const queryClient = useQueryClient();
  const [formError, setFormError] = useState<string | null>(null);
  const [form, setForm] = useState({
    queue: defaultQueue,
    jobType: 'demo.ping',
    payload: DEFAULT_PAYLOAD,
    priority: '',
    maxAttempts: '',
    delaySeconds: '',
  });

  const mutation = useMutation({
    mutationFn: async () => {
      let payload: unknown = {};
      try {
        payload = JSON.parse(form.payload.trim() || '{}');
      } catch {
        throw new ApiError('Payload must be valid JSON', 400);
      }
      const data: {
        queue?: string;
        jobType: string;
        payload: unknown;
        priority?: number;
        maxAttempts?: number;
        delaySeconds?: number;
      } = {
        queue: form.queue.trim() || 'default',
        jobType: form.jobType.trim(),
        payload,
      };
      if (form.priority.trim()) data.priority = Number(form.priority);
      if (form.maxAttempts.trim()) data.maxAttempts = Number(form.maxAttempts);
      if (form.delaySeconds.trim()) data.delaySeconds = Number(form.delaySeconds);
      return jobsApi.enqueue({ orgId, projectId }, data);
    },
    onSuccess: () => {
      setFormError(null);
      setForm({
        queue: defaultQueue,
        jobType: 'demo.ping',
        payload: DEFAULT_PAYLOAD,
        priority: '',
        maxAttempts: '',
        delaySeconds: '',
      });
      void queryClient.invalidateQueries({ queryKey: queryKeys.jobs.all(orgId, projectId) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.queues.all(orgId, projectId) });
      onClose();
    },
    onError: (err: unknown) => {
      setFormError(err instanceof ApiError ? err.userMessage : 'Failed to enqueue job');
    },
  });

  return (
    <Dialog
      open={open}
      onClose={() => {
        if (!mutation.isPending) {
          onClose();
          setFormError(null);
        }
      }}
      title={operateCopy.jobs.dialog.title}
      footer={
        <div className="flex justify-end gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={onClose}
            disabled={mutation.isPending}
          >
            {operateCopy.jobs.dialog.cancel}
          </Button>
          <Button
            variant="primary"
            size="sm"
            disabled={mutation.isPending || !form.jobType.trim()}
            onClick={() => mutation.mutate()}
          >
            {mutation.isPending ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              operateCopy.jobs.dialog.submit
            )}
          </Button>
        </div>
      }
    >
      <div className="space-y-3 p-1">
        <div>
          <label className="mb-1 block text-xs font-medium text-fg">
            {operateCopy.jobs.dialog.queueLabel}
          </label>
          <Input
            value={form.queue}
            onChange={(e) => setForm((f) => ({ ...f, queue: e.target.value }))}
            placeholder={operateCopy.jobs.dialog.queuePlaceholder}
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-fg">
            {operateCopy.jobs.dialog.jobTypeLabel}
          </label>
          <Input
            value={form.jobType}
            onChange={(e) => setForm((f) => ({ ...f, jobType: e.target.value }))}
            placeholder={operateCopy.jobs.dialog.jobTypePlaceholder}
            className="font-mono"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-fg">
            {operateCopy.jobs.dialog.payloadLabel}
          </label>
          <textarea
            value={form.payload}
            onChange={(e) => setForm((f) => ({ ...f, payload: e.target.value }))}
            placeholder={operateCopy.jobs.dialog.payloadPlaceholder}
            rows={5}
            className={cn(
              controlSurfaceClass,
              'w-full px-3 py-2 font-mono text-xs text-fg',
            )}
          />
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-fg">
              {operateCopy.jobs.dialog.priorityLabel}
            </label>
            <Input
              type="number"
              value={form.priority}
              onChange={(e) => setForm((f) => ({ ...f, priority: e.target.value }))}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-fg">
              {operateCopy.jobs.dialog.maxAttemptsLabel}
            </label>
            <Input
              type="number"
              value={form.maxAttempts}
              onChange={(e) => setForm((f) => ({ ...f, maxAttempts: e.target.value }))}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-fg">
              {operateCopy.jobs.dialog.delayLabel}
            </label>
            <Input
              type="number"
              value={form.delaySeconds}
              onChange={(e) => setForm((f) => ({ ...f, delaySeconds: e.target.value }))}
            />
          </div>
        </div>
        {formError ? <p className="text-xs text-danger">{formError}</p> : null}
      </div>
    </Dialog>
  );
}
