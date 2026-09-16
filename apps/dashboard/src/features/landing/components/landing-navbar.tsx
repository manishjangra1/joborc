'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, X, ArrowRight } from 'lucide-react';
import { LANDING_CONFIG } from '@/config/landing';
import { buttonVariants } from '@/components/ui/button';
import { LogoMark } from '@/components/ui/logo';
import { ThemeToggle } from '@/components/ui/theme-toggle';
import { cn } from '@/lib/utils';

export function LandingNavbar() {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 16);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const { brand, nav } = LANDING_CONFIG;

  function isActive(href: string): boolean {
    if (href.startsWith('#')) return false;
    if (href === '/') return pathname === '/';
    return pathname === href || pathname.startsWith(`${href}/`);
  }

  return (
    <header
      className={cn(
        'fixed top-0 left-0 right-0 z-50 w-full transition-all duration-200',
        scrolled
          ? 'border-b border-border bg-surface shadow-xs'
          : 'border-b border-border bg-bg'
      )}
    >
      <div className="mx-auto flex h-16 max-w-[1240px] items-center justify-between border-x border-border px-4 sm:px-6 lg:px-8">
        {/* Left: Brand Lockup */}
        <div className="flex items-center gap-8">
          <Link
            href="/"
            className="group flex min-h-11 items-center gap-2.5 transition-opacity hover:opacity-90"
          >
            <LogoMark size={30} className="transition-transform group-hover:scale-105" />
            <span className="font-sans text-base font-bold tracking-tight text-fg">
              {brand.name}
            </span>
          </Link>

          {/* Center: Desktop Navigation Links */}
          <nav className="hidden items-center gap-1 lg:flex">
            {nav.links.map((link) => {
              const active = isActive(link.href);
              return (
                <Link
                  key={link.label}
                  href={link.href}
                  className={cn(
                    'flex min-h-11 items-center rounded px-3 py-1.5 text-sm font-medium transition-colors',
                    active
                      ? 'text-fg bg-surface-elevated font-medium border border-border'
                      : 'text-fg-secondary hover:text-fg hover:bg-surface-elevated'
                  )}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Right: Actions */}
        <div className="flex items-center gap-2 sm:gap-3">
          <ThemeToggle className="hidden h-11 w-11 border-border bg-surface sm:inline-flex" />

          <Link
            href={nav.cta.signIn.href}
            className="hidden min-h-11 items-center rounded px-2.5 py-1 font-mono text-xs font-medium text-fg-secondary transition-colors hover:bg-surface-elevated hover:text-fg sm:inline-flex"
          >
            {nav.cta.signIn.label}
          </Link>

          <Link
            href={nav.cta.startBuilding.href}
            className={cn(
              buttonVariants({ variant: 'primary', size: 'sm' }),
              'hidden h-11 gap-1 px-3 font-mono text-xs font-semibold sm:inline-flex'
            )}
          >
            <span>{nav.cta.startBuilding.label}</span>
            <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
          </Link>

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="flex h-11 w-11 items-center justify-center rounded border border-border bg-surface text-fg-secondary transition-colors hover:text-fg lg:hidden"
            aria-expanded={mobileMenuOpen}
            aria-controls="landing-mobile-navigation"
            aria-label="Toggle navigation menu"
          >
            {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div
          id="landing-mobile-navigation"
          className="max-h-[calc(100dvh-4rem)] overflow-y-auto border-b border-border bg-surface px-4 py-4 shadow-lg animate-in slide-in-from-top-1 duration-150 lg:hidden"
        >
          <nav className="flex flex-col gap-1">
            {nav.links.map((link) => (
              <Link
                key={link.label}
                href={link.href}
                onClick={() => setMobileMenuOpen(false)}
                className="flex min-h-11 items-center rounded px-3 py-2 font-mono text-sm text-fg-secondary transition-colors hover:bg-surface-elevated hover:text-fg"
              >
                {link.label}
              </Link>
            ))}
            <div className="my-2 border-t border-border sm:hidden" />
            <div className="flex items-center justify-between px-3 py-1 font-mono text-xs text-fg-muted sm:hidden">
              <span>Theme</span>
              <ThemeToggle showLabel className="h-10 px-3 text-xs" />
            </div>
            <div className="flex flex-col gap-2 pt-2 sm:hidden">
              <Link
                href={nav.cta.signIn.href}
                onClick={() => setMobileMenuOpen(false)}
                className={cn(
                  buttonVariants({ variant: 'secondary', size: 'sm' }),
                  'h-11 w-full justify-center font-mono text-sm'
                )}
              >
                {nav.cta.signIn.label}
              </Link>
              <Link
                href={nav.cta.startBuilding.href}
                onClick={() => setMobileMenuOpen(false)}
                className={cn(
                  buttonVariants({ variant: 'primary', size: 'sm' }),
                  'h-11 w-full justify-center font-mono text-sm font-semibold'
                )}
              >
                <span>{nav.cta.startBuilding.label}</span>
                <ArrowRight className="h-3 w-3 ml-1" />
              </Link>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
