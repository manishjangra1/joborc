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
  Input,
  Label,
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
  Tabs,
  PageFrame,
  MetricCard,
  Dialog,
} from './index.js';

describe('@joborc/ui', () => {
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
    assert.ok(typeof Input === 'function');
    assert.ok(typeof Label === 'function');
    assert.ok(typeof Table === 'function');
    assert.ok(typeof TableHeader === 'function');
    assert.ok(typeof TableBody === 'function');
    assert.ok(typeof TableRow === 'function');
    assert.ok(typeof TableHead === 'function');
    assert.ok(typeof TableCell === 'function');
    assert.ok(typeof Tabs === 'function');
    assert.ok(typeof PageFrame === 'function');
    assert.ok(typeof MetricCard === 'function');
    assert.ok(typeof Dialog === 'function');
  });
});
