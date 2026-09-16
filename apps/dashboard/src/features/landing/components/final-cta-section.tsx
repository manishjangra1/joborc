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
        <div className="rounded-lg bg-surface-inverse px-5 py-10 text-surface-inverse-fg sm:px-10 sm:py-14">
          <div className="mb-5 flex items-center justify-center gap-3">
            <span className="h-px w-8 bg-execution sm:w-10" aria-hidden="true" />
            <JobStatusBadge status="succeeded" />
            <span className="h-px w-8 bg-execution sm:w-10" aria-hidden="true" />
          </div>
          <h2 className="mx-auto max-w-3xl text-balance font-sans text-[1.75rem] font-bold leading-tight tracking-[-0.035em] min-[380px]:text-3xl sm:text-4xl lg:text-5xl">
            {finalCta.headlineLine1}
            <br className="hidden sm:block" />
            <span className="sm:hidden"> </span>
            {finalCta.headlineLine2}
          </h2>

          <div className="mx-auto mt-8 flex max-w-sm flex-col items-stretch justify-center gap-3 sm:max-w-none sm:flex-row sm:items-center">
            <Link
              href={finalCta.primaryCta.href}
              className={cn(buttonVariants({ variant: 'primary', size: 'lg' }), 'gap-2')}
            >
              <span>{finalCta.primaryCta.label}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            <Link
              href={finalCta.secondaryCta.href}
              className={buttonVariants({ variant: 'inverse', size: 'lg' })}
            >
              {finalCta.secondaryCta.label}
            </Link>
          </div>
        </div>
      </div>
    </SectionBackground>
  );
}
