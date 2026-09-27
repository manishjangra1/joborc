'use client';

import * as React from 'react';
import Link from 'next/link';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Building2, FolderGit2, ArrowUpRight } from 'lucide-react';
import { billingCopy } from '@/config/observe-manage';
import { ROUTES } from '@/config/routes';
import type { OrganizationSummary } from './types';

interface OrganizationsBreakdownProps {
  organizations: OrganizationSummary[];
  totalProjects: number;
}

export function OrganizationsBreakdown({
  organizations,
  totalProjects,
}: OrganizationsBreakdownProps) {
  return (
    <Card className="border-border bg-surface">
      <CardHeader className="flex flex-col gap-1 border-b border-border pb-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <CardTitle className="text-sm font-semibold tracking-tight text-fg sm:text-base">
            {billingCopy.orgs.title}
          </CardTitle>
          <CardDescription className="text-xs text-fg-muted mt-0.5">
            {billingCopy.orgs.description}
          </CardDescription>
        </div>
        <div className="flex items-center gap-1.5 text-xs font-mono text-fg-muted">
          <Building2 className="h-3.5 w-3.5" />
          <span>
            {organizations.length} {organizations.length === 1 ? 'org' : 'orgs'} · {totalProjects}{' '}
            {totalProjects === 1 ? 'project' : 'projects'}
          </span>
        </div>
      </CardHeader>

      <CardContent className="p-0">
        {organizations.length === 0 ? (
          <div className="p-6 text-center text-xs text-fg-muted">
            {billingCopy.orgs.empty}
          </div>
        ) : (
          <div className="divide-y divide-border">
            {organizations.map((org) => (
              <div
                key={org.id}
                className="flex flex-col gap-3 p-4 transition-colors hover:bg-surface-elevated/40 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-xs text-fg">{org.name}</span>
                    <span className="font-mono text-[11px] text-fg-muted">({org.slug})</span>
                    {org.role ? (
                      <Badge variant="default" className="text-[10px] uppercase font-mono">
                        {org.role}
                      </Badge>
                    ) : null}
                  </div>
                  <div className="flex items-center gap-1 text-[11px] text-fg-muted">
                    <FolderGit2 className="h-3 w-3" />
                    <span>
                      {org.projectCount} {org.projectCount === 1 ? 'project' : 'projects'} attached
                    </span>
                    {org.projects.length > 0 ? (
                      <span className="text-fg-secondary">
                        ({org.projects.map((p) => p.name).slice(0, 3).join(', ')}
                        {org.projects.length > 3 ? ` +${org.projects.length - 3} more` : ''})
                      </span>
                    ) : null}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <Link
                    href={ROUTES.organizations}
                    className="inline-flex items-center gap-1 rounded-[var(--joborc-radius-sm)] border border-border bg-surface-elevated px-2.5 py-1 text-xs font-medium text-fg-secondary hover:text-fg hover:border-border-hover transition-colors"
                  >
                    <span>{billingCopy.orgs.manageTeam}</span>
                    <ArrowUpRight className="h-3 w-3" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
