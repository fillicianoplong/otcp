-- Optional free-text note on owned collection printings (FR-77).
ALTER TABLE public.collection_items
ADD COLUMN IF NOT EXISTS note text;