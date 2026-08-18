import type { ReactNode } from "react";

export function TagCard({
  children,
  className = "",
  highlight = false,
}: { children: ReactNode; className?: string; highlight?: boolean }) {
  return (
    <div
      className={`relative rounded-[22px] border ${highlight ? "border-forest" : "border-ink/10"} bg-white shadow-[0_1px_2px_rgba(28,38,33,0.06)] ${className}`}
      style={{ clipPath: "polygon(26px 0, 100% 0, 100% 100%, 0 100%, 0 26px)" }}
    >
      <span
        className="absolute rounded-full border border-ink/15"
        style={{ top: 9, left: 9, width: 9, height: 9, background: "var(--background)" }}
      />
      {children}
    </div>
  );
}

export function StatusDot({ tone }: { tone: "ok" | "warn" | "danger" }) {
  const map = { ok: "bg-sage", warn: "bg-mustard", danger: "bg-clay" };
  return <span className={`inline-block w-2 h-2 rounded-full ${map[tone]}`} />;
}
