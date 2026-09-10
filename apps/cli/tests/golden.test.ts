/**
 * @jobinn/cli — Golden Output Tests & PC-01 Verification
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { getTeachingText, PC01_TEACHING_BLOCK } from '../src/ui/teaching.js';

describe('Golden Output & PC-01 Verification', () => {
  it('contains expected PC-01 teaching north-star text', () => {
    assert.ok(PC01_TEACHING_BLOCK.includes('await jobs.enqueue("email.send", payload)'));
    assert.ok(PC01_TEACHING_BLOCK.includes('jobs jobs enqueue email.send'));

    const teachingOutput = getTeachingText(false);
    assert.ok(teachingOutput.includes('North star (SDK):'));
    assert.ok(teachingOutput.includes('CLI equivalent:'));
  });
});
