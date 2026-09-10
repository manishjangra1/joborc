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
import { mockLogs } from '@/lib/mock-data';
import { formatRelativeTime } from '@/lib/format';

export const metadata: Metadata = {
  title: pageCopy.logs.title,
  description: pageCopy.logs.description,
};

export default function LogsPage() {
  return (
    <>
      <PageHeader
        title={pageCopy.logs.title}
        description={pageCopy.logs.description}
        breadcrumbs={[{ label: 'Home', href: '/app' }, { label: 'Logs' }]}
      />
      <Card>
        <CardContent className="p-0 pt-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Time</TableHead>
                <TableHead>Level</TableHead>
                <TableHead>Source</TableHead>
                <TableHead>Message</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {mockLogs.map((line) => (
                <TableRow key={line.id}>
                  <TableCell className="whitespace-nowrap text-fg-muted">
                    {formatRelativeTime(line.createdAt)}
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={
                        line.level === 'error'
                          ? 'danger'
                          : line.level === 'warn'
                            ? 'warning'
                            : line.level === 'debug'
                              ? 'muted'
                              : 'info'
                      }
                    >
                      {line.level}
                    </Badge>
                  </TableCell>
                  <TableCell className="font-mono text-xs">{line.source}</TableCell>
                  <TableCell>{line.message}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </>
  );
}
