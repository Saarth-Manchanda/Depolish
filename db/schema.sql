-- Already applied to the Neon project "depolish". Kept here to recreate it.
-- Needs Neon Auth and the Data API enabled first.
CREATE TABLE public.snippets (
  id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id     text NOT NULL DEFAULT (auth.user_id()),
  email       text NOT NULL DEFAULT (auth.session()->>'email'),
  title       text NOT NULL CHECK (char_length(title) <= 120),
  language    text NOT NULL,
  source_code text NOT NULL CHECK (char_length(source_code) <= 100000),
  output_code text CHECK (char_length(output_code) <= 300000),
  created_at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX snippets_user_created ON public.snippets (user_id, created_at DESC);

ALTER TABLE public.snippets ENABLE ROW LEVEL SECURITY;
CREATE POLICY own_select ON public.snippets FOR SELECT TO authenticated USING (user_id = auth.user_id());
CREATE POLICY own_insert ON public.snippets FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.user_id() AND email = auth.session()->>'email');
CREATE POLICY own_delete ON public.snippets FOR DELETE TO authenticated USING (user_id = auth.user_id());

GRANT USAGE ON SCHEMA public TO authenticated;
REVOKE ALL ON public.snippets FROM authenticated;
GRANT SELECT, DELETE ON public.snippets TO authenticated;
-- user_id and email are not insertable: they always come from the login token.
GRANT INSERT (title, language, source_code, output_code) ON public.snippets TO authenticated;
