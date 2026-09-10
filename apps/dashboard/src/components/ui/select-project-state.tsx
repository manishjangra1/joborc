'use client';

import { FolderGit2 } from 'lucide-react';
import { EmptyState } from '@/components/ui/empty-state';

export function SelectProjectState() {
  return (
    <EmptyState
      icon={<FolderGit2 className="h-8 w-8" />}
      title="Select a project"
      description="Choose a project from the top bar to load live data for this page."
    />
  );
}
