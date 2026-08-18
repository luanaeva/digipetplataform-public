import { createFileRoute, Link } from "@tanstack/react-router";
import { PawPrint, Syringe, Stethoscope, ShieldCheck, ChevronRight, Cpu, ArrowRight } from "lucide-react";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "DigiPet — Veterinários e banho & tosa perto de você" },
      { name: "description", content: "Encontre veterinários e serviços de banho e tosa, agende atendimentos e acompanhe a saúde de cada pet com análises automáticas." },
      { property: "og:title", content: "DigiPet — Veterinários e banho & tosa perto de você" },
      { property: "og:description", content: "Marketplace que conecta tutores a veterinários e petshops, com carteira de vacinas e análise automática de saúde por pet." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),

  component: Landing,
});

function Landing() {
  return (
    <div className="min-h-screen bg-background text-foreground">

      <header className="max-w-6xl mx-auto flex items-center justify-between px-6 py-6">
        <div className="flex items-center gap-2">
          <div className="w-9 h-9 rounded-full bg-forest flex items-center justify-center">
            <PawPrint size={18} className="text-primary-foreground" />
          </div>
          <div className="leading-tight">
            <p className="font-serif text-xl">DigiPet</p>
            <p className="text-[10px] uppercase tracking-widest text-ink-muted">Saúde pet na palma da mão</p>
          </div>
        </div>
        <nav className="flex items-center gap-3 text-sm">
          <a href="#funcionalidades" className="text-ink-soft hover:text-forest hidden sm:inline">Funcionalidades</a>
          <Link to="/profissionais" className="text-ink-soft hover:text-forest hidden sm:inline">Sou profissional</Link>
          <Link to="/auth" className="text-ink-soft hover:text-forest">Entrar</Link>
          <Link to="/auth" search={{ mode: "signup" }} className="font-medium bg-forest hover:bg-forest-dark text-primary-foreground px-4 py-2 rounded-full">
            Criar conta
          </Link>
        </nav>
      </header>

      <main className="max-w-6xl mx-auto px-6 pt-6 pb-24">
        {/* Hero */}
        <section className="grid lg:grid-cols-2 gap-10 items-center">
          <div>
            <div className="inline-flex items-center gap-2 bg-cream rounded-full px-3 py-1 text-xs font-medium text-forest mb-4">
              <Stethoscope size={14} /> Veterinários e banho &amp; tosa verificados
            </div>
            <h1 className="font-serif text-4xl sm:text-5xl leading-tight">
              O elo entre tutores, veterinários e serviços de banho &amp; tosa
            </h1>
            <p className="mt-4 text-ink-soft max-w-lg">
              Busque profissionais por cidade e especialidade, solicite atendimento em poucos cliques e
              acompanhe a saúde de cada pet com análises geradas automaticamente pela plataforma —
              score de saúde, alertas de vacina e histórico de visitas.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/auth" search={{ mode: "signup" }} className="inline-flex items-center gap-1.5 bg-forest hover:bg-forest-dark text-primary-foreground text-sm font-medium px-5 py-3 rounded-full">
                Encontrar um profissional <ChevronRight size={16} />
              </Link>
              <Link to="/profissionais" className="inline-flex items-center gap-1.5 border border-ink/15 hover:bg-cream text-sm font-medium px-5 py-3 rounded-full">
                Sou profissional, quero divulgar
              </Link>

            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            {[
              { icon: Stethoscope, title: "Veterinários", desc: "Consultas, vacinas e exames agendados online." },
              { icon: ShieldCheck, title: "Banho & tosa", desc: "Petshops e groomers com preço transparente." },
              { icon: Syringe, title: "Carteira digital", desc: "Vacinas e alertas automáticos por pet." },
              { icon: Cpu, title: "Análise automática", desc: "Score de saúde calculado pela plataforma." },
            ].map(({ icon: Icon, title, desc }) => (
              <div key={title} className="bg-white rounded-2xl border border-ink/10 p-5">
                <div className="w-10 h-10 rounded-full bg-cream flex items-center justify-center mb-3">
                  <Icon size={18} className="text-forest" />
                </div>
                <p className="font-medium">{title}</p>
                <p className="text-xs text-ink-soft mt-1">{desc}</p>
              </div>
            ))}
          </div>

        </section>



        {/* Funcionalidades */}
        <section id="funcionalidades" className="mt-24 scroll-mt-28">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <h2 className="font-serif text-3xl sm:text-4xl">O que a plataforma oferece</h2>
            <p className="mt-3 text-ink-soft">
              Funcionalidades que demonstram desenvolvimento web full-stack aplicado a um problema real.
            </p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { icon: Syringe, title: "Carteira de vacinação", desc: "Doses aplicadas e lembretes de reforço." },
              { icon: Stethoscope, title: "Atendimentos", desc: "Histórico de consultas por pet." },
              { icon: ShieldCheck, title: "Suporte veterinário", desc: "Mensagens diretas para profissionais." },
              { icon: PawPrint, title: "Vários pets", desc: "Toda a família animal em uma conta." },
            ].map(({ icon: Icon, title, desc }) => (
              <div key={title} className="bg-white rounded-2xl border border-ink/10 p-5">
                <div className="w-10 h-10 rounded-full bg-cream flex items-center justify-center mb-3">
                  <Icon size={18} className="text-forest" />
                </div>
                <p className="font-medium">{title}</p>
                <p className="text-xs text-ink-soft mt-1">{desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* CTA */}
        <section className="mt-24 text-center">
          <h2 className="font-serif text-3xl sm:text-4xl">Explore o DigiPet</h2>
          <p className="mt-3 text-ink-soft max-w-lg mx-auto">
            Crie uma conta gratuita e descubra como cuidar da saúde do seu pet
            ficou mais simples: marketplace de profissionais, carteira de vacinas e análise
            automática em uma só plataforma.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link to="/auth" search={{ mode: "signup" }} className="inline-flex items-center gap-1.5 bg-forest hover:bg-forest-dark text-primary-foreground text-sm font-medium px-5 py-3 rounded-full">
              Criar conta <ArrowRight size={16} />
            </Link>
            <Link to="/auth" className="inline-flex items-center gap-1.5 border border-ink/15 hover:bg-cream text-sm font-medium px-5 py-3 rounded-full">
              Entrar na plataforma
            </Link>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="bg-forest text-primary-foreground mt-8">
        <div className="max-w-6xl mx-auto px-6 py-12 grid md:grid-cols-3 gap-8">
          <div>
            <div className="flex items-center gap-2 mb-3">
              <div className="w-8 h-8 rounded-full bg-primary-foreground/15 flex items-center justify-center">
                <PawPrint size={16} className="text-primary-foreground" />
              </div>
              <p className="font-serif text-2xl">DigiPet</p>
            </div>
            <p className="text-xs opacity-80 leading-relaxed">
              A ponte entre tutores, veterinários e serviços de banho & tosa. Encontre profissionais
              verificados, agende atendimentos e acompanhe a saúde de cada pet em um só lugar.
            </p>
          </div>
          <div className="text-xs opacity-90 space-y-1">
            <p className="font-medium mb-2 opacity-100">Plataforma</p>
            <Link to="/auth" search={{ mode: "signup" }} className="block hover:opacity-100 opacity-80">Criar conta</Link>
            <Link to="/auth" className="block hover:opacity-100 opacity-80">Entrar</Link>
            <Link to="/profissionais" className="block hover:opacity-100 opacity-80">Acesso profissional</Link>
          </div>
          <div className="text-xs opacity-90">
            <p className="font-medium mb-2 opacity-100">Para profissionais</p>
            <p>Divulgue seus serviços no marketplace e receba pedidos de orçamento de tutores da sua cidade.</p>
            <Link to="/profissionais" className="inline-flex items-center gap-1 mt-3 font-medium hover:opacity-100">
              Anunciar meu serviço <ChevronRight size={14} />
            </Link>
          </div>
        </div>
        <div className="border-t border-primary-foreground/15">
          <div className="max-w-6xl mx-auto px-6 py-4 text-[11px] opacity-70 flex flex-col sm:flex-row justify-between gap-2">
            <p>© 2026 DigiPet. Todos os direitos reservados.</p>
            <p>Saúde e cuidado digital para pets.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
