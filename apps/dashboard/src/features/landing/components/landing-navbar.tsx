'use client';

import React, { useEffect, useId, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, X, ArrowRight } from 'lucide-react';
import { LANDING_CONFIG } from '@/config/landing';
import { PUBLIC_ROUTES } from '@/config/public-routes';
import { buttonVariants } from '@/components/ui/button';
import { LogoMark } from '@/components/ui/logo';
import { ThemeToggle } from '@/components/ui/theme-toggle';
import { cn } from '@/lib/utils';

export function LandingNavbar() {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const menuId = useId();
  const closeBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 12);
    };
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    };
    document.addEventListener('keydown', onKey);
    closeBtnRef.current?.focus();
    return () => document.removeEventListener('keydown', onKey);
  }, [mobileMenuOpen]);

  const { brand, nav } = LANDING_CONFIG;

  function isActive(href: string): boolean {
    if (href.startsWith('#')) return false;
    if (href.includes('#')) {
      const path = href.split('#')[0] || '/';
      return pathname === path;
    }
    if (href === PUBLIC_ROUTES.home) return pathname === '/';
    return pathname === href || pathname.startsWith(`${href}/`);
  }

  return (
    <header
      className={cn(
        'fixed top-0 left-0 right-0 z-50 w-full transition-[background-color,border-color] duration-[var(--joborc-motion-duration-fast)]',
        scrolled
          ? 'border-b border-border bg-surface/95 backdrop-blur-sm'
          : 'border-b border-border bg-bg',
      )}
    >
      <div className="mx-auto flex h-14 max-w-[1240px] items-center justify-between border-x border-border px-4 sm:px-6 lg:px-8">
        <div className="flex min-w-0 items-center gap-6 lg:gap-8">
          <Link
            href={PUBLIC_ROUTES.home}
            className="group flex min-h-11 shrink-0 items-center gap-2.5"
          >
            <LogoMark size={28} />
            <span className="font-sans text-[15px] font-bold tracking-tight text-fg">
              {brand.name}
            </span>
          </Link>

          <nav aria-label="Primary" className="hidden items-center gap-0.5 lg:flex">
            {nav.links.map((link) => {
              const active = isActive(link.href);
              return (
                <Link
                  key={link.label}
                  href={link.href}
                  className={cn(
                    'flex min-h-11 items-center px-3 py-1.5 text-sm transition-colors duration-[var(--joborc-motion-duration-fast)]',
                    active
                      ? 'font-medium text-fg'
                      : 'text-fg-secondary hover:text-fg',
                  )}
                  aria-current={active ? 'page' : undefined}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2">
          <ThemeToggle className="hidden h-10 w-10 border-border bg-transparent sm:inline-flex" />

          <Link
            href={nav.cta.signIn.href}
            className="hidden min-h-11 items-center px-2.5 py-1 font-mono text-xs font-medium text-fg-secondary transition-colors hover:text-fg sm:inline-flex"
          >
            {nav.cta.signIn.label}
          </Link>

          <Link
            href={nav.cta.startBuilding.href}
            className={cn(
              buttonVariants({ variant: 'primary', size: 'sm' }),
              'hidden h-10 gap-1.5 px-3 font-mono text-xs font-semibold sm:inline-flex',
            )}
          >
            <span>{nav.cta.startBuilding.label}</span>
            <ArrowRight className="h-3 w-3" aria-hidden="true" />
          </Link>

          <button
            ref={closeBtnRef}
            type="button"
            onClick={() => setMobileMenuOpen((open) => !open)}
            className="flex h-10 w-10 items-center justify-center border border-border bg-surface text-fg-secondary transition-colors hover:text-fg lg:hidden"
            aria-expanded={mobileMenuOpen}
            aria-controls={menuId}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          >
            {mobileMenuOpen ? (
              <X className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Menu className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {mobileMenuOpen ? (
        <div
          id={menuId}
          className="max-h-[calc(100dvh-3.5rem)] overflow-y-auto border-b border-border bg-surface px-4 py-3 lg:hidden"
        >
          <nav aria-label="Mobile" className="flex flex-col gap-0.5">
            {nav.links.map((link) => (
              <Link
                key={link.label}
                href={link.href}
                onClick={() => setMobileMenuOpen(false)}
                className="flex min-h-11 items-center px-3 py-2 text-sm text-fg-secondary transition-colors hover:bg-surface-elevated hover:text-fg"
              >
                {link.label}
              </Link>
            ))}
            <div className="my-2 border-t border-border sm:hidden" />
            <div className="flex items-center justify-between px-3 py-1 font-mono text-xs text-fg-muted sm:hidden">
              <span>Theme</span>
              <ThemeToggle showLabel className="h-11 px-3 text-xs" />
            </div>
            <div className="flex flex-col gap-2 pt-2 sm:hidden">
              <Link
                href={nav.cta.signIn.href}
                onClick={() => setMobileMenuOpen(false)}
                className={cn(
                  buttonVariants({ variant: 'secondary', size: 'sm' }),
                  'h-11 w-full justify-center font-mono text-sm',
                )}
              >
                {nav.cta.signIn.label}
              </Link>
              <Link
                href={nav.cta.startBuilding.href}
                onClick={() => setMobileMenuOpen(false)}
                className={cn(
                  buttonVariants({ variant: 'primary', size: 'sm' }),
                  'h-11 w-full justify-center font-mono text-sm font-semibold',
                )}
              >
                <span>{nav.cta.startBuilding.label}</span>
                <ArrowRight className="ml-1 h-3 w-3" aria-hidden="true" />
              </Link>
            </div>
          </nav>
        </div>
      ) : null}
    </header>
  );
}
