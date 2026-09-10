import React from 'react';
import { Select } from '@jobinn/ui';
import { getSession, switchProject } from '../lib/session.js';

export interface ProjectSwitcherProps {
  currentProjectId?: string;
  onProjectChange?: (projectId: string) => void;
  className?: string;
}

export const ProjectSwitcher: React.FC<ProjectSwitcherProps> = ({
  currentProjectId,
  onProjectChange,
  className,
}) => {
  const session = getSession();
  const selected = currentProjectId || session.project.id;

  const handleChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newId = e.target.value;
    switchProject(newId);
    if (onProjectChange) {
      onProjectChange(newId);
    }
  };

  return (
    <div
      className={className}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 'var(--jobinn-space-2, 8px)',
        minWidth: '180px',
      }}
    >
      <Select
        id="project-switcher"
        aria-label="Select Project"
        value={selected}
        onChange={handleChange}
        selectSize="sm"
      >
        {session.availableProjects.map((p) => (
          <option key={p.id} value={p.id}>
            {p.name}
          </option>
        ))}
      </Select>
    </div>
  );
};
