import { PublicShell } from '@/components/shell/PublicShell'
import { Display } from '@/components/landing/v12/V12Kit'
import { usePageMeta } from '@/lib/usePageMeta'
import { PAGE_META } from '@/lib/siteMeta'

/**
 * /about: who runs TopFarms, in a few plain lines. Reached from the footer.
 *
 * Kept deliberately short. No numbers, partners or founding story: nothing goes here that
 * isn't true today. The NZBN and registered address join this page once they exist.
 * Same reading container as the legal pages (60ch, display h1), without their
 * "Last updated" line, which means nothing on a page like this.
 */
export function About() {
  usePageMeta(PAGE_META['/about'].title, PAGE_META['/about'].description)

  return (
    <PublicShell>
      <article className="mx-auto max-w-[60ch] px-5 pt-12 pb-16">
        <Display as="h1" className="text-[clamp(2rem,4.4vw,2.9rem)] leading-[1.08]">
          About TopFarms
        </Display>
        <div className="text-text [&_a]:text-brand [&_a:hover]:text-brand-900 [&_h2]:text-brand-900 mt-9 space-y-6 text-lg leading-relaxed [&_a]:underline [&_a]:underline-offset-4 [&_h2]:mt-11 [&_h2]:mb-3 [&_h2]:text-[clamp(1.35rem,2.2vw,1.6rem)] [&_h2]:font-bold [&_h2]:tracking-[-0.02em]">
          <p>
            TopFarms is a jobs marketplace for New Zealand farms. Farmers post the whole job, and
            we match it to the people looking for that kind of work, with the reason each one fits.
          </p>

          <h2>Run by farmers, for farmers</h2>
          <p>
            We know what a good hire means on a farm, and what a good job means to the person
            taking it. TopFarms is built for both sides of that.
          </p>

          <h2>Who it&rsquo;s for</h2>
          <p>
            Farmers and farm managers hiring staff on dairy, sheep and beef, cropping, deer and
            mixed farms. Every listing is free.
          </p>
          <p>
            People looking for farm work, from relief milking to managing a farm. Workers never
            pay.
          </p>

          <h2>Who we are</h2>
          <p>
            TopFarms is run by TopFarms Limited, based in Canterbury, New Zealand. Email us at{' '}
            <a href="mailto:hello@topfarms.co.nz">hello@topfarms.co.nz</a>.
          </p>
        </div>
      </article>
    </PublicShell>
  )
}
