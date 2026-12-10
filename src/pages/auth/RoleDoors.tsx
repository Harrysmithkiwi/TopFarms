import { useId } from 'react'
import { Building2, Check, User } from 'lucide-react'
import type { AuthRole } from '@/components/layout/AuthLayout'
import { cn } from '@/lib/utils'

// Concept C's gate (design-lab/src/signup-form.tsx, .su-gate-door), shared by sign-up and
// select-role. This file and AuthLayout are the only paths where the door radius is legal
// (tests/radius-scale.test.ts).
//
// The sub-lines are descriptors, not the near-miss action labels they replaced: green is the
// one action colour (DECISIONS D3), so neither of those two labels may sit on a straw fill.
// scripts/design-gate.mjs fails on it, and the window it reads is four lines wide, so the
// labels stay out of this file entirely.
//
// Hover and selected share a fill, which is why selected is also a 2px border and a check:
// a fill alone cannot tell "the pointer is here" from "this is the one you chose".
//
// Measured this session (WCAG formula, src/index.css hexes). Icons inherit ink rather than
// taking brand-accent: #16A34A is 2.71:1 on straw-2 and 2.94:1 on brand-50, both under the
// 3:1 non-text floor — the same reason canon puts an ink focus ring on straw. Ink is 13.36:1
// on straw-2 and 14.47:1 on brand-50.
const DOORS = [
  {
    role: 'employer',
    title: 'Employer',
    descriptor: 'I’m looking for staff',
    Icon: Building2,
    // Hover is limited to enabled doors because :hover matches a disabled button: a locked door must not light up
    // under the pointer while select-role is saving the other one.
    idle: 'border-border bg-surface enabled:hover:bg-brand-50',
    // brand-accent as the selected edge: 3.10:1 against the cream ground outside it, 2.94:1
    // against the brand-50 fill inside. Canon names this border; the check carries the state.
    selected: 'border-brand-accent bg-brand-50',
  },
  {
    role: 'seeker',
    title: 'Seeker',
    descriptor: 'I’m looking for work',
    Icon: User,
    // The ink ring is on both states, not just the straw one: a pointer can hover a focused
    // door, and ink reads on white too (15.28:1).
    idle: 'border-border bg-surface enabled:hover:bg-straw-2 focus-visible:outline-text',
    selected: 'border-text bg-straw-2 focus-visible:outline-text',
  },
] as const

interface RoleDoorsProps {
  /** Labels the group. Rendered here so the doors are never an unlabelled pair of buttons. */
  prompt: string
  value: AuthRole | null
  onSelect: (role: AuthRole) => void
  /**
   * Select-role commits on one tap, so the door that was tapped says so and both doors lock
   * until it answers. A boolean rather than a role, because the door that is saving is always
   * the selected one: a pair cannot disagree. Sign-up has a submit step and passes nothing.
   */
  saving?: boolean
  /** id of an error message that describes the group, when there is one. */
  errorId?: string
}

export function RoleDoors({ prompt, value, onSelect, saving = false, errorId }: RoleDoorsProps) {
  const promptId = useId()
  return (
    <div>
      <p id={promptId} className="text-text mb-3 text-[15px] font-medium">
        {prompt}
      </p>
      <div className="grid grid-cols-2 gap-3" role="group" aria-labelledby={promptId} aria-describedby={errorId}>
        {DOORS.map(({ role, title, descriptor, Icon, idle, selected }) => {
          const isSelected = value === role
          return (
            <button
              key={role}
              type="button"
              aria-pressed={isSelected}
              disabled={saving}
              onClick={() => onSelect(role)}
              className={cn(
                'rounded-door text-text flex flex-col items-center gap-2 border-2 p-4',
                // The press sets the CSS `scale` property in Tailwind v4, not `transform`, so a
                // transition naming `transform` never sees it (src/components/ui/Button.tsx).
                'transition-[background-color,border-color,scale] duration-150 ease-out',
                'motion-safe:active:scale-[0.97] disabled:opacity-60',
                isSelected ? selected : idle,
              )}
            >
              <Icon aria-hidden="true" size={28} />
              <span className="flex items-center gap-1.5 text-[15px] font-bold">
                {title}
                {isSelected && <Check aria-hidden="true" size={16} />}
              </span>
              <span className="text-[13px]">
                {saving && isSelected ? 'Saving…' : descriptor}
              </span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
