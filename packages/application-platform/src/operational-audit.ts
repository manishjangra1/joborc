/**
 * Maps existing integration events onto audit actions.
 * Login and session events are omitted: the audit table is organization-scoped
 * and those envelopes do not carry an organization id.
 * High-volume job enqueue/success events are omitted on purpose.
 */

const AUDIT_ACTIONS: Record<string, string> = {
  'joborc.identity.invitation.created.v1': 'member.invited',
  'joborc.identity.invitation.accepted.v1': 'member.invite_accepted',
  'joborc.identity.invitation.revoked.v1': 'member.invite_revoked',
  'joborc.identity.membership.created.v1': 'member.joined',
  'joborc.identity.membership.deleted.v1': 'member.removed',
  'joborc.identity.api_key.created.v1': 'api_key.created',
  'joborc.identity.api_key.revoked.v1': 'api_key.revoked',
  'joborc.jobs.job.cancelled.v1': 'job.cancelled',
  'joborc.jobs.job.replayed.v1': 'job.replayed',
  'joborc.jobs.job.dead_lettered.v1': 'job.dead_lettered',
  'joborc.jobs.job.failed.v1': 'job.failed',
  'joborc.jobs.job.started.v1': 'worker.job_started',
  'joborc.queues.queue.created.v1': 'queue.created',
  'joborc.queues.queue.updated.v1': 'queue.updated',
  'joborc.queues.queue.paused.v1': 'queue.paused',
};

const SAFE_METADATA_KEYS = [
  'role',
  'newRole',
  'email',
  'apiKeyId',
  'keyPrefix',
  'scopes',
  'userId',
  'invitationId',
  'membershipId',
  'actorUserId',
  'invitedByUserId',
  'projectId',
  'jobId',
  'queueId',
  'queueName',
  'jobType',
  'status',
  'name',
] as const;

export function auditActionForIntegrationEvent(
  eventType: string,
  data: Record<string, unknown>,
): string | null {
  if (
    eventType === 'joborc.identity.user.login_succeeded.v1' ||
    eventType === 'joborc.identity.session.revoked.v1' ||
    eventType === 'joborc.identity.user.password_changed.v1'
  ) {
    return null;
  }
  if (eventType === 'joborc.identity.membership.updated.v1') {
    return data.newRole === 'owner' ? 'ownership.transferred' : 'member.role_changed';
  }
  return AUDIT_ACTIONS[eventType] ?? null;
}

export function safeAuditMetadata(data: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const key of SAFE_METADATA_KEYS) {
    const value = data[key];
    if (value === undefined) continue;
    if (
      typeof value === 'string' ||
      typeof value === 'number' ||
      typeof value === 'boolean' ||
      value === null ||
      (key === 'scopes' && Array.isArray(value) && value.every((item) => typeof item === 'string'))
    ) {
      out[key] = value;
    }
  }
  return out;
}

export function auditActorFromMetadata(data: Record<string, unknown>): { type: string; id: string } {
  const actorUserId = data.actorUserId ?? data.invitedByUserId;
  if (typeof actorUserId === 'string' && actorUserId.length > 0) {
    return { type: 'user', id: actorUserId };
  }
  return { type: 'system', id: 'identity' };
}

export function auditResourceFromEvent(
  eventType: string,
  subject: string | undefined,
  data: Record<string, unknown>,
): { type: string; id: string } {
  const id =
    (typeof data.apiKeyId === 'string' && data.apiKeyId) ||
    (typeof data.invitationId === 'string' && data.invitationId) ||
    (typeof data.membershipId === 'string' && data.membershipId) ||
    (typeof data.jobId === 'string' && data.jobId) ||
    (typeof data.queueId === 'string' && data.queueId) ||
    subject ||
    'unknown';
  if (eventType.includes('api_key')) return { type: 'api_key', id };
  if (eventType.includes('invitation')) return { type: 'invitation', id };
  if (eventType.includes('membership')) return { type: 'membership', id };
  if (eventType.includes('queue')) return { type: 'queue', id };
  if (eventType.includes('job')) return { type: 'job', id };
  return { type: 'resource', id };
}
