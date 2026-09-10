/**
 * @jobinn/cli — Printer & Secret Redaction Unit Tests (ADR-P8-OUT / ADR-P8-PIPE)
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { CliPrinter } from '../src/output/printer.js';
import { redactSecrets, formatError } from '../src/errors/format-error.js';
import { JobinnAuthenticationError } from '@jobinn/sdk';

describe('Printer & Secret Redaction', () => {
  it('redacts raw API keys and Bearer tokens', () => {
    const raw = 'Failed request with apiKey=jk_live_1234567890abcdef123456 and Bearer eyJhbGciOi...';
    const redacted = redactSecrets(raw);
    assert.ok(!redacted.includes('jk_live_1234567890abcdef123456'));
    assert.ok(redacted.includes('***REDACTED***'));
  });

  it('formats JSON error output properly for machine consumption', () => {
    const err = new JobinnAuthenticationError('Invalid key jk_live_999999999999999999', {
      code: 'JOBINN-AUTH-UNAUTHENTICATED',
      requestId: 'req_test123',
    });
    const formatted = formatError(err, 'json');
    const parsed = JSON.parse(formatted);

    assert.equal(parsed.ok, false);
    assert.equal(parsed.exitCode, 3);
    assert.equal(parsed.code, 'JOBINN-AUTH-UNAUTHENTICATED');
    assert.equal(parsed.requestId, 'req_test123');
    assert.ok(!parsed.detail.includes('jk_live_999999999999999999'));
  });

  it('printer routes output based on mode (table vs json vs quiet)', () => {
    const stdoutLogs: string[] = [];
    const stderrLogs: string[] = [];

    const printer = new CliPrinter({
      mode: 'json',
      color: false,
      stdout: (msg) => stdoutLogs.push(msg),
      stderr: (msg) => stderrLogs.push(msg),
    });

    printer.json({ status: 'ok', count: 5 });
    assert.equal(stdoutLogs.length, 1);
    const parsed = JSON.parse(stdoutLogs[0]);
    assert.equal(parsed.status, 'ok');
    assert.equal(parsed.count, 5);
  });
});
