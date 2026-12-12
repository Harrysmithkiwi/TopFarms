-- 108: Home advertises Horticulture, Viticulture and Forestry, but jobs_sector_check (013)
-- had no value for them, so those links filtered to "Other" (P4 sector gap). Additive only:
-- every existing row still satisfies the new check.
ALTER TABLE public.jobs DROP CONSTRAINT IF EXISTS jobs_sector_check;
ALTER TABLE public.jobs ADD CONSTRAINT jobs_sector_check
  CHECK (sector IN ('dairy', 'sheep_beef', 'cropping', 'deer', 'mixed',
                    'horticulture', 'viticulture', 'forestry', 'other'));
