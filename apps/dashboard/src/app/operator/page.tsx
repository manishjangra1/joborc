'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { FEATURE_FLAGS } from '@/config/feature-flags';
import { ROUTES } from '@/config/routes';
import { PageHeader } from '@/components/ui/page-header';
import { Button } from '@/components/ui/button';
import { ErrorState } from '@/components/ui/error-state';
import { EmptyState } from '@/components/ui/empty-state';

/**
 * Operator console — uses /api/operator/* (not tenant BFF).
 * Tenant `/api/proxy` blocklist still rejects `internal/` paths.
 */
export default function OperatorConsolePage() {
  const router = useRouter();
  const [token, setToken] = React.useState('');
  const [loggedIn, setLoggedIn] = React.useState(false);
  const [orphans, setOrphans] = React.useState<unknown[] | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(false);

  React.useEffect(() => {
    if (!FEATURE_FLAGS.operatorConsole) {
      router.replace(ROUTES.login);
    }
  }, [router]);

  if (!FEATURE_FLAGS.operatorConsole) {
    return null;
  }

  const login = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch('/api/operator/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token }),
      });
      if (!res.ok) {
        throw new Error('Invalid operator token');
      }
      setLoggedIn(true);
      setToken('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  const loadOrphans = async () => {
    setError(null);
    setLoading(true);
    try {
      const res = await fetch('/api/operator/storage/orphans');
      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as { detail?: string };
        throw new Error(body.detail ?? `HTTP ${res.status}`);
      }
      const data = (await res.json()) as unknown;
      setOrphans(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Request failed');
      setOrphans(null);
    } finally {
      setLoading(false);
    }
  };

  const logout = async () => {
    await fetch('/api/operator/session', { method: 'DELETE' });
    setLoggedIn(false);
    setOrphans(null);
  };

  return (
    <div className="mx-auto max-w-3xl space-y-8 px-4 py-10">
      <PageHeader
        title="Operator console"
        description="Internal storage and health tools. Authenticated separately from tenant sessions."
      />

      {!loggedIn ? (
        <form onSubmit={login} className="space-y-4 rounded-md border border-border bg-surface p-6">
          <label className="block text-sm font-medium text-fg">
            Operator token
            <input
              type="password"
              value={token}
              onChange={(e) => setToken(e.target.value)}
              className="mt-1 w-full rounded-md border border-border bg-bg px-3 py-2 font-mono text-sm"
              autoComplete="off"
            />
          </label>
          {error ? <p className="text-sm text-destructive">{error}</p> : null}
          <Button type="submit" disabled={loading || !token.trim()}>
            Sign in
          </Button>
        </form>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => void loadOrphans()} disabled={loading}>
              Load storage orphans
            </Button>
            <Button variant="outline" onClick={() => void logout()}>
              Sign out
            </Button>
          </div>

          {error ? (
            <ErrorState error={new Error(error)} onRetry={() => void loadOrphans()} compact />
          ) : null}

          {orphans && orphans.length === 0 ? (
            <EmptyState title="No orphan candidates" description="Storage orphan ledger is empty." />
          ) : null}

          {orphans && orphans.length > 0 ? (
            <pre className="overflow-auto rounded-md border border-border bg-bg p-4 text-xs">
              {JSON.stringify(orphans, null, 2)}
            </pre>
          ) : null}
        </div>
      )}
    </div>
  );
}
