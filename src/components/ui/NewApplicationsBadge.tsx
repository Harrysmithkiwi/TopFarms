import { Tag } from '@/components/ui/Tag'
import { cn } from '@/lib/utils'

/**
 * "3 new" for unopened applications (src/lib/newApplicants.ts). Renders nothing for zero,
 * so loading, error and nothing-new all leave the link as it was. The words are visible
 * and the screen-reader text finishes the sentence: never colour alone.
 */
export function NewApplicationsBadge({ count, className }: { count: number; className?: string }) {
  if (count <= 0) return null
  return (
    <Tag variant="blue" className={cn('tabular-nums', className)}>
      {count} new <span className="sr-only">{count === 1 ? 'application' : 'applications'}</span>
    </Tag>
  )
}
