'use client';

import * as React from 'react';
import { useState } from 'react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { EmptyState } from '@/components/ui/empty-state';
import {
  FolderGit2,
  Copy,
  Check,
  CheckCircle2,
  Radio,
  ChevronRight,
  Plus,
} from 'lucide-react';
import { Project } from './types';
import { cn } from '@/lib/utils';

interface ProjectsTableProps {
  projects: Project[];
  activeProjectId: string | null;
  selectedProject: Project | null;
  onSelectRow: (project: Project) => void;
  onSetActiveProject: (projectId: string | null) => void;
  onCreateProject: () => void;
}

export function ProjectsTable({
  projects,
  activeProjectId,
  selectedProject,
  onSelectRow,
  onSetActiveProject,
  onCreateProject,
}: ProjectsTableProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopy = (e: React.MouseEvent, text: string, id: string) => {
    e.stopPropagation();
    void navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1500);
  };

  if (projects.length === 0) {
    return (
      <div className="rounded-lg border border-border bg-surface p-8 text-center">
        <EmptyState
          icon={<FolderGit2 className="h-7 w-7 text-fg-muted" />}
          title="No projects found"
          description="Create a project to isolate queues, jobs, workers, and API keys."
          action={
            <Button variant="primary" size="sm" onClick={onCreateProject}>
              <Plus className="h-3.5 w-3.5 mr-1.5" />
              Create project
            </Button>
          }
        />
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-lg border border-border bg-surface">
      {/* Desktop & Tablet Table */}
      <div className="hidden sm:block">
        <Table>
          <TableHeader className="bg-surface-elevated/40">
            <TableRow className="border-b border-border">
              <TableHead className="h-9 px-4 text-xs font-medium text-fg-muted">
                Project
              </TableHead>
              <TableHead className="h-9 px-4 text-xs font-medium text-fg-muted">
                Slug
              </TableHead>
              <TableHead className="h-9 px-4 text-xs font-medium text-fg-muted">
                Project ID
              </TableHead>
              <TableHead className="h-9 px-4 text-xs font-medium text-fg-muted">
                Status
              </TableHead>
              <TableHead className="h-9 px-4 text-right text-xs font-medium text-fg-muted">
                Actions
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {projects.map((p) => {
              const isActive = activeProjectId === p.id;
              const isSelected = selectedProject?.id === p.id;

              return (
                <TableRow
                  key={p.id}
                  onClick={() => onSelectRow(p)}
                  className={cn(
                    'group h-12 cursor-pointer transition-colors hover:bg-surface-elevated/60',
                    isSelected && 'bg-surface-elevated/80 font-medium'
                  )}
                >
                  {/* Project Name + Icon */}
                  <TableCell className="px-4 py-2">
                    <div className="flex items-center gap-2.5">
                      <div
                        className={cn(
                          'flex h-7 w-7 shrink-0 items-center justify-center rounded border border-border bg-surface-elevated text-fg-secondary transition-colors',
                          isActive && 'border-brand/40 text-brand bg-brand/10'
                        )}
                      >
                        <FolderGit2 className="h-3.5 w-3.5" />
                      </div>
                      <span className="font-medium text-xs text-fg group-hover:text-brand transition-colors truncate">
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
                      <span className="truncate max-w-[130px]">{p.id}</span>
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
                    {isActive ? (
                      <Badge variant="brand" className="gap-1 text-[10px]">
                        <span className="h-1.5 w-1.5 rounded-full bg-brand animate-pulse" />
                        Active
                      </Badge>
                    ) : (
                      <span className="text-[11px] text-fg-muted font-mono">—</span>
                    )}
                  </TableCell>

                  {/* Actions */}
                  <TableCell className="px-4 py-2 text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      <Button
                        variant={isActive ? 'secondary' : 'outline'}
                        size="sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSetActiveProject(isActive ? null : p.id);
                        }}
                        className={cn(
                          'h-7 px-2.5 text-xs',
                          isActive && 'border-border-strong text-fg'
                        )}
                      >
                        {isActive ? (
                          <>
                            <CheckCircle2 className="h-3.5 w-3.5 mr-1 text-brand" />
                            Clear
                          </>
                        ) : (
                          <>
                            <Radio className="h-3 w-3 mr-1 text-fg-muted" />
                            Select
                          </>
                        )}
                      </Button>
                      <ChevronRight className="h-4 w-4 text-fg-muted group-hover:text-fg transition-colors shrink-0" />
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>

      {/* Mobile Card List (<640px) */}
      <div className="sm:hidden divide-y divide-border">
        {projects.map((p) => {
          const isActive = activeProjectId === p.id;
          const isSelected = selectedProject?.id === p.id;

          return (
            <div
              key={p.id}
              onClick={() => onSelectRow(p)}
              className={cn(
                'p-3 space-y-2.5 cursor-pointer transition-colors active:bg-surface-elevated',
                isSelected && 'bg-surface-elevated/80'
              )}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <div
                    className={cn(
                      'flex h-7 w-7 shrink-0 items-center justify-center rounded border border-border bg-surface-elevated text-fg-secondary',
                      isActive && 'border-brand/40 text-brand bg-brand/10'
                    )}
                  >
                    <FolderGit2 className="h-3.5 w-3.5" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-semibold text-xs text-fg truncate">{p.name}</p>
                    <p className="font-mono text-[11px] text-fg-secondary">{p.slug}</p>
                  </div>
                </div>

                {isActive ? (
                  <Badge variant="brand" className="text-[10px] shrink-0">
                    Active
                  </Badge>
                ) : null}
              </div>

              <div className="flex items-center justify-between gap-2 pt-1 border-t border-border/40 text-[11px]">
                <button
                  type="button"
                  onClick={(e) => handleCopy(e, p.id, p.id)}
                  className="flex items-center gap-1 font-mono text-fg-muted hover:text-fg"
                >
                  <span className="truncate max-w-[140px]">{p.id}</span>
                  {copiedId === p.id ? (
                    <Check className="h-3 w-3 text-emerald-500" />
                  ) : (
                    <Copy className="h-3 w-3" />
                  )}
                </button>

                <Button
                  variant={isActive ? 'secondary' : 'outline'}
                  size="sm"
                  onClick={(e) => {
                    e.stopPropagation();
                    onSetActiveProject(isActive ? null : p.id);
                  }}
                  className="h-7 px-2.5 text-xs"
                >
                  {isActive ? 'Clear' : 'Select'}
                </Button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
