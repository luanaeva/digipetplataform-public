import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const claimSchema = z.object({
  category: z.enum(["veterinario", "banho_tosa", "ambos"]),
  org_type: z.enum(["individual", "instituicao"]),
  display_name: z.string().trim().max(120).optional(),
  city: z.string().trim().max(120).optional(),
});

export const claimProfessionalAccount = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) => claimSchema.parse(data))
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { error } = await supabaseAdmin.rpc("claim_professional_account", {
      _category: data.category,
      _display_name: data.display_name || undefined,
      _org_type: data.org_type,
      _city: data.city || undefined,
      _user_id: context.userId,
    } as never);

    if (error) throw new Error(error.message);
    return { ok: true };
  });
