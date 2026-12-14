-- Saludo con el que se abre WhatsApp al escribir a un contacto. Vacío = el de siempre, que nombra el evento.
-- Lo cambian quienes organizan (política «los admins editan su evento») y lo leen los miembros.
alter table public.events
  add column contact_message text constraint events_contact_message_length check (char_length(btrim(contact_message)) between 1 and 200);
grant update (contact_message) on public.events to authenticated;
