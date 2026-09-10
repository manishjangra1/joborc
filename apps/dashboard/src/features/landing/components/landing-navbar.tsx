'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useTheme } from 'next-themes';
import { Moon, Sun, Menu, X, ArrowRight } from 'lucide-react';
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
      setScrolled(window.scrollY > 16);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const navLinks = [
    { label: 'Product', href: '#features' },
    { label: 'Workflows', href: '#workflows' },
    { label: 'SDK', href: '#sdk' },
    { label: 'Architecture', href: '#architecture' },
    { label: 'Pricing', href: '#pricing' },
    { label: 'Docs', href: '/app/docs' },
  ];

  return (
    <header
      className={cn(
        'sticky top-0 z-50 w-full transition-colors duration-200 border-b',
        scrolled
          ? 'border-border bg-bg/90 backdrop-blur-md'
          : 'border-border/40 bg-bg/60 backdrop-blur-sm'
      )}
    >
      <div className="mx-auto flex h-14 max-w-[1280px] items-center justify-between px-5 sm:px-8 lg:px-10">
        {/* Brand Logo & Navigation Links */}
        <div className="flex items-center gap-8">
          <Link href="/" className="flex items-center gap-2 group">
            <div className="flex h-6 w-6 items-center justify-center rounded-[6px] bg-fg text-surface font-mono font-bold text-xs tracking-tighter">
              J
            </div>
            <span className="text-sm font-semibold tracking-tight text-fg">
              {LANDING_CONFIG.brand.name}
            </span>
          </Link>

          {/* Desktop Navigation Links */}
          <nav className="hidden md:flex items-center gap-6 text-xs font-medium text-fg-secondary">
            {navLinks.map((link) => (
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
          {/* GitHub link */}
          <a
            href="https://github.com/jobinn/jobinn"
            target="_blank"
            rel="noopener noreferrer"
            className="hidden sm:inline-flex text-xs font-medium text-fg-secondary hover:text-fg transition-colors"
          >
            GitHub
          </a>

          {/* Theme Toggle */}
          {mounted && (
            <button
              type="button"
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
              className="flex h-8 w-8 items-center justify-center rounded-[8px] border border-border bg-surface text-fg-secondary hover:text-fg hover:bg-surface-elevated transition-colors"
              aria-label="Toggle color theme"
            >
              {theme === 'dark' ? (
                <Sun className="h-3.5 w-3.5" />
              ) : (
                <Moon className="h-3.5 w-3.5" />
              )}
            </button>
          )}

          <Link
            href={LANDING_CONFIG.nav.cta.signIn.href}
            className="hidden sm:inline-flex text-xs font-medium text-fg-secondary hover:text-fg px-2 py-1 transition-colors"
          >
            {LANDING_CONFIG.nav.cta.signIn.label}
          </Link>

          <Link
            href={LANDING_CONFIG.nav.cta.startBuilding.href}
            className={cn(
              buttonVariants({ variant: 'primary', size: 'sm' }),
              'text-xs h-8 px-3'
            )}
          >
            <span>Start free</span>
            <ArrowRight className="h-3 w-3" />
          </Link>

          {/* Mobile menu trigger */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="flex h-8 w-8 items-center justify-center rounded-[8px] border border-border bg-surface text-fg md:hidden"
            aria-label="Toggle navigation menu"
          >
            {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Menu Drawer */}
      {mobileMenuOpen && (
        <div className="border-b border-border bg-surface px-6 py-5 md:hidden shadow-lg">
          <nav className="flex flex-col gap-3 text-xs font-medium">
            {navLinks.map((link) => (
              <Link
                key={link.label}
                href={link.href}
                onClick={() => setMobileMenuOpen(false)}
                className="text-fg-secondary hover:text-fg py-1"
              >
                {link.label}
              </Link>
            ))}
            <a
              href="https://github.com/jobinn/jobinn"
              target="_blank"
              rel="noopener noreferrer"
              className="text-fg-secondary hover:text-fg py-1"
            >
              GitHub
            </a>
            <hr className="border-border my-1" />
            <div className="flex flex-col gap-2 pt-1">
              <Link
                href={LANDING_CONFIG.nav.cta.signIn.href}
                className={cn(buttonVariants({ variant: 'secondary', size: 'sm' }), 'w-full justify-center')}
              >
                {LANDING_CONFIG.nav.cta.signIn.label}
              </Link>
              <Link
                href={LANDING_CONFIG.nav.cta.startBuilding.href}
                className={cn(buttonVariants({ variant: 'primary', size: 'sm' }), 'w-full justify-center')}
              >
                Start free
              </Link>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
