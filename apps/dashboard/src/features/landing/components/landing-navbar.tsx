'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { Menu, X, ArrowRight } from 'lucide-react';
import { LANDING_CONFIG } from '@/config/landing';
import { buttonVariants } from '@/components/ui/button';
import { LogoMark } from '@/components/ui/logo';
import { ThemeToggle } from '@/components/ui/theme-toggle';
import { cn } from '@/lib/utils';

export function LandingNavbar() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeHash, setActiveHash] = useState('');

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 12);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    const handleHashChange = () => {
      setActiveHash(window.location.hash);
    };
    handleHashChange();
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  const { brand, nav } = LANDING_CONFIG;

  return (
    <header
      className={cn(
        'sticky top-0 z-50 w-full transition-all duration-300',
        scrolled
          ? 'border-b border-border/80 bg-bg/85 backdrop-blur-xl shadow-[0_1px_3px_0_rgba(0,0,0,0.02)]'
          : 'border-b border-border/40 bg-bg/60 backdrop-blur-md'
      )}
    >
      <div className="mx-auto flex h-16 max-w-[1280px] items-center justify-between px-6 sm:px-8 lg:px-10">
        {/* Brand Lockup */}
        <div className="flex items-center gap-8">
          <Link
            href="/"
            className="flex items-center gap-2.5 transition-opacity hover:opacity-90 group"
          >
            <LogoMark size={28} className="transition-transform group-hover:scale-[1.03]" />
            <span className="font-sans text-base font-bold tracking-tight text-fg">
              {brand.name}
            </span>
          </Link>

          {/* Desktop Navigation Links */}
          <nav className="hidden lg:flex items-center gap-1">
            {nav.links.map((link) => {
              const isActive = activeHash === link.href;
              return (
                <Link
                  key={link.label}
                  href={link.href}
                  className={cn(
                    'px-3 py-1.5 text-xs font-medium rounded-[6px] transition-all duration-150',
                    isActive
                      ? 'text-fg bg-surface-elevated font-semibold'
                      : 'text-fg-secondary hover:text-fg hover:bg-surface-elevated/70'
                  )}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Right Action CTAs */}
        <div className="flex items-center gap-2.5">
          <ThemeToggle className="border-border bg-surface shadow-sm" />

          <Link
            href={nav.cta.signIn.href}
            className="hidden sm:inline-flex px-3 py-1.5 text-xs font-medium text-fg-secondary hover:text-fg hover:bg-surface-elevated/60 rounded-[6px] transition-colors"
          >
            {nav.cta.signIn.label}
          </Link>

          <Link
            href={nav.cta.startBuilding.href}
            className={cn(
              buttonVariants({ variant: 'primary', size: 'sm' }),
              'h-9 px-3.5 text-xs font-semibold shadow-sm group'
            )}
          >
            <span>{nav.cta.startBuilding.label}</span>
            <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
          </Link>

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="flex h-9 w-9 items-center justify-center rounded-[8px] border border-border bg-surface text-fg-secondary hover:text-fg hover:bg-surface-elevated transition-colors lg:hidden"
            aria-label="Toggle navigation menu"
          >
            {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer Menu */}
      {mobileMenuOpen && (
        <div className="border-b border-border bg-surface/95 backdrop-blur-xl px-6 py-5 lg:hidden shadow-lg animate-in slide-in-from-top-1 duration-200">
          <nav className="flex flex-col gap-1.5">
            {nav.links.map((link) => (
              <Link
                key={link.label}
                href={link.href}
                onClick={() => setMobileMenuOpen(false)}
                className="px-3 py-2 text-xs font-medium text-fg-secondary hover:text-fg hover:bg-surface-elevated rounded-[6px] transition-colors"
              >
                {link.label}
              </Link>
            ))}
            <hr className="border-border/60 my-2" />
            <div className="flex items-center justify-between py-1">
              <span className="text-xs font-medium text-fg-secondary">Interface Theme</span>
              <ThemeToggle showLabel className="h-8 px-3" />
            </div>
            <div className="flex flex-col gap-2 pt-1">
              <Link
                href={nav.cta.signIn.href}
                onClick={() => setMobileMenuOpen(false)}
                className={cn(
                  buttonVariants({ variant: 'secondary', size: 'sm' }),
                  'w-full justify-center h-9 text-xs'
                )}
              >
                {nav.cta.signIn.label}
              </Link>
              <Link
                href={nav.cta.startBuilding.href}
                onClick={() => setMobileMenuOpen(false)}
                className={cn(
                  buttonVariants({ variant: 'primary', size: 'sm' }),
                  'w-full justify-center h-9 text-xs font-semibold'
                )}
              >
                <span>{nav.cta.startBuilding.label}</span>
                <ArrowRight className="h-3.5 w-3.5 ml-1" />
              </Link>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
