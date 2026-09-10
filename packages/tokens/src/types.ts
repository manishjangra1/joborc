/**
 * @jobinn/tokens — Type Definitions
 */

export type ThemeMode = 'light' | 'dark' | 'hc';
export type ContrastMode = 'standard' | 'more';

export type JobStatus =
  | 'queued'
  | 'running'
  | 'succeeded'
  | 'failed'
  | 'retrying'
  | 'cancelled';

export interface ApplyThemeOptions {
  mode: ThemeMode;
  contrast?: ContrastMode;
  /** Root element (default: document.documentElement in browser) */
  root?: {
    dataset: Record<string, string | undefined>;
    style: { colorScheme: string };
  };
}

export interface ColorContrastPair {
  foreground: string;
  background: string;
  minRatio: number;
  wcag: 'AA' | 'AAA';
}
