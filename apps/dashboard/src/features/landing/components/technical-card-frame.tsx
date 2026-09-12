import React from 'react';
import { cn } from '@/lib/utils';

export interface TechnicalCardFrameProps {
  children: React.ReactNode;
  className?: string;
  containerClassName?: string;
}

/**
 * TechnicalCardFrame
 * 
 * Clean, lightweight wrapper for product preview consoles, code editors, and cards.
 */
export function TechnicalCardFrame({
  children,
  className,
  containerClassName,
}: TechnicalCardFrameProps) {
  return (
    <div className={cn('relative', containerClassName)}>
      <div className={cn('relative z-10', className)}>
        {children}
      </div>
    </div>
  );
}
