import React, { useState, useEffect } from 'react';
import { ApiKeysPage } from '../../../features/api-keys/components/ApiKeysPage.js';
import { fetchApiKeys, createApiKey, revokeApiKey } from '../../../features/api-keys/api.js';
import type { ApiKeysListVM, ApiKeyRowVM } from '../../../features/api-keys/view-models/apiKeysVM.js';
import { getSession } from '../../../shared/lib/session.js';

export default function Page() {
  const session = getSession();
  const [data, setData] = useState<ApiKeysListVM>({
    keys: [],
    isLoading: true,
  });

  const loadKeys = () => {
    fetchApiKeys(session.organization.id)
      .then((keys) => setData({ keys, isLoading: false }))
      .catch((err: Error) => setData({ keys: [], isLoading: false, error: err.message }));
  };

  useEffect(() => {
    loadKeys();
  }, [session.organization.id]);

  const handleCreateKey = async (name: string, expiresInDays?: number) => {
    const res = await createApiKey(session.organization.id, name, expiresInDays);
    loadKeys();
    return res;
  };

  const handleRevokeKey = async (key: ApiKeyRowVM) => {
    await revokeApiKey(session.organization.id, key.id);
    loadKeys();
  };

  return (
    <ApiKeysPage
      data={data}
      onCreateKey={handleCreateKey}
      onRevokeKey={handleRevokeKey}
    />
  );
}
