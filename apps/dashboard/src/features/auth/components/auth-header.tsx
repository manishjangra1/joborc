import { cn } from '@/lib/utils';

export interface AuthHeaderProps {
  title: string;
  subtitle: string;
  className?: string;
}

export function AuthHeader({ title, subtitle, className }: AuthHeaderProps) {
  return (
    <header className={cn('space-y-1.5 text-left', className)}>
      <h1 className="font-sans text-xl font-bold tracking-tight text-fg sm:text-[1.375rem]">
        {title}
      </h1>
      <p className="text-sm leading-relaxed text-fg-secondary">{subtitle}</p>
    </header>
  );
}
