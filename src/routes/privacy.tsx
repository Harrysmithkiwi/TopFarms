import type { MetaFunction } from 'react-router'
import { Privacy } from '@/pages/legal/Privacy'
import { tagsForPath } from '@/lib/siteMeta'

// /privacy — server-rendered like /pricing: it used to come from the client-only catch-all,
// so the server sent an empty body. The legacyRoutes entry stays so root's 404 check
// still matches the path.
export const meta: MetaFunction = () => tagsForPath('/privacy')

export default function PrivacyRoute() {
  return <Privacy />
}
