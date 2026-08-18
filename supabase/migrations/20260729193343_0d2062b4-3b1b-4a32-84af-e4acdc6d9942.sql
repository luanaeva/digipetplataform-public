CREATE TYPE public.service_category AS ENUM ('veterinario', 'banho_tosa', 'ambos');

CREATE TABLE public.provider_profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE,
  category public.service_category NOT NULL DEFAULT 'veterinario',
  headline text NOT NULL DEFAULT 'Profissional DigiPet',
  bio text,
  city text,
  phone text,
  price_from numeric(10,2),
  home_service boolean NOT NULL DEFAULT false,
  published boolean NOT NULL DEFAULT true,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.provider_profiles TO authenticated;
GRANT ALL ON public.provider_profiles TO service_role;

ALTER TABLE public.provider_profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "provider profiles readable by authenticated"
ON public.provider_profiles FOR SELECT TO authenticated
USING (published OR user_id = auth.uid() OR public.has_role(auth.uid(), 'admin'));

CREATE POLICY "provider manages own profile insert"
ON public.provider_profiles FOR INSERT TO authenticated
WITH CHECK (user_id = auth.uid() AND (public.has_role(auth.uid(), 'profissional') OR public.has_role(auth.uid(), 'admin')));

CREATE POLICY "provider manages own profile update"
ON public.provider_profiles FOR UPDATE TO authenticated
USING (user_id = auth.uid() OR public.has_role(auth.uid(), 'admin'))
WITH CHECK (user_id = auth.uid() OR public.has_role(auth.uid(), 'admin'));

CREATE POLICY "provider deletes own profile"
ON public.provider_profiles FOR DELETE TO authenticated
USING (user_id = auth.uid() OR public.has_role(auth.uid(), 'admin'));

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER provider_profiles_updated_at
BEFORE UPDATE ON public.provider_profiles
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.appointments
  ADD COLUMN service_category public.service_category NOT NULL DEFAULT 'veterinario',
  ADD COLUMN price numeric(10,2);

ALTER TABLE public.contact_messages
  ADD COLUMN service_category public.service_category NOT NULL DEFAULT 'veterinario';

DROP FUNCTION IF EXISTS public.list_professionals();

CREATE OR REPLACE FUNCTION public.list_professionals()
RETURNS TABLE(
  id uuid,
  full_name text,
  category public.service_category,
  headline text,
  bio text,
  city text,
  phone text,
  price_from numeric,
  home_service boolean
)
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    p.id,
    p.full_name,
    COALESCE(pp.category, 'veterinario'::public.service_category),
    COALESCE(pp.headline, 'Profissional DigiPet'),
    pp.bio,
    pp.city,
    pp.phone,
    pp.price_from,
    COALESCE(pp.home_service, false)
  FROM public.profiles p
  JOIN public.user_roles ur ON ur.user_id = p.id
  LEFT JOIN public.provider_profiles pp ON pp.user_id = p.id
  WHERE ur.role = 'profissional'
    AND COALESCE(pp.published, true)
  ORDER BY pp.price_from NULLS LAST, p.full_name NULLS LAST;
$$;