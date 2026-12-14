-- Los contactos se eligen entre las personas que ya entraron, organicen o no, y salen con su nombre y foto de Google.
-- Si no se elige a nadie, la app muestra a quienes organizan.
-- contact_name queda sin usar: borrarla ahora rompería las páginas que alguien tenga abiertas con la versión anterior.
alter table public.event_members drop constraint event_members_contact_admin;
alter table public.event_members add column is_contact boolean not null default false;
update public.event_members set is_contact = true where contact_name is not null or contact_phone is not null;
alter table public.event_members add constraint event_members_phone_contact check (contact_phone is null or is_contact);

-- Agrega a alguien a los contactos o le cambia el teléfono, que es opcional
drop function public.set_contact(uuid, text, text);
create function public.set_contact(p_event_id uuid, p_user_id text, p_phone text default null) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform private.require_admin(p_event_id);
  update public.event_members set is_contact = true, contact_phone = nullif(btrim(p_phone), '')
  where event_id = p_event_id and user_id = p_user_id;
  if not found then raise exception 'MEMBER_NOT_FOUND'; end if;
end;
$$;

create function public.remove_contact(p_event_id uuid, p_user_id text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform private.require_admin(p_event_id);
  update public.event_members set is_contact = false, contact_name = null, contact_phone = null
  where event_id = p_event_id and user_id = p_user_id;
end;
$$;

revoke all on function public.set_contact(uuid, text, text), public.remove_contact(uuid, text) from public, anon;
grant execute on function public.set_contact(uuid, text, text), public.remove_contact(uuid, text) to authenticated;

-- Ser contacto ya no depende de organizar: cambiar el rol no lo toca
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
  update public.event_members set role = p_role where event_id = p_event_id and user_id = p_user_id;
end;
$$;
