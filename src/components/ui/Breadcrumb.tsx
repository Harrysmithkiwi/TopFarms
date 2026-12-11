import { HTMLAttributes } from 'react'
import { cn } from '@/lib/utils'
import { ChevronRight, Bookmark, Share2 } from 'lucide-react'

interface BreadcrumbItem {
  label: string
  href?: string
}

interface BreadcrumbProps extends HTMLAttributes<HTMLElement> {
  items: BreadcrumbItem[]
  onSave?: () => void
  onShare?: () => void
  className?: string
}

export function Breadcrumb({ items, onSave, onShare, className, ...props }: BreadcrumbProps) {
  return (
    <nav
      className={cn(
        'bg-surface border-border flex h-[44px] items-center gap-2 border-b px-4',
        className,
      )}
      {...props}
    >
      {/* min-w-0 all the way down, or truncate on the last label does nothing: a flex item's
          default min-width is auto, so the job title pushes the Save/Share buttons off a
          phone instead of being clipped. */}
      <ol className="flex min-w-0 items-center gap-2">
        {items.map((item, index) => {
          const isLast = index === items.length - 1

          return (
            <li key={index} className={cn('flex items-center gap-2', isLast && 'min-w-0')}>
              {index > 0 && (
                <ChevronRight
                  size={14}
                  className="text-text-subtle flex-shrink-0"
                  aria-hidden="true"
                />
              )}
              {isLast || !item.href ? (
                <span className="font-body text-text min-w-0 truncate text-[13px] font-medium">
                  {item.label}
                </span>
              ) : (
                <a
                  href={item.href}
                  className={cn(
                    'font-body text-text-subtle hover:text-text flex-shrink-0 rounded-8 text-[13px] hover:underline',
                    'focus-visible:outline-brand focus-visible:outline-2 focus-visible:outline-offset-2',
                  )}
                >
                  {item.label}
                </a>
              )}
            </li>
          )
        })}
      </ol>

      <div className="ml-auto flex flex-shrink-0 items-center gap-1">
        {onSave && (
          <button
            type="button"
            onClick={onSave}
            className={cn(
              'inline-flex h-11 w-11 items-center justify-center rounded-8 md:h-9 md:w-9',
              'text-text-muted hover:text-text hover:bg-surface-2 transition-colors',
              'focus-visible:outline-brand focus-visible:outline-2 focus-visible:outline-offset-2',
            )}
            aria-label="Save job listing"
          >
            <Bookmark size={16} />
          </button>
        )}
        {onShare && (
          <button
            type="button"
            onClick={onShare}
            className={cn(
              'inline-flex h-11 w-11 items-center justify-center rounded-8 md:h-9 md:w-9',
              'text-text-muted hover:text-text hover:bg-surface-2 transition-colors',
              'focus-visible:outline-brand focus-visible:outline-2 focus-visible:outline-offset-2',
            )}
            aria-label="Share job listing"
          >
            <Share2 size={16} />
          </button>
        )}
      </div>
    </nav>
  )
}
