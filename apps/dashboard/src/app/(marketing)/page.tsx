import type { Metadata } from 'next';
import { LANDING_CONFIG } from '@/config/landing';
import { HeroSection } from '@/features/landing/components/hero-section';
import { ProductConceptSection } from '@/features/landing/components/product-concept-section';
import { CoreBenefitsSection } from '@/features/landing/components/core-benefits-section';
import { ProductPreviewSection } from '@/features/landing/components/product-preview-section';
import { FailureRecoverySection } from '@/features/landing/components/failure-recovery-section';
import { SimpleCodeSection } from '@/features/landing/components/simple-code-section';
import { FinalCtaSection } from '@/features/landing/components/final-cta-section';

export const metadata: Metadata = {
  title: `${LANDING_CONFIG.brand.name} — ${LANDING_CONFIG.brand.tagline}`,
  description:
    'Reliable background jobs without the infrastructure. JobOrc runs your asynchronous work reliably.',
  keywords: [
    'background jobs',
    'job orchestration',
    'distributed workers',
    'async jobs',
    'job queues',
    'scheduled jobs',
    'JobOrc',
  ],
  openGraph: {
    title: `${LANDING_CONFIG.brand.name} — ${LANDING_CONFIG.brand.tagline}`,
    description:
      'Reliable background jobs without the infrastructure. JobOrc runs your asynchronous work reliably.',
    url: 'https://joborc.dev',
    siteName: 'JobOrc',
    locale: 'en_US',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: `${LANDING_CONFIG.brand.name} — ${LANDING_CONFIG.brand.tagline}`,
    description:
      'Reliable background jobs without the infrastructure. JobOrc runs your asynchronous work reliably.',
  },
};

export default function LandingPage() {
  return (
    <main className="flex min-h-screen flex-col bg-bg text-fg">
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
