export function formatBRL(v: number) {
  return v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

export function formatDate(d: string | Date) {
  return new Date(d).toLocaleDateString("pt-BR");
}

export function vaccineStatus(nextDateStr: string, completed?: boolean) {
  if (completed) return { label: "Completa", tone: "ok" as const };
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const next = new Date(nextDateStr);
  const diffDays = Math.round((next.getTime() - today.getTime()) / 86400000);
  if (diffDays < 0) return { label: "Atrasada", tone: "danger" as const };
  if (diffDays <= 30) return { label: "Em breve", tone: "warn" as const };
  return { label: "Em dia", tone: "ok" as const };
}

export function ageFromBirthDate(birthDate: string | null | undefined): string {
  if (!birthDate) return "Idade não informada";
  const birth = new Date(birthDate);
  if (Number.isNaN(birth.getTime())) return "Idade não informada";
  const now = new Date();
  let years = now.getFullYear() - birth.getFullYear();
  let months = now.getMonth() - birth.getMonth();
  if (now.getDate() < birth.getDate()) months -= 1;
  if (months < 0) { years -= 1; months += 12; }
  if (years <= 0 && months <= 0) return "Recém-nascido";
  if (years <= 0) return `${months} ${months === 1 ? "mês" : "meses"}`;
  if (months === 0) return `${years} ${years === 1 ? "ano" : "anos"}`;
  return `${years} ${years === 1 ? "ano" : "anos"} e ${months} ${months === 1 ? "mês" : "meses"}`;
}

