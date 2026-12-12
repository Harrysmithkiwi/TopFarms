import { expect, test } from 'vitest'
import { roleLabel } from '@/lib/constants'

test('roleLabel sentence-cases display text and leaves acronyms alone', () => {
  expect(roleLabel('Farm Manager')).toBe('Farm manager')
  expect(roleLabel('Swing-Over')).toBe('Swing-over')
  expect(roleLabel('2IC')).toBe('2IC')
  expect(roleLabel('Farm Hand')).toBe('Farm hand')
})
