import Link from 'next/link';

export function MarketingFooter() {
  return (
    <footer className="border-t border-border bg-surface px-6 py-10 sm:px-10">
      <div className="mx-auto flex max-w-5xl flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-fg-secondary">
          © {new Date().getFullYear()} Jobinn. Job queues you can see.
        </p>
        <div className="flex gap-4 text-sm text-fg-secondary">
          <Link href="/login" className="hover:text-fg">
            Sign in
          </Link>
          <Link href="/signup" className="hover:text-fg">
            Sign up
          </Link>
          <a href="https://github.com/jobinn/jobinn" className="hover:text-fg">
            Docs
          </a>
        </div>
      </div>
    </footer>
  );
}
