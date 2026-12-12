/**
 * Shared primitives ratchet (DECISIONS P4-1, 2026-12-12). Each overlay, spinner and
 * multi-line field goes through its primitive in src/components/ui/, so behaviour (focus,
 * Escape, reduced motion, show delay, labelling) is fixed once:
 *
 * - Dialog.tsx owns every modal: no raw role="dialog", aria-modal or Radix dialog import
 *   anywhere else.
 * - Pending.tsx owns every spinner: `animate-spin` is banned everywhere, since the global
 *   reduced-motion rule froze it into a static ring. Pending uses `.tf-spin`.
 * - Textarea.tsx owns every <textarea>.
 *
 * Static source scan, like craft-ratchet.test.ts. Comments are not sites.
 */
import { describe, it, expect } from 'vitest'
import { execFileSync } from 'node:child_process'
import { resolve } from 'node:path'

const SRC = resolve(__dirname, '..', 'src')

function sites(pattern: string, allow: string[]): string[] {
  try {
    return execFileSync('grep', ['-rnE', '--include=*.tsx', '--include=*.ts', pattern, SRC], {
      encoding: 'utf-8',
    })
      .trim()
      .split('\n')
      .filter(Boolean)
      .filter((l) => !/^[^:]*:\d+:\s*(\/\/|\*|\/\*|\{\/\*)/.test(l))
      .filter((l) => !allow.some((a) => l.startsWith(resolve(SRC, a) + ':')))
      .map((l) => l.replace(SRC + '/', ''))
  } catch {
    return [] // grep exits 1 on no match
  }
}

describe('shared primitives ratchet', () => {
  it('every modal goes through ui/Dialog', () => {
    const found = sites(`role=["']dialog["']|role=["']alertdialog["']|aria-modal|@radix-ui/react-dialog`, [
      'components/ui/Dialog.tsx',
    ])
    expect(found, `Raw dialogs; use Dialog or Sheet from @/components/ui/Dialog:\n${found.join('\n')}`).toEqual([])
  })

  it('no animate-spin anywhere (use Spinner / Pending / Button pending)', () => {
    const found = sites('animate-spin', [])
    expect(found, `animate-spin sites; use @/components/ui/Pending:\n${found.join('\n')}`).toEqual([])
  })

  it('every multi-line field goes through ui/Textarea', () => {
    const found = sites('<textarea', ['components/ui/Textarea.tsx'])
    expect(found, `Raw <textarea>; use Textarea from @/components/ui/Textarea:\n${found.join('\n')}`).toEqual([])
  })
})
