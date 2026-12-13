# Door photography: licence research and draft spec

2026-12-09. Owed by `docs/_canonical/Brand_and_Design.md` §Imagery (source, licence, crop, alt)
and DECISIONS.md P1-5 ("a photography spec before Wave 2 ports the doors"). Research only: no
image was downloaded and nothing outside this file changed. Not legal advice; the founder is a
lawyer and should sign off section 4.

**Provenance key.** `[verbatim]` = text I extracted myself (curl or pdftotext). `[fetch]` = read
through a fetch tool that summarises pages; quotes so marked are likely but not confirmed
word for word. `[unverified]` = could not read the primary source. All fetched 2026-12-09.

## 0. What the prototype actually needs

- Photos sit only on the home-page doors (`design-lab/src/ConceptC.tsx:168-205`). `SignUpC.tsx`
  has no `<img>`, so the "sign-up" door in the brief carries no photograph in the prototype.
- Two frames: work door (`calves.jpg`, LCP, `fetchPriority="high"`) and hire door
  (`muster-wide-*.jpg`, lazy). At <=700px the v9 variant hides the work-door photo
  (`ConceptC.tsx:708`), so phones show one photo only.
- Current files are unlicensed placeholders from `docs/design/design-reference/Farm photos/`
  (`design-lab/REPORT.md` §12); two are 612px stock comps. None may ship.
- The repo is PUBLIC (`gh repo view`: visibility PUBLIC) and has no LICENSE file
  (`package.json` `"private": true`, licenseInfo null). Anything committed is world-downloadable.

## 1. Licence terms

| Source | Commercial web | Attribution | People / releases | Trademarks | Selling / redistribution | Commit to public repo? |
|---|---|---|---|---|---|---|
| Unsplash License | Yes | No | Licence excludes recognisable people's rights; no warranty | Excluded from licence | No selling without significant modification; no compiling a competing service; no ML datasets | **Yes, plausibly**: the grant includes "distribute" |
| Unsplash+ (paid) | Yes | No | US$10k guarantee incl. publicity rights if used "properly" `[fetch]` | — | Bars reselling as-is and **use in digital templates** | Unclear: redistribution not addressed `[fetch]` |
| Pexels License | Yes | No | No warranty that consents were obtained; people not in a bad light | Not as your trade mark / business name | No standalone distribution | **No**: a crop/resize stays "substantially the same form" (my reading) |
| Pixabay Content License | Yes | No | Same no-warranty wording as Pexels; no implied endorsement | Branded content not for commercial goods/services | No standalone distribution | **No**, same reading as Pexels |
| Commons CC0 | Yes | No (provenance recommended) | Publicity/privacy rights not waived | Not waived | None | Yes |
| Commons CC BY 4.0 | Yes | Yes: creator, notice, licence link, URI, mark modifications | Publicity/privacy not licensed | Not licensed | None | Yes, with notice kept |
| Commons CC BY-SA 4.0 | Yes | As BY | As BY | As BY | A crop is adapted material, so it must also go out BY-SA | Yes, with notice; ShareAlike on the crop |
| Adobe Stock Standard | Yes (web, unlimited views) | No (editorial only) | Indemnifies publicity/privacy claims, cap US$10k per asset; no release warranty found in what I read | No unflattering/controversial contexts | **Bars third-party download of the stand-alone file** | **No** |
| iStock Standard | Yes | No for photos (editorial yes) | Warrants model/property releases (§9.1); "posed by model" note for sensitive subjects (§3.5) | Not as a trademark/logo (§3.4) | Bars use that lets others download, extract or redistribute (§3.3) | **No** |
| Getty Images RF | — | — | — | — | — | `[unverified]`: page 403. Assume iStock-like terms (same owner) until read |

Sources and one quote each:

- Unsplash: https://unsplash.com/license and https://unsplash.com/terms §5, §8 `[fetch]`. Grant:
  "download, copy, modify, distribute, perform" `[fetch]`. Terms §5 excludes "People's images
  if they are recognizable" `[fetch]`; §8 bars ML-dataset use.
- Unsplash+: https://unsplash.com/plus/license `[fetch]`. The "templates" bar matters: a public
  repo of a website is not obviously a template, but this is untested. Treat as unverified.
- Pexels: https://www.pexels.com/license/ and https://www.pexels.com/terms-of-service/ §5
  `[fetch]`. Standalone means "no creative effort has been applied to the Content" `[fetch]`,
  re-asked narrowly to rule out conflation with Pixabay. Also bars implying endorsement by
  people on the imagery. Help-centre page returned 403.
- Pixabay: https://pixabay.com/service/license-summary/ and https://pixabay.com/service/terms/
  §5 `[fetch]`. The summary page says only the full terms bind.
- CC: https://creativecommons.org/licenses/by/4.0/legalcode.en §2(b)(1)-(2), §3(a), and
  https://creativecommons.org/publicdomain/zero/1.0/legalcode.en §2, §4 `[verbatim]`. CC BY:
  "Patent and trademark rights are not licensed under this Public License." BY-SA:
  https://creativecommons.org/licenses/by-sa/4.0/legalcode.en §3(b) `[fetch]`.
- Commons: https://commons.wikimedia.org/wiki/Commons:Reusing_content_outside_Wikimedia
  `[fetch]`. The Foundation gives no warranty on licence correctness, and commercial use of
  people may need the subject's consent.
- Adobe Stock: https://stock.adobe.com/license-terms `[fetch]`, and the Additional Terms PDF
  that https://www.adobe.com/go/stockterms_nz redirects to (version dated **2020-06-15**, may be
  superseded) `[verbatim]`. Its general restriction lets no third party "download, extract or
  access the Stock Assets (1) as a stand-alone file" (§10 lists the indemnity).
- iStock: https://www.istockphoto.com/legal/license-agreement §3.3, §3.5, §9.1, §10(b)(i) `[fetch]`.

## 2. Model and property releases

- None of the free licences warrant a release. Unsplash excludes recognisable people from the
  licence. Pexels and Pixabay disclaim any warranty that consents or licences were obtained `[fetch]`. CC licences and CC0 leave publicity and privacy rights untouched.
  The user carries the risk.
- Paid stock is the only source that shifts the risk: iStock warrants releases; Adobe
  indemnifies publicity and privacy claims. Both are capped at US$10k per item.
- Why it matters more here. On a jobs marketplace an identifiable person on "I'm looking for
  work" reads as a real TopFarms worker, and on "I'm looking for staff" as a real employer.
  That is an implied endorsement (barred by Pexels, Pixabay and CC §2(a)(6)) and a fake person
  in all but name, which the brand rules forbid (DECISIONS.md:128). A release would cover the
  legal side but not the honesty one.
- **Conclusion:** art direction removes the release question. No identifiable face; figures
  turned away, at distance, or cropped to hands. `docs/PRODUCT.md:34` already sets this rule
  ("the figures in the scene face AWAY"). Licence choice then turns on one question: may the
  file sit in a public repo?

## 3. Other routes (noted only)

- **Own or commissioned photography.** This is the only route that clears both constraints
  outright. Get a written copyright assignment, or an exclusive licence that includes public
  redistribution, plus releases for anyone recognisable. It is also the only route to real
  variety across dairy, orchard and vineyard (REPORT.md §12: three of five placeholders are
  sheep in tussock). Cost: a shoot day and a farm willing to host. Best long-term answer.
- **Non-photographic.** Flat straw/green door fields with no image (Welcome to the Jungle
  precedent, REPORT.md §3). Or the drawn paddock illustration already sanctioned for marketing
  (PRODUCT.md principle 2 amendment). Zero licence risk and smaller LCP, but less warmth.

## 4. Draft door photography spec

**Source and licence (recommendation).**
1. Ship with the Unsplash License: no attribution, and the grant includes redistribution.
   Choose only frames with no identifiable person, no readable brand, logo, ear tag or plate,
   and no private property as the subject.
2. Replace with commissioned photography under a copyright assignment when a shoot is
   possible.
3. Rejected:
   - Pexels and Pixabay: standalone-distribution bar on a public repo.
   - Adobe and iStock: stand-alone file bar. They would need a private bucket plus a build
     fetch, like `scripts/fetch-fonts.mjs`. That works, but it is extra machinery for little
     gain once faces are out of frame.
   - CC BY and BY-SA: visible credit on a hero door, and ShareAlike on crops.
   - Unsplash+: the "templates" clause is untested.
4. Unsplash gives no warranty that the uploader owns the work. Mitigate: prefer established
   photographers with consistent portfolios; reverse-image-search before use; record the
   provenance.

**Where files live.** Commit web-ready crops (never the originals) under `public/photos/doors/`.
Beside them, add a plain-text `PROVENANCE` listing for each file: Unsplash photo URL,
photographer, licence URL, download date, and a saved copy of the licence page as of that
date. The repo has no LICENSE, so no carve-out is needed today. If one is ever added (MIT and
so on), exclude `public/photos/`. The commit applies only to Unsplash, CC0 or owned frames;
any paid frame follows the fonts pattern (gitignored, fetched at build).

**Crops.** Box sizes are computed from `concept-c.css` and the v9 rules in `ConceptC.tsx:539-541`,
not measured in a browser. At 1440 the content width is 1352 (`--pad` 44); the doors split
1.3fr / 1fr with a 20px gap; door height is `min-height` 475; the photo has a 10px inset.

| Viewport | Work door photo | Hire door photo | Ship at 2x |
|---|---|---|---|
| 1440 | ~242 x 455 (about 1:1.9 portrait) | ~168 x 455 (about 1:2.7, a slit) | 500x940 / 340x940 |
| 701-1100 | 3:2 (`aspect-ratio` override, `concept-c.css:825`) | 3:2 | 1100x733 |
| 390 (<=700) | hidden (`ConceptC.tsx:708`) | ~338 x 84 (about 4:1 strip) | 680x170 |

- One frame cannot serve a 1:2.7 slit and a 4:1 strip through `object-position` alone. Use
  `<picture>` with art-directed `<source media>` crops: portrait at >=1101, 3:2 at 701-1100,
  strip at <=700 (hire door only).
- Source frames need at least 2000px on the long edge, with the subject inside a central
  vertical band roughly a third of the frame wide.

**Art direction.**
- Show the work, not the worker's face: hands on a gate latch, cups going on in a shed, a
  calf feeding, fence wire, a figure walking away down a race.
- Work door = the job as the worker sees it. Hire door = the place and the team at distance.
- Spread across sectors: one dairy and one non-pastoral (orchard or vineyard) beats two
  sheep frames.
- Banned (PRODUCT.md anti-references): drone overheads, smiling farmer with arms crossed,
  sunset or rolling-hills gradients, sepia and other filters, rustic texture, staged props.
- Natural light, real mud, no grading beyond exposure and white balance.
- **Open conflict, flagged not resolved:** DECISIONS.md:128 forbids NZ-specific positioning,
  while PRODUCT.md frames the product as NZ-only. Until the operator rules, avoid
  NZ-identifying landmarks, flags and brands, and also anything identifiably non-NZ
  (e.g. US-style red barns).

**Alt text.**
- Pattern: `[what is happening] [where]`, plain English, under about 100 characters.
- No "image of" or "photo of".
- No claim about who the person is or that they use TopFarms.
- Example: "Hands fitting cups to a cow in a rotary dairy shed."
- Kept non-empty because the photo carries the sector signal the door text does not.

**Format and budget.**
- WebP at quality ~75, JPEG fallback inside `<picture>`.
- Each 2x crop <= 80KB WebP; total door imagery <= 150KB at 1440, <= 40KB at 390.
- The work-door image is the LCP. Keep `fetchPriority="high"`, explicit `width`/`height`,
  and no lazy loading. The hire door stays `loading="lazy"`.
- REPORT.md measured LCP 1.6s at 306KB page weight. Don't regress it.
