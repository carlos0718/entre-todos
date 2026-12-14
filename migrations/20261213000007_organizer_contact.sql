-- Contacto de quien organiza: cómo lo conocen y, si lo quiere dar, su WhatsApp. Sin cargar nada se usa su nombre de Google.
-- Es de la persona en ese evento: lo leen solo sus miembros (política «los miembros se ven entre si») y no aparece
-- en otros eventos donde también esté. El teléfono va como lo pide WhatsApp: código de país y número, solo dígitos.
alter table public.event_members
  add column contact_name text constraint event_members_contact_name_length check (char_length(btrim(contact_name)) between 1 and 60),
  add column contact_phone text constraint event_members_phone_format check (contact_phone ~ '^[1-9][0-9]{7,14}$');
alter table public.event_members add constraint event_members_contact_admin check (role = 'admin' or (contact_name is null and contact_phone is null));

-- Cada uno carga solo el suyo. El nombre es obligatorio; el teléfono, no.
create function public.set_contact(p_event_id uuid, p_name text, p_phone text default null) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform private.require_admin(p_event_id);
  if coalesce(btrim(p_name), '') = '' then raise exception 'CONTACT_NAME_MISSING'; end if;
  update public.event_members set contact_name = btrim(p_name), contact_phone = nullif(btrim(p_phone), '')
  where event_id = p_event_id and user_id = auth.uid();
end;
$$;
revoke all on function public.set_contact(uuid, text, text) from public, anon;
grant execute on function public.set_contact(uuid, text, text) to authenticated;

-- Igual que antes, pero al dejar de organizar se borra el contacto
create or replace function public.set_member_role(p_event_id uuid, p_user_id text, p_role public.member_role) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform private.require_admin(p_event_id);
  -- Bloquea el evento: dos admins que se quitan el rol a la vez no lo dejan sin ninguno
  perform 1 from public.events where id = p_event_id for no key update;
  if p_role = 'member' and not exists (
    select 1 from public.event_members m
    where m.event_id = p_event_id and m.role = 'admin' and m.user_id <> p_user_id
  ) then
    raise exception 'LAST_ADMIN';
  end if;
  update public.event_members set role = p_role,
    contact_name = case when p_role = 'admin' then contact_name end,
    contact_phone = case when p_role = 'admin' then contact_phone end
  where event_id = p_event_id and user_id = p_user_id;
end;
$$;
