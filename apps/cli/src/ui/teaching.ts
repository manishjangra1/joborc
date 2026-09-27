/**
 * @joborc/cli — PC-01 Teaching Metadata & Helpers
 */
import { colors } from './themes.js';

export const PC01_TEACHING_BLOCK = `
North star (SDK):  await jobs.enqueue("email.send", payload)
CLI equivalent:    jobs jobs enqueue email.send --payload '{"to":"user@example.com"}'
Auth:              export JOBORC_API_KEY=jk_...   # project + host inferred
`.trim();

export function getTeachingText(colorEnabled = true): string {
  return [
    colors.dim('—'.repeat(60), colorEnabled),
    `${colors.bold('North star (SDK):', colorEnabled)}  ${colors.cyan('await jobs.enqueue("email.send", payload)', colorEnabled)}`,
    `${colors.bold('CLI equivalent:', colorEnabled)}    ${colors.green('jobs jobs enqueue email.send --payload \'{"to":"..."}\'', colorEnabled)}`,
    `${colors.bold('Auth:', colorEnabled)}              ${colors.yellow('export JOBORC_API_KEY=jk_...', colorEnabled)}`,
    colors.dim('—'.repeat(60), colorEnabled),
  ].join('\n');
}
