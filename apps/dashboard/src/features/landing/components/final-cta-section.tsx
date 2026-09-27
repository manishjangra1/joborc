import { LANDING_CONFIG } from '@/config/landing';
import { CTASection } from './cta-section';

export function FinalCtaSection() {
  const { finalCta } = LANDING_CONFIG;
  return (
    <CTASection
      headlineLine1={finalCta.headlineLine1}
      headlineLine2={finalCta.headlineLine2}
      primaryCta={finalCta.primaryCta}
      secondaryCta={finalCta.secondaryCta}
    />
  );
}
