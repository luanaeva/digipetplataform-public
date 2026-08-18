ALTER TABLE public.vaccines ADD COLUMN IF NOT EXISTS completed boolean NOT NULL DEFAULT false;
ALTER TABLE public.vaccines ADD COLUMN IF NOT EXISTS completed_at date;