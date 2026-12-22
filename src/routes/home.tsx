import { Home } from '@/pages/Home'
import { preloadSatoshi900 } from '@/lib/fontPreload'

// / — the landing page, server-rendered so a phone on rural data paints the hero from the
// HTML instead of waiting for the JS bundle (the catch-all, routes/spa.tsx, renders nothing
// on the server). No meta: root's tagsForPath('/') already supplies the homepage tags.
// The '/' entry stays in legacyRoutes so root's 404 check still matches it.
export const links = preloadSatoshi900

export default function HomeRoute() {
  return <Home />
}
