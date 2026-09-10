import type { Metadata } from 'next';
import { PageHeader } from '@/components/ui/page-header';
import { Card, CardContent } from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { pageCopy } from '@/config/copy';
import { mockAudit } from '@/lib/mock-data';
import { formatRelativeTime } from '@/lib/format';

export const metadata: Metadata = {
  title: pageCopy.audit.title,
  description: pageCopy.audit.description,
};

export default function AuditPage() {
  return (
    <>
      <PageHeader
        title={pageCopy.audit.title}
        description={pageCopy.audit.description}
        breadcrumbs={[
          { label: 'Home', href: '/app' },
          { label: 'Audit log' },
        ]}
      />
      <Card>
        <CardContent className="p-0 pt-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>When</TableHead>
                <TableHead>Actor</TableHead>
                <TableHead>Action</TableHead>
                <TableHead>Resource</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {mockAudit.map((e) => (
                <TableRow key={e.id}>
                  <TableCell className="text-fg-muted">
                    {formatRelativeTime(e.createdAt)}
                  </TableCell>
                  <TableCell>{e.actor}</TableCell>
                  <TableCell className="font-mono text-xs">{e.action}</TableCell>
                  <TableCell className="font-mono text-xs text-fg-secondary">
                    {e.resource}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </>
  );
}
