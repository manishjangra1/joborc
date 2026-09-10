'use client';

import React, { useState } from 'react';
import { Building2, Plus, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useTenant } from '@/components/providers/tenant-provider';

export function NoOrganizationState() {
  const { createOrganization, createProject, user } = useTenant();
  const [orgName, setOrgName] = useState(`${user?.displayName || 'My'}'s Workspace`);
  const [isCreating, setIsCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!orgName.trim()) return;
    try {
      setIsCreating(true);
      setError(null);
      const newOrg = await createOrganization(orgName.trim());
      if (newOrg?.id) {
        await createProject(newOrg.id, 'Production');
      }
    } catch (err: any) {
      setError(err?.message || 'Failed to create organization');
      setIsCreating(false);
    }
  };

  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center p-6 text-center">
      <div className="mx-auto max-w-md rounded-[var(--jobinn-radius-sm)] border border-border bg-surface p-8 shadow-sm">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-[var(--jobinn-radius-sm)] bg-surface-elevated border border-border text-fg">
          <Building2 className="h-6 w-6" />
        </div>
        <h2 className="mt-4 text-lg font-semibold text-fg">Create your workspace</h2>
        <p className="mt-1 text-xs text-fg-muted">
          Welcome to Jobinn! To start enqueuing and observing jobs, initialize your first organization workspace.
        </p>

        {error && (
          <div className="mt-3 rounded-[var(--jobinn-radius-sm)] border border-danger/20 bg-danger/5 p-2 text-xs text-danger">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-3">
          <Input
            value={orgName}
            onChange={(e) => setOrgName(e.target.value)}
            placeholder="e.g. Acme Labs"
            disabled={isCreating}
            required
            className="text-sm"
          />
          <Button
            type="submit"
            variant="primary"
            className="w-full flex items-center justify-center gap-2"
            disabled={isCreating || !orgName.trim()}
          >
            {isCreating ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Plus className="h-4 w-4" />
            )}
            <span>Create Workspace</span>
          </Button>
        </form>
      </div>
    </div>
  );
}
