import { useMemo, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { MessageCircle, Check, RotateCcw, Trash2, Stethoscope, Scissors } from "lucide-react";

import { supabase } from "@/integrations/supabase/client";
import { formatDate } from "@/frontend/lib/format";
import { TagCard } from "@/frontend/components/digipet/ui";
import type { ServiceCategory } from "@/frontend/components/digipet/Marketplace";

type ProMessage = {
  id: string; user_id: string | null; name: string; subject: string | null;
  message: string; pet_id: string | null; status: string;
  service_category: ServiceCategory; created_at: string;
};

export function ProMessagesTab({ userId }: { userId: string | undefined }) {
  const qc = useQueryClient();
  const [filter, setFilter] = useState<"todas" | "abertas" | "atendidas">("todas");

  const { data: messages = [], isLoading } = useQuery<ProMessage[]>({
    queryKey: ["pro-messages", userId],
    enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("contact_messages")
        .select("id, user_id, name, subject, message, pet_id, status, service_category, created_at")
        .eq("professional_id", userId!)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as ProMessage[];
    },
  });

  const { data: pets = [] } = useQuery({
    queryKey: ["pro-messages-pets"],
    enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await supabase.from("pets").select("id, name, species");
      if (error) throw error;
      return (data ?? []) as { id: string; name: string; species: string }[];
    },
  });

  const setStatus = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      const { error } = await supabase.from("contact_messages").update({ status }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["pro-messages"] });
      qc.invalidateQueries({ queryKey: ["pro-requests"] });
    },
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("contact_messages").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["pro-messages"] });
      qc.invalidateQueries({ queryKey: ["pro-requests"] });
    },
  });

  const petName = (id: string | null) => pets.find((p) => p.id === id)?.name ?? null;

  const list = useMemo(() => {
    if (filter === "abertas") return messages.filter((m) => m.status !== "atendido");
    if (filter === "atendidas") return messages.filter((m) => m.status === "atendido");
    return messages;
  }, [messages, filter]);

  const open = messages.filter((m) => m.status !== "atendido").length;

  return (
    <div>
      <div className="flex items-start justify-between flex-wrap gap-4 mb-6">
        <div>
          <p className="text-xs uppercase tracking-[0.14em] text-ink-muted font-medium mb-1">Área do profissional</p>
          <h2 className="font-serif text-[28px] leading-tight">Mensagens dos clientes</h2>
          <p className="text-ink-soft mt-1 max-w-md">
            {open > 0 ? `${open} mensagem(ns) aguardando resposta.` : "Todas as mensagens foram tratadas."}
          </p>
        </div>
        <div className="inline-flex bg-cream rounded-full p-1 h-fit">
          {(["todas", "abertas", "atendidas"] as const).map((f) => (
            <button key={f} onClick={() => setFilter(f)}
              className={`px-4 py-2 rounded-full text-sm font-medium capitalize ${filter === f ? "bg-forest text-white" : "text-ink-soft"}`}>
              {f}
            </button>
          ))}
        </div>
      </div>

      {isLoading ? (
        <p className="text-sm text-ink-muted">Carregando mensagens...</p>
      ) : list.length === 0 ? (
        <TagCard className="p-8 text-center">
          <MessageCircle size={26} className="text-forest mx-auto mb-2" />
          <p className="text-sm text-ink-soft">Nenhuma mensagem nesta visualização.</p>
        </TagCard>
      ) : (
        <div className="space-y-3">
          {list.map((m) => {
            const handled = m.status === "atendido";
            return (
              <div key={m.id} className="bg-white border border-ink/10 rounded-2xl p-4">
                <div className="flex items-start gap-3 flex-wrap">
                  <div className="w-9 h-9 rounded-full bg-cream flex items-center justify-center shrink-0">
                    {m.service_category === "banho_tosa"
                      ? <Scissors size={16} className="text-forest" />
                      : <Stethoscope size={16} className="text-forest" />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-sm">
                      {m.name} <span className="text-ink-muted font-normal">· {formatDate(m.created_at)}</span>
                    </p>
                    {m.subject && <p className="text-xs text-forest font-medium">{m.subject}</p>}
                    {petName(m.pet_id) && <p className="text-xs text-ink-muted mt-0.5">Pet: {petName(m.pet_id)}</p>}
                    <p className="text-sm text-ink-soft mt-2 whitespace-pre-wrap">{m.message}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className={`text-[11px] font-medium px-2 py-1 rounded-full ${handled ? "bg-sage/15 text-sage" : "bg-mustard/15 text-mustard"}`}>
                      {handled ? "Atendida" : "Aberta"}
                    </span>
                    <button
                      onClick={() => setStatus.mutate({ id: m.id, status: handled ? "aberto" : "atendido" })}
                      className="flex items-center gap-1 text-[11px] bg-cream text-ink px-2.5 py-1.5 rounded-full hover:bg-cream/70">
                      {handled ? <><RotateCcw size={12} /> Reabrir</> : <><Check size={12} /> Marcar atendida</>}
                    </button>
                    <button onClick={() => remove.mutate(m.id)} title="Excluir mensagem"
                      className="text-ink-muted hover:text-clay p-1.5">
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
