import type { Metadata } from 'next';
import { ResetPasswordPageClient } from '@/features/auth/components/reset-password-page';

export const metadata: Metadata = {
  title: 'Reset password',
  description: 'Choose a new password for your JobOrc account.',
  robots: { index: false, follow: false },
};

export default function ResetPasswordPage() {
  return <ResetPasswordPageClient />;
}
