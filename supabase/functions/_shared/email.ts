// The one email system (Wave 7). Every transactional email renders through here.
//
// Escaping (W7-shell-07): escape at the SINK, inside the template, around the value,
// never on the handler's variable. The same raw strings also build plain-text subject
// lines, and a subject must not carry entities.
//
// Material is v3.0 (docs/_canonical/Brand_and_Design.md, src/index.css), as literal hexes
// because mail clients cannot read CSS variables. Font stack and the mso override are
// .planning/_archive/2026-12-13/design-uplift/research/email-font-fallback.md §3-4: no Satoshi @font-face,
// weights 400/700 only.
//
// Pure TS (no Deno or remote imports) so it unit-tests under vitest, same as
// _shared/leadGeo.ts. The one runtime read (appUrl) goes through globalThis.

export function escapeHtml(value: string | number | null | undefined): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

export const esc = escapeHtml

/** Prod is www; the apex 308s, which cost every CTA a redirect hop (W7-shell-17). */
export function appUrl(): string {
  const env = (globalThis as { Deno?: { env: { get(k: string): string | undefined } } }).Deno?.env
  return env?.get('APP_URL') || env?.get('PUBLIC_SITE_URL') || 'https://www.topfarms.co.nz'
}

// v3.0 hexes. Each pair used below is contrast-checked in the Wave 7 handoff.
export const C = {
  ground: '#FAF8F1',
  card: '#FFFFFF',
  ink: '#12241A',
  muted: '#3F4C44',
  subtle: '#5C6A60',
  divider: '#DFDCCF',
  primary: '#15803D',
  primaryDark: '#14532D',
} as const

export const FONT = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif"

// Dark mode: we declare light+dark and give clients that honour prefers-color-scheme
// (Apple Mail, iOS, Outlook.com) a deliberate dark palette. Clients that force-invert
// (Gmail apps) still get legible pairs: every text colour sits on a solid ground, and
// the button is white on green, which survives inversion.
const DARK_CSS = `
@media (prefers-color-scheme: dark) {
  .tf-ground { background-color:#12241A !important; }
  .tf-card { background-color:#14532D !important; }
  .tf-ink { color:#F3F5F0 !important; }
  .tf-muted, .tf-foot { color:#D6E7DC !important; }
  .tf-mark, .tf-link { color:#86EFAC !important; }
  .tf-rule { border-color:#15803D !important; }
}
[data-ogsc] .tf-ink { color:#F3F5F0 !important; }
[data-ogsc] .tf-muted, [data-ogsc] .tf-foot { color:#D6E7DC !important; }
[data-ogsc] .tf-mark, [data-ogsc] .tf-link { color:#86EFAC !important; }
a { color:${C.primary}; }
`

const P_STYLE = `margin:0 0 16px;font-family:${FONT};font-size:16px;line-height:24px;font-weight:400;`

/** A body paragraph. `html` must already be escaped. */
export function para(html: string): string {
  return `<p class="tf-ink" style="${P_STYLE}color:${C.ink};">${html}</p>`
}

/** A quieter paragraph: context, reassurance, next steps. `html` must already be escaped. */
export function note(html: string): string {
  return `<p class="tf-muted" style="${P_STYLE}color:${C.muted};">${html}</p>`
}

/** An inline link inside a paragraph. Both values are escaped here. */
export function link(href: string, label: string): string {
  return `<a href="${esc(href)}" class="tf-link" style="color:${C.primary};text-decoration:underline;">${esc(label)}</a>`
}

/** Long unbroken tokens (filenames, emails, reasons) must wrap, not widen the card. */
export function wrapToken(html: string): string {
  return `<span style="word-break:break-word;overflow-wrap:anywhere;">${html}</span>`
}

/**
 * Bulletproof button: the green comes from the cell's bgcolor, so Word-engine Outlook
 * (which ignores padding and radius on <a>) still draws a green block with white text
 * (W7-shell-05). 44px tall: line-height 44 on the link, height 44 on the cell. Pill
 * radius per v3.0 (W7-shell-04); Outlook squares it, which is the accepted degrade.
 */
export function ctaButton(href: string, label: string): string {
  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="border-collapse:separate;">
  <tr>
    <td align="center" valign="middle" height="44" bgcolor="${C.primary}" style="height:44px;border-radius:9999px;background-color:${C.primary};mso-padding-alt:0 28px;">
      <a href="${esc(href)}" style="display:inline-block;padding:0 28px;line-height:44px;font-family:${FONT};font-size:16px;font-weight:700;color:#FFFFFF;text-decoration:none;border-radius:9999px;">${esc(label)}</a>
    </td>
  </tr>
</table>`
}

export interface EmailParts {
  /** Inbox preview line. Plain text; escaped here. */
  preheader: string
  /** Plain text; escaped here. */
  heading: string
  /** Pre-escaped HTML built from para()/note()/link(). */
  body: string
  cta?: { href: string; label: string }
  /** Pre-escaped HTML. Sits on the ground, below the card. */
  footer: string
}

/** The one wrapper. Table layout, 600px max, every layout table role="presentation". */
export function emailShell({ preheader, heading, body, cta, footer }: EmailParts): string {
  // Filler stops the client pulling body text into the preview after the preheader.
  const filler = '&#847;&zwnj;&nbsp;'.repeat(40)
  return `<!DOCTYPE html>
<html lang="en" xmlns="http://www.w3.org/1999/xhtml" xmlns:o="urn:schemas-microsoft-com:office:office">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta http-equiv="X-UA-Compatible" content="IE=edge">
  <meta name="color-scheme" content="light dark">
  <meta name="supported-color-schemes" content="light dark">
  <meta name="x-apple-disable-message-reformatting">
  <title>${esc(heading)}</title>
  <style>${DARK_CSS}</style>
  <!--[if gte mso 9]><style>body,table,td,p,a,h1,h2,h3,span{font-family:'Segoe UI',Arial,sans-serif !important;}</style><![endif]-->
</head>
<body class="tf-ground" style="margin:0;padding:0;width:100%;background-color:${C.ground};-webkit-text-size-adjust:100%;">
  <div style="display:none;max-height:0;max-width:0;overflow:hidden;opacity:0;mso-hide:all;font-size:1px;line-height:1px;color:${C.ground};">${esc(preheader)}${filler}</div>
  <table role="presentation" class="tf-ground" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${C.ground}" style="background-color:${C.ground};">
    <tr>
      <td align="center" style="padding:32px 16px;">
        <!--[if mso]><table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0"><tr><td><![endif]-->
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;">
          <tr>
            <td style="padding:0 8px 20px;font-family:${FONT};font-size:18px;line-height:24px;font-weight:700;letter-spacing:-0.01em;">
              <span class="tf-mark" style="color:${C.primaryDark};">TopFarms</span>
            </td>
          </tr>
          <tr>
            <td class="tf-card" bgcolor="${C.card}" style="background-color:${C.card};border-radius:16px;padding:32px;">
              <h1 class="tf-ink" style="margin:0 0 20px;font-family:${FONT};font-size:24px;line-height:30px;font-weight:700;letter-spacing:-0.01em;color:${C.ink};">${esc(heading)}</h1>
              ${body}
              ${cta ? `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin-top:8px;"><tr><td>${ctaButton(cta.href, cta.label)}</td></tr></table>` : ''}
            </td>
          </tr>
          <tr>
            <td class="tf-foot" style="padding:20px 8px 0;font-family:${FONT};font-size:13px;line-height:20px;font-weight:400;color:${C.subtle};">
              ${footer}
            </td>
          </tr>
        </table>
        <!--[if mso]></td></tr></table><![endif]-->
      </td>
    </tr>
  </table>
</body>
</html>`
}

const ENTITIES: Record<string, string> = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': "'", '&nbsp;': ' ' }

/** Our own markup to plain text. Only ever fed templates built from this module. */
export function htmlToText(html: string): string {
  return html
    .replace(/<a\s[^>]*href="([^"]*)"[^>]*>([\s\S]*?)<\/a>/gi, (_m, href, label) => {
      const bare = href.replace(/^(mailto:|https?:\/\/)/, '')
      if (label.trim() !== bare) return `${label} (${href})`
      return href.startsWith('mailto:') ? label : href
    })
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|h\d|tr|table)>/gi, '\n\n')
    .replace(/<\/t[dh]>/gi, '  ')
    .replace(/<[^>]+>/g, '')
    .replace(/&(amp|lt|gt|quot|#39|nbsp);/g, (e) => ENTITIES[e])
    .replace(/[ \t]+/g, ' ')
    .replace(/ *\n */g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

export interface RenderedEmail {
  subject: string
  html: string
  text: string
}

/** HTML plus its plain-text alternative (W7-shell-08), from one set of parts. */
export function renderEmail(subject: string, parts: EmailParts): RenderedEmail {
  const cta = parts.cta ? `\n\n${parts.cta.label}: ${parts.cta.href}` : ''
  const text = `${parts.heading}\n\n${htmlToText(parts.body)}${cta}\n\n--\n${htmlToText(parts.footer)}\n`
  return { subject, html: emailShell(parts), text }
}

/** Standard footer for seeker and employer mail. `reason` is plain text; escaped here. */
export function standardFooter(reason: string): string {
  const site = appUrl()
  return `${esc(reason)} Questions? Reply to this email or visit ${link(site, site.replace(/^https?:\/\//, ''))}.`
}
