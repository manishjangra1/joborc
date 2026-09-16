'use client';

import { useEffect, useRef, useState, type RefObject } from 'react';

export interface UseInViewportOptions {
  /** Fire once when first entering the viewport. Default true. */
  once?: boolean;
  /** IntersectionObserver rootMargin. */
  rootMargin?: string;
  /** IntersectionObserver threshold. */
  threshold?: number | number[];
}

/**
 * Observes whether an element is in the viewport.
 * Pauses continuous demos when off-screen when `once` is false.
 */
export function useInViewport<T extends HTMLElement = HTMLElement>(
  options: UseInViewportOptions = {},
): [RefObject<T | null>, boolean] {
  const { once = true, rootMargin = '0px 0px -12% 0px', threshold = 0.2 } = options;
  const ref = useRef<T | null>(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true);
          if (once) observer.disconnect();
        } else if (!once) {
          setInView(false);
        }
      },
      { rootMargin, threshold },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [once, rootMargin, threshold]);

  return [ref, inView];
}
