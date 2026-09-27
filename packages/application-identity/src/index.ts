/**
 * @joborc/application-identity — ports, use-cases, and services for identity & auth
 */
export * from './ports/index.js';

// Auth commands & queries
export * from './commands/auth/signup-user.js';
export * from './commands/auth/login-with-password.js';
export * from './commands/auth/oauth-login.js';
export * from './commands/auth/verify-email.js';
export * from './commands/auth/resend-email-verification.js';
export * from './commands/auth/request-magic-link.js';
export * from './commands/auth/redeem-magic-link.js';
export * from './commands/auth/revoke-session.js';
export * from './commands/auth/revoke-all-sessions.js';
export * from './commands/auth/change-password.js';
export * from './commands/auth/request-password-reset.js';
export * from './commands/auth/reset-password.js';
export * from './commands/auth/begin-totp-enroll.js';
export * from './commands/auth/confirm-totp-enroll.js';
export * from './commands/auth/disable-totp.js';
export * from './commands/auth/verify-totp-login.js';
export * from './queries/auth/get-current-user.js';
export * from './queries/auth/list-sessions.js';

// Organizations commands & queries
export * from './commands/organizations/create-organization.js';
export * from './commands/organizations/update-organization.js';
export * from './commands/organizations/soft-delete-organization.js';
export * from './commands/organizations/create-project.js';
export * from './commands/organizations/update-project.js';
export * from './commands/organizations/soft-delete-project.js';
export * from './commands/organizations/invite-member.js';
export * from './commands/organizations/accept-invitation.js';
export * from './commands/organizations/revoke-invitation.js';
export * from './commands/organizations/change-member-role.js';
export * from './commands/organizations/remove-member.js';
export * from './commands/organizations/transfer-ownership.js';
export * from './queries/organizations/get-organization.js';
export * from './queries/organizations/list-organizations-for-user.js';
export * from './queries/organizations/list-projects.js';
export * from './queries/organizations/list-members.js';
export * from './queries/organizations/list-invitations.js';

// API Keys commands & queries
export * from './commands/api-keys/create-api-key.js';
export * from './commands/api-keys/revoke-api-key.js';
export * from './commands/api-keys/rotate-api-key.js';
export * from './queries/api-keys/list-api-keys.js';
export * from './queries/api-keys/get-api-key.js';

// Services
export * from './services/authenticate-api-key-service.js';
export * from './services/authz-policy-engine.js';

export { listRoleCatalog, listPermissionCatalog } from '@joborc/domain-identity';

export const APPLICATION_IDENTITY_VERSION = '0.1.0';
