import React from 'react';
import { cn } from '@/lib/utils';

export interface LogoMarkProps extends React.SVGProps<SVGSVGElement> {
  size?: number;
  className?: string;
}

/** Monochrome mark — black plate, white glyph (matches app B&W UI). */
export function LogoMark({ size = 32, className, ...props }: LogoMarkProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 128 128"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn('shrink-0 select-none', className)}
      {...props}
    >
      <rect
        x="4"
        y="4"
        width="120"
        height="120"
        rx="22"
        fill="#0A0A0A"
        stroke="rgba(255, 255, 255, 0.4)"
        strokeWidth="4"
      />
      {/* Glyph scaled to fill the plate with Burnt Signal Orange terminal node */}
      <circle cx="38" cy="38" r="11" fill="#F5F5F5" />
      <path
        d="M38 38H78C94 38 104 48 104 64C104 80 94 90 78 90H54"
        stroke="#F5F5F5"
        strokeWidth="12"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="54" cy="90" r="11" fill="var(--joborc-color-brand)" />
    </svg>
  );
}

export interface LogoProps {
  className?: string;
  markSize?: number;
  showText?: boolean;
}

export function Logo({ className, markSize = 32, showText = true }: LogoProps) {
  return (
    <div className={cn('inline-flex items-center gap-2.5 select-none', className)}>
      <LogoMark size={markSize} />
      {showText && (
        <span className="font-semibold text-base tracking-tight text-fg font-sans">
          JobOrc
        </span>
      )}
    </div>
  );
}
