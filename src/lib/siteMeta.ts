import type { MetaDescriptor } from 'react-router'

// One source for the tags every shared link needs. A route's meta REPLACES its parent's in
// React Router 7, so each route that has its own meta builds it from here rather than
// restating the site tags by hand (that is how og:image went missing everywhere).

export const ORIGIN = 'https://www.topfarms.co.nz'

// public/og-image.png, 1200x630. Crawlers need the absolute URL.
const OG_IMAGE: MetaDescriptor[] = [
  { property: 'og:image', content: `${ORIGIN}/og-image.png` },
  { property: 'og:image:width', content: '1200' },
  { property: 'og:image:height', content: '630' },
  { property: 'og:image:alt', content: 'TopFarms: farm jobs and farm staff across New Zealand' },
]

/**
 * Title, description, og and twitter tags for one page. `canonical` is opt-in: the root
 * default serves every gated route too, and those stay self-canonical (see root.tsx).
 */
export function pageTags({
  title,
  description,
  path,
  type = 'website',
  canonical = true,
}: {
  title: string
  description: string
  path: string
  type?: 'website' | 'article'
  canonical?: boolean
}): MetaDescriptor[] {
  const url = `${ORIGIN}${path}`
  return [
    { title },
    { name: 'description', content: description },
    { property: 'og:type', content: type },
    { property: 'og:site_name', content: 'TopFarms' },
    { property: 'og:title', content: title },
    { property: 'og:description', content: description },
    { property: 'og:url', content: url },
    ...OG_IMAGE,
    { name: 'twitter:card', content: 'summary_large_image' },
    ...(canonical ? [{ tagName: 'link', rel: 'canonical', href: url }] : []),
  ]
}

export const DEFAULT_PAGE = {
  title: 'TopFarms — farm jobs and farm staff',
  description:
    'TopFarms matches skilled farm workers with quality agricultural employers — dairy, sheep & beef, cropping, deer and mixed.',
}

// Pages served by the client-only catch-all. Their titles used to exist only in a
// client-side usePageMeta call, so the raw HTML (all a link preview reads) said "home".
// The pages read their strings from here too, so the two can't drift.
export const PAGE_META = {
  '/': DEFAULT_PAGE,
  '/for-employers': {
    title: 'For employers | TopFarms',
    description:
      'How posting a farm job on TopFarms works: post the whole job, applicants arrive matched, with the reason for each, and you decide who to ring. Every listing free.',
  },
  '/pricing': {
    title: 'Pricing | TopFarms',
    description:
      'Published pricing for farm job ads. Every listing free and unlimited, one placement fee of $200 to $800 + GST only if you hire, with a replacement guarantee. Workers never pay.',
  },
  '/terms': {
    title: 'Terms of service — TopFarms',
    description: 'The terms that govern use of TopFarms.',
  },
  '/privacy': {
    title: 'Privacy policy — TopFarms',
    description:
      'How TopFarms collects, uses, and protects your personal information under the New Zealand Privacy Act 2020.',
  },
  '/login': {
    title: 'Sign in | TopFarms',
    description: 'Sign in to your TopFarms account.',
  },
  '/signup': {
    title: 'Sign up | TopFarms',
    description: 'Create a free TopFarms account to find farm work or post agricultural jobs.',
  },
  '/about': {
    title: 'About | TopFarms',
    description:
      'TopFarms is a New Zealand farm jobs marketplace, run by farmers, for farmers. TopFarms Limited, Canterbury.',
  },
} as const satisfies Record<string, { title: string; description: string }>

/** Tags for a request path: a mapped page gets its own set and a canonical; anything else
 *  gets the site defaults with no canonical. */
export function tagsForPath(rawPath: string): MetaDescriptor[] {
  // /pricing/ is /pricing: a trailing slash must not fall back to the homepage card.
  const pathname = rawPath.replace(/\/+$/, '') || '/'
  const page = PAGE_META[pathname as keyof typeof PAGE_META]
  return page
    ? pageTags({ ...page, path: pathname })
    : pageTags({ ...DEFAULT_PAGE, path: pathname, canonical: false })
}
