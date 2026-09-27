'use client';

import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Dialog } from '@joborc/ui';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { operateCopy } from '@/config/operate';
import { ApiError, queuesApi } from '@/lib/api';
import { queryKeys } from '@/lib/query-keys';
import { Loader2 } from 'lucide-react';

interface CreateQueueDialogProps {
  open: boolean;
  onClose: () => void;
  orgId: string;
  projectId: string;
}

export function CreateQueueDialog({
  open,
  onClose,
  orgId,
  projectId,
}: CreateQueueDialogProps) {
  const queryClient = useQueryClient();
  const [formError, setFormError] = useState<string | null>(null);
  const [form, setForm] = useState({
    name: '',
    description: '',
    concurrencyLimit: '5',
    defaultPriority: '0',
  });

  const mutation = useMutation({
    mutationFn: async () => {
      const name = form.name.trim();
      if (!name) throw new ApiError('Queue name is required', 400);
      return queuesApi.create(
        { orgId, projectId },
        {
          name,
          description: form.description.trim() || undefined,
          concurrencyLimit: Number(form.concurrencyLimit) || 5,
          defaultPriority: Number(form.defaultPriority) || 0,
        },
      );
    },
    onSuccess: () => {
      setFormError(null);
      setForm({ name: '', description: '', concurrencyLimit: '5', defaultPriority: '0' });
      void queryClient.invalidateQueries({ queryKey: queryKeys.queues.all(orgId, projectId) });
      onClose();
    },
    onError: (err: unknown) => {
      setFormError(err instanceof ApiError ? err.userMessage : 'Failed to create queue');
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
      title={operateCopy.queues.dialog.title}
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="outline" size="sm" onClick={onClose} disabled={mutation.isPending}>
            {operateCopy.queues.dialog.cancel}
          </Button>
          <Button
            variant="primary"
            size="sm"
            disabled={mutation.isPending || !form.name.trim()}
            onClick={() => mutation.mutate()}
          >
            {mutation.isPending ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              operateCopy.queues.dialog.submit
            )}
          </Button>
        </div>
      }
    >
      <div className="space-y-3 p-1">
        <div>
          <label className="mb-1 block text-xs font-medium text-fg">
            {operateCopy.queues.dialog.nameLabel}
          </label>
          <Input
            value={form.name}
            onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
            placeholder={operateCopy.queues.dialog.namePlaceholder}
            className="font-mono"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-fg">
            {operateCopy.queues.dialog.descriptionLabel}
          </label>
          <Input
            value={form.description}
            onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
            placeholder={operateCopy.queues.dialog.descriptionPlaceholder}
          />
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium text-fg">
              {operateCopy.queues.dialog.concurrencyLabel}
            </label>
            <Input
              type="number"
              value={form.concurrencyLimit}
              onChange={(e) => setForm((f) => ({ ...f, concurrencyLimit: e.target.value }))}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-fg">
              {operateCopy.queues.dialog.priorityLabel}
            </label>
            <Input
              type="number"
              value={form.defaultPriority}
              onChange={(e) => setForm((f) => ({ ...f, defaultPriority: e.target.value }))}
            />
          </div>
        </div>
        {formError ? <p className="text-xs text-danger">{formError}</p> : null}
      </div>
    </Dialog>
  );
}
