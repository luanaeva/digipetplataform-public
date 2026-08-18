import { useMemo } from "react";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend,
} from "recharts";
import { Activity, AlertTriangle, CalendarClock, Syringe, Wallet, TrendingUp } from "lucide-react";
import { formatBRL, formatDate, vaccineStatus, ageFromBirthDate } from "@/frontend/lib/format";

export type InsightPet = {
  id: string;
  name: string;
  species: string;
  breed: string | null;
  birth_date: string | null;
};
export type InsightVaccine = { id: string; pet_id: string; name: string; applied_date: string; next_date: string; completed?: boolean | null };
export type InsightAppointment = {
  id: string; pet_id: string; date: string; type: string; status: string;
  price?: number | null; service_category?: string | null;
};

const PIE_COLORS = ["#1F4E4A", "#F2994A", "#C99A3B", "#7C9A7E", "#C1503F"];
const DAY = 86400000;

/**
 * Análise automática por pet: tudo aqui é calculado pela plataforma a partir
 * dos registros de vacinas e atendimentos — o tutor não preenche nada.
 */
export function usePetAnalysis(pet: InsightPet, vaccines: InsightVaccine[], appointments: InsightAppointment[]) {
  return useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const vacs = vaccines.filter((v) => v.pet_id === pet.id);
    const appts = appointments
      .filter((a) => a.pet_id === pet.id)
      .sort((a, b) => +new Date(b.date) - +new Date(a.date));

    const pending = vacs.filter((v) => !v.completed);
    const overdue = pending.filter((v) => +new Date(v.next_date) < +today);
    const soon = pending.filter((v) => {
      const d = +new Date(v.next_date) - +today;
      return d >= 0 && d <= 30 * DAY;
    });
    const nextVaccine = [...pending].sort((a, b) => +new Date(a.next_date) - +new Date(b.next_date))
      .find((v) => +new Date(v.next_date) >= +today);

    const past = appts.filter((a) => +new Date(a.date) <= +today);
    const upcoming = [...appts].filter((a) => +new Date(a.date) > +today && a.status !== "cancelado").reverse();
    const last = past[0] ?? null;
    const daysSinceLast = last ? Math.round((+today - +new Date(last.date)) / DAY) : null;

    const totalSpent = appts.reduce((sum, a) => sum + (Number(a.price) || 0), 0);

    // Score de saúde calculado automaticamente (0-100)
    let score = 100;
    score -= overdue.length * 22;
    score -= soon.length * 5;
    if (vacs.length === 0) score -= 30;
    if (daysSinceLast === null) score -= 20;
    else if (daysSinceLast > 365) score -= 25;
    else if (daysSinceLast > 240) score -= 12;
    score = Math.max(5, Math.min(100, score));

    const scoreTone = score >= 80 ? "ok" : score >= 55 ? "warn" : "danger";

    const alerts: { tone: "warn" | "danger" | "ok"; text: string }[] = [];
    overdue.forEach((v) =>
      alerts.push({ tone: "danger", text: `Vacina ${v.name} atrasada desde ${formatDate(v.next_date)}.` })
    );
    soon.forEach((v) =>
      alerts.push({ tone: "warn", text: `Reforço de ${v.name} previsto para ${formatDate(v.next_date)}.` })
    );
    if (vacs.length === 0)
      alerts.push({ tone: "warn", text: "Nenhuma vacina registrada — agende a primeira dose com um veterinário." });
    if (daysSinceLast === null)
      alerts.push({ tone: "warn", text: "Sem histórico de atendimento. Uma consulta inicial ajuda a montar o plano de saúde." });
    else if (daysSinceLast > 365)
      alerts.push({ tone: "danger", text: `Última consulta há ${Math.round(daysSinceLast / 30)} meses. O check-up anual está vencido.` });
    else if (daysSinceLast > 240)
      alerts.push({ tone: "warn", text: "O check-up anual se aproxima — vale reservar um horário." });

    const groomingCount = appts.filter((a) => a.service_category === "banho_tosa").length;
    if (groomingCount === 0)
      alerts.push({ tone: "warn", text: "Nenhum banho & tosa registrado. Higiene periódica reduz problemas de pele." });

    if (alerts.length === 0) alerts.push({ tone: "ok", text: "Tudo em dia. Continue acompanhando os reforços." });

    const byMonth = (() => {
      const map = new Map<string, number>();
      for (let i = 5; i >= 0; i--) {
        const d = new Date(today.getFullYear(), today.getMonth() - i, 1);
        map.set(d.toLocaleDateString("pt-BR", { month: "short" }), 0);
      }
      appts.forEach((a) => {
        const d = new Date(a.date);
        const key = d.toLocaleDateString("pt-BR", { month: "short" });
        if (map.has(key) && +d >= +new Date(today.getFullYear(), today.getMonth() - 5, 1)) {
          map.set(key, (map.get(key) || 0) + 1);
        }
      });
      return Array.from(map, ([mes, atendimentos]) => ({ mes, atendimentos }));
    })();

    const byType = (() => {
      const map = new Map<string, number>();
      appts.forEach((a) => map.set(a.type, (map.get(a.type) || 0) + 1));
      return Array.from(map, ([name, value]) => ({ name, value }));
    })();

    return {
      vacs, appts, overdue, soon, nextVaccine, last, upcoming: upcoming[0] ?? null,
      daysSinceLast, totalSpent, score, scoreTone, alerts, byMonth, byType,
      age: ageFromBirthDate(pet.birth_date),
    };
  }, [pet, vaccines, appointments]);
}

function Metric({ icon: Icon, label, value, hint }: { icon: typeof Activity; label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-2xl border border-ink/10 bg-white p-4">
      <div className="flex items-center gap-2 text-ink-muted">
        <Icon size={14} className="text-forest" />
        <p className="text-[11px] font-mono uppercase tracking-wide">{label}</p>
      </div>
      <p className="font-serif text-2xl mt-1.5 leading-none">{value}</p>
      {hint && <p className="text-xs text-ink-muted mt-1">{hint}</p>}
    </div>
  );
}

export function PetInsights({
  pet, vaccines, appointments,
}: { pet: InsightPet; vaccines: InsightVaccine[]; appointments: InsightAppointment[] }) {
  const a = usePetAnalysis(pet, vaccines, appointments);
  const toneBar = a.scoreTone === "ok" ? "bg-sage" : a.scoreTone === "warn" ? "bg-mustard" : "bg-clay";
  const toneText = a.scoreTone === "ok" ? "text-sage" : a.scoreTone === "warn" ? "text-mustard" : "text-clay";

  return (
    <section className="space-y-4">
      <div className="rounded-2xl border border-ink/10 bg-white p-5">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <p className="text-[11px] font-mono uppercase tracking-wide text-ink-muted">Análise automática · {pet.name}</p>
            <h4 className="font-serif text-xl mt-0.5">Índice de saúde do pet</h4>
            <p className="text-xs text-ink-soft mt-1">
              Calculado pela plataforma a partir das vacinas e dos atendimentos registrados pelos profissionais.
            </p>
          </div>
          <div className="text-right">
            <p className={`font-serif text-4xl leading-none ${toneText}`}>{a.score}</p>
            <p className="text-[11px] text-ink-muted font-mono">/100</p>
          </div>
        </div>
        <div className="h-2 rounded-full bg-cream mt-4 overflow-hidden">
          <div className={`h-full rounded-full ${toneBar} transition-all`} style={{ width: `${a.score}%` }} />
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Metric icon={Syringe} label="Vacinas em dia"
          value={`${Math.max(0, a.vacs.length - a.overdue.length)}/${a.vacs.length || 0}`}
          hint={a.nextVaccine ? `Próxima ${formatDate(a.nextVaccine.next_date)}` : "Nenhum reforço agendado"} />
        <Metric icon={Activity} label="Atendimentos" value={String(a.appts.length)}
          hint={a.last ? `Último em ${formatDate(a.last.date)}` : "Sem histórico"} />
        <Metric icon={CalendarClock} label="Próximo agendado"
          value={a.upcoming ? formatDate(a.upcoming.date) : "—"}
          hint={a.upcoming ? a.upcoming.type : "Solicite um profissional"} />
        <Metric icon={Wallet} label="Investido no pet" value={formatBRL(a.totalSpent)} hint={`Idade: ${a.age}`} />
      </div>

      <div className="rounded-2xl border border-ink/10 bg-white p-5">
        <p className="text-sm font-medium mb-3 flex items-center gap-2">
          <AlertTriangle size={15} className="text-mustard" /> Recomendações geradas automaticamente
        </p>
        <ul className="space-y-2">
          {a.alerts.map((al, i) => (
            <li key={i} className="flex items-start gap-2 text-sm text-ink-soft">
              <span className={`mt-1.5 w-1.5 h-1.5 rounded-full shrink-0 ${
                al.tone === "danger" ? "bg-clay" : al.tone === "warn" ? "bg-mustard" : "bg-sage"}`} />
              {al.text}
            </li>
          ))}
        </ul>
      </div>

      {a.appts.length > 0 && (
        <div className="grid lg:grid-cols-2 gap-4">
          <div className="bg-white rounded-2xl border border-ink/10 p-4">
            <p className="text-sm font-medium mb-3 flex items-center gap-2">
              <TrendingUp size={15} className="text-forest" /> Atendimentos de {pet.name} (6 meses)
            </p>
            <div style={{ width: "100%", height: 200 }}>
              <ResponsiveContainer>
                <BarChart data={a.byMonth}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1C26210F" vertical={false} />
                  <XAxis dataKey="mes" tick={{ fontSize: 12, fill: "#5B6660" }} axisLine={false} tickLine={false} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: "#5B6660" }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid #1C26211A", fontSize: 13 }} />
                  <Bar dataKey="atendimentos" fill="#1F4E4A" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
          <div className="bg-white rounded-2xl border border-ink/10 p-4">
            <p className="text-sm font-medium mb-3">Tipos de serviço usados por {pet.name}</p>
            <div style={{ width: "100%", height: 200 }}>
              <ResponsiveContainer>
                <PieChart>
                  <Pie data={a.byType} dataKey="value" nameKey="name" innerRadius={40} outerRadius={70} paddingAngle={2}>
                    {a.byType.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                  </Pie>
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid #1C26211A", fontSize: 13 }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      <div className="bg-white rounded-2xl border border-ink/10 p-4">
        <p className="text-sm font-medium mb-3">Linha do tempo de {pet.name}</p>
        <div className="divide-y divide-ink/5">
          {[...a.vacs.map((v) => ({
            kind: "vacina" as const, date: v.applied_date,
            title: `Vacina ${v.name}`, sub: `${v.completed ? "Esquema completo" : `Próxima dose ${formatDate(v.next_date)}`} · ${vaccineStatus(v.next_date, !!v.completed).label}`,
          })), ...a.appts.map((ap) => ({
            kind: "atendimento" as const, date: ap.date,
            title: ap.type, sub: `${ap.service_category === "banho_tosa" ? "Banho & tosa" : "Veterinário"} · ${ap.status}${ap.price ? ` · ${formatBRL(Number(ap.price))}` : ""}`,
          }))]
            .sort((x, y) => +new Date(y.date) - +new Date(x.date))
            .slice(0, 8)
            .map((item, i) => (
              <div key={i} className="flex items-center gap-3 py-2.5">
                <span className={`w-2 h-2 rounded-full shrink-0 ${item.kind === "vacina" ? "bg-mustard" : "bg-forest"}`} />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{item.title}</p>
                  <p className="text-xs text-ink-muted truncate">{item.sub}</p>
                </div>
                <p className="text-xs font-mono text-ink-soft shrink-0">{formatDate(item.date)}</p>
              </div>
            ))}
          {a.vacs.length === 0 && a.appts.length === 0 && (
            <p className="text-sm text-ink-muted py-3">Sem eventos registrados para {pet.name} ainda.</p>
          )}
        </div>
      </div>
    </section>
  );
}
