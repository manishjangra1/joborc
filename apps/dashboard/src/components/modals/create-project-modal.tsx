'use client';

import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useTenant } from '@/components/providers/tenant-provider';
import { X, FolderPlus, Loader2, Sparkles } from 'lucide-react';

interface CreateProjectModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: (projectId: string) => void;
  orgId?: string;
  orgName?: string;
}

export function CreateProjectModal({
  isOpen,
  onClose,
  onSuccess,
  orgId,
  orgName,
}: CreateProjectModalProps) {
  const { activeOrg, createProject, organizations } = useTenant();
  const [projectName, setProjectName] = useState('');
  const [slug, setSlug] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const targetOrgId = orgId || activeOrg?.id;
  const targetOrgName =
    orgName ||
    organizations.find((o) => o.id === targetOrgId)?.name ||
    activeOrg?.name ||
    'this organization';

  const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setProjectName(val);
    setSlug(val.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetOrgId) {
      setError('No organization selected.');
      return;
    }
    if (!projectName.trim()) {
      setError('Please provide a project name.');
      return;
    }

    try {
      setIsSubmitting(true);
      setError(null);
      const newProj = await createProject(targetOrgId, projectName.trim());
      setProjectName('');
      setSlug('');
      onClose();
      if (onSuccess && newProj?.id) {
        onSuccess(newProj.id);
      }
    } catch (err: any) {
      setError(err?.userMessage || err?.message || 'Failed to create project.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 animate-in fade-in duration-150">
        <div className="relative w-full max-w-md rounded-[var(--jobinn-radius-sm)] border border-border bg-surface p-6 shadow-card animate-in zoom-in-95 duration-200">
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 rounded-[var(--jobinn-radius-sm)] p-1 text-fg-muted hover:bg-surface-elevated hover:text-fg transition-colors"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="flex items-center gap-3 mb-5">
          <div className="flex h-10 w-10 items-center justify-center rounded-[var(--jobinn-radius-sm)] bg-accent/10 border border-accent/20 text-accent">
            <FolderPlus className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-base font-semibold text-fg">Create New Project</h3>
            <p className="text-xs text-fg-muted">
              Projects isolate queues, workers, jobs and API keys within{' '}
              <span className="font-medium text-fg">{targetOrgName}</span>.
            </p>
          </div>
        </div>

        {error && (
          <div className="mb-4 rounded-[var(--jobinn-radius-sm)] bg-danger/10 border border-danger/20 p-3 text-xs text-danger">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-fg mb-1.5">
              Project Name
            </label>
            <Input
              type="text"
              placeholder="e.g. Staging, Background-Workers, Billing-Service"
              value={projectName}
              onChange={handleNameChange}
              required
              autoFocus
              className="w-full text-sm"
            />
          </div>

          {projectName.trim() && (
            <div>
              <label className="block text-xs font-medium text-fg-muted mb-1">
                Generated Slug / Identifier
              </label>
              <div className="rounded-[var(--jobinn-radius-sm)] bg-surface-elevated border border-border/60 px-3 py-1.5 font-mono text-xs text-fg-secondary">
                {slug || 'project-slug'}
              </div>
            </div>
          )}

          <div className="rounded-[var(--jobinn-radius-sm)] bg-surface-elevated border border-border/40 p-3">
            <div className="flex items-center gap-2 text-xs text-fg-muted">
              <Sparkles className="h-3.5 w-3.5 text-accent" />
              <span>You can switch between projects or choose &ldquo;All Projects&rdquo; anytime.</span>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <Button type="button" variant="outline" size="sm" onClick={onClose} disabled={isSubmitting}>
              Cancel
            </Button>
            <Button type="submit" variant="accent" size="sm" disabled={isSubmitting || !projectName.trim()}>
              {isSubmitting ? (
                <>
                  <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" />
                  Creating...
                </>
              ) : (
                'Create Project'
              )}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
