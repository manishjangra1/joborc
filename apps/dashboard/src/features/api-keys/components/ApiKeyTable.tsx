import React from 'react';
import { Table, type TableColumn, Badge, Button, CopyButton } from '@jobinn/ui';
import type { ApiKeyRowVM } from '../view-models/apiKeysVM.js';

export interface ApiKeyTableProps {
  keys: ApiKeyRowVM[];
  onRevokeClick?: (key: ApiKeyRowVM) => void;
  className?: string;
}

export const ApiKeyTable: React.FC<ApiKeyTableProps> = ({
  keys,
  onRevokeClick,
  className,
}) => {
  const columns: TableColumn<ApiKeyRowVM>[] = [
    {
      id: 'name',
      header: 'Name',
      cell: (k) => (
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <span style={{ fontWeight: 600 }}>{k.name}</span>
          <span style={{ fontSize: '0.75rem', color: 'var(--jobinn-color-fg-muted)' }}>{k.id}</span>
        </div>
      ),
    },
    {
      id: 'prefix',
      header: 'Prefix / Token ID',
      cell: (k) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--jobinn-space-2, 8px)' }}>
          <span style={{ fontFamily: 'var(--jobinn-font-mono, monospace)', fontSize: '0.8125rem' }}>
            {k.prefix}...
          </span>
          <CopyButton value={k.prefix} label="Copy prefix" />
        </div>
      ),
    },
    {
      id: 'status',
      header: 'Status',
      cell: (k) => (
        <Badge
          tone={
            k.status === 'active'
              ? 'success'
              : k.status === 'revoked'
                ? 'danger'
                : 'warning'
          }
          size="sm"
        >
          {k.status.toUpperCase()}
        </Badge>
      ),
    },
    {
      id: 'created',
      header: 'Created At',
      cell: (k) => (
        <span style={{ color: 'var(--jobinn-color-fg-muted)', fontSize: '0.8125rem' }}>
          {new Date(k.createdAt).toLocaleDateString()}
        </span>
      ),
    },
    {
      id: 'lastUsed',
      header: 'Last Used',
      cell: (k) => (
        <span style={{ color: 'var(--jobinn-color-fg-muted)', fontSize: '0.8125rem' }}>
          {k.lastUsedAt ? new Date(k.lastUsedAt).toLocaleDateString() : 'Never'}
        </span>
      ),
    },
    {
      id: 'actions',
      header: '',
      align: 'end',
      cell: (k) => (
        <div>
          {k.status === 'active' && onRevokeClick && (
            <Button
              variant="danger"
              size="sm"
              onClick={() => onRevokeClick(k)}
            >
              Revoke
            </Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className={className}>
      <Table
        columns={columns}
        rows={keys}
        getRowId={(k) => k.id}
        density="comfortable"
      />
    </div>
  );
};
