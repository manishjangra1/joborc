'use client';

import React from 'react';
import Link from 'next/link';
import { LANDING_CONFIG } from '@/config/landing';
import { PUBLIC_STATUS, statusDotClass, statusLabel } from '@/config/public-status';
import { LogoMark } from '@/components/ui/logo';
import { ArrowUpRight } from 'lucide-react';

export function LandingFooter() {
  const { footer } = LANDING_CONFIG;
  const overall = PUBLIC_STATUS.overall;

  return (
    <footer className="bg-bg pb-10 pt-8 text-fg">
      <div className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 gap-x-6 gap-y-8 border-b border-border pb-10 sm:grid-cols-3 sm:gap-8 lg:grid-cols-4">
          <div className="col-span-2 space-y-3 sm:col-span-3 lg:col-span-1">
            <Link href="/" className="group flex min-h-11 items-center gap-2.5">
              <LogoMark size={28} />
              <span className="text-base font-bold tracking-tight text-fg">
                {LANDING_CONFIG.brand.name}
              </span>
            </Link>
            <p className="text-xs text-fg-secondary leading-relaxed font-sans max-w-xs">
              Reliable infrastructure for asynchronous work.
            </p>
          </div>

          {footer.columns.map((col) => (
            <div key={col.title} className="space-y-2.5">
              <h4 className="text-[11px] font-mono font-semibold uppercase tracking-wider text-fg">
                {col.title}
              </h4>
              <ul className="space-y-1 font-mono text-xs">
                {col.links.map((link) => (
                  <li key={link.label}>
                    {link.href.startsWith('http') ? (
                      <a
                        href={link.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-11 items-center gap-0.5 text-fg-secondary transition-colors hover:text-fg"
                      >
                        {link.label}
                        <ArrowUpRight className="h-3 w-3 opacity-60" />
                      </a>
                    ) : (
                      <Link
                        href={link.href}
                        className="inline-flex min-h-11 items-center text-fg-secondary transition-colors hover:text-fg"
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

        <div className="flex flex-col items-center justify-between gap-3 pt-6 text-center font-mono text-xs text-fg-secondary sm:flex-row sm:text-left">
          <p>© {new Date().getFullYear()} JobOrc Inc. All rights reserved.</p>
          <Link
            href="/status"
            className="flex min-h-11 items-center gap-2 font-mono text-xs transition-colors hover:text-fg"
          >
            <span
              className={`inline-block h-2 w-2 rounded-full ${statusDotClass(overall)}`}
            />
            <span>{statusLabel(overall)}</span>
          </Link>
        </div>
      </div>
    </footer>
  );
}
