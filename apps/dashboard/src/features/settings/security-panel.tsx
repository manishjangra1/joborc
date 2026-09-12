'use client';

import * as React from 'react';
import { useState, useMemo } from 'react';
import { useMutation } from '@tanstack/react-query';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { settingsCopy } from '@/config/settings';
import { authApi, ApiError } from '@/lib/api';
import { TwoFactorDialog } from './two-factor-dialog';
import {
  Lock,
  Loader2,
  CheckCircle2,
  AlertCircle,
  ShieldCheck,
  KeyRound,
  ShieldAlert,
  Smartphone,
  Check,
} from 'lucide-react';
import { cn } from '@/lib/utils';

export function SecurityPanel() {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // 2FA state
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(false);
  const [twoFactorDialogOpen, setTwoFactorDialogOpen] = useState(false);
  const [twoFactorFeedback, setTwoFactorFeedback] = useState<string | null>(null);

  // Password strength calculation
  const strengthScore = useMemo(() => {
    if (!newPassword) return 0;
    let score = 0;
    if (newPassword.length >= 8) score += 1;
    if (newPassword.length >= 12) score += 1;
    if (/[A-Z]/.test(newPassword) && /[a-z]/.test(newPassword)) score += 1;
    if (/[0-9]/.test(newPassword)) score += 1;
    if (/[^A-Za-z0-9]/.test(newPassword)) score += 1;
    return score; // 0 to 5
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
      {/* 1. Password Update Card */}
      <Card className="border-border bg-surface">
        <CardHeader className="border-b border-border pb-3">
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-[var(--jobinn-radius-sm)] border border-border bg-surface-elevated text-fg">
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
              <div className="flex items-center gap-2 rounded-[var(--jobinn-radius-sm)] border border-danger/20 bg-danger/10 p-2.5 text-xs text-danger font-mono">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{errorMessage}</span>
              </div>
            ) : null}

            {successMessage ? (
              <div className="flex items-center gap-2 rounded-[var(--jobinn-radius-sm)] border border-success/20 bg-success/10 p-2.5 text-xs text-success">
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

              {/* Password Strength Meter Bar */}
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

      {/* 2. Two-Factor Authentication Card */}
      <Card className="border-border bg-surface">
        <CardHeader className="border-b border-border pb-3">
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-[var(--jobinn-radius-sm)] border border-border bg-surface-elevated text-fg">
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
          {twoFactorFeedback ? (
            <div className="flex items-center gap-2 rounded-[var(--jobinn-radius-sm)] border border-success/20 bg-success/10 p-2.5 text-xs text-success">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{twoFactorFeedback}</span>
            </div>
          ) : null}

          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-lg border border-border bg-surface-elevated/40 p-3.5">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-fg">Authenticator App (TOTP)</span>
                {twoFactorEnabled ? (
                  <Badge variant="default" className="bg-emerald-500/10 text-emerald-500 border-emerald-500/20 font-mono text-[9px]">
                    <Check className="mr-1 h-2.5 w-2.5" />
                    {settingsCopy.security.twoFactor.statusEnabled}
                  </Badge>
                ) : (
                  <Badge variant="neutral" className="font-mono text-[9px] text-fg-muted">
                    {settingsCopy.security.twoFactor.statusDisabled}
                  </Badge>
                )}
              </div>
              <p className="text-xs text-fg-muted">
                Use Google Authenticator, 1Password, or Authy to generate one-time codes.
              </p>
            </div>

            <div>
              {twoFactorEnabled ? (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setTwoFactorEnabled(false);
                    setTwoFactorFeedback('Two-factor authentication has been disabled.');
                    setTimeout(() => setTwoFactorFeedback(null), 4000);
                  }}
                  className="h-8 text-xs text-danger hover:bg-danger/10"
                >
                  {settingsCopy.security.twoFactor.disableButton}
                </Button>
              ) : (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setTwoFactorDialogOpen(true)}
                  className="h-8 text-xs font-mono"
                >
                  <ShieldCheck className="h-3.5 w-3.5 mr-1 text-brand" />
                  {settingsCopy.security.twoFactor.enableButton}
                </Button>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 3. Security Checklist Card */}
      <Card className="border-border bg-surface">
        <CardHeader className="border-b border-border pb-3">
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-[var(--jobinn-radius-sm)] border border-border bg-surface-elevated text-fg">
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
              {twoFactorEnabled ? (
                <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
              ) : (
                <ShieldAlert className="h-4 w-4 text-amber-500 shrink-0 mt-0.5" />
              )}
              <div>
                <span className="font-semibold text-fg block">
                  {settingsCopy.security.securityStatus.mfaStatus}
                </span>
                <span className="text-[11px] text-fg-muted">
                  {twoFactorEnabled
                    ? 'Two-factor TOTP verification is active on this account.'
                    : 'Add 2FA to prevent unauthorized credential reuse.'}
                </span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Two Factor Setup Dialog */}
      <TwoFactorDialog
        open={twoFactorDialogOpen}
        onClose={() => setTwoFactorDialogOpen(false)}
        onSuccess={() => {
          setTwoFactorEnabled(true);
          setTwoFactorFeedback('Two-factor authentication successfully configured and enabled!');
          setTimeout(() => setTwoFactorFeedback(null), 5000);
        }}
      />
    </div>
  );
}
