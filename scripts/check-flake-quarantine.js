#!/usr/bin/env node

/**
 * CI Quality Gate: Check Flake Quarantine SLA (<=48h) & Security Rules
 * Strictly per /docs/09-testing/12-flake-policy-quality-gates.md (FQ-R01, FQ-R02, FQ-R04)
 */

import { readFileSync, existsSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const rootDir = resolve(__dirname, '..');
const manifestPath = resolve(rootDir, '.testing', 'quarantine-manifest.json');

console.log('🔍 Checking Flake Quarantine Manifest against 48h SLA...');

if (!existsSync(manifestPath)) {
  console.log('✅ No quarantine manifest found (.testing/quarantine-manifest.json). Quality gate PASS.');
  process.exit(0);
}

try {
  const content = readFileSync(manifestPath, 'utf8');
  const manifest = JSON.parse(content);
  
  const MAX_HOURS = 48;
  const MAX_MS = MAX_HOURS * 60 * 60 * 1000;
  const nowMs = Date.now();
  
  const quarantined = manifest.quarantinedTests || [];
  console.log(`📋 Total quarantined tests: ${quarantined.length}`);

  let errors = [];

  for (const entry of quarantined) {
    if (!entry.testFile || !entry.testName) {
      errors.push(`Invalid entry: missing testFile or testName`);
      continue;
    }
    if (!entry.issueUrl || !entry.issueUrl.startsWith('http')) {
      errors.push(`[${entry.testName}] Missing GitHub issue URL '${entry.issueUrl}' (FQ-R02 requires linked tracking issue)`);
    }
    if (!entry.owner || !entry.owner.startsWith('@')) {
      errors.push(`[${entry.testName}] Missing owner handle '${entry.owner}' (FQ-R02 requires assigned owner handle)`);
    }

    const qMs = Date.parse(entry.quarantinedAt);
    if (Number.isNaN(qMs)) {
      errors.push(`[${entry.testName}] Invalid quarantinedAt timestamp: '${entry.quarantinedAt}'`);
      continue;
    }

    const ageHours = ((nowMs - qMs) / (1000 * 60 * 60)).toFixed(1);
    if (nowMs - qMs > MAX_MS) {
      errors.push(`[${entry.testName}] EXPIRED: Quarantined for ${ageHours}h (exceeds ${MAX_HOURS}h SLA per FQ-R02).`);
    }

    if (entry.isSecurityOrTenancy && !entry.securityExceptionApprovedBy) {
      errors.push(`[${entry.testName}] SECURITY/TENANCY VIOLATION: Tenancy and security tests cannot be quarantined without Staff Security approval (FQ-R04).`);
    }
  }

  if (errors.length > 0) {
    console.error('❌ Flake Quarantine Quality Gate FAILED:');
    for (const err of errors) {
      console.error(`  - ${err}`);
    }
    process.exit(1);
  }

  console.log('✅ Flake Quarantine Quality Gate PASSED (all tests within 48h SLA).');
  process.exit(0);
} catch (err) {
  console.error('❌ Failed to parse quarantine manifest:', err);
  process.exit(1);
}
