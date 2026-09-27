import type { ReactNode } from 'react';
import { PublicSection } from '@/features/landing/components/public-section';
import { SectionEyebrow } from '@/features/landing/components/section-eyebrow';
import { cn } from '@/lib/utils';

export interface PublicPageHeaderProps {
  eyebrow: string;
  title: string;
  description?: string;
}

export function PublicPageHeader({ eyebrow, title, description }: PublicPageHeaderProps) {
  return (
    <div className="mb-10 max-w-2xl space-y-3 sm:mb-12">
      <SectionEyebrow>{eyebrow}</SectionEyebrow>
      <h1 className="text-balance font-sans text-3xl font-bold tracking-[-0.03em] text-fg sm:text-4xl">
        {title}
      </h1>
      {description ? (
        <p className="text-base leading-relaxed text-fg-secondary sm:text-[1.0625rem]">
          {description}
        </p>
      ) : null}
    </div>
  );
}

/**
 * Content page chrome for legal / about / pricing / contact / status.
 */
export function PublicPage({
  header,
  children,
  narrow = true,
}: {
  header: PublicPageHeaderProps;
  children: ReactNode;
  narrow?: boolean;
}) {
  return (
    <PublicSection className="border-b border-border py-12 sm:py-16" bleed>
      <div className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-8">
        <PublicPageHeader {...header} />
        <div className={narrow ? 'max-w-2xl' : undefined}>{children}</div>
      </div>
    </PublicSection>
  );
}

export function Prose({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'space-y-4 text-sm leading-relaxed text-fg-secondary sm:text-base',
        '[&>:first-child]:mt-0',
        '[&_h2]:mb-3 [&_h2]:mt-10 [&_h2]:font-sans [&_h2]:text-lg [&_h2]:font-semibold [&_h2]:tracking-tight [&_h2]:text-fg',
        '[&_h3]:mb-2 [&_h3]:mt-6 [&_h3]:font-sans [&_h3]:text-base [&_h3]:font-semibold [&_h3]:text-fg',
        '[&_ul]:list-disc [&_ul]:space-y-1.5 [&_ul]:pl-5',
        '[&_ol]:list-decimal [&_ol]:space-y-1.5 [&_ol]:pl-5',
        // Inline links only — do not restyle button/nav Links
        '[&_p_a]:text-brand [&_p_a]:underline-offset-2 hover:[&_p_a]:underline',
        '[&_li_a]:text-brand [&_li_a]:underline-offset-2 hover:[&_li_a]:underline',
        '[&_strong]:text-fg',
        // Inline code only — leave <pre><code> blocks alone
        '[&_p_code]:rounded-sm [&_p_code]:bg-surface-elevated [&_p_code]:px-1 [&_p_code]:py-0.5 [&_p_code]:font-mono [&_p_code]:text-xs [&_p_code]:text-fg',
        '[&_li_code]:rounded-sm [&_li_code]:bg-surface-elevated [&_li_code]:px-1 [&_li_code]:py-0.5 [&_li_code]:font-mono [&_li_code]:text-xs [&_li_code]:text-fg',
        className,
      )}
    >
      {children}
    </div>
  );
}
