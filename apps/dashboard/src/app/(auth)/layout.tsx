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
    <div className="min-h-screen w-full bg-[#F7F7F4] dark:bg-[#0E0F11]">
      {children}
    </div>
  );
}

