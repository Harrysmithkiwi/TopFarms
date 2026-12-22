import type { MetaFunction } from 'react-router'
import { About } from '@/pages/About'
import { tagsForPath } from '@/lib/siteMeta'

// /about — server-rendered like /pricing: it used to come from the client-only catch-all,
// so the server sent an empty body. The legacyRoutes entry stays so root's 404 check
// still matches the path.
export const meta: MetaFunction = () => tagsForPath('/about')

export default function AboutRoute() {
  return <About />
}
