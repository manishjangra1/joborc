import type { EnvMap } from './env.js';
import { readEnv } from './env.js';

function intEnv(env: EnvMap, name: string, fallback: number, min: number, max: number): number {
  const raw = readEnv(env, name);
  if (!raw) return fallback;
  const n = Number.parseInt(raw, 10);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

/**
 * Operational knobs for platform realtime, audit retention, workflows, and alerts.
 * Defaults are production-safe; override with env when needed.
 */
export interface PlatformRuntimeConfig {
  realtime: {
    maxConnections: number;
    maxConnectionsPerOrg: number;
    heartbeatIntervalMs: number;
    replayBufferSize: number;
    maxPendingEvents: number;
  };
  audit: {
    retentionDays: number;
    retentionBatchSize: number;
    retentionIntervalMs: number;
  };
  workflows: {
    maxSteps: number;
    maxConcurrentExecutionsPerProject: number;
  };
  alerts: {
    evaluationIntervalMs: number;
    maxRulesPerTick: number;
  };
  operator: {
    sessionMaxAgeSeconds: number;
  };
  logs: {
    maxBodyBytes: number;
  };
}

export function loadPlatformRuntimeConfig(env: EnvMap = process.env): PlatformRuntimeConfig {
  return {
    realtime: {
      maxConnections: intEnv(env, 'JOBORC_REALTIME_MAX_CONNECTIONS', 1000, 1, 50_000),
      maxConnectionsPerOrg: intEnv(env, 'JOBORC_REALTIME_MAX_CONNECTIONS_PER_ORG', 50, 1, 5_000),
      heartbeatIntervalMs: intEnv(env, 'JOBORC_REALTIME_HEARTBEAT_MS', 15_000, 5_000, 120_000),
      replayBufferSize: intEnv(env, 'JOBORC_REALTIME_REPLAY_BUFFER', 64, 8, 512),
      maxPendingEvents: intEnv(env, 'JOBORC_REALTIME_MAX_PENDING', 64, 8, 512),
    },
    audit: {
      retentionDays: intEnv(env, 'JOBORC_AUDIT_RETENTION_DAYS', 90, 1, 3650),
      retentionBatchSize: intEnv(env, 'JOBORC_AUDIT_RETENTION_BATCH', 500, 50, 5_000),
      retentionIntervalMs: intEnv(env, 'JOBORC_AUDIT_RETENTION_INTERVAL_MS', 3_600_000, 60_000, 86_400_000),
    },
    workflows: {
      maxSteps: intEnv(env, 'JOBORC_WORKFLOW_MAX_STEPS', 25, 1, 100),
      maxConcurrentExecutionsPerProject: intEnv(
        env,
        'JOBORC_WORKFLOW_MAX_CONCURRENT_EXECUTIONS',
        50,
        1,
        1_000,
      ),
    },
    alerts: {
      evaluationIntervalMs: intEnv(env, 'JOBORC_ALERT_EVAL_INTERVAL_MS', 30_000, 5_000, 600_000),
      maxRulesPerTick: intEnv(env, 'JOBORC_ALERT_MAX_RULES_PER_TICK', 100, 1, 1_000),
    },
    operator: {
      sessionMaxAgeSeconds: intEnv(env, 'JOBORC_OPERATOR_SESSION_MAX_AGE_SECONDS', 43_200, 300, 604_800),
    },
    logs: {
      maxBodyBytes: intEnv(env, 'JOBORC_LOG_BODY_MAX_BYTES', 1_048_576, 4_096, 10_485_760),
    },
  };
}
