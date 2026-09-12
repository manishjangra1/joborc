'use client';

import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { EmptyState } from '@/components/ui/empty-state';
import {
  FolderGit2,
  Plus,
  Settings2,
  Copy,
  Check,
  CheckCircle2,
  Radio,
} from 'lucide-react';
import { Project } from './types';
import { teamCopy } from '@/config/team';
import { cn } from '@/lib/utils';

interface ProjectsSectionProps {
  projects: Project[];
  activeProjectId: string | null;
  onSelectProject: (projectId: string | null) => void;
  onCreateProject: () => void;
  onManageProjects: () => void;
}

export function ProjectsSection({
  projects,
  activeProjectId,
  onSelectProject,
  onCreateProject,
  onManageProjects,
}: ProjectsSectionProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopy = (e: React.MouseEvent, text: string, id: string) => {
    e.stopPropagation();
    void navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1500);
  };

  return (
    <div className="space-y-3">
      {/* Section Header */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-semibold tracking-tight text-fg sm:text-base">
              {teamCopy.projects.title}
            </h3>
            <span className="rounded bg-surface-elevated px-1.5 py-0.5 font-mono text-[11px] font-medium text-fg-secondary border border-border">
              {projects.length}
            </span>
          </div>
          <p className="text-xs text-fg-secondary">
            {teamCopy.projects.description}
          </p>
        </div>

        {/* Header Actions */}
        <div className="flex items-center gap-2 self-start sm:self-center">
          <Button
            variant="outline"
            size="sm"
            onClick={onManageProjects}
            className="h-8 px-2.5 text-xs text-fg hover:bg-surface-elevated"
          >
            <Settings2 className="h-3.5 w-3.5 mr-1.5 text-fg-muted" />
            {teamCopy.actions.manage}
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={onCreateProject}
            className="h-8 px-3 text-xs"
          >
            <Plus className="h-3.5 w-3.5 mr-1" />
            {teamCopy.actions.newProject}
          </Button>
        </div>
      </div>

      {/* Content Container */}
      <div className="overflow-hidden rounded-[var(--jobinn-radius-sm)] border border-border bg-surface">
        {projects.length === 0 ? (
          <div className="p-8 text-center">
            <EmptyState
              icon={<FolderGit2 className="h-7 w-7 text-fg-muted" />}
              title="No projects yet"
              description="Create a project to isolate queues, jobs, workers, and API keys within this organization."
              action={
                <Button variant="primary" size="sm" onClick={onCreateProject}>
                  <Plus className="h-3.5 w-3.5 mr-1.5" />
                  {teamCopy.actions.newProject}
                </Button>
              }
            />
          </div>
        ) : (
          <>
            {/* Desktop & Tablet Data Table */}
            <div className="hidden sm:block">
              <Table>
                <TableHeader className="bg-surface-elevated/40">
                  <TableRow className="border-b border-border">
                    <TableHead className="h-9 px-4 text-xs font-medium text-fg-muted">
                      {teamCopy.projects.columns.name}
                    </TableHead>
                    <TableHead className="h-9 px-4 text-xs font-medium text-fg-muted">
                      {teamCopy.projects.columns.slug}
                    </TableHead>
                    <TableHead className="h-9 px-4 text-xs font-medium text-fg-muted">
                      {teamCopy.projects.columns.id}
                    </TableHead>
                    <TableHead className="h-9 px-4 text-xs font-medium text-fg-muted">
                      Status
                    </TableHead>
                    <TableHead className="h-9 px-4 text-right text-xs font-medium text-fg-muted">
                      {teamCopy.projects.columns.action}
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {projects.map((p) => {
                    const isSelected = activeProjectId === p.id;
                    return (
                      <TableRow
                        key={p.id}
                        className={cn(
                          'group h-11 transition-colors hover:bg-surface-elevated/60',
                          isSelected && 'bg-surface-elevated/80'
                        )}
                      >
                        {/* Name + Icon */}
                        <TableCell className="px-4 py-2">
                          <div className="flex items-center gap-2.5">
                            <div
                              className={cn(
                                'flex h-6 w-6 shrink-0 items-center justify-center rounded border border-border bg-surface-elevated text-fg-secondary',
                                isSelected && 'border-brand/40 text-brand bg-brand/10'
                              )}
                            >
                              <FolderGit2 className="h-3.5 w-3.5" />
                            </div>
                            <span className="font-medium text-xs text-fg truncate">
                              {p.name}
                            </span>
                          </div>
                        </TableCell>

                        {/* Slug */}
                        <TableCell className="px-4 py-2 font-mono text-xs text-fg-secondary">
                          {p.slug}
                        </TableCell>

                        {/* Project ID (with copy) */}
                        <TableCell className="px-4 py-2">
                          <div className="flex items-center gap-1.5 font-mono text-xs text-fg-muted">
                            <span className="truncate max-w-[140px]">{p.id}</span>
                            <button
                              type="button"
                              onClick={(e) => handleCopy(e, p.id, p.id)}
                              className="opacity-0 group-hover:opacity-100 p-1 hover:bg-surface-elevated rounded text-fg-muted hover:text-fg transition-all"
                              title="Copy project ID"
                            >
                              {copiedId === p.id ? (
                                <Check className="h-3 w-3 text-emerald-500" />
                              ) : (
                                <Copy className="h-3 w-3" />
                              )}
                            </button>
                          </div>
                        </TableCell>

                        {/* Selection Status */}
                        <TableCell className="px-4 py-2">
                          {isSelected ? (
                            <Badge variant="brand" className="gap-1 text-[10px]">
                              <span className="h-1.5 w-1.5 rounded-full bg-brand animate-pulse" />
                              Active project
                            </Badge>
                          ) : (
                            <span className="text-[11px] text-fg-muted font-mono">—</span>
                          )}
                        </TableCell>

                        {/* Actions */}
                        <TableCell className="px-4 py-2 text-right">
                          <Button
                            variant={isSelected ? 'secondary' : 'outline'}
                            size="sm"
                            onClick={() => onSelectProject(isSelected ? null : p.id)}
                            className={cn(
                              'h-7 px-2.5 text-xs',
                              isSelected && 'border-border-strong text-fg'
                            )}
                          >
                            {isSelected ? (
                              <>
                                <CheckCircle2 className="h-3.5 w-3.5 mr-1 text-brand" />
                                {teamCopy.actions.clearProject}
                              </>
                            ) : (
                              <>
                                <Radio className="h-3 w-3 mr-1 text-fg-muted" />
                                {teamCopy.actions.selectProject}
                              </>
                            )}
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>

            {/* Mobile View (<640px) */}
            <div className="sm:hidden divide-y divide-border">
              {projects.map((p) => {
                const isSelected = activeProjectId === p.id;
                return (
                  <div
                    key={p.id}
                    className={cn(
                      'p-3 space-y-2.5 transition-colors',
                      isSelected && 'bg-surface-elevated/60'
                    )}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <div
                          className={cn(
                            'flex h-7 w-7 shrink-0 items-center justify-center rounded border border-border bg-surface-elevated text-fg-secondary',
                            isSelected && 'border-brand/40 text-brand bg-brand/10'
                          )}
                        >
                          <FolderGit2 className="h-3.5 w-3.5" />
                        </div>
                        <div className="min-w-0">
                          <p className="font-semibold text-xs text-fg truncate">{p.name}</p>
                          <p className="font-mono text-[11px] text-fg-secondary">{p.slug}</p>
                        </div>
                      </div>

                      {isSelected ? (
                        <Badge variant="brand" className="text-[10px] shrink-0">
                          Active
                        </Badge>
                      ) : null}
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-1 border-t border-border/40 text-[11px]">
                      {/* ID with copy */}
                      <button
                        type="button"
                        onClick={(e) => handleCopy(e, p.id, p.id)}
                        className="flex items-center gap-1 font-mono text-fg-muted hover:text-fg"
                      >
                        <span className="truncate max-w-[150px]">{p.id}</span>
                        {copiedId === p.id ? (
                          <Check className="h-3 w-3 text-emerald-500" />
                        ) : (
                          <Copy className="h-3 w-3" />
                        )}
                      </button>

                      <Button
                        variant={isSelected ? 'secondary' : 'outline'}
                        size="sm"
                        onClick={() => onSelectProject(isSelected ? null : p.id)}
                        className="h-7 px-2.5 text-xs"
                      >
                        {isSelected ? teamCopy.actions.clearProject : teamCopy.actions.selectProject}
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
