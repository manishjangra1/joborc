import React from 'react';
import { PageHeader, Skeleton } from '@jobinn/ui';
import type { SettingsHubVM } from '../view-models/settingsVM.js';
import { SettingsHub } from './SettingsHub.js';

export interface SettingsPageProps {
  data: SettingsHubVM;
  onNavigate?: (path: string) => void;
}

export const SettingsPage: React.FC<SettingsPageProps> = ({ data, onNavigate }) => {
  if (data.isLoading) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--jobinn-space-4, 16px)' }}>
        <Skeleton width="180px" height="32px" />
        <Skeleton width="100%" height="100px" />
        <Skeleton width="100%" height="200px" />
      </div>
    );
  }

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 'var(--jobinn-space-6, 24px)',
        maxWidth: '1200px',
      }}
    >
      <PageHeader
        title="Settings"
        description="Manage organization profile, multi-project environments, and developer access."
      />

      <SettingsHub data={data} onNavigate={onNavigate} />
    </div>
  );
};
