'use client';

import React from 'react';
import Link from 'next/link';
import { LANDING_CONFIG } from '@/config/landing';
import { LogoMark } from '@/components/ui/logo';
import { ArrowUpRight } from 'lucide-react';

export function LandingFooter() {
  const { footer } = LANDING_CONFIG;

  return (
    <footer className="border-t border-border bg-bg text-fg pt-12 pb-10">
      <div className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-8 pb-10 border-b border-border">
          {/* Brand Col */}
          <div className="col-span-2 sm:col-span-3 md:col-span-1 space-y-3">
            <Link href="/" className="flex items-center gap-2.5 group">
              <LogoMark size={28} />
              <span className="text-base font-bold tracking-tight text-fg">
                {LANDING_CONFIG.brand.name}
              </span>
            </Link>
            <p className="text-xs text-fg-muted leading-relaxed font-sans max-w-xs">
              Reliable infrastructure for asynchronous work.
            </p>
          </div>

          {/* Nav Columns */}
          {footer.columns.map((col) => (
            <div key={col.title} className="space-y-2.5">
              <h4 className="text-[11px] font-mono font-semibold uppercase tracking-wider text-fg">
                {col.title}
              </h4>
              <ul className="space-y-1.5 text-xs font-mono">
                {col.links.map((link) => (
                  <li key={link.label}>
                    {link.href.startsWith('http') ? (
                      <a
                        href={link.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-fg-muted hover:text-fg transition-colors inline-flex items-center gap-0.5"
                      >
                        {link.label}
                        <ArrowUpRight className="h-3 w-3 opacity-60" />
                      </a>
                    ) : (
                      <Link
                        href={link.href}
                        className="text-fg-muted hover:text-fg transition-colors"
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

        {/* Bottom copyright & operational status */}
        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs font-mono text-fg-muted">
          <p>© {new Date().getFullYear()} JobOrc Inc. All rights reserved.</p>
          <div className="flex items-center gap-2 text-xs font-mono">
            <span className="inline-block h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
            <span className="text-fg-muted">All Systems Operational</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
