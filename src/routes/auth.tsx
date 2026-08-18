import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { z } from "zod";
import { PawPrint } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable/index";

const searchSchema = z.object({
  mode: z.enum(["signin", "signup"]).optional(),
});

export const Route = createFileRoute("/auth")({
  validateSearch: searchSchema,
  component: AuthPage,
});

function AuthPage() {
  const { mode } = Route.useSearch();
  const navigate = useNavigate();
  const [isSignup, setIsSignup] = useState(mode === "signup");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (active && data.session) navigate({ to: "/app" });
      })
      .catch(() => {});
    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (session && (event === "SIGNED_IN" || event === "INITIAL_SESSION")) {
        // Sair do callback antes de navegar: chamadas ao Supabase dentro do
        // listener (o guard de /app faz getUser) travam o cliente e a rota
        // fica em branco até recarregar.
        setTimeout(() => {
          if (active) navigate({ to: "/app" });
        }, 0);
      }
    });

    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, [navigate]);


  async function handleEmail(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setInfo(null);
    try {
      if (isSignup) {
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: `${window.location.origin}/auth`,
            data: { full_name: fullName },
          },
        });
        if (error) throw error;
        const { data } = await supabase.auth.getSession();
        if (data.session) navigate({ to: "/app" });
        else setInfo("Conta criada! Confirme seu e-mail para entrar.");

      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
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
      const result = await lovable.auth.signInWithOAuth("google", {
        // Rota pública: o fluxo de página inteira volta para /auth e o
        // listener acima leva ao /app assim que a sessão existir.
        redirect_uri: `${window.location.origin}/auth`,
      });
      if (result.error) {
        setError(result.error.message ?? "Falha no login com Google");
        return;
      }
      if (result.redirected) return;
      const { data } = await supabase.auth.getSession();
      if (data.session) navigate({ to: "/app" });
      else setError("Não foi possível concluir o login com Google. Tente novamente.");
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

      <div className="w-full max-w-md bg-white rounded-2xl border border-ink/10 p-6 shadow-sm">
        <h1 className="font-serif text-2xl mb-1">{isSignup ? "Criar conta" : "Entrar"}</h1>
        <p className="text-sm text-ink-soft mb-6">
          {isSignup ? "Cadastre-se como tutor para gerenciar seus pets." : "Bem-vindo de volta."}
        </p>

        <button
          onClick={handleGoogle}
          disabled={googleLoading}
          className="w-full flex items-center justify-center gap-2 border border-ink/15 rounded-full py-2.5 text-sm font-medium hover:bg-cream transition-colors mb-4 disabled:opacity-60"
        >
          <GoogleIcon /> {googleLoading ? "Conectando..." : "Continuar com Google"}
        </button>


        <div className="flex items-center gap-3 text-xs text-ink-muted my-4">
          <div className="h-px flex-1 bg-ink/10" /> ou e-mail <div className="h-px flex-1 bg-ink/10" />
        </div>

        <form onSubmit={handleEmail} className="space-y-3">
          {isSignup && (
            <label className="block text-xs text-ink-soft">
              Nome completo
              <input value={fullName} onChange={(e) => setFullName(e.target.value)} required className="mt-1 w-full border border-ink/15 rounded-xl px-3 py-2 text-sm text-ink" />
            </label>
          )}
          <label className="block text-xs text-ink-soft">
            E-mail
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required className="mt-1 w-full border border-ink/15 rounded-xl px-3 py-2 text-sm text-ink" />
          </label>
          <label className="block text-xs text-ink-soft">
            Senha
            <input type="password" minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} required className="mt-1 w-full border border-ink/15 rounded-xl px-3 py-2 text-sm text-ink" />
          </label>

          {error && <p className="text-xs text-destructive">{error}</p>}
          {info && <p className="text-xs text-sage">{info}</p>}

          <button disabled={loading} className="w-full bg-forest hover:bg-forest-dark text-white text-sm font-medium py-2.5 rounded-full disabled:opacity-60">
            {loading ? "Enviando..." : isSignup ? "Criar conta" : "Entrar"}
          </button>
        </form>

        <p className="text-xs text-ink-soft text-center mt-6">
          {isSignup ? "Já tem conta?" : "Ainda não tem conta?"}{" "}
          <button onClick={() => setIsSignup((v) => !v)} className="text-forest font-medium">
            {isSignup ? "Entrar" : "Criar agora"}
          </button>
        </p>
        <p className="text-xs text-ink-muted text-center mt-2">
          É veterinário, banho &amp; tosa ou instituição?{" "}
          <Link to="/profissionais" className="text-forest font-medium">Acesso profissional</Link>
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
