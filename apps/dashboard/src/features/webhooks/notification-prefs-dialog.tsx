'use client';

import * as React from 'react';
import { Dialog } from '@jobinn/ui';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import type { NotificationPreferences } from './types';
import { Bell, Loader2, Mail, ShieldAlert, CheckCircle2 } from 'lucide-react';

interface NotificationPrefsDialogProps {
  open: boolean;
  onClose: () => void;
  preferences: NotificationPreferences;
  onUpdate: (prefs: NotificationPreferences) => Promise<void>;
  isLoading: boolean;
  isSaving: boolean;
}

const PREF_OPTIONS: { key: keyof Omit<NotificationPreferences, 'organizationId' | 'updatedAt'>; label: string; description: string }[] = [
  {
    key: 'emailJobFailed',
    label: 'Job Execution Failures',
    description: 'Receive immediate email alerts when any job fails terminally or exhausts its retry budget.',
  },
  {
    key: 'emailSpendLimit',
    label: 'Spend Limit Triggers',
    description: 'Alert when organization monthly spend approaches or reaches configured budget threshold.',
  },
  {
    key: 'emailUsageThreshold',
    label: 'Quota & Usage Thresholds',
    description: 'Alert when monthly job count or bandwidth reaches 80% and 100% of included plan tier limits.',
  },
  {
    key: 'emailInvoiceFinalized',
    label: 'Invoice Finalization',
    description: 'Receive email receipts when monthly subscription invoices are finalized and charged.',
  },
];

export function NotificationPrefsDialog({
  open,
  onClose,
  preferences,
  onUpdate,
  isLoading,
  isSaving,
}: NotificationPrefsDialogProps) {
  const [localPrefs, setLocalPrefs] = React.useState<NotificationPreferences>(preferences);

  React.useEffect(() => {
    setLocalPrefs(preferences);
  }, [preferences]);

  const handleToggle = (key: keyof Omit<NotificationPreferences, 'organizationId' | 'updatedAt'>) => {
    const next = {
      ...localPrefs,
      [key]: !localPrefs[key],
    };
    setLocalPrefs(next);
  };

  const handleSave = async () => {
    await onUpdate(localPrefs);
    onClose();
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={
        <div className="flex items-center gap-2">
          <Mail className="h-4 w-4 text-brand" />
          <span className="text-sm font-semibold text-fg">Email Notification Alerts</span>
        </div>
      }
      footer={
        <div className="flex items-center justify-end gap-2 w-full">
          <Button variant="outline" size="sm" onClick={onClose} disabled={isSaving}>
            Cancel
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={handleSave}
            disabled={isSaving || isLoading}
          >
            {isSaving ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />
                Saving...
              </>
            ) : (
              'Save preferences'
            )}
          </Button>
        </div>
      }
    >
      <div className="space-y-4 max-w-lg text-xs">
        <p className="text-fg-muted leading-relaxed">
          Configure email dispatch rules for critical organization and job lifecycle events. Alerts are delivered directly to registered organization administrators.
        </p>

        {isLoading ? (
          <div className="flex h-32 items-center justify-center">
            <Loader2 className="h-5 w-5 animate-spin text-fg-muted" />
          </div>
        ) : (
          <div className="divide-y divide-border/60 rounded-lg border border-border bg-surface">
            {PREF_OPTIONS.map(({ key, label, description }) => {
              const isChecked = Boolean(localPrefs[key]);
              return (
                <div
                  key={key}
                  onClick={() => handleToggle(key)}
                  className="flex cursor-pointer items-start justify-between gap-3 p-3.5 hover:bg-surface-elevated/50 transition-colors"
                >
                  <div className="space-y-0.5 pr-2">
                    <span className="font-semibold text-fg block">{label}</span>
                    <span className="text-[11px] text-fg-muted leading-tight block">
                      {description}
                    </span>
                  </div>

                  <Checkbox
                    checked={isChecked}
                    disabled={isSaving}
                    onChange={() => handleToggle(key)}
                  />
                </div>
              );
            })}
          </div>
        )}
      </div>
    </Dialog>
  );
}
