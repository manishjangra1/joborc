import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  darkMode: ['class', '[data-theme="dark"]'],
  theme: {
    extend: {
      colors: {
        bg: 'var(--joborc-color-bg)',
        surface: 'var(--joborc-color-surface)',
        'surface-elevated': 'var(--joborc-color-surface-elevated)',
        'surface-inverse': 'var(--joborc-color-surface-inverse)',
        'surface-inverse-elevated': 'var(--joborc-color-surface-inverse-elevated)',
        'surface-inverse-fg': 'var(--joborc-color-surface-inverse-fg)',
        'surface-inverse-muted': 'var(--joborc-color-surface-inverse-muted)',
        fg: 'var(--joborc-color-fg)',
        'fg-inverse': 'var(--joborc-color-fg-inverse)',
        'fg-secondary': 'var(--joborc-color-fg-secondary)',
        'fg-muted': 'var(--joborc-color-fg-muted)',
        border: 'var(--joborc-color-border)',
        'border-strong': 'var(--joborc-color-border-strong)',
        brand: 'var(--joborc-color-brand)',
        'brand-hover': 'var(--joborc-color-brand-hover)',
        'brand-active': 'var(--joborc-color-brand-active)',
        'brand-fg': 'var(--joborc-color-brand-fg)',
        success: 'var(--joborc-color-success)',
        warning: 'var(--joborc-color-warning)',
        danger: 'var(--joborc-color-danger)',
        info: 'var(--joborc-color-info)',
        sidebar: 'var(--joborc-color-sidebar)',
        'sidebar-fg': 'var(--joborc-color-sidebar-fg)',
        'sidebar-hover': 'var(--joborc-color-sidebar-hover)',
        'sidebar-active': 'var(--joborc-color-sidebar-active)',
      },
      fontFamily: {
        sans: [
          'var(--font-inter)',
          'Inter',
          '-apple-system',
          'BlinkMacSystemFont',
          '"Segoe UI"',
          'Roboto',
          'Helvetica',
          'Arial',
          'sans-serif',
        ],
        mono: [
          'var(--font-jetbrains-mono)',
          '"JetBrains Mono"',
          'ui-monospace',
          'SFMono-Regular',
          'Menlo',
          'Monaco',
          'Consolas',
          'monospace',
        ],
      },
      borderRadius: {
        lg: 'var(--joborc-radius-lg)',
      },
      boxShadow: {
        card: 'var(--joborc-shadow-card)',
      },
      spacing: {
        sidebar: 'var(--joborc-sidebar-width)',
        topbar: 'var(--joborc-topbar-height)',
      },
    },
  },
  plugins: [],
};

export default config;
