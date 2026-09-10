import type { Metadata } from 'next';
import { LANDING_CONFIG } from '@/config/landing';
import { LandingNavbar } from '@/features/landing/components/landing-navbar';
import { HeroSection } from '@/features/landing/components/hero-section';
import { ProductPreviewSection } from '@/features/landing/components/product-preview-section';
import { TrustSection } from '@/features/landing/components/trust-section';
import { ProblemSolutionSection } from '@/features/landing/components/problem-solution-section';
import { FeatureGridSection } from '@/features/landing/components/feature-grid-section';
import { WorkflowBuilderSection } from '@/features/landing/components/workflow-builder-section';
import { SdkSection } from '@/features/landing/components/sdk-section';
import { DashboardShowcaseSection } from '@/features/landing/components/dashboard-showcase-section';
import { ArchitectureSection } from '@/features/landing/components/architecture-section';
import { IntegrationsSection } from '@/features/landing/components/integrations-section';
import { ReliabilitySection } from '@/features/landing/components/reliability-section';
import { EnterpriseSection } from '@/features/landing/components/enterprise-section';
import { PricingSection } from '@/features/landing/components/pricing-section';
import { TestimonialsSection } from '@/features/landing/components/testimonials-section';
import { FaqSection } from '@/features/landing/components/faq-section';
import { CtaSection } from '@/features/landing/components/cta-section';
import { LandingFooter } from '@/features/landing/components/landing-footer';

export const metadata: Metadata = {
  title: `${LANDING_CONFIG.brand.name} — ${LANDING_CONFIG.brand.tagline}`,
  description:
    'The Operating System for Asynchronous Work. Queue background jobs, orchestrate resilient workflows, inspect distributed execution in real time, and replay failed attempts with zero infrastructure friction.',
  keywords: [
    'job queue',
    'background jobs',
    'workflow orchestration',
    'distributed scheduler',
    'cron',
    'developer infrastructure',
    'retry engine',
    'dead letter queue',
    'async runtime',
    'Jobinn',
  ],
  openGraph: {
    title: `${LANDING_CONFIG.brand.name} — ${LANDING_CONFIG.brand.tagline}`,
    description:
      'The Operating System for Asynchronous Work. Real-time background queues, DAG workflows, and 1-click failure replay.',
    url: 'https://jobinn.dev',
    siteName: 'Jobinn',
    locale: 'en_US',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: `${LANDING_CONFIG.brand.name} — ${LANDING_CONFIG.brand.tagline}`,
    description:
      'The Operating System for Asynchronous Work. Real-time background queues, DAG workflows, and 1-click failure replay.',
  },
};

export default function LandingPage() {
  return (
    <div className="flex min-h-screen flex-col bg-bg text-fg selection:bg-brand selection:text-fg">
      {/* 1. Navigation */}
      <LandingNavbar />

      {/* 2. Hero */}
      <HeroSection />

      {/* 3. Product Preview */}
      <ProductPreviewSection />

      {/* 4. Developer Trust */}
      <TrustSection />

      {/* 5. Problem vs Solution */}
      <ProblemSolutionSection />

      {/* 6. Feature Grid */}
      <FeatureGridSection />

      {/* 7. Workflow Builder */}
      <WorkflowBuilderSection />

      {/* 8. SDK Experience */}
      <SdkSection />

      {/* 9. Dashboard Showcase */}
      <DashboardShowcaseSection />

      {/* 10. Architecture */}
      <ArchitectureSection />

      {/* 11. Integrations */}
      <IntegrationsSection />

      {/* 12. Reliability */}
      <ReliabilitySection />

      {/* 13. Enterprise Features */}
      <EnterpriseSection />

      {/* 14. Pricing Preview */}
      <PricingSection />

      {/* 15. Testimonials */}
      <TestimonialsSection />

      {/* 16. FAQ */}
      <FaqSection />

      {/* 17. CTA */}
      <CtaSection />

      {/* 18. Footer */}
      <LandingFooter />
    </div>
  );
}
