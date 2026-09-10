'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useTheme } from 'next-themes';
import { Moon, Sun, Menu, X, ArrowRight, Activity } from 'lucide-react';
import { LANDING_CONFIG } from '@/config/landing';
import { buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export function LandingNavbar() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <header
      className={cn(
        'sticky top-0 z-50 w-full transition-all duration-200 border-b',
        scrolled
          ? 'border-border/80 bg-bg/85 backdrop-blur-md shadow-sm'
          : 'border-transparent bg-bg/40 backdrop-blur-sm'
      )}
    >
      <div className="mx-auto flex h-16 max-w-[1280px] items-center justify-between px-5 sm:px-8 lg:px-10">
        {/* Brand Logo */}
        <div className="flex items-center gap-6">
          <Link href="/" className="flex items-center gap-2.5 group">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-fg text-surface group-hover:scale-105 transition-transform">
              <span className="font-mono font-bold text-sm tracking-tighter">J_</span>
            </div>
            <span className="text-lg font-extrabold tracking-tight text-fg">
              {LANDING_CONFIG.brand.name}
            </span>
            <span className="hidden sm:inline-flex items-center gap-1 rounded-full border border-border bg-surface px-2 py-0.5 text-[10px] font-mono uppercase tracking-wider text-fg-secondary">
              <span className="h-1.5 w-1.5 rounded-full bg-brand" />
              OS v2.4
            </span>
          </Link>

          {/* Desktop Navigation Links */}
          <nav className="hidden lg:flex items-center gap-6 text-sm font-medium text-fg-secondary">
            {LANDING_CONFIG.nav.links.map((link) => (
              <Link
                key={link.label}
                href={link.href}
                className="hover:text-fg transition-colors"
              >
                {link.label}
              </Link>
            ))}
          </nav>
        </div>

        {/* Right Action Buttons */}
        <div className="flex items-center gap-3">
          {/* Theme Toggle */}
          {mounted && (
            <button
              type="button"
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-surface text-fg-secondary hover:text-fg hover:bg-surface-elevated transition-colors"
              aria-label="Toggle color theme"
            >
              {theme === 'dark' ? (
                <Sun className="h-4 w-4" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </button>
          )}

          <Link
            href={LANDING_CONFIG.nav.cta.signIn.href}
            className={cn(
              buttonVariants({ variant: 'ghost', size: 'sm' }),
              'hidden sm:inline-flex'
            )}
          >
            {LANDING_CONFIG.nav.cta.signIn.label}
          </Link>

          <Link
            href={LANDING_CONFIG.nav.cta.startBuilding.href}
            className={cn(
              buttonVariants({ variant: 'accent', size: 'sm' }),
              'font-semibold shadow-sm'
            )}
          >
            <span>{LANDING_CONFIG.nav.cta.startBuilding.label}</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>

          {/* Mobile menu trigger */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-surface text-fg lg:hidden"
            aria-label="Toggle navigation menu"
          >
            {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Menu Drawer */}
      {mobileMenuOpen && (
        <div className="border-b border-border bg-surface px-6 py-6 lg:hidden shadow-lg animate-in slide-in-from-top-2">
          <nav className="flex flex-col gap-4 text-sm font-medium">
            {LANDING_CONFIG.nav.links.map((link) => (
              <Link
                key={link.label}
                href={link.href}
                onClick={() => setMobileMenuOpen(false)}
                className="text-fg-secondary hover:text-fg py-1"
              >
                {link.label}
              </Link>
            ))}
            <hr className="border-border my-2" />
            <div className="flex flex-col gap-2 pt-2">
              <Link
                href={LANDING_CONFIG.nav.cta.signIn.href}
                className={cn(buttonVariants({ variant: 'secondary' }), 'w-full justify-center')}
              >
                {LANDING_CONFIG.nav.cta.signIn.label}
              </Link>
              <Link
                href={LANDING_CONFIG.nav.cta.startBuilding.href}
                className={cn(buttonVariants({ variant: 'accent' }), 'w-full justify-center font-semibold')}
              >
                {LANDING_CONFIG.nav.cta.startBuilding.label}
              </Link>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
