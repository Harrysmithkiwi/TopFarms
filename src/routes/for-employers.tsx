import { ForEmployers } from '@/pages/ForEmployers'

// /for-employers — server-rendered for the same reason as routes/home.tsx: a shared link
// should paint from the HTML, not wait on the bundle. Meta comes from root's tagsForPath.
// The legacyRoutes entry stays so root's 404 check still matches the path.
export default function ForEmployersRoute() {
  return <ForEmployers />
}
