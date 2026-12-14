// The only Sentry names the app uses. observability.ts imports THIS module lazily instead
// of '@sentry/react' itself: it keeps the whole module namespace (`sentry = Sentry`), and
// a kept namespace cannot be tree-shaken, so the chunk carried Replay and rrweb that are
// never initialised (163 kB gzip, measured 2026-12-15). Naming the exports lets Rollup drop
// the rest. Add a name here before using it in observability.ts.
export { init, captureConsoleIntegration, captureException, setUser } from '@sentry/react'
