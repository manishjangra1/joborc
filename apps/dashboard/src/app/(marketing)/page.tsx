import type { Metadata } from 'next';
import { LANDING_CONFIG } from '@/config/landing';
import { PUBLIC_SITE } from '@/config/public-routes';
import { HeroSection } from '@/features/landing/components/hero-section';
import { ProductConceptSection } from '@/features/landing/components/product-concept-section';
import { CoreBenefitsSection } from '@/features/landing/components/core-benefits-section';
import { ProductPreviewSection } from '@/features/landing/components/product-preview-section';
import { FailureRecoverySection } from '@/features/landing/components/failure-recovery-section';
import { SimpleCodeSection } from '@/features/landing/components/simple-code-section';
import { FinalCtaSection } from '@/features/landing/components/final-cta-section';

const description =
  'Run background jobs without building the infrastructure yourself. JobOrc handles queues, workers, retries, schedules, and observability.';

export const metadata: Metadata = {
  title: {
    absolute: `${LANDING_CONFIG.brand.name} — ${LANDING_CONFIG.brand.tagline}`,
  },
  description,
  keywords: [
    'background jobs',
    'job orchestration',
    'async jobs',
    'job queues',
    'workers',
    'retries',
    'scheduled jobs',
    'JobOrc',
  ],
  alternates: {
    canonical: PUBLIC_SITE.origin,
  },
  openGraph: {
    title: `${LANDING_CONFIG.brand.name} — ${LANDING_CONFIG.brand.tagline}`,
    description,
    url: PUBLIC_SITE.origin,
    siteName: PUBLIC_SITE.siteName,
    locale: 'en_US',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: `${LANDING_CONFIG.brand.name} — ${LANDING_CONFIG.brand.tagline}`,
    description,
  },
};

export default function LandingPage() {
  return (
    <main className="flex min-h-screen flex-col text-fg">
      <HeroSection />
      <ProductConceptSection />
      <CoreBenefitsSection />
      <ProductPreviewSection />
      <FailureRecoverySection />
      <SimpleCodeSection />
      <FinalCtaSection />
    </main>
  );
}
