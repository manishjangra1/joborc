import React from 'react';
import { cn } from '@/lib/utils';

export interface LogoMarkProps extends React.SVGProps<SVGSVGElement> {
  size?: number;
  className?: string;
}

export function LogoMark({ size = 24, className, ...props }: LogoMarkProps) {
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
        x="12"
        y="12"
        width="104"
        height="104"
        rx="26"
        fill="#111111"
        stroke="rgba(217, 255, 63, 0.3)"
        strokeWidth="3"
      />
      <circle cx="42" cy="42" r="8" fill="#D9FF3F" />
      <path
        d="M42 42H72C84 42 92 50 92 62C92 74 84 82 72 82H54"
        stroke="#D9FF3F"
        strokeWidth="8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="54" cy="82" r="8" fill="#D9FF3F" />
    </svg>
  );
}

export interface LogoProps {
  className?: string;
  markSize?: number;
  showText?: boolean;
}

export function Logo({ className, markSize = 24, showText = true }: LogoProps) {
  return (
    <div className={cn('inline-flex items-center gap-2 select-none', className)}>
      <LogoMark size={markSize} />
      {showText && (
        <span className="font-semibold text-sm tracking-tight text-fg font-sans">
          Jobinn
        </span>
      )}
    </div>
  );
}
