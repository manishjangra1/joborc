import Link from 'next/link';
import { LogoMark } from '@/components/ui/logo';

export function MarketingHeader() {
  return (
    <header className="absolute inset-x-0 top-0 z-20 flex h-16 items-center justify-between px-6 sm:px-10">
      <Link href="/" className="flex items-center gap-2.5 text-base font-semibold tracking-tight text-fg">
        <LogoMark size={24} />
        <span>Jobinn</span>
      </Link>
      <div className="flex items-center gap-2">
        <Link
          href="/login"
          className="inline-flex h-10 items-center rounded-lg px-4 text-sm font-medium text-fg hover:bg-surface-elevated"
        >
          Sign in
        </Link>
        <Link
          href="/signup"
          className="inline-flex h-10 items-center rounded-lg bg-fg px-4 text-sm font-medium text-surface hover:opacity-90"
        >
          Get started
        </Link>
      </div>
    </header>
  );
}
