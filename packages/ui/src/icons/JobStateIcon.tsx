import React from 'react';
import type { JobStatus } from '@jobinn/tokens';
import { Icon, IconSizeToken } from './Icon.js';
import type { JobinnIconName } from './registry.js';

export interface JobStateIconProps {
  status: JobStatus;
  size?: IconSizeToken;
  decorative?: boolean;
}

const statusIconMap: Record<JobStatus, { name: JobinnIconName; label: string }> = {
  queued: { name: 'clock', label: 'Queued' },
  running: { name: 'refresh', label: 'Running' },
  succeeded: { name: 'check', label: 'Succeeded' },
  failed: { name: 'alert', label: 'Failed' },
  retrying: { name: 'refresh', label: 'Retrying' },
  cancelled: { name: 'ban', label: 'Cancelled' },
};

export const JobStateIcon: React.FC<JobStateIconProps> = ({
  status,
  size = 'sm',
  decorative = true,
}) => {
  const { name, label } = statusIconMap[status] || { name: 'clock', label: status };

  return (
    <Icon
      name={name}
      size={size}
      decorative={decorative}
      label={decorative ? undefined : label}
    />
  );
};
