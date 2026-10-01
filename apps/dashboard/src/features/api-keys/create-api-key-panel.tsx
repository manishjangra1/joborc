'use client';

import * as React from 'react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { apiKeysCopy } from '@/config/observe-manage';
import { SCOPE_CATEGORIES, SCOPE_PRESETS, API_KEY_SCOPES } from './scopes-catalog';
import { ApiKeyEnvironment } from './types';
import { KeyRound, Shield, Loader2, Plus, X, CheckSquare, Square, AlertCircle } from 'lucide-react';
import { cn } from '@/lib/utils';

interface CreateApiKeyPanelProps {
  onClose: () => void;
  onSubmit: (data: { name: string; env: ApiKeyEnvironment; scopes: string[] }) => Promise<void>;
  isPending: boolean;
  formError?: string | null;
}

export function CreateApiKeyPanel({
  onClose,
  onSubmit,
  isPending,
  formError,
}: CreateApiKeyPanelProps) {
  const [name, setName] = useState('');
  const [env, setEnv] = useState<ApiKeyEnvironment>('live');
  const [selectedScopes, setSelectedScopes] = useState<string[]>(
    API_KEY_SCOPES.map((s) => s.id) // Default to full access
  );
  const [validationError, setValidationError] = useState<string | null>(null);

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
    setValidationError(null);

    const trimmedName = name.trim();
    if (!trimmedName) {
      setValidationError(apiKeysCopy.dialog.requiredNameError);
      return;
    }
    if (selectedScopes.length === 0) {
      setValidationError(apiKeysCopy.dialog.requiredScopesError);
      return;
    }

    try {
      await onSubmit({
        name: trimmedName,
        env,
        scopes: selectedScopes,
      });
    } catch (err: unknown) {
      setValidationError(err instanceof Error ? err.message : apiKeysCopy.dialog.failedCreateError);
    }
  };

  return (
    <div className="h-full flex flex-col rounded-lg border border-border bg-surface text-fg overflow-hidden shadow-sm">
      {/* Pinned Header */}
      <div className="shrink-0 flex items-center justify-between border-b border-border/80 p-3.5 bg-surface-elevated/20">
        <div className="flex items-center gap-2 min-w-0 pr-2">
          <KeyRound className="h-4 w-4 text-brand shrink-0" />
          <div className="min-w-0">
            <h3 className="text-sm font-semibold tracking-tight text-fg">{apiKeysCopy.dialog.title}</h3>
            <p className="text-[11px] text-fg-muted truncate">
              {apiKeysCopy.dialog.createDescription}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          disabled={isPending}
          className="rounded p-1 text-fg-muted hover:bg-surface-elevated hover:text-fg transition-colors shrink-0"
          aria-label="Close panel"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Form with internal scrollable body and pinned footer */}
      <form onSubmit={handleSubmit} className="flex-1 min-h-0 flex flex-col overflow-hidden">
        {/* Scrollable Body */}
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 space-y-4">
          {/* Name Input */}
          <div className="space-y-1">
            <label className="block text-xs font-medium text-fg">
              {apiKeysCopy.dialog.nameLabel} <span className="text-danger">*</span>
            </label>
            <Input
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (validationError) setValidationError(null);
              }}
              placeholder={apiKeysCopy.dialog.namePlaceholder}
              disabled={isPending}
              className="text-xs font-mono placeholder:font-sans"
              autoFocus
            />
            <p className="text-[11px] text-fg-muted">
              {apiKeysCopy.dialog.nameHint}
            </p>
          </div>

          {/* Environment Selection */}
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-fg">{apiKeysCopy.dialog.environment}</label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setEnv('live')}
                disabled={isPending}
                className={cn(
                  'flex flex-col items-start p-2.5 rounded-md border text-left transition-colors',
                  env === 'live'
                    ? 'border-brand/60 bg-brand/5 text-fg'
                    : 'border-border bg-surface-elevated/40 text-fg-muted hover:border-border-strong hover:text-fg'
                )}
              >
                <div className="flex items-center gap-1.5 font-medium text-xs w-full">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 shrink-0" />
                  <span className="font-semibold text-fg">{apiKeysCopy.dialog.liveKey}</span>
                  <span className="text-[10px] font-mono text-fg-muted ml-auto truncate">{apiKeysCopy.dialog.liveKeyPrefix}</span>
                </div>
                <p className="text-[11px] text-fg-muted mt-0.5">{apiKeysCopy.dialog.liveKeyDesc}</p>
              </button>

              <button
                type="button"
                onClick={() => setEnv('test')}
                disabled={isPending}
                className={cn(
                  'flex flex-col items-start p-2.5 rounded-md border text-left transition-colors',
                  env === 'test'
                    ? 'border-brand/60 bg-brand/5 text-fg'
                    : 'border-border bg-surface-elevated/40 text-fg-muted hover:border-border-strong hover:text-fg'
                )}
              >
                <div className="flex items-center gap-1.5 font-medium text-xs w-full">
                  <span className="h-1.5 w-1.5 rounded-full bg-amber-500 shrink-0" />
                  <span className="font-semibold text-fg">{apiKeysCopy.dialog.testKey}</span>
                  <span className="text-[10px] font-mono text-fg-muted ml-auto truncate">{apiKeysCopy.dialog.testKeyPrefix}</span>
                </div>
                <p className="text-[11px] text-fg-muted mt-0.5">{apiKeysCopy.dialog.testKeyDesc}</p>
              </button>
            </div>
          </div>

          {/* Scope Presets and Matrix */}
          <div className="space-y-2 pt-1">
            <div className="flex items-center justify-between flex-wrap gap-1">
              <label className="text-xs font-medium text-fg flex items-center gap-1.5">
                <Shield className="h-3.5 w-3.5 text-fg-muted" />
                <span>{apiKeysCopy.dialog.scopesLabel} <span className="text-danger">*</span></span>
              </label>

              <div className="flex items-center gap-1">
                <span className="text-[10px] text-fg-muted mr-1">{apiKeysCopy.dialog.presetsLabel}</span>
                {SCOPE_PRESETS.map((preset) => {
                  const isActive =
                    preset.scopes.length === selectedScopes.length &&
                    preset.scopes.every((s) => selectedScopes.includes(s));
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => applyPreset(preset.scopes)}
                      disabled={isPending}
                      className={cn(
                        'px-1.5 py-0.5 rounded text-[10px] font-medium transition-colors',
                        isActive
                          ? 'bg-brand/20 text-brand border border-brand/40 font-semibold'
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
            <div className="rounded-md border border-border bg-surface divide-y divide-border/60">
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
                          disabled={isPending}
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
                              disabled={isPending}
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

          {/* Validation / Form Error */}
          {(validationError || formError) && (
            <div className="flex items-center gap-2 rounded-md bg-danger/10 border border-danger/20 p-2.5 text-xs text-danger">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{validationError || formError}</span>
            </div>
          )}
        </div>

        {/* Pinned Action Footer */}
        <div className="shrink-0 flex items-center justify-between border-t border-border/80 p-3 bg-surface-elevated/20">
          <div className="text-[11px] text-fg-muted font-mono">
            {selectedScopes.length} of {API_KEY_SCOPES.length} scopes
          </div>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onClose}
              disabled={isPending}
              className="h-8 px-3 text-xs font-mono"
            >
              {apiKeysCopy.dialog.cancel}
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="sm"
              disabled={isPending || !name.trim() || selectedScopes.length === 0}
              className="h-8 gap-1.5 px-3 text-xs font-medium"
            >
              {isPending ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>{apiKeysCopy.dialog.generating}</span>
                </>
              ) : (
                <>
                  <Plus className="h-3.5 w-3.5" />
                  <span>{apiKeysCopy.dialog.submit}</span>
                </>
              )}
            </Button>
          </div>
        </div>
      </form>
    </div>
  );
}

