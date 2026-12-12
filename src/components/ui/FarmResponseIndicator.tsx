import { Eye } from 'lucide-react'

interface FarmResponseIndicatorProps {
  viewedAt: string | null
}

function formatTimeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime()
  const hours = Math.floor(diff / (1000 * 60 * 60))
  if (hours < 1) return 'less than an hour ago'
  if (hours < 24) return `${hours} hour${hours !== 1 ? 's' : ''} ago`
  const days = Math.floor(hours / 24)
  return `${days} day${days !== 1 ? 's' : ''} ago`
}

export function FarmResponseIndicator({ viewedAt }: FarmResponseIndicatorProps) {
  if (viewedAt) {
    return (
      <p className="font-body text-text-subtle mt-1 flex items-center gap-1.5 text-[12px]">
        <Eye className="inline-block h-3.5 w-3.5" aria-hidden="true" />
        Viewed by employer {formatTimeAgo(viewedAt)}
      </p>
    )
  }

  // No italic: Satoshi ships no italic face, so `italic` rendered a faux slant (W4-apps-13).
  return <p className="font-body text-text-subtle mt-1 text-[12px]">Not yet viewed</p>
}
