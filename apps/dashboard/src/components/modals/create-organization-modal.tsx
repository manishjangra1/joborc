'use client';

import React, { useState } from 'react';
import { Dialog } from '@jobinn/ui';
import { Building2, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useTenant } from '@/components/providers/tenant-provider';

interface CreateOrganizationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: (orgId: string) => void;
}

export function CreateOrganizationModal({
  isOpen,
  onClose,
  onSuccess,
}: CreateOrganizationModalProps) {
  const { createOrganization, user } = useTenant();
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setName(val);
    setSlug(val.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''));
  };

  const handleClose = () => {
    if (isSubmitting) return;
    setName('');
    setSlug('');
    setError(null);
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Please provide an organization name.');
      return;
    }

    try {
      setIsSubmitting(true);
      setError(null);
      const org = await createOrganization(name.trim());
      setName('');
      setSlug('');
      onClose();
      if (org?.id) {
        onSuccess?.(org.id);
      }
    } catch (err: unknown) {
      const message =
        err && typeof err === 'object' && 'userMessage' in err
          ? String((err as { userMessage?: string }).userMessage)
          : err instanceof Error
            ? err.message
            : 'Failed to create organization.';
      setError(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog
      open={isOpen}
      onClose={handleClose}
      title="Create organization"
      footer={
        <div className="flex justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleClose}
            disabled={isSubmitting}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            form="create-organization-form"
            variant="primary"
            size="sm"
            disabled={isSubmitting || !name.trim()}
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Creating…
              </>
            ) : (
              'Create organization'
            )}
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--jobinn-radius-sm)] border border-border bg-surface-elevated text-fg">
            <Building2 className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs text-fg-muted">
              Organizations are the top-level tenant for billing, members, and projects
              {user?.displayName ? ` for ${user.displayName}` : ''}.
            </p>
          </div>
        </div>

        {error ? (
          <div className="rounded-[var(--jobinn-radius-sm)] border border-danger/20 bg-danger/10 p-3 text-xs text-danger">
            {error}
          </div>
        ) : null}

        <form id="create-organization-form" onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="org-name" className="mb-1 block text-xs font-medium text-fg">
              Organization name
            </label>
            <Input
              id="org-name"
              value={name}
              onChange={handleNameChange}
              placeholder="e.g. Acme Labs"
              autoFocus
              required
              disabled={isSubmitting}
            />
          </div>

          {name.trim() ? (
            <div>
              <label className="mb-1 block text-xs font-medium text-fg-muted">
                Organization slug
              </label>
              <div className="rounded-[var(--jobinn-radius-sm)] border border-border bg-surface-elevated px-3 py-1.5 font-mono text-xs text-fg-secondary">
                {slug || 'organization-slug'}
              </div>
            </div>
          ) : null}
        </form>
      </div>
    </Dialog>
  );
}
