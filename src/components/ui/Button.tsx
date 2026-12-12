import { forwardRef, type ButtonHTMLAttributes } from 'react'
import { buttonClasses, type ButtonSize, type ButtonVariant } from './buttonClasses'
import { Spinner, usePendingVisible } from './Pending'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
  size?: ButtonSize
  /** Work in flight: the button disables, says so to assistive tech, and shows a spinner
   *  after the Pending show delay. The label stays, so the button never changes width. */
  pending?: boolean
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ variant, size, className, children, pending, disabled, ...props }, ref) => {
    const spin = usePendingVisible(!!pending)
    return (
      <button
        ref={ref}
        className={buttonClasses({ variant, size, className })}
        disabled={disabled || pending}
        aria-busy={pending || undefined}
        {...props}
      >
        {spin && <Spinner size="sm" className="mr-2 -ml-1" />}
        {children}
      </button>
    )
  },
)

Button.displayName = 'Button'
