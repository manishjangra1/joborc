import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { QueueHealthBadge } from '@/components/ui/status-badge';
import { formatNumber } from '@/lib/format';
import type { Queue } from '@/types/models';
import { EmptyState } from '@/components/ui/empty-state';
import { Layers } from 'lucide-react';

interface QueueCardsProps {
  queues: Queue[];
}

export function QueueCards({ queues }: QueueCardsProps) {
  if (queues.length === 0) {
    return (
      <EmptyState
        icon={<Layers className="h-8 w-8" />}
        title="No queues"
        description="Queues appear when workers register or jobs are enqueued."
      />
    );
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {queues.map((q) => (
        <Link key={q.name} href={`/app/queues/${q.name}`}>
          <Card className="h-full transition-colors hover:border-border-strong">
            <CardHeader className="flex-row items-start justify-between space-y-0">
              <div>
                <CardTitle className="font-mono text-base">{q.name}</CardTitle>
                {q.description ? (
                  <p className="mt-1 text-sm text-fg-secondary">{q.description}</p>
                ) : null}
              </div>
              <QueueHealthBadge health={q.health} />
            </CardHeader>
            <CardContent className="grid grid-cols-3 gap-3 text-sm">
              <div>
                <p className="text-fg-muted">Depth</p>
                <p className="font-semibold text-fg">{formatNumber(q.depth)}</p>
              </div>
              <div>
                <p className="text-fg-muted">Active</p>
                <p className="font-semibold text-fg">{formatNumber(q.processing)}</p>
              </div>
              <div>
                <p className="text-fg-muted">Failed</p>
                <p className="font-semibold text-danger">{formatNumber(q.failed)}</p>
              </div>
            </CardContent>
          </Card>
        </Link>
      ))}
    </div>
  );
}
