ALTER TABLE public.provider_profiles
  ADD COLUMN IF NOT EXISTS org_type text NOT NULL DEFAULT 'individual';

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  _account_type text := COALESCE(NEW.raw_user_meta_data->>'account_type', 'tutor');
  _org_type text := COALESCE(NEW.raw_user_meta_data->>'org_type', 'individual');
  _category service_category := COALESCE(
    NULLIF(NEW.raw_user_meta_data->>'category', '')::service_category,
    'veterinario'
  );
  _name text := COALESCE(
    NEW.raw_user_meta_data->>'full_name',
    NEW.raw_user_meta_data->>'name',
    NEW.email
  );
  _role app_role;
BEGIN
  INSERT INTO public.profiles (id, full_name)
  VALUES (NEW.id, _name)
  ON CONFLICT (id) DO NOTHING;

  _role := CASE WHEN _account_type = 'profissional' THEN 'profissional'::app_role ELSE 'tutor'::app_role END;

  INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, _role)
  ON CONFLICT DO NOTHING;

  IF _account_type = 'profissional' THEN
    INSERT INTO public.provider_profiles (user_id, category, display_name, headline, city, org_type, published)
    VALUES (
      NEW.id,
      _category,
      COALESCE(NULLIF(NEW.raw_user_meta_data->>'display_name', ''), _name),
      COALESCE(NULLIF(NEW.raw_user_meta_data->>'headline', ''), 'Profissional DigiPet'),
      NULLIF(NEW.raw_user_meta_data->>'city', ''),
      CASE WHEN _org_type = 'instituicao' THEN 'instituicao' ELSE 'individual' END,
      false
    )
    ON CONFLICT DO NOTHING;
  END IF;

  RETURN NEW;
END; $function$;

CREATE OR REPLACE FUNCTION public.claim_professional_account(
  _category service_category DEFAULT 'veterinario',
  _display_name text DEFAULT NULL,
  _org_type text DEFAULT 'individual',
  _city text DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  _uid uuid := auth.uid();
  _name text;
BEGIN
  IF _uid IS NULL THEN
    RAISE EXCEPTION 'Não autenticado';
  END IF;

  SELECT full_name INTO _name FROM public.profiles WHERE id = _uid;

  INSERT INTO public.user_roles (user_id, role) VALUES (_uid, 'profissional')
  ON CONFLICT DO NOTHING;

  INSERT INTO public.provider_profiles (user_id, category, display_name, headline, city, org_type, published)
  VALUES (
    _uid,
    _category,
    COALESCE(NULLIF(_display_name, ''), _name, 'Profissional DigiPet'),
    'Profissional DigiPet',
    NULLIF(_city, ''),
    CASE WHEN _org_type = 'instituicao' THEN 'instituicao' ELSE 'individual' END,
    false
  )
  ON CONFLICT (user_id) DO UPDATE
    SET category = EXCLUDED.category,
        display_name = COALESCE(EXCLUDED.display_name, public.provider_profiles.display_name),
        city = COALESCE(EXCLUDED.city, public.provider_profiles.city),
        org_type = EXCLUDED.org_type,
        updated_at = now();
END; $function$;

REVOKE ALL ON FUNCTION public.claim_professional_account(service_category, text, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.claim_professional_account(service_category, text, text, text) TO authenticated;