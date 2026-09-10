/**
 * @jobinn/cli — PC-01 Teaching Metadata & Helpers
 */
import { colors } from './themes.js';

export const PC01_TEACHING_BLOCK = `
North star (SDK):  await jobs.enqueue("email.send", payload)
CLI equivalent:    jobs jobs enqueue email.send --payload '{"to":"user@example.com"}'
`.trim();

export function getTeachingText(colorEnabled = true): string {
  return [
    colors.dim('—'.repeat(60), colorEnabled),
    `${colors.bold('North star (SDK):', colorEnabled)}  ${colors.cyan('await jobs.enqueue("email.send", payload)', colorEnabled)}`,
    `${colors.bold('CLI equivalent:', colorEnabled)}    ${colors.green('jobs jobs enqueue email.send --payload \'{"to":"..."}\'', colorEnabled)}`,
    colors.dim('—'.repeat(60), colorEnabled),
  ].join('\n');
}
