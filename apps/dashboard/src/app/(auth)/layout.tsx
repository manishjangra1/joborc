import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: {
    template: '%s · JobOrc',
    default: 'Authentication · JobOrc',
  },
  description: 'Sign in to JobOrc to manage background jobs and workers.',
  robots: {
    index: false,
    follow: false,
  },
};

export default function AuthRootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
