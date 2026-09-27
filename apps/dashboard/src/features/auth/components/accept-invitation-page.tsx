'use client';

import { Suspense, useState } from 'react';
import Link from 'next/link';
import { useSearchParams, useRouter } from 'next/navigation';
import { useMutation } from '@tanstack/react-query';
import { Loader2 } from 'lucide-react';
import { AuthShell } from '@/features/auth/components/auth-shell';
import { AuthSurface } from '@/features/auth/components/auth-surface';
import { AuthHeader } from '@/features/auth/components/auth-header';
import { AuthAlert } from '@/features/auth/components/auth-alert';
import { AuthSubmitButton } from '@/features/auth/components/auth-submit-button';
import { teamCopy } from '@/config/team';
import { AUTH_CONFIG } from '@/config/auth';
import { PUBLIC_ROUTES } from '@/config/public-routes';
import { ApiError, orgsApi } from '@/lib/api';

function AcceptInvitationInner() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const token = searchParams.get('token')?.trim() || '';
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const acceptMutation = useMutation({
    mutationFn: async () => {
      if (!token) throw new ApiError(teamCopy.inviteAccept.missingToken, 400);
      return orgsApi.acceptInvitation(token);
    },
    onSuccess: () => {
      setDone(true);
      setError(null);
    },
    onError: (err: unknown) => {
      if (err instanceof ApiError && err.status === 401) {
        setError(teamCopy.inviteAccept.loginHint);
        return;
      }
      setError(err instanceof ApiError ? err.userMessage : 'Failed to accept invitation');
    },
  });

  const loginHref = `${AUTH_CONFIG.routes.login}?next=${encodeURIComponent(
    `${PUBLIC_ROUTES.invitationsAccept}?token=${encodeURIComponent(token)}`,
  )}`;

  return (
    <div className="space-y-5">
      <AuthHeader
        title={teamCopy.inviteAccept.title}
        subtitle={teamCopy.inviteAccept.description}
      />

      {!token ? (
        <AuthAlert tone="danger">{teamCopy.inviteAccept.missingToken}</AuthAlert>
      ) : done ? (
        <div className="space-y-4">
          <AuthAlert tone="success">{teamCopy.inviteAccept.success}</AuthAlert>
          <AuthSubmitButton
            type="button"
            state="idle"
            idleLabel={teamCopy.inviteAccept.goDashboard}
            loadingLabel={teamCopy.inviteAccept.goDashboard}
            onClick={() => router.push(AUTH_CONFIG.routes.selectWorkspace)}
          />
        </div>
      ) : (
        <div className="space-y-3.5">
          {error ? <AuthAlert tone="danger">{error}</AuthAlert> : null}
          <AuthSubmitButton
            type="button"
            state={acceptMutation.isPending ? 'loading' : 'idle'}
            idleLabel={teamCopy.inviteAccept.submit}
            loadingLabel={teamCopy.inviteAccept.submitting}
            onClick={() => acceptMutation.mutate()}
          />
          {error === teamCopy.inviteAccept.loginHint ? (
            <Link
              href={loginHref}
              className="inline-flex font-mono text-xs text-fg-secondary underline hover:text-fg"
            >
              {teamCopy.inviteAccept.login} →
            </Link>
          ) : null}
        </div>
      )}
    </div>
  );
}

export function AcceptInvitationPageClient() {
  return (
    <AuthShell>
      <AuthSurface eyebrow="INVITATION" narrow>
        <Suspense
          fallback={
            <div className="flex items-center gap-2 font-mono text-xs text-fg-muted">
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              Loading…
            </div>
          }
        >
          <AcceptInvitationInner />
        </Suspense>
      </AuthSurface>
    </AuthShell>
  );
}
