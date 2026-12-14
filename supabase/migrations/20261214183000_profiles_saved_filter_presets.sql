-- Named search filter presets for signed-in users (FR-59).
ALTER TABLE public.profiles
ADD COLUMN IF NOT EXISTS saved_filter_presets jsonb;