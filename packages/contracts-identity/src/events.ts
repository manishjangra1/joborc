/**
 * Integration Event contracts for Identity (Auth, Organizations, API Keys)
 * CloudEvents 1.0 aligned envelope per /docs/04-backend/00-index.md §5.3
 * Exact event names from /docs/04-backend/auth/events.md, organizations/events.md, and api-keys/events.md
 */

export interface IntegrationEventEnvelope<T = unknown> {
  id: string; // UUIDv7 outbox row id
  type: string; // e.g. joborc.identity.user.created.v1
  specversion: '1.0';
  source: string; // e.g. joborc/identity
  time: string; // RFC3339
  subject: string; // Aggregate ID
  datacontenttype: 'application/json';
  data: T;
  joborc: {
    organizationId?: string;
    projectId?: string;
    traceparent?: string;
    causationId?: string;
    correlationId?: string;
  };
}

export const IDENTITY_EVENT_TYPES = {
  USER_CREATED: 'joborc.identity.user.created.v1',
  USER_LOGIN_SUCCEEDED: 'joborc.identity.user.login_succeeded.v1',
  PASSWORD_CHANGED: 'joborc.identity.user.password_changed.v1',
  SESSION_CREATED: 'joborc.identity.session.created.v1',
  SESSION_REVOKED: 'joborc.identity.session.revoked.v1',
  ORGANIZATION_CREATED: 'joborc.identity.organization.created.v1',
  ORGANIZATION_UPDATED: 'joborc.identity.organization.updated.v1',
  ORGANIZATION_DELETED: 'joborc.identity.organization.deleted.v1',
  PROJECT_CREATED: 'joborc.identity.project.created.v1',
  PROJECT_UPDATED: 'joborc.identity.project.updated.v1',
  PROJECT_DELETED: 'joborc.identity.project.deleted.v1',
  MEMBERSHIP_CREATED: 'joborc.identity.membership.created.v1',
  MEMBERSHIP_UPDATED: 'joborc.identity.membership.updated.v1',
  MEMBERSHIP_DELETED: 'joborc.identity.membership.deleted.v1',
  INVITATION_CREATED: 'joborc.identity.invitation.created.v1',
  INVITATION_ACCEPTED: 'joborc.identity.invitation.accepted.v1',
  INVITATION_REVOKED: 'joborc.identity.invitation.revoked.v1',
  API_KEY_CREATED: 'joborc.identity.api_key.created.v1',
  API_KEY_REVOKED: 'joborc.identity.api_key.revoked.v1',
} as const;

export type IdentityEventType = (typeof IDENTITY_EVENT_TYPES)[keyof typeof IDENTITY_EVENT_TYPES];
