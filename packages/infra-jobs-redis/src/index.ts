/**
 * @jobinn/infra-jobs-redis — Redis adapters for Queue ready indexes, lease tracking, and rate limits.
 * Implements QueuePort and LeasePort. Redis is hot-path only, never primary SoR.
 * See Phase 12 Pack 06 (06-queue-service.md) and /docs/04-backend/queue-service/
 */
export const INFRA_JOBS_REDIS_PACKAGE = '@jobinn/infra-jobs-redis';
