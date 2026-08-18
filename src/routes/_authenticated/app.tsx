import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  PawPrint, Syringe, CalendarClock, MessageCircle, CreditCard, Stethoscope,
  Plus, Check, Clock, Phone, Mail, Send, ChevronRight, Search, Scissors,
  Dog, Cat, ShieldCheck, Sparkles, LogOut,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { formatBRL, formatDate, vaccineStatus, ageFromBirthDate } from "@/frontend/lib/format";
import { PetInsights } from "@/frontend/components/digipet/PetInsights";
import { MarketplaceTab, type ServiceCategory } from "@/frontend/components/digipet/Marketplace";
import { ProviderProfileEditor } from "@/frontend/components/digipet/ProviderProfileEditor";

export const Route = createFileRoute("/_authenticated/app")({
  component: DigiPetApp,
});

type Pet = { id: string; owner_id: string; name: string; species: string; breed: string | null; birth_date: string | null };
type Vaccine = { id: string; pet_id: string; name: string; applied_date: string; next_date: string; completed?: boolean | null };
type Appointment = {
  id: string; pet_id: string; date: string; type: string; professional: string | null;
  professional_id: string | null; status: string; notes: string | null;
  price: number | null; service_category: ServiceCategory;
};
type Role = "tutor" | "profissional" | "admin";

const speciesIcon: Record<string, typeof Dog> = { "Cão": Dog, Gato: Cat };
const NAV = [
  { id: "servicos", label: "Serviços", icon: Search, proOnly: false },
  { id: "pets", label: "Meus Pets", icon: PawPrint, proOnly: false },
  { id: "atendimentos", label: "Atendimentos", icon: CalendarClock, proOnly: false },
  { id: "assinaturas", label: "Planos", icon: CreditCard, proOnly: false },
  { id: "painel-pro", label: "Painel Pro", icon: ShieldCheck, proOnly: true },
  { id: "contato", label: "Contato", icon: MessageCircle, proOnly: false },
] as const;


function TagCard({ children, className = "", highlight = false }: { children: React.ReactNode; className?: string; highlight?: boolean }) {
  return (
    <div
      className={`relative rounded-[22px] border ${highlight ? "border-forest" : "border-ink/10"} bg-white shadow-[0_1px_2px_rgba(28,38,33,0.06)] ${className}`}
      style={{ clipPath: "polygon(26px 0, 100% 0, 100% 100%, 0 100%, 0 26px)" }}
    >
      <span className="absolute rounded-full border border-ink/15" style={{ top: 9, left: 9, width: 9, height: 9, background: "var(--background)" }} />
      {children}
    </div>
  );
}

function StatusDot({ tone }: { tone: "ok" | "warn" | "danger" }) {
  const map = { ok: "bg-sage", warn: "bg-mustard", danger: "bg-clay" };
  return <span className={`inline-block w-2 h-2 rounded-full ${map[tone]}`} />;
}

function DigiPetApp() {
  const [tab, setTab] = useState<(typeof NAV)[number]["id"]>("pets");
  const navigate = useNavigate();
  const qc = useQueryClient();

  const { data: profile } = useQuery({
    queryKey: ["me"],
    queryFn: async () => {
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) return null;
      const [{ data: p }, { data: r }] = await Promise.all([
        supabase.from("profiles").select("*").eq("id", u.user.id).maybeSingle(),
        supabase.from("user_roles").select("role").eq("user_id", u.user.id),
      ]);
      return { user: u.user, profile: p, roles: (r ?? []).map((x) => x.role as Role) };
    },
  });

  const { data: pets = [] } = useQuery<Pet[]>({
    queryKey: ["pets"],
    queryFn: async () => {
      const { data, error } = await supabase.from("pets").select("*").order("created_at");
      if (error) throw error;
      return data as Pet[];
    },
  });

  const { data: vaccines = [] } = useQuery<Vaccine[]>({
    queryKey: ["vaccines"],
    queryFn: async () => {
      const { data, error } = await supabase.from("vaccines").select("*").order("next_date");
      if (error) throw error;
      return data as Vaccine[];
    },
  });

  const { data: appointments = [] } = useQuery<Appointment[]>({
    queryKey: ["appointments"],
    queryFn: async () => {
      const { data, error } = await supabase.from("appointments").select("*").order("date", { ascending: false });
      if (error) throw error;
      return data as Appointment[];
    },
  });

  const { data: subscription } = useQuery({
    queryKey: ["subscription"],
    queryFn: async () => {
      const { data } = await supabase.from("subscriptions").select("*").order("created_at", { ascending: false }).limit(1).maybeSingle();
      return data;
    },
  });

  async function handleSignOut() {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }

  const isPro = profile?.roles?.some((r) => r === "profissional" || r === "admin") ?? false;
  const visibleNav = NAV.filter((n) => !n.proOnly || isPro);


  return (
    <div className="min-h-screen w-full flex bg-background text-foreground">
      <aside className="w-[220px] shrink-0 border-r border-ink/10 flex-col py-6 px-4 hidden md:flex">
        <div className="flex items-center gap-2 px-2 mb-8">
          <div className="w-8 h-8 rounded-full bg-forest flex items-center justify-center">
            <PawPrint size={16} className="text-white" />
          </div>
          <span className="font-serif text-lg">DigiPet</span>
        </div>
        <nav className="flex flex-col gap-1">
          {visibleNav.map(({ id, label, icon: Icon }) => (
            <button key={id} onClick={() => setTab(id)}
              className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${tab === id ? "bg-forest text-white" : "text-ink-soft hover:bg-cream"}`}>
              <Icon size={16} /> {label}
            </button>
          ))}
        </nav>
        <div className="mt-auto flex flex-col gap-3 px-2 pt-6">
          {isPro && (
            <p className="text-[11px] uppercase tracking-wide bg-mustard/15 text-mustard font-semibold px-2 py-1 rounded-full text-center">
              {profile?.roles?.includes("admin") ? "Admin" : "Profissional"}
            </p>
          )}
          <div className="flex items-center gap-2">
            <Sparkles size={14} className="text-mustard" />
            <p className="text-xs text-ink-muted truncate">
              {subscription ? `Plano ${subscription.plan}` : "Sem plano ativo"}
            </p>
          </div>
          <button onClick={handleSignOut} className="flex items-center gap-2 text-xs text-ink-soft hover:text-forest">
            <LogOut size={14} /> Sair
          </button>
        </div>
      </aside>

      <div className="md:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-ink/10 flex justify-around py-2 z-10">
        {visibleNav.map(({ id, label, icon: Icon }) => (
          <button key={id} onClick={() => setTab(id)} className={`flex flex-col items-center gap-0.5 px-2 py-1 text-[10px] ${tab === id ? "text-forest" : "text-ink-muted"}`}>
            <Icon size={18} /> {label}
          </button>
        ))}
      </div>

      <main className="flex-1 px-5 sm:px-8 py-8 pb-24 md:pb-8 max-w-6xl">
        {tab === "servicos" && <MarketplaceTab userName={profile?.profile?.full_name ?? ""} pets={pets} />}
        {tab === "assinaturas" && <SubscriptionsTab currentPlan={subscription} />}
        {tab === "atendimentos" && <AppointmentsTab pets={pets} appointments={appointments} isPro={isPro} onFindService={() => setTab("servicos")} />}
        {tab === "pets" && <PetsTab pets={pets} vaccines={vaccines} appointments={appointments} />}
        {tab === "painel-pro" && isPro && <ProfessionalPanelTab />}
        {tab === "contato" && <ContactTab userName={profile?.profile?.full_name ?? ""} />}

      </main>
    </div>
  );
}

/* -------------------- Subscriptions -------------------- */
const PET_COUNT_OPTIONS = [1, 2, 3, 4, 5] as const;
const monthlyBase: Record<number, number> = { 1: 49.9, 2: 89.9, 3: 124.9, 4: 154.9, 5: 179.9 };

function SubscriptionsTab({ currentPlan }: { currentPlan: any }) {
  const [period, setPeriod] = useState<"mensal" | "anual">("mensal");
  const qc = useQueryClient();

  const subscribe = useMutation({
    mutationFn: async ({ count, period }: { count: number; period: "mensal" | "anual" }) => {
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) throw new Error("Sem usuário");
      const renews = new Date();
      if (period === "anual") renews.setFullYear(renews.getFullYear() + 1);
      else renews.setMonth(renews.getMonth() + 1);
      const { error } = await supabase.from("subscriptions").insert({
        user_id: u.user.id,
        plan: `DigiPet ${period} ${count}`,
        period,
        pet_count: count,
        status: "pending",
        renews_at: renews.toISOString().slice(0, 10),
      });
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["subscription"] }),
  });

  return (
    <div>
      <div className="flex items-start justify-between flex-wrap gap-4 mb-6">
        <div>
          <p className="text-xs uppercase tracking-[0.14em] text-ink-muted font-medium mb-1">Planos DigiPet</p>
          <h2 className="font-serif text-[28px] leading-tight">Escolha a coleira certa para sua família</h2>
          <p className="text-ink-soft mt-1 max-w-md">Quanto menos pets na assinatura, menor o valor. Feche o plano anual e ganhe até 2 meses de desconto.</p>
        </div>
        <div className="inline-flex bg-cream rounded-full p-1 h-fit">
          {(["mensal", "anual"] as const).map((p) => (
            <button key={p} onClick={() => setPeriod(p)}
              className={`px-4 py-2 rounded-full text-sm font-medium capitalize ${period === p ? "bg-forest text-white" : "text-ink-soft"}`}>{p}</button>
          ))}
        </div>
      </div>

      {currentPlan && (
        <div className="mb-6 flex items-center gap-2 bg-sage/10 text-sage text-sm font-medium px-4 py-3 rounded-xl">
          <Check size={16} /> Plano ativo: {currentPlan.plan} · status <span className="capitalize">{currentPlan.status}</span>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {PET_COUNT_OPTIONS.map((count) => {
          const base = monthlyBase[count];
          const isAnnual = period === "anual";
          const totalPrice = isAnnual ? base * 10 : base;
          const perPetLabel = count === 1 ? "1 pet" : `${count} pets`;
          const popular = count === 3;
          return (
            <TagCard key={count} highlight={popular} className="p-5 flex flex-col">
              {popular && <span className="absolute -top-3 right-4 bg-mustard text-white text-[11px] font-semibold px-2.5 py-1 rounded-full tracking-wide">MAIS ESCOLHIDO</span>}
              <div className="flex items-center gap-2 text-forest mb-3">
                <PawPrint size={18} />
                <span className="font-mono text-xs">{perPetLabel.toUpperCase()}</span>
              </div>
              <h3 className="font-serif text-lg mb-1">DigiPet {period} {count}</h3>
              <p className="text-ink-muted text-xs mb-4">Para tutores com {perPetLabel}</p>
              <div className="mt-auto">
                <p className="font-mono text-[26px] leading-none">{formatBRL(totalPrice)}</p>
                <p className="text-xs text-ink-muted mt-1">{isAnnual ? `equivale a ${formatBRL(base)}/mês` : "cobrado todo mês"}</p>
                {isAnnual && <p className="text-xs text-sage font-medium mt-1">2 meses grátis</p>}
                <button
                  onClick={() => subscribe.mutate({ count, period })}
                  disabled={subscribe.isPending}
                  className="w-full mt-4 bg-forest hover:bg-forest-dark text-white text-sm font-medium py-2.5 rounded-full flex items-center justify-center gap-1.5 disabled:opacity-60">
                  Assinar plano <ChevronRight size={15} />
                </button>
              </div>
            </TagCard>
          );
        })}
      </div>

      <p className="text-xs text-ink-muted mt-4">
        Cobrança real (Stripe/Pix) será ativada em breve — por enquanto o plano é registrado no seu perfil como "pendente".
      </p>

      <div className="mt-8 grid sm:grid-cols-3 gap-4">
        {[
          { icon: Syringe, title: "Carteira de vacinação digital", desc: "Histórico completo sempre à mão." },
          { icon: Stethoscope, title: "Atendimentos registrados", desc: "Cada consulta organizada por pet." },
          { icon: ShieldCheck, title: "Suporte com profissional", desc: "Fale direto com a equipe." },
        ].map(({ icon: Icon, title, desc }) => (
          <div key={title} className="flex gap-3 p-4 rounded-2xl bg-cream/60">
            <Icon size={20} className="text-forest shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-medium">{title}</p>
              <p className="text-xs text-ink-soft mt-0.5">{desc}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* -------------------- Appointments (somente leitura para o tutor) -------------------- */
function AppointmentsTab({
  pets, appointments, isPro, onFindService,
}: { pets: Pet[]; appointments: Appointment[]; isPro: boolean; onFindService: () => void }) {
  const [filterPet, setFilterPet] = useState("todos");
  const petName = (id: string) => pets.find((p) => p.id === id)?.name ?? "—";

  const filtered = useMemo(
    () => (filterPet === "todos" ? appointments : appointments.filter((a) => a.pet_id === filterPet)),
    [appointments, filterPet]
  );

  const today = new Date().toISOString().slice(0, 10);
  const upcoming = useMemo(
    () => filtered.filter((a) => a.date >= today && a.status === "agendado").sort((a, b) => a.date.localeCompare(b.date)),
    [filtered, today]
  );
  const history = useMemo(() => filtered.filter((a) => !upcoming.includes(a)), [filtered, upcoming]);
  const totalSpent = filtered.reduce((s, a) => s + (Number(a.price) || 0), 0);

  return (
    <div>
      <div className="flex items-start justify-between flex-wrap gap-3 mb-6">
        <div>
          <p className="text-xs uppercase tracking-[0.14em] text-ink-muted font-medium mb-1">Seus atendimentos</p>
          <h2 className="font-serif text-[28px] leading-tight">Agenda e histórico</h2>
          <p className="text-ink-soft mt-1 max-w-xl">
            Os atendimentos são confirmados pelo profissional e entram aqui automaticamente — você não precisa registrar nada.
          </p>
        </div>
        <button onClick={onFindService} className="flex items-center gap-1.5 bg-forest text-white text-sm font-medium px-4 py-2.5 rounded-full hover:bg-forest-dark">
          <Search size={16} /> Contratar serviço
        </button>
      </div>

      <div className="grid sm:grid-cols-3 gap-4 mb-6">
        <TagCard className="p-4">
          <p className="text-xs text-ink-muted font-mono">PRÓXIMO ATENDIMENTO</p>
          <p className="font-serif text-xl mt-1">{upcoming[0] ? formatDate(upcoming[0].date) : "—"}</p>
          {upcoming[0] && <p className="text-xs text-ink-soft">{petName(upcoming[0].pet_id)} · {upcoming[0].type}</p>}
        </TagCard>
        <TagCard className="p-4">
          <p className="text-xs text-ink-muted font-mono">ATENDIMENTOS REALIZADOS</p>
          <p className="font-serif text-3xl mt-1">{history.length}</p>
        </TagCard>
        <TagCard className="p-4">
          <p className="text-xs text-ink-muted font-mono">TOTAL INVESTIDO</p>
          <p className="font-serif text-2xl mt-1">{formatBRL(totalSpent)}</p>
        </TagCard>
      </div>

      <div className="bg-white rounded-2xl border border-ink/10 p-4">
        <div className="flex items-center justify-between mb-3 gap-3 flex-wrap">
          <p className="text-sm font-medium">Agenda {isPro && <span className="text-xs text-mustard ml-2">(visão profissional)</span>}</p>
          <select value={filterPet} onChange={(e) => setFilterPet(e.target.value)} className="text-sm border border-ink/15 rounded-full px-3 py-1.5 bg-white">
            <option value="todos">Todos os pets</option>
            {pets.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </div>
        <div className="divide-y divide-ink/5">
          {[...upcoming, ...history].map((a) => (
            <div key={a.id} className="flex items-center gap-3 py-3 flex-wrap">
              <div className="w-9 h-9 rounded-full bg-cream flex items-center justify-center shrink-0">
                {a.service_category === "banho_tosa"
                  ? <Scissors size={16} className="text-forest" />
                  : <Stethoscope size={16} className="text-forest" />}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium">{petName(a.pet_id)} · {a.type}</p>
                <p className="text-xs text-ink-muted truncate">
                  {a.service_category === "banho_tosa" ? "Banho & tosa" : "Veterinário"}
                  {a.professional ? ` · ${a.professional}` : ""}{a.notes ? ` — ${a.notes}` : ""}
                </p>
              </div>
              {a.price != null && <span className="text-xs font-mono text-forest">{formatBRL(Number(a.price))}</span>}
              <span className={`text-[11px] font-medium px-2 py-1 rounded-full capitalize ${
                a.status === "concluido" ? "bg-sage/15 text-sage" :
                a.status === "cancelado" ? "bg-clay/15 text-clay" : "bg-mustard/15 text-mustard"
              }`}>{a.status}</span>
              <p className="text-xs font-mono text-ink-soft shrink-0">{formatDate(a.date)}</p>
            </div>
          ))}
          {filtered.length === 0 && (
            <p className="text-sm text-ink-muted py-4">
              Nenhum atendimento ainda. Contrate um veterinário ou banho &amp; tosa na aba Serviços.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}


/* -------------------- Pets & Vaccines -------------------- */
function PetsTab({ pets, vaccines, appointments }: { pets: Pet[]; vaccines: Vaccine[]; appointments: Appointment[] }) {

  const [selectedId, setSelectedId] = useState<string | null>(pets[0]?.id ?? null);
  const [showPet, setShowPet] = useState(false);
  const [showVac, setShowVac] = useState(false);
  const [newPet, setNewPet] = useState({ name: "", species: "Cão", breed: "", birth_date: "" });
  const [newVac, setNewVac] = useState({ name: "", applied_date: "", next_date: "", completed: false });
  const qc = useQueryClient();

  useEffect(() => { if (!selectedId && pets[0]) setSelectedId(pets[0].id); }, [pets, selectedId]);

  const selectedPet = pets.find((p) => p.id === selectedId) ?? null;
  const petVaccines = vaccines.filter((v) => v.pet_id === selectedId);

  const addPet = useMutation({
    mutationFn: async () => {
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) throw new Error("Sem usuário");
      const { data, error } = await supabase.from("pets").insert({
        owner_id: u.user.id,
        name: newPet.name.trim(),
        species: newPet.species,
        breed: newPet.breed || null,
        birth_date: newPet.birth_date || null,
      }).select().single();
      if (error) throw error;
      return data as Pet;
    },
    onSuccess: (data) => {
      qc.invalidateQueries({ queryKey: ["pets"] });
      setNewPet({ name: "", species: "Cão", breed: "", birth_date: "" });
      setShowPet(false);
      setSelectedId(data.id);
    },
  });

  const addVac = useMutation({
    mutationFn: async () => {
      if (!selectedId) return;
      const applied = newVac.applied_date.trim();
      if (!applied) throw new Error("Informe a data de aplicação.");
      const next = newVac.completed ? applied : newVac.next_date.trim();
      if (!next) throw new Error("Informe a data da próxima dose.");
      const { error } = await supabase.from("vaccines").insert({
        pet_id: selectedId,
        name: newVac.name.trim(),
        applied_date: applied,
        next_date: next,
        completed: newVac.completed,
        completed_at: newVac.completed ? applied : null,
      });
      if (error) throw error;
    },

    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["vaccines"] });
      setNewVac({ name: "", applied_date: "", next_date: "", completed: false });
      setShowVac(false);
    },
  });

  const toggleVacComplete = useMutation({
    mutationFn: async ({ id, completed }: { id: string; completed: boolean }) => {
      const { error } = await supabase.from("vaccines")
        .update({ completed, completed_at: completed ? new Date().toISOString().slice(0, 10) : null })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["vaccines"] }),
  });

  return (
    <div>
      <div className="flex items-start justify-between flex-wrap gap-4 mb-6">
        <div>
          <p className="text-xs uppercase tracking-[0.14em] text-ink-muted font-medium mb-1">Administração de pets</p>
          <h2 className="font-serif text-[28px] leading-tight">Seus pets e a carteira de vacinação</h2>
        </div>
        <button onClick={() => setShowPet((v) => !v)} className="flex items-center gap-1.5 bg-forest text-white text-sm font-medium px-4 py-2.5 rounded-full hover:bg-forest-dark">
          <Plus size={16} /> Adicionar pet
        </button>
      </div>

      {showPet && (
        <form onSubmit={(e) => { e.preventDefault(); addPet.mutate(); }} className="bg-white border border-ink/10 rounded-2xl p-4 mb-6 grid sm:grid-cols-4 gap-3">
          <input required placeholder="Nome" value={newPet.name} onChange={(e) => setNewPet({ ...newPet, name: e.target.value })} className="border border-ink/15 rounded-xl px-3 py-2 text-sm" />
          <select value={newPet.species} onChange={(e) => setNewPet({ ...newPet, species: e.target.value })} className="border border-ink/15 rounded-xl px-3 py-2 text-sm">
            {Object.keys(speciesIcon).map((s) => <option key={s}>{s}</option>)}
          </select>
          <input placeholder="Raça" value={newPet.breed} onChange={(e) => setNewPet({ ...newPet, breed: e.target.value })} className="border border-ink/15 rounded-xl px-3 py-2 text-sm" />
          <label className="text-xs text-ink-soft flex flex-col gap-1 sm:col-span-1">
            Data de nascimento
            <input required type="date" max={new Date().toISOString().slice(0,10)} value={newPet.birth_date} onChange={(e) => setNewPet({ ...newPet, birth_date: e.target.value })} className="border border-ink/15 rounded-xl px-3 py-2 text-sm" />
          </label>
          {addPet.error && <p className="text-xs text-destructive sm:col-span-4">{(addPet.error as Error).message}</p>}
          <button disabled={addPet.isPending} className="sm:col-span-4 justify-self-start bg-ink text-white text-sm font-medium px-4 py-2 rounded-full disabled:opacity-60">Salvar pet</button>
        </form>
      )}

      {pets.length === 0 ? (
        <div className="bg-white border border-dashed border-ink/15 rounded-2xl p-8 text-center">
          <PawPrint size={28} className="text-forest mx-auto mb-2" />
          <p className="text-sm text-ink-soft">Nenhum pet cadastrado ainda. Adicione o primeiro para começar.</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 mb-8">
          {pets.map((pet) => {
            const Icon = speciesIcon[pet.species] || PawPrint;
            const active = pet.id === selectedId;
            return (
              <TagCard key={pet.id} highlight={active} className="p-4 cursor-pointer">
                <button onClick={() => setSelectedId(pet.id)} className="text-left w-full">
                  <Icon size={20} className="text-forest mb-2" />
                  <p className="font-serif text-base">{pet.name}</p>
                  <p className="text-xs text-ink-muted">{pet.species} · {pet.breed || "SRD"}</p>
                  <p className="text-[11px] text-ink-muted mt-0.5">{ageFromBirthDate(pet.birth_date)}</p>
                </button>
              </TagCard>
            );
          })}
        </div>
      )}

      {selectedPet && (
        <div className="mb-8">
          <PetInsights pet={selectedPet} vaccines={vaccines} appointments={appointments} />
        </div>
      )}



      {selectedPet && (
        <div className="bg-white rounded-2xl border border-ink/10 overflow-hidden">
          <div className="bg-forest px-5 py-4 flex items-center justify-between">
            <div className="text-white">
              <p className="text-xs uppercase tracking-wider text-white/70 font-mono">Carteira de vacinação</p>
              <p className="font-serif text-xl">{selectedPet.name}</p>
            </div>
            <button onClick={() => setShowVac((v) => !v)} className="flex items-center gap-1 bg-white/15 hover:bg-white/25 text-white text-xs font-medium px-3 py-1.5 rounded-full">
              <Plus size={14} /> Registrar vacina
            </button>
          </div>

          {showVac && (
            <form onSubmit={(e) => { e.preventDefault(); addVac.mutate(); }} className="grid sm:grid-cols-4 gap-3 p-4 bg-cream/50">
              <input required placeholder="Nome da vacina" value={newVac.name} onChange={(e) => setNewVac({ ...newVac, name: e.target.value })} className="border border-ink/15 rounded-xl px-3 py-2 text-sm sm:col-span-2" />
              <label className="text-xs text-ink-soft flex flex-col gap-1">
                Data da aplicação
                <input required type="date" value={newVac.applied_date} onChange={(e) => setNewVac({ ...newVac, applied_date: e.target.value })} className="border border-ink/15 rounded-xl px-3 py-2 text-sm" />
              </label>
              <label className="text-xs text-ink-soft flex flex-col gap-1">
                Próxima dose
                <input required={!newVac.completed} disabled={newVac.completed} type="date" value={newVac.next_date} onChange={(e) => setNewVac({ ...newVac, next_date: e.target.value })} className="border border-ink/15 rounded-xl px-3 py-2 text-sm disabled:opacity-50" />
              </label>
              <label className="sm:col-span-4 flex items-center gap-2 text-sm text-ink-soft">
                <input type="checkbox" checked={newVac.completed}
                  onChange={(e) => setNewVac({ ...newVac, completed: e.target.checked, next_date: e.target.checked ? newVac.applied_date : newVac.next_date })}
                  className="w-4 h-4 accent-forest" />
                Todas as doses aplicadas — marcar vacina como completa
              </label>
              {addVac.error && <p className="text-xs text-destructive sm:col-span-4">{(addVac.error as Error).message}</p>}
              <button disabled={addVac.isPending} className="sm:col-span-4 justify-self-start bg-ink text-white text-sm font-medium px-4 py-2 rounded-full disabled:opacity-60">Salvar vacina</button>
            </form>
          )}

          <div className="divide-y divide-ink/5">
            {petVaccines.length === 0 && <p className="text-sm text-ink-muted p-5">Nenhuma vacina registrada ainda para {selectedPet.name}.</p>}
            {petVaccines.map((v) => {
              const done = !!v.completed;
              const status = vaccineStatus(v.next_date, done);
              return (
                <div key={v.id} className="flex items-center gap-3 px-5 py-3.5">
                  <Syringe size={17} className="text-forest shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium">{v.name}</p>
                    <p className="text-xs text-ink-muted">
                      Aplicada em {formatDate(v.applied_date)} · {done ? "todas as doses aplicadas" : `próxima dose ${formatDate(v.next_date)}`}
                    </p>
                  </div>
                  <span className="flex items-center gap-1.5 text-xs font-medium shrink-0">
                    <StatusDot tone={status.tone} /> {status.label}
                  </span>
                  <button
                    onClick={() => toggleVacComplete.mutate({ id: v.id, completed: !done })}
                    disabled={toggleVacComplete.isPending}
                    className={`text-xs font-medium px-3 py-1.5 rounded-full shrink-0 disabled:opacity-60 ${done ? "border border-ink/15 text-ink-soft hover:bg-cream" : "bg-forest text-white hover:bg-forest-dark"}`}>
                    {done ? "Reabrir" : "Marcar como completa"}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

/* -------------------- Contact -------------------- */
function ContactTab({ userName }: { userName: string }) {
  const [form, setForm] = useState({ name: userName, subject: "", message: "" });
  const [sent, setSent] = useState(false);

  useEffect(() => { setForm((f) => ({ ...f, name: userName })); }, [userName]);

  const submit = useMutation({
    mutationFn: async () => {
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) throw new Error("Sem usuário");
      const { error } = await supabase.from("contact_messages").insert({
        user_id: u.user.id,
        name: form.name || "Tutor",
        subject: form.subject || null,
        message: form.message,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      setSent(true);
      setForm({ name: userName, subject: "", message: "" });
    },
  });

  return (
    <div>
      <div className="mb-6">
        <p className="text-xs uppercase tracking-[0.14em] text-ink-muted font-medium mb-1">Fale com um profissional</p>
        <h2 className="font-serif text-[28px] leading-tight">Alguma dúvida sobre seu pet?</h2>
      </div>

      <div className="grid lg:grid-cols-[280px_1fr] gap-6">
        <TagCard className="p-5 h-fit">
          <div className="w-12 h-12 rounded-full bg-cream flex items-center justify-center mb-3">
            <Stethoscope size={20} className="text-forest" />
          </div>
          <p className="font-serif text-lg">Dra. Camila Freitas</p>
          <p className="text-xs text-ink-muted mb-4">Médica-veterinária responsável</p>
          <div className="space-y-2 text-sm text-ink-soft">
            <p className="flex items-center gap-2"><Phone size={15} className="text-forest" /> (81) 4002-8922</p>
            <p className="flex items-center gap-2"><Mail size={15} className="text-forest" /> atendimento@digipet.com.br</p>
            <p className="flex items-center gap-2"><Clock size={15} className="text-forest" /> Seg. a sáb., 8h às 19h</p>
          </div>
        </TagCard>

        <div className="bg-white rounded-2xl border border-ink/10 p-5">
          {sent && (
            <div className="flex items-center gap-2 bg-sage/10 text-sage text-sm font-medium px-4 py-3 rounded-xl mb-4">
              <Check size={16} /> Mensagem enviada! A equipe responde em até 1 dia útil.
            </div>
          )}
          <form onSubmit={(e) => { e.preventDefault(); submit.mutate(); }} className="grid sm:grid-cols-2 gap-4">
            <label className="text-xs text-ink-soft flex flex-col gap-1">
              Seu nome
              <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="border border-ink/15 rounded-xl px-3 py-2 text-sm" />
            </label>
            <label className="text-xs text-ink-soft flex flex-col gap-1">
              Assunto
              <input value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} className="border border-ink/15 rounded-xl px-3 py-2 text-sm" />
            </label>
            <label className="text-xs text-ink-soft flex flex-col gap-1 sm:col-span-2">
              Mensagem
              <textarea required rows={4} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} className="border border-ink/15 rounded-xl px-3 py-2 text-sm resize-none" />
            </label>
            {submit.error && <p className="text-xs text-destructive sm:col-span-2">{(submit.error as Error).message}</p>}
            <button disabled={submit.isPending} className="sm:col-span-2 justify-self-start flex items-center gap-2 bg-forest text-white text-sm font-medium px-5 py-2.5 rounded-full hover:bg-forest-dark disabled:opacity-60">
              Enviar mensagem <Send size={15} />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}


/* -------------------- Professional Panel (pro users) -------------------- */
type IncomingRequest = {
  id: string;
  user_id: string | null;
  name: string;
  subject: string | null;
  message: string;
  pet_id: string | null;
  status: string;
  service_category: ServiceCategory;
  created_at: string;
};

function ProfessionalPanelTab() {
  const qc = useQueryClient();
  const [scheduling, setScheduling] = useState<string | null>(null);
  const [form, setForm] = useState({
    date: "", type: "Consulta", notes: "", pet_id: "",
    price: "", service_category: "veterinario" as ServiceCategory,
  });


  const { data: me } = useQuery({
    queryKey: ["me-id"],
    queryFn: async () => (await supabase.auth.getUser()).data.user,
  });

  const { data: requests = [], isLoading } = useQuery<IncomingRequest[]>({
    queryKey: ["pro-requests", me?.id],
    enabled: !!me,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("contact_messages")
        .select("id, user_id, name, subject, message, pet_id, status, service_category, created_at")
        .eq("professional_id", me!.id)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as IncomingRequest[];
    },
  });

  const { data: allPets = [] } = useQuery<Pet[]>({
    queryKey: ["pro-pets"],
    queryFn: async () => {
      const { data, error } = await supabase.from("pets").select("*");
      if (error) throw error;
      return data as Pet[];
    },
  });

  const { data: myAppointments = [] } = useQuery<Appointment[]>({
    queryKey: ["pro-appointments", me?.id],
    enabled: !!me,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("appointments")
        .select("*")
        .eq("professional_id", me!.id)
        .order("date", { ascending: false });
      if (error) throw error;
      return data as Appointment[];
    },
  });

  const petName = (id: string | null) => allPets.find((p) => p.id === id)?.name ?? "—";

  const schedule = useMutation({
    mutationFn: async (req: IncomingRequest) => {
      const petId = form.pet_id || req.pet_id;
      if (!petId) throw new Error("Selecione um pet para o agendamento");
      if (!form.date) throw new Error("Escolha a data do atendimento");
      const { error: apptErr } = await supabase.from("appointments").insert({
        pet_id: petId,
        date: form.date,
        type: form.type || "Consulta",
        professional_id: me!.id,
        professional: null,
        notes: form.notes || null,
        status: "agendado",
        price: form.price ? Number(form.price) : null,
        service_category: form.service_category,
      });

      if (apptErr) throw apptErr;
      const { error: msgErr } = await supabase
        .from("contact_messages")
        .update({ status: "atendido" })
        .eq("id", req.id);
      if (msgErr) throw msgErr;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["pro-requests"] });
      qc.invalidateQueries({ queryKey: ["pro-appointments"] });
      qc.invalidateQueries({ queryKey: ["appointments"] });
      setScheduling(null);
      setForm({ date: "", type: "Consulta", notes: "", pet_id: "", price: "", service_category: "veterinario" });
    },
  });

  const updateStatus = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      const { error } = await supabase.from("appointments").update({ status }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["pro-appointments"] });
      qc.invalidateQueries({ queryKey: ["appointments"] });
    },
  });

  const pending = requests.filter((r) => r.status !== "atendido");
  const handled = requests.filter((r) => r.status === "atendido");

  return (
    <div>
      <div className="mb-6">
        <p className="text-xs uppercase tracking-[0.14em] text-ink-muted font-medium mb-1">Painel do profissional</p>
        <h2 className="font-serif text-[28px] leading-tight">Solicitações e agendamentos</h2>
        <p className="text-ink-soft mt-1 max-w-xl">
          Receba pedidos dos tutores e agende atendimentos direto na plataforma. O agendamento aparece automaticamente na conta do tutor.
        </p>
      </div>

      <div className="grid sm:grid-cols-3 gap-4 mb-6">
        <TagCard className="p-4">
          <p className="text-xs text-ink-muted font-mono">SOLICITAÇÕES ABERTAS</p>
          <p className="font-serif text-3xl mt-1">{pending.length}</p>
        </TagCard>
        <TagCard className="p-4">
          <p className="text-xs text-ink-muted font-mono">AGENDAMENTOS ATIVOS</p>
          <p className="font-serif text-3xl mt-1">{myAppointments.filter((a) => a.status === "agendado").length}</p>
        </TagCard>
        <TagCard className="p-4">
          <p className="text-xs text-ink-muted font-mono">ATENDIMENTOS CONCLUÍDOS</p>
          <p className="font-serif text-3xl mt-1">{myAppointments.filter((a) => a.status === "concluido").length}</p>
        </TagCard>
      </div>

      <div className="mb-8">
        {me && <ProviderProfileEditor userId={me.id} />}
      </div>



      <section className="mb-8">
        <h3 className="font-serif text-xl mb-3">Solicitações recebidas</h3>
        {isLoading ? (
          <p className="text-sm text-ink-muted">Carregando...</p>
        ) : pending.length === 0 ? (
          <TagCard className="p-5">
            <p className="text-sm text-ink-soft">Nenhuma solicitação em aberto no momento.</p>
          </TagCard>
        ) : (
          <div className="space-y-3">
            {pending.map((r) => {
              const isOpen = scheduling === r.id;
              return (
                <div key={r.id} className="bg-white border border-ink/10 rounded-2xl p-4">
                  <div className="flex items-start justify-between gap-3 flex-wrap">
                    <div className="min-w-0 flex-1">
                      <p className="font-medium text-sm">{r.name} <span className="text-ink-muted font-normal">· {formatDate(r.created_at)}</span></p>
                      {r.subject && <p className="text-xs text-forest font-medium">{r.subject}</p>}
                      <p className="text-xs text-ink-muted mt-0.5">Pet indicado: {petName(r.pet_id)}</p>
                      <p className="text-sm text-ink-soft mt-2 whitespace-pre-wrap">{r.message}</p>
                    </div>
                    <button
                      onClick={() => { setScheduling(isOpen ? null : r.id); setForm({ date: "", type: "Consulta", notes: "", pet_id: r.pet_id ?? "", price: "", service_category: r.service_category ?? "veterinario" }); }}
                      className="flex items-center gap-1.5 bg-forest text-white text-xs font-medium px-3 py-2 rounded-full hover:bg-forest-dark shrink-0"
                    >
                      <Plus size={14} /> {isOpen ? "Cancelar" : "Agendar"}
                    </button>
                  </div>
                  {isOpen && (
                    <form
                      onSubmit={(e) => { e.preventDefault(); schedule.mutate(r); }}
                      className="mt-4 pt-4 border-t border-ink/10 grid sm:grid-cols-4 gap-3"
                    >
                      <label className="text-xs text-ink-soft flex flex-col gap-1">
                        Data
                        <input required type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} className="border border-ink/15 rounded-xl px-3 py-2 text-sm" />
                      </label>
                      <label className="text-xs text-ink-soft flex flex-col gap-1">
                        Tipo
                        <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })} className="border border-ink/15 rounded-xl px-3 py-2 text-sm bg-white">
                          {["Consulta", "Vacinação", "Exame", "Cirurgia", "Retorno"].map((t) => <option key={t}>{t}</option>)}
                        </select>
                      </label>
                      <label className="text-xs text-ink-soft flex flex-col gap-1 sm:col-span-2">
                        Pet
                        <select required value={form.pet_id} onChange={(e) => setForm({ ...form, pet_id: e.target.value })} className="border border-ink/15 rounded-xl px-3 py-2 text-sm bg-white">
                          <option value="">Selecionar pet do tutor</option>
                          {allPets.filter((p) => p.owner_id === r.user_id).map((p) => (
                            <option key={p.id} value={p.id}>{p.name} ({p.species})</option>
                          ))}
                        </select>
                      </label>
                      <label className="text-xs text-ink-soft flex flex-col gap-1 sm:col-span-2">
                        Serviço
                        <select value={form.service_category} onChange={(e) => setForm({ ...form, service_category: e.target.value as ServiceCategory })} className="border border-ink/15 rounded-xl px-3 py-2 text-sm bg-white">
                          <option value="veterinario">Veterinário</option>
                          <option value="banho_tosa">Banho &amp; tosa</option>
                        </select>
                      </label>
                      <label className="text-xs text-ink-soft flex flex-col gap-1 sm:col-span-2">
                        Valor do serviço (R$)
                        <input type="number" min="0" step="0.01" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} className="border border-ink/15 rounded-xl px-3 py-2 text-sm" />
                      </label>
                      <label className="text-xs text-ink-soft flex flex-col gap-1 sm:col-span-4">
                        Observações
                        <textarea rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className="border border-ink/15 rounded-xl px-3 py-2 text-sm resize-none" />
                      </label>

                      {schedule.error && <p className="text-xs text-destructive sm:col-span-4">{(schedule.error as Error).message}</p>}
                      <button disabled={schedule.isPending} className="sm:col-span-4 justify-self-start bg-ink text-white text-sm font-medium px-4 py-2 rounded-full disabled:opacity-60 flex items-center gap-1.5">
                        <CalendarClock size={14} /> Confirmar agendamento
                      </button>
                    </form>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      <section className="mb-8">
        <h3 className="font-serif text-xl mb-3">Meus agendamentos</h3>
        {myAppointments.length === 0 ? (
          <TagCard className="p-5">
            <p className="text-sm text-ink-soft">Você ainda não tem atendimentos agendados.</p>
          </TagCard>
        ) : (
          <div className="bg-white rounded-2xl border border-ink/10 divide-y divide-ink/5">
            {myAppointments.map((a) => (
              <div key={a.id} className="flex items-center gap-3 px-4 py-3 flex-wrap">
                <div className="w-9 h-9 rounded-full bg-cream flex items-center justify-center shrink-0">
                  <Stethoscope size={16} className="text-forest" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium">{petName(a.pet_id)} · {a.type}</p>
                  {a.notes && <p className="text-xs text-ink-muted truncate">{a.notes}</p>}
                </div>
                <span className={`text-[11px] font-medium px-2 py-1 rounded-full capitalize ${
                  a.status === "concluido" ? "bg-sage/15 text-sage" :
                  a.status === "cancelado" ? "bg-clay/15 text-clay" : "bg-mustard/15 text-mustard"
                }`}>{a.status}</span>
                <p className="text-xs font-mono text-ink-soft">{formatDate(a.date)}</p>
                {a.status === "agendado" && (
                  <div className="flex gap-1.5">
                    <button onClick={() => updateStatus.mutate({ id: a.id, status: "concluido" })} className="text-[11px] bg-sage text-white px-2.5 py-1 rounded-full hover:opacity-90">Concluir</button>
                    <button onClick={() => updateStatus.mutate({ id: a.id, status: "cancelado" })} className="text-[11px] bg-cream text-ink px-2.5 py-1 rounded-full hover:bg-cream/70">Cancelar</button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {handled.length > 0 && (
        <section>
          <h3 className="font-serif text-xl mb-3">Solicitações atendidas</h3>
          <div className="bg-white rounded-2xl border border-ink/10 divide-y divide-ink/5">
            {handled.map((r) => (
              <div key={r.id} className="flex items-center gap-3 px-4 py-3">
                <Check size={16} className="text-sage shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{r.name} — {r.subject || "Sem assunto"}</p>
                  <p className="text-xs text-ink-muted truncate">{r.message}</p>
                </div>
                <p className="text-xs font-mono text-ink-soft">{formatDate(r.created_at)}</p>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

