'use client';

import * as React from 'react';
import { useState } from 'react';
import { Dialog } from '@jobinn/ui';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import { SCOPE_CATEGORIES, SCOPE_PRESETS, API_KEY_SCOPES } from './scopes-catalog';
import { ApiKeyEnvironment } from './types';
import { KeyRound, Shield, Loader2, Sparkles, CheckSquare, Square } from 'lucide-react';
import { cn } from '@/lib/utils';

interface CreateApiKeyDialogProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (data: { name: string; env: ApiKeyEnvironment; scopes: string[] }) => Promise<void>;
  isPending: boolean;
  formError: string | null;
}

export function CreateApiKeyDialog({
  open,
  onClose,
  onSubmit,
  isPending,
  formError,
}: CreateApiKeyDialogProps) {
  const [name, setName] = useState('');
  const [env, setEnv] = useState<ApiKeyEnvironment>('live');
  const [selectedScopes, setSelectedScopes] = useState<string[]>(
    API_KEY_SCOPES.map((s) => s.id) // Default to full access
  );
  const [validationError, setValidationError] = useState<string | null>(null);

  // Reset state when opening
  React.useEffect(() => {
    if (open) {
      setName('');
      setEnv('live');
      setSelectedScopes(API_KEY_SCOPES.map((s) => s.id));
      setValidationError(null);
    }
  }, [open]);

  const toggleScope = (scopeId: string) => {
    setSelectedScopes((prev) =>
      prev.includes(scopeId) ? prev.filter((id) => id !== scopeId) : [...prev, scopeId]
    );
  };

  const toggleCategory = (categoryScopes: string[]) => {
    const allSelected = categoryScopes.every((id) => selectedScopes.includes(id));
    if (allSelected) {
      setSelectedScopes((prev) => prev.filter((id) => !categoryScopes.includes(id)));
    } else {
      setSelectedScopes((prev) => Array.from(new Set([...prev, ...categoryScopes])));
    }
  };

  const applyPreset = (scopes: string[]) => {
    setSelectedScopes(scopes);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setValidationError('Please provide a name for this API key');
      return;
    }
    if (selectedScopes.length === 0) {
      setValidationError('At least one scope must be selected');
      return;
    }
    setValidationError(null);
    await onSubmit({
      name: name.trim(),
      env,
      scopes: selectedScopes,
    });
  };

  return (
    <Dialog
      open={open}
      onClose={() => {
        if (!isPending) onClose();
      }}
      title={
        <div className="flex items-center gap-2">
          <KeyRound className="h-4 w-4 text-brand" />
          <span className="text-sm font-semibold text-fg">Create API key</span>
        </div>
      }
      footer={
        <div className="flex items-center justify-between w-full">
          <div className="text-[11px] text-fg-muted font-mono">
            {selectedScopes.length} of {API_KEY_SCOPES.length} scopes selected
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={onClose} disabled={isPending}>
              Cancel
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={handleSubmit}
              disabled={isPending || !name.trim() || selectedScopes.length === 0}
            >
              {isPending ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />
                  Generating key...
                </>
              ) : (
                'Create API key'
              )}
            </Button>
          </div>
        </div>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4 max-w-lg">
        {/* Name Input */}
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-fg flex items-center justify-between">
            <span>Key name</span>
            <span className="text-[11px] text-fg-muted font-normal">Identifies where this key is used</span>
          </label>
          <Input
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (validationError) setValidationError(null);
            }}
            placeholder="e.g. Production Worker Fleet or CI Job Enqueuer"
            autoFocus
            disabled={isPending}
            className="text-xs font-mono placeholder:font-sans"
          />
        </div>

        {/* Environment Selector */}
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-fg">Environment</label>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setEnv('live')}
              className={cn(
                'flex flex-col items-start p-2.5 rounded-md border text-left transition-colors',
                env === 'live'
                  ? 'border-brand/60 bg-brand/5 text-fg'
                  : 'border-border bg-surface-elevated/40 text-fg-muted hover:border-border-strong hover:text-fg'
              )}
            >
              <div className="flex items-center gap-1.5 font-medium text-xs">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                <span>Live Key</span>
                <span className="text-[10px] font-mono text-fg-muted ml-auto">jk_live_...</span>
              </div>
              <p className="text-[11px] text-fg-muted mt-0.5">Production jobs, queues, and worker runtimes</p>
            </button>

            <button
              type="button"
              onClick={() => setEnv('test')}
              className={cn(
                'flex flex-col items-start p-2.5 rounded-md border text-left transition-colors',
                env === 'test'
                  ? 'border-brand/60 bg-brand/5 text-fg'
                  : 'border-border bg-surface-elevated/40 text-fg-muted hover:border-border-strong hover:text-fg'
              )}
            >
              <div className="flex items-center gap-1.5 font-medium text-xs">
                <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                <span>Test Key</span>
                <span className="text-[10px] font-mono text-fg-muted ml-auto">jk_test_...</span>
              </div>
              <p className="text-[11px] text-fg-muted mt-0.5">Staging, CI pipelines, and local testing</p>
            </button>
          </div>
        </div>

        {/* Scope Presets */}
        <div className="space-y-1.5 pt-1">
          <div className="flex items-center justify-between">
            <label className="text-xs font-medium text-fg flex items-center gap-1.5">
              <Shield className="h-3.5 w-3.5 text-fg-muted" />
              <span>Scopes & Permissions</span>
            </label>
            <div className="flex items-center gap-1">
              <span className="text-[10px] text-fg-muted mr-1">Presets:</span>
              {SCOPE_PRESETS.map((preset) => {
                const isActive =
                  preset.scopes.length === selectedScopes.length &&
                  preset.scopes.every((s) => selectedScopes.includes(s));
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => applyPreset(preset.scopes)}
                    className={cn(
                      'px-1.5 py-0.5 rounded text-[10px] font-medium transition-colors',
                      isActive
                        ? 'bg-brand/20 text-brand border border-brand/40'
                        : 'bg-surface-elevated text-fg-muted hover:text-fg border border-border'
                    )}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Categorized Scope Matrix */}
          <div className="max-h-64 overflow-y-auto rounded-md border border-border bg-surface divide-y divide-border/60">
            {SCOPE_CATEGORIES.map((cat) => {
              const catScopeIds = cat.scopes.map((s) => s.id);
              const allChecked = catScopeIds.every((id) => selectedScopes.includes(id));
              const someChecked =
                !allChecked && catScopeIds.some((id) => selectedScopes.includes(id));

              return (
                <div key={cat.category} className="p-2.5 space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => toggleCategory(catScopeIds)}
                        className="text-fg-muted hover:text-fg transition-colors"
                      >
                        {allChecked ? (
                          <CheckSquare className="h-3.5 w-3.5 text-brand" />
                        ) : someChecked ? (
                          <div className="h-3.5 w-3.5 rounded-sm border border-brand bg-brand/20 flex items-center justify-center">
                            <div className="h-1.5 w-1.5 rounded-xs bg-brand" />
                          </div>
                        ) : (
                          <Square className="h-3.5 w-3.5 text-fg-muted" />
                        )}
                      </button>
                      <span className="text-xs font-semibold text-fg tracking-tight">
                        {cat.category}
                      </span>
                    </div>
                    <span className="text-[10px] text-fg-muted">{cat.description}</span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pl-5">
                    {cat.scopes.map((scope) => {
                      const isChecked = selectedScopes.includes(scope.id);
                      return (
                        <label
                          key={scope.id}
                          className={cn(
                            'flex items-start gap-2 p-1.5 rounded text-left cursor-pointer transition-colors select-none',
                            isChecked
                              ? 'bg-surface-elevated/80 text-fg'
                              : 'hover:bg-surface-elevated/40 text-fg-muted'
                          )}
                        >
                          <Checkbox
                            checked={isChecked}
                            onChange={() => toggleScope(scope.id)}
                            className="mt-0.5 h-3.5 w-3.5"
                          />
                          <div className="min-w-0">
                            <div className="font-mono text-[11px] leading-tight font-medium text-fg">
                              {scope.id}
                            </div>
                            <p className="text-[10px] text-fg-muted leading-tight mt-0.5 truncate">
                              {scope.description}
                            </p>
                          </div>
                        </label>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Error Feedback */}
        {(validationError || formError) && (
          <div className="rounded-md border border-danger/40 bg-danger/10 p-2.5 text-xs text-danger">
            {validationError || formError}
          </div>
        )}
      </form>
    </Dialog>
  );
}
