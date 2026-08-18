CREATE TABLE public.demo_providers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name TEXT NOT NULL,
  category public.service_category NOT NULL DEFAULT 'veterinario',
  headline TEXT NOT NULL DEFAULT 'Profissional DigiPet',
  bio TEXT,
  city TEXT,
  phone TEXT,
  price_from NUMERIC,
  home_service BOOLEAN NOT NULL DEFAULT false,
  published BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT SELECT ON public.demo_providers TO anon;
GRANT SELECT ON public.demo_providers TO authenticated;
GRANT ALL ON public.demo_providers TO service_role;

ALTER TABLE public.demo_providers ENABLE ROW LEVEL SECURITY;

CREATE POLICY "demo providers are public" ON public.demo_providers
FOR SELECT TO anon, authenticated USING (published);

CREATE TRIGGER demo_providers_updated_at
BEFORE UPDATE ON public.demo_providers
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.contact_messages ADD COLUMN demo_provider_id UUID REFERENCES public.demo_providers(id) ON DELETE SET NULL;

INSERT INTO public.demo_providers (full_name, category, headline, bio, city, phone, price_from, home_service) VALUES
('Clínica VetVida', 'veterinario', 'Clínica 24h · vacinas, exames e ortopedia', 'Estrutura completa com laboratório próprio, internamento e pronto-atendimento 24 horas. Convênios e parcelamento em até 6x.', 'Recife — Boa Viagem', '(81) 99123-4567', 120.00, false),
('Dra. Marina Alves', 'veterinario', 'Veterinária domiciliar · clínica geral e felinos', 'Atendimento sem estresse na casa do tutor, com foco em gatos e pets idosos. Consulta, vacinas e coleta de exames.', 'Recife — Casa Forte', '(81) 98877-2211', 180.00, true),
('PetCare Aldeia', 'ambos', 'Clínica + banho & tosa no mesmo lugar', 'Pacote saúde e beleza: consulta, vacinação e tosa higiênica em uma única visita, com transporte opcional.', 'Camaragibe — Aldeia', '(81) 99671-0432', 95.00, true),
('Banho do Bruno', 'banho_tosa', 'Banho & tosa artística para cães de todos os portes', 'Produtos hipoalergênicos, secagem sem gaiola e tosa na tesoura. Agendamento com horário garantido.', 'Olinda — Casa Caiada', '(81) 99555-8080', 60.00, false),
('Spa Patinhas Felizes', 'banho_tosa', 'Spa pet · hidratação, ozonioterapia e day care', 'Banho relaxante com hidratação, escovação dental e day care para o pet passar o dia brincando.', 'Recife — Espinheiro', '(81) 98120-7744', 75.00, true),
('Hospital Animal Norte', 'veterinario', 'Hospital veterinário · cirurgia e diagnóstico por imagem', 'Centro cirúrgico, ultrassom, raio-x digital e UTI veterinária com plantão de especialistas.', 'Recife — Torreão', '(81) 3421-9090', 150.00, false),
('Tosa Express Móvel', 'banho_tosa', 'Pet shop móvel · banho e tosa na sua porta', 'Van equipada com água aquecida e secadores profissionais. Seu pet nem precisa sair de casa.', 'Jaboatão — Piedade', '(81) 99404-1188', 85.00, true),
('Dr. Rafael Menezes', 'ambos', 'Veterinário e groomer · pacotes mensais', 'Planos mensais de saúde e higiene com desconto para tutores de mais de um pet.', 'Paulista — Janga', '(81) 99312-6677', 110.00, true);

DROP FUNCTION IF EXISTS public.list_professionals();

CREATE FUNCTION public.list_professionals()
RETURNS TABLE(id uuid, full_name text, category service_category, headline text, bio text, city text, phone text, price_from numeric, home_service boolean, is_demo boolean)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT
    p.id,
    p.full_name,
    COALESCE(pp.category, 'veterinario'::public.service_category),
    COALESCE(pp.headline, 'Profissional DigiPet'),
    pp.bio,
    pp.city,
    pp.phone,
    pp.price_from,
    COALESCE(pp.home_service, false),
    false
  FROM public.profiles p
  JOIN public.user_roles ur ON ur.user_id = p.id
  LEFT JOIN public.provider_profiles pp ON pp.user_id = p.id
  WHERE ur.role = 'profissional'
    AND COALESCE(pp.published, true)
  UNION ALL
  SELECT d.id, d.full_name, d.category, d.headline, d.bio, d.city, d.phone, d.price_from, d.home_service, true
  FROM public.demo_providers d
  WHERE d.published
  ORDER BY 9 DESC, 8 NULLS LAST, 2 NULLS LAST;
$$;

REVOKE EXECUTE ON FUNCTION public.list_professionals() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.list_professionals() TO authenticated, service_role;