'use client';

import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { useTenant } from '@/components/providers/tenant-provider';
import { X, FolderGit2, Plus, Trash2, Edit2, Check, Loader2, AlertCircle } from 'lucide-react';
import { CreateProjectModal } from './create-project-modal';

interface ManageProjectsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function ManageProjectsModal({ isOpen, onClose }: ManageProjectsModalProps) {
  const { activeOrg, projects, activeProjectId, setActiveProjectId, updateProject, deleteProject } = useTenant();
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [editingProjectId, setEditingProjectId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [deletingProjectId, setDeletingProjectId] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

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
    } catch (err: any) {
      setError(err?.userMessage || err?.message || 'Failed to update project name.');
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
    } catch (err: any) {
      setError(err?.userMessage || err?.message || 'Failed to delete project.');
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 animate-in fade-in duration-150">
        <div className="relative w-full max-w-xl rounded-[var(--jobinn-radius-sm)] border border-border bg-surface p-6 shadow-2xl animate-in zoom-in-95 duration-200">
          <button
            type="button"
            onClick={onClose}
            className="absolute right-4 top-4 rounded-[var(--jobinn-radius-sm)] p-1 text-fg-muted hover:bg-surface-elevated hover:text-fg transition-colors"
          >
            <X className="h-4 w-4" />
          </button>

          <div className="flex items-center justify-between mb-5 pr-8">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-[var(--jobinn-radius-sm)] bg-accent/10 border border-accent/20 text-accent">
                <FolderGit2 className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-base font-semibold text-fg">Manage Projects</h3>
                <p className="text-xs text-fg-muted">
                  Organization: <span className="text-fg font-medium">{activeOrg?.name}</span> ({projects.length} project{projects.length === 1 ? '' : 's'})
                </p>
              </div>
            </div>
            <Button
              variant="accent"
              size="sm"
              onClick={() => setCreateModalOpen(true)}
              className="flex items-center gap-1.5"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>New Project</span>
            </Button>
          </div>

          {error && (
            <div className="mb-4 rounded-[var(--jobinn-radius-sm)] bg-danger/10 border border-danger/20 p-3 text-xs text-danger flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="space-y-2 max-h-[380px] overflow-y-auto pr-1">
            {projects.length === 0 ? (
              <div className="py-8 text-center text-fg-muted text-xs border border-dashed border-border rounded-[var(--jobinn-radius-sm)]">
                No projects found in this organization. Create your first project to get started.
              </div>
            ) : (
              projects.map((proj) => {
                const isSelected = activeProjectId === proj.id;
                const isEditing = editingProjectId === proj.id;
                const isDeleting = deletingProjectId === proj.id;

                return (
                  <div
                    key={proj.id}
                    className={`flex items-center justify-between gap-3 p-3 rounded-[var(--jobinn-radius-sm)] border transition-all ${
                      isSelected
                        ? 'border-accent/40 bg-accent/5'
                        : 'border-border/70 bg-surface-elevated hover:bg-surface-elevated'
                    }`}
                  >
                    <div className="flex-1 min-w-0">
                      {isEditing ? (
                        <div className="flex items-center gap-2">
                          <Input
                            type="text"
                            value={editName}
                            onChange={(e) => setEditName(e.target.value)}
                            className="h-8 text-xs py-1"
                            autoFocus
                          />
                          <Button
                            size="sm"
                            variant="accent"
                            className="h-8 px-2.5 text-xs"
                            disabled={actionLoading || !editName.trim()}
                            onClick={() => handleSaveEdit(proj.id)}
                          >
                            <Check className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-8 px-2.5 text-xs"
                            onClick={() => setEditingProjectId(null)}
                          >
                            <X className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      ) : (
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-xs text-fg truncate">{proj.name}</span>
                            {isSelected && (
                              <Badge variant="brand" className="text-[10px] py-0 px-1.5 h-4">
                                Active
                              </Badge>
                            )}
                          </div>
                          <div className="flex items-center gap-2 mt-0.5">
                            <span className="text-[11px] font-mono text-fg-muted">slug: {proj.slug}</span>
                            <span className="text-[10px] text-fg-muted">•</span>
                            <span className="text-[11px] font-mono text-fg-muted truncate">id: {proj.id.slice(0, 8)}...</span>
                          </div>
                        </div>
                      )}
                    </div>

                    {!isEditing && (
                      <div className="flex items-center gap-1.5 shrink-0">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-7 px-2 text-xs text-fg-muted hover:text-fg"
                          onClick={() => {
                            setActiveProjectId(proj.id);
                          }}
                          title="Switch to this project"
                        >
                          {isSelected ? 'Selected' : 'Select'}
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-7 w-7 p-0 text-fg-muted hover:text-fg"
                          onClick={() => startEdit(proj)}
                          title="Rename project"
                        >
                          <Edit2 className="h-3.5 w-3.5" />
                        </Button>
                        {isDeleting ? (
                          <div className="flex items-center gap-1">
                            <Button
                              variant="danger"
                              size="sm"
                              className="h-7 px-2 text-xs"
                              disabled={actionLoading}
                              onClick={() => handleDelete(proj.id)}
                            >
                              Confirm
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-7 px-2 text-xs"
                              onClick={() => setDeletingProjectId(null)}
                            >
                              Cancel
                            </Button>
                          </div>
                        ) : (
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-7 w-7 p-0 text-fg-muted hover:text-danger"
                            onClick={() => setDeletingProjectId(proj.id)}
                            title="Delete project"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        )}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>

          <div className="mt-5 flex items-center justify-between border-t border-border/50 pt-4">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setActiveProjectId(null);
                onClose();
              }}
              className="text-xs"
            >
              Select &ldquo;All Projects&rdquo;
            </Button>
            <Button variant="accent" size="sm" onClick={onClose}>
              Done
            </Button>
          </div>
        </div>
      </div>

      <CreateProjectModal
        isOpen={createModalOpen}
        onClose={() => setCreateModalOpen(false)}
      />
    </>
  );
}
