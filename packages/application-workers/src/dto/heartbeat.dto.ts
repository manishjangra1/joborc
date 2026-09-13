/**
 * @joborc/application-workers — Heartbeat DTOs
 * Strictly per /docs/04-backend/worker-runtime/api.md §11
 */

export interface HeartbeatRequest {
  leaseToken: string;
}

export interface HeartbeatResponse {
  ok: true;
  expiresAt: string;
}
