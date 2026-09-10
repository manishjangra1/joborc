import React from 'react';
import { Button } from '../primitives/Button.js';

export interface PaginationProps {
  hasNext: boolean;
  hasPrev: boolean;
  onNext: () => void;
  onPrev: () => void;
  loading?: boolean;
  totalCount?: number;
  className?: string;
  style?: React.CSSProperties;
}

export const Pagination: React.FC<PaginationProps> = ({
  hasNext,
  hasPrev,
  onNext,
  onPrev,
  loading = false,
  totalCount,
  className,
  style,
}) => {
  return (
    <div
      className={className}
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: 'var(--jobinn-space-3, 12px) var(--jobinn-space-4, 16px)',
        borderTop: '1px solid var(--jobinn-color-border)',
        fontFamily: 'var(--jobinn-font-sans)',
        fontSize: 'var(--jobinn-text-body-sm-font-size, 0.875rem)',
        color: 'var(--jobinn-color-fg-muted)',
        ...style,
      }}
    >
      <div>
        {typeof totalCount === 'number' && (
          <span style={{ fontVariantNumeric: 'tabular-nums' }}>
            Total: <strong>{totalCount}</strong>
          </span>
        )}
      </div>
      <div style={{ display: 'flex', gap: 'var(--jobinn-space-2, 8px)' }}>
        <Button
          variant="secondary"
          size="sm"
          icon="chevron-left"
          disabled={!hasPrev || loading}
          onClick={onPrev}
        >
          Previous
        </Button>
        <Button
          variant="secondary"
          size="sm"
          icon="chevron-right"
          iconPosition="end"
          disabled={!hasNext || loading}
          onClick={onNext}
        >
          Next
        </Button>
      </div>
    </div>
  );
};
