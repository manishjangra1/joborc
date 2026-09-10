'use client';

import React from 'react';
import Link from 'next/link';
import { LANDING_CONFIG } from '@/config/landing';
import { ShieldCheck, ArrowUpRight } from 'lucide-react';

export function LandingFooter() {
  const { footer } = LANDING_CONFIG;

  return (
    <footer className="border-t border-border bg-surface text-fg pt-16 pb-12">
      <div className="mx-auto max-w-[1280px] px-5 sm:px-8 lg:px-10">
        <div className="grid grid-cols-2 md:grid-cols-5 gap-8 pb-12 border-b border-border">
          {/* Brand Col */}
          <div className="col-span-2 md:col-span-1 space-y-4">
            <Link href="/" className="flex items-center gap-2 group">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-fg text-surface">
                <span className="font-mono font-bold text-xs">J_</span>
              </div>
              <span className="text-base font-extrabold tracking-tight text-fg">
                {LANDING_CONFIG.brand.name}
              </span>
            </Link>
            <p className="text-xs text-fg-secondary leading-relaxed">
              {LANDING_CONFIG.brand.tagline}.
            </p>

            {/* System Status Pill */}
            <div className="inline-flex items-center gap-2 rounded-full border border-border bg-surface-elevated px-3 py-1 text-[11px] font-mono text-fg-secondary">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-success opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-success" />
              </span>
              <span>{footer.status.statusText}</span>
            </div>
          </div>

          {/* Nav Columns */}
          {footer.columns.map((col) => (
            <div key={col.title} className="space-y-3">
              <h4 className="text-xs font-mono font-semibold uppercase tracking-wider text-fg">
                {col.title}
              </h4>
              <ul className="space-y-2 text-xs">
                {col.links.map((link) => (
                  <li key={link.label}>
                    {link.href.startsWith('http') ? (
                      <a
                        href={link.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-fg-secondary hover:text-fg transition-colors flex items-center gap-1"
                      >
                        {link.label}
                        <ArrowUpRight className="h-3 w-3 opacity-60" />
                      </a>
                    ) : (
                      <Link
                        href={link.href}
                        className="text-fg-secondary hover:text-fg transition-colors"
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

        {/* Bottom copyright & attribution */}
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs font-mono text-fg-muted">
          <p>© {new Date().getFullYear()} Jobinn Inc. The Operating System for Asynchronous Work.</p>
          <div className="flex items-center gap-4">
            <span className="text-success flex items-center gap-1">
              <ShieldCheck className="h-3.5 w-3.5" />
              SOC 2 Type II Certified
            </span>
            <span>Ash & Lime Design System</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
