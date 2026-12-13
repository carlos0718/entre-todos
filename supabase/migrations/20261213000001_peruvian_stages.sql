-- Etapas iniciales de cada plantilla en español peruano. El resto de la función queda igual.
create or replace function public.create_event(
  p_name text, p_family_name text, p_slug text, p_family_slug text,
  p_target_date date default null, p_payment_alias text default null,
  p_payment_holder text default null, p_is_surprise boolean default false,
  p_currency text default 'ARS', p_theme text default 'casa'
) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := private.require_user();
  v_event uuid;
begin
  if (select count(*) from public.events e where e.created_by = v_user) >= 10 then
    raise exception 'TOO_MANY_EVENTS';
  end if;

  begin
    insert into public.events (name, family_name, slug, family_slug, target_date, payment_alias, payment_holder, is_surprise, currency, theme, created_by)
    values (btrim(p_name), btrim(p_family_name), p_slug, p_family_slug, p_target_date,
            nullif(btrim(p_payment_alias), ''), nullif(btrim(p_payment_holder), ''), p_is_surprise, p_currency, p_theme, v_user)
    returning id into v_event;
  exception when unique_violation then
    raise exception 'EVENT_LINK_TAKEN';
  end;

  insert into public.event_members (event_id, user_id, role) values (v_event, v_user, 'admin');
  insert into public.event_secrets (event_id, invite_code) values (v_event, private.new_invite_code());
  insert into public.work_stages (event_id, name, position)
  select v_event, stage.name, stage.position
  from unnest(case p_theme
    when 'bebe' then array['Preparar el cuarto', 'Armar la cuna', 'Lavar la ropita', 'Tener lista la pañalera']
    when 'cumple' then array['Reservar el local', 'Enviar las invitaciones', 'Encargar la torta', 'Decorar']
    when 'casamiento' then array['Reservar el local', 'Enviar las invitaciones', 'Elegir el menú', 'Preparar la música', 'Decorar']
    else array['Cerámicos', 'Pintura', 'Electricidad y luces', 'Baño y cocina', 'Limpieza final']
  end) with ordinality as stage (name, position);
  return v_event;
end;
$$;
