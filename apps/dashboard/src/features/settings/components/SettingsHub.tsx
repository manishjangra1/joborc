import React from 'react';
import { DataList, type DataListItem, Table, type TableColumn, Badge, Button, CopyButton } from '@jobinn/ui';
import type { SettingsHubVM, SettingsProjectVM } from '../view-models/settingsVM.js';

export interface SettingsHubProps {
  data: SettingsHubVM;
  onNavigate?: (path: string) => void;
  className?: string;
}

export const SettingsHub: React.FC<SettingsHubProps> = ({
  data,
  onNavigate = (path) => {
    if (typeof window !== 'undefined') window.location.href = path;
  },
  className,
}) => {
  const orgItems: DataListItem[] = [
    { id: 'org-name', title: 'Organization Name', meta: <span style={{ fontWeight: 600 }}>{data.org.name}</span> },
    {
      id: 'org-id',
      title: 'Organization ID',
      meta: (
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--jobinn-space-2, 8px)' }}>
          <span style={{ fontFamily: 'var(--jobinn-font-mono, monospace)', fontSize: '0.8125rem' }}>
            {data.org.id}
          </span>
          <CopyButton value={data.org.id} label="Copy Org ID" />
        </div>
      ),
    },
    { id: 'org-slug', title: 'Slug', meta: <span style={{ color: 'var(--jobinn-color-fg-muted)' }}>{data.org.slug}</span> },
    { id: 'org-role', title: 'Role', meta: <Badge tone="accent" size="sm">{data.org.role.toUpperCase()}</Badge> },
    { id: 'org-created', title: 'Created', meta: <span style={{ color: 'var(--jobinn-color-fg-muted)' }}>{new Date(data.org.createdAt).toLocaleDateString()}</span> },
  ];

  const projectColumns: TableColumn<SettingsProjectVM>[] = [
    {
      id: 'name',
      header: 'Project Name',
      cell: (p) => <span style={{ fontWeight: 600 }}>{p.name}</span>,
    },
    {
      id: 'id',
      header: 'Project ID',
      cell: (p) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--jobinn-space-2, 8px)' }}>
          <span style={{ fontFamily: 'var(--jobinn-font-mono, monospace)', fontSize: '0.8125rem' }}>
            {p.id}
          </span>
          <CopyButton value={p.id} label="Copy Project ID" />
        </div>
      ),
    },
    {
      id: 'slug',
      header: 'Slug',
      cell: (p) => <span style={{ color: 'var(--jobinn-color-fg-muted)' }}>{p.slug}</span>,
    },
    {
      id: 'default',
      header: 'Default',
      cell: (p) => (
        <Badge tone={p.isDefault ? 'success' : 'neutral'} size="sm">
          {p.isDefault ? 'Default' : 'Secondary'}
        </Badge>
      ),
    },
  ];

  return (
    <div className={className} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--jobinn-space-6, 24px)' }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--jobinn-space-3, 12px)' }}>
        <h3 style={{ fontSize: '1.125rem', fontWeight: 600, margin: 0 }}>Organization Details</h3>
        <div
          style={{
            borderRadius: 'var(--jobinn-radius-md, 8px)',
          }}
        >
          <DataList items={orgItems} density="compact" />
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--jobinn-space-3, 12px)' }}>
        <h3 style={{ fontSize: '1.125rem', fontWeight: 600, margin: 0 }}>Projects</h3>
        <Table
          columns={projectColumns}
          rows={data.projects}
          getRowId={(p) => p.id}
          density="comfortable"
        />
      </div>

      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          padding: 'var(--jobinn-space-4, 16px)',
          backgroundColor: 'var(--jobinn-color-bg-muted)',
          borderRadius: 'var(--jobinn-radius-md, 8px)',
          border: '1px solid var(--jobinn-color-border)',
        }}
      >
        <div>
          <span style={{ fontWeight: 600, display: 'block' }}>Developer API Credentials</span>
          <span style={{ fontSize: '0.875rem', color: 'var(--jobinn-color-fg-muted)' }}>
            Manage organization API secret keys used by the Jobinn Node SDK and workers.
          </span>
        </div>
        <Button variant="primary" size="sm" onClick={() => onNavigate('/settings/api-keys')}>
          Manage API Keys
        </Button>
      </div>
    </div>
  );
};
