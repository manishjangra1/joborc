'use client';

import React from 'react';
import Link from 'next/link';
import { LANDING_CONFIG } from '@/config/landing';
import { ArrowUpRight } from 'lucide-react';

export function LandingFooter() {
  const { footer } = LANDING_CONFIG;

  return (
    <footer className="border-t border-border bg-bg text-fg pt-16 pb-12">
      <div className="mx-auto max-w-[1280px] px-5 sm:px-8 lg:px-10">
        <div className="grid grid-cols-2 md:grid-cols-5 gap-8 pb-12 border-b border-border/70">
          {/* Brand Col */}
          <div className="col-span-2 md:col-span-1 space-y-3">
            <Link href="/" className="flex items-center gap-2 group">
              <div className="flex h-6 w-6 items-center justify-center rounded-[6px] bg-fg text-surface font-mono font-bold text-xs">
                J
              </div>
              <span className="text-sm font-semibold tracking-tight text-fg">
                {LANDING_CONFIG.brand.name}
              </span>
            </Link>
            <p className="text-xs text-fg-muted leading-relaxed">
              The operating system for asynchronous work.
            </p>

            {/* Inline System Status */}
            <div className="flex items-center gap-1.5 text-[11px] font-mono text-fg-secondary pt-1">
              <span className="text-success">✓</span>
              <span>All Systems Operational</span>
            </div>
          </div>

          {/* Nav Columns */}
          {footer.columns.map((col) => (
            <div key={col.title} className="space-y-3">
              <h4 className="text-[11px] font-mono font-semibold uppercase tracking-wider text-fg">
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

        {/* Bottom copyright & attribution */}
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs font-mono text-fg-muted">
          <p>© {new Date().getFullYear()} Jobinn Inc. Developer Infrastructure.</p>
          <div className="flex items-center gap-4">
            <span className="text-fg-muted">SOC 2 Type II Certified</span>
            <span>•</span>
            <span className="text-fg-muted">HIPAA Ready</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
