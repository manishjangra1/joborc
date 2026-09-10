import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  darkMode: ['class', '[data-theme="dark"]'],
  theme: {
    extend: {
      colors: {
        bg: 'var(--jobinn-color-bg)',
        surface: 'var(--jobinn-color-surface)',
        'surface-elevated': 'var(--jobinn-color-surface-elevated)',
        fg: 'var(--jobinn-color-fg)',
        'fg-inverse': 'var(--jobinn-color-fg-inverse)',
        'fg-secondary': 'var(--jobinn-color-fg-secondary)',
        'fg-muted': 'var(--jobinn-color-fg-muted)',
        border: 'var(--jobinn-color-border)',
        'border-strong': 'var(--jobinn-color-border-strong)',
        brand: 'var(--jobinn-color-brand)',
        'brand-hover': 'var(--jobinn-color-brand-hover)',
        'brand-active': 'var(--jobinn-color-brand-active)',
        'brand-fg': 'var(--jobinn-color-brand-fg)',
        success: 'var(--jobinn-color-success)',
        warning: 'var(--jobinn-color-warning)',
        danger: 'var(--jobinn-color-danger)',
        info: 'var(--jobinn-color-info)',
        sidebar: 'var(--jobinn-color-sidebar)',
        'sidebar-fg': 'var(--jobinn-color-sidebar-fg)',
        'sidebar-hover': 'var(--jobinn-color-sidebar-hover)',
        'sidebar-active': 'var(--jobinn-color-sidebar-active)',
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
        lg: 'var(--jobinn-radius-lg)',
      },
      boxShadow: {
        card: 'var(--jobinn-shadow-card)',
      },
      spacing: {
        sidebar: 'var(--jobinn-sidebar-width)',
        topbar: 'var(--jobinn-topbar-height)',
      },
    },
  },
  plugins: [],
};

export default config;
