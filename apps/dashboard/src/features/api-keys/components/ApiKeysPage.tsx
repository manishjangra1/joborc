import React, { useState } from 'react';
import { PageHeader, Button, Skeleton } from '@jobinn/ui';
import type { ApiKeysListVM, ApiKeyRowVM, CreatedApiKeySecretVM } from '../view-models/apiKeysVM.js';
import { ApiKeyTable } from './ApiKeyTable.js';
import { CreateApiKeyModal } from './CreateApiKeyModal.js';
import { RevokeApiKeyConfirmDialog } from './RevokeApiKeyConfirmDialog.js';

export interface ApiKeysPageProps {
  data: ApiKeysListVM;
  onCreateKey: (name: string, expiresInDays?: number) => Promise<CreatedApiKeySecretVM>;
  onRevokeKey: (key: ApiKeyRowVM) => Promise<void>;
}

export const ApiKeysPage: React.FC<ApiKeysPageProps> = ({
  data,
  onCreateKey,
  onRevokeKey,
}) => {
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [keyToRevoke, setKeyToRevoke] = useState<ApiKeyRowVM | null>(null);

  if (data.isLoading) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--jobinn-space-4, 16px)' }}>
        <Skeleton width="200px" height="32px" />
        <Skeleton width="100%" height="240px" />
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
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 'var(--jobinn-space-4, 16px)' }}>
        <PageHeader
          title="API Keys"
          description="Manage developer secret tokens used for PC-01 job enqueuing and worker authentication."
        />
        <Button
          variant="primary"
          size="sm"
          onClick={() => setCreateModalOpen(true)}
        >
          Create New Key
        </Button>
      </div>

      <ApiKeyTable
        keys={data.keys}
        onRevokeClick={(key) => setKeyToRevoke(key)}
      />

      <CreateApiKeyModal
        open={createModalOpen}
        onClose={() => setCreateModalOpen(false)}
        onCreateKey={onCreateKey}
      />

      <RevokeApiKeyConfirmDialog
        apiKey={keyToRevoke}
        open={keyToRevoke !== null}
        onClose={() => setKeyToRevoke(null)}
        onConfirmRevoke={onRevokeKey}
      />
    </div>
  );
};
