
ALTER TABLE public.appointments
  ADD COLUMN IF NOT EXISTS professional_id uuid,
  ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'agendado';

ALTER TABLE public.contact_messages
  ADD COLUMN IF NOT EXISTS pet_id uuid,
  ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'aberto';

-- Allow professionals to update contact_messages assigned to them (to mark as atendido)
DROP POLICY IF EXISTS "contact professional update" ON public.contact_messages;
CREATE POLICY "contact professional update"
  ON public.contact_messages
  FOR UPDATE
  USING (professional_id = auth.uid() OR public.has_role(auth.uid(), 'admin'))
  WITH CHECK (professional_id = auth.uid() OR public.has_role(auth.uid(), 'admin'));

-- Allow tutors to view pets referenced by contact_messages assigned to a professional so the pro can read pet info
-- Pets policy already allows professionals via has_role, so no change needed for reading pets.
