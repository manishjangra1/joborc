import type { Metadata } from 'next';
import { MagicLinkPageClient } from '@/features/auth/components/magic-link-page';

export const metadata: Metadata = {
  title: 'Magic link',
  description: 'Complete passwordless sign-in to JobOrc.',
  robots: { index: false, follow: false },
};

export default function MagicLinkPage() {
  return <MagicLinkPageClient />;
}
