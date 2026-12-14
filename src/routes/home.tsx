import type { LinksFunction } from 'react-router'
import { Home } from '@/pages/Home'

// / — the landing page, server-rendered so a phone on rural data paints the hero from the
// HTML instead of waiting for the JS bundle (the catch-all, routes/spa.tsx, renders nothing
// on the server). No meta: root's tagsForPath('/') already supplies the homepage tags.
// The '/' entry stays in legacyRoutes so root's 404 check still matches it.

// The h1 is the LCP element and is Satoshi 900. Without a preload the browser finds the
// font only after the stylesheet parses, and LCP waits for the swap. crossOrigin is
// required: font fetches are CORS-mode, and a preload without it downloads the file twice.
// 900 only: preloading 500 and 700 as well (also above the fold) measured no better, as
// they compete with the JS for the same slow link.
export const links: LinksFunction = () => [
  {
    rel: 'preload',
    href: '/fonts/satoshi/Satoshi-900.woff2',
    as: 'font',
    type: 'font/woff2',
    crossOrigin: 'anonymous',
  },
]

export default function HomeRoute() {
  return <Home />
}
