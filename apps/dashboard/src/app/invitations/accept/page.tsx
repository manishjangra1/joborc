import type { Metadata } from 'next';
import { AcceptInvitationPageClient } from '@/features/auth/components/accept-invitation-page';

export const metadata: Metadata = {
  title: 'Accept invitation',
  description: 'Accept a JobOrc organization invitation.',
  robots: { index: false, follow: false },
};

export default function AcceptInvitationPage() {
  return <AcceptInvitationPageClient />;
}
