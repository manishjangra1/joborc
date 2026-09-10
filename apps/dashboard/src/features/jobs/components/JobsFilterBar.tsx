import React from 'react';
import { Select, Input, Button } from '@jobinn/ui';
import type { JobsFilterState } from '../view-models/jobsVM.js';

export interface JobsFilterBarProps {
  filters: JobsFilterState;
  onFilterChange: (filters: JobsFilterState) => void;
  className?: string;
}

const STATUS_OPTIONS = [
  { value: 'all', label: 'All Statuses' },
  { value: 'pending', label: 'Pending' },
  { value: 'queued', label: 'Queued' },
  { value: 'running', label: 'Running' },
  { value: 'completed', label: 'Completed' },
  { value: 'failed', label: 'Failed' },
  { value: 'cancelled', label: 'Cancelled' },
  { value: 'exhausted', label: 'Exhausted' },
];

export const JobsFilterBar: React.FC<JobsFilterBarProps> = ({
  filters,
  onFilterChange,
  className,
}) => {
  return (
    <div
      className={className}
      style={{
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        gap: 'var(--jobinn-space-3, 12px)',
        padding: 'var(--jobinn-space-3, 12px)',
        backgroundColor: 'var(--jobinn-color-bg-subtle)',
        borderRadius: 'var(--jobinn-radius-md, 8px)',
        border: '1px solid var(--jobinn-color-border)',
      }}
    >
      <div style={{ minWidth: '160px' }}>
        <Select
          id="jobs-status-filter"
          aria-label="Filter by Status"
          value={filters.status || 'all'}
          onChange={(e) => onFilterChange({ ...filters, status: e.target.value as JobsFilterState['status'] })}
          selectSize="sm"
        >
          {STATUS_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </Select>
      </div>

      <div style={{ flex: 1, minWidth: '200px' }}>
        <Input
          id="jobs-search-filter"
          placeholder="Filter by queue or type..."
          value={filters.search || ''}
          onChange={(e) => onFilterChange({ ...filters, search: e.target.value })}
          inputSize="sm"
        />
      </div>

      {(filters.status !== 'all' || filters.search) && (
        <Button
          variant="ghost"
          size="sm"
          onClick={() => onFilterChange({ status: 'all', search: '', queue: '' })}
        >
          Reset Filters
        </Button>
      )}
    </div>
  );
};
