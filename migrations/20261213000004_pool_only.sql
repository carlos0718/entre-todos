-- Ya no se pone plata en un producto: se regala entero o se aporta al pozo común, y quien organiza compra con el pozo.

-- Para qué le gustaría a la persona que se use su aporte. Es una sugerencia para quien organiza: no reserva nada.
alter table public.contributions add column wish text check (char_length(wish) <= 80);

-- Las partes de lo que todavía no se compró pasan al pozo, y el producto queda anotado como sugerencia.
-- Lo ya comprado no se toca: esa plata se gastó, y devolverla al pozo la contaría dos veces.
delete from public.pool_allocations a using public.items i
where i.id = a.item_id and i.purchase = 'pending'
  and (select sum(x.amount) from public.pool_allocations x where x.item_id = i.id) < i.price_estimate;
update public.contributions c set item_id = null, wish = left(i.name, 80)
from public.items i
where i.id = c.item_id and i.purchase = 'pending' and c.kind = 'money';

drop function public.declare_money(uuid, numeric, uuid, text);
create function public.declare_money(p_event_id uuid, p_amount numeric, p_note text default null, p_wish text default null) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_user text := private.require_user();
  v_id uuid;
begin
  if not private.is_member(p_event_id) then raise exception 'NOT_ALLOWED'; end if;
  p_amount := round(p_amount, 2);
  if p_amount is null or p_amount <= 0 then raise exception 'INVALID_AMOUNT'; end if;

  insert into public.contributions (event_id, user_id, kind, amount, status, note, wish)
  values (p_event_id, v_user, 'money', p_amount, 'declared', nullif(btrim(p_note), ''), nullif(btrim(p_wish), ''))
  returning id into v_id;
  return v_id;
end;
$$;

-- El producto queda a cargo del pozo. El monto es lo que cuesta de verdad, que puede no ser el precio estimado.
create or replace function public.allocate_pool(p_item_id uuid, p_amount numeric) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_event uuid;
  v_id uuid;
begin
  select event_id into v_event from public.items where id = p_item_id;
  if v_event is null then raise exception 'ITEM_NOT_FOUND'; end if;
  perform private.require_admin(v_event);
  p_amount := round(p_amount, 2);
  if p_amount is null or p_amount <= 0 then raise exception 'INVALID_AMOUNT'; end if;

  perform 1 from public.events where id = v_event for no key update;
  perform private.lock_open_item(p_item_id);
  if private.item_committed(p_item_id) > 0 then raise exception 'ITEM_HAS_MONEY'; end if;
  if p_amount > private.pool_balance(v_event) then raise exception 'POOL_NOT_ENOUGH'; end if;

  insert into public.pool_allocations (event_id, item_id, amount, created_by)
  values (v_event, p_item_id, p_amount, auth.uid()) returning id into v_id;
  return v_id;
end;
$$;

revoke all on function public.declare_money(uuid, numeric, text, text) from public, anon;
grant execute on function public.declare_money(uuid, numeric, text, text) to authenticated;
