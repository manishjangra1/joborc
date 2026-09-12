'use client';

import * as React from 'react';
import { Check, ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';
import { controlOpenClass, controlSurfaceClass } from '@/components/ui/control-styles';

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface SelectProps {
  options: SelectOption[];
  value?: string;
  onValueChange?: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  invalid?: boolean;
  size?: 'sm' | 'md';
  className?: string;
  id?: string;
  'aria-label'?: string;
}

export function Select({
  options,
  value,
  onValueChange,
  placeholder = 'Select…',
  disabled = false,
  invalid = false,
  size = 'md',
  className,
  id,
  'aria-label': ariaLabel,
}: SelectProps) {
  const [open, setOpen] = React.useState(false);
  const rootRef = React.useRef<HTMLDivElement>(null);
  const listRef = React.useRef<HTMLUListElement>(null);
  const selected = options.find((o) => o.value === value);

  React.useEffect(() => {
    if (!open) return;
    function onPointerDown(event: MouseEvent) {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setOpen(false);
    }
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const enabledOptions = options.filter((o) => !o.disabled);

  const moveSelection = (direction: 1 | -1) => {
    if (enabledOptions.length === 0) return;
    const currentIndex = enabledOptions.findIndex((o) => o.value === value);
    const nextIndex =
      currentIndex < 0
        ? direction === 1
          ? 0
          : enabledOptions.length - 1
        : (currentIndex + direction + enabledOptions.length) % enabledOptions.length;
    onValueChange?.(enabledOptions[nextIndex]!.value);
  };

  const isSm = size === 'sm';

  return (
    <div ref={rootRef} className={cn('relative inline-block', className)}>
      <button
        id={id}
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={ariaLabel}
        aria-invalid={invalid || undefined}
        onClick={() => {
          if (!disabled) setOpen((v) => !v);
        }}
        onKeyDown={(event) => {
          if (disabled) return;
          if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            event.preventDefault();
            if (!open) setOpen(true);
            else moveSelection(event.key === 'ArrowDown' ? 1 : -1);
          }
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            setOpen((v) => !v);
          }
        }}
        className={cn(
          'flex w-full items-center justify-between gap-2 text-left transition-colors cursor-pointer select-none',
          isSm ? 'h-8 px-2.5 text-xs font-mono' : 'h-10 px-3.5 text-sm',
          controlSurfaceClass,
          open && controlOpenClass,
          invalid &&
            'border-danger focus:border-danger focus-visible:border-danger focus:shadow-[0_0_0_3px_color-mix(in_srgb,var(--jobinn-color-danger)_28%,transparent)]',
          'disabled:cursor-not-allowed disabled:opacity-50',
          selected ? 'text-fg font-medium' : 'text-fg-muted',
        )}
      >
        <span className="truncate">{selected?.label ?? placeholder}</span>
        <ChevronDown
          className={cn(
            'shrink-0 text-fg-muted transition-transform',
            isSm ? 'h-3.5 w-3.5' : 'h-4 w-4',
            open && 'rotate-180 text-fg',
          )}
        />
      </button>

      {open ? (
        <ul
          ref={listRef}
          role="listbox"
          aria-activedescendant={value ? `select-option-${value}` : undefined}
          className={cn(
            'absolute left-0 right-0 w-full z-50 mt-1 max-h-60 overflow-auto rounded-[var(--jobinn-radius-sm)] border border-border bg-surface py-1 shadow-[var(--jobinn-shadow-dropdown)]',
            isSm ? 'text-xs font-mono' : 'text-sm',
          )}
        >
          {options.map((option) => {
            const isSelected = option.value === value;
            return (
              <li key={option.value} role="presentation">
                <button
                  id={`select-option-${option.value}`}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  disabled={option.disabled}
                  onClick={() => {
                    if (option.disabled) return;
                    onValueChange?.(option.value);
                    setOpen(false);
                  }}
                  className={cn(
                    'flex w-full items-center gap-2 px-2.5 text-left transition-colors cursor-pointer',
                    isSm ? 'py-1.5 text-xs' : 'py-2 text-sm',
                    'disabled:cursor-not-allowed disabled:opacity-50',
                    isSelected
                      ? 'bg-surface-elevated font-medium text-fg'
                      : 'text-fg-secondary hover:bg-surface-elevated hover:text-fg',
                  )}
                >
                  <Check
                    className={cn(
                      'shrink-0',
                      isSm ? 'h-3 w-3' : 'h-3.5 w-3.5',
                      isSelected ? 'text-brand opacity-100' : 'opacity-0',
                    )}
                  />
                  <span className="truncate flex-1">{option.label}</span>
                </button>
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}
