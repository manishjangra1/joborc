import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Authentication | JobOrc',
  description: 'Enterprise asynchronous background job orchestration platform.',
  robots: {
    index: false,
    follow: false,
  },
};

export default function RootAuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="h-screen w-full bg-bg text-fg overflow-hidden flex flex-col antialiased">
      {children}
    </div>
  );
}
