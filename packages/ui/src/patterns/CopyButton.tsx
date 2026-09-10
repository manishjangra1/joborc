import React, { useState } from 'react';
import { IconButton } from '../primitives/IconButton.js';

export interface CopyButtonProps {
  value: string;
  label?: string;
  size?: 'sm' | 'md';
}

export const CopyButton: React.FC<CopyButtonProps> = ({
  value,
  label = 'Copy to clipboard',
  size = 'sm',
}) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard) {
        await navigator.clipboard.writeText(value);
      }
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  };

  return (
    <IconButton
      label={copied ? 'Copied!' : label}
      icon={copied ? 'check' : 'copy'}
      size={size}
      variant="ghost"
      onClick={handleCopy}
    />
  );
};
