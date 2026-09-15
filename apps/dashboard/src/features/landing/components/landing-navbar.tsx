'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, X, ArrowRight, Github } from 'lucide-react';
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
          ? 'border-b border-border bg-bg/95 backdrop-blur-md shadow-xs'
          : 'border-b border-border/60 bg-bg/90 backdrop-blur-md'
      )}
    >
      <div className="mx-auto flex h-16 max-w-[1240px] items-center justify-between px-4 sm:px-6 lg:px-8 border-x border-border/40">
        {/* Left: Brand Lockup */}
        <div className="flex items-center gap-8">
          <Link
            href="/"
            className="flex items-center gap-2.5 transition-opacity hover:opacity-90 group"
          >
            <LogoMark size={30} className="transition-transform group-hover:scale-105" />
            <span className="font-sans text-base font-bold tracking-tight text-fg">
              {brand.name}
            </span>
          </Link>

          {/* Center: Desktop Navigation Links */}
          <nav className="hidden md:flex items-center gap-1">
            {nav.links.map((link) => {
              const active = isActive(link.href);
              return (
                <Link
                  key={link.label}
                  href={link.href}
                  className={cn(
                    'px-2.5 py-1 text-xs font-mono rounded transition-colors',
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
          <a
            href="https://github.com/joborc/joborc"
            target="_blank"
            rel="noopener noreferrer"
            className="hidden sm:inline-flex items-center justify-center h-8 w-8 rounded border border-border bg-surface text-fg-secondary hover:text-fg hover:bg-surface-elevated transition-colors"
            aria-label="GitHub repository"
          >
            <Github className="h-3.5 w-3.5" />
          </a>

          <ThemeToggle className="h-8 w-8 border-border bg-surface" />

          <Link
            href={nav.cta.signIn.href}
            className="hidden sm:inline-flex px-2.5 py-1 text-xs font-mono font-medium text-fg-secondary hover:text-fg hover:bg-surface-elevated rounded transition-colors"
          >
            {nav.cta.signIn.label}
          </Link>

          <Link
            href={nav.cta.startBuilding.href}
            className={cn(
              buttonVariants({ variant: 'primary', size: 'sm' }),
              'h-8 px-3 text-xs font-mono font-semibold group gap-1'
            )}
          >
            <span>{nav.cta.startBuilding.label}</span>
            <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
          </Link>

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="flex h-8 w-8 items-center justify-center rounded border border-border bg-surface text-fg-secondary hover:text-fg transition-colors md:hidden"
            aria-label="Toggle navigation menu"
          >
            {mobileMenuOpen ? <X className="h-3.5 w-3.5" /> : <Menu className="h-3.5 w-3.5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="border-b border-border bg-surface px-4 py-4 md:hidden shadow-lg animate-in slide-in-from-top-1 duration-150">
          <nav className="flex flex-col gap-1">
            {nav.links.map((link) => (
              <Link
                key={link.label}
                href={link.href}
                onClick={() => setMobileMenuOpen(false)}
                className="px-3 py-2 text-xs font-mono text-fg-secondary hover:text-fg hover:bg-surface-elevated rounded transition-colors"
              >
                {link.label}
              </Link>
            ))}
            <a
              href="https://github.com/joborc/joborc"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 px-3 py-2 text-xs font-mono text-fg-secondary hover:text-fg hover:bg-surface-elevated rounded transition-colors"
            >
              <Github className="h-3.5 w-3.5" />
              <span>GitHub Repository</span>
            </a>
            <div className="my-2 border-t border-border" />
            <div className="flex items-center justify-between px-3 py-1 text-xs font-mono text-fg-muted">
              <span>Theme</span>
              <ThemeToggle showLabel className="h-7 px-2 text-xs" />
            </div>
            <div className="flex flex-col gap-2 pt-2">
              <Link
                href={nav.cta.signIn.href}
                onClick={() => setMobileMenuOpen(false)}
                className={cn(
                  buttonVariants({ variant: 'secondary', size: 'sm' }),
                  'w-full justify-center h-8 text-xs font-mono'
                )}
              >
                {nav.cta.signIn.label}
              </Link>
              <Link
                href={nav.cta.startBuilding.href}
                onClick={() => setMobileMenuOpen(false)}
                className={cn(
                  buttonVariants({ variant: 'primary', size: 'sm' }),
                  'w-full justify-center h-8 text-xs font-mono font-semibold'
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
