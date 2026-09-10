/**
 * @jobinn/ui — Design system tokens and components for Jobinn dashboard.
 *
 * Implements Ink & Signal (ADR-VIS-001) primitives, patterns, and navigation
 * consuming @jobinn/tokens CSS variables.
 */

export const UI_VERSION = '0.1.0';

// Theme
export * from './theme/ThemeProvider.js';

// Icons
export * from './icons/registry.js';
export * from './icons/Icon.js';
export * from './icons/JobStateIcon.js';

// Primitives
export * from './primitives/Button.js';
export * from './primitives/IconButton.js';
export * from './primitives/Input.js';
export * from './primitives/Select.js';
export * from './primitives/Checkbox.js';
export * from './primitives/Switch.js';
export * from './primitives/Textarea.js';
export * from './primitives/Badge.js';
export * from './primitives/Avatar.js';
export * from './primitives/Spinner.js';
export * from './primitives/Tooltip.js';

// Patterns
export * from './patterns/Table.js';
export * from './patterns/DataList.js';
export * from './patterns/EmptyState.js';
export * from './patterns/ErrorState.js';
export * from './patterns/Skeleton.js';
export * from './patterns/Pagination.js';
export * from './patterns/Modal.js';
export * from './patterns/Drawer.js';
export * from './patterns/Toast.js';
export * from './patterns/Tabs.js';
export * from './patterns/CommandPaletteLite.js';
export * from './patterns/JobStatusBadge.js';
export * from './patterns/CodeBlock.js';
export * from './patterns/CopyButton.js';
export * from './patterns/FormField.js';

// Navigation & Feedback
export * from './navigation/SideNav.js';
export * from './navigation/Breadcrumbs.js';
export * from './navigation/PageHeader.js';
export * from './navigation/ConfirmDialog.js';
export * from './navigation/Banner.js';
export * from './navigation/Progress.js';
