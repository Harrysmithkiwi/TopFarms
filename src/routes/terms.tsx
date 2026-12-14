import type { MetaFunction } from 'react-router'
import { Terms } from '@/pages/legal/Terms'
import { tagsForPath } from '@/lib/siteMeta'

// /terms — server-rendered like /pricing: it used to come from the client-only catch-all,
// so the server sent an empty body. The legacyRoutes entry stays so root's 404 check
// still matches the path.
export const meta: MetaFunction = () => tagsForPath('/terms')

export default function TermsRoute() {
  return <Terms />
}
