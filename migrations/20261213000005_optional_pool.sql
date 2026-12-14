-- El pozo común es opcional: sin él solo se regalan productos enteros y no se pide a dónde transferir.
-- Quitarlo solo impide aportes nuevos. Lo que ya se juntó se sigue viendo y se puede confirmar, usar o cancelar.
alter table public.events add column has_pool boolean not null default true;
grant update (has_pool) on public.events to authenticated;

create or replace function public.declare_money(p_event_id uuid, p_amount numeric, p_note text default null, p_wish text default null) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_user text := private.require_user();
  v_id uuid;
begin
  if not private.is_member(p_event_id) then raise exception 'NOT_ALLOWED'; end if;
  if not exists (select 1 from public.events e where e.id = p_event_id and e.has_pool) then raise exception 'POOL_CLOSED'; end if;
  p_amount := round(p_amount, 2);
  if p_amount is null or p_amount <= 0 then raise exception 'INVALID_AMOUNT'; end if;

  insert into public.contributions (event_id, user_id, kind, amount, status, note, wish)
  values (p_event_id, v_user, 'money', p_amount, 'declared', nullif(btrim(p_note), ''), nullif(btrim(p_wish), ''))
  returning id into v_id;
  return v_id;
end;
$$;

-- Igual que antes, con la opción de crear el evento sin pozo
drop function public.create_event(text, text, text, text, date, text, text, boolean, text, text);
create function public.create_event(
  p_name text, p_family_name text, p_slug text, p_family_slug text,
  p_target_date date default null, p_payment_alias text default null,
  p_payment_holder text default null, p_is_surprise boolean default false,
  p_currency text default 'ARS', p_theme text default 'casa', p_has_pool boolean default true
) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_user text := private.require_user();
  v_event uuid;
begin
  if (select count(*) from public.events e where e.created_by = v_user) >= 10 then
    raise exception 'TOO_MANY_EVENTS';
  end if;

  begin
    insert into public.events (name, family_name, slug, family_slug, target_date, payment_alias, payment_holder, is_surprise, currency, theme, has_pool, created_by)
    values (btrim(p_name), btrim(p_family_name), p_slug, p_family_slug, p_target_date,
            nullif(btrim(p_payment_alias), ''), nullif(btrim(p_payment_holder), ''), p_is_surprise, p_currency, p_theme, p_has_pool, v_user)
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

revoke all on function public.create_event(text, text, text, text, date, text, text, boolean, text, text, boolean) from public, anon;
grant execute on function public.create_event(text, text, text, text, date, text, text, boolean, text, text, boolean) to authenticated;
