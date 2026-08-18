import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { CalendarClock, Check, Plus, Stethoscope, Scissors } from "lucide-react";

import { supabase } from "@/integrations/supabase/client";
import { formatBRL, formatDate } from "@/frontend/lib/format";
import { TagCard } from "@/frontend/components/digipet/ui";
import type { ServiceCategory } from "@/frontend/components/digipet/Marketplace";

export type ProPet = { id: string; owner_id: string; name: string; species: string };
export type ProAppointment = {
  id: string; pet_id: string; date: string; type: string; status: string;
  notes: string | null; price: number | null; service_category: ServiceCategory;
};
export type IncomingRequest = {
  id: string; user_id: string | null; name: string; subject: string | null;
  message: string; pet_id: string | null; status: string;
  service_category: ServiceCategory; created_at: string;
};

export function useProData(userId: string | undefined) {
  const requests = useQuery<IncomingRequest[]>({
    queryKey: ["pro-requests", userId],
    enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("contact_messages")
        .select("id, user_id, name, subject, message, pet_id, status, service_category, created_at")
        .eq("professional_id", userId!)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as IncomingRequest[];
    },
  });

  const pets = useQuery<ProPet[]>({
    queryKey: ["pro-pets"],
    enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await supabase.from("pets").select("id, owner_id, name, species");
      if (error) throw error;
      return (data ?? []) as ProPet[];
    },
  });

  const appointments = useQuery<ProAppointment[]>({
    queryKey: ["pro-appointments", userId],
    enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("appointments")
        .select("id, pet_id, date, type, status, notes, price, service_category")
        .eq("professional_id", userId!)
        .order("date", { ascending: false });
      if (error) throw error;
      return (data ?? []) as ProAppointment[];
    },
  });

  return { requests, pets, appointments };
}

export function ProStats({
  requests, appointments,
}: { requests: IncomingRequest[]; appointments: ProAppointment[] }) {
  const pending = requests.filter((r) => r.status !== "atendido").length;
  const revenue = appointments
    .filter((a) => a.status === "concluido")
    .reduce((s, a) => s + (Number(a.price) || 0), 0);
  return (
    <div className="grid sm:grid-cols-4 gap-4">
      <TagCard className="p-4">
        <p className="text-xs text-ink-muted font-mono">SOLICITAÇÕES ABERTAS</p>
        <p className="font-serif text-3xl mt-1">{pending}</p>
      </TagCard>
      <TagCard className="p-4">
        <p className="text-xs text-ink-muted font-mono">AGENDAMENTOS ATIVOS</p>
        <p className="font-serif text-3xl mt-1">{appointments.filter((a) => a.status === "agendado").length}</p>
      </TagCard>
      <TagCard className="p-4">
        <p className="text-xs text-ink-muted font-mono">ATENDIMENTOS CONCLUÍDOS</p>
        <p className="font-serif text-3xl mt-1">{appointments.filter((a) => a.status === "concluido").length}</p>
      </TagCard>
      <TagCard className="p-4">
        <p className="text-xs text-ink-muted font-mono">RECEITA CONCLUÍDA</p>
        <p className="font-serif text-2xl mt-1">{formatBRL(revenue)}</p>
      </TagCard>
    </div>
  );
}

export function ProRequests({
  userId, requests, pets, isLoading,
}: { userId: string; requests: IncomingRequest[]; pets: ProPet[]; isLoading: boolean }) {
  const qc = useQueryClient();
  const [scheduling, setScheduling] = useState<string | null>(null);
  const [form, setForm] = useState({
    date: "", type: "Consulta", notes: "", pet_id: "",
    price: "", service_category: "veterinario" as ServiceCategory,
  });

  const petName = (id: string | null) => pets.find((p) => p.id === id)?.name ?? "—";

  const schedule = useMutation({
    mutationFn: async (req: IncomingRequest) => {
      const petId = form.pet_id || req.pet_id;
      if (!petId) throw new Error("Selecione um pet para o agendamento");
      if (!form.date) throw new Error("Escolha a data do atendimento");
      const { error: apptErr } = await supabase.from("appointments").insert({
        pet_id: petId,
        date: form.date,
        type: form.type || "Consulta",
        professional_id: userId,
        professional: null,
        notes: form.notes || null,
        status: "agendado",
        price: form.price ? Number(form.price) : null,
        service_category: form.service_category,
      });
      if (apptErr) throw apptErr;
      const { error: msgErr } = await supabase.from("contact_messages").update({ status: "atendido" }).eq("id", req.id);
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

  const pending = requests.filter((r) => r.status !== "atendido");
  const handled = requests.filter((r) => r.status === "atendido");

  return (
    <div>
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
                      onClick={() => {
                        setScheduling(isOpen ? null : r.id);
                        setForm({ date: "", type: "Consulta", notes: "", pet_id: r.pet_id ?? "", price: "", service_category: r.service_category ?? "veterinario" });
                      }}
                      className="flex items-center gap-1.5 bg-forest text-white text-xs font-medium px-3 py-2 rounded-full hover:bg-forest-dark shrink-0"
                    >
                      <Plus size={14} /> {isOpen ? "Cancelar" : "Agendar"}
                    </button>
                  </div>
                  {isOpen && (
                    <form onSubmit={(e) => { e.preventDefault(); schedule.mutate(r); }} className="mt-4 pt-4 border-t border-ink/10 grid sm:grid-cols-4 gap-3">
                      <label className="text-xs text-ink-soft flex flex-col gap-1">
                        Data
                        <input required type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} className="border border-ink/15 rounded-xl px-3 py-2 text-sm" />
                      </label>
                      <label className="text-xs text-ink-soft flex flex-col gap-1">
                        Tipo
                        <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })} className="border border-ink/15 rounded-xl px-3 py-2 text-sm bg-white">
                          {["Consulta", "Vacinação", "Exame", "Cirurgia", "Retorno", "Banho", "Tosa"].map((t) => <option key={t}>{t}</option>)}
                        </select>
                      </label>
                      <label className="text-xs text-ink-soft flex flex-col gap-1 sm:col-span-2">
                        Pet
                        <select required value={form.pet_id} onChange={(e) => setForm({ ...form, pet_id: e.target.value })} className="border border-ink/15 rounded-xl px-3 py-2 text-sm bg-white">
                          <option value="">Selecionar pet do tutor</option>
                          {pets.filter((p) => p.owner_id === r.user_id).map((p) => (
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

export function ProAgenda({
  appointments, pets,
}: { appointments: ProAppointment[]; pets: ProPet[] }) {
  const qc = useQueryClient();
  const petName = (id: string) => pets.find((p) => p.id === id)?.name ?? "—";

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

  if (appointments.length === 0) {
    return (
      <TagCard className="p-5">
        <p className="text-sm text-ink-soft">Você ainda não tem atendimentos agendados.</p>
      </TagCard>
    );
  }

  return (
    <div className="bg-white rounded-2xl border border-ink/10 divide-y divide-ink/5">
      {appointments.map((a) => (
        <div key={a.id} className="flex items-center gap-3 px-4 py-3 flex-wrap">
          <div className="w-9 h-9 rounded-full bg-cream flex items-center justify-center shrink-0">
            {a.service_category === "banho_tosa"
              ? <Scissors size={16} className="text-forest" />
              : <Stethoscope size={16} className="text-forest" />}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium">{petName(a.pet_id)} · {a.type}</p>
            {a.notes && <p className="text-xs text-ink-muted truncate">{a.notes}</p>}
          </div>
          {a.price != null && <span className="text-xs font-mono text-forest">{formatBRL(Number(a.price))}</span>}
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
  );
}
