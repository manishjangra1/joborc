'use client';

import React, { useState } from 'react';
import { Dialog } from '@joborc/ui';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useTenant } from '@/components/providers/tenant-provider';
import { projectModalCopy } from '@/config/team';
import { FolderPlus, Loader2 } from 'lucide-react';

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

  const handleClose = () => {
    if (isSubmitting) return;
    setProjectName('');
    setSlug('');
    setError(null);
    onClose();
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
    } catch (err: unknown) {
      const message =
        err && typeof err === 'object' && 'userMessage' in err
          ? String((err as { userMessage?: string }).userMessage)
          : err instanceof Error
            ? err.message
            : 'Failed to create project.';
      setError(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog
      open={isOpen}
      onClose={handleClose}
      title={projectModalCopy.create.title}
      footer={
        <div className="flex justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleClose}
            disabled={isSubmitting}
          >
            {projectModalCopy.create.cancel}
          </Button>
          <Button
            type="submit"
            form="create-project-form"
            variant="primary"
            size="sm"
            disabled={isSubmitting || !projectName.trim()}
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                {projectModalCopy.create.submitting}
              </>
            ) : (
              projectModalCopy.create.submit
            )}
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--joborc-radius-sm)] border border-border bg-surface-elevated text-fg">
            <FolderPlus className="h-5 w-5" />
          </div>
          <p className="text-xs text-fg-muted">
            {projectModalCopy.create.descriptionPrefix}{' '}
            <span className="font-medium text-fg">{targetOrgName}</span>.
          </p>
        </div>

        {error ? (
          <div className="rounded-[var(--joborc-radius-sm)] border border-danger/20 bg-danger/10 p-3 text-xs text-danger">
            {error}
          </div>
        ) : null}

        <form id="create-project-form" onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-fg">
              {projectModalCopy.create.nameLabel}
            </label>
            <Input
              type="text"
              placeholder={projectModalCopy.create.namePlaceholder}
              value={projectName}
              onChange={handleNameChange}
              required
              autoFocus
            />
          </div>

          {projectName.trim() ? (
            <div>
              <label className="mb-1 block text-xs font-medium text-fg-muted">
                {projectModalCopy.create.slugLabel}
              </label>
              <div className="rounded-[var(--joborc-radius-sm)] border border-border bg-surface-elevated px-3 py-1.5 font-mono text-xs text-fg-secondary">
                {slug || 'project-slug'}
              </div>
            </div>
          ) : null}

          <p className="text-xs text-fg-muted">{projectModalCopy.create.tip}</p>
        </form>
      </div>
    </Dialog>
  );
}
