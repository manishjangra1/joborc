import React from 'react';
import { Icon } from '../icons/Icon.js';

export interface TableColumn<T> {
  id: string;
  header: React.ReactNode;
  cell: (row: T) => React.ReactNode;
  align?: 'start' | 'end';
  sortable?: boolean;
  width?: string;
}

export interface TableProps<T> {
  columns: TableColumn<T>[];
  rows: T[];
  getRowId: (row: T) => string;
  density?: 'comfortable' | 'compact';
  stickyHeader?: boolean;
  sort?: { id: string; direction: 'asc' | 'desc' };
  onSortChange?: (sort: { id: string; direction: 'asc' | 'desc' }) => void;
  selection?: {
    selectedIds: string[];
    onChange: (ids: string[]) => void;
  };
  caption?: string;
  empty?: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
}

export function Table<T>({
  columns,
  rows,
  getRowId,
  density = 'comfortable',
  stickyHeader = false,
  sort,
  onSortChange,
  selection,
  caption,
  empty,
  className,
  style,
}: TableProps<T>) {
  const isCompact = density === 'compact';
  const cellPaddingY = isCompact ? 'var(--jobinn-space-2, 8px)' : 'var(--jobinn-space-3, 12px)';
  const rowMinHeight = isCompact ? '36px' : '48px';

  const allSelected =
    rows.length > 0 &&
    selection &&
    rows.every((r) => selection.selectedIds.includes(getRowId(r)));

  const handleSelectAll = () => {
    if (!selection) return;
    if (allSelected) {
      selection.onChange([]);
    } else {
      selection.onChange(rows.map(getRowId));
    }
  };

  const handleRowSelect = (id: string) => {
    if (!selection) return;
    if (selection.selectedIds.includes(id)) {
      selection.onChange(selection.selectedIds.filter((item) => item !== id));
    } else {
      selection.onChange([...selection.selectedIds, id]);
    }
  };

  return (
    <div
      style={{
        width: '100%',
        overflowX: 'auto',
        border: '1px solid var(--jobinn-color-border)',
        borderRadius: 'var(--jobinn-radius-md, 8px)',
        backgroundColor: 'var(--jobinn-color-bg)',
      }}
    >
      <table
        className={className}
        style={{
          width: '100%',
          borderCollapse: 'collapse',
          fontFamily: 'var(--jobinn-font-sans)',
          fontSize: 'var(--jobinn-text-body-sm-font-size, 0.875rem)',
          color: 'var(--jobinn-color-fg)',
          textAlign: 'left',
          ...style,
        }}
      >
        {caption && <caption style={{ textAlign: 'left', padding: '8px', color: 'var(--jobinn-color-fg-muted)' }}>{caption}</caption>}
        <thead
          style={{
            backgroundColor: 'var(--jobinn-color-bg-subtle)',
            borderBottom: '1px solid var(--jobinn-color-border)',
            position: stickyHeader ? 'sticky' : undefined,
            top: stickyHeader ? 0 : undefined,
            zIndex: stickyHeader ? 'var(--jobinn-z-sticky, 1100)' : undefined,
          }}
        >
          <tr>
            {selection && (
              <th
                style={{
                  width: '40px',
                  padding: `${cellPaddingY} var(--jobinn-space-3, 12px)`,
                  textAlign: 'center',
                }}
              >
                <input
                  type="checkbox"
                  aria-label="Select all rows"
                  checked={!!allSelected}
                  onChange={handleSelectAll}
                  style={{ accentColor: 'var(--jobinn-color-accent)', cursor: 'pointer' }}
                />
              </th>
            )}
            {columns.map((col) => {
              const isSorted = sort?.id === col.id;
              const ariaSort = isSorted
                ? sort.direction === 'asc'
                  ? 'ascending'
                  : 'descending'
                : undefined;

              return (
                <th
                  key={col.id}
                  aria-sort={ariaSort}
                  style={{
                    padding: `${cellPaddingY} var(--jobinn-space-4, 16px)`,
                    textAlign: col.align === 'end' ? 'right' : 'left',
                    width: col.width,
                    fontWeight: '600',
                    color: 'var(--jobinn-color-fg-muted)',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {col.sortable ? (
                    <button
                      type="button"
                      onClick={() => {
                        if (!onSortChange) return;
                        const nextDir = isSorted && sort.direction === 'asc' ? 'desc' : 'asc';
                        onSortChange({ id: col.id, direction: nextDir });
                      }}
                      style={{
                        background: 'none',
                        border: 'none',
                        padding: 0,
                        font: 'inherit',
                        color: 'inherit',
                        fontWeight: 'inherit',
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px',
                      }}
                    >
                      {col.header}
                      {isSorted && (
                        <Icon
                          name={sort.direction === 'asc' ? 'chevron-down' : 'chevron-down'}
                          size="xs"
                          style={{
                            transform: sort.direction === 'asc' ? 'rotate(180deg)' : 'none',
                          }}
                        />
                      )}
                    </button>
                  ) : (
                    col.header
                  )}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <tr>
              <td
                colSpan={columns.length + (selection ? 1 : 0)}
                style={{
                  padding: 'var(--jobinn-space-8, 32px)',
                  textAlign: 'center',
                }}
              >
                {empty || (
                  <span style={{ color: 'var(--jobinn-color-fg-muted)' }}>
                    No records found.
                  </span>
                )}
              </td>
            </tr>
          ) : (
            rows.map((row) => {
              const id = getRowId(row);
              const isSelected = selection?.selectedIds.includes(id);

              return (
                <tr
                  key={id}
                  style={{
                    height: rowMinHeight,
                    borderBottom: '1px solid var(--jobinn-color-border)',
                    backgroundColor: isSelected
                      ? 'var(--jobinn-color-accent-muted)'
                      : 'transparent',
                    transition: 'background-color var(--jobinn-motion-duration-fast)',
                  }}
                >
                  {selection && (
                    <td
                      style={{
                        padding: `${cellPaddingY} var(--jobinn-space-3, 12px)`,
                        textAlign: 'center',
                      }}
                    >
                      <input
                        type="checkbox"
                        aria-label={`Select row ${id}`}
                        checked={isSelected}
                        onChange={() => handleRowSelect(id)}
                        style={{ accentColor: 'var(--jobinn-color-accent)', cursor: 'pointer' }}
                      />
                    </td>
                  )}
                  {columns.map((col) => (
                    <td
                      key={col.id}
                      style={{
                        padding: `${cellPaddingY} var(--jobinn-space-4, 16px)`,
                        textAlign: col.align === 'end' ? 'right' : 'left',
                        fontVariantNumeric: col.align === 'end' ? 'tabular-nums' : undefined,
                        fontFeatureSettings: col.align === 'end' ? 'var(--jobinn-font-feature-tabular)' : undefined,
                      }}
                    >
                      {col.cell(row)}
                    </td>
                  ))}
                </tr>
              );
            })
          )}
        </tbody>
      </table>
    </div>
  );
}
