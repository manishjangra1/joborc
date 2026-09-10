/**
 * @jobinn/tokens — Semantic Color Tokens
 *
 * Exposes exact semantic key parity across Light, Dark, and High-Contrast modes.
 * Maps 1:1 to CSS variables `--jobinn-color-*`.
 */

import {
  primitiveInk,
  primitiveSignal,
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
  fg: string;
  'fg-muted': string;
  'fg-subtle': string;
  'fg-inverse': string;
  border: string;
  'border-strong': string;
  accent: string;
  'accent-hover': string;
  'accent-fg': string;
  'accent-muted': string;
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
  bg: primitiveInk[0],
  'bg-subtle': primitiveInk[50],
  'bg-muted': primitiveInk[100],
  'bg-emphasis': primitiveInk[800],
  fg: primitiveInk[800],
  'fg-muted': primitiveInk[500],
  'fg-subtle': primitiveInk[400],
  'fg-inverse': primitiveInk[0],
  border: primitiveInk[200],
  'border-strong': primitiveInk[300],
  accent: primitiveSignal[600],
  'accent-hover': primitiveSignal[700],
  'accent-fg': '#FFFFFF',
  'accent-muted': primitiveSignal[50],
  success: primitiveSuccess[500],
  'success-fg': primitiveSuccess[700],
  warning: primitiveWarning[500],
  'warning-fg': primitiveWarning[700],
  danger: primitiveDanger[500],
  'danger-fg': primitiveDanger[700],
  info: primitiveInfo[500],
  'info-fg': primitiveInfo[700],
  focus: primitiveSignal[600],
  'job-queued': primitiveInk[100],
  'job-queued-fg': primitiveInk[600],
  'job-running': primitiveSignal[50],
  'job-running-fg': primitiveSignal[700],
  'job-succeeded': primitiveSuccess[100],
  'job-succeeded-fg': primitiveSuccess[700],
  'job-failed': primitiveDanger[100],
  'job-failed-fg': primitiveDanger[700],
  'job-retrying': primitiveWarning[100],
  'job-retrying-fg': primitiveWarning[700],
  'job-cancelled': primitiveInk[100],
  'job-cancelled-fg': primitiveInk[500],
};

export const darkSemanticColors: SemanticColorTokens = {
  bg: primitiveInk[1200],
  'bg-subtle': primitiveInk[1100],
  'bg-muted': primitiveInk[900],
  'bg-emphasis': primitiveInk[100],
  fg: primitiveInk[50],
  'fg-muted': primitiveInk[300],
  'fg-subtle': primitiveInk[400],
  'fg-inverse': primitiveInk[1100],
  border: primitiveInk[800],
  'border-strong': primitiveInk[600],
  accent: primitiveSignal[400],
  'accent-hover': primitiveSignal[300],
  'accent-fg': primitiveInk[1200],
  'accent-muted': '#082F32',
  success: primitiveSuccess[400],
  'success-fg': primitiveSuccess[100],
  warning: primitiveWarning[400],
  'warning-fg': primitiveWarning[100],
  danger: primitiveDanger[400],
  'danger-fg': primitiveDanger[100],
  info: primitiveInfo[400],
  'info-fg': primitiveInfo[100],
  focus: primitiveSignal[400],
  'job-queued': primitiveInk[900],
  'job-queued-fg': primitiveInk[300],
  'job-running': '#082F32',
  'job-running-fg': primitiveSignal[300],
  'job-succeeded': '#064E3B',
  'job-succeeded-fg': primitiveSuccess[300],
  'job-failed': '#7F1D1D',
  'job-failed-fg': primitiveDanger[300],
  'job-retrying': '#78350F',
  'job-retrying-fg': primitiveWarning[300],
  'job-cancelled': primitiveInk[900],
  'job-cancelled-fg': primitiveInk[400],
};

export const hcSemanticColors: SemanticColorTokens = {
  bg: '#000000',
  'bg-subtle': '#0A0E17',
  'bg-muted': '#151C2C',
  'bg-emphasis': '#FFFFFF',
  fg: '#FFFFFF',
  'fg-muted': '#E2E8F0',
  'fg-subtle': '#CBD5E1',
  'fg-inverse': '#000000',
  border: '#FFFFFF',
  'border-strong': '#FFFFFF',
  accent: primitiveSignal[300],
  'accent-hover': primitiveSignal[200],
  'accent-fg': '#000000',
  'accent-muted': '#0C3A3E',
  success: '#34D399',
  'success-fg': '#000000',
  warning: '#FCD34D',
  'warning-fg': '#000000',
  danger: '#F87171',
  'danger-fg': '#000000',
  info: '#38BDF8',
  'info-fg': '#000000',
  focus: '#67E8F9',
  'job-queued': '#1E293B',
  'job-queued-fg': '#FFFFFF',
  'job-running': '#0E4E54',
  'job-running-fg': '#A5F3FC',
  'job-succeeded': '#065F46',
  'job-succeeded-fg': '#D1FAE5',
  'job-failed': '#991B1B',
  'job-failed-fg': '#FEE2E2',
  'job-retrying': '#92400E',
  'job-retrying-fg': '#FEF3C7',
  'job-cancelled': '#1E293B',
  'job-cancelled-fg': '#CBD5E1',
};
