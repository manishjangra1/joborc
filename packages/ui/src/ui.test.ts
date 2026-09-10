import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import {
  UI_VERSION,
  Button,
  Badge,
  Card,
  PageHeader,
  EmptyState,
  Skeleton,
  StatusBadge,
  JobStatusBadge,
} from './index.js';

describe('@jobinn/ui', () => {
  test('version is 0.2.0', () => {
    assert.equal(UI_VERSION, '0.2.0');
  });

  test('exports thin Ash & Lime component set', () => {
    assert.ok(typeof Button === 'function');
    assert.ok(typeof Badge === 'function');
    assert.ok(typeof Card === 'function');
    assert.ok(typeof PageHeader === 'function');
    assert.ok(typeof EmptyState === 'function');
    assert.ok(typeof Skeleton === 'function');
    assert.ok(typeof StatusBadge === 'function');
    assert.ok(typeof JobStatusBadge === 'function');
    assert.equal(StatusBadge, JobStatusBadge);
  });
});
