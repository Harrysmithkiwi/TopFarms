import { useLayoutEffect, useRef, type ReactNode } from 'react'
import * as RadixDialog from '@radix-ui/react-dialog'
import { X } from 'lucide-react'
import { cn } from '@/lib/utils'

/**
 * The one modal surface (DECISIONS P4-1). Every overlay in the app goes through this file:
 * `tests/shared-primitives-ratchet.test.ts` fails on a raw `role="dialog"`, `aria-modal` or a
 * direct Radix dialog import anywhere else.
 *
 * Radix owns the behaviour (focus in, Tab trapped, Escape, focus back to the trigger, the
 * rest of the page inert). This file owns the material:
 * - an ink scrim, never black (canon: tinted neutrals);
 * - a white panel at radius 16 with the overlay elevation;
 * - motion under 300ms on the canon curve: 200ms in, 150ms out, scale 0.97 → 1 plus a fade
 *   for the centred dialog, a 240ms slide for sheets. Reduced motion is a fade only
 *   (`.tf-dialog*` in index.css).
 *
 * `tone="destructive"` is for irreversible actions: role `alertdialog`, no dismiss on an
 * outside click, and no corner close (Cancel is the way out). Use it for archive and
 * delete; use the default for everything else.
 */

type Size = 'sm' | 'md' | 'lg'
const WIDTH: Record<Size, string> = { sm: 'max-w-sm', md: 'max-w-md', lg: 'max-w-xl' }

interface DialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: ReactNode
  /** One line under the title. Linked as the dialog's description. */
  description?: ReactNode
  children?: ReactNode
  /** Actions row, pinned under the scrolling body. Wrap buttons in it as they are. */
  footer?: ReactNode
  size?: Size
  tone?: 'default' | 'destructive'
  /** A leading icon beside the title (decorative; given aria-hidden here). */
  icon?: ReactNode
  /** Visually hide the title (it still names the dialog). */
  hideTitle?: boolean
  className?: string
  /** Where focus lands on open. Defaults to the first focusable element. */
  initialFocus?: React.RefObject<HTMLElement | null>
}

const scrim = 'tf-scrim bg-text/40 fixed inset-0 z-40'


/**
 * Radix returns focus to its own Trigger on close. Almost every dialog here is opened by a
 * button outside it (no Trigger), so focus fell to <body> and a keyboard user lost their
 * place (W6 ticket A). Remember what had focus when `open` turned true, and go back to it.
 */
function useReturnFocus(open: boolean) {
  const opener = useRef<HTMLElement | null>(null)
  // Layout effect: runs before Radix moves focus into the content (its FocusScope uses a
  // passive effect), so activeElement is still the opener.
  useLayoutEffect(() => {
    if (open) opener.current = document.activeElement as HTMLElement | null
  }, [open])
  return (e: Event) => {
    const el = opener.current
    opener.current = null
    if (el && el !== document.body && el.isConnected) {
      e.preventDefault()
      el.focus()
    }
  }
}

export function Dialog({
  open,
  onOpenChange,
  title,
  description,
  children,
  footer,
  size = 'md',
  tone = 'default',
  icon,
  hideTitle,
  className,
  initialFocus,
}: DialogProps) {
  const destructive = tone === 'destructive'
  const onCloseAutoFocus = useReturnFocus(open)
  return (
    <RadixDialog.Root open={open} onOpenChange={onOpenChange}>
      <RadixDialog.Portal>
        <RadixDialog.Overlay className={scrim} />
        <RadixDialog.Content
          role={destructive ? 'alertdialog' : 'dialog'}
          aria-modal="true"
          onCloseAutoFocus={onCloseAutoFocus}
          onPointerDownOutside={destructive ? (e) => e.preventDefault() : undefined}
          onOpenAutoFocus={
            initialFocus
              ? (e) => {
                  e.preventDefault()
                  initialFocus.current?.focus()
                }
              : undefined
          }
          className={cn(
            'tf-dialog bg-surface shadow-overlay fixed top-1/2 left-1/2 z-50 flex max-h-[calc(100dvh-2rem)] w-[calc(100vw-2rem)] -translate-x-1/2 -translate-y-1/2 flex-col rounded-16',
            WIDTH[size],
            className,
          )}
          {...(description ? {} : { 'aria-describedby': undefined })}
        >
          <div className={cn('flex items-start gap-3 px-6 pt-6', hideTitle ? 'pb-0' : 'pb-4')}>
            {icon && (
              <span aria-hidden="true" className="mt-0.5 flex shrink-0">
                {icon}
              </span>
            )}
            <div className="min-w-0 flex-1">
              <RadixDialog.Title
                className={cn(
                  'font-body text-text text-[17px] leading-[23px] font-bold text-balance',
                  hideTitle && 'sr-only',
                )}
              >
                {title}
              </RadixDialog.Title>
              {description && (
                <RadixDialog.Description className="text-text-muted mt-1 text-sm text-pretty">
                  {description}
                </RadixDialog.Description>
              )}
            </div>
            {!destructive && (
              <RadixDialog.Close
                aria-label="Close"
                className="text-text-muted hover:bg-surface-2 hover:text-text -mt-2.5 -mr-2.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition-colors duration-150"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </RadixDialog.Close>
            )}
          </div>
          {children && <div className="min-h-0 flex-1 overflow-y-auto px-6 pb-2">{children}</div>}
          {footer && (
            <div className="flex flex-col-reverse gap-3 px-6 pt-4 pb-6 sm:flex-row sm:justify-end [&>*]:sm:min-w-28">
              {footer}
            </div>
          )}
          {!footer && <div className="pb-4" />}
        </RadixDialog.Content>
      </RadixDialog.Portal>
    </RadixDialog.Root>
  )
}

/** A Close control that renders the caller's button as the dismiss (Cancel, Go back). */
// eslint-disable-next-line react-refresh/only-export-components -- deliberate: the primitive and its helpers ship together; HMR full-reload is fine
export const DialogClose = RadixDialog.Close

interface SheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Names the sheet. Shown as the header label unless `hideTitle`. */
  title: string
  side?: 'left' | 'right'
  children: ReactNode
  footer?: ReactNode
  hideTitle?: boolean
  /** A control that opens the sheet, rendered in place (asChild). */
  trigger?: ReactNode
  className?: string
}

/**
 * A full-height side panel: filter drawers on phones, admin record drawers, the admin
 * mobile nav. Same behaviour contract as Dialog.
 */
export function Sheet({
  open,
  onOpenChange,
  title,
  side = 'right',
  children,
  footer,
  hideTitle,
  trigger,
  className,
}: SheetProps) {
  const returnFocus = useReturnFocus(open)
  return (
    <RadixDialog.Root open={open} onOpenChange={onOpenChange}>
      {trigger && <RadixDialog.Trigger asChild>{trigger}</RadixDialog.Trigger>}
      <RadixDialog.Portal>
        <RadixDialog.Overlay className={scrim} />
        <RadixDialog.Content
          aria-modal="true"
          aria-describedby={undefined}
          data-side={side}
          // With a Trigger, Radix already returns focus to it.
          onCloseAutoFocus={trigger ? undefined : returnFocus}
          className={cn(
            'tf-sheet bg-surface shadow-overlay fixed top-0 bottom-0 z-50 flex w-full max-w-[420px] flex-col',
            side === 'right' ? 'right-0' : 'left-0',
            className,
          )}
        >
          <div
            className={cn(
              'border-border flex h-14 shrink-0 items-center justify-between gap-3 border-b px-4 sm:px-6',
              hideTitle && 'justify-end',
            )}
          >
            <RadixDialog.Title
              className={cn('text-text truncate text-sm font-bold', hideTitle && 'sr-only')}
            >
              {title}
            </RadixDialog.Title>
            <RadixDialog.Close
              aria-label="Close"
              className="text-text-muted hover:bg-surface-2 hover:text-text -mr-2 flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition-colors duration-150"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </RadixDialog.Close>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto">{children}</div>
          {footer && <div className="border-border shrink-0 border-t px-4 py-4 sm:px-6">{footer}</div>}
        </RadixDialog.Content>
      </RadixDialog.Portal>
    </RadixDialog.Root>
  )
}
