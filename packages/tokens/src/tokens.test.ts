import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import {
  lightSemanticColors,
  darkSemanticColors,
  hcSemanticColors,
  primitiveColors,
  primitiveSpace,
  primitiveRadius,
  primitiveShadow,
  applyTheme,
} from './index.js';

describe('@joborc/tokens', () => {
  test('mode parity: light, dark, hc have identical semantic keys', () => {
    const lightKeys = Object.keys(lightSemanticColors).sort();
    const darkKeys = Object.keys(darkSemanticColors).sort();
    const hcKeys = Object.keys(hcSemanticColors).sort();

    assert.deepEqual(lightKeys, darkKeys, 'Light and Dark must have identical keys');
    assert.deepEqual(lightKeys, hcKeys, 'Light and HC must have identical keys');
  });

  test('job status colors cover all domain enum states', () => {
    const statuses = ['queued', 'running', 'succeeded', 'failed', 'retrying', 'cancelled'];
    for (const status of statuses) {
      assert.ok(`job-${status}` in lightSemanticColors);
      assert.ok(`job-${status}-fg` in lightSemanticColors);
      assert.ok(`job-${status}` in darkSemanticColors);
      assert.ok(`job-${status}-fg` in darkSemanticColors);
      assert.ok(`job-${status}` in hcSemanticColors);
      assert.ok(`job-${status}-fg` in hcSemanticColors);
    }
  });

  test('spacing scale is closed allowlist multiples of 4', () => {
    const allowed = new Set([0, 4, 8, 12, 16, 20, 24, 32, 40, 48, 64, 80, 96, 128]);
    for (const [key, val] of Object.entries(primitiveSpace)) {
      const px = parseInt(val, 10);
      assert.equal(px % 4, 0, `Space step ${key} (${val}) must be multiple of 4px`);
      assert.ok(allowed.has(px), `Space ${val} not in JobOrc allowlist`);
    }
  });

  test('radius scale matches JobOrc low-radius system', () => {
    assert.equal(primitiveRadius.none, '0px');
    assert.equal(primitiveRadius.sm, '4px');
    assert.equal(primitiveRadius.md, '8px');
    assert.equal(primitiveRadius.lg, '8px');
    assert.equal(primitiveRadius.xl, '12px');
    assert.equal(primitiveRadius.full, '999px');
  });

  test('shadow scale includes card/dropdown/modal', () => {
    assert.ok('card' in primitiveShadow);
    assert.ok('dropdown' in primitiveShadow);
    assert.ok('modal' in primitiveShadow);
    assert.equal(primitiveShadow[0], 'none');
  });

  test('JobOrc brand accent is Burnt Signal Orange', () => {
    assert.equal(primitiveColors.brand[500], '#C65D2E');
    assert.equal(lightSemanticColors.brand, '#C65D2E');
    assert.equal(lightSemanticColors.bg, '#F6F7F4');
    assert.equal(lightSemanticColors.sidebar, '#111111');
  });

  test('execution semantics derive from the canonical JobOrc accent', () => {
    for (const theme of [lightSemanticColors, darkSemanticColors, hcSemanticColors]) {
      assert.equal(theme.execution, theme.brand);
      assert.equal(theme['job-running-fg'], theme['job-retrying-fg']);
    }

    assert.equal(lightSemanticColors['execution-surface'], '#111111');
    assert.equal(darkSemanticColors['execution-surface'], '#111111');
  });

  test('anti-purple rule: no purple/violet in primitive color sets', () => {
    const allHexes = [
      ...Object.values(primitiveColors.ash),
      ...Object.values(primitiveColors.brand),
      ...Object.values(primitiveColors.success),
      ...Object.values(primitiveColors.warning),
      ...Object.values(primitiveColors.danger),
      ...Object.values(primitiveColors.info),
    ];

    for (const hex of allHexes) {
      assert.notEqual(hex.toUpperCase(), '#7C3AED');
      assert.notEqual(hex.toUpperCase(), '#6366F1');
      assert.notEqual(hex.toUpperCase(), '#8B5CF6');
    }
  });

  test('applyTheme sets dataset and colorScheme correctly', () => {
    const fakeRoot = {
      dataset: {} as Record<string, string | undefined>,
      style: { colorScheme: '' },
    };

    applyTheme({ mode: 'light', root: fakeRoot });
    assert.equal(fakeRoot.dataset.theme, 'light');
    assert.equal(fakeRoot.style.colorScheme, 'light');

    applyTheme({ mode: 'dark', root: fakeRoot });
    assert.equal(fakeRoot.dataset.theme, 'dark');
    assert.equal(fakeRoot.style.colorScheme, 'dark');

    applyTheme({ mode: 'hc', contrast: 'more', root: fakeRoot });
    assert.equal(fakeRoot.dataset.theme, 'hc');
    assert.equal(fakeRoot.dataset.contrast, 'more');
  });
});
