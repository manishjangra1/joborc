'use client';

import * as React from 'react';
import { createPortal } from 'react-dom';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import { formatDate, toDateInputValue } from '@/lib/format';
import { controlOpenClass, controlSurfaceClass } from '@/components/ui/control-styles';

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'] as const;
const POPOVER_WIDTH = 292;
const POPOVER_GAP = 6;
const VIEWPORT_PAD = 8;

export interface DateFieldProps {
  value?: string;
  onValueChange?: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  invalid?: boolean;
  className?: string;
  id?: string;
  'aria-label'?: string;
  min?: string;
  max?: string;
}

function parseDateValue(value?: string): Date | null {
  if (!value) return null;
  const date = new Date(`${value.slice(0, 10)}T12:00:00`);
  return Number.isNaN(date.getTime()) ? null : date;
}

function startOfMonth(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

function addMonths(date: Date, delta: number) {
  return new Date(date.getFullYear(), date.getMonth() + delta, 1);
}

function buildMonthCells(month: Date): Array<Date | null> {
  const first = startOfMonth(month);
  const startPad = first.getDay();
  const daysInMonth = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const cells: Array<Date | null> = [];
  for (let i = 0; i < startPad; i += 1) cells.push(null);
  for (let day = 1; day <= daysInMonth; day += 1) {
    cells.push(new Date(month.getFullYear(), month.getMonth(), day));
  }
  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
}

function isBeforeDay(a: Date, b: Date) {
  return toDateInputValue(a) < toDateInputValue(b);
}

function isAfterDay(a: Date, b: Date) {
  return toDateInputValue(a) > toDateInputValue(b);
}

type PopoverCoords = { top: number; left: number; placement: 'top' | 'bottom' };

function placePopover(trigger: DOMRect, popoverHeight: number): PopoverCoords {
  const spaceBelow = window.innerHeight - trigger.bottom - POPOVER_GAP - VIEWPORT_PAD;
  const spaceAbove = trigger.top - POPOVER_GAP - VIEWPORT_PAD;
  const placement: 'top' | 'bottom' =
    spaceBelow < popoverHeight && spaceAbove > spaceBelow ? 'top' : 'bottom';

  let top =
    placement === 'top'
      ? trigger.top - POPOVER_GAP - popoverHeight
      : trigger.bottom + POPOVER_GAP;

  top = Math.max(
    VIEWPORT_PAD,
    Math.min(top, window.innerHeight - popoverHeight - VIEWPORT_PAD),
  );

  let left = trigger.left;
  left = Math.max(
    VIEWPORT_PAD,
    Math.min(left, window.innerWidth - POPOVER_WIDTH - VIEWPORT_PAD),
  );

  return { top, left, placement };
}

/** Ash & Lime date control — portaled calendar that flips above when needed. */
export function DateField({
  value,
  onValueChange,
  placeholder = 'Select date',
  disabled = false,
  invalid = false,
  className,
  id,
  'aria-label': ariaLabel,
  min,
  max,
}: DateFieldProps) {
  const [open, setOpen] = React.useState(false);
  const [mounted, setMounted] = React.useState(false);
  const [coords, setCoords] = React.useState<PopoverCoords | null>(null);
  const selected = parseDateValue(value);
  const minDate = parseDateValue(min);
  const maxDate = parseDateValue(max);
  const [visibleMonth, setVisibleMonth] = React.useState(() =>
    startOfMonth(selected ?? new Date()),
  );
  const triggerRef = React.useRef<HTMLButtonElement>(null);
  const popoverRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    setMounted(true);
  }, []);

  React.useEffect(() => {
    const next = parseDateValue(value);
    if (next) setVisibleMonth(startOfMonth(next));
  }, [value]);

  const updatePosition = React.useCallback(() => {
    const trigger = triggerRef.current;
    if (!trigger) return;
    const rect = trigger.getBoundingClientRect();
    const measured = popoverRef.current?.offsetHeight ?? 320;
    setCoords(placePopover(rect, measured));
  }, []);

  React.useLayoutEffect(() => {
    if (!open) {
      setCoords(null);
      return;
    }
    updatePosition();
    // Re-measure after paint so height is accurate, then flip if needed.
    const frame = requestAnimationFrame(updatePosition);
    return () => cancelAnimationFrame(frame);
  }, [open, visibleMonth, updatePosition]);

  React.useEffect(() => {
    if (!open) return;

    function onPointerDown(event: MouseEvent) {
      const target = event.target as Node;
      if (triggerRef.current?.contains(target)) return;
      if (popoverRef.current?.contains(target)) return;
      setOpen(false);
    }

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setOpen(false);
    }

    function onReposition() {
      updatePosition();
    }

    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    window.addEventListener('resize', onReposition);
    // Capture scroll on any ancestor without expanding layout.
    window.addEventListener('scroll', onReposition, true);

    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('resize', onReposition);
      window.removeEventListener('scroll', onReposition, true);
    };
  }, [open, updatePosition]);

  const cells = buildMonthCells(visibleMonth);
  const monthLabel = new Intl.DateTimeFormat(undefined, {
    month: 'short',
    year: 'numeric',
  }).format(visibleMonth);
  const todayIso = toDateInputValue(new Date());

  const isDisabledDay = (day: Date) => {
    if (minDate && isBeforeDay(day, minDate)) return true;
    if (maxDate && isAfterDay(day, maxDate)) return true;
    return false;
  };

  const pick = (iso: string) => {
    onValueChange?.(iso);
    setOpen(false);
  };

  const calendar = open && mounted && coords ? (
    <div
      ref={popoverRef}
      role="dialog"
      aria-modal="false"
      aria-label={ariaLabel ? `${ariaLabel} calendar` : 'Calendar'}
      style={{
        position: 'fixed',
        top: coords.top,
        left: coords.left,
        width: POPOVER_WIDTH,
        zIndex: 'var(--jobinn-z-popover)' as React.CSSProperties['zIndex'],
      }}
      className={cn(
        'overflow-hidden rounded-[var(--jobinn-radius-sm)] border border-border bg-surface',
        'shadow-[var(--jobinn-shadow-dropdown)]',
      )}
    >
      <div className="flex items-center gap-1 border-b border-border bg-surface-elevated px-2 py-2">
        <button
          type="button"
          aria-label="Previous month"
          className="flex h-7 w-7 items-center justify-center rounded-[var(--jobinn-radius-sm)] border border-border bg-surface text-fg-muted transition-colors hover:border-border-strong hover:text-fg outline-none"
          onClick={() => setVisibleMonth((m) => addMonths(m, -1))}
        >
          <ChevronLeft className="h-3.5 w-3.5" />
        </button>
        <p className="flex-1 text-center text-xs font-semibold tracking-tight text-fg">
          {monthLabel}
        </p>
        <button
          type="button"
          aria-label="Next month"
          className="flex h-7 w-7 items-center justify-center rounded-[var(--jobinn-radius-sm)] border border-border bg-surface text-fg-muted transition-colors hover:border-border-strong hover:text-fg outline-none"
          onClick={() => setVisibleMonth((m) => addMonths(m, 1))}
        >
          <ChevronRight className="h-3.5 w-3.5" />
        </button>
      </div>

      <div className="px-2.5 pb-2 pt-2.5">
        <div className="mb-1 grid grid-cols-7">
          {WEEKDAYS.map((day) => (
            <div
              key={day}
              className="py-1 text-center font-mono text-[10px] font-medium uppercase tracking-wider text-fg-muted"
            >
              {day}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-0.5">
          {cells.map((day, index) => {
            if (!day) {
              return <div key={`empty-${index}`} className="h-8" />;
            }
            const iso = toDateInputValue(day);
            const isSelected = value?.slice(0, 10) === iso;
            const isToday = todayIso === iso;
            const dayDisabled = isDisabledDay(day);
            return (
              <button
                key={iso}
                type="button"
                disabled={dayDisabled}
                onClick={() => pick(iso)}
                className={cn(
                  'relative flex h-8 items-center justify-center rounded-[var(--jobinn-radius-sm)] text-xs outline-none transition-colors',
                  'disabled:cursor-not-allowed disabled:opacity-30',
                  isSelected
                    ? 'bg-brand font-semibold text-brand-fg'
                    : 'text-fg hover:bg-surface-elevated',
                  !isSelected && isToday && 'font-semibold',
                )}
              >
                {day.getDate()}
                {!isSelected && isToday ? (
                  <span
                    aria-hidden
                    className="absolute bottom-1 left-1/2 h-0.5 w-3 -translate-x-1/2 rounded-full bg-brand"
                  />
                ) : null}
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex items-center justify-between border-t border-border bg-surface-elevated px-2 py-1.5">
        <button
          type="button"
          className="rounded-[var(--jobinn-radius-sm)] px-2 py-1 text-xs font-medium text-fg-secondary transition-colors hover:bg-surface hover:text-fg"
          onClick={() => {
            const today = new Date();
            if (!isDisabledDay(today)) {
              setVisibleMonth(startOfMonth(today));
              pick(todayIso);
            }
          }}
        >
          Today
        </button>
        <button
          type="button"
          className="rounded-[var(--jobinn-radius-sm)] px-2 py-1 text-xs font-medium text-fg-muted transition-colors hover:bg-surface hover:text-fg"
          onClick={() => setOpen(false)}
        >
          Done
        </button>
      </div>
    </div>
  ) : null;

  return (
    <div className={cn('relative w-full', className)}>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        disabled={disabled}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={ariaLabel}
        aria-invalid={invalid || undefined}
        onClick={() => {
          if (!disabled) setOpen((v) => !v);
        }}
        className={cn(
          'flex h-10 w-full items-center justify-between gap-2 px-3.5 text-left text-sm transition-colors',
          controlSurfaceClass,
          open && controlOpenClass,
          invalid &&
            'border-danger focus:border-danger focus-visible:border-danger focus:shadow-[0_0_0_3px_color-mix(in_srgb,var(--jobinn-color-danger)_28%,transparent)]',
          'disabled:cursor-not-allowed disabled:opacity-50',
          selected ? 'text-fg' : 'text-fg-muted',
        )}
      >
        <span className="truncate">
          {selected ? formatDate(toDateInputValue(selected)) : placeholder}
        </span>
        <CalendarIcon
          className={cn('h-4 w-4 shrink-0', open ? 'text-fg' : 'text-fg-muted')}
        />
      </button>

      {mounted ? createPortal(calendar, document.body) : null}
    </div>
  );
}
