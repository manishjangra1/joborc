import Link from 'next/link';
import { AUTH_CONFIG } from '@/config/auth';
import { cn } from '@/lib/utils';

export interface AuthFooterProps {
  mode: 'login' | 'signup';
  className?: string;
}

export function AuthFooter({ mode, className }: AuthFooterProps) {
  const isLogin = mode === 'login';
  const config = isLogin ? AUTH_CONFIG.login : AUTH_CONFIG.signup;

  return (
    <footer
      className={cn(
        'flex flex-col items-center gap-2.5 text-center select-none',
        className,
      )}
    >
      <div className="flex flex-wrap items-center justify-center gap-1.5 text-xs text-fg-secondary">
        <span>{config.switchPrompt}</span>
        <Link
          href={config.switchHref}
          className="font-semibold text-fg underline-offset-4 transition-colors hover:underline"
        >
          {config.switchAction} →
        </Link>
      </div>

      <p className="max-w-sm text-[11px] leading-relaxed text-fg-muted">
        By continuing, you agree to JobOrc&apos;s{' '}
        <Link
          href={AUTH_CONFIG.legal.termsUrl}
          className="underline decoration-border underline-offset-2 transition-colors hover:text-fg"
        >
          {AUTH_CONFIG.legal.termsLabel}
        </Link>{' '}
        &amp;{' '}
        <Link
          href={AUTH_CONFIG.legal.privacyUrl}
          className="underline decoration-border underline-offset-2 transition-colors hover:text-fg"
        >
          {AUTH_CONFIG.legal.privacyLabel}
        </Link>
        .
      </p>
    </footer>
  );
}
