import type { Metadata } from 'next';
import { ForgotPasswordPageClient } from '@/features/auth/components/forgot-password-page';

export const metadata: Metadata = {
  title: 'Forgot password',
  description: 'Reset your JobOrc account password.',
  robots: { index: false, follow: false },
};

export default function ForgotPasswordPage() {
  return <ForgotPasswordPageClient />;
}
