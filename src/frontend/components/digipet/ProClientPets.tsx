import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { PawPrint, Dog, Cat, Syringe, CalendarClock, Search } from "lucide-react";

import { supabase } from "@/integrations/supabase/client";
import { formatBRL, formatDate, vaccineStatus, ageFromBirthDate } from "@/frontend/lib/format";
import { TagCard, StatusDot } from "@/frontend/components/digipet/ui";

type ClientPet = { id: string; owner_id: string; name: string; species: string; breed: string | null; birth_date: string | null };
type ClientVaccine = { id: string; pet_id: string; name: string; applied_date: string; next_date: string; completed: boolean | null };
type ProAppt = { id: string; pet_id: string; date: string; type: string; status: string; price: number | null };

const speciesIcon: Record<string, typeof Dog> = { "Cão": Dog, Gato: Cat };

export function ProClientPetsTab({ userId }: { userId: string | undefined }) {
  const [term, setTerm] = useState("");
  const [selected, setSelected] = useState<string | null>(null);

  const { data: pets = [], isLoading } = useQuery<ClientPet[]>({
    queryKey: ["pro-client-pets"],
    enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("pets")
        .select("id, owner_id, name, species, breed, birth_date")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as ClientPet[];
    },
  });

  const { data: vaccines = [] } = useQuery<ClientVaccine[]>({
    queryKey: ["pro-client-vaccines"],
    enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("vaccines")
        .select("id, pet_id, name, applied_date, next_date, completed")
        .order("next_date");
      if (error) throw error;
      return (data ?? []) as ClientVaccine[];
    },
  });

  const { data: appointments = [] } = useQuery<ProAppt[]>({
    queryKey: ["pro-client-appointments", userId],
    enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("appointments")
        .select("id, pet_id, date, type, status, price")
        .eq("professional_id", userId!)
        .order("date", { ascending: false });
      if (error) throw error;
      return (data ?? []) as ProAppt[];
    },
  });

  const { data: tutors = [] } = useQuery({
    queryKey: ["pro-client-tutors", userId],
    enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("contact_messages")
        .select("user_id, name")
        .eq("professional_id", userId!);
      if (error) throw error;
      return (data ?? []) as { user_id: string | null; name: string }[];
    },
  });

  const tutorName = (ownerId: string) =>
    tutors.find((t) => t.user_id === ownerId)?.name ?? `Tutor ${ownerId.slice(0, 6)}`;

  const filtered = useMemo(() => {
    const q = term.trim().toLowerCase();
    if (!q) return pets;
    return pets.filter((p) =>
      [p.name, p.species, p.breed ?? "", tutorName(p.owner_id)].join(" ").toLowerCase().includes(q),
    );
  }, [pets, term, tutors]);

  const current = filtered.find((p) => p.id === selected) ?? filtered[0] ?? null;
  const petVaccines = current ? vaccines.filter((v) => v.pet_id === current.id) : [];
  const petAppts = current ? appointments.filter((a) => a.pet_id === current.id) : [];

  return (
    <div>
      <div className="flex items-start justify-between flex-wrap gap-4 mb-6">
        <div>
          <p className="text-xs uppercase tracking-[0.14em] text-ink-muted font-medium mb-1">Área do profissional</p>
          <h2 className="font-serif text-[28px] leading-tight">Pets dos clientes</h2>
          <p className="text-ink-soft mt-1 max-w-md">Consulte a ficha, o histórico de vacinas e os atendimentos dos pets registrados na plataforma.</p>
        </div>
        <label className="relative">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted" />
          <input value={term} onChange={(e) => setTerm(e.target.value)} placeholder="Buscar pet, raça ou tutor"
            className="border border-ink/15 rounded-full pl-9 pr-4 py-2.5 text-sm w-[260px] bg-white" />
        </label>
      </div>

      {isLoading ? (
        <p className="text-sm text-ink-muted">Carregando pets...</p>
      ) : filtered.length === 0 ? (
        <TagCard className="p-8 text-center">
          <PawPrint size={26} className="text-forest mx-auto mb-2" />
          <p className="text-sm text-ink-soft">Nenhum pet de cliente encontrado.</p>
        </TagCard>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 mb-8">
          {filtered.map((pet) => {
            const Icon = speciesIcon[pet.species] || PawPrint;
            return (
              <TagCard key={pet.id} highlight={current?.id === pet.id} className="p-4">
                <button onClick={() => setSelected(pet.id)} className="text-left w-full">
                  <Icon size={20} className="text-forest mb-2" />
                  <p className="font-serif text-base">{pet.name}</p>
                  <p className="text-xs text-ink-muted">{pet.species} · {pet.breed || "SRD"}</p>
                  <p className="text-[11px] text-ink-muted mt-0.5">{ageFromBirthDate(pet.birth_date)}</p>
                  <p className="text-[11px] text-forest mt-1 truncate">{tutorName(pet.owner_id)}</p>
                </button>
              </TagCard>
            );
          })}
        </div>
      )}

      {current && (
        <div className="grid lg:grid-cols-2 gap-5">
          <div className="bg-white rounded-2xl border border-ink/10 overflow-hidden">
            <div className="bg-forest px-5 py-4 text-white">
              <p className="text-xs uppercase tracking-wider text-white/70 font-mono">Carteira de vacinação</p>
              <p className="font-serif text-xl">{current.name}</p>
            </div>
            <div className="divide-y divide-ink/5">
              {petVaccines.length === 0 && <p className="text-sm text-ink-muted p-5">Nenhuma vacina registrada.</p>}
              {petVaccines.map((v) => {
                const status = vaccineStatus(v.next_date, !!v.completed);
                return (
                  <div key={v.id} className="flex items-center gap-3 px-5 py-3.5">
                    <Syringe size={17} className="text-forest shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium">{v.name}</p>
                      <p className="text-xs text-ink-muted">
                        Aplicada em {formatDate(v.applied_date)} · {v.completed ? "esquema completo" : `próxima ${formatDate(v.next_date)}`}
                      </p>
                    </div>
                    <span className="flex items-center gap-1.5 text-xs font-medium shrink-0">
                      <StatusDot tone={status.tone} /> {status.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-ink/10 overflow-hidden">
            <div className="bg-ink px-5 py-4 text-white">
              <p className="text-xs uppercase tracking-wider text-white/70 font-mono">Seus atendimentos com este pet</p>
              <p className="font-serif text-xl">{petAppts.length} registro(s)</p>
            </div>
            <div className="divide-y divide-ink/5">
              {petAppts.length === 0 && <p className="text-sm text-ink-muted p-5">Você ainda não atendeu este pet.</p>}
              {petAppts.map((a) => (
                <div key={a.id} className="flex items-center gap-3 px-5 py-3.5">
                  <CalendarClock size={17} className="text-forest shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium">{a.type}</p>
                    <p className="text-xs text-ink-muted capitalize">{a.status}</p>
                  </div>
                  {a.price != null && <span className="text-xs font-mono text-forest">{formatBRL(Number(a.price))}</span>}
                  <p className="text-xs font-mono text-ink-soft">{formatDate(a.date)}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
