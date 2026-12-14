-- Regalo entre varios: alguien reserva un producto, comparte su link y otras personas se suman. La app no mueve plata:
-- cómo la juntan lo arreglan entre ellas. Cada participante tiene su propio aporte de tipo regalo y quien lo empezó no
-- tiene nada especial: si se baja, el regalo sigue con los demás; cuando no queda nadie, el producto vuelve a faltar.

alter table public.contributions add column shared boolean not null default false
  constraint contributions_shared_is_gift check (not shared or kind = 'gift');

-- Antes: una sola persona por producto. Ahora: una sola si lo regala sola, y nadie dos veces en el mismo. Que no se
-- mezclen los dos tipos lo aseguran las funciones, que bloquean el producto antes de mirar quién lo regala.
drop index public.contributions_one_gift_per_item;
create unique index contributions_one_solo_gift_per_item on public.contributions (item_id)
  where kind = 'gift' and status <> 'cancelled' and not shared;
create unique index contributions_one_gift_per_person on public.contributions (item_id, user_id)
  where kind = 'gift' and status <> 'cancelled';

-- Producto publicado y sin comprar, bloqueado hasta el final de la transacción, tenga o no quien lo regale
create function private.lock_pending_item(p_item_id uuid) returns public.items
language plpgsql set search_path = '' as $$
declare
  v_item public.items;
begin
  select * into v_item from public.items where id = p_item_id for update;
  if v_item.id is null or not private.is_member(v_item.event_id) or v_item.approval <> 'published' then
    raise exception 'ITEM_NOT_FOUND';
  end if;
  if v_item.purchase <> 'pending' then raise exception 'ITEM_ALREADY_SOLVED'; end if;
  return v_item;
end;
$$;

-- Igual que antes: además, que nadie lo esté regalando
create or replace function private.lock_open_item(p_item_id uuid) returns public.items
language plpgsql set search_path = '' as $$
declare
  v_item public.items := private.lock_pending_item(p_item_id);
begin
  if exists (select 1 from public.contributions c
             where c.item_id = p_item_id and c.kind = 'gift' and c.status <> 'cancelled') then
    raise exception 'ITEM_ALREADY_CLAIMED';
  end if;
  return v_item;
end;
$$;

create function public.start_shared_gift(p_item_id uuid, p_note text default null) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_user text := private.require_user();
  v_item public.items := private.lock_open_item(p_item_id);
  v_id uuid;
begin
  if private.item_committed(p_item_id) > 0 then raise exception 'ITEM_HAS_MONEY'; end if;
  insert into public.contributions (event_id, item_id, user_id, kind, status, note, shared)
  values (v_item.event_id, v_item.id, v_user, 'gift', 'reserved', nullif(btrim(p_note), ''), true)
  returning id into v_id;
  return v_id;
end;
$$;

-- Quien ya lo regala solo lo abre para que otros se sumen
create function public.open_gift(p_item_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_user text := private.require_user();
  v_item public.items := private.lock_pending_item(p_item_id);
begin
  update public.contributions set shared = true
  where item_id = v_item.id and user_id = v_user and kind = 'gift' and status <> 'cancelled';
  if not found then raise exception 'GIFT_NOT_YOURS'; end if;
end;
$$;

-- Para salirse se usa cancel_contribution, con el aporte propio
create function public.join_gift(p_item_id uuid) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_user text := private.require_user();
  v_item public.items := private.lock_pending_item(p_item_id);
  v_id uuid;
begin
  if exists (select 1 from public.contributions c
             where c.item_id = v_item.id and c.user_id = v_user and c.kind = 'gift' and c.status <> 'cancelled') then
    raise exception 'ALREADY_IN_GIFT';
  end if;
  if not exists (select 1 from public.contributions c
                 where c.item_id = v_item.id and c.kind = 'gift' and c.status <> 'cancelled' and c.shared) then
    raise exception 'GIFT_NOT_SHARED';
  end if;
  insert into public.contributions (event_id, item_id, user_id, kind, status, shared)
  values (v_item.event_id, v_item.id, v_user, 'gift', 'reserved', true)
  returning id into v_id;
  return v_id;
end;
$$;

-- Quien organiza libera el producto de una vez, sin quitar a cada participante por separado
create function public.release_gift(p_item_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_event uuid;
begin
  select event_id into v_event from public.items where id = p_item_id;
  if v_event is null then raise exception 'ITEM_NOT_FOUND'; end if;
  perform private.require_admin(v_event);
  -- Mismo orden de bloqueo que delete_item: evento, producto y después los aportes
  perform 1 from public.events where id = v_event for no key update;
  perform 1 from public.items where id = p_item_id for update;
  update public.contributions set status = 'cancelled', resolved_by = auth.uid(), resolved_at = now()
  where item_id = p_item_id and kind = 'gift' and status <> 'cancelled';
end;
$$;

-- La clave la necesita cualquier miembro para compartir el link de un producto. La tabla la siguen leyendo solo admins.
create function public.get_invite_code(p_event_id uuid) returns text
language plpgsql stable security definer set search_path = '' as $$
begin
  if not private.is_member(p_event_id) then raise exception 'NOT_ALLOWED'; end if;
  return (select s.invite_code from public.event_secrets s where s.event_id = p_event_id);
end;
$$;

-- Igual que antes, sumando en «gift» si es entre varios («shared») y quiénes participan («people»). Los campos de
-- siempre siguen siendo de una sola persona: la propia si participa, para las páginas abiertas con la versión anterior.
create or replace function public.get_event_board(p_event_id uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not private.is_member(p_event_id) then raise exception 'NOT_ALLOWED'; end if;

  return jsonb_build_object(
    'items', coalesce((
      select jsonb_object_agg(i.id, jsonb_build_object(
        'gift', (
          select jsonb_build_object('name', p.full_name, 'avatar', p.avatar_url, 'mine', c.user_id = auth.uid(), 'status', c.status,
            'shared', c.shared,
            'people', (
              select jsonb_agg(jsonb_build_object('name', gp.full_name, 'avatar', gp.avatar_url, 'mine', g.user_id = auth.uid()) order by g.created_at, g.id)
              from public.contributions g join public.profiles gp on gp.id = g.user_id
              where g.item_id = i.id and g.kind = 'gift' and g.status <> 'cancelled'
            ))
          from public.contributions c join public.profiles p on p.id = c.user_id
          where c.item_id = i.id and c.kind = 'gift' and c.status <> 'cancelled'
          order by c.user_id = auth.uid() desc, c.created_at, c.id
          limit 1
        ),
        'contributors', coalesce((
          select jsonb_agg(jsonb_build_object('name', x.full_name, 'avatar', x.avatar_url, 'mine', x.id = auth.uid()) order by x.first_at)
          from (
            select p.id, p.full_name, p.avatar_url, min(c.created_at) as first_at
            from public.contributions c join public.profiles p on p.id = c.user_id
            where c.item_id = i.id and c.kind = 'money' and c.status <> 'cancelled'
            group by p.id
          ) x
        ), '[]'::jsonb),
        'confirmed', coalesce((select sum(c.amount) from public.contributions c
                               where c.item_id = i.id and c.kind = 'money' and c.status = 'confirmed'), 0),
        'declared', coalesce((select sum(c.amount) from public.contributions c
                              where c.item_id = i.id and c.kind = 'money' and c.status = 'declared'), 0),
        'fromPool', coalesce((select sum(a.amount) from public.pool_allocations a where a.item_id = i.id), 0)
      ))
      from public.items i
      where i.event_id = p_event_id and i.approval = 'published'
    ), '{}'::jsonb),
    'pool', jsonb_build_object(
      'balance', private.pool_balance(p_event_id),
      'declared', coalesce((select sum(c.amount) from public.contributions c
                            where c.event_id = p_event_id and c.item_id is null and c.kind = 'money' and c.status = 'declared'), 0),
      'used', coalesce((select sum(a.amount) from public.pool_allocations a where a.event_id = p_event_id), 0),
      'contributors', coalesce((
        select jsonb_agg(jsonb_build_object('name', x.full_name, 'avatar', x.avatar_url, 'mine', x.id = auth.uid()) order by x.first_at)
        from (
          select p.id, p.full_name, p.avatar_url, min(c.created_at) as first_at
          from public.contributions c join public.profiles p on p.id = c.user_id
          where c.event_id = p_event_id and c.item_id is null and c.kind = 'money' and c.status <> 'cancelled'
          group by p.id
        ) x
      ), '[]'::jsonb)
    )
  );
end;
$$;

revoke all on function private.lock_pending_item(uuid) from public, anon, authenticated;
revoke all on function public.start_shared_gift(uuid, text), public.open_gift(uuid), public.join_gift(uuid),
  public.release_gift(uuid), public.get_invite_code(uuid) from public, anon;
grant execute on function public.start_shared_gift(uuid, text), public.open_gift(uuid), public.join_gift(uuid),
  public.release_gift(uuid), public.get_invite_code(uuid) to authenticated;
