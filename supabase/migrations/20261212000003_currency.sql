-- Moneda por evento. Los montos pasan a admitir centavos, que en soles o dólares se usan.

-- Misma lista que src/lib/currency.ts
alter table public.events add column currency text not null default 'ARS'
  constraint events_currency_supported check (currency in ('ARS', 'BOB', 'BRL', 'CLP', 'COP', 'EUR', 'MXN', 'PEN', 'PYG', 'USD', 'UYU', 'VES'));
grant update (currency) on public.events to authenticated;

alter table public.items alter column price_estimate type numeric(12, 2);
alter table public.contributions alter column amount type numeric(12, 2);
alter table public.pool_allocations alter column amount type numeric(12, 2);

-- Cambian tipos de parámetros o de retorno: hay que recrearlas
drop function private.item_committed(uuid);
drop function private.pool_balance(uuid);
drop function public.create_event(text, text, text, text, date, text, text, boolean);
drop function public.declare_money(uuid, integer, uuid, text);
drop function public.allocate_pool(uuid, integer);

-- Plata ya comprometida para un producto: avisada + confirmada + asignada desde el pozo
create function private.item_committed(p_item_id uuid) returns numeric
language sql stable set search_path = '' as $$
  select coalesce((select sum(c.amount) from public.contributions c
                   where c.item_id = p_item_id and c.kind = 'money' and c.status <> 'cancelled'), 0)
       + coalesce((select sum(a.amount) from public.pool_allocations a where a.item_id = p_item_id), 0);
$$;

-- Plata disponible en el pozo: solo cuenta lo confirmado
create function private.pool_balance(p_event_id uuid) returns numeric
language sql stable set search_path = '' as $$
  select coalesce((select sum(c.amount) from public.contributions c
                   where c.event_id = p_event_id and c.item_id is null and c.kind = 'money' and c.status = 'confirmed'), 0)
       - coalesce((select sum(a.amount) from public.pool_allocations a where a.event_id = p_event_id), 0);
$$;

create function public.create_event(
  p_name text, p_family_name text, p_slug text, p_family_slug text,
  p_target_date date default null, p_payment_alias text default null,
  p_payment_holder text default null, p_is_surprise boolean default false,
  p_currency text default 'ARS'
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
    insert into public.events (name, family_name, slug, family_slug, target_date, payment_alias, payment_holder, is_surprise, currency, created_by)
    values (btrim(p_name), btrim(p_family_name), p_slug, p_family_slug, p_target_date,
            nullif(btrim(p_payment_alias), ''), nullif(btrim(p_payment_holder), ''), p_is_surprise, p_currency, v_user)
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

-- p_item_id vacío = pozo común
create function public.declare_money(p_event_id uuid, p_amount numeric, p_item_id uuid default null, p_note text default null) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := private.require_user();
  v_item public.items;
  v_id uuid;
begin
  if not private.is_member(p_event_id) then raise exception 'NOT_ALLOWED'; end if;
  p_amount := round(p_amount, 2);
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

create function public.allocate_pool(p_item_id uuid, p_amount numeric) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_event uuid;
  v_item public.items;
  v_id uuid;
begin
  select event_id into v_event from public.items where id = p_item_id;
  if v_event is null then raise exception 'ITEM_NOT_FOUND'; end if;
  perform private.require_admin(v_event);
  p_amount := round(p_amount, 2);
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

revoke all on function private.item_committed(uuid), private.pool_balance(uuid) from public, anon, authenticated;
revoke all on function
  public.create_event(text, text, text, text, date, text, text, boolean, text),
  public.declare_money(uuid, numeric, uuid, text),
  public.allocate_pool(uuid, numeric)
from public, anon;
grant execute on function
  public.create_event(text, text, text, text, date, text, text, boolean, text),
  public.declare_money(uuid, numeric, uuid, text),
  public.allocate_pool(uuid, numeric)
to authenticated;
