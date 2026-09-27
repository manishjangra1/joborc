import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { PublicSection } from './public-section';
import { PublicContainer } from './public-container';

export function CTASection({
  headlineLine1,
  headlineLine2,
  primaryCta,
  secondaryCta,
  className,
}: {
  headlineLine1: string;
  headlineLine2?: string;
  primaryCta: { label: string; href: string };
  secondaryCta?: { label: string; href: string };
  className?: string;
}) {
  return (
    <PublicSection bleed className={cn('py-12 sm:py-16', className)}>
      <PublicContainer>
        <div className="border border-border bg-surface-inverse px-5 py-12 text-center text-surface-inverse-fg sm:px-10 sm:py-16">
          <h2 className="mx-auto max-w-3xl text-balance font-sans text-[1.75rem] font-bold leading-[1.1] tracking-[-0.035em] min-[380px]:text-3xl sm:text-4xl lg:text-[2.75rem]">
            {headlineLine1}
            {headlineLine2 ? (
              <>
                <br className="hidden sm:block" />
                <span className="sm:hidden"> </span>
                {headlineLine2}
              </>
            ) : null}
          </h2>

          <div className="mx-auto mt-8 flex max-w-sm flex-col items-stretch justify-center gap-3 sm:max-w-none sm:flex-row sm:items-center">
            <Link
              href={primaryCta.href}
              className={cn(buttonVariants({ variant: 'primary', size: 'lg' }), 'gap-2')}
            >
              <span>{primaryCta.label}</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
            {secondaryCta ? (
              <Link
                href={secondaryCta.href}
                className={buttonVariants({ variant: 'inverse', size: 'lg' })}
              >
                {secondaryCta.label}
              </Link>
            ) : null}
          </div>
        </div>
      </PublicContainer>
    </PublicSection>
  );
}
