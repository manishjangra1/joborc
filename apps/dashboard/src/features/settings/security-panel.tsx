'use client';

import * as React from 'react';
import { useState, useMemo } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { settingsCopy } from '@/config/settings';
import { authApi, ApiError } from '@/lib/api';
import { queryKeys } from '@/lib/query-keys';
import { TwoFactorDialog } from './two-factor-dialog';
import {
  Loader2,
  CheckCircle2,
  AlertCircle,
  ShieldCheck,
  KeyRound,
  ShieldAlert,
  Smartphone,
} from 'lucide-react';
import { cn } from '@/lib/utils';

export function SecurityPanel() {
  const queryClient = useQueryClient();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [totpDialogOpen, setTotpDialogOpen] = useState(false);
  const [disableCode, setDisableCode] = useState('');
  const [recoveryCodes, setRecoveryCodes] = useState<string[] | null>(null);

  const meQuery = useQuery({
    queryKey: queryKeys.auth.me(),
    queryFn: () => authApi.me(),
  });

  const totpEnabled = Boolean((meQuery.data as { totpEnabled?: boolean } | undefined)?.totpEnabled);

  const strengthScore = useMemo(() => {
    if (!newPassword) return 0;
    let score = 0;
    if (newPassword.length >= 8) score += 1;
    if (newPassword.length >= 12) score += 1;
    if (/[A-Z]/.test(newPassword) && /[a-z]/.test(newPassword)) score += 1;
    if (/[0-9]/.test(newPassword)) score += 1;
    if (/[^A-Za-z0-9]/.test(newPassword)) score += 1;
    return score;
  }, [newPassword]);

  const strengthLabel = useMemo(() => {
    if (!newPassword) return '';
    if (strengthScore <= 2) return 'Weak';
    if (strengthScore <= 3) return 'Fair';
    if (strengthScore <= 4) return 'Good';
    return 'Strong';
  }, [newPassword, strengthScore]);

  const strengthColor = useMemo(() => {
    if (strengthScore <= 2) return 'bg-danger';
    if (strengthScore <= 3) return 'bg-amber-500';
    if (strengthScore <= 4) return 'bg-blue-500';
    return 'bg-emerald-500';
  }, [strengthScore]);

  const changePasswordMutation = useMutation({
    mutationFn: async () => {
      if (newPassword !== confirmPassword) {
        throw new Error(settingsCopy.security.passwordMismatch);
      }
      return authApi.changePassword({ currentPassword, newPassword });
    },
    onSuccess: () => {
      setSuccessMessage(settingsCopy.security.success);
      setErrorMessage(null);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setTimeout(() => setSuccessMessage(null), 5000);
    },
    onError: (err: unknown) => {
      setSuccessMessage(null);
      if (err instanceof ApiError) {
        setErrorMessage(err.userMessage);
      } else if (err instanceof Error) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage('Failed to update password');
      }
    },
  });

  const disableTotpMutation = useMutation({
    mutationFn: async () => authApi.disableTotp(disableCode),
    onSuccess: async () => {
      setDisableCode('');
      setRecoveryCodes(null);
      setSuccessMessage('Two-factor authentication disabled.');
      await queryClient.invalidateQueries({ queryKey: queryKeys.auth.me() });
      setTimeout(() => setSuccessMessage(null), 5000);
    },
    onError: (err: unknown) => {
      setErrorMessage(err instanceof ApiError ? err.userMessage : 'Failed to disable 2FA');
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSuccessMessage(null);
    setErrorMessage(null);

    if (newPassword.length < 8) {
      setErrorMessage(settingsCopy.security.passwordRequirements);
      return;
    }

    if (newPassword !== confirmPassword) {
      setErrorMessage(settingsCopy.security.passwordMismatch);
      return;
    }

    changePasswordMutation.mutate();
  };

  return (
    <div className="space-y-6">
      <Card className="border-border bg-surface">
        <CardHeader className="border-b border-border pb-3">
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-[var(--joborc-radius-sm)] border border-border bg-surface-elevated text-fg">
              <KeyRound className="h-3.5 w-3.5" />
            </div>
            <div>
              <CardTitle className="text-sm font-semibold tracking-tight text-fg sm:text-base">
                {settingsCopy.security.title}
              </CardTitle>
              <CardDescription className="text-xs text-fg-muted mt-0.5">
                {settingsCopy.security.description}
              </CardDescription>
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-4 sm:p-5">
          <form onSubmit={handleSubmit} className="space-y-4 max-w-md">
            {errorMessage ? (
              <div className="flex items-center gap-2 rounded-[var(--joborc-radius-sm)] border border-danger/20 bg-danger/10 p-2.5 text-xs text-danger font-mono">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{errorMessage}</span>
              </div>
            ) : null}

            {successMessage ? (
              <div className="flex items-center gap-2 rounded-[var(--joborc-radius-sm)] border border-success/20 bg-success/10 p-2.5 text-xs text-success">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>{successMessage}</span>
              </div>
            ) : null}

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-fg">
                {settingsCopy.security.currentPassword}
              </label>
              <Input
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                autoComplete="current-password"
                placeholder={settingsCopy.security.currentPasswordPlaceholder}
                required
                className="text-xs font-mono"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="block text-xs font-medium text-fg">
                  {settingsCopy.security.newPassword}
                </label>
                {strengthLabel ? (
                  <span className="font-mono text-[10px] text-fg-muted">
                    Strength: <span className="font-semibold text-fg">{strengthLabel}</span>
                  </span>
                ) : null}
              </div>
              <Input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                autoComplete="new-password"
                placeholder={settingsCopy.security.newPasswordPlaceholder}
                minLength={8}
                required
                className="text-xs font-mono"
              />

              {newPassword ? (
                <div className="space-y-1 pt-1">
                  <div className="flex gap-1 h-1 w-full bg-surface-elevated rounded-full overflow-hidden">
                    {[1, 2, 3, 4, 5].map((level) => (
                      <div
                        key={level}
                        className={cn(
                          'flex-1 transition-all duration-300',
                          strengthScore >= level ? strengthColor : 'bg-surface-elevated'
                        )}
                      />
                    ))}
                  </div>
                </div>
              ) : null}

              <p className="text-[11px] text-fg-muted">
                {settingsCopy.security.passwordRequirements}
              </p>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-fg">
                {settingsCopy.security.confirmPassword}
              </label>
              <Input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                autoComplete="new-password"
                placeholder={settingsCopy.security.confirmPasswordPlaceholder}
                minLength={8}
                required
                className="text-xs font-mono"
              />
            </div>

            <div className="pt-2">
              <Button
                type="submit"
                variant="primary"
                size="sm"
                disabled={
                  changePasswordMutation.isPending ||
                  !currentPassword ||
                  newPassword.length < 8 ||
                  !confirmPassword
                }
                className="h-8 px-3 text-xs font-medium"
              >
                {changePasswordMutation.isPending ? (
                  <>
                    <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                    {settingsCopy.security.updating}
                  </>
                ) : (
                  settingsCopy.security.submit
                )}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card className="border-border bg-surface">
        <CardHeader className="border-b border-border pb-3">
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-[var(--joborc-radius-sm)] border border-border bg-surface-elevated text-fg">
              <Smartphone className="h-3.5 w-3.5" />
            </div>
            <div>
              <CardTitle className="text-sm font-semibold tracking-tight text-fg sm:text-base">
                {settingsCopy.security.twoFactor.title}
              </CardTitle>
              <CardDescription className="text-xs text-fg-muted mt-0.5">
                {settingsCopy.security.twoFactor.description}
              </CardDescription>
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <Badge
              variant={totpEnabled ? 'success' : 'neutral'}
              className="font-mono text-[9px]"
            >
              {totpEnabled
                ? settingsCopy.security.twoFactor.statusEnabled
                : settingsCopy.security.twoFactor.statusDisabled}
            </Badge>
            {!totpEnabled ? (
              <Button
                type="button"
                variant="primary"
                size="sm"
                className="h-8 text-xs"
                onClick={() => setTotpDialogOpen(true)}
              >
                {settingsCopy.security.twoFactor.enableButton}
              </Button>
            ) : null}
          </div>

          {totpEnabled ? (
            <div className="flex flex-col sm:flex-row gap-2 max-w-md">
              <Input
                type="text"
                value={disableCode}
                onChange={(e) => setDisableCode(e.target.value.trim())}
                placeholder="Authenticator or recovery code"
                className="text-xs font-mono"
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-8 text-xs shrink-0"
                disabled={!disableCode || disableTotpMutation.isPending}
                onClick={() => disableTotpMutation.mutate()}
              >
                {disableTotpMutation.isPending ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  settingsCopy.security.twoFactor.disableButton
                )}
              </Button>
            </div>
          ) : null}

          {recoveryCodes && recoveryCodes.length > 0 ? (
            <div className="rounded border border-border bg-surface-elevated/40 p-3 space-y-2">
              <p className="text-xs font-semibold text-fg">Save these recovery codes</p>
              <ul className="grid grid-cols-2 gap-1 font-mono text-[11px] text-fg-secondary">
                {recoveryCodes.map((code) => (
                  <li key={code}>{code}</li>
                ))}
              </ul>
            </div>
          ) : null}
        </CardContent>
      </Card>

      <Card className="border-border bg-surface">
        <CardHeader className="border-b border-border pb-3">
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-[var(--joborc-radius-sm)] border border-border bg-surface-elevated text-fg">
              <ShieldCheck className="h-3.5 w-3.5" />
            </div>
            <div>
              <CardTitle className="text-sm font-semibold tracking-tight text-fg sm:text-base">
                {settingsCopy.security.securityStatus.title}
              </CardTitle>
              <CardDescription className="text-xs text-fg-muted mt-0.5">
                Overview of authentication and credential encryption protecting your account.
              </CardDescription>
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-4 sm:p-5">
          <div className="space-y-2.5">
            <div className="flex items-start gap-2.5 text-xs">
              <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
              <div>
                <span className="font-semibold text-fg block">
                  {settingsCopy.security.securityStatus.passwordStatus}
                </span>
                <span className="text-[11px] text-fg-muted">
                  Stored securely using salted Argon2id / Bcrypt password hashes.
                </span>
              </div>
            </div>

            <div className="flex items-start gap-2.5 text-xs">
              <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
              <div>
                <span className="font-semibold text-fg block">
                  {settingsCopy.security.securityStatus.sessionStatus}
                </span>
                <span className="text-[11px] text-fg-muted">
                  Client tokens are cryptographically signed with rotation on authentication.
                </span>
              </div>
            </div>

            <div className="flex items-start gap-2.5 text-xs">
              {totpEnabled ? (
                <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
              ) : (
                <ShieldAlert className="h-4 w-4 text-amber-500 shrink-0 mt-0.5" />
              )}
              <div>
                <span className="font-semibold text-fg block">
                  {settingsCopy.security.securityStatus.mfaStatus}
                </span>
                <span className="text-[11px] text-fg-muted">
                  {totpEnabled
                    ? 'Authenticator app (TOTP) is enabled for this account.'
                    : 'Enable TOTP from the two-factor section above for production accounts.'}
                </span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <TwoFactorDialog
        open={totpDialogOpen}
        onClose={() => setTotpDialogOpen(false)}
        onSuccess={(codes) => {
          setRecoveryCodes(codes ?? null);
          setSuccessMessage('Two-factor authentication enabled.');
          void queryClient.invalidateQueries({ queryKey: queryKeys.auth.me() });
          setTimeout(() => setSuccessMessage(null), 5000);
        }}
      />
    </div>
  );
}
