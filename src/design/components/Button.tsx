import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { cx } from './cx'
import css from './Button.module.css'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'danger' | 'light' | 'soft'
  size?: 'regular' | 'compact' | 'large'
  icon?: ReactNode
  block?: boolean
}

export function Button({
  variant = 'primary',
  size = 'regular',
  icon,
  block,
  className,
  children,
  type = 'button',
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cx(css.button, css[variant], css[size], block && css.block, className)}
      {...rest}
    >
      {icon}
      {children}
    </button>
  )
}

interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  label: string
  children: ReactNode
}

export function IconButton({ label, className, children, type = 'button', ...rest }: IconButtonProps) {
  return (
    <button type={type} aria-label={label} className={cx(css.iconButton, className)} {...rest}>
      {children}
    </button>
  )
}
