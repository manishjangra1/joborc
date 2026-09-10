import type { Metadata } from 'next';
import { PageHeader } from '@/components/ui/page-header';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { pageCopy } from '@/config/copy';
import { mockSchedules } from '@/lib/mock-data';
import { formatRelativeTime } from '@/lib/format';
import { EmptyState } from '@/components/ui/empty-state';
import { CalendarClock } from 'lucide-react';

export const metadata: Metadata = {
  title: pageCopy.schedules.title,
  description: pageCopy.schedules.description,
};

export default function SchedulesPage() {
  return (
    <>
      <PageHeader
        title={pageCopy.schedules.title}
        description={pageCopy.schedules.description}
        breadcrumbs={[
          { label: 'Home', href: '/app' },
          { label: 'Scheduler' },
        ]}
      />
      {mockSchedules.length === 0 ? (
        <EmptyState
          icon={<CalendarClock className="h-8 w-8" />}
          title="No schedules"
          description="Create a cron schedule to enqueue recurring jobs."
        />
      ) : (
        <Card>
          <CardContent className="p-0 pt-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Cron</TableHead>
                  <TableHead>Queue</TableHead>
                  <TableHead>Job type</TableHead>
                  <TableHead>Next run</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {mockSchedules.map((s) => (
                  <TableRow key={s.id}>
                    <TableCell className="font-medium">{s.name}</TableCell>
                    <TableCell className="font-mono text-xs">{s.cron}</TableCell>
                    <TableCell>{s.queue}</TableCell>
                    <TableCell className="font-mono text-xs">{s.jobType}</TableCell>
                    <TableCell className="text-fg-muted">
                      {formatRelativeTime(s.nextRunAt)}
                    </TableCell>
                    <TableCell>
                      <Badge variant={s.enabled ? 'success' : 'muted'}>
                        {s.enabled ? 'enabled' : 'disabled'}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}
    </>
  );
}
