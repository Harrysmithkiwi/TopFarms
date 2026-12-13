-- 109 · L-10 · Match band computed on the server
--
-- Product rule (v11-DIRECTIVE §1.4): employers see match scores; a worker never sees a score for
-- themselves. Until now the five seeker readers SELECTed match_scores.total_score and the raw
-- breakdown points under the policy "match_scores: seekers view own scores", and the browser
-- turned them into words. The number was in the network payload all along.
--
-- This migration is ADDITIVE (Q43: applied just before the L-10 PR merges). The seeker SELECT
-- policy is dropped by 110, after the deploy.
--
-- public.match_band(int)            the 80/60 cut-offs. The ONLY place they live (A4). Immutable,
--                                   so a service-role sender (L-24 seeker alerts) can call it too.
-- public.get_my_match_bands(uuid[]) the caller's own rows as words. NULL = every row, best first.
--
-- Breakdown shape read from the live compute_match_score body (v3, migration 093), 2026-12-13:
--   breakdown = { role, contract, skills, location, accommodation, experience, salary, timing,
--                 herd_size, shed_type: int,
--                 gates: { visa, terms, accommodation, sector: bool },
--                 _meta: { raw_total, applicable_max, gate_multiplier, algorithm_version } }
-- Dimension maxima are v3's fixed weights (18/15/15/12/10/10/8/6/3/3).

BEGIN;

CREATE OR REPLACE FUNCTION public.match_band(p_total_score int)
RETURNS text
LANGUAGE sql
IMMUTABLE
SET search_path = ''
AS $$
  SELECT CASE
    WHEN p_total_score >= 80 THEN 'strong'
    WHEN p_total_score >= 60 THEN 'good'
    ELSE 'possible'
  END
$$;

COMMENT ON FUNCTION public.match_band(int) IS
  'L-10: the worker-facing band for a total score. The only home of the 80/60 cut-offs.';

-- Positive-only ladder per dimension (same as the retired dimensionWord in MatchBreakdown.tsx):
-- >= 70% of the weight is strong, anything above zero is partly, zero differs. A missing key
-- (a pre-v3 row) stays NULL so the UI can say the dimension was not counted.
CREATE OR REPLACE FUNCTION public.get_my_match_bands(p_job_ids uuid[] DEFAULT NULL)
RETURNS TABLE (
  job_id uuid,
  band text,
  dimensions jsonb,
  blockers text[],
  has_explanation boolean
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT
    ms.job_id,
    public.match_band(ms.total_score),
    (
      SELECT jsonb_object_agg(
        d.key,
        CASE
          WHEN NOT (ms.breakdown ? d.key) OR jsonb_typeof(ms.breakdown -> d.key) <> 'number' THEN NULL
          WHEN (ms.breakdown ->> d.key)::numeric / d.max >= 0.7 THEN 'strong'
          WHEN (ms.breakdown ->> d.key)::numeric > 0 THEN 'partly'
          ELSE 'differs'
        END
      )
      FROM (VALUES
        ('role', 18), ('skills', 15), ('location', 15), ('contract', 12),
        ('accommodation', 10), ('experience', 10), ('salary', 8), ('timing', 6),
        ('herd_size', 3), ('shed_type', 3)
      ) AS d(key, max)
    ),
    coalesce(
      ARRAY(
        SELECT g.key
        FROM jsonb_each(coalesce(ms.breakdown -> 'gates', '{}'::jsonb)) AS g
        WHERE g.value = 'true'::jsonb
        ORDER BY g.key
      ),
      ARRAY[]::text[]
    ),
    ms.explanation IS NOT NULL
  FROM public.match_scores ms
  JOIN public.seeker_profiles sp ON sp.id = ms.seeker_id
  WHERE sp.user_id = auth.uid()
    AND (p_job_ids IS NULL OR ms.job_id = ANY (p_job_ids))
  -- Best first, so top-N readers keep their order without ever seeing the number.
  ORDER BY ms.total_score DESC, ms.job_id
$$;

COMMENT ON FUNCTION public.get_my_match_bands(uuid[]) IS
  'L-10: the calling seeker''s own matches as words (band, per-dimension word, blocked gates). '
  'No numeric score leaves this function. NULL p_job_ids returns every row, best first.';

REVOKE ALL ON FUNCTION public.match_band(int) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.match_band(int) TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.get_my_match_bands(uuid[]) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_my_match_bands(uuid[]) TO authenticated;

COMMIT;
