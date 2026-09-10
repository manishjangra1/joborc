'use client';

import { Suspense, useState } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { useMutation } from '@tanstack/react-query';
import { Mail } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { teamCopy } from '@/config/team';
import { ApiError, orgsApi } from '@/lib/api';
import { Loader2 } from 'lucide-react';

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

  return (
    <div className="flex min-h-[70vh] items-center justify-center px-4 py-12">
      <Card className="w-full max-w-md">
        <CardHeader>
          <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-[var(--jobinn-radius-sm)] border border-border bg-surface-elevated text-fg">
            <Mail className="h-5 w-5" />
          </div>
          <CardTitle>{teamCopy.inviteAccept.title}</CardTitle>
          <CardDescription>{teamCopy.inviteAccept.description}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {!token ? (
            <p className="text-sm text-danger">{teamCopy.inviteAccept.missingToken}</p>
          ) : done ? (
            <>
              <p className="text-sm text-fg">{teamCopy.inviteAccept.success}</p>
              <Button variant="primary" size="sm" onClick={() => router.push('/select-workspace')}>
                {teamCopy.inviteAccept.goDashboard}
              </Button>
            </>
          ) : (
            <>
              {error ? <p className="text-sm text-danger">{error}</p> : null}
              <div className="flex flex-wrap gap-2">
                <Button
                  variant="primary"
                  size="sm"
                  disabled={acceptMutation.isPending}
                  onClick={() => acceptMutation.mutate()}
                >
                  {acceptMutation.isPending ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      {teamCopy.inviteAccept.submitting}
                    </>
                  ) : (
                    teamCopy.inviteAccept.submit
                  )}
                </Button>
                {error === teamCopy.inviteAccept.loginHint ? (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      router.push(
                        `/login?next=${encodeURIComponent(`/invitations/accept?token=${token}`)}`,
                      )
                    }
                  >
                    {teamCopy.inviteAccept.login}
                  </Button>
                ) : null}
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export default function AcceptInvitationPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[70vh] items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-fg-muted" />
        </div>
      }
    >
      <AcceptInvitationInner />
    </Suspense>
  );
}
