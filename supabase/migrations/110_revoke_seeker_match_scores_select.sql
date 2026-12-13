-- 110 · L-10 · Seekers lose direct SELECT on match_scores
--
-- APPLY AFTER THE L-10 DEPLOY (Q43). Revokes go in after the code that stopped needing them is
-- live: applied earlier, the still-deployed seeker screens would read match_scores and get nothing.
--
-- After this, a seeker reads their matches only through public.get_my_match_bands (migration 109),
-- which returns words and no number. Employers keep "match_scores: employers view for own jobs".

BEGIN;

DROP POLICY IF EXISTS "match_scores: seekers view own scores" ON public.match_scores;

COMMIT;
