import type { ComponentPropsWithoutRef, ReactNode } from 'react';

type IconButtonProps = Omit<ComponentPropsWithoutRef<'button'>, 'children'> & {
  label: string;
  children: ReactNode;
  visualLabel?: string;
};

export function IconButton({ className = '', label, children, visualLabel, type = 'button', ...props }: IconButtonProps) {
  return (
    <button
      aria-label={label}
      className={`ui-icon-button ${className}`.trim()}
      type={type}
      {...props}
    >
      {children}
      {visualLabel ? <span className="ui-icon-button__label">{visualLabel}</span> : null}
    </button>
  );
}
