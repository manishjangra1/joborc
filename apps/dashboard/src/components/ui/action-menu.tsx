'use client';

import * as React from 'react';
import { createPortal } from 'react-dom';
import { cn } from '@/lib/utils';

const MENU_GAP = 6;
const VIEWPORT_PAD = 8;
const DEFAULT_WIDTH = 192;
const ESTIMATED_ITEM_HEIGHT = 36;

export interface ActionMenuItem {
  id: string;
  label: string;
  icon?: React.ReactNode;
  danger?: boolean;
  disabled?: boolean;
  separatorBefore?: boolean;
  onSelect: () => void;
}

export interface ActionMenuProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  trigger: React.ReactNode;
  items: ActionMenuItem[];
  align?: 'start' | 'end';
  width?: number;
  className?: string;
  'aria-label'?: string;
}

type MenuCoords = { top: number; left: number };

function placeMenu(
  trigger: DOMRect,
  menuWidth: number,
  menuHeight: number,
  align: 'start' | 'end',
): MenuCoords {
  const spaceBelow = window.innerHeight - trigger.bottom - MENU_GAP - VIEWPORT_PAD;
  const spaceAbove = trigger.top - MENU_GAP - VIEWPORT_PAD;
  const placeAbove = spaceBelow < menuHeight && spaceAbove > spaceBelow;

  let top = placeAbove
    ? trigger.top - MENU_GAP - menuHeight
    : trigger.bottom + MENU_GAP;

  top = Math.max(
    VIEWPORT_PAD,
    Math.min(top, window.innerHeight - menuHeight - VIEWPORT_PAD),
  );

  let left = align === 'end' ? trigger.right - menuWidth : trigger.left;
  left = Math.max(
    VIEWPORT_PAD,
    Math.min(left, window.innerWidth - menuWidth - VIEWPORT_PAD),
  );

  return { top, left };
}

/**
 * Portaled action menu — escapes overflow clipping from tables/cards
 * (same positioning approach as DateField).
 */
export function ActionMenu({
  open,
  onOpenChange,
  trigger,
  items,
  align = 'end',
  width = DEFAULT_WIDTH,
  className,
  'aria-label': ariaLabel,
}: ActionMenuProps) {
  const [mounted, setMounted] = React.useState(false);
  const [coords, setCoords] = React.useState<MenuCoords | null>(null);
  const triggerWrapRef = React.useRef<HTMLSpanElement>(null);
  const menuRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    setMounted(true);
  }, []);

  const updatePosition = React.useCallback(() => {
    const wrap = triggerWrapRef.current;
    if (!wrap) return;
    const triggerEl = wrap.firstElementChild ?? wrap;
    const rect = triggerEl.getBoundingClientRect();
    const measured =
      menuRef.current?.offsetHeight ??
      items.length * ESTIMATED_ITEM_HEIGHT + 8;
    setCoords(placeMenu(rect, width, measured, align));
  }, [align, items.length, width]);

  React.useLayoutEffect(() => {
    if (!open) {
      setCoords(null);
      return;
    }
    updatePosition();
    const frame = requestAnimationFrame(updatePosition);
    return () => cancelAnimationFrame(frame);
  }, [open, updatePosition]);

  React.useEffect(() => {
    if (!open) return;

    function onPointerDown(event: MouseEvent) {
      const target = event.target as Node;
      if (triggerWrapRef.current?.contains(target)) return;
      if (menuRef.current?.contains(target)) return;
      onOpenChange(false);
    }

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') onOpenChange(false);
    }

    function onReposition() {
      updatePosition();
    }

    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    window.addEventListener('resize', onReposition);
    window.addEventListener('scroll', onReposition, true);

    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('resize', onReposition);
      window.removeEventListener('scroll', onReposition, true);
    };
  }, [open, onOpenChange, updatePosition]);

  const menu =
    open && coords ? (
      <div
        ref={menuRef}
        role="menu"
        aria-label={ariaLabel}
        className={cn(
          'rounded-[var(--joborc-radius-sm)] border border-border bg-surface py-1 text-left text-xs shadow-[var(--joborc-shadow-dropdown)] animate-in fade-in-50 zoom-in-95 duration-100',
          className,
        )}
        style={{
          position: 'fixed',
          top: coords.top,
          left: coords.left,
          width,
          zIndex: 'var(--joborc-z-popover)' as React.CSSProperties['zIndex'],
        }}
      >
        {items.map((item) => (
          <React.Fragment key={item.id}>
            {item.separatorBefore ? (
              <div className="my-1 border-t border-border" role="separator" />
            ) : null}
            <button
              type="button"
              role="menuitem"
              disabled={item.disabled}
              className={cn(
                'flex w-full items-center gap-2 px-3 py-2 transition-colors disabled:opacity-50',
                item.danger
                  ? 'text-danger hover:bg-danger/10'
                  : 'text-fg hover:bg-surface-elevated',
              )}
              onClick={() => {
                if (item.disabled) return;
                onOpenChange(false);
                item.onSelect();
              }}
            >
              {item.icon}
              {item.label}
            </button>
          </React.Fragment>
        ))}
      </div>
    ) : null;

  return (
    <>
      <span
        ref={triggerWrapRef}
        className="inline-flex"
        onClick={() => onOpenChange(!open)}
      >
        {trigger}
      </span>
      {mounted && menu ? createPortal(menu, document.body) : null}
    </>
  );
}
