'use client';

import React, { useState } from 'react';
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
import { useTenant } from '@/components/providers/tenant-provider';
import { Button } from '@/components/ui/button';
import { Building2, Plus, FolderGit2, Settings, ExternalLink } from 'lucide-react';
import { CreateProjectModal } from '@/components/modals/create-project-modal';
import { ManageProjectsModal } from '@/components/modals/manage-projects-modal';

export default function OrganizationsPage() {
  const { user, activeOrg, projects, activeProjectId, setActiveProjectId } = useTenant();
  const [createProjectOpen, setCreateProjectOpen] = useState(false);
  const [manageProjectsOpen, setManageProjectsOpen] = useState(false);

  return (
    <>
      <PageHeader
        title={pageCopy.organizations.title}
        description={pageCopy.organizations.description}
        breadcrumbs={[
          { label: 'Home', href: '/app' },
          { label: 'Organization' },
        ]}
        actions={
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCreateProjectOpen(true)}
              className="flex items-center gap-1.5"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>New Project</span>
            </Button>
            <Button variant="accent" size="sm" className="flex items-center gap-1.5">
              <Plus className="h-3.5 w-3.5" />
              <span>Invite Member</span>
            </Button>
          </div>
        }
      />

      {/* Organization Info Card */}
      <Card className="mb-6">
        <CardContent className="flex flex-col gap-3 pt-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-accent/10 border border-accent/20 text-accent">
              <Building2 className="h-6 w-6" />
            </div>
            <div>
              <p className="text-xs text-fg-muted font-medium uppercase tracking-wider">Active Organization</p>
              <p className="text-lg font-bold text-fg">
                {activeOrg?.name || 'Organization'}
              </p>
              <p className="text-xs text-fg-secondary">
                Slug: <span className="font-mono text-fg">{activeOrg?.slug || 'default'}</span>
              </p>
            </div>
          </div>
          <Badge variant="default" className="font-mono text-xs self-start sm:self-center">
            {activeOrg?.id || 'org_active'}
          </Badge>
        </CardContent>
      </Card>

      {/* Projects Section */}
      <div className="mb-6">
        <div className="flex items-center justify-between mb-3">
          <div>
            <h3 className="text-sm font-semibold text-fg flex items-center gap-2">
              <FolderGit2 className="h-4 w-4 text-accent" />
              <span>Projects ({projects.length})</span>
            </h3>
            <p className="text-xs text-fg-muted">
              Projects divide your workloads, queues, and API keys within this organization.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setManageProjectsOpen(true)}
              className="text-xs"
            >
              <Settings className="mr-1.5 h-3.5 w-3.5 text-fg-muted" />
              <span>Manage Projects</span>
            </Button>
            <Button
              variant="accent"
              size="sm"
              onClick={() => setCreateProjectOpen(true)}
              className="text-xs"
            >
              <Plus className="mr-1.5 h-3.5 w-3.5" />
              <span>Create Project</span>
            </Button>
          </div>
        </div>

        <Card>
          <CardContent className="p-0 pt-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Project Name</TableHead>
                  <TableHead>Slug</TableHead>
                  <TableHead>Project ID</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {projects.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center py-6 text-xs text-fg-muted">
                      No projects created yet. Click &ldquo;Create Project&rdquo; to add one.
                    </TableCell>
                  </TableRow>
                ) : (
                  projects.map((p) => {
                    const isSelected = activeProjectId === p.id;
                    return (
                      <TableRow key={p.id}>
                        <TableCell className="font-semibold text-fg">
                          <div className="flex items-center gap-2">
                            <FolderGit2 className={`h-4 w-4 ${isSelected ? 'text-accent' : 'text-fg-muted'}`} />
                            <span>{p.name}</span>
                          </div>
                        </TableCell>
                        <TableCell className="font-mono text-xs text-fg-secondary">{p.slug}</TableCell>
                        <TableCell className="font-mono text-xs text-fg-muted truncate max-w-[140px]">{p.id}</TableCell>
                        <TableCell>
                          {isSelected ? (
                            <Badge variant="brand">Active in Filter</Badge>
                          ) : (
                            <Badge variant="default">Idle</Badge>
                          )}
                        </TableCell>
                        <TableCell className="text-right">
                          <Button
                            variant={isSelected ? 'accent' : 'outline'}
                            size="sm"
                            className="h-7 text-xs px-2.5"
                            onClick={() => setActiveProjectId(isSelected ? null : p.id)}
                          >
                            {isSelected ? 'View All' : 'Select'}
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>

      {/* Members Section */}
      <div>
        <div className="mb-3">
          <h3 className="text-sm font-semibold text-fg">Organization Members</h3>
          <p className="text-xs text-fg-muted">Users who have access to this organization.</p>
        </div>
        <Card>
          <CardContent className="p-0 pt-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Member</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                <TableRow>
                  <TableCell className="font-medium">{user?.displayName || 'Active User'}</TableCell>
                  <TableCell className="text-fg-secondary">{user?.email || 'user@jobinn.io'}</TableCell>
                  <TableCell>
                    <Badge variant="brand">{user?.role || 'owner'}</Badge>
                  </TableCell>
                  <TableCell>
                    <span className="text-xs text-success font-medium">Active</span>
                  </TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>

      {/* Project Modals */}
      <CreateProjectModal
        isOpen={createProjectOpen}
        onClose={() => setCreateProjectOpen(false)}
      />
      <ManageProjectsModal
        isOpen={manageProjectsOpen}
        onClose={() => setManageProjectsOpen(false)}
      />
    </>
  );
}

