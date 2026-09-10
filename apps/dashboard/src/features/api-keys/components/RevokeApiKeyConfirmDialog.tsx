import React, { useState } from 'react';
import { ConfirmDialog } from '@jobinn/ui';
import type { ApiKeyRowVM } from '../view-models/apiKeysVM.js';

export interface RevokeApiKeyConfirmDialogProps {
  apiKey: ApiKeyRowVM | null;
  open: boolean;
  onClose: () => void;
  onConfirmRevoke: (key: ApiKeyRowVM) => Promise<void>;
}

export const RevokeApiKeyConfirmDialog: React.FC<RevokeApiKeyConfirmDialogProps> = ({
  apiKey,
  open,
  onClose,
  onConfirmRevoke,
}) => {
  const [loading, setLoading] = useState(false);

  if (!apiKey) return null;

  const handleConfirm = async () => {
    setLoading(true);
    try {
      await onConfirmRevoke(apiKey);
      onClose();
    } finally {
      setLoading(false);
    }
  };

  return (
    <ConfirmDialog
      open={open}
      onClose={onClose}
      onConfirm={handleConfirm}
      title="Revoke API Key"
      message={`Are you sure you want to revoke key "${apiKey.name}" (${apiKey.prefix}...)? Any SDK clients or worker runtimes using this key will immediately be rejected.`}
      confirmLabel="Revoke Key"
      cancelLabel="Keep Key"
      destructive
      loading={loading}
    />
  );
};
