import { cn } from '@/lib/utils'

interface ProgressBarProps {
  progress: number
  className?: string
}

/** Green-only fill: never a red or amber grade. Animates transform, not width (no layout). */
export function ProgressBar({ progress, className }: ProgressBarProps) {
  const clampedProgress = Math.min(100, Math.max(0, progress))

  return (
    <div className={cn('bg-border h-1 w-full overflow-hidden rounded-full', className)}>
      <div
        className="bg-brand h-full w-full origin-left transition-transform duration-300 ease-out motion-reduce:transition-none"
        style={{ transform: `scaleX(${clampedProgress / 100})` }}
      />
    </div>
  )
}
