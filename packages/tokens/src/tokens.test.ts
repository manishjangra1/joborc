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

describe('@jobinn/tokens', () => {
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
      assert.ok(
        `job-${status}` in lightSemanticColors,
        `Missing light token for job status: ${status}`,
      );
      assert.ok(
        `job-${status}-fg` in lightSemanticColors,
        `Missing light fg token for job status: ${status}`,
      );
      assert.ok(
        `job-${status}` in darkSemanticColors,
        `Missing dark token for job status: ${status}`,
      );
      assert.ok(
        `job-${status}-fg` in darkSemanticColors,
        `Missing dark fg token for job status: ${status}`,
      );
      assert.ok(
        `job-${status}` in hcSemanticColors,
        `Missing HC token for job status: ${status}`,
      );
      assert.ok(
        `job-${status}-fg` in hcSemanticColors,
        `Missing HC fg token for job status: ${status}`,
      );
    }
  });

  test('spacing scale adheres to 4px base / 8px rhythm', () => {
    for (const [key, val] of Object.entries(primitiveSpace)) {
      const px = parseInt(val, 10);
      assert.equal(px % 4, 0, `Space step ${key} (${val}) must be multiple of 4px`);
    }
  });

  test('radius scale is restrained (anti-pill default)', () => {
    assert.equal(primitiveRadius.none, '0px');
    assert.equal(primitiveRadius.sm, '4px');
    assert.equal(primitiveRadius.md, '8px');
    assert.equal(primitiveRadius.lg, '12px');
    assert.equal(primitiveRadius.xl, '16px');
    assert.equal(primitiveRadius.full, '9999px');
  });

  test('shadow scale has only 0, 1, 2 levels', () => {
    const keys = Object.keys(primitiveShadow);
    assert.deepEqual(keys, ['0', '1', '2']);
  });

  test('anti-purple rule: no purple/violet in primitive color sets', () => {
    const allHexes = [
      ...Object.values(primitiveColors.ink),
      ...Object.values(primitiveColors.signal),
      ...Object.values(primitiveColors.success),
      ...Object.values(primitiveColors.warning),
      ...Object.values(primitiveColors.danger),
      ...Object.values(primitiveColors.info),
    ];

    for (const hex of allHexes) {
      assert.notEqual(hex.toUpperCase(), '#7C3AED', 'Forbidden purple found');
      assert.notEqual(hex.toUpperCase(), '#6366F1', 'Forbidden indigo found');
      assert.notEqual(hex.toUpperCase(), '#8B5CF6', 'Forbidden violet found');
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
    assert.equal(fakeRoot.dataset.contrast, undefined);

    applyTheme({ mode: 'dark', root: fakeRoot });
    assert.equal(fakeRoot.dataset.theme, 'dark');
    assert.equal(fakeRoot.style.colorScheme, 'dark');

    applyTheme({ mode: 'hc', contrast: 'more', root: fakeRoot });
    assert.equal(fakeRoot.dataset.theme, 'hc');
    assert.equal(fakeRoot.dataset.contrast, 'more');
    assert.equal(fakeRoot.style.colorScheme, 'dark');
  });
});
