import type { ButtonHTMLAttributes } from 'react'

export type ButtonVariant = 'primary' | 'secondary' | 'quiet' | 'danger'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
  size?: 'sm' | 'md'
  icon?: string
  busy?: boolean
}

function Button({
  variant = 'secondary',
  size = 'md',
  icon,
  busy = false,
  disabled,
  className = '',
  children,
  type = 'button',
  ...props
}: ButtonProps) {
  return (
    <button
      {...props}
      type={type}
      className={`ui-button ui-button-${variant} ui-button-${size}${className ? ` ${className}` : ''}`}
      disabled={disabled || busy}
      aria-busy={busy || undefined}
    >
      {busy ? (
        <span className="ui-button-spinner" aria-hidden="true" />
      ) : icon ? (
        <i className={`bi ${icon}`} aria-hidden="true" />
      ) : null}
      {children}
    </button>
  )
}

export default Button
