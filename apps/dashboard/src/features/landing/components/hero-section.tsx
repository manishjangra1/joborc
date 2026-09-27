import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { LANDING_CONFIG } from '@/config/landing';
import { buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { PublicSection } from './public-section';
import { SectionEyebrow } from './section-eyebrow';
import { ProductDemo } from './product-demo';

export function HeroSection() {
  const { hero } = LANDING_CONFIG;

  return (
    <PublicSection id="overview" className="pb-12 pt-12 sm:pb-20 sm:pt-16">
      <div className="mx-auto max-w-3xl text-center">
        <SectionEyebrow>{hero.eyebrow}</SectionEyebrow>
        <h1 className="mt-4 text-balance font-sans text-[2.125rem] font-bold leading-[1.05] tracking-[-0.04em] text-fg min-[360px]:text-[2.5rem] min-[400px]:text-[2.75rem] sm:mt-5 sm:text-5xl xl:text-[4.5rem]">
          {hero.headlineLine1}
          <br className="hidden sm:block" />
          <span className="sm:hidden"> </span>
          {hero.headlineLine2}
        </h1>

        <p className="mx-auto mt-5 max-w-lg text-base leading-7 text-fg-secondary sm:mt-6 sm:text-lg">
          {hero.subheading}
        </p>

        <div className="mx-auto mt-8 grid max-w-sm grid-cols-1 gap-3 min-[360px]:grid-cols-2 sm:flex sm:max-w-none sm:flex-wrap sm:items-center sm:justify-center">
          <Link
            href={hero.primaryCta.href}
            className={cn(
              buttonVariants({ variant: 'primary', size: 'lg' }),
              'w-full gap-2 sm:w-auto',
            )}
          >
            <span>{hero.primaryCta.label}</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
          <Link
            href={hero.secondaryCta.href}
            className={cn(
              buttonVariants({ variant: 'secondary', size: 'lg' }),
              'w-full sm:w-auto',
            )}
          >
            {hero.secondaryCta.label}
          </Link>
        </div>
      </div>

      <div className="mx-auto mt-12 max-w-3xl sm:mt-16">
        <ProductDemo jobs={hero.sampleJobs} />
      </div>
    </PublicSection>
  );
}
