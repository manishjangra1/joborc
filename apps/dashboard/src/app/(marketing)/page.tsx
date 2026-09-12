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
import { TechnicalDivider } from '@/features/landing/components/technical-divider';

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
    <div className="relative flex min-h-screen flex-col bg-bg text-fg selection:bg-brand/20">
      {/* 1. Navigation */}
      <LandingNavbar />

      {/* 2. Hero with Mental Model Execution Transit Visualizer (Grid + Radial Glow) */}
      <HeroSection />

      {/* Technical Divider 01 */}
      <TechnicalDivider label="01 // PIPELINE" tag="[SYNC:RAFT]" />

      {/* 3. Product Workflow: From Enqueue to Completion & State Machine (Pipeline Tracks) */}
      <WorkflowFlowSection />

      {/* Technical Divider 02 */}
      <TechnicalDivider label="02 // PRIMITIVES" tag="[ISOLATION:STRICT]" />

      {/* 4. Core Capabilities (Asymmetric Layout & Product Surfaces over Precision Grid) */}
      <CapabilitiesSection />

      {/* Technical Divider 03 */}
      <TechnicalDivider label="03 // RUNTIME" tag="[SDK:POLYGLOT]" />

      {/* 5. Developer Experience (SDK Code Console with Terminal Scanlines) */}
      <DeveloperExperienceSection />

      {/* Technical Divider 04 */}
      <TechnicalDivider label="04 // TELEMETRY" tag="[TRACE:100%]" />

      {/* 6. Operational Visibility (Realistic Execution Console with Observability Streams) */}
      <OperationalVisibilitySection />

      {/* Technical Divider 05 */}
      <TechnicalDivider label="05 // RESILIENCE" tag="[RECOVERY:AUTO]" />

      {/* 7. Reliability & Failure Handling (Retry Recovery Progression with State Graph) */}
      <ReliabilitySection />

      {/* Technical Divider 06 */}
      <TechnicalDivider label="06 // ARCHITECTURE" tag="[SPEC:HARDENED]" />

      {/* 8. Infrastructure Scope (Comparison Matrix over Matrix Alignment Grid) */}
      <InfrastructureScopeSection />

      {/* 9. Final Call to Action (Focal Glow & Bounded Framing) */}
      <FinalCtaSection />

      {/* 10. Footer */}
      <LandingFooter />
    </div>
  );
}
