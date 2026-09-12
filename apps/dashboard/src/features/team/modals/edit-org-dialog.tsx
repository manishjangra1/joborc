'use client';

import React, { useState, useEffect } from 'react';
import { Dialog } from '@jobinn/ui';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Building2, Loader2, AlertCircle } from 'lucide-react';
import { teamCopy } from '@/config/team';

interface EditOrgDialogProps {
  open: boolean;
  onClose: () => void;
  initialName: string;
  initialSlug: string;
  isPending: boolean;
  error: string | null;
  onSave: (name: string, slug: string) => Promise<void>;
}

export function EditOrgDialog({
  open,
  onClose,
  initialName,
  initialSlug,
  isPending,
  error,
  onSave,
}: EditOrgDialogProps) {
  const [name, setName] = useState(initialName);
  const [slug, setSlug] = useState(initialSlug);

  useEffect(() => {
    if (open) {
      setName(initialName);
      setSlug(initialSlug);
    }
  }, [open, initialName, initialSlug]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    await onSave(name.trim(), slug.trim());
  };

  return (
    <Dialog
      open={open}
      onClose={() => {
        if (!isPending) onClose();
      }}
      title={teamCopy.orgDialog.title}
      footer={
        <div className="flex items-center justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onClose}
            disabled={isPending}
          >
            {teamCopy.orgDialog.cancel}
          </Button>
          <Button
            type="submit"
            form="edit-org-form"
            variant="primary"
            size="sm"
            disabled={isPending || !name.trim()}
          >
            {isPending ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />
                Saving…
              </>
            ) : (
              teamCopy.orgDialog.save
            )}
          </Button>
        </div>
      }
    >
      <form id="edit-org-form" onSubmit={handleSubmit} className="space-y-4">
        <div className="flex items-center gap-3 pb-2 border-b border-border">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--jobinn-radius-sm)] border border-border bg-surface-elevated text-fg">
            <Building2 className="h-4 w-4" />
          </div>
          <div className="text-xs text-fg-secondary">
            Update workspace identity and technical URL slug.
          </div>
        </div>

        {error ? (
          <div className="flex items-center gap-2 rounded-[var(--jobinn-radius-sm)] border border-danger/20 bg-danger/10 p-2.5 text-xs text-danger">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        ) : null}

        <div className="space-y-1.5">
          <label className="block text-xs font-medium text-fg">
            {teamCopy.orgDialog.nameLabel}
          </label>
          <Input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Organization name"
            required
            autoFocus
          />
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs font-medium text-fg">
            {teamCopy.orgDialog.slugLabel}
          </label>
          <Input
            value={slug}
            onChange={(e) =>
              setSlug(
                e.target.value
                  .toLowerCase()
                  .replace(/[^a-z0-9-_]+/g, '')
              )
            }
            placeholder="organization-slug"
            className="font-mono text-xs"
          />
          <p className="text-[11px] text-fg-muted">
            Used in API scopes, metrics exports, and webhook dispatch identifiers.
          </p>
        </div>
      </form>
    </Dialog>
  );
}
