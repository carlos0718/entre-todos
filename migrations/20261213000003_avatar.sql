-- Foto de perfil. La manda la app al entrar, así que solo se aceptan las de Google: si no, alguien podría poner una
-- dirección propia y enterarse de quién abre la página.
create function public.save_avatar(p_url text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_user text := private.require_user();
begin
  if p_url is null or char_length(p_url) > 500 or p_url !~ '^https://[a-z0-9-]+\.googleusercontent\.com/\S+$' then
    raise exception 'INVALID_AVATAR';
  end if;
  update public.profiles set avatar_url = p_url where id = v_user and avatar_url is distinct from p_url;
end;
$$;
revoke all on function public.save_avatar(text) from public, anon;
grant execute on function public.save_avatar(text) to authenticated;
