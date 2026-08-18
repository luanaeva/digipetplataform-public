import { useMemo, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Search, Stethoscope, Scissors, MapPin, Home, Send, Check, BadgeCheck } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { formatBRL, formatDate } from "@/frontend/lib/format";

export type ServiceCategory = "veterinario" | "banho_tosa" | "ambos";

export type Provider = {
  id: string;
  full_name: string | null;
  category: ServiceCategory;
  headline: string | null;
  bio: string | null;
  city: string | null;
  price_from: number | null;
  home_service: boolean;
  is_demo?: boolean;
};

type Pet = { id: string; name: string };

const CATEGORY_LABEL: Record<ServiceCategory, string> = {
  veterinario: "Veterinário",
  banho_tosa: "Banho & tosa",
  ambos: "Veterinário + banho & tosa",
};

const FILTERS = [
  { id: "todos", label: "Todos os serviços" },
  { id: "veterinario", label: "Veterinários" },
  { id: "banho_tosa", label: "Banho & tosa" },
] as const;

export function MarketplaceTab({ userName, pets }: { userName: string; pets: Pet[] }) {
  const qc = useQueryClient();
  const [filter, setFilter] = useState<(typeof FILTERS)[number]["id"]>("todos");
  const [term, setTerm] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);
  const [form, setForm] = useState({ pet_id: "", subject: "", message: "" });

  const { data: providers = [], isLoading } = useQuery<Provider[]>({
    queryKey: ["providers"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("marketplace_providers")
        .select("id, full_name, category, headline, bio, city, price_from, home_service, is_demo")
        .order("is_demo", { ascending: false })
        .order("price_from", { ascending: true, nullsFirst: false });
      if (error) throw error;
      return (data ?? []) as unknown as Provider[];
    },
  });

  const { data: myRequests = [] } = useQuery({
    queryKey: ["my-service-requests"],
    queryFn: async () => {
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) return [];
      const { data, error } = await supabase
        .from("contact_messages")
        .select("id, subject, message, professional_id, demo_provider_id, service_category, status, created_at")
        .eq("user_id", u.user.id)
        .or("professional_id.not.is.null,demo_provider_id.not.is.null")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });

  const request = useMutation({
    mutationFn: async (provider: Provider) => {
      if (!form.message.trim()) throw new Error("Escreva uma mensagem para o profissional");
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) throw new Error("Sem usuário");
      const category: ServiceCategory = provider.category === "ambos" ? "veterinario" : provider.category;
      const { error } = await supabase.from("contact_messages").insert({
        user_id: u.user.id,
        professional_id: provider.is_demo ? null : provider.id,
        demo_provider_id: provider.is_demo ? provider.id : null,
        pet_id: form.pet_id || null,
        name: userName || "Tutor",
        subject: form.subject || `Orçamento — ${CATEGORY_LABEL[provider.category]}`,
        message: form.message.trim(),
        service_category: category,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["my-service-requests"] });
      setOpenId(null);
      setForm({ pet_id: "", subject: "", message: "" });
    },
  });

  const visible = useMemo(() => {
    const t = term.trim().toLowerCase();
    return providers.filter((p) => {
      const catOk =
        filter === "todos" ||
        p.category === filter ||
        p.category === "ambos";
      const text = `${p.full_name ?? ""} ${p.headline ?? ""} ${p.city ?? ""} ${p.bio ?? ""}`.toLowerCase();
      return catOk && (!t || text.includes(t));
    });
  }, [providers, filter, term]);

  return (
    <div>
      <div className="mb-6">
        <p className="text-xs uppercase tracking-[0.14em] text-ink-muted font-medium mb-1">Marketplace DigiPet</p>
        <h2 className="font-serif text-[28px] leading-tight">Encontre veterinários e banho &amp; tosa perto de você</h2>
        <p className="text-ink-soft mt-1 max-w-xl">
          Compare preços, veja quem atende a domicílio e solicite orçamento direto pela plataforma. O profissional
          confirma o horário e o atendimento entra automaticamente no histórico do seu pet.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-3 mb-6">
        <div className="inline-flex bg-cream rounded-full p-1">
          {FILTERS.map((f) => (
            <button key={f.id} onClick={() => setFilter(f.id)}
              className={`px-4 py-2 rounded-full text-sm font-medium ${filter === f.id ? "bg-forest text-white" : "text-ink-soft"}`}>
              {f.label}
            </button>
          ))}
        </div>
        <label className="flex items-center gap-2 border border-ink/15 rounded-full px-4 py-2 bg-white flex-1 min-w-[220px]">
          <Search size={15} className="text-ink-muted" />
          <input value={term} onChange={(e) => setTerm(e.target.value)}
            placeholder="Buscar por nome, especialidade ou cidade"
            className="text-sm bg-transparent outline-none flex-1" />
        </label>
      </div>

      {myRequests.length > 0 && (
        <div className="mb-6 bg-white border border-ink/10 rounded-2xl p-4">
          <p className="text-sm font-medium mb-2">Suas solicitações</p>
          <div className="divide-y divide-ink/5">
            {myRequests.slice(0, 4).map((r: any) => (
              <div key={r.id} className="flex items-center gap-3 py-2 text-sm">
                <Check size={14} className="text-sage shrink-0" />
                <span className="flex-1 min-w-0 truncate">{r.subject ?? "Solicitação"}</span>
                <span className={`text-[11px] px-2 py-0.5 rounded-full capitalize ${
                  r.status === "atendido" ? "bg-sage/15 text-sage" : "bg-mustard/15 text-mustard"}`}>{r.status}</span>
                <span className="text-xs font-mono text-ink-soft">{formatDate(r.created_at)}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {isLoading ? (
        <p className="text-sm text-ink-muted">Carregando profissionais...</p>
      ) : visible.length === 0 ? (
        <div className="bg-white border border-dashed border-ink/15 rounded-2xl p-8 text-center">
          <Stethoscope size={26} className="text-forest mx-auto mb-2" />
          <p className="text-sm text-ink-soft">Nenhum profissional encontrado para esse filtro.</p>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {visible.map((p) => {
            const isOpen = openId === p.id;
            const Icon = p.category === "banho_tosa" ? Scissors : Stethoscope;
            return (
              <div key={p.id} className="bg-white border border-ink/10 rounded-2xl p-5 flex flex-col">
                <div className="flex items-start justify-between gap-2">
                  <div className="w-11 h-11 rounded-full bg-cream flex items-center justify-center">
                    <Icon size={19} className="text-forest" />
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <span className="text-[10px] font-semibold uppercase tracking-wide bg-forest/10 text-forest px-2 py-1 rounded-full">
                      {CATEGORY_LABEL[p.category]}
                    </span>
                    {p.is_demo && (
                      <span className="text-[10px] font-semibold uppercase tracking-wide bg-mustard/15 text-mustard px-2 py-1 rounded-full">
                        Demonstração
                      </span>
                    )}
                  </div>
                </div>
                <p className="font-serif text-lg mt-3 flex items-center gap-1.5">
                  {p.full_name ?? "Profissional DigiPet"} <BadgeCheck size={15} className="text-sage" />
                </p>
                <p className="text-xs text-ink-muted">{p.headline ?? "Profissional DigiPet"}</p>
                {p.bio && <p className="text-sm text-ink-soft mt-2 line-clamp-3">{p.bio}</p>}
                <div className="flex flex-wrap gap-2 mt-3 text-[11px] text-ink-soft">
                  {p.city && <span className="inline-flex items-center gap-1 bg-cream px-2 py-1 rounded-full"><MapPin size={11} /> {p.city}</span>}
                  {p.home_service && <span className="inline-flex items-center gap-1 bg-cream px-2 py-1 rounded-full"><Home size={11} /> Atende a domicílio</span>}
                </div>
                <div className="mt-4 pt-3 border-t border-ink/10 flex items-end justify-between gap-2">
                  <div>
                    <p className="text-[11px] text-ink-muted font-mono">A PARTIR DE</p>
                    <p className="font-serif text-xl">{p.price_from != null ? formatBRL(Number(p.price_from)) : "Sob consulta"}</p>
                  </div>
                  <button onClick={() => { setOpenId(isOpen ? null : p.id); setForm({ pet_id: pets[0]?.id ?? "", subject: "", message: "" }); }}
                    className="bg-forest hover:bg-forest-dark text-white text-sm font-medium px-4 py-2 rounded-full">
                    {isOpen ? "Fechar" : "Solicitar"}
                  </button>
                </div>

                {isOpen && (
                  <form onSubmit={(e) => { e.preventDefault(); request.mutate(p); }} className="mt-4 pt-4 border-t border-ink/10 grid gap-3">
                    <label className="text-xs text-ink-soft flex flex-col gap-1">
                      Pet
                      <select value={form.pet_id} onChange={(e) => setForm({ ...form, pet_id: e.target.value })}
                        className="border border-ink/15 rounded-xl px-3 py-2 text-sm bg-white">
                        <option value="">Sem pet específico</option>
                        {pets.map((pet) => <option key={pet.id} value={pet.id}>{pet.name}</option>)}
                      </select>
                    </label>
                    <label className="text-xs text-ink-soft flex flex-col gap-1">
                      Assunto
                      <input value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })}
                        placeholder="Ex: Banho e tosa higiênica" className="border border-ink/15 rounded-xl px-3 py-2 text-sm" />
                    </label>
                    <label className="text-xs text-ink-soft flex flex-col gap-1">
                      Mensagem
                      <textarea required rows={3} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })}
                        placeholder="Conte o que seu pet precisa e a melhor data."
                        className="border border-ink/15 rounded-xl px-3 py-2 text-sm resize-none" />
                    </label>
                    {request.error && <p className="text-xs text-destructive">{(request.error as Error).message}</p>}
                    <button disabled={request.isPending}
                      className="justify-self-start inline-flex items-center gap-2 bg-ink text-white text-sm font-medium px-4 py-2 rounded-full disabled:opacity-60">
                      Enviar pedido <Send size={14} />
                    </button>
                  </form>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
