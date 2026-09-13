'use client';

import * as React from 'react';
import { useState } from 'react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { settingsCopy } from '@/config/settings';
import { authApi, ApiError } from '@/lib/api';
import {
  User,
  Copy,
  Check,
  ShieldCheck,
  Mail,
  Clock,
  Calendar,
  Globe,
  Loader2,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import type { UserProfileData } from './types';

interface ProfilePanelProps {
  user: UserProfileData | null;
}

const TIMEZONES = [
  { value: 'UTC', label: 'UTC (Coordinated Universal Time)' },
  { value: 'America/New_York', label: 'America/New York (EST/EDT)' },
  { value: 'America/Los_Angeles', label: 'America/Los Angeles (PST/PDT)' },
  { value: 'Europe/London', label: 'Europe/London (GMT/BST)' },
  { value: 'Europe/Berlin', label: 'Europe/Berlin (CET/CEST)' },
  { value: 'Asia/Kolkata', label: 'Asia/Kolkata (IST - UTC+05:30)' },
  { value: 'Asia/Tokyo', label: 'Asia/Tokyo (JST - UTC+09:00)' },
  { value: 'Asia/Singapore', label: 'Asia/Singapore (SGT - UTC+08:00)' },
];

const DATE_FORMATS = [
  { value: 'iso', label: 'ISO 8601 (YYYY-MM-DD HH:mm:ss)' },
  { value: 'relative', label: 'Relative (e.g. 5m ago, 2h ago)' },
  { value: 'us', label: 'US Format (MM/DD/YYYY, hh:mm A)' },
  { value: 'eu', label: 'European Format (DD/MM/YYYY, HH:mm)' },
];

export function ProfilePanel({ user }: ProfilePanelProps) {
  const [copiedId, setCopiedId] = useState(false);
  const [name, setName] = useState(user?.displayName || '');
  const [timezone, setTimezone] = useState('UTC');
  const [dateFormat, setDateFormat] = useState('iso');
  const [isSaving, setIsSaving] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [emailVerified, setEmailVerified] = useState(Boolean(user?.emailVerified));
  const [resendStatus, setResendStatus] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');
  const [resendMessage, setResendMessage] = useState<string | null>(null);

  React.useEffect(() => {
    if (user?.displayName) {
      setName(user.displayName);
    }
    setEmailVerified(Boolean(user?.emailVerified));
  }, [user?.displayName, user?.emailVerified]);

  React.useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const me = await authApi.me();
        if (cancelled) return;
        setEmailVerified(Boolean(me.emailVerified));
      } catch {
        // keep tenant-provider value
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const handleCopyId = () => {
    if (user?.id) {
      void navigator.clipboard.writeText(user.id);
      setCopiedId(true);
      setTimeout(() => setCopiedId(false), 1500);
    }
  };

  const handleResendVerification = async () => {
    setResendStatus('sending');
    setResendMessage(null);
    try {
      const res = await authApi.resendEmailVerification();
      setResendStatus('sent');
      setResendMessage(
        res.sent
          ? settingsCopy.profile.resendVerificationSent
          : settingsCopy.profile.emailVerifiedBadge,
      );
      if (!res.sent) {
        setEmailVerified(true);
      }
    } catch (err) {
      setResendStatus('error');
      setResendMessage(err instanceof ApiError ? err.userMessage : 'Unable to send verification email');
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setSavedSuccess(false);
    try {
      // Simulate save
      await new Promise((resolve) => setTimeout(resolve, 600));
      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 3000);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* 1. Personal Identity Card */}
      <Card className="border-border bg-surface">
        <CardHeader className="border-b border-border pb-3">
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-[var(--joborc-radius-sm)] border border-border bg-surface-elevated text-fg">
              <User className="h-3.5 w-3.5" />
            </div>
            <div>
              <CardTitle className="text-sm font-semibold tracking-tight text-fg sm:text-base">
                {settingsCopy.profile.title}
              </CardTitle>
              <CardDescription className="text-xs text-fg-muted mt-0.5">
                {settingsCopy.profile.description}
              </CardDescription>
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-4 sm:p-5 space-y-4">
          <form onSubmit={handleSave} className="space-y-4 max-w-xl">
            {savedSuccess ? (
              <div className="flex items-center gap-2 rounded-[var(--joborc-radius-sm)] border border-success/20 bg-success/10 p-2.5 text-xs text-success">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>{settingsCopy.profile.saved}</span>
              </div>
            ) : null}

            {/* Display Name Input */}
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-fg">
                {settingsCopy.profile.nameLabel}
              </label>
              <Input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={settingsCopy.profile.namePlaceholder}
                className="text-xs"
              />
            </div>

            {/* Email (readonly + real verification status) */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="block text-xs font-medium text-fg">
                  {settingsCopy.profile.emailLabel}
                </label>
                {emailVerified ? (
                  <Badge
                    variant="default"
                    className="bg-emerald-500/10 text-emerald-500 border-emerald-500/20 font-mono text-[9px]"
                  >
                    <Check className="mr-1 h-2.5 w-2.5" />
                    {settingsCopy.profile.emailVerifiedBadge}
                  </Badge>
                ) : (
                  <Badge
                    variant="default"
                    className="bg-warning/10 text-warning border-warning/20 font-mono text-[9px]"
                  >
                    <AlertCircle className="mr-1 h-2.5 w-2.5" />
                    {settingsCopy.profile.emailUnverifiedBadge}
                  </Badge>
                )}
              </div>
              <div className="relative">
                <Mail className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-fg-muted" />
                <Input
                  type="email"
                  defaultValue={user?.email || ''}
                  readOnly
                  className="pl-8 text-xs font-mono bg-surface-elevated/50"
                />
              </div>
              <p className="text-[11px] text-fg-muted">
                {emailVerified
                  ? settingsCopy.profile.emailHint
                  : settingsCopy.profile.emailUnverifiedHint}
              </p>
              {!emailVerified ? (
                <div className="flex flex-col gap-2 pt-1">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-8 w-fit text-xs font-mono"
                    disabled={resendStatus === 'sending'}
                    onClick={() => void handleResendVerification()}
                  >
                    {resendStatus === 'sending' ? (
                      <>
                        <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" />
                        {settingsCopy.profile.resendVerificationSending}
                      </>
                    ) : (
                      settingsCopy.profile.resendVerification
                    )}
                  </Button>
                  {resendMessage ? (
                    <p
                      className={`text-[11px] font-mono ${
                        resendStatus === 'error' ? 'text-danger' : 'text-success'
                      }`}
                    >
                      {resendMessage}
                    </p>
                  ) : null}
                </div>
              ) : null}
            </div>

            {/* Account Meta Grid */}
            <div className="pt-2 border-t border-border grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <span className="text-[11px] font-mono text-fg-muted uppercase tracking-wider">
                  {settingsCopy.profile.userIdLabel}
                </span>
                <div className="flex items-center gap-1.5">
                  <span className="font-mono text-xs text-fg bg-surface-elevated border border-border px-2 py-0.5 rounded">
                    {user?.id ? `${user.id.slice(0, 16)}…` : '—'}
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyId}
                    className="p-1 text-fg-muted hover:text-fg transition-colors"
                    title="Copy full user ID"
                  >
                    {copiedId ? (
                      <Check className="h-3.5 w-3.5 text-emerald-500" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                  </button>
                </div>
              </div>

              <div className="space-y-1">
                <span className="text-[11px] font-mono text-fg-muted uppercase tracking-wider">
                  {settingsCopy.profile.roleLabel}
                </span>
                <div>
                  <Badge variant="default" className="text-[10px] font-mono capitalize">
                    <ShieldCheck className="mr-1 h-3 w-3 text-fg-muted" />
                    {user?.role || 'Developer'}
                  </Badge>
                </div>
              </div>
            </div>

            <div className="pt-2">
              <Button
                type="submit"
                variant="primary"
                size="sm"
                disabled={isSaving}
                className="h-8 px-3 text-xs font-medium"
              >
                {isSaving ? (
                  <>
                    <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                    {settingsCopy.profile.saving}
                  </>
                ) : (
                  settingsCopy.profile.saveChanges
                )}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* 2. Regional & Developer Defaults */}
      <Card className="border-border bg-surface">
        <CardHeader className="border-b border-border pb-3">
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-[var(--joborc-radius-sm)] border border-border bg-surface-elevated text-fg">
              <Globe className="h-3.5 w-3.5" />
            </div>
            <div>
              <CardTitle className="text-sm font-semibold tracking-tight text-fg sm:text-base">
                Localization & Console Defaults
              </CardTitle>
              <CardDescription className="text-xs text-fg-muted mt-0.5">
                Set default timezone and timestamp formatting for job timeline graphs and metric charts.
              </CardDescription>
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-4 sm:p-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-xl">
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-fg flex items-center gap-1.5">
                <Clock className="h-3 w-3 text-fg-muted" />
                <span>{settingsCopy.profile.timezoneLabel}</span>
              </label>
              <select
                value={timezone}
                onChange={(e) => setTimezone(e.target.value)}
                className="w-full rounded-[var(--joborc-radius-sm)] border border-border bg-surface px-2.5 py-1.5 text-xs text-fg focus:border-brand focus:outline-none"
              >
                {TIMEZONES.map((tz) => (
                  <option key={tz.value} value={tz.value}>
                    {tz.label}
                  </option>
                ))}
              </select>
              <p className="text-[11px] text-fg-muted">
                {settingsCopy.profile.timezoneHint}
              </p>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-fg flex items-center gap-1.5">
                <Calendar className="h-3 w-3 text-fg-muted" />
                <span>{settingsCopy.profile.dateFormatLabel}</span>
              </label>
              <select
                value={dateFormat}
                onChange={(e) => setDateFormat(e.target.value)}
                className="w-full rounded-[var(--joborc-radius-sm)] border border-border bg-surface px-2.5 py-1.5 text-xs text-fg focus:border-brand focus:outline-none"
              >
                {DATE_FORMATS.map((df) => (
                  <option key={df.value} value={df.value}>
                    {df.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
