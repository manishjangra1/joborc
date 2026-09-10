/**
 * @jobinn/tokens — Semantic Color Tokens (Ash & Lime)
 *
 * Exact semantic key parity across Light, Dark, and High-Contrast modes.
 */

import {
  primitiveAsh,
  primitiveBrand,
  primitiveSuccess,
  primitiveWarning,
  primitiveDanger,
  primitiveInfo,
} from '../primitives/color.js';

export interface SemanticColorTokens {
  bg: string;
  'bg-subtle': string;
  'bg-muted': string;
  'bg-emphasis': string;
  surface: string;
  'surface-elevated': string;
  fg: string;
  'fg-secondary': string;
  'fg-muted': string;
  'fg-subtle': string;
  'fg-inverse': string;
  border: string;
  'border-strong': string;
  brand: string;
  'brand-hover': string;
  'brand-active': string;
  'brand-fg': string;
  accent: string;
  'accent-hover': string;
  'accent-fg': string;
  'accent-muted': string;
  sidebar: string;
  'sidebar-fg': string;
  'sidebar-hover': string;
  'sidebar-active': string;
  success: string;
  'success-fg': string;
  warning: string;
  'warning-fg': string;
  danger: string;
  'danger-fg': string;
  info: string;
  'info-fg': string;
  focus: string;
  'job-queued': string;
  'job-queued-fg': string;
  'job-running': string;
  'job-running-fg': string;
  'job-succeeded': string;
  'job-succeeded-fg': string;
  'job-failed': string;
  'job-failed-fg': string;
  'job-retrying': string;
  'job-retrying-fg': string;
  'job-cancelled': string;
  'job-cancelled-fg': string;
}

export const lightSemanticColors: SemanticColorTokens = {
  bg: primitiveAsh[100],
  'bg-subtle': primitiveAsh[50],
  'bg-muted': primitiveAsh[200],
  'bg-emphasis': primitiveAsh[800],
  surface: primitiveAsh[0],
  'surface-elevated': primitiveAsh[50],
  fg: primitiveAsh[800],
  'fg-secondary': primitiveAsh[500],
  'fg-muted': primitiveAsh[400],
  'fg-subtle': primitiveAsh[400],
  'fg-inverse': primitiveAsh[0],
  border: primitiveAsh[200],
  'border-strong': primitiveAsh[300],
  brand: primitiveBrand[300],
  'brand-hover': primitiveBrand[400],
  'brand-active': primitiveBrand[500],
  'brand-fg': primitiveAsh[800],
  accent: primitiveBrand[300],
  'accent-hover': primitiveBrand[400],
  'accent-fg': primitiveAsh[800],
  'accent-muted': primitiveBrand[50],
  sidebar: primitiveAsh[800],
  'sidebar-fg': '#F8F8F8',
  'sidebar-hover': primitiveAsh[700],
  'sidebar-active': primitiveBrand[300],
  success: primitiveSuccess[500],
  'success-fg': primitiveSuccess[700],
  warning: primitiveWarning[500],
  'warning-fg': primitiveWarning[700],
  danger: primitiveDanger[500],
  'danger-fg': primitiveDanger[700],
  info: primitiveInfo[500],
  'info-fg': primitiveInfo[700],
  focus: primitiveBrand[500],
  'job-queued': primitiveAsh[100],
  'job-queued-fg': primitiveAsh[600],
  'job-running': primitiveInfo[50],
  'job-running-fg': primitiveInfo[700],
  'job-succeeded': primitiveSuccess[100],
  'job-succeeded-fg': primitiveSuccess[700],
  'job-failed': primitiveDanger[100],
  'job-failed-fg': primitiveDanger[700],
  'job-retrying': primitiveWarning[100],
  'job-retrying-fg': primitiveWarning[700],
  'job-cancelled': primitiveAsh[100],
  'job-cancelled-fg': primitiveAsh[500],
};

export const darkSemanticColors: SemanticColorTokens = {
  bg: primitiveAsh[900],
  'bg-subtle': primitiveAsh[800],
  'bg-muted': primitiveAsh[700],
  'bg-emphasis': primitiveAsh[100],
  surface: primitiveAsh[800],
  'surface-elevated': primitiveAsh[700],
  fg: primitiveAsh[50],
  'fg-secondary': primitiveAsh[300],
  'fg-muted': primitiveAsh[400],
  'fg-subtle': primitiveAsh[400],
  'fg-inverse': primitiveAsh[800],
  border: primitiveAsh[700],
  'border-strong': primitiveAsh[600],
  brand: primitiveBrand[300],
  'brand-hover': primitiveBrand[400],
  'brand-active': primitiveBrand[500],
  'brand-fg': primitiveAsh[800],
  accent: primitiveBrand[300],
  'accent-hover': primitiveBrand[400],
  'accent-fg': primitiveAsh[800],
  'accent-muted': '#2A3310',
  sidebar: primitiveAsh[900],
  'sidebar-fg': '#F8F8F8',
  'sidebar-hover': primitiveAsh[700],
  'sidebar-active': primitiveBrand[300],
  success: primitiveSuccess[400],
  'success-fg': primitiveSuccess[100],
  warning: primitiveWarning[400],
  'warning-fg': primitiveWarning[100],
  danger: primitiveDanger[400],
  'danger-fg': primitiveDanger[100],
  info: primitiveInfo[400],
  'info-fg': primitiveInfo[100],
  focus: primitiveBrand[300],
  'job-queued': primitiveAsh[700],
  'job-queued-fg': primitiveAsh[300],
  'job-running': '#0C2A4A',
  'job-running-fg': primitiveInfo[300],
  'job-succeeded': '#064E3B',
  'job-succeeded-fg': primitiveSuccess[300],
  'job-failed': '#7F1D1D',
  'job-failed-fg': primitiveDanger[300],
  'job-retrying': '#78350F',
  'job-retrying-fg': primitiveWarning[300],
  'job-cancelled': primitiveAsh[700],
  'job-cancelled-fg': primitiveAsh[400],
};

export const hcSemanticColors: SemanticColorTokens = {
  bg: '#000000',
  'bg-subtle': '#0A0A0A',
  'bg-muted': '#1E1E1E',
  'bg-emphasis': '#FFFFFF',
  surface: '#0A0A0A',
  'surface-elevated': '#111111',
  fg: '#FFFFFF',
  'fg-secondary': '#E5E7EB',
  'fg-muted': '#D1D5DB',
  'fg-subtle': '#D1D5DB',
  'fg-inverse': '#000000',
  border: '#FFFFFF',
  'border-strong': '#FFFFFF',
  brand: primitiveBrand[300],
  'brand-hover': primitiveBrand[200],
  'brand-active': primitiveBrand[400],
  'brand-fg': '#000000',
  accent: primitiveBrand[300],
  'accent-hover': primitiveBrand[200],
  'accent-fg': '#000000',
  'accent-muted': '#2A3310',
  sidebar: '#000000',
  'sidebar-fg': '#FFFFFF',
  'sidebar-hover': '#1E1E1E',
  'sidebar-active': primitiveBrand[300],
  success: '#34D399',
  'success-fg': '#000000',
  warning: '#FCD34D',
  'warning-fg': '#000000',
  danger: '#F87171',
  'danger-fg': '#000000',
  info: '#60A5FA',
  'info-fg': '#000000',
  focus: primitiveBrand[200],
  'job-queued': '#1E1E1E',
  'job-queued-fg': '#FFFFFF',
  'job-running': '#0C2A4A',
  'job-running-fg': '#93C5FD',
  'job-succeeded': '#065F46',
  'job-succeeded-fg': '#DCFCE7',
  'job-failed': '#991B1B',
  'job-failed-fg': '#FEE2E2',
  'job-retrying': '#92400E',
  'job-retrying-fg': '#FEF3C7',
  'job-cancelled': '#1E1E1E',
  'job-cancelled-fg': '#D1D5DB',
};
