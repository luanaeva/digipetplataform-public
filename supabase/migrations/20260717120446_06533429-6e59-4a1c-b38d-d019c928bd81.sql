ALTER TABLE public.contact_messages ADD COLUMN IF NOT EXISTS professional_id uuid REFERENCES auth.users(id) ON DELETE SET NULL;

CREATE OR REPLACE FUNCTION public.list_professionals()
RETURNS TABLE(id uuid, full_name text)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT p.id, p.full_name
  FROM public.profiles p
  JOIN public.user_roles ur ON ur.user_id = p.id
  WHERE ur.role = 'profissional'
  ORDER BY p.full_name NULLS LAST;
$$;

GRANT EXECUTE ON FUNCTION public.list_professionals() TO authenticated;

CREATE OR REPLACE FUNCTION public.has_active_subscription(_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.subscriptions
    WHERE user_id = _user_id
      AND status IN ('active','pending','trialing')
  )
$$;

GRANT EXECUTE ON FUNCTION public.has_active_subscription(uuid) TO authenticated;