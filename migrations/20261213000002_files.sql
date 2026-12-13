-- Fotos y videos: el archivo vive en S3 y acá se anota quién puede verlo. La función functions/files consulta
-- esta tabla con la sesión de la persona y solo firma el link si la base se lo permite.
create table public.files (
  path text primary key,
  event_id uuid not null references public.events (id) on delete cascade,
  kind text not null check (kind in ('photo', 'video')),
  created_by text not null default auth.uid() references public.profiles (id),
  created_at timestamptz not null default now(),
  constraint files_in_event check (private.event_of_path(path) = event_id and path ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.(jpg|mp4|mov|webm)$'),
  constraint files_kind_matches check ((kind = 'photo') = (path like '%.jpg'))
);
create index files_event_idx on public.files (event_id);
create index files_created_by_idx on public.files (created_by);

alter table public.files enable row level security;
revoke all on public.files from anon, authenticated;
grant select, insert (path, event_id, kind), delete on public.files to authenticated;

create policy "los miembros ven los archivos de su evento" on public.files for select to authenticated
  using (private.is_member(event_id));
create policy "los miembros suben fotos y los admins videos" on public.files for insert to authenticated
  with check (created_by = (select auth.uid()) and case kind when 'photo' then private.is_member(event_id) else private.is_admin(event_id) end);
create policy "borran archivos su autor o un admin" on public.files for delete to authenticated
  using ((created_by = (select auth.uid()) and private.is_member(event_id)) or private.is_admin(event_id));
