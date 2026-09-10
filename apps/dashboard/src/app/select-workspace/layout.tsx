import React from 'react';
import type { Metadata } from 'next';
import { TenantProvider } from '@/components/providers/tenant-provider';

export const metadata: Metadata = {
  title: 'Select Workspace · Jobinn',
  description: 'Select an organization and project to launch into the Jobinn Platform Console.',
};

export default function SelectWorkspaceLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <TenantProvider>{children}</TenantProvider>;
}
