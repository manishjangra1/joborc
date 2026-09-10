'use client';

import React from 'react';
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
import { useTenant } from '@/components/providers/tenant-provider';
import { formatRelativeTime } from '@/lib/format';
import type { AuditEvent } from '@/types/models';

export default function AuditPage() {
  const { user, activeOrg } = useTenant();

  const auditEvents: AuditEvent[] = [
    {
      id: 'aud_session_login',
      actor: user?.email || 'admin@jobinn.io',
      action: 'identity.session.authenticated',
      resource: `org/${activeOrg?.id || 'primary'}`,
      createdAt: new Date().toISOString(),
    },
    {
      id: 'aud_proxy_connect',
      actor: user?.email || 'admin@jobinn.io',
      action: 'bff.proxy.established',
      resource: 'api.v1.router',
      createdAt: new Date(Date.now() - 300000).toISOString(),
    },
  ];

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
              {auditEvents.map((e) => (
                <TableRow key={e.id}>
                  <TableCell className="text-fg-muted text-xs">
                    {formatRelativeTime(e.createdAt)}
                  </TableCell>
                  <TableCell className="text-xs font-medium">{e.actor}</TableCell>
                  <TableCell className="font-mono text-xs text-brand">{e.action}</TableCell>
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
