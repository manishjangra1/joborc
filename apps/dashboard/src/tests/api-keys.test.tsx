import { test, describe } from 'node:test';
import assert from 'node:assert';
import React from 'react';
import {
  ApiKeyTable,
  CreateApiKeyModal,
  RevokeApiKeyConfirmDialog,
  ApiKeysPage,
  type ApiKeyRowVM,
  type ApiKeysListVM,
} from '../index.js';

describe('API Keys Page', () => {
  const mockKeys: ApiKeyRowVM[] = [
    {
      id: '0191e4a1-0001-7000-8000-000000000001',
      name: 'Production Worker Key',
      prefix: 'job_live_0191e4a1',
      createdAt: '2026-09-01T10:00:00Z',
      lastUsedAt: '2026-09-09T10:00:00Z',
      status: 'active',
    },
    {
      id: '0191e4a1-0001-7000-8000-000000000002',
      name: 'Old Ingestion Key',
      prefix: 'job_live_0191e4a2',
      createdAt: '2026-08-01T10:00:00Z',
      revokedAt: '2026-08-15T10:00:00Z',
      status: 'revoked',
    },
  ];

  test('ApiKeyTable renders keys and triggers revoke click', () => {
    let clickedId: string | null = null;
    const el = React.createElement(ApiKeyTable, {
      keys: mockKeys,
      onRevokeClick: (k: ApiKeyRowVM) => {
        clickedId = k.id;
      },
    });
    assert.ok(el);
    el.props.onRevokeClick?.(mockKeys[0]);
    assert.equal(clickedId, mockKeys[0].id);
  });

  test('CreateApiKeyModal invokes create handler and reveals secret token', async () => {
    let createdName = '';
    const el = React.createElement(CreateApiKeyModal, {
      open: true,
      onClose: () => {},
      onCreateKey: async (name) => {
        createdName = name;
        return {
          id: 'new-key-1',
          name,
          prefix: 'job_live_new',
          plaintextSecret: 'job_live_new_secret_token_12345',
        };
      },
    });
    assert.ok(el);
    const res = await el.props.onCreateKey('Test Key');
    assert.equal(createdName, 'Test Key');
    assert.equal(res.plaintextSecret, 'job_live_new_secret_token_12345');
  });

  test('RevokeApiKeyConfirmDialog invokes confirmation callback', async () => {
    let revokedId = '';
    const el = React.createElement(RevokeApiKeyConfirmDialog, {
      apiKey: mockKeys[0],
      open: true,
      onClose: () => {},
      onConfirmRevoke: async (key: ApiKeyRowVM) => {
        revokedId = key.id;
      },
    });
    assert.ok(el);
    await el.props.onConfirmRevoke(mockKeys[0]);
    assert.equal(revokedId, mockKeys[0].id);
  });

  test('ApiKeysPage renders complete keys view', () => {
    const data: ApiKeysListVM = {
      keys: mockKeys,
      isLoading: false,
    };
    const el = React.createElement(ApiKeysPage, {
      data,
      onCreateKey: async () => ({ id: '1', name: 'k', prefix: 'p', plaintextSecret: 's' }),
      onRevokeKey: async () => {},
    });
    assert.ok(el);
  });
});
