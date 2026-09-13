/**
 * @joborc/contracts-jobs — Queue DTOs
 * Strictly per /docs/04-backend/queue-service/api.md and /docs/03-database/04-queues-jobs-attempts-schema.md
 */

export interface QueueDto {
  id: string;
  projectId: string;
  name: string; // ^[a-z0-9]+(-[a-z0-9]+)*$
  description?: string | null;
  concurrencyLimit: number;
  defaultPriority: number;
  visibilityTimeoutSeconds: number;
  rateLimitPerSecond?: number | null;
  isPaused: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface QueueListResponse {
  data: QueueDto[];
  nextCursor?: string | null;
}
