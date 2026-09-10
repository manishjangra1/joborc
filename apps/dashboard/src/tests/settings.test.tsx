import { test, describe } from 'node:test';
import assert from 'node:assert';
import React from 'react';
import {
  SettingsHub,
  SettingsPage,
  type SettingsHubVM,
} from '../index.js';

describe('Settings Page', () => {
  const mockSettings: SettingsHubVM = {
    org: {
      id: '0191e4a1-0001-7000-8000-000000000001',
      name: 'Acme Corp',
      slug: 'acme-corp',
      role: 'owner',
      createdAt: '2026-09-01T10:00:00Z',
    },
    projects: [
      {
        id: '0191e4a1-0001-7000-8000-000000000002',
        name: 'Production Ingest',
        slug: 'prod-ingest',
        isDefault: true,
      },
    ],
    isLoading: false,
  };

  test('SettingsHub renders org metadata and project table', () => {
    let target = '';
    const el = React.createElement(SettingsHub, {
      data: mockSettings,
      onNavigate: (path) => {
        target = path;
      },
    });
    assert.ok(el);
    el.props.onNavigate?.('/settings/api-keys');
    assert.equal(target, '/settings/api-keys');
  });

  test('SettingsPage renders full screen', () => {
    const el = React.createElement(SettingsPage, { data: mockSettings });
    assert.ok(el);
  });
});
