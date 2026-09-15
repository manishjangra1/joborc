import type { Metadata } from 'next';
import { LANDING_CONFIG } from '@/config/landing';
import { HeroSection } from '@/features/landing/components/hero-section';
import { FollowTheJobSection } from '@/features/landing/components/follow-the-job-section';
import { RealWorkloadsSection } from '@/features/landing/components/real-workloads-section';
import { DeveloperExperienceSection } from '@/features/landing/components/developer-experience-section';
import { FailureRecoverySection } from '@/features/landing/components/failure-recovery-section';
import { OperationalVisibilitySection } from '@/features/landing/components/operational-visibility-section';
import { InfrastructureCollapseSection } from '@/features/landing/components/infrastructure-collapse-section';
import { FinalCtaSection } from '@/features/landing/components/final-cta-section';

export const metadata: Metadata = {
  title: `${LANDING_CONFIG.brand.name} — ${LANDING_CONFIG.brand.tagline}`,
  description:
    'Reliable execution infrastructure for asynchronous background work. Build, schedule, execute, retry, and observe background jobs without managing queues, workers, or cron infrastructure.',
  keywords: [
    'background jobs',
    'job orchestration',
    'distributed workers',
    'job queues',
    'scheduled jobs',
    'retry backoff',
    'background job infrastructure',
    'worker management',
    'async jobs',
    'JobOrc',
  ],
  openGraph: {
    title: `${LANDING_CONFIG.brand.name} — ${LANDING_CONFIG.brand.tagline}`,
    description:
      'Reliable execution infrastructure for asynchronous background work. Build, schedule, execute, retry, and observe background jobs without managing queues, workers, or cron infrastructure.',
    url: 'https://joborc.dev',
    siteName: 'JobOrc',
    locale: 'en_US',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: `${LANDING_CONFIG.brand.name} — ${LANDING_CONFIG.brand.tagline}`,
    description:
      'Reliable execution infrastructure for asynchronous background work. Build, schedule, execute, retry, and observe background jobs without managing queues, workers, or cron infrastructure.',
  },
};

export default function LandingPage() {
  return (
    <main className="flex min-h-screen flex-col bg-bg text-fg">
      <HeroSection />
      <div id="lifecycle">
        <FollowTheJobSection />
      </div>
      <div id="workloads">
        <RealWorkloadsSection />
      </div>
      <div id="sdk">
        <DeveloperExperienceSection />
      </div>
      <div id="reliability">
        <FailureRecoverySection />
      </div>
      <div id="observability">
        <OperationalVisibilitySection />
      </div>
      <div id="infrastructure">
        <InfrastructureCollapseSection />
      </div>
      <FinalCtaSection />
    </main>
  );
}
