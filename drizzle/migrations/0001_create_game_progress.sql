CREATE TABLE public.game_progress (
  profile text PRIMARY KEY CHECK (profile IN ('lucia','gonzalo')),
  pin_hash text,
  data jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.game_progress TO service_role;
ALTER TABLE public.game_progress ENABLE ROW LEVEL SECURITY;