import type { Metadata } from 'next';
import { LANDING_CONFIG } from '@/config/landing';
import { HeroSection } from '@/features/landing/components/hero-section';
import { WorkflowFlowSection } from '@/features/landing/components/workflow-flow-section';
import { CapabilitiesSection } from '@/features/landing/components/capabilities-section';
import { DeveloperExperienceSection } from '@/features/landing/components/developer-experience-section';
import { OperationalVisibilitySection } from '@/features/landing/components/operational-visibility-section';
import { ReliabilitySection } from '@/features/landing/components/reliability-section';
import { InfrastructureScopeSection } from '@/features/landing/components/infrastructure-scope-section';
import { FinalCtaSection } from '@/features/landing/components/final-cta-section';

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
    'JobOrc',
  ],
  openGraph: {
    title: `${LANDING_CONFIG.brand.name} — ${LANDING_CONFIG.brand.tagline}`,
    description:
      'Reliable infrastructure for asynchronous work. Build, schedule, execute, retry, and monitor background jobs without building the infrastructure around them.',
    url: 'https://joborc.dev',
    siteName: 'JobOrc',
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
    <>
      <HeroSection />
      <div id="lifecycle">
        <WorkflowFlowSection />
      </div>
      <div id="capabilities">
        <CapabilitiesSection />
      </div>
      <div id="sdk">
        <DeveloperExperienceSection />
      </div>
      <div id="visibility">
        <OperationalVisibilitySection />
      </div>
      <div id="reliability">
        <ReliabilitySection />
      </div>
      <InfrastructureScopeSection />
      <FinalCtaSection />
    </>
  );
}
