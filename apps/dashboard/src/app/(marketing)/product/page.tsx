import type { Metadata } from 'next';
import { PRODUCT_CONFIG } from '@/config/product';
import { PUBLIC_SITE } from '@/config/public-routes';
import { ArchitectureFlow } from '@/features/landing/components/architecture-flow';
import { CTASection } from '@/features/landing/components/cta-section';
import { PublicSection } from '@/features/landing/components/public-section';
import { SectionEyebrow } from '@/features/landing/components/section-eyebrow';

export const metadata: Metadata = {
  title: PRODUCT_CONFIG.meta.title,
  description: PRODUCT_CONFIG.meta.description,
  openGraph: {
    title: PRODUCT_CONFIG.meta.title,
    description: PRODUCT_CONFIG.meta.description,
    url: `${PUBLIC_SITE.origin}/product`,
    siteName: PUBLIC_SITE.siteName,
    type: 'website',
  },
};

export default function ProductPage() {
  const { hero, flow, capabilities, cta } = PRODUCT_CONFIG;

  return (
    <main className="flex min-h-0 flex-col text-fg">
      <PublicSection className="border-b border-border py-14 sm:py-20">
        <div className="max-w-2xl">
          <SectionEyebrow>{hero.eyebrow}</SectionEyebrow>
          <h1 className="mt-3 text-balance font-sans text-3xl font-bold tracking-[-0.035em] text-fg sm:text-4xl lg:text-5xl">
            {hero.headline}
          </h1>
          <p className="mt-4 max-w-xl text-base leading-relaxed text-fg-secondary sm:text-lg">
            {hero.subheading}
          </p>
        </div>
      </PublicSection>

      <PublicSection tone="subtle" className="py-14 sm:py-20">
        <div className="max-w-2xl">
          <SectionEyebrow>{flow.eyebrow}</SectionEyebrow>
          <h2 className="mt-3 text-balance font-sans text-2xl font-bold tracking-[-0.03em] text-fg sm:text-3xl">
            {flow.headline}
          </h2>
        </div>
        <div className="mt-10">
          <ArchitectureFlow steps={flow.steps} />
        </div>
      </PublicSection>

      <PublicSection className="py-14 sm:py-20">
        <div className="max-w-2xl">
          <SectionEyebrow>{capabilities.eyebrow}</SectionEyebrow>
          <h2 className="mt-3 text-balance font-sans text-2xl font-bold tracking-[-0.03em] text-fg sm:text-3xl">
            {capabilities.headline}
          </h2>
        </div>

        <ul className="mt-10 grid grid-cols-1 gap-px border border-border bg-border sm:grid-cols-2 lg:grid-cols-3">
          {capabilities.items.map((item) => (
            <li key={item.id} className="bg-surface p-5 sm:p-6">
              <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-fg-muted">
                {item.id}
              </p>
              <h3 className="mt-2 font-sans text-base font-semibold tracking-tight text-fg">
                {item.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-fg-secondary">{item.detail}</p>
            </li>
          ))}
        </ul>
      </PublicSection>

      <CTASection
        headlineLine1={cta.headlineLine1}
        headlineLine2={cta.headlineLine2}
        primaryCta={cta.primaryCta}
        secondaryCta={cta.secondaryCta}
      />
    </main>
  );
}
