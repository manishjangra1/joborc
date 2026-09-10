import React from 'react';
import { CopyButton } from './CopyButton.js';

export interface CodeBlockProps {
  code: string;
  language?: string;
  showCopy?: boolean;
  className?: string;
  style?: React.CSSProperties;
}

export const CodeBlock: React.FC<CodeBlockProps> = ({
  code,
  language,
  showCopy = true,
  className,
  style,
}) => {
  return (
    <div
      className={className}
      style={{
        position: 'relative',
        backgroundColor: 'var(--jobinn-color-bg-emphasis)',
        color: 'var(--jobinn-color-fg-inverse)',
        border: '1px solid var(--jobinn-color-border-strong)',
        borderRadius: 'var(--jobinn-radius-md, 8px)',
        overflow: 'hidden',
        fontFamily: 'var(--jobinn-font-mono)',
        fontSize: '0.8125rem',
        ...style,
      }}
    >
      {(language || showCopy) && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: 'var(--jobinn-space-1, 4px) var(--jobinn-space-3, 12px)',
            borderBottom: '1px solid rgba(255, 255, 255, 0.1)',
            fontSize: '0.75rem',
            color: 'var(--jobinn-color-fg-subtle)',
          }}
        >
          <span>{language || 'code'}</span>
          {showCopy && <CopyButton value={code} size="sm" />}
        </div>
      )}
      <pre
        style={{
          margin: 0,
          padding: 'var(--jobinn-space-3, 12px) var(--jobinn-space-4, 16px)',
          overflowX: 'auto',
          fontFamily: 'inherit',
          fontSize: 'inherit',
          lineHeight: '1.5',
          fontVariantNumeric: 'tabular-nums',
          fontFeatureSettings: 'var(--jobinn-font-feature-tabular)',
        }}
      >
        <code>{code}</code>
      </pre>
    </div>
  );
};
