/**
 * Integration Event contracts for Identity (Auth, Organizations, API Keys)
 * CloudEvents 1.0 aligned envelope per /docs/04-backend/00-index.md §5.3
 * Exact event names from /docs/04-backend/auth/events.md, organizations/events.md, and api-keys/events.md
 */

export interface IntegrationEventEnvelope<T = unknown> {
  id: string; // UUIDv7 outbox row id
  type: string; // e.g. jobinn.identity.user.created.v1
  specversion: '1.0';
  source: string; // e.g. jobinn/identity
  time: string; // RFC3339
  subject: string; // Aggregate ID
  datacontenttype: 'application/json';
  data: T;
  jobinn: {
    organizationId?: string;
    projectId?: string;
    traceparent?: string;
    causationId?: string;
    correlationId?: string;
  };
}

export const IDENTITY_EVENT_TYPES = {
  USER_CREATED: 'jobinn.identity.user.created.v1',
  USER_LOGIN_SUCCEEDED: 'jobinn.identity.user.login_succeeded.v1',
  SESSION_CREATED: 'jobinn.identity.session.created.v1',
  SESSION_REVOKED: 'jobinn.identity.session.revoked.v1',
  ORGANIZATION_CREATED: 'jobinn.identity.organization.created.v1',
  ORGANIZATION_UPDATED: 'jobinn.identity.organization.updated.v1',
  ORGANIZATION_DELETED: 'jobinn.identity.organization.deleted.v1',
  PROJECT_CREATED: 'jobinn.identity.project.created.v1',
  PROJECT_UPDATED: 'jobinn.identity.project.updated.v1',
  PROJECT_DELETED: 'jobinn.identity.project.deleted.v1',
  MEMBERSHIP_CREATED: 'jobinn.identity.membership.created.v1',
  MEMBERSHIP_UPDATED: 'jobinn.identity.membership.updated.v1',
  MEMBERSHIP_DELETED: 'jobinn.identity.membership.deleted.v1',
  INVITATION_CREATED: 'jobinn.identity.invitation.created.v1',
  INVITATION_ACCEPTED: 'jobinn.identity.invitation.accepted.v1',
  INVITATION_REVOKED: 'jobinn.identity.invitation.revoked.v1',
  API_KEY_CREATED: 'jobinn.identity.api_key.created.v1',
  API_KEY_REVOKED: 'jobinn.identity.api_key.revoked.v1',
} as const;

export type IdentityEventType = (typeof IDENTITY_EVENT_TYPES)[keyof typeof IDENTITY_EVENT_TYPES];
