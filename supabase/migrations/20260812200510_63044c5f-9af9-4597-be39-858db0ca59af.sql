-- 1) Remove publicly readable phone numbers from demo providers
ALTER TABLE public.demo_providers DROP COLUMN IF EXISTS phone;

-- 2) Owner/professional/admin scoped DELETE policy for contact_messages
DROP POLICY IF EXISTS "contact delete own or professional" ON public.contact_messages;
CREATE POLICY "contact delete own or professional" ON public.contact_messages
FOR DELETE TO authenticated
USING (
  auth.uid() = user_id
  OR professional_id = auth.uid()
  OR EXISTS (SELECT 1 FROM public.user_roles ur WHERE ur.user_id = auth.uid() AND ur.role = 'admin')
);
GRANT DELETE ON public.contact_messages TO authenticated;

-- 3) Explicit owner/admin-only SELECT policy on provider_contacts
DROP POLICY IF EXISTS "provider contacts self read" ON public.provider_contacts;
CREATE POLICY "provider contacts self read" ON public.provider_contacts
FOR SELECT TO authenticated
USING (
  user_id = auth.uid()
  OR EXISTS (SELECT 1 FROM public.user_roles ur WHERE ur.user_id = auth.uid() AND ur.role = 'admin')
);

-- 4) SECURITY DEFINER functions must not be callable by API roles
REVOKE ALL ON FUNCTION public.claim_professional_account(service_category, text, text, text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.has_role(uuid, app_role) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.has_active_subscription(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.claim_professional_account(service_category, text, text, text) TO service_role;