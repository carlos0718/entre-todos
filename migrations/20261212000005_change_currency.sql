-- Cambio de moneda: ahora pasa solo por esta función, que además puede convertir los precios de la lista.
revoke update (currency) on public.events from authenticated;

-- Con p_rate convierte todos los precios: los multiplica o, con p_divide, los divide. Sin p_rate conservan el número.
-- Los aportes y el pozo no se tocan: es plata que alguien ya transfirió.
-- p_from evita convertir dos veces si dos admins guardan a la vez o se reintenta después de un corte.
create function public.change_currency(p_event_id uuid, p_from text, p_to text, p_rate numeric default null, p_divide boolean default false) returns void
language plpgsql security definer set search_path = '' as $$
declare
  -- Monedas sin centavos: las que tienen decimal null en src/lib/currency.ts
  v_decimals integer := case when p_to in ('ARS', 'CLP', 'COP', 'PYG') then 0 else 2 end;
begin
  perform private.require_admin(p_event_id);
  perform 1 from public.events where id = p_event_id and currency = p_from for no key update;
  if not found then raise exception 'CURRENCY_ALREADY_CHANGED'; end if;

  if p_rate is not null then
    if not (p_rate > 0 and p_rate < 1000000000) then raise exception 'INVALID_RATE'; end if;
    -- Un precio muy chico no puede quedar en cero
    update public.items
      set price_estimate = greatest(round(case when p_divide then price_estimate / p_rate else price_estimate * p_rate end, v_decimals), power(10::numeric, -v_decimals))
      where event_id = p_event_id and price_estimate is not null;
    -- El mismo máximo que se puede escribir en un campo de plata
    if exists (select 1 from public.items where event_id = p_event_id and price_estimate >= 1000000000) then raise exception 'RATE_TOO_HIGH'; end if;
  end if;

  update public.events set currency = p_to where id = p_event_id;
exception when numeric_value_out_of_range then
  raise exception 'RATE_TOO_HIGH';
end;
$$;

revoke all on function public.change_currency(uuid, text, text, numeric, boolean) from public, anon;
grant execute on function public.change_currency(uuid, text, text, numeric, boolean) to authenticated;
