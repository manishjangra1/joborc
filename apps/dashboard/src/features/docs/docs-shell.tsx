import Link from 'next/link';
import { PUBLIC_DOCS_NAV } from '@/config/public-docs';
import { SectionBackground } from '@/features/landing/components/section-background';
import { cn } from '@/lib/utils';

export function DocsShell({
  activeHref,
  children,
}: {
  activeHref: string;
  children: React.ReactNode;
}) {
  return (
    <SectionBackground className="py-10 sm:py-14 border-b border-border">
      <div className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-8">
        <div className="mb-8 space-y-2 max-w-3xl">
          <p className="text-[11px] font-mono uppercase tracking-widest text-brand">Documentation</p>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-fg">
            Build background jobs with JobOrc
          </h1>
          <p className="text-sm text-fg-secondary">
            Plain-language guides for integrating the platform — not internal engineering specs.
          </p>
        </div>

        <div className="grid gap-8 lg:grid-cols-[220px_minmax(0,1fr)]">
          <aside className="lg:sticky lg:top-24 lg:self-start">
            <nav aria-label="Docs" className="space-y-0.5 rounded border border-border bg-surface p-2">
              {PUBLIC_DOCS_NAV.map((item) => {
                const active = activeHref === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={cn(
                      'block rounded px-2.5 py-2 text-xs font-mono transition-colors',
                      active
                        ? 'bg-brand/15 text-fg font-semibold border border-brand/30'
                        : 'text-fg-secondary hover:text-fg hover:bg-surface-elevated'
                    )}
                  >
                    {item.title}
                  </Link>
                );
              })}
            </nav>
          </aside>
          <article className="min-w-0 rounded border border-border bg-surface p-5 sm:p-8">
            {children}
          </article>
        </div>
      </div>
    </SectionBackground>
  );
}
