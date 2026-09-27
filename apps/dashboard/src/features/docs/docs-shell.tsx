'use client';

import { useEffect, useId, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, X } from 'lucide-react';
import { PUBLIC_DOCS_NAV } from '@/config/public-docs';
import { PUBLIC_ROUTES } from '@/config/public-routes';
import { PublicSection } from '@/features/landing/components/public-section';
import { SectionEyebrow } from '@/features/landing/components/section-eyebrow';
import { cn } from '@/lib/utils';

function DocsNavLinks({
  activeHref,
  onNavigate,
}: {
  activeHref: string;
  onNavigate?: () => void;
}) {
  return (
    <ul className="space-y-0.5">
      {PUBLIC_DOCS_NAV.map((item) => {
        const active = activeHref === item.href;
        return (
          <li key={item.href}>
            <Link
              href={item.href}
              onClick={onNavigate}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'block border-l-2 px-3 py-2 text-xs font-mono transition-colors duration-[var(--joborc-motion-duration-fast)]',
                active
                  ? 'border-brand bg-surface-elevated font-semibold text-fg'
                  : 'border-transparent text-fg-secondary hover:border-border hover:text-fg',
              )}
            >
              {item.title}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

function findActiveMeta(activeHref: string) {
  return PUBLIC_DOCS_NAV.find((item) => item.href === activeHref);
}

function findAdjacent(activeHref: string) {
  const index = PUBLIC_DOCS_NAV.findIndex((item) => item.href === activeHref);
  return {
    prev: index > 0 ? PUBLIC_DOCS_NAV[index - 1] : null,
    next: index >= 0 && index < PUBLIC_DOCS_NAV.length - 1 ? PUBLIC_DOCS_NAV[index + 1] : null,
  };
}

export function DocsShell({
  activeHref,
  children,
  title,
  description,
}: {
  activeHref: string;
  children: React.ReactNode;
  title?: string;
  description?: string;
}) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const navId = useId();
  const meta = findActiveMeta(activeHref);
  const { prev, next } = findAdjacent(activeHref);
  const pageTitle = title ?? meta?.title ?? 'Documentation';
  const pageDescription = description ?? meta?.description;

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  return (
    <PublicSection className="border-b border-border py-10 sm:py-14" bleed>
      <div className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-8">
        <div className="mb-8 max-w-2xl space-y-2">
          <SectionEyebrow>Documentation</SectionEyebrow>
          {activeHref === PUBLIC_ROUTES.docs ? (
            <>
              <h1 className="font-sans text-2xl font-bold tracking-[-0.03em] text-fg sm:text-3xl">
                {pageTitle}
              </h1>
              {pageDescription ? (
                <p className="text-sm text-fg-secondary sm:text-base">{pageDescription}</p>
              ) : null}
            </>
          ) : (
            <>
              <h1 className="sr-only">{pageTitle}</h1>
              <nav aria-label="Breadcrumb" className="font-mono text-xs text-fg-muted">
                <ol className="flex flex-wrap items-center gap-1.5">
                  <li>
                    <Link href={PUBLIC_ROUTES.docs} className="hover:text-fg">
                      Docs
                    </Link>
                  </li>
                  <li aria-hidden="true">/</li>
                  <li className="text-fg" aria-current="page">
                    {pageTitle}
                  </li>
                </ol>
              </nav>
            </>
          )}
        </div>

        <div className="mb-4 lg:hidden">
          <button
            type="button"
            onClick={() => setMobileOpen((o) => !o)}
            className="inline-flex min-h-11 w-full items-center justify-between border border-border bg-surface px-3 font-mono text-xs text-fg"
            aria-expanded={mobileOpen}
            aria-controls={navId}
          >
            <span>Browse docs</span>
            {mobileOpen ? (
              <X className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Menu className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
          {mobileOpen ? (
            <nav
              id={navId}
              aria-label="Docs"
              className="mt-2 border border-border bg-surface p-2"
            >
              <DocsNavLinks activeHref={activeHref} onNavigate={() => setMobileOpen(false)} />
            </nav>
          ) : null}
        </div>

        <div className="grid gap-8 lg:grid-cols-[200px_minmax(0,1fr)] lg:gap-10">
          <aside className="hidden lg:sticky lg:top-20 lg:block lg:self-start">
            <p className="mb-3 font-mono text-[10px] font-semibold uppercase tracking-wider text-fg-muted">
              Guides
            </p>
            <nav aria-label="Docs">
              <DocsNavLinks activeHref={activeHref} />
            </nav>
            <Link
              href={PUBLIC_ROUTES.docsQuickstart}
              className="mt-6 inline-flex font-mono text-xs text-brand transition-colors hover:text-brand-hover"
            >
              Quickstart →
            </Link>
          </aside>

          <div className="min-w-0">
            <article className="border border-border bg-surface p-5 sm:p-8">{children}</article>

            <nav
              aria-label="Docs pagination"
              className="mt-6 grid grid-cols-1 gap-3 border-t border-border pt-6 sm:grid-cols-2"
            >
              {prev ? (
                <Link
                  href={prev.href}
                  className="border border-border bg-surface px-4 py-3 transition-colors hover:bg-surface-elevated"
                >
                  <p className="font-mono text-[10px] uppercase tracking-wider text-fg-muted">
                    Previous
                  </p>
                  <p className="mt-1 text-sm font-medium text-fg">{prev.title}</p>
                </Link>
              ) : (
                <span />
              )}
              {next ? (
                <Link
                  href={next.href}
                  className="border border-border bg-surface px-4 py-3 text-right transition-colors hover:bg-surface-elevated sm:justify-self-end sm:text-right"
                >
                  <p className="font-mono text-[10px] uppercase tracking-wider text-fg-muted">
                    Next
                  </p>
                  <p className="mt-1 text-sm font-medium text-fg">{next.title}</p>
                </Link>
              ) : null}
            </nav>
          </div>
        </div>
      </div>
    </PublicSection>
  );
}
