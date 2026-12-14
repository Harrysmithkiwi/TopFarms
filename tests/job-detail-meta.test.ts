/**
 * /jobs/:id meta for a live listing: the branch every shared job link takes. The share
 * card tags come from siteMeta, and the JobPosting JSON-LD carries the whole listing.
 */
import { describe, it, expect } from 'vitest'
import type { MetaArgs } from 'react-router'
import { meta } from '@/routes/job-detail'

const long = 'Milking 400 cows on a rotary. '.repeat(20)
const args = (data: unknown) => ({ data }) as unknown as MetaArgs

describe('job-detail meta', () => {
  const tags = meta(
    args({
      id: 'j-1',
      url: 'http://localhost:3000/jobs/j-1',
      seed: {
        job: {
          title: 'Herd manager',
          region: 'Canterbury',
          nearest_town: 'Ashburton',
          description_overview: long,
          contract_type: 'permanent',
          created_at: '2026-12-01',
          employer_profiles: { farm_name: 'Test Farm' },
        },
        skills: [],
        verifications: [],
      },
    }),
  )
  const find = (k: string) => tags.find((t) => 'property' in t && t.property === k)
  const ld = tags.find((t) => 'script:ld+json' in t)?.['script:ld+json'] as {
    description: string
    jobLocation: { address: { addressLocality?: string } }
  }

  it('carries the full description and the town in JobPosting', () => {
    expect(ld.description).toBe(long.trim())
    expect(ld.jobLocation.address.addressLocality).toBe('Ashburton')
  })

  it('has the share image and a www canonical', () => {
    expect(find('og:image')).toMatchObject({ content: 'https://www.topfarms.co.nz/og-image.png' })
    expect(tags).toContainEqual({ tagName: 'link', rel: 'canonical', href: 'https://www.topfarms.co.nz/jobs/j-1' })
  })

  it('says a missing job has been filled or removed, never a blank card', () => {
    const missing = meta(args({ id: 'x', url: 'https://www.topfarms.co.nz/jobs/x', seed: null }))
    expect(missing).toContainEqual({ title: 'This job has been filled or removed | TopFarms' })
    expect(missing.find((t) => 'property' in t && t.property === 'og:image')).toBeDefined()
  })
})
