-- Entre Todos: acciones. Cada función valida quién llama y devuelve errores con un código en mayúsculas
-- que la app traduce (ver src/lib/errors.ts).

-- Internas -------------------------------------------------------------------------------------------------------------

-- 10 caracteres sin letras confundibles; 32 símbolos, así el resto de la división no sesga el azar (50 bits).
-- Se usan los bytes 0-5 y 9-12 del uuid: los del medio llevan bits fijos de versión.
create function private.new_invite_code() returns text
language sql volatile set search_path = '' as $$
  select string_agg(substr('abcdefghjkmnpqrstuvwxyz023456789', get_byte(b.bytes, i) % 32 + 1, 1), '')
  from (select uuid_send(gen_random_uuid()) as bytes) b, unnest(array[0, 1, 2, 3, 4, 5, 9, 10, 11, 12]) as i;
$$;

-- Amplify no deja enganchar un trigger al registro ni leer su tabla de usuarios: el perfil se crea la primera vez que la
-- persona hace algo, con el nombre que viene firmado en su sesión.
create function private.require_user() returns text
language plpgsql volatile set search_path = '' as $$
declare
  v_user text := auth.uid();
begin
  if v_user is null then raise exception 'NOT_AUTHENTICATED'; end if;
  insert into public.profiles (id, full_name)
  values (v_user, coalesce(nullif(btrim(auth.jwt() ->> 'name'), ''), 'Sin nombre'))
  on conflict (id) do nothing;
  return v_user;
end;
$$;

create function private.require_admin(p_event_id uuid) returns void
language plpgsql stable set search_path = '' as $$
begin
  if not private.is_admin(p_event_id) then raise exception 'NOT_ALLOWED'; end if;
end;
$$;

-- Plata ya comprometida para un producto: avisada + confirmada + asignada desde el pozo
create function private.item_committed(p_item_id uuid) returns bigint
language sql stable set search_path = '' as $$
  select coalesce((select sum(c.amount) from public.contributions c
                   where c.item_id = p_item_id and c.kind = 'money' and c.status <> 'cancelled'), 0)
       + coalesce((select sum(a.amount) from public.pool_allocations a where a.item_id = p_item_id), 0);
$$;

-- Plata disponible en el pozo: solo cuenta lo confirmado
create function private.pool_balance(p_event_id uuid) returns bigint
language sql stable set search_path = '' as $$
  select coalesce((select sum(c.amount) from public.contributions c
                   where c.event_id = p_event_id and c.item_id is null and c.kind = 'money' and c.status = 'confirmed'), 0)
       - coalesce((select sum(a.amount) from public.pool_allocations a where a.event_id = p_event_id), 0);
$$;

revoke all on function private.new_invite_code(), private.require_user(), private.require_admin(uuid),
  private.item_committed(uuid), private.pool_balance(uuid) from public, anon, authenticated;

-- Sobre los bloqueos: el evento se bloquea con FOR NO KEY UPDATE y no con FOR UPDATE, porque insertar un aporte toma
-- un KEY SHARE sobre el evento y con FOR UPDATE dos acciones simultáneas podrían trabarse entre sí.

-- Eventos --------------------------------------------------------------------------------------------------------------

create function public.create_event(
  p_name text, p_family_name text, p_slug text, p_family_slug text,
  p_target_date date default null, p_payment_alias text default null,
  p_payment_holder text default null, p_is_surprise boolean default false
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
    insert into public.events (name, family_name, slug, family_slug, target_date, payment_alias, payment_holder, is_surprise, created_by)
    values (btrim(p_name), btrim(p_family_name), p_slug, p_family_slug, p_target_date,
            nullif(btrim(p_payment_alias), ''), nullif(btrim(p_payment_holder), ''), p_is_surprise, v_user)
    returning id into v_event;
  exception when unique_violation then
    raise exception 'EVENT_LINK_TAKEN';
  end;

  insert into public.event_members (event_id, user_id, role) values (v_event, v_user, 'admin');
  insert into public.event_secrets (event_id, invite_code) values (v_event, private.new_invite_code());
  insert into public.work_stages (event_id, name, position)
  values (v_event, 'Cerámicos', 1), (v_event, 'Pintura', 2), (v_event, 'Electricidad y luces', 3),
         (v_event, 'Baño y cocina', 4), (v_event, 'Limpieza final', 5);
  return v_event;
end;
$$;

-- El error es el mismo si el evento no existe o si la clave está mal: no revela qué eventos hay
create function public.join_event(p_slug text, p_family_slug text, p_code text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_user text := private.require_user();
  v_event uuid;
begin
  select e.id into v_event
  from public.events e
  join public.event_secrets s on s.event_id = e.id
  where e.slug = p_slug and e.family_slug = p_family_slug
    and (s.invite_code = p_code
         or exists (select 1 from public.event_members m where m.event_id = e.id and m.user_id = v_user));
  if v_event is null then raise exception 'INVALID_INVITE'; end if;

  insert into public.event_members (event_id, user_id) values (v_event, v_user) on conflict do nothing;
  return v_event;
end;
$$;

create function public.rotate_invite(p_event_id uuid) returns text
language plpgsql security definer set search_path = '' as $$
declare
  v_code text := private.new_invite_code();
begin
  perform private.require_admin(p_event_id);
  update public.event_secrets set invite_code = v_code where event_id = p_event_id;
  return v_code;
end;
$$;

create function public.set_member_role(p_event_id uuid, p_user_id text, p_role public.member_role) returns void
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

-- Saca a alguien (por ejemplo, si el link se filtró). Libera sus regalos reservados; la plata avisada queda para revisar.
create function public.remove_member(p_event_id uuid, p_user_id text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform private.require_admin(p_event_id);
  if p_user_id = auth.uid() then raise exception 'CANNOT_REMOVE_SELF'; end if;
  update public.contributions set status = 'cancelled', resolved_by = auth.uid(), resolved_at = now()
  where event_id = p_event_id and user_id = p_user_id and status = 'reserved';
  delete from public.event_members where event_id = p_event_id and user_id = p_user_id;
end;
$$;

-- Resumen para todos los miembros: quién colabora y cuánto se juntó, SIN montos por persona ----------------------------

create function public.get_event_board(p_event_id uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not private.is_member(p_event_id) then raise exception 'NOT_ALLOWED'; end if;

  return jsonb_build_object(
    'items', coalesce((
      select jsonb_object_agg(i.id, jsonb_build_object(
        'gift', (
          select jsonb_build_object('name', p.full_name, 'avatar', p.avatar_url, 'mine', c.user_id = auth.uid(), 'status', c.status)
          from public.contributions c join public.profiles p on p.id = c.user_id
          where c.item_id = i.id and c.kind = 'gift' and c.status <> 'cancelled'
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

-- Aportes --------------------------------------------------------------------------------------------------------------

-- Trae el producto bloqueado hasta el final de la transacción: dos aportes simultáneos se atienden de a uno
create function private.lock_open_item(p_item_id uuid) returns public.items
language plpgsql set search_path = '' as $$
declare
  v_item public.items;
begin
  select * into v_item from public.items where id = p_item_id for update;
  if v_item.id is null or not private.is_member(v_item.event_id) or v_item.approval <> 'published' then
    raise exception 'ITEM_NOT_FOUND';
  end if;
  if v_item.purchase <> 'pending' then raise exception 'ITEM_ALREADY_SOLVED'; end if;
  if exists (select 1 from public.contributions c
             where c.item_id = p_item_id and c.kind = 'gift' and c.status <> 'cancelled') then
    raise exception 'ITEM_ALREADY_CLAIMED';
  end if;
  return v_item;
end;
$$;

create function public.claim_gift(p_item_id uuid, p_note text default null) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_user text := private.require_user();
  v_item public.items := private.lock_open_item(p_item_id);
  v_id uuid;
begin
  if private.item_committed(p_item_id) > 0 then raise exception 'ITEM_HAS_MONEY'; end if;
  insert into public.contributions (event_id, item_id, user_id, kind, status, note)
  values (v_item.event_id, v_item.id, v_user, 'gift', 'reserved', nullif(btrim(p_note), ''))
  returning id into v_id;
  return v_id;
end;
$$;

-- p_item_id vacío = pozo común
create function public.declare_money(p_event_id uuid, p_amount integer, p_item_id uuid default null, p_note text default null) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_user text := private.require_user();
  v_item public.items;
  v_id uuid;
begin
  if not private.is_member(p_event_id) then raise exception 'NOT_ALLOWED'; end if;
  if p_amount is null or p_amount <= 0 then raise exception 'INVALID_AMOUNT'; end if;

  if p_item_id is not null then
    v_item := private.lock_open_item(p_item_id);
    if v_item.event_id <> p_event_id then raise exception 'ITEM_NOT_FOUND'; end if;
    if v_item.price_estimate is null then raise exception 'ITEM_WITHOUT_PRICE'; end if;
    if p_amount > v_item.price_estimate - private.item_committed(p_item_id) then
      raise exception 'AMOUNT_EXCEEDS_REMAINING';
    end if;
  end if;

  insert into public.contributions (event_id, item_id, user_id, kind, amount, status, note)
  values (p_event_id, p_item_id, v_user, 'money', p_amount, 'declared', nullif(btrim(p_note), ''))
  returning id into v_id;
  return v_id;
end;
$$;

-- Cada uno cancela lo suyo mientras no esté confirmado; un admin puede cancelar cualquiera (por ejemplo, si no llegó)
create function public.cancel_contribution(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_user text := private.require_user();
  v_row public.contributions;
  v_admin boolean;
begin
  select * into v_row from public.contributions where id = p_id;
  v_admin := v_row.id is not null and private.is_admin(v_row.event_id);
  if v_row.id is null or (v_row.user_id <> v_user and not v_admin) then raise exception 'NOT_ALLOWED'; end if;

  -- Mismo orden de bloqueo en todas las funciones (evento, luego aporte) para que no se traben entre sí
  perform 1 from public.events where id = v_row.event_id for no key update;
  select * into v_row from public.contributions where id = p_id for update;
  if v_row.status = 'cancelled' then return; end if;
  if v_row.status = 'confirmed' then
    if not v_admin then raise exception 'ALREADY_CONFIRMED'; end if;
    if v_row.kind = 'money' and v_row.item_id is null and private.pool_balance(v_row.event_id) < v_row.amount then
      raise exception 'POOL_ALREADY_USED';
    end if;
  end if;
  update public.contributions set status = 'cancelled', resolved_by = v_user, resolved_at = now() where id = p_id;
end;
$$;

create function public.confirm_contribution(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_row public.contributions;
begin
  select * into v_row from public.contributions where id = p_id for update;
  if v_row.id is null or not private.is_admin(v_row.event_id) then raise exception 'NOT_ALLOWED'; end if;
  if v_row.status = 'cancelled' then raise exception 'ALREADY_CANCELLED'; end if;
  if v_row.status = 'confirmed' then return; end if;
  update public.contributions set status = 'confirmed', resolved_by = auth.uid(), resolved_at = now() where id = p_id;
end;
$$;

-- Pozo -----------------------------------------------------------------------------------------------------------------

create function public.allocate_pool(p_item_id uuid, p_amount integer) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_event uuid;
  v_item public.items;
  v_id uuid;
begin
  select event_id into v_event from public.items where id = p_item_id;
  if v_event is null then raise exception 'ITEM_NOT_FOUND'; end if;
  perform private.require_admin(v_event);
  if p_amount is null or p_amount <= 0 then raise exception 'INVALID_AMOUNT'; end if;

  perform 1 from public.events where id = v_event for no key update;
  v_item := private.lock_open_item(p_item_id);
  if v_item.price_estimate is null then raise exception 'ITEM_WITHOUT_PRICE'; end if;
  if p_amount > v_item.price_estimate - private.item_committed(p_item_id) then raise exception 'AMOUNT_EXCEEDS_REMAINING'; end if;
  if p_amount > private.pool_balance(v_event) then raise exception 'POOL_NOT_ENOUGH'; end if;

  insert into public.pool_allocations (event_id, item_id, amount, created_by)
  values (v_event, p_item_id, p_amount, auth.uid()) returning id into v_id;
  return v_id;
end;
$$;

create function public.remove_allocation(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_event uuid;
begin
  select event_id into v_event from public.pool_allocations where id = p_id;
  if v_event is null then raise exception 'NOT_ALLOWED'; end if;
  perform private.require_admin(v_event);
  delete from public.pool_allocations where id = p_id;
end;
$$;

-- Borrar un producto no pierde plata: los aportes pasan al pozo y lo asignado desde el pozo vuelve
create function public.delete_item(p_item_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_event uuid;
begin
  select event_id into v_event from public.items where id = p_item_id;
  if v_event is null then raise exception 'ITEM_NOT_FOUND'; end if;
  perform private.require_admin(v_event);
  perform 1 from public.events where id = v_event for no key update;
  perform 1 from public.items where id = p_item_id for update;
  update public.contributions set status = 'cancelled', resolved_by = auth.uid(), resolved_at = now()
  where item_id = p_item_id and kind = 'gift' and status <> 'cancelled';
  delete from public.items where id = p_item_id;
end;
$$;

-- Al marcar un producto como comprado o entregado, el regalo reservado queda confirmado -------------------------------

create function private.confirm_gift_on_purchase() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.contributions set status = 'confirmed', resolved_by = auth.uid(), resolved_at = now()
  where item_id = new.id and kind = 'gift' and status = 'reserved';
  return new;
end;
$$;

create trigger items_confirm_gift after update of purchase on public.items
  for each row when (old.purchase = 'pending' and new.purchase <> 'pending')
  execute function private.confirm_gift_on_purchase();

revoke all on function private.lock_open_item(uuid), private.confirm_gift_on_purchase() from public, anon, authenticated;

-- Las funciones públicas solo se pueden llamar con sesión iniciada
revoke all on all functions in schema public from public, anon;
grant execute on function
  public.create_event(text, text, text, text, date, text, text, boolean),
  public.join_event(text, text, text),
  public.rotate_invite(uuid),
  public.set_member_role(uuid, text, public.member_role),
  public.remove_member(uuid, text),
  public.get_event_board(uuid),
  public.claim_gift(uuid, text),
  public.declare_money(uuid, integer, uuid, text),
  public.cancel_contribution(uuid),
  public.confirm_contribution(uuid),
  public.allocate_pool(uuid, integer),
  public.remove_allocation(uuid),
  public.delete_item(uuid)
to authenticated;
