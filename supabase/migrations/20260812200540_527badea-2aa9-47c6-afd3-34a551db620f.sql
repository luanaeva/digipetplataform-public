DROP FUNCTION IF EXISTS public.claim_professional_account(service_category, text, text, text);

CREATE OR REPLACE FUNCTION public.claim_professional_account(
  _user_id uuid,
  _category service_category DEFAULT 'veterinario'::service_category,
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
  _name text;
BEGIN
  IF _user_id IS NULL THEN
    RAISE EXCEPTION 'Usuário inválido';
  END IF;

  SELECT full_name INTO _name FROM public.profiles WHERE id = _user_id;

  INSERT INTO public.user_roles (user_id, role) VALUES (_user_id, 'profissional')
  ON CONFLICT DO NOTHING;

  INSERT INTO public.provider_profiles (user_id, category, display_name, headline, city, org_type, published)
  VALUES (
    _user_id,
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

REVOKE ALL ON FUNCTION public.claim_professional_account(uuid, service_category, text, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.claim_professional_account(uuid, service_category, text, text, text) TO service_role;