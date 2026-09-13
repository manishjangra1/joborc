import type { ReactNode } from 'react';
import { SectionBackground } from '@/features/landing/components/section-background';

export interface PublicPageHeaderProps {
  eyebrow: string;
  title: string;
  description?: string;
}

export function PublicPageHeader({ eyebrow, title, description }: PublicPageHeaderProps) {
  return (
    <div className="mx-auto max-w-3xl space-y-3 mb-10 sm:mb-12">
      <p className="text-[11px] font-mono uppercase tracking-widest text-brand">{eyebrow}</p>
      <h1 className="text-3xl font-bold tracking-tight text-fg sm:text-4xl">{title}</h1>
      {description ? (
        <p className="text-sm sm:text-base text-fg-secondary leading-relaxed">{description}</p>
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
    <SectionBackground className="py-12 sm:py-16 border-b border-border">
      <div className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-8">
        <PublicPageHeader {...header} />
        <div className={narrow ? 'mx-auto max-w-3xl' : undefined}>{children}</div>
      </div>
    </SectionBackground>
  );
}

export function Prose({ children }: { children: ReactNode }) {
  return (
    <div className="space-y-4 text-sm sm:text-base text-fg-secondary leading-relaxed [&_h2]:mt-10 [&_h2]:mb-3 [&_h2]:text-lg [&_h2]:font-semibold [&_h2]:text-fg [&_h3]:mt-6 [&_h3]:mb-2 [&_h3]:text-base [&_h3]:font-semibold [&_h3]:text-fg [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:space-y-1.5 [&_ol]:list-decimal [&_ol]:pl-5 [&_ol]:space-y-1.5 [&_a]:text-brand [&_a]:underline-offset-2 hover:[&_a]:underline [&_strong]:text-fg [&_code]:font-mono [&_code]:text-xs [&_code]:bg-surface-elevated [&_code]:px-1 [&_code]:py-0.5 [&_code]:rounded">
      {children}
    </div>
  );
}
