DROP FUNCTION IF EXISTS public.list_professionals();

REVOKE EXECUTE ON FUNCTION public.has_active_subscription(uuid) FROM authenticated, anon, PUBLIC;

DROP POLICY IF EXISTS "provider profiles readable by authenticated" ON public.provider_profiles;

CREATE POLICY "provider profiles readable by owner or admin"
ON public.provider_profiles
FOR SELECT
TO authenticated
USING (user_id = auth.uid() OR public.has_role(auth.uid(), 'admin'::app_role));

CREATE OR REPLACE VIEW public.marketplace_providers AS
  SELECT
    p.id,
    p.full_name,
    COALESCE(pp.category, 'veterinario'::public.service_category) AS category,
    COALESCE(pp.headline, 'Profissional DigiPet') AS headline,
    pp.bio,
    pp.city,
    pp.price_from,
    COALESCE(pp.home_service, false) AS home_service,
    false AS is_demo
  FROM public.profiles p
  JOIN public.user_roles ur ON ur.user_id = p.id
  LEFT JOIN public.provider_profiles pp ON pp.user_id = p.id
  WHERE ur.role = 'profissional'
    AND COALESCE(pp.published, true)
  UNION ALL
  SELECT d.id, d.full_name, d.category, d.headline, d.bio, d.city, d.price_from, d.home_service, true
  FROM public.demo_providers d
  WHERE d.published;

GRANT SELECT ON public.marketplace_providers TO authenticated;