import React from 'react';
import { MarketingShell } from '@/features/landing/components/marketing-shell';

export default function MarketingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <MarketingShell>{children}</MarketingShell>;
}
