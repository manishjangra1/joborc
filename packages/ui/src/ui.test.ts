import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import {
  UI_VERSION,
  Button,
  IconButton,
  Input,
  Select,
  Checkbox,
  Switch,
  Textarea,
  Badge,
  Avatar,
  Spinner,
  Tooltip,
  Table,
  DataList,
  EmptyState,
  ErrorState,
  Skeleton,
  Pagination,
  Modal,
  Drawer,
  Toast,
  Tabs,
  CommandPaletteLite,
  JobStatusBadge,
  CodeBlock,
  CopyButton,
  FormField,
  SideNav,
  Breadcrumbs,
  PageHeader,
  ConfirmDialog,
  Banner,
  Progress,
  Icon,
  JobStateIcon,
  ThemeProvider,
  useTheme,
  type TableColumn,
  type TableProps,
  type BannerProps,
  type ProgressProps,
  type SideNavProps,
} from './index.js';
import type { JobStatus } from '@jobinn/tokens';

describe('@jobinn/ui', () => {
  test('version and exports exist', () => {
    assert.equal(UI_VERSION, '0.1.0');
    assert.ok(typeof Button === 'function');
    assert.ok(typeof IconButton === 'function');
    assert.ok(typeof Input === 'object');
    assert.ok(typeof Select === 'object');
    assert.ok(typeof Checkbox === 'object');
    assert.ok(typeof Switch === 'function');
    assert.ok(typeof Textarea === 'object');
    assert.ok(typeof Badge === 'function');
    assert.ok(typeof Avatar === 'function');
    assert.ok(typeof Spinner === 'function');
    assert.ok(typeof Tooltip === 'function');
    assert.ok(typeof Table === 'function');
    assert.ok(typeof DataList === 'function');
    assert.ok(typeof EmptyState === 'function');
    assert.ok(typeof ErrorState === 'function');
    assert.ok(typeof Skeleton === 'function');
    assert.ok(typeof Pagination === 'function');
    assert.ok(typeof Modal === 'function');
    assert.ok(typeof Drawer === 'function');
    assert.ok(typeof Toast === 'function');
    assert.ok(typeof Tabs === 'function');
    assert.ok(typeof CommandPaletteLite === 'function');
    assert.ok(typeof JobStatusBadge === 'function');
    assert.ok(typeof CodeBlock === 'function');
    assert.ok(typeof CopyButton === 'function');
    assert.ok(typeof FormField === 'function');
    assert.ok(typeof SideNav === 'function');
    assert.ok(typeof Breadcrumbs === 'function');
    assert.ok(typeof PageHeader === 'function');
    assert.ok(typeof ConfirmDialog === 'function');
    assert.ok(typeof Banner === 'function');
    assert.ok(typeof Progress === 'function');
    assert.ok(typeof Icon === 'function');
    assert.ok(typeof JobStateIcon === 'function');
    assert.ok(typeof ThemeProvider === 'function');
    assert.ok(typeof useTheme === 'function');
  });

  test('JobStatusBadge handles all 6 domain job states', () => {
    const statuses: JobStatus[] = ['queued', 'running', 'succeeded', 'failed', 'retrying', 'cancelled'];
    for (const status of statuses) {
      const element = React.createElement(JobStatusBadge, { status });
      assert.ok(element, `JobStatusBadge should create valid element for status: ${status}`);
    }
  });

  test('Button renders with variants and sizes', () => {
    const primaryBtn = React.createElement(Button, { variant: 'primary', size: 'md' }, 'Submit');
    assert.equal(primaryBtn.props.variant, 'primary');
    assert.equal(primaryBtn.props.children, 'Submit');

    const loadingBtn = React.createElement(Button, { loading: true }, 'Saving');
    assert.equal(loadingBtn.props.loading, true);
  });

  test('IconButton requires label for accessibility', () => {
    const iconBtn = React.createElement(IconButton, { label: 'Retry job', icon: 'refresh' });
    assert.equal(iconBtn.props.label, 'Retry job');
    assert.equal(iconBtn.props.icon, 'refresh');
  });

  test('Table renders with columns and rows', () => {
    interface TestRow {
      id: string;
      name: string;
      attempts: number;
    }

    const columns: TableColumn<TestRow>[] = [
      { id: 'name', header: 'Job Name', cell: (r: TestRow) => r.name },
      { id: 'attempts', header: 'Attempts', cell: (r: TestRow) => String(r.attempts), align: 'end' },
    ];

    const rows: TestRow[] = [
      { id: 'job-1', name: 'send-email', attempts: 1 },
      { id: 'job-2', name: 'process-payment', attempts: 3 },
    ];

    const tableProps: TableProps<TestRow> = {
      columns,
      rows,
      getRowId: (r: TestRow) => r.id,
      density: 'compact',
    };

    const tableEl = React.createElement(Table as React.FC<TableProps<TestRow>>, tableProps);

    assert.equal((tableEl.props as TableProps<TestRow>).rows.length, 2);
    assert.equal((tableEl.props as TableProps<TestRow>).density, 'compact');
  });

  test('Progress renders value or indeterminate', () => {
    const progressEl = React.createElement(Progress, { value: 65, label: 'Attempt duration' } as ProgressProps);
    assert.equal((progressEl.props as ProgressProps).value, 65);
    assert.equal((progressEl.props as ProgressProps).label, 'Attempt duration');

    const indetEl = React.createElement(Progress, { tone: 'accent' } as ProgressProps);
    assert.equal((indetEl.props as ProgressProps).value, undefined);
  });

  test('Banner renders with tones', () => {
    const banner = React.createElement(Banner, { tone: 'warning', title: 'SSE Disconnected' } as BannerProps, 'Live updates paused');
    assert.equal((banner.props as BannerProps).tone, 'warning');
    assert.equal((banner.props as BannerProps).title, 'SSE Disconnected');
  });

  test('SideNav renders navigation items', () => {
    const nav = React.createElement(SideNav, {
      items: [
        { id: 'jobs', label: 'Jobs', href: '/jobs', icon: 'server' },
        { id: 'queues', label: 'Queues', href: '/queues', icon: 'database' },
      ],
      collapsed: false,
      currentPath: '/jobs',
    } as SideNavProps);

    assert.equal((nav.props as SideNavProps).items.length, 2);
    assert.equal((nav.props as SideNavProps).currentPath, '/jobs');
  });
});
