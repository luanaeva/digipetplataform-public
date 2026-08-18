import { useEffect, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Store, Check } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import type { ServiceCategory } from "./Marketplace";

const CATEGORIES: { id: ServiceCategory; label: string }[] = [
  { id: "veterinario", label: "Veterinário" },
  { id: "banho_tosa", label: "Banho & tosa" },
  { id: "ambos", label: "Os dois" },
];

export function ProviderProfileEditor({ userId }: { userId: string }) {
  const qc = useQueryClient();
  const [saved, setSaved] = useState(false);
  const [form, setForm] = useState({
    category: "veterinario" as ServiceCategory,
    display_name: "",
    headline: "",
    bio: "",
    city: "",
    phone: "",
    price_from: "",
    home_service: false,
    published: true,
  });

  const { data: profile, isLoading } = useQuery({
    queryKey: ["provider-profile", userId],
    queryFn: async () => {
      const [{ data, error }, { data: contact, error: contactError }] = await Promise.all([
        supabase.from("provider_profiles").select("*").eq("user_id", userId).maybeSingle(),
        supabase.from("provider_contacts").select("phone").eq("user_id", userId).maybeSingle(),
      ]);
      if (error) throw error;
      if (contactError) throw contactError;
      return { ...(data ?? {}), phone: contact?.phone ?? null, exists: !!data } as any;
    },
  });

  useEffect(() => {
    if (!profile) return;
    setForm({
      category: (profile.category as ServiceCategory) ?? "veterinario",
      display_name: profile.display_name ?? "",
      headline: profile.headline ?? "",
      bio: profile.bio ?? "",
      city: profile.city ?? "",
      phone: profile.phone ?? "",
      price_from: profile.price_from != null ? String(profile.price_from) : "",
      home_service: !!profile.home_service,
      published: profile.exists ? !!profile.published : true,
    });
  }, [profile]);

  const save = useMutation({
    mutationFn: async () => {
      const payload = {
        user_id: userId,
        category: form.category,
        display_name: form.display_name.trim() || null,
        headline: form.headline.trim() || "Profissional DigiPet",
        bio: form.bio.trim() || null,
        city: form.city.trim() || null,
        price_from: form.price_from ? Number(form.price_from) : null,
        home_service: form.home_service,
        published: form.published,
      };
      const { error } = await supabase.from("provider_profiles").upsert(payload, { onConflict: "user_id" });
      if (error) throw error;
      const { error: contactError } = await supabase
        .from("provider_contacts")
        .upsert({ user_id: userId, phone: form.phone.trim() || null }, { onConflict: "user_id" });
      if (contactError) throw contactError;
    },
    onSuccess: () => {
      setSaved(true);
      qc.invalidateQueries({ queryKey: ["provider-profile", userId] });
      qc.invalidateQueries({ queryKey: ["providers"] });
      setTimeout(() => setSaved(false), 3000);
    },
  });

  if (isLoading) return <p className="text-sm text-ink-muted">Carregando perfil comercial...</p>;

  return (
    <div className="bg-white border border-ink/10 rounded-2xl p-5">
      <div className="flex items-center gap-2 mb-1">
        <Store size={17} className="text-forest" />
        <h3 className="font-serif text-xl">Meu perfil comercial</h3>
      </div>
      <p className="text-sm text-ink-soft mb-4">
        É esta vitrine que os tutores veem no marketplace. Preço e cidade ajudam você a receber mais pedidos.
      </p>

      {saved && (
        <div className="flex items-center gap-2 bg-sage/10 text-sage text-sm font-medium px-4 py-2.5 rounded-xl mb-4">
          <Check size={15} /> Perfil atualizado no marketplace.
        </div>
      )}

      <form onSubmit={(e) => { e.preventDefault(); save.mutate(); }} className="grid sm:grid-cols-2 gap-4">
        <label className="text-xs text-ink-soft flex flex-col gap-1">
          Tipo de serviço
          <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as ServiceCategory })}
            className="border border-ink/15 rounded-xl px-3 py-2 text-sm bg-white">
            {CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
          </select>
        </label>
        <label className="text-xs text-ink-soft flex flex-col gap-1">
          Nome público na vitrine
          <input value={form.display_name} onChange={(e) => setForm({ ...form, display_name: e.target.value })}
            placeholder="Ex: Clínica Vida Animal" className="border border-ink/15 rounded-xl px-3 py-2 text-sm" />
        </label>
        <label className="text-xs text-ink-soft flex flex-col gap-1">
          Título da vitrine
          <input value={form.headline} onChange={(e) => setForm({ ...form, headline: e.target.value })}
            placeholder="Ex: Clínica 24h · ortopedia e vacinas" className="border border-ink/15 rounded-xl px-3 py-2 text-sm" />
        </label>
        <label className="text-xs text-ink-soft flex flex-col gap-1">
          Cidade / bairro
          <input value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })}
            placeholder="Recife — Boa Viagem" className="border border-ink/15 rounded-xl px-3 py-2 text-sm" />
        </label>
        <label className="text-xs text-ink-soft flex flex-col gap-1">
          Telefone / WhatsApp (privado)
          <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })}
            className="border border-ink/15 rounded-xl px-3 py-2 text-sm" />
          <span className="text-[11px] text-ink-muted">Visível só para você — não aparece na vitrine.</span>
        </label>
        <label className="text-xs text-ink-soft flex flex-col gap-1">
          Preço a partir de (R$)
          <input type="number" min="0" step="0.01" value={form.price_from}
            onChange={(e) => setForm({ ...form, price_from: e.target.value })}
            className="border border-ink/15 rounded-xl px-3 py-2 text-sm" />
        </label>
        <div className="flex flex-col justify-center gap-2 text-sm">
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={form.home_service} onChange={(e) => setForm({ ...form, home_service: e.target.checked })} />
            Atendo a domicílio
          </label>
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={form.published} onChange={(e) => setForm({ ...form, published: e.target.checked })} />
            Aparecer no marketplace
          </label>
        </div>
        <label className="text-xs text-ink-soft flex flex-col gap-1 sm:col-span-2">
          Sobre o serviço
          <textarea rows={3} value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })}
            placeholder="Especialidades, estrutura, formas de pagamento..."
            className="border border-ink/15 rounded-xl px-3 py-2 text-sm resize-none" />
        </label>
        {save.error && <p className="text-xs text-destructive sm:col-span-2">{(save.error as Error).message}</p>}
        <button disabled={save.isPending}
          className="sm:col-span-2 justify-self-start bg-forest text-white text-sm font-medium px-5 py-2.5 rounded-full hover:bg-forest-dark disabled:opacity-60">
          Salvar vitrine
        </button>
      </form>
    </div>
  );
}
