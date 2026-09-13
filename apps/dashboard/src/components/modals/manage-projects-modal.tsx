'use client';

import React, { useState } from 'react';
import { Dialog } from '@joborc/ui';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { useTenant } from '@/components/providers/tenant-provider';
import { projectModalCopy } from '@/config/team';
import { cn } from '@/lib/utils';
import { AlertCircle, Check, Edit2, FolderGit2, Loader2, Plus, Trash2, X } from 'lucide-react';
import { CreateProjectModal } from './create-project-modal';

interface ManageProjectsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function ManageProjectsModal({ isOpen, onClose }: ManageProjectsModalProps) {
  const {
    activeOrg,
    projects,
    activeProjectId,
    setActiveProjectId,
    updateProject,
    deleteProject,
  } = useTenant();
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [editingProjectId, setEditingProjectId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [deletingProjectId, setDeletingProjectId] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const startEdit = (p: { id: string; name: string }) => {
    setEditingProjectId(p.id);
    setEditName(p.name);
    setError(null);
  };

  const handleSaveEdit = async (projectId: string) => {
    if (!activeOrg?.id || !editName.trim()) return;
    try {
      setActionLoading(true);
      setError(null);
      await updateProject(activeOrg.id, projectId, editName.trim());
      setEditingProjectId(null);
    } catch (err: unknown) {
      const message =
        err && typeof err === 'object' && 'userMessage' in err
          ? String((err as { userMessage?: string }).userMessage)
          : err instanceof Error
            ? err.message
            : 'Failed to update project name.';
      setError(message);
    } finally {
      setActionLoading(false);
    }
  };

  const handleDelete = async (projectId: string) => {
    if (!activeOrg?.id) return;
    try {
      setActionLoading(true);
      setError(null);
      await deleteProject(activeOrg.id, projectId);
      setDeletingProjectId(null);
    } catch (err: unknown) {
      const message =
        err && typeof err === 'object' && 'userMessage' in err
          ? String((err as { userMessage?: string }).userMessage)
          : err instanceof Error
            ? err.message
            : 'Failed to delete project.';
      setError(message);
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <>
      <Dialog
        open={isOpen}
        onClose={onClose}
        title={projectModalCopy.manage.title}
        style={{ maxWidth: '36rem' }}
        footer={
          <div className="flex w-full items-center justify-between gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setActiveProjectId(null);
                onClose();
              }}
            >
              {projectModalCopy.manage.allProjects}
            </Button>
            <Button variant="primary" size="sm" onClick={onClose}>
              {projectModalCopy.manage.done}
            </Button>
          </div>
        }
      >
        <div className="space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--joborc-radius-sm)] border border-border bg-surface-elevated text-fg">
                <FolderGit2 className="h-5 w-5" />
              </div>
              <p className="text-xs text-fg-muted">
                {projectModalCopy.manage.orgLabel}:{' '}
                <span className="font-medium text-fg">{activeOrg?.name}</span> ({projects.length})
              </p>
            </div>
            <Button variant="primary" size="sm" onClick={() => setCreateModalOpen(true)}>
              <Plus className="h-3.5 w-3.5" />
              {projectModalCopy.manage.newProject}
            </Button>
          </div>

          {error ? (
            <div className="flex items-center gap-2 rounded-[var(--joborc-radius-sm)] border border-danger/20 bg-danger/10 p-3 text-xs text-danger">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          ) : null}

          <div className="max-h-[380px] space-y-2 overflow-y-auto">
            {projects.length === 0 ? (
              <div className="rounded-[var(--joborc-radius-sm)] border border-dashed border-border py-8 text-center text-xs text-fg-muted">
                {projectModalCopy.manage.empty}
              </div>
            ) : (
              projects.map((proj) => {
                const isSelected = activeProjectId === proj.id;
                const isEditing = editingProjectId === proj.id;
                const isDeleting = deletingProjectId === proj.id;

                return (
                  <div
                    key={proj.id}
                    className={cn(
                      'flex items-center justify-between gap-3 rounded-[var(--joborc-radius-sm)] border border-border bg-surface-elevated p-3 transition-colors',
                      isSelected && 'border-border-strong bg-surface',
                    )}
                  >
                    <div className="min-w-0 flex-1">
                      {isEditing ? (
                        <div className="flex items-center gap-2">
                          <Input
                            type="text"
                            value={editName}
                            onChange={(e) => setEditName(e.target.value)}
                            className="h-8 py-1 text-xs"
                            autoFocus
                          />
                          <Button
                            size="sm"
                            variant="primary"
                            className="h-8 px-2.5"
                            disabled={actionLoading || !editName.trim()}
                            onClick={() => void handleSaveEdit(proj.id)}
                          >
                            {actionLoading ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <Check className="h-3.5 w-3.5" />
                            )}
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-8 px-2.5"
                            onClick={() => setEditingProjectId(null)}
                          >
                            <X className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      ) : (
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="truncate text-xs font-semibold text-fg">
                              {proj.name}
                            </span>
                            {isSelected ? (
                              <Badge variant="neutral">{projectModalCopy.manage.active}</Badge>
                            ) : null}
                          </div>
                          <div className="mt-0.5 flex items-center gap-2">
                            <span className="font-mono text-[11px] text-fg-muted">
                              {proj.slug}
                            </span>
                            <span className="text-[10px] text-fg-muted">·</span>
                            <span className="truncate font-mono text-[11px] text-fg-muted">
                              {proj.id}
                            </span>
                          </div>
                        </div>
                      )}
                    </div>

                    {!isEditing ? (
                      <div className="flex shrink-0 items-center gap-1.5">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setActiveProjectId(proj.id)}
                        >
                          {isSelected
                            ? projectModalCopy.manage.selected
                            : projectModalCopy.manage.select}
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 text-fg-muted hover:text-fg"
                          onClick={() => startEdit(proj)}
                          aria-label="Rename project"
                        >
                          <Edit2 className="h-3.5 w-3.5" />
                        </Button>
                        {isDeleting ? (
                          <div className="flex items-center gap-1">
                            <Button
                              variant="danger"
                              size="sm"
                              disabled={actionLoading}
                              onClick={() => void handleDelete(proj.id)}
                            >
                              {projectModalCopy.manage.confirmDelete}
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => setDeletingProjectId(null)}
                            >
                              {projectModalCopy.manage.cancel}
                            </Button>
                          </div>
                        ) : (
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7 text-fg-muted hover:text-danger"
                            onClick={() => setDeletingProjectId(proj.id)}
                            aria-label="Delete project"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        )}
                      </div>
                    ) : null}
                  </div>
                );
              })
            )}
          </div>
        </div>
      </Dialog>

      <CreateProjectModal
        isOpen={createModalOpen}
        onClose={() => setCreateModalOpen(false)}
      />
    </>
  );
}
