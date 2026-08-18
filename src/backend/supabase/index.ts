// Backend entry point for the database/auth layer.
// The files under src/integrations/supabase are auto-generated and must not be
// moved or edited — this module re-exports them so backend code has a single
// stable import path: `@/backend/supabase`.
export { supabase } from "@/integrations/supabase/client";
export { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
export type { Database } from "@/integrations/supabase/types";

// Privileged (service role) client — load it *inside* a server handler only:
//   const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
