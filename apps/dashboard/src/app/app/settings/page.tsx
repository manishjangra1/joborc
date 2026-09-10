import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader } from '@/components/ui/page-header';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { pageCopy } from '@/config/copy';
import { ChevronRight, CreditCard, KeyRound, Settings } from 'lucide-react';

export const metadata: Metadata = {
  title: pageCopy.settings.title,
  description: pageCopy.settings.description,
};

const hubs = [
  {
    href: '/app/settings/api-keys',
    title: 'API keys',
    description: 'Create and revoke SDK credentials.',
    icon: KeyRound,
  },
  {
    href: '/app/settings/billing',
    title: 'Billing',
    description: 'Plan, usage, and invoices.',
    icon: CreditCard,
  },
  {
    href: '/app/organizations',
    title: 'Team & org',
    description: 'Members, roles, and organization profile.',
    icon: Settings,
  },
];

export default function SettingsPage() {
  return (
    <>
      <PageHeader
        title={pageCopy.settings.title}
        description={pageCopy.settings.description}
        breadcrumbs={[
          { label: 'Home', href: '/app' },
          { label: 'Settings' },
        ]}
      />
      <div className="grid gap-3">
        {hubs.map((h) => {
          const Icon = h.icon;
          return (
            <Link key={h.href} href={h.href}>
              <Card className="transition-colors hover:border-border-strong">
                <CardHeader className="flex-row items-center gap-4 space-y-0">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-surface-elevated">
                    <Icon className="h-5 w-5 text-fg" />
                  </div>
                  <div className="flex-1">
                    <CardTitle>{h.title}</CardTitle>
                    <CardDescription>{h.description}</CardDescription>
                  </div>
                  <ChevronRight className="h-4 w-4 text-fg-muted" />
                </CardHeader>
                <CardContent className="hidden" />
              </Card>
            </Link>
          );
        })}
      </div>
    </>
  );
}
