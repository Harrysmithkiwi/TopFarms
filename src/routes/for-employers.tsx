import type { LinksFunction } from 'react-router'
import { ForEmployers } from '@/pages/ForEmployers'
import { links as homeLinks } from './home'

// /for-employers — server-rendered for the same reason as routes/home.tsx: a shared link
// should paint from the HTML, not wait on the bundle. Meta comes from root's tagsForPath.
// The legacyRoutes entry stays so root's 404 check still matches the path.
// Same Satoshi 900 headline as the homepage, so the same font preload.
export const links: LinksFunction = homeLinks

export default function ForEmployersRoute() {
  return <ForEmployers />
}
