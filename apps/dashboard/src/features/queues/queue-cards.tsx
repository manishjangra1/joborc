'use client';

import Link from 'next/link';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Layers, Loader2, Pause, Play } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { Button } from '@/components/ui/button';
import { StatusBadge } from '@/components/ui/status-badge';
import { queuesApi } from '@/lib/api';
import { errorMessage } from '@/lib/mappers';
import type { Queue } from '@/types/models';

interface QueueCardsProps {
  queues: Queue[];
  orgId: string;
  projectId: string;
}

export function QueueCards({ queues, orgId, projectId }: QueueCardsProps) {
  const queryClient = useQueryClient();

  const pauseMutation = useMutation({
    mutationFn: (queueName: string) =>
      queuesApi.pause(queueName, { orgId, projectId }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['queues', orgId, projectId] });
    },
  });

  const resumeMutation = useMutation({
    mutationFn: (queueName: string) =>
      queuesApi.resume(queueName, { orgId, projectId }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['queues', orgId, projectId] });
    },
  });

  if (queues.length === 0) {
    return (
      <EmptyState
        icon={<Layers className="h-8 w-8" />}
        title="No queues"
        description="Queues appear when workers register or jobs are enqueued."
      />
    );
  }

  const actingName =
    pauseMutation.isPending
      ? (pauseMutation.variables as string | undefined)
      : resumeMutation.isPending
        ? (resumeMutation.variables as string | undefined)
        : undefined;

  const actionError = pauseMutation.error || resumeMutation.error;

  return (
    <div className="space-y-3">
      {actionError ? (
        <p className="text-sm text-danger">{errorMessage(actionError)}</p>
      ) : null}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {queues.map((q) => {
          const busy = actingName === q.name;
          return (
            <Card key={q.id || q.name} className="h-full transition-colors hover:border-border-strong">
              <CardHeader className="flex-row items-start justify-between space-y-0">
                <div className="min-w-0">
                  <Link href={`/app/queues/${encodeURIComponent(q.name)}`}>
                    <CardTitle className="font-mono text-base hover:underline">{q.name}</CardTitle>
                  </Link>
                  {q.description ? (
                    <p className="mt-1 text-sm text-fg-secondary">{q.description}</p>
                  ) : null}
                </div>
                <StatusBadge status={q.isPaused ? 'paused' : 'active'} />
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div>
                    <p className="text-fg-muted">Concurrency</p>
                    <p className="font-semibold text-fg">{q.concurrencyLimit}</p>
                  </div>
                  <div>
                    <p className="text-fg-muted">Priority</p>
                    <p className="font-semibold text-fg">{q.defaultPriority}</p>
                  </div>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  className="w-full"
                  disabled={busy}
                  onClick={(e) => {
                    e.preventDefault();
                    if (q.isPaused) {
                      resumeMutation.mutate(q.name);
                    } else {
                      pauseMutation.mutate(q.name);
                    }
                  }}
                >
                  {busy ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : q.isPaused ? (
                    <Play className="h-3.5 w-3.5" />
                  ) : (
                    <Pause className="h-3.5 w-3.5" />
                  )}
                  <span>{q.isPaused ? 'Resume' : 'Pause'}</span>
                </Button>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
