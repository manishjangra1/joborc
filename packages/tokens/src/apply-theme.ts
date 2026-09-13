/**
 * @joborc/tokens — applyTheme runtime helper
 *
 * Sets data-theme and colorScheme on the root document element.
 */

import type { ApplyThemeOptions } from './types.js';

export function applyTheme(opts: ApplyThemeOptions): void {
  const root =
    opts.root ||
    (typeof document !== 'undefined'
      ? (document.documentElement as unknown as ApplyThemeOptions['root'])
      : undefined);

  if (!root) {
    return;
  }

  root.dataset.theme = opts.mode;

  if (opts.contrast) {
    root.dataset.contrast = opts.contrast;
  } else {
    delete root.dataset.contrast;
  }

  if (opts.mode === 'dark' || opts.mode === 'hc') {
    root.style.colorScheme = 'dark';
  } else {
    root.style.colorScheme = 'light';
  }
}
