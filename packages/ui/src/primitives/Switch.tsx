import React from 'react';

export interface SwitchProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label?: React.ReactNode;
}

export const Switch: React.FC<SwitchProps> = ({
  checked = false,
  disabled = false,
  label,
  onChange,
  className,
  style,
  ...rest
}) => {
  return (
    <label
      className={className}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 'var(--jobinn-space-2, 8px)',
        cursor: disabled ? 'not-allowed' : 'pointer',
        opacity: disabled ? 0.6 : 1,
        fontFamily: 'var(--jobinn-font-sans)',
        fontSize: 'var(--jobinn-text-body-sm-font-size, 0.875rem)',
        color: 'var(--jobinn-color-fg)',
        userSelect: 'none',
        ...style,
      }}
    >
      <span
        style={{
          position: 'relative',
          display: 'inline-block',
          width: '36px',
          height: '20px',
          backgroundColor: checked
            ? 'var(--jobinn-color-accent)'
            : 'var(--jobinn-color-border-strong)',
          borderRadius: 'var(--jobinn-radius-full, 9999px)',
          transition: 'background-color var(--jobinn-motion-duration-fast)',
        }}
      >
        <input
          type="checkbox"
          role="switch"
          checked={checked}
          disabled={disabled}
          onChange={onChange}
          style={{
            opacity: 0,
            width: 0,
            height: 0,
            position: 'absolute',
          }}
          {...rest}
        />
        <span
          style={{
            position: 'absolute',
            top: '2px',
            left: checked ? '18px' : '2px',
            width: '16px',
            height: '16px',
            backgroundColor: '#FFFFFF',
            borderRadius: '50%',
            transition: 'left var(--jobinn-motion-duration-fast) var(--jobinn-motion-ease-feedback)',
            boxShadow: 'var(--jobinn-shadow-1)',
          }}
        />
      </span>
      {label && <span>{label}</span>}
    </label>
  );
};
