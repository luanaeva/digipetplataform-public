import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Stethoscope, Scissors, Building2, PawPrint } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable/index";
import { claimProfessionalAccount as claimProfessional } from "@/backend/functions/professional.functions";


export const Route = createFileRoute("/profissionais")({
  component: ProAuthPage,
  head: () => ({
    meta: [
      { title: "Acesso profissional DigiPet — vets, banho & tosa e clínicas" },
      {
        name: "description",
        content:
          "Crie sua conta profissional no DigiPet: veterinários, serviços de banho & tosa e instituições que cadastram veterinários recebem pedidos de tutores.",
      },
      { property: "og:title", content: "Acesso profissional DigiPet" },
      {
        property: "og:description",
        content: "Cadastro para veterinários, banho & tosa e instituições que gerenciam equipes de veterinários.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: "Acesso profissional DigiPet" },
      {
        name: "twitter:description",
        content: "Cadastro para veterinários, banho & tosa e instituições que gerenciam equipes de veterinários.",
      },
    ],
  }),
});

type Category = "veterinario" | "banho_tosa" | "ambos";
type OrgType = "individual" | "instituicao";

const CATEGORIES: { id: Category; label: string; icon: typeof Stethoscope; hint: string }[] = [
  { id: "veterinario", label: "Veterinário", icon: Stethoscope, hint: "Consultas, vacinas e exames" },
  { id: "banho_tosa", label: "Banho & tosa", icon: Scissors, hint: "Estética e higiene animal" },
  { id: "ambos", label: "Clínica completa", icon: Building2, hint: "Veterinária + estética" },
];

function ProAuthPage() {
  const navigate = useNavigate();
  const [isSignup, setIsSignup] = useState(true);
  const [orgType, setOrgType] = useState<OrgType>("individual");
  const [category, setCategory] = useState<Category>("veterinario");
  const [displayName, setDisplayName] = useState("");
  const [fullName, setFullName] = useState("");
  const [city, setCity] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  // Depois do login (inclusive o retorno do Google), garante o papel
  // profissional e leva para o painel.
  useEffect(() => {
    let active = true;
    const finish = async () => {
      const { data } = await supabase.auth.getSession();
      if (!data.session || !active) return;
      const pending = sessionStorage.getItem("digipet_pro_signup");
      if (pending) {
        const parsed = JSON.parse(pending) as { category: Category; org_type: OrgType; display_name: string; city: string };
        await claimProfessional({
          data: {
            category: parsed.category,
            org_type: parsed.org_type,
            display_name: parsed.display_name || undefined,
            city: parsed.city || undefined,
          },
        });

        sessionStorage.removeItem("digipet_pro_signup");
      }
      if (active) navigate({ to: "/app" });
    };
    void finish();
    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (session && (event === "SIGNED_IN" || event === "INITIAL_SESSION")) {
        setTimeout(() => { if (active) void finish(); }, 0);
      }
    });
    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, [navigate]);

  function storePending() {
    sessionStorage.setItem(
      "digipet_pro_signup",
      JSON.stringify({ category, org_type: orgType, display_name: displayName.trim(), city: city.trim() })
    );
  }

  async function handleEmail(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setInfo(null);
    try {
      if (isSignup) {
        const { error: signUpError } = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: `${window.location.origin}/profissionais`,
            data: {
              full_name: fullName.trim() || displayName.trim(),
              account_type: "profissional",
              org_type: orgType,
              category,
              display_name: displayName.trim(),
              city: city.trim(),
            },
          },
        });
        if (signUpError) throw signUpError;
        const { data } = await supabase.auth.getSession();
        if (data.session) navigate({ to: "/app" });
        else setInfo("Conta profissional criada! Confirme seu e-mail para acessar o painel.");
      } else {
        const { error: signInError } = await supabase.auth.signInWithPassword({ email, password });
        if (signInError) throw signInError;
        navigate({ to: "/app" });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro inesperado");
    } finally {
      setLoading(false);
    }
  }

  async function handleGoogle() {
    setError(null);
    setGoogleLoading(true);
    try {
      if (isSignup) storePending();
      const result = await lovable.auth.signInWithOAuth("google", {
        redirect_uri: `${window.location.origin}/profissionais`,
      });
      if (result.error) {
        setError(result.error.message ?? "Falha no login com Google");
        return;
      }
      if (result.redirected) return;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Falha no login com Google");
    } finally {
      setGoogleLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center px-4 py-10">
      <Link to="/" className="flex items-center gap-2 mb-8">
        <div className="w-9 h-9 rounded-full bg-forest flex items-center justify-center">
          <PawPrint size={18} className="text-white" />
        </div>
        <span className="font-serif text-xl">DigiPet</span>
      </Link>

      <div className="w-full max-w-lg bg-white rounded-2xl border border-ink/10 p-6 shadow-sm">
        <p className="text-[11px] font-mono uppercase tracking-wide text-ink-muted">Acesso profissional</p>
        <h1 className="font-serif text-2xl mt-1 mb-1">
          {isSignup ? "Cadastrar meu serviço" : "Entrar como profissional"}
        </h1>
        <p className="text-sm text-ink-soft mb-6">
          {isSignup
            ? "Para veterinários, serviços de banho & tosa e instituições que cadastram veterinários."
            : "Acesse o painel para receber pedidos e agendar atendimentos."}
        </p>

        {isSignup && (
          <>
            <div className="grid grid-cols-2 gap-2 mb-4">
              {(["individual", "instituicao"] as OrgType[]).map((t) => (
                <button key={t} type="button" onClick={() => setOrgType(t)}
                  className={`rounded-xl border px-3 py-2.5 text-sm text-left ${orgType === t ? "border-forest bg-forest/5" : "border-ink/15"}`}>
                  <span className="font-medium block">{t === "individual" ? "Profissional autônomo" : "Instituição / clínica"}</span>
                  <span className="text-[11px] text-ink-muted">
                    {t === "individual" ? "Atendo por conta própria" : "Cadastro veterinários da equipe"}
                  </span>
                </button>
              ))}
            </div>

            <div className="grid sm:grid-cols-3 gap-2 mb-4">
              {CATEGORIES.map((c) => (
                <button key={c.id} type="button" onClick={() => setCategory(c.id)}
                  className={`rounded-xl border px-3 py-2.5 text-left ${category === c.id ? "border-forest bg-forest/5" : "border-ink/15"}`}>
                  <c.icon size={16} className="text-forest" />
                  <span className="text-sm font-medium block mt-1">{c.label}</span>
                  <span className="text-[11px] text-ink-muted">{c.hint}</span>
                </button>
              ))}
            </div>
          </>
        )}

        <button onClick={handleGoogle} disabled={googleLoading}
          className="w-full flex items-center justify-center gap-2 border border-ink/15 rounded-full py-2.5 text-sm font-medium hover:bg-cream transition-colors mb-4 disabled:opacity-60">
          <GoogleIcon /> {googleLoading ? "Conectando..." : isSignup ? "Cadastrar com Google" : "Entrar com Google"}
        </button>

        <div className="flex items-center gap-3 text-xs text-ink-muted my-4">
          <div className="h-px flex-1 bg-ink/10" /> ou e-mail <div className="h-px flex-1 bg-ink/10" />
        </div>

        <form onSubmit={handleEmail} className="space-y-3">
          {isSignup && (
            <>
              <label className="block text-xs text-ink-soft">
                {orgType === "instituicao" ? "Nome da instituição" : "Nome público na vitrine"}
                <input value={displayName} onChange={(e) => setDisplayName(e.target.value)} required
                  placeholder={orgType === "instituicao" ? "Clínica Vida Animal" : "Dra. Ana — Vet a domicílio"}
                  className="mt-1 w-full border border-ink/15 rounded-xl px-3 py-2 text-sm text-ink" />
              </label>
              <label className="block text-xs text-ink-soft">
                Responsável
                <input value={fullName} onChange={(e) => setFullName(e.target.value)} required
                  className="mt-1 w-full border border-ink/15 rounded-xl px-3 py-2 text-sm text-ink" />
              </label>
              <label className="block text-xs text-ink-soft">
                Cidade / bairro
                <input value={city} onChange={(e) => setCity(e.target.value)}
                  placeholder="Recife — Boa Viagem"
                  className="mt-1 w-full border border-ink/15 rounded-xl px-3 py-2 text-sm text-ink" />
              </label>
            </>
          )}
          <label className="block text-xs text-ink-soft">
            E-mail profissional
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required
              className="mt-1 w-full border border-ink/15 rounded-xl px-3 py-2 text-sm text-ink" />
          </label>
          <label className="block text-xs text-ink-soft">
            Senha
            <input type="password" minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} required
              className="mt-1 w-full border border-ink/15 rounded-xl px-3 py-2 text-sm text-ink" />
          </label>

          {error && <p className="text-xs text-destructive">{error}</p>}
          {info && <p className="text-xs text-sage">{info}</p>}

          <button disabled={loading}
            className="w-full bg-forest hover:bg-forest-dark text-white text-sm font-medium py-2.5 rounded-full disabled:opacity-60">
            {loading ? "Enviando..." : isSignup ? "Criar conta profissional" : "Entrar"}
          </button>
        </form>

        <p className="text-xs text-ink-soft text-center mt-6">
          {isSignup ? "Já tem conta profissional?" : "Ainda não cadastrou seu serviço?"}{" "}
          <button onClick={() => { setIsSignup((v) => !v); setError(null); setInfo(null); }} className="text-forest font-medium">
            {isSignup ? "Entrar" : "Cadastrar agora"}
          </button>
        </p>
        <p className="text-xs text-ink-muted text-center mt-2">
          É tutor de pet? <Link to="/auth" className="text-forest font-medium">Use o acesso de tutores</Link>
        </p>
      </div>
    </div>
  );
}

function GoogleIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 48 48">
      <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9 3.5l6.7-6.7C35.5 2 30.1 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.8 6.1C12.3 13.3 17.7 9.5 24 9.5z"/>
      <path fill="#4285F4" d="M46.5 24.5c0-1.5-.1-3-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.9 7.2l7.6 5.9c4.4-4.1 7.1-10.2 7.1-17.6z"/>
      <path fill="#FBBC05" d="M10.4 28.7c-.5-1.5-.9-3.1-.9-4.7s.3-3.2.9-4.7l-7.8-6.1C.9 16.6 0 20.2 0 24s.9 7.4 2.6 10.8l7.8-6.1z"/>
      <path fill="#34A853" d="M24 48c6.1 0 11.3-2 15-5.5l-7.6-5.9c-2.1 1.4-4.8 2.2-7.4 2.2-6.3 0-11.7-3.8-13.6-9.8l-7.8 6.1C6.5 42.6 14.6 48 24 48z"/>
    </svg>
  );
}
