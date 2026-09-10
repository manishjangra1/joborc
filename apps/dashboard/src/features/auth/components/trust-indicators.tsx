'use client';

import React from 'react';
import { Activity, Key, Lock, ShieldCheck } from 'lucide-react';
import { AUTH_CONFIG, type TrustBadgeConfig } from '@/config/auth';
import { cn } from '@/lib/utils';

export interface TrustIndicatorsProps {
  badges?: TrustBadgeConfig[];
  className?: string;
}

function TrustIcon({ icon }: { icon: TrustBadgeConfig['icon'] }) {
  const iconProps = { className: 'h-3.5 w-3.5 shrink-0 text-fg-muted' };
  switch (icon) {
    case 'shield':
      return <ShieldCheck {...iconProps} />;
    case 'lock':
      return <Lock {...iconProps} />;
    case 'activity':
      return <Activity {...iconProps} />;
    case 'key':
      return <Key {...iconProps} />;
    default:
      return <ShieldCheck {...iconProps} />;
  }
}

export function TrustIndicators({
  badges = AUTH_CONFIG.trustBadges,
  className,
}: TrustIndicatorsProps) {
  return (
    <div
      className={cn(
        'grid grid-cols-2 sm:grid-cols-4 gap-2 pt-6 border-t border-border/70',
        className
      )}
    >
      {badges.map((badge) => (
        <div
          key={badge.id}
          className="flex items-center justify-center sm:justify-start gap-1.5 text-[11px] text-fg-muted font-medium select-none font-sans"
        >
          <TrustIcon icon={badge.icon} />
          <span className="truncate">{badge.label}</span>
        </div>
      ))}
    </div>
  );
}
