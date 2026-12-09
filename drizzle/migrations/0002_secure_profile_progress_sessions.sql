ALTER TABLE public.game_progress ADD COLUMN version integer NOT NULL DEFAULT 0, ADD COLUMN failed_attempts integer NOT NULL DEFAULT 0, ADD COLUMN locked_until timestamptz;
CREATE TABLE public.game_profile_sessions (token_hash text PRIMARY KEY, profile text NOT NULL REFERENCES public.game_progress(profile) ON DELETE CASCADE, expires_at timestamptz NOT NULL DEFAULT (now() + interval '30 days'));
GRANT ALL ON public.game_profile_sessions TO service_role;
ALTER TABLE public.game_profile_sessions ENABLE ROW LEVEL SECURITY;
CREATE INDEX game_profile_sessions_profile_idx ON public.game_profile_sessions(profile);
CREATE FUNCTION public.reserve_profile_attempt(p_profile text) RETURNS boolean LANGUAGE plpgsql SET search_path = public AS $$
DECLARE n integer;
BEGIN
UPDATE public.game_progress SET failed_attempts = CASE WHEN locked_until IS NOT NULL AND locked_until <= now() THEN 1 ELSE failed_attempts+1 END, locked_until = CASE WHEN locked_until IS NOT NULL AND locked_until <= now() THEN NULL ELSE locked_until END WHERE profile=p_profile AND (locked_until IS NULL OR locked_until <= now()) RETURNING failed_attempts INTO n;
IF n IS NULL THEN RETURN false; END IF;
IF n > 5 THEN UPDATE public.game_progress SET locked_until=now()+interval '15 minutes' WHERE profile=p_profile; RETURN false; END IF;
RETURN true;
END; $$;
REVOKE ALL ON FUNCTION public.reserve_profile_attempt(text) FROM public,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.reserve_profile_attempt(text) TO service_role;