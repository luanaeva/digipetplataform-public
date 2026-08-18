REVOKE EXECUTE ON FUNCTION public.list_professionals() FROM anon, public;
GRANT EXECUTE ON FUNCTION public.list_professionals() TO authenticated, service_role;
REVOKE EXECUTE ON FUNCTION public.set_updated_at() FROM anon, public;