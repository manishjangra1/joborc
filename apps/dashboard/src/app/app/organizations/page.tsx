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
import { getMockSession } from '@/lib/session';
import { Button } from '@/components/ui/button';

export const metadata: Metadata = {
  title: pageCopy.organizations.title,
  description: pageCopy.organizations.description,
};

const members = [
  { email: 'manish@jobinn.dev', role: 'owner', name: 'Manish' },
  { email: 'ci@jobinn.dev', role: 'admin', name: 'CI Bot' },
  { email: 'dev@acme.test', role: 'member', name: 'Dev User' },
];

export default function OrganizationsPage() {
  const session = getMockSession();

  return (
    <>
      <PageHeader
        title={pageCopy.organizations.title}
        description={pageCopy.organizations.description}
        breadcrumbs={[
          { label: 'Home', href: '/app' },
          { label: 'Team' },
        ]}
        actions={
          <Button variant="accent" size="sm">
            Invite member
          </Button>
        }
      />
      <Card className="mb-6">
        <CardContent className="flex flex-col gap-1 pt-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm text-fg-muted">Organization</p>
            <p className="text-lg font-semibold text-fg">
              {session.organizationName}
            </p>
          </div>
          <Badge variant="default">{session.organizationId}</Badge>
        </CardContent>
      </Card>
      <Card>
        <CardContent className="p-0 pt-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Member</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Role</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {members.map((m) => (
                <TableRow key={m.email}>
                  <TableCell className="font-medium">{m.name}</TableCell>
                  <TableCell className="text-fg-secondary">{m.email}</TableCell>
                  <TableCell>
                    <Badge variant="muted">{m.role}</Badge>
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
