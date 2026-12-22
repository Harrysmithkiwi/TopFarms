import { ForEmployers } from '@/pages/ForEmployers'
import { preloadSatoshi900 } from '@/lib/fontPreload'

// /for-employers — server-rendered for the same reason as routes/home.tsx: a shared link
// should paint from the HTML, not wait on the bundle. Meta comes from root's tagsForPath.
// The legacyRoutes entry stays so root's 404 check still matches the path.
// Same Satoshi 900 headline as the homepage, so the same font preload. Imported from lib,
// not from ./home, which would drag the Home page chunk onto this one.
export const links = preloadSatoshi900

export default function ForEmployersRoute() {
  return <ForEmployers />
}
