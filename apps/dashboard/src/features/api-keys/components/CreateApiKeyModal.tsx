import React, { useState } from 'react';
import { Modal, Button, Input, FormField, Banner, CopyButton } from '@jobinn/ui';
import type { CreatedApiKeySecretVM } from '../view-models/apiKeysVM.js';

export interface CreateApiKeyModalProps {
  open: boolean;
  onClose: () => void;
  onCreateKey: (name: string, expiresInDays?: number) => Promise<CreatedApiKeySecretVM>;
}

export const CreateApiKeyModal: React.FC<CreateApiKeyModalProps> = ({
  open,
  onClose,
  onCreateKey,
}) => {
  const [name, setName] = useState('');
  const [createdSecret, setCreatedSecret] = useState<CreatedApiKeySecretVM | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleClose = () => {
    setName('');
    setCreatedSecret(null);
    setError(null);
    onClose();
  };

  const handleCreate = async () => {
    if (!name.trim()) return;
    setIsSubmitting(true);
    setError(null);
    try {
      const res = await onCreateKey(name.trim());
      setCreatedSecret(res);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to create API key');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title={createdSecret ? 'API Key Created' : 'Create New API Key'}
      description={
        createdSecret
          ? 'Make sure to copy your secret key now. You will not be able to see it again.'
          : 'Create a secret API key to authenticate the Jobinn SDK and worker runtimes.'
      }
      footer={
        createdSecret ? (
          <Button variant="primary" size="sm" onClick={handleClose}>
            Done (I have stored this secret)
          </Button>
        ) : (
          <div style={{ display: 'flex', gap: 'var(--jobinn-space-2, 8px)', justifyContent: 'flex-end' }}>
            <Button variant="ghost" size="sm" onClick={handleClose}>
              Cancel
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={handleCreate}
              disabled={isSubmitting || !name.trim()}
            >
              Generate Secret Key
            </Button>
          </div>
        )
      }
    >
      {createdSecret ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--jobinn-space-4, 16px)' }}>
          <Banner
            tone="warning"
            title="Save your secret key"
          >
            For security reasons, Jobinn only stores a salted hash of this key. If you lose it, you must generate a new key.
          </Banner>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--jobinn-space-2, 8px)' }}>
            <span style={{ fontSize: '0.875rem', fontWeight: 600 }}>Secret Token</span>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: 'var(--jobinn-space-3, 12px)',
                backgroundColor: 'var(--jobinn-color-bg-subtle)',
                border: '1px solid var(--jobinn-color-border)',
                borderRadius: 'var(--jobinn-radius-md, 8px)',
                fontFamily: 'var(--jobinn-font-mono, monospace)',
                fontSize: '0.875rem',
                wordBreak: 'break-all',
              }}
            >
              <span>{createdSecret.plaintextSecret}</span>
              <CopyButton value={createdSecret.plaintextSecret} label="Copy secret key" />
            </div>
          </div>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--jobinn-space-4, 16px)' }}>
          {error && (
            <Banner tone="danger" title="Error">
              {error}
            </Banner>
          )}
          <FormField
            id="api-key-name-input"
            label="Key Name"
            hint="A descriptive label for identifying where this key is used."
            required
          >
            <Input
              id="api-key-name-input"
              placeholder="e.g. Production Ingestion Worker"
              value={name}
              onChange={(e) => setName(e.target.value)}
              autoFocus
            />
          </FormField>
        </div>
      )}
    </Modal>
  );
};
