import type { ComponentPropsWithoutRef } from 'react';

type ButtonProps = ComponentPropsWithoutRef<'button'> & {
  tone?: 'primary' | 'secondary' | 'quiet';
};

export function Button({ className = '', tone = 'primary', type = 'button', ...props }: ButtonProps) {
  return (
    <button
      className={`ui-button ui-button--${tone} ${className}`.trim()}
      type={type}
      {...props}
    />
  );
}
