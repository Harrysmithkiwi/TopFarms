import type { MetaFunction } from 'react-router'
import { SignUp } from '@/pages/auth/SignUp'
import { PublicOnlyRoute } from '@/components/layout/PublicOnlyRoute'
import { tagsForPath } from '@/lib/siteMeta'

// /signup — its own module for the server meta (title, description, canonical), which the
// catch-all could not give it. Still client-rendered, like routes/spa.tsx (clientLoader +
// HydrateFallback, no server loader): PublicOnlyRoute decides on the client session, so
// the server could only ever render its skeleton. The legacyRoutes entry stays so root's
// 404 check still matches the path.
export const meta: MetaFunction = () => tagsForPath('/signup')

export async function clientLoader() {
  return null
}

export function HydrateFallback() {
  return null
}

export default function SignUpRoute() {
  return (
    <PublicOnlyRoute>
      <SignUp />
    </PublicOnlyRoute>
  )
}
