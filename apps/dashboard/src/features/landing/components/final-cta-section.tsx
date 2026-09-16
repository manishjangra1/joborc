import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { LANDING_CONFIG } from '@/config/landing';
import { buttonVariants } from '@/components/ui/button';
import { JobStatusBadge } from '@/components/ui/status-badge';
import { cn } from '@/lib/utils';
import { SectionBackground } from './section-background';

export function FinalCtaSection() {
  const { finalCta } = LANDING_CONFIG;

  return (
    <SectionBackground className="py-10 sm:py-12">
      <div className="mx-auto max-w-[1240px] px-4 text-center sm:px-6 lg:px-8">
        <div className="rounded-lg bg-surface-inverse px-6 py-12 text-surface-inverse-fg sm:px-10 sm:py-14">
        <div className="mb-5 flex items-center justify-center gap-3">
          <span className="h-px w-10 bg-brand" aria-hidden="true" />
          <JobStatusBadge status="succeeded" />
          <span className="h-px w-10 bg-brand" aria-hidden="true" />
        </div>
        <h2 className="mx-auto max-w-3xl text-balance font-sans text-3xl font-bold leading-tight tracking-[-0.035em] sm:text-4xl lg:text-5xl">
          {finalCta.headlineLine1}
          <br />
          {finalCta.headlineLine2}
        </h2>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link
            href={finalCta.primaryCta.href}
            className={cn(buttonVariants({ variant: 'primary', size: 'lg' }), 'gap-2')}
          >
            <span>{finalCta.primaryCta.label}</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
          <Link
            href={finalCta.secondaryCta.href}
            className="inline-flex h-11 items-center justify-center rounded border border-current/25 px-5 text-sm font-semibold transition-colors hover:bg-current/10"
          >
            {finalCta.secondaryCta.label}
          </Link>
        </div>
        </div>
      </div>
    </SectionBackground>
  );
}
