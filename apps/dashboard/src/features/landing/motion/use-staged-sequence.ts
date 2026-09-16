'use client';

import { useEffect, useRef, useState } from 'react';
import { usePrefersReducedMotion } from './use-prefers-reduced-motion';

export interface UseStagedSequenceOptions {
  stageCount: number;
  timings?: number[];
  active?: boolean;
  loop?: boolean;
  pauseExtraMs?: Partial<Record<number, number>>;
}

/**
 * Advances through discrete stages when `active`.
 * Settles on the final stage when reduced motion is preferred.
 */
export function useStagedSequence({
  stageCount,
  timings,
  active = true,
  loop = true,
  pauseExtraMs,
}: UseStagedSequenceOptions): number {
  const reduced = usePrefersReducedMotion();
  const last = Math.max(0, stageCount - 1);
  const [stage, setStage] = useState(reduced ? last : 0);

  const timingsRef = useRef(timings);
  const pauseRef = useRef(pauseExtraMs);
  timingsRef.current = timings;
  pauseRef.current = pauseExtraMs;

  useEffect(() => {
    if (reduced) {
      setStage(last);
      return;
    }
    if (!active || stageCount <= 0) return;

    const dwell =
      (timingsRef.current?.[stage] ?? 1600) + (pauseRef.current?.[stage] ?? 0);
    const timer = setTimeout(() => {
      setStage((curr) => {
        if (curr >= last) return loop ? 0 : last;
        return curr + 1;
      });
    }, dwell);

    return () => clearTimeout(timer);
  }, [stage, active, reduced, stageCount, last, loop]);

  return stage;
}
