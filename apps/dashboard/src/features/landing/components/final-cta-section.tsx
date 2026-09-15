'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { LANDING_CONFIG } from '@/config/landing';
import { buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export function FinalCtaSection() {
  const { finalCta } = LANDING_CONFIG;

  return (
    <section className="py-28 sm:py-40 bg-bg text-fg text-center">
      <div className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl mx-auto space-y-8">
          <h2 className="text-4xl sm:text-7xl font-extrabold tracking-tight text-fg font-sans leading-[1.05] text-balance">
            You build the application. <br />
            <span className="text-brand">JobOrc runs the work.</span>
          </h2>

          <p className="text-base sm:text-xl text-fg-secondary font-sans max-w-xl mx-auto leading-relaxed">
            {finalCta.subheading}
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3.5 pt-2">
            <Link
              href={finalCta.primaryCta.href}
              className={cn(
                buttonVariants({ variant: 'primary', size: 'lg' }),
                'h-11 px-6 text-xs font-mono font-semibold gap-2 group shadow-sm'
              )}
            >
              <span>{finalCta.primaryCta.label}</span>
              <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
            </Link>

            <Link
              href={finalCta.secondaryCta.href}
              className={cn(
                buttonVariants({ variant: 'secondary', size: 'lg' }),
                'h-11 px-5 text-xs font-mono font-medium'
              )}
            >
              <span>{finalCta.secondaryCta.label}</span>
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
