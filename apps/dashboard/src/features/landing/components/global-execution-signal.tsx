'use client';

import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { usePathname } from 'next/navigation';
import { usePrefersReducedMotion } from '@/features/landing/motion';

const NETWORK_NODE_ORDER = [
  'concept',
  'reliable',
  'flexible',
  'observable',
  'product',
  'recovery',
  'code',
  'cta',
] as const;

const CYCLE_SECONDS = 14;
const RAIL_CENTER_OFFSET = 0.5;

interface NetworkGeometry {
  width: number;
  height: number;
  y: Record<(typeof NETWORK_NODE_ORDER)[number], number>;
}

interface SignalSegment {
  id: string;
  path: string;
  start: number;
  end: number;
}

function createSignalSegments({ width, height }: NetworkGeometry): SignalSegment[] {
  const center = width / 2;
  const leftRail = RAIL_CENTER_OFFSET;
  const rightRail = width - RAIL_CENTER_OFFSET;

  return [
    { id: 'navbar-left', path: `M ${center} 0 H ${leftRail}`, start: 0.035, end: 0.08 },
    {
      id: 'navbar-right',
      path: `M ${center} 0 H ${rightRail}`,
      start: 0.035,
      end: 0.095,
    },
    { id: 'left-rail', path: `M ${leftRail} 0 V ${height}`, start: 0.08, end: 0.88 },
    {
      id: 'right-rail',
      path: `M ${rightRail} 0 V ${height}`,
      start: 0.095,
      end: 0.91,
    },
  ];
}

function SignalPath({ segment }: { segment: SignalSegment }) {
  const fadeEnd = Math.min(segment.end + 0.018, 0.99);
  const motionTimes = `0;${segment.start};${segment.end};1`;
  const opacityTimes = `0;${segment.start};${segment.start + 0.001};${segment.end};${fadeEnd};1`;

  return (
    <g>
      <path
        d={segment.path}
        pathLength="100"
        fill="none"
        stroke="var(--joborc-color-execution)"
        strokeWidth="2"
        strokeLinecap="round"
        strokeDasharray="5 100"
        vectorEffect="non-scaling-stroke"
        opacity="0"
      >
        <animate
          attributeName="stroke-dashoffset"
          values="105;105;0;0"
          keyTimes={motionTimes}
          dur={`${CYCLE_SECONDS}s`}
          repeatCount="indefinite"
        />
        <animate
          attributeName="opacity"
          values="0;0;1;1;0;0"
          keyTimes={opacityTimes}
          dur={`${CYCLE_SECONDS}s`}
          repeatCount="indefinite"
        />
      </path>

      <circle r="2.5" fill="var(--joborc-color-execution)" opacity="0">
        <animateMotion
          path={segment.path}
          keyPoints="0;0;1;1"
          keyTimes={motionTimes}
          calcMode="linear"
          dur={`${CYCLE_SECONDS}s`}
          repeatCount="indefinite"
        />
        <animate
          attributeName="opacity"
          values="0;0;1;1;0;0"
          keyTimes={opacityTimes}
          dur={`${CYCLE_SECONDS}s`}
          repeatCount="indefinite"
        />
      </circle>
    </g>
  );
}

function ActiveNode({
  x,
  y,
  at,
  success = false,
}: {
  x: number;
  y: number;
  at: number;
  success?: boolean;
}) {
  const activeEnd = Math.min(at + 0.035, 0.99);
  const settleEnd = Math.min(at + 0.055, 0.995);

  return (
    <circle
      cx={x}
      cy={y}
      r="2"
      fill={success ? 'var(--joborc-color-success)' : 'var(--joborc-color-execution)'}
      opacity="0"
    >
      <animate
        attributeName="opacity"
        values="0;0;1;1;0;0"
        keyTimes={`0;${at};${at + 0.001};${activeEnd};${settleEnd};1`}
        dur={`${CYCLE_SECONDS}s`}
        repeatCount="indefinite"
      />
      <animate
        attributeName="r"
        values="2;2;3.5;3.5;2;2"
        keyTimes={`0;${at};${at + 0.001};${activeEnd};${settleEnd};1`}
        dur={`${CYCLE_SECONDS}s`}
        repeatCount="indefinite"
      />
    </circle>
  );
}

export function GlobalExecutionSignal() {
  const measureRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const [geometry, setGeometry] = useState<NetworkGeometry | null>(null);
  const [pageVisible, setPageVisible] = useState(true);
  const reducedMotion = usePrefersReducedMotion();
  const pathname = usePathname();
  const enabled = pathname === '/';

  useEffect(() => {
    if (!enabled) {
      setGeometry(null);
      return;
    }

    let disposed = false;

    const measure = () => {
      if (disposed) return;
      const container = measureRef.current;
      if (!container) return;

      const containerRect = container.getBoundingClientRect();
      const anchors = Object.fromEntries(
        NETWORK_NODE_ORDER.map((name) => {
          const node = document.querySelector<HTMLElement>(`[data-execution-node="${name}"]`);
          const nodeRect = node?.getBoundingClientRect();
          return [name, nodeRect ? nodeRect.top - containerRect.top : 0];
        }),
      ) as NetworkGeometry['y'];

      setGeometry((current) => {
        const next = {
          width: Math.round(containerRect.width),
          height: Math.round(containerRect.height),
          y: anchors,
        };
        return JSON.stringify(current) === JSON.stringify(next) ? current : next;
      });
    };

    let frame = requestAnimationFrame(measure);
    const scheduleMeasure = () => {
      if (disposed) return;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(measure);
    };
    const observedNodes = NETWORK_NODE_ORDER.map((name) =>
      document.querySelector<HTMLElement>(`[data-execution-node="${name}"]`),
    ).filter((node): node is HTMLElement => Boolean(node));
    const observer = new ResizeObserver(scheduleMeasure);

    if (measureRef.current) observer.observe(measureRef.current);
    observedNodes.forEach((node) => observer.observe(node));
    window.addEventListener('resize', scheduleMeasure, { passive: true });
    document.fonts?.ready.then(scheduleMeasure);

    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener('resize', scheduleMeasure);
    };
  }, [enabled]);

  useEffect(() => {
    if (!enabled) return;

    const updateVisibility = () => {
      const visible = !document.hidden;
      setPageVisible(visible);
      if (visible) {
        svgRef.current?.unpauseAnimations();
      } else {
        svgRef.current?.pauseAnimations();
      }
    };

    updateVisibility();
    document.addEventListener('visibilitychange', updateVisibility);
    return () => document.removeEventListener('visibilitychange', updateVisibility);
  }, [enabled, geometry]);

  const originStyle = {
    '--joborc-execution-cycle': `${CYCLE_SECONDS}s`,
    animationPlayState: pageVisible ? 'running' : 'paused',
  } as CSSProperties;

  if (!enabled) return null;

  if (!geometry || Object.values(geometry.y).some((position) => position <= 0)) {
    return (
      <div
        ref={measureRef}
        className="pointer-events-none absolute bottom-0 left-1/2 top-16 w-[calc(100%-4rem)] max-w-[1240px] -translate-x-1/2 sm:w-[calc(100%-5rem)] lg:w-[calc(100%-6rem)]"
        aria-hidden="true"
      />
    );
  }

  const segments = createSignalSegments(geometry);
  const nodePositions = Object.values(geometry.y).flatMap((position) => {
    const progress = position / geometry.height;
    return [
      { x: RAIL_CENTER_OFFSET, y: position, at: 0.08 + progress * 0.8 },
      {
        x: geometry.width - RAIL_CENTER_OFFSET,
        y: position,
        at: 0.095 + progress * 0.815,
      },
    ];
  });
  const successNodes = [
    { x: RAIL_CENTER_OFFSET, y: geometry.height, at: 0.88, success: true },
    {
      x: geometry.width - RAIL_CENTER_OFFSET,
      y: geometry.height,
      at: 0.91,
      success: true,
    },
  ];

  return (
    <>
      <span
        className={reducedMotion ? 'execution-origin' : 'execution-origin execution-origin--active'}
        style={originStyle}
        aria-hidden="true"
      />
      <div
        ref={measureRef}
        className="pointer-events-none absolute bottom-0 left-1/2 top-16 z-[61] w-[calc(100%-4rem)] max-w-[1240px] -translate-x-1/2 overflow-visible sm:w-[calc(100%-5rem)] lg:w-[calc(100%-6rem)]"
        aria-hidden="true"
      >
        <svg
          ref={svgRef}
          className="h-full w-full"
          viewBox={`0 0 ${geometry.width} ${geometry.height}`}
          preserveAspectRatio="none"
        >
          {nodePositions.map((node) => (
            <circle
              key={`${node.y}-${node.at}`}
              cx={node.x}
              cy={node.y}
              r="2"
              fill="var(--joborc-color-bg)"
              stroke="var(--joborc-infra-network-node)"
              strokeWidth="1"
              vectorEffect="non-scaling-stroke"
            />
          ))}

          {!reducedMotion ? (
            <>
              {segments.map((segment) => (
                <SignalPath key={segment.id} segment={segment} />
              ))}
              {nodePositions.map((node) => (
                <ActiveNode
                  key={`active-${node.y}-${node.at}`}
                  x={node.x}
                  y={node.y}
                  at={node.at}
                />
              ))}
              {successNodes.map((node) => (
                <ActiveNode
                  key={`success-${node.x}`}
                  x={node.x}
                  y={node.y}
                  at={node.at}
                  success
                />
              ))}
            </>
          ) : null}
        </svg>
      </div>
    </>
  );
}
