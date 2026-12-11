// The one HTML escape for every email template (Wave 7, W7-shell-07).
//
// farm_name, job titles, uploaded filenames and admin-written rejection reasons
// all went raw into mail sent from hello@, so a listing titled
// `<img src=x onerror=…>` rendered as live markup in a seeker's inbox.
//
// Escape at the SINK — inside the template function, around the value, never on
// the handler's variable. The same raw strings also build plain-text subject
// lines, and a subject must not carry entities.
//
// Pure TS (no Deno or remote imports) so it unit-tests under vitest, same as
// _shared/leadGeo.ts.

export function escapeHtml(value: string | null | undefined): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}
