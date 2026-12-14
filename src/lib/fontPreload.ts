import type { LinksFunction } from 'react-router'

// The home and for-employers h1 (the LCP element) is Satoshi 900. Without a preload the
// browser finds the font only after the stylesheet parses, and LCP waits for the swap.
// crossOrigin is required: font fetches are CORS-mode, and a preload without it downloads
// the file twice. 900 only: preloading 500 and 700 as well measured no better.
// Its own module so for-employers can share it without importing routes/home (and Home).
export const preloadSatoshi900: LinksFunction = () => [
  {
    rel: 'preload',
    href: '/fonts/satoshi/Satoshi-900.woff2',
    as: 'font',
    type: 'font/woff2',
    crossOrigin: 'anonymous',
  },
]
