'use client';

import * as React from 'react';
import { useState } from 'react';
import { Dialog } from '@joborc/ui';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ShieldCheck, Copy, Check, QrCode, Loader2, AlertCircle } from 'lucide-react';
import { authApi, ApiError } from '@/lib/api';

interface TwoFactorDialogProps {
  open: boolean;
  onClose: () => void;
  onSuccess: (recoveryCodes?: string[]) => void;
}

export function TwoFactorDialog({ open, onClose, onSuccess }: TwoFactorDialogProps) {
  const [copiedSecret, setCopiedSecret] = useState(false);
  const [tokenInput, setTokenInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [secret, setSecret] = useState<string | null>(null);
  const [otpauthUrl, setOtpauthUrl] = useState<string | null>(null);

  React.useEffect(() => {
    if (!open) return;
    setTokenInput('');
    setError(null);
    setIsVerifying(false);
    setSecret(null);
    setOtpauthUrl(null);

    let cancelled = false;
    const enroll = async () => {
      setIsLoading(true);
      try {
        const res = await authApi.beginTotpEnroll();
        if (cancelled) return;
        setSecret(res.secret);
        setOtpauthUrl(res.otpauthUrl);
      } catch (err) {
        if (cancelled) return;
        setError(err instanceof ApiError ? err.userMessage : 'Failed to start TOTP enrollment');
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };
    void enroll();
    return () => {
      cancelled = true;
    };
  }, [open]);

  const handleCopySecret = () => {
    if (!secret) return;
    void navigator.clipboard.writeText(secret);
    setCopiedSecret(true);
    setTimeout(() => setCopiedSecret(false), 1500);
  };

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (tokenInput.length !== 6) {
      setError('Please enter a 6-digit verification code.');
      return;
    }
    setError(null);
    setIsVerifying(true);
    try {
      const res = await authApi.confirmTotpEnroll(tokenInput);
      onSuccess(res.recoveryCodes);
      onClose();
    } catch (err) {
      setError(err instanceof ApiError ? err.userMessage : 'Invalid verification code. Please try again.');
    } finally {
      setIsVerifying(false);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={() => {
        if (!isVerifying && !isLoading) onClose();
      }}
      title={
        <div className="flex items-center gap-2 text-fg">
          <ShieldCheck className="h-4 w-4 text-brand" />
          <span>Configure Two-Factor Authentication</span>
        </div>
      }
      footer={
        <div className="flex items-center justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onClose}
            disabled={isVerifying || isLoading}
            className="h-8 text-xs font-mono"
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="primary"
            size="sm"
            onClick={handleVerify}
            disabled={tokenInput.length !== 6 || isVerifying || isLoading || !secret}
            className="h-8 text-xs font-medium"
          >
            {isVerifying ? (
              <>
                <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                Verifying…
              </>
            ) : (
              'Verify and Enable'
            )}
          </Button>
        </div>
      }
    >
      <div className="space-y-4 text-xs">
        <p className="text-fg-secondary leading-relaxed">
          Scan the QR code with your authenticator app (such as Google Authenticator, 1Password, or Authy), or manually enter the key below.
        </p>

        {error ? (
          <div className="flex items-center gap-2 rounded-[var(--joborc-radius-sm)] border border-danger/20 bg-danger/10 p-2.5 text-danger font-mono text-[11px]">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        ) : null}

        {isLoading ? (
          <div className="flex items-center gap-2 text-fg-muted font-mono">
            <Loader2 className="h-4 w-4 animate-spin" />
            Generating secret…
          </div>
        ) : (
          <div className="flex flex-col sm:flex-row items-center gap-4 rounded-lg border border-border bg-surface-elevated/40 p-4">
            <div className="flex h-28 w-28 shrink-0 items-center justify-center rounded border border-border bg-surface shadow-sm">
              {otpauthUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  alt="TOTP QR code"
                  className="h-28 w-28"
                  src={`https://api.qrserver.com/v1/create-qr-code/?size=112x112&data=${encodeURIComponent(otpauthUrl)}`}
                />
              ) : (
                <QrCode className="h-20 w-20 text-fg-secondary opacity-90" />
              )}
            </div>

            <div className="space-y-2 min-w-0 flex-1">
              <span className="text-[11px] font-mono text-fg-muted uppercase tracking-wider block">
                Manual Setup Key
              </span>
              <div className="flex items-center gap-2">
                <code className="font-mono text-xs font-semibold text-fg bg-surface border border-border px-2 py-1 rounded select-all block truncate">
                  {secret ?? '—'}
                </code>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleCopySecret}
                  disabled={!secret}
                  className="h-7 px-2 text-xs shrink-0"
                >
                  {copiedSecret ? (
                    <Check className="h-3 w-3 text-emerald-500" />
                  ) : (
                    <Copy className="h-3 w-3 text-fg-muted" />
                  )}
                </Button>
              </div>
              <p className="text-[10px] text-fg-muted">
                Time-based one-time password (TOTP) algorithm: SHA1, 30s period.
              </p>
            </div>
          </div>
        )}

        <form onSubmit={handleVerify} className="space-y-2 pt-1">
          <label className="block font-medium text-fg">
            Enter 6-Digit Verification Code
          </label>
          <Input
            type="text"
            inputMode="numeric"
            maxLength={6}
            value={tokenInput}
            onChange={(e) => setTokenInput(e.target.value.replace(/\D/g, ''))}
            placeholder="000000"
            className="text-center font-mono text-sm tracking-widest bg-surface-elevated"
            autoFocus
          />
        </form>
      </div>
    </Dialog>
  );
}
