-- 1. Public display name on provider_profiles
ALTER TABLE public.provider_profiles ADD COLUMN IF NOT EXISTS display_name text;
UPDATE public.provider_profiles pp
  SET display_name = p.full_name
  FROM public.profiles p
  WHERE p.id = pp.user_id AND pp.display_name IS NULL;

-- 2. Move phone into a private contacts table
CREATE TABLE IF NOT EXISTS public.provider_contacts (
  user_id uuid PRIMARY KEY,
  phone text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.provider_contacts TO authenticated;
GRANT ALL ON public.provider_contacts TO service_role;
ALTER TABLE public.provider_contacts ENABLE ROW LEVEL SECURITY;

INSERT INTO public.provider_contacts (user_id, phone)
SELECT pp.user_id, pp.phone FROM public.provider_profiles pp WHERE pp.phone IS NOT NULL
ON CONFLICT (user_id) DO NOTHING;

DROP TRIGGER IF EXISTS provider_contacts_updated_at ON public.provider_contacts;
CREATE TRIGGER provider_contacts_updated_at
BEFORE UPDATE ON public.provider_contacts
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP POLICY IF EXISTS "provider contacts owner or admin" ON public.provider_contacts;
CREATE POLICY "provider contacts owner or admin"
ON public.provider_contacts FOR ALL TO authenticated
USING (
  user_id = auth.uid()
  OR EXISTS (SELECT 1 FROM public.user_roles ur WHERE ur.user_id = auth.uid() AND ur.role = 'admin'::app_role)
)
WITH CHECK (
  user_id = auth.uid()
  OR EXISTS (SELECT 1 FROM public.user_roles ur WHERE ur.user_id = auth.uid() AND ur.role = 'admin'::app_role)
);

ALTER TABLE public.provider_profiles DROP COLUMN IF EXISTS phone;

-- 3. Marketplace view without any contact data, running as the querying user
DROP VIEW IF EXISTS public.marketplace_providers;
CREATE VIEW public.marketplace_providers
WITH (security_invoker = on) AS
  SELECT
    pp.user_id AS id,
    COALESCE(pp.display_name, 'Profissional DigiPet') AS full_name,
    pp.category,
    pp.headline,
    pp.bio,
    pp.city,
    pp.price_from,
    pp.home_service,
    false AS is_demo
  FROM public.provider_profiles pp
  WHERE pp.published
  UNION ALL
  SELECT d.id, d.full_name, d.category, d.headline, d.bio, d.city, d.price_from, d.home_service, true
  FROM public.demo_providers d
  WHERE d.published;

GRANT SELECT ON public.marketplace_providers TO authenticated;

-- 4. Policies: inline role checks, published showcase readable
DROP POLICY IF EXISTS "provider profiles readable by owner or admin" ON public.provider_profiles;
CREATE POLICY "provider profiles showcase readable"
ON public.provider_profiles FOR SELECT TO authenticated
USING (
  published
  OR user_id = auth.uid()
  OR EXISTS (SELECT 1 FROM public.user_roles ur WHERE ur.user_id = auth.uid() AND ur.role = 'admin'::app_role)
);

DROP POLICY IF EXISTS "provider manages own profile insert" ON public.provider_profiles;
CREATE POLICY "provider manages own profile insert"
ON public.provider_profiles FOR INSERT TO authenticated
WITH CHECK (
  user_id = auth.uid()
  AND EXISTS (SELECT 1 FROM public.user_roles ur WHERE ur.user_id = auth.uid() AND ur.role IN ('profissional'::app_role, 'admin'::app_role))
);

DROP POLICY IF EXISTS "provider manages own profile update" ON public.provider_profiles;
CREATE POLICY "provider manages own profile update"
ON public.provider_profiles FOR UPDATE TO authenticated
USING (user_id = auth.uid() OR EXISTS (SELECT 1 FROM public.user_roles ur WHERE ur.user_id = auth.uid() AND ur.role = 'admin'::app_role))
WITH CHECK (user_id = auth.uid() OR EXISTS (SELECT 1 FROM public.user_roles ur WHERE ur.user_id = auth.uid() AND ur.role = 'admin'::app_role));

DROP POLICY IF EXISTS "provider deletes own profile" ON public.provider_profiles;
CREATE POLICY "provider deletes own profile"
ON public.provider_profiles FOR DELETE TO authenticated
USING (user_id = auth.uid() OR EXISTS (SELECT 1 FROM public.user_roles ur WHERE ur.user_id = auth.uid() AND ur.role = 'admin'::app_role));

DROP POLICY IF EXISTS "pets owner all" ON public.pets;
CREATE POLICY "pets owner all"
ON public.pets FOR ALL TO authenticated
USING (
  auth.uid() = owner_id
  OR EXISTS (SELECT 1 FROM public.user_roles ur WHERE ur.user_id = auth.uid() AND ur.role IN ('profissional'::app_role, 'admin'::app_role))
)
WITH CHECK (
  auth.uid() = owner_id
  OR EXISTS (SELECT 1 FROM public.user_roles ur WHERE ur.user_id = auth.uid() AND ur.role IN ('profissional'::app_role, 'admin'::app_role))
);

DROP POLICY IF EXISTS "vaccines access" ON public.vaccines;
CREATE POLICY "vaccines access"
ON public.vaccines FOR ALL TO authenticated
USING (
  EXISTS (SELECT 1 FROM public.pets p WHERE p.id = vaccines.pet_id AND p.owner_id = auth.uid())
  OR EXISTS (SELECT 1 FROM public.user_roles ur WHERE ur.user_id = auth.uid() AND ur.role IN ('profissional'::app_role, 'admin'::app_role))
)
WITH CHECK (
  EXISTS (SELECT 1 FROM public.pets p WHERE p.id = vaccines.pet_id AND p.owner_id = auth.uid())
  OR EXISTS (SELECT 1 FROM public.user_roles ur WHERE ur.user_id = auth.uid() AND ur.role IN ('profissional'::app_role, 'admin'::app_role))
);

DROP POLICY IF EXISTS "appointments access" ON public.appointments;
CREATE POLICY "appointments access"
ON public.appointments FOR ALL TO authenticated
USING (
  EXISTS (SELECT 1 FROM public.pets p WHERE p.id = appointments.pet_id AND p.owner_id = auth.uid())
  OR EXISTS (SELECT 1 FROM public.user_roles ur WHERE ur.user_id = auth.uid() AND ur.role IN ('profissional'::app_role, 'admin'::app_role))
)
WITH CHECK (
  EXISTS (SELECT 1 FROM public.pets p WHERE p.id = appointments.pet_id AND p.owner_id = auth.uid())
  OR EXISTS (SELECT 1 FROM public.user_roles ur WHERE ur.user_id = auth.uid() AND ur.role IN ('profissional'::app_role, 'admin'::app_role))
);

DROP POLICY IF EXISTS "subs self read" ON public.subscriptions;
CREATE POLICY "subs self read"
ON public.subscriptions FOR SELECT TO authenticated
USING (
  auth.uid() = user_id
  OR EXISTS (SELECT 1 FROM public.user_roles ur WHERE ur.user_id = auth.uid() AND ur.role = 'admin'::app_role)
);

DROP POLICY IF EXISTS "contact self read" ON public.contact_messages;
CREATE POLICY "contact self read"
ON public.contact_messages FOR SELECT TO authenticated
USING (
  auth.uid() = user_id
  OR professional_id = auth.uid()
  OR EXISTS (SELECT 1 FROM public.user_roles ur WHERE ur.user_id = auth.uid() AND ur.role = 'admin'::app_role)
);

DROP POLICY IF EXISTS "contact professional update" ON public.contact_messages;
CREATE POLICY "contact professional update"
ON public.contact_messages FOR UPDATE TO authenticated
USING (professional_id = auth.uid() OR EXISTS (SELECT 1 FROM public.user_roles ur WHERE ur.user_id = auth.uid() AND ur.role = 'admin'::app_role))
WITH CHECK (professional_id = auth.uid() OR EXISTS (SELECT 1 FROM public.user_roles ur WHERE ur.user_id = auth.uid() AND ur.role = 'admin'::app_role));

-- 5. Internal role helper no longer callable by app users
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) FROM authenticated, anon, PUBLIC;