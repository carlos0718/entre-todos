-- Entre Todos: tablas, tipos y permisos de lectura/escritura directa.
-- Toda acción sensible (sumarse, aportar, confirmar, usar el pozo) pasa por las funciones de la migración siguiente.

create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated;

create type public.member_role as enum ('admin', 'member');
create type public.item_room as enum ('cocina', 'living', 'comedor', 'dormitorio', 'bano', 'lavadero', 'general');
create type public.item_priority as enum ('essential', 'later');
create type public.item_approval as enum ('suggested', 'published', 'rejected');
create type public.item_purchase as enum ('pending', 'bought', 'delivered');
create type public.contribution_kind as enum ('gift', 'money');
create type public.contribution_status as enum ('reserved', 'declared', 'confirmed', 'cancelled');
create type public.stage_status as enum ('pending', 'in_progress', 'done');

-- Tablas -------------------------------------------------------------------------------------------------------------

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null default 'Sin nombre',
  avatar_url text,
  created_at timestamptz not null default now()
);

create table public.events (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 1 and 60),
  family_name text not null check (char_length(btrim(family_name)) between 1 and 60),
  slug text not null check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 60),
  family_slug text not null check (family_slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(family_slug) <= 60),
  description text check (char_length(description) <= 500),
  target_date date,
  payment_alias text check (char_length(payment_alias) <= 60),
  payment_holder text check (char_length(payment_holder) <= 80),
  is_surprise boolean not null default false,
  created_by uuid not null references public.profiles (id),
  created_at timestamptz not null default now(),
  unique (slug, family_slug),
  -- Rutas que usa la propia app (ver src/lib/slug.ts)
  constraint events_slug_reserved check (slug not in ('auth', 'nuevo'))
);
create index events_created_by_idx on public.events (created_by);

create table public.event_secrets (
  event_id uuid primary key references public.events (id) on delete cascade,
  invite_code text not null
);

create table public.event_members (
  event_id uuid not null references public.events (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  role public.member_role not null default 'member',
  joined_at timestamptz not null default now(),
  primary key (event_id, user_id)
);
create index event_members_user_idx on public.event_members (user_id);

create table public.items (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 80),
  description text check (char_length(description) <= 500),
  room public.item_room not null default 'general',
  price_estimate integer check (price_estimate > 0),
  link text check (link ~* '^https?://' and char_length(link) <= 1000),
  photo_path text,
  priority public.item_priority not null default 'later',
  approval public.item_approval not null default 'suggested',
  purchase public.item_purchase not null default 'pending',
  created_by uuid not null default auth.uid() references public.profiles (id),
  created_at timestamptz not null default now(),
  unique (id, event_id),
  constraint items_photo_in_event check (photo_path is null or photo_path like event_id::text || '/%')
);
create index items_event_idx on public.items (event_id, approval);
create index items_created_by_idx on public.items (created_by);

create table public.contributions (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events (id) on delete cascade,
  item_id uuid, -- vacío = pozo común
  user_id uuid not null references public.profiles (id),
  kind public.contribution_kind not null,
  amount integer,
  status public.contribution_status not null,
  note text check (char_length(note) <= 200),
  created_at timestamptz not null default now(),
  resolved_by uuid references public.profiles (id),
  resolved_at timestamptz,
  foreign key (item_id, event_id) references public.items (id, event_id) on delete set null (item_id),
  constraint contributions_shape check (
    (kind = 'gift' and amount is null and status <> 'declared' and (item_id is not null or status = 'cancelled'))
    or (kind = 'money' and amount is not null and amount > 0 and status <> 'reserved')
  )
);
create index contributions_event_idx on public.contributions (event_id, status);
create index contributions_item_idx on public.contributions (item_id, event_id);
create index contributions_user_idx on public.contributions (user_id);
create index contributions_resolved_by_idx on public.contributions (resolved_by);
-- Un producto lo regala una sola persona, aunque dos toquen el botón al mismo tiempo
create unique index contributions_one_gift_per_item on public.contributions (item_id)
  where kind = 'gift' and status <> 'cancelled';

create table public.pool_allocations (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events (id) on delete cascade,
  item_id uuid not null,
  amount integer not null check (amount > 0),
  created_by uuid not null references public.profiles (id),
  created_at timestamptz not null default now(),
  foreign key (item_id, event_id) references public.items (id, event_id) on delete cascade
);
create index pool_allocations_event_idx on public.pool_allocations (event_id);
create index pool_allocations_item_idx on public.pool_allocations (item_id, event_id);
create index pool_allocations_created_by_idx on public.pool_allocations (created_by);

create table public.work_stages (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 60),
  position integer not null default 0,
  status public.stage_status not null default 'pending',
  updated_at timestamptz not null default now()
);
create index work_stages_event_idx on public.work_stages (event_id, position);

create table public.work_updates (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events (id) on delete cascade,
  body text not null check (char_length(btrim(body)) between 1 and 500),
  photo_path text,
  created_by uuid not null default auth.uid() references public.profiles (id),
  created_at timestamptz not null default now(),
  constraint work_updates_photo_in_event check (photo_path is null or photo_path like event_id::text || '/%')
);
create index work_updates_event_idx on public.work_updates (event_id, created_at desc);
create index work_updates_created_by_idx on public.work_updates (created_by);

-- Ayudantes de permisos ------------------------------------------------------------------------------------------------
-- security definer: consultan event_members sin volver a pasar por su propia política (evita la recursión de RLS)

create function private.is_member(p_event_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.event_members m
    where m.event_id = p_event_id and m.user_id = (select auth.uid())
  );
$$;

create function private.is_admin(p_event_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.event_members m
    where m.event_id = p_event_id and m.user_id = (select auth.uid()) and m.role = 'admin'
  );
$$;

create function private.shares_event_with(p_user_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1
    from public.event_members mine
    join public.event_members theirs on theirs.event_id = mine.event_id
    where mine.user_id = (select auth.uid()) and theirs.user_id = p_user_id
  );
$$;

-- Primera carpeta de la ruta de una foto: "<event_id>/<archivo>". Vacío si no tiene forma de uuid.
create function private.event_of_path(p_path text) returns uuid
language sql immutable set search_path = '' as $$
  select case
    when split_part(p_path, '/', 1) ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    then split_part(p_path, '/', 1)::uuid
  end;
$$;

revoke all on all functions in schema private from public, anon;
grant execute on all functions in schema private to authenticated;

-- Perfil automático al entrar por primera vez con Google ---------------------------------------------------------------

create function private.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, full_name, avatar_url)
  values (
    new.id,
    coalesce(nullif(btrim(new.raw_user_meta_data ->> 'full_name'), ''), nullif(btrim(new.raw_user_meta_data ->> 'name'), ''), 'Sin nombre'),
    coalesce(new.raw_user_meta_data ->> 'avatar_url', new.raw_user_meta_data ->> 'picture')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;
revoke all on function private.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function private.handle_new_user();

-- RLS ------------------------------------------------------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.events enable row level security;
alter table public.event_secrets enable row level security;
alter table public.event_members enable row level security;
alter table public.items enable row level security;
alter table public.contributions enable row level security;
alter table public.pool_allocations enable row level security;
alter table public.work_stages enable row level security;
alter table public.work_updates enable row level security;

-- Se parte de cero y se otorga solo lo necesario: sin sesión no se lee ninguna tabla
revoke all on all tables in schema public from anon, authenticated;

grant select on public.profiles, public.events, public.event_secrets, public.event_members, public.items,
  public.contributions, public.pool_allocations, public.work_stages, public.work_updates to authenticated;

create policy "perfil propio o de alguien del mismo evento" on public.profiles for select to authenticated
  using (id = (select auth.uid()) or private.shares_event_with(id));

create policy "los miembros ven su evento" on public.events for select to authenticated
  using (private.is_member(id));
grant update (name, family_name, slug, family_slug, description, target_date, payment_alias, payment_holder, is_surprise)
  on public.events to authenticated;
create policy "los admins editan su evento" on public.events for update to authenticated
  using (private.is_admin(id)) with check (private.is_admin(id));

create policy "solo los admins ven la clave" on public.event_secrets for select to authenticated
  using (private.is_admin(event_id));

create policy "los miembros se ven entre si" on public.event_members for select to authenticated
  using (private.is_member(event_id));

create policy "publicados para todos, sugerencias para su autor y admins" on public.items for select to authenticated
  using (
    private.is_member(event_id)
    and (approval = 'published' or created_by = (select auth.uid()) or private.is_admin(event_id))
  );
grant insert (event_id, name, description, room, price_estimate, link, photo_path, priority, approval)
  on public.items to authenticated;
create policy "los miembros sugieren, los admins publican" on public.items for insert to authenticated
  with check (
    created_by = (select auth.uid())
    and private.is_member(event_id)
    and (approval = 'suggested' or private.is_admin(event_id))
  );
grant update (name, description, room, price_estimate, link, photo_path, priority, approval, purchase)
  on public.items to authenticated;
create policy "los admins editan productos" on public.items for update to authenticated
  using (private.is_admin(event_id)) with check (private.is_admin(event_id));

-- Los montos son privados: cada uno ve los suyos y los admins, todos. El resto usa get_event_board, que no los incluye.
create policy "aportes propios o todos si es admin" on public.contributions for select to authenticated
  using (user_id = (select auth.uid()) or private.is_admin(event_id));

create policy "los miembros ven en que se uso el pozo" on public.pool_allocations for select to authenticated
  using (private.is_member(event_id));

create policy "los miembros ven las etapas" on public.work_stages for select to authenticated
  using (private.is_member(event_id));
grant insert (event_id, name, position, status), update (name, position, status, updated_at), delete
  on public.work_stages to authenticated;
create policy "los admins agregan etapas" on public.work_stages for insert to authenticated
  with check (private.is_admin(event_id));
create policy "los admins editan etapas" on public.work_stages for update to authenticated
  using (private.is_admin(event_id)) with check (private.is_admin(event_id));
create policy "los admins borran etapas" on public.work_stages for delete to authenticated
  using (private.is_admin(event_id));

create policy "los miembros ven las novedades" on public.work_updates for select to authenticated
  using (private.is_member(event_id));
grant insert (event_id, body, photo_path), delete on public.work_updates to authenticated;
create policy "los admins publican novedades" on public.work_updates for insert to authenticated
  with check (private.is_admin(event_id) and created_by = (select auth.uid()));
create policy "los admins borran novedades" on public.work_updates for delete to authenticated
  using (private.is_admin(event_id));

-- Fotos: bucket privado, una carpeta por evento ------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('event-media', 'event-media', false, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create policy "los miembros ven las fotos de su evento" on storage.objects for select to authenticated
  using (bucket_id = 'event-media' and private.is_member(private.event_of_path(name)));
create policy "los miembros suben fotos a su evento" on storage.objects for insert to authenticated
  with check (bucket_id = 'event-media' and private.is_member(private.event_of_path(name)));
create policy "borran fotos su autor o un admin" on storage.objects for delete to authenticated
  using (
    bucket_id = 'event-media'
    and (owner_id = (select auth.uid())::text or private.is_admin(private.event_of_path(name)))
  );
