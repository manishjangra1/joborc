/**
 * @joborc/cli — Boundary Imports Linter Test (NFR-P8-00-04 / ADR-CLI-002)
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import * as path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const cliSrcDir = path.resolve(__dirname, '..');

const FORBIDDEN_PATTERNS = [
  /from\s+['"]pg['"]/,
  /from\s+['"]ioredis['"]/,
  /from\s+['"]postgres['"]/,
  /@joborc\/infra-/,
  /@joborc\/database/,
  /@joborc\/domain-/,
];

function checkDirectory(dir: string): string[] {
  const violations: string[] = [];
  if (!existsSync(dir)) return violations;
  const entries = readdirSync(dir, { withFileTypes: true });

  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      violations.push(...checkDirectory(fullPath));
    } else if (entry.name.endsWith('.ts') || entry.name.endsWith('.js')) {
      const content = readFileSync(fullPath, 'utf-8');
      for (const pattern of FORBIDDEN_PATTERNS) {
        if (pattern.test(content)) {
          violations.push(`${fullPath}: matches forbidden pattern ${pattern}`);
        }
      }
    }
  }

  return violations;
}

describe('CLI Boundary Architecture (ADR-CLI-002)', () => {
  it('strictly contains zero database or broker imports (pg, ioredis, infra-*)', () => {
    const violations = checkDirectory(cliSrcDir);
    assert.deepEqual(violations, [], 'Found boundary violations in apps/cli/src');
  });
});
