'use client';

import * as React from 'react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { settingsCopy } from '@/config/settings';
import { Trash2, AlertTriangle, ShieldAlert } from 'lucide-react';

interface DangerZonePanelProps {
  onOpenDelete: () => void;
}

export function DangerZonePanel({ onOpenDelete }: DangerZonePanelProps) {
  return (
    <Card className="border-danger/30 bg-surface">
      <CardHeader className="border-b border-border pb-3">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-[var(--joborc-radius-sm)] border border-danger/30 bg-danger/10 text-danger">
            <Trash2 className="h-3.5 w-3.5" />
          </div>
          <div>
            <CardTitle className="text-sm font-semibold tracking-tight text-danger sm:text-base">
              {settingsCopy.danger.title}
            </CardTitle>
            <CardDescription className="text-xs text-fg-muted mt-0.5">
              {settingsCopy.danger.description}
            </CardDescription>
          </div>
        </div>
      </CardHeader>

      <CardContent className="p-4 sm:p-5 space-y-4">
        <div className="flex items-start gap-3 rounded-[var(--joborc-radius-sm)] border border-danger/20 bg-danger/5 p-3.5 text-xs">
          <AlertTriangle className="h-4 w-4 shrink-0 text-danger mt-0.5" />
          <div className="space-y-1">
            <span className="font-semibold text-danger block">
              Permanent and Irreversible Action
            </span>
            <p className="text-fg-secondary leading-relaxed">
              {settingsCopy.danger.warning}
            </p>
          </div>
        </div>

        <div className="pt-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onOpenDelete}
            className="h-8 px-3 text-xs text-danger hover:bg-danger hover:text-white border-danger/40 transition-colors font-medium font-mono"
          >
            <Trash2 className="mr-1.5 h-3.5 w-3.5" />
            <span>{settingsCopy.danger.deleteButton}</span>
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
