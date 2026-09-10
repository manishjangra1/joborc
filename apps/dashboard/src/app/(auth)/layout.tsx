import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Jobinn | Authentication',
  description: 'Enterprise asynchronous background job orchestration platform.',
};

export default function RootAuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="h-screen w-full bg-bg text-fg overflow-hidden">
      {children}
    </div>
  );
}

