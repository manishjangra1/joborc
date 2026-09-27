import type { Metadata } from 'next';
import { VerifyEmailPageClient } from '@/features/auth/components/verify-email-page';

export const metadata: Metadata = {
  title: 'Verify email',
  description: 'Verify your JobOrc account email address.',
  robots: { index: false, follow: false },
};

export default function VerifyEmailPage() {
  return <VerifyEmailPageClient />;
}
