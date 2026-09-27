'use client';

import * as React from 'react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { settingsCopy } from '@/config/settings';
import { Trash2 } from 'lucide-react';

interface DangerZonePanelProps {
  onOpenDelete: () => void;
}

export function DangerZonePanel({ onOpenDelete }: DangerZonePanelProps) {
  return (
    <Card className="border-border bg-surface">
      <CardHeader className="border-b border-border pb-3">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-[var(--joborc-radius-sm)] border border-border bg-surface-elevated text-fg">
            <Trash2 className="h-3.5 w-3.5" />
          </div>
          <div>
            <CardTitle className="text-sm font-semibold tracking-tight text-fg sm:text-base">
              {settingsCopy.danger.title}
            </CardTitle>
            <CardDescription className="text-xs text-fg-muted mt-0.5">
              {settingsCopy.danger.description}
            </CardDescription>
          </div>
        </div>
      </CardHeader>

      <CardContent className="p-4 sm:p-5 space-y-4">
        <p className="text-xs text-fg-secondary leading-relaxed max-w-xl">
          {settingsCopy.danger.warning}
        </p>

        <div className="pt-1">
          <Button type="button" variant="danger" size="sm" onClick={onOpenDelete} className="h-8 px-3 text-xs">
            <Trash2 className="mr-1.5 h-3.5 w-3.5" />
            <span>{settingsCopy.danger.deleteButton}</span>
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
