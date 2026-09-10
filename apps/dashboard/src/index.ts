/**
 * @jobinn/dashboard — Operational dashboard for Jobinn background jobs.
 */

export const DASHBOARD_VERSION = '0.1.0';

// Shell & Common
export * from './shared/types/common.js';
export * from './shared/lib/session.js';
export * from './shared/lib/api-client.js';
export * from './shared/lib/sse-client.js';
export * from './shared/shell/AppShell.js';
export * from './shared/shell/TopNav.js';
export * from './shared/shell/ProjectSwitcher.js';

// Feature 1: Overview
export * from './features/overview/view-models/overviewVM.js';
export * from './features/overview/components/OverviewHealthStrip.js';
export * from './features/overview/components/OverviewQuickActions.js';
export * from './features/overview/components/OverviewRecentJobs.js';
export * from './features/overview/components/OverviewEmptyOnboarding.js';
export * from './features/overview/components/OverviewPage.js';
export * from './features/overview/api.js';

// Feature 2: Queues
export * from './features/queues/view-models/queuesVM.js';
export * from './features/queues/components/QueueHealthSummary.js';
export * from './features/queues/components/QueueTable.js';
export * from './features/queues/components/QueueDrawer.js';
export * from './features/queues/components/QueuesPage.js';
export * from './features/queues/api.js';

// Features 3 & 4: Jobs & Job Details
export * from './features/jobs/view-models/jobsVM.js';
export * from './features/jobs/components/JobsFilterBar.js';
export * from './features/jobs/components/JobsBulkActions.js';
export * from './features/jobs/components/JobsTable.js';
export * from './features/jobs/components/JobsPage.js';
export * from './features/jobs/components/JobHeader.js';
export * from './features/jobs/components/JobSummaryDataList.js';
export * from './features/jobs/components/JobPayloadViewer.js';
export * from './features/jobs/components/JobAttemptsTimeline.js';
export * from './features/jobs/components/JobDetailsPage.js';
export * from './features/jobs/api.js';

// Feature 5: Workers
export * from './features/workers/view-models/workersVM.js';
export * from './features/workers/components/WorkerSummaryDataList.js';
export * from './features/workers/components/WorkersTable.js';
export * from './features/workers/components/WorkersPage.js';
export * from './features/workers/api.js';

// Feature 6: Settings
export * from './features/settings/view-models/settingsVM.js';
export * from './features/settings/components/SettingsHub.js';
export * from './features/settings/components/SettingsPage.js';
export * from './features/settings/api.js';

// Feature 7: API Keys
export * from './features/api-keys/view-models/apiKeysVM.js';
export * from './features/api-keys/components/ApiKeyTable.js';
export * from './features/api-keys/components/CreateApiKeyModal.js';
export * from './features/api-keys/components/RevokeApiKeyConfirmDialog.js';
export * from './features/api-keys/components/ApiKeysPage.js';
export * from './features/api-keys/api.js';
