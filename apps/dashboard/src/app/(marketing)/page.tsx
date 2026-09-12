import type { Metadata } from 'next';
import { LANDING_CONFIG } from '@/config/landing';
import { LandingNavbar } from '@/features/landing/components/landing-navbar';
import { HeroSection } from '@/features/landing/components/hero-section';
import { WorkflowFlowSection } from '@/features/landing/components/workflow-flow-section';
import { CapabilitiesSection } from '@/features/landing/components/capabilities-section';
import { DeveloperExperienceSection } from '@/features/landing/components/developer-experience-section';
import { OperationalVisibilitySection } from '@/features/landing/components/operational-visibility-section';
import { ReliabilitySection } from '@/features/landing/components/reliability-section';
import { InfrastructureScopeSection } from '@/features/landing/components/infrastructure-scope-section';
import { FinalCtaSection } from '@/features/landing/components/final-cta-section';
import { LandingFooter } from '@/features/landing/components/landing-footer';

export const metadata: Metadata = {
  title: `${LANDING_CONFIG.brand.name} — ${LANDING_CONFIG.brand.tagline}`,
  description:
    'Reliable infrastructure for asynchronous work. Build, schedule, execute, retry, and monitor background jobs without building the infrastructure around them.',
  keywords: [
    'background jobs',
    'job queues',
    'background job infrastructure',
    'worker management',
    'scheduled jobs',
    'job processing',
    'async jobs',
    'job retries',
    'distributed workers',
    'Jobinn',
  ],
  openGraph: {
    title: `${LANDING_CONFIG.brand.name} — ${LANDING_CONFIG.brand.tagline}`,
    description:
      'Reliable infrastructure for asynchronous work. Build, schedule, execute, retry, and monitor background jobs without building the infrastructure around them.',
    url: 'https://jobinn.dev',
    siteName: 'Jobinn',
    locale: 'en_US',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: `${LANDING_CONFIG.brand.name} — ${LANDING_CONFIG.brand.tagline}`,
    description:
      'Reliable infrastructure for asynchronous work. Build, schedule, execute, retry, and monitor background jobs without building the infrastructure around them.',
  },
};

export default function LandingPage() {
  return (
    <div className="flex min-h-screen flex-col bg-bg text-fg">
      {/* 1. Navigation */}
      <LandingNavbar />

      {/* 2. Hero with Mental Model Execution Transit Visualizer */}
      <HeroSection />

      {/* 3. Product Workflow: From Enqueue to Completion & State Machine */}
      <WorkflowFlowSection />

      {/* 4. Core Capabilities (Asymmetric Layout & Product Surfaces) */}
      <CapabilitiesSection />

      {/* 5. Developer Experience (TypeScript, Python, Go, REST SDKs) */}
      <DeveloperExperienceSection />

      {/* 6. Operational Visibility (Realistic Execution Console & Structured Logs) */}
      <OperationalVisibilitySection />

      {/* 7. Reliability & Failure Handling (Retry Recovery Progression) */}
      <ReliabilitySection />

      {/* 8. Infrastructure Scope (Comparison Matrix) */}
      <InfrastructureScopeSection />

      {/* 9. Final Call to Action */}
      <FinalCtaSection />

      {/* 10. Footer */}
      <LandingFooter />
    </div>
  );
}
