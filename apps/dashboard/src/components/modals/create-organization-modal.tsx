'use client';

import React, { useState } from 'react';
import { Building2, Loader2, X } from 'lucide-react';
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
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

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
      onClose();
      if (org?.id) {
        onSuccess?.(org.id);
      }
    } catch (err: any) {
      setError(err?.userMessage || err?.message || 'Failed to create organization.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 animate-in fade-in duration-150">
      <div className="relative w-full max-w-md rounded-[var(--jobinn-radius-sm)] border border-border bg-surface p-6 shadow-card animate-in zoom-in-95 duration-200">
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 rounded-[var(--jobinn-radius-sm)] p-1 text-fg-muted transition-colors hover:bg-surface-elevated hover:text-fg"
          aria-label="Close"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="mb-5 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-[var(--jobinn-radius-sm)] border border-accent/20 bg-accent/10 text-accent">
            <Building2 className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-base font-semibold text-fg">Create organization</h3>
            <p className="text-xs text-fg-muted">
              Organizations are the top-level tenant for billing, members, and projects
              {user?.displayName ? ` for ${user.displayName}` : ''}.
            </p>
          </div>
        </div>

        {error ? (
          <div className="mb-4 rounded-[var(--jobinn-radius-sm)] border border-danger/20 bg-danger/10 p-3 text-xs text-danger">
            {error}
          </div>
        ) : null}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="org-name" className="mb-1.5 block text-xs font-medium text-fg">
              Organization name
            </label>
            <Input
              id="org-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Acme Labs"
              autoFocus
              required
              disabled={isSubmitting}
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <Button type="button" variant="outline" size="sm" onClick={onClose} disabled={isSubmitting}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" size="sm" disabled={isSubmitting || !name.trim()}>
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
        </form>
      </div>
    </div>
  );
}
