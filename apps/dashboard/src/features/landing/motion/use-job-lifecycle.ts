'use client';

import { useEffect, useRef, useState } from 'react';
import type { JobStatus } from '@/types/models';
import { usePrefersReducedMotion } from './use-prefers-reduced-motion';

export type LifecyclePhase = Extract<JobStatus, 'queued' | 'running' | 'succeeded'>;

export interface SampleJob {
  jobType: string;
  id: string;
  queue: string;
  duration: string;
}

export interface UseJobLifecycleOptions {
  jobs: SampleJob[];
  active?: boolean;
  timings?: {
    queuedMs?: number;
    runningMs?: number;
    succeededMs?: number;
  };
}

export interface JobLifecycleState {
  job: SampleJob;
  phase: LifecyclePhase;
  jobIndex: number;
  /** Monotonic cycle id — remount timeline on restart so CSS never animates backwards. */
  cycle: number;
}

const DEFAULT_TIMINGS = {
  queuedMs: 1100,
  runningMs: 1600,
  succeededMs: 2000,
};

/**
 * Cycles sample jobs through queued → running → succeeded (forward only).
 * Honors prefers-reduced-motion (settles on succeeded).
 */
export function useJobLifecycle({
  jobs,
  active = true,
  timings,
}: UseJobLifecycleOptions): JobLifecycleState {
  const reduced = usePrefersReducedMotion();
  const [jobIndex, setJobIndex] = useState(0);
  const [cycle, setCycle] = useState(0);
  const [phase, setPhase] = useState<LifecyclePhase>(reduced ? 'succeeded' : 'queued');
  const timingsRef = useRef({ ...DEFAULT_TIMINGS, ...timings });
  timingsRef.current = { ...DEFAULT_TIMINGS, ...timings };

  const job = jobs[jobIndex] ?? jobs[0];

  useEffect(() => {
    if (reduced) {
      setPhase('succeeded');
      return;
    }
    if (!active || jobs.length === 0) return;

    const t = timingsRef.current;
    let timer: ReturnType<typeof setTimeout>;

    if (phase === 'queued') {
      timer = setTimeout(() => setPhase('running'), t.queuedMs);
    } else if (phase === 'running') {
      timer = setTimeout(() => setPhase('succeeded'), t.runningMs);
    } else {
      timer = setTimeout(() => {
        setJobIndex((prev) => (prev + 1) % jobs.length);
        setCycle((c) => c + 1);
        setPhase('queued');
      }, t.succeededMs);
    }

    return () => clearTimeout(timer);
  }, [phase, jobIndex, active, reduced, jobs.length]);

  return { job, phase, jobIndex, cycle };
}
