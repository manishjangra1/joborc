import Link from 'next/link';
import { LANDING_CONFIG } from '@/config/landing';
import { PUBLIC_ROUTES, PUBLIC_EXTERNAL } from '@/config/public-routes';
import { PUBLIC_STATUS, statusDotClass, statusLabel } from '@/config/public-status';
import { LogoMark } from '@/components/ui/logo';
import { ArrowUpRight } from 'lucide-react';
import { PublicContainer } from './public-container';

export function LandingFooter() {
  const { footer, brand } = LANDING_CONFIG;
  const overall = PUBLIC_STATUS.overall;

  return (
    <footer className="border-t border-border bg-bg pb-10 pt-12 text-fg">
      <PublicContainer>
        <div className="grid grid-cols-2 gap-x-6 gap-y-10 border-b border-border pb-10 sm:grid-cols-3 lg:grid-cols-5">
          <div className="col-span-2 space-y-3 sm:col-span-3 lg:col-span-1">
            <Link
              href={PUBLIC_ROUTES.home}
              className="group inline-flex min-h-11 items-center gap-2.5"
            >
              <LogoMark size={26} />
              <span className="text-[15px] font-bold tracking-tight text-fg">
                {brand.name}
              </span>
            </Link>
            <p className="max-w-xs font-sans text-sm leading-relaxed text-fg-secondary">
              {footer.tagline}
            </p>
          </div>

          {footer.columns.map((col) => (
            <div key={col.title} className="space-y-3">
              <h2 className="text-[11px] font-mono font-semibold uppercase tracking-wider text-fg">
                {col.title}
              </h2>
              <ul className="space-y-0.5 font-mono text-xs">
                {col.links.map((link) => (
                  <li key={link.label}>
                    {link.href.startsWith('http') ? (
                      <a
                        href={link.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-10 items-center gap-0.5 text-fg-secondary transition-colors hover:text-fg"
                      >
                        {link.label}
                        <ArrowUpRight className="h-3 w-3 opacity-50" aria-hidden="true" />
                      </a>
                    ) : (
                      <Link
                        href={link.href}
                        className="inline-flex min-h-10 items-center text-fg-secondary transition-colors hover:text-fg"
                      >
                        {link.label}
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="flex flex-col items-center justify-between gap-3 pt-6 text-center font-mono text-xs text-fg-muted sm:flex-row sm:text-left">
          <p>
            © {new Date().getFullYear()} {brand.name}. All rights reserved.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-4 sm:justify-end">
            <a
              href={PUBLIC_EXTERNAL.supportEmail}
              className="min-h-10 inline-flex items-center transition-colors hover:text-fg"
            >
              {PUBLIC_EXTERNAL.supportEmailAddress}
            </a>
            <Link
              href={PUBLIC_ROUTES.status}
              className="inline-flex min-h-10 items-center gap-2 transition-colors hover:text-fg"
            >
              <span
                className={`inline-block h-1.5 w-1.5 rounded-full ${statusDotClass(overall)}`}
                aria-hidden="true"
              />
              <span>{statusLabel(overall)}</span>
            </Link>
          </div>
        </div>
      </PublicContainer>
    </footer>
  );
}
