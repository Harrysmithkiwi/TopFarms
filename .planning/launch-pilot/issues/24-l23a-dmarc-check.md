---
status: done
owner: 'C'
needed_by: 'Fri 15 Jan'
blocked_by: []
done_when: 'A test send from hello@ shows `dmarc=pass` in the headers'
---

# L-23a · DMARC pass

Record exists, `p=none`.

Evidence: `audit-2026-12-13.md` § 3. Rulings: map G-1..G-3.

## Comments

- 2026-12-13: Proved from a real hello@ send (harvest digest, 2026-11-05, via Resend): Gmail Authentication-Results show `dkim=pass header.i=@topfarms.co.nz header.s=resend`, `spf=pass` (send.topfarms.co.nz), `dmarc=pass (p=NONE)`. No new test send needed.
