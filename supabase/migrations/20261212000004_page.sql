-- Página personalizable: plantilla por temática, secciones del inicio, y fotos y videos de la persona y de la obra.

-- Categorías que suman las plantillas que no son de una casa (ver src/lib/themes.ts)
alter type public.item_room add value 'ropa';
alter type public.item_room add value 'paseo';
alter type public.item_room add value 'comida';
alter type public.item_room add value 'decoracion';
alter type public.item_room add value 'musica';
alter type public.item_room add value 'regalos';
alter type public.item_room add value 'viaje';

-- Galería ----------------------------------------------------------------------------------------------------------------

-- Una foto (photo_path), un video subido (video_path, con photo_path como carátula) o uno de YouTube
create table public.event_media (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events (id) on delete cascade,
  photo_path text,
  video_path text,
  youtube_id text check (youtube_id ~ '^[A-Za-z0-9_-]{11}$'),
  caption text check (char_length(caption) <= 120),
  created_by uuid not null default auth.uid() references public.profiles (id),
  created_at timestamptz not null default now(),
  unique (id, event_id),
  constraint event_media_not_empty check (num_nonnulls(photo_path, video_path, youtube_id) > 0),
  constraint event_media_one_video check (video_path is null or youtube_id is null),
  constraint event_media_in_event check (
    (photo_path is null or photo_path like event_id::text || '/%') and (video_path is null or video_path like event_id::text || '/%')
  )
);
create index event_media_event_idx on public.event_media (event_id, created_at);
create index event_media_created_by_idx on public.event_media (created_by);

alter table public.event_media enable row level security;
revoke all on public.event_media from anon, authenticated;
grant select, insert (event_id, photo_path, video_path, youtube_id, caption), update (caption), delete on public.event_media to authenticated;

create policy "los miembros ven la galeria" on public.event_media for select to authenticated
  using (private.is_member(event_id));
create policy "los admins suman a la galeria" on public.event_media for insert to authenticated
  with check (private.is_admin(event_id) and created_by = (select auth.uid()));
create policy "los admins editan la galeria" on public.event_media for update to authenticated
  using (private.is_admin(event_id)) with check (private.is_admin(event_id));
create policy "los admins borran de la galeria" on public.event_media for delete to authenticated
  using (private.is_admin(event_id));

-- Página del evento --------------------------------------------------------------------------------------------------------

alter table public.events
  add column theme text not null default 'casa' constraint events_theme_supported check (theme in ('casa', 'navidad', 'bebe', 'cumple', 'casamiento')),
  -- Secciones visibles del inicio, en orden
  add column sections text[] not null default '{story,items,works,pool}' constraint events_sections_supported check (sections <@ '{story,items,works,pool}'::text[] and cardinality(sections) <= 4),
  add column story_title text check (char_length(story_title) <= 60),
  add column cover_id uuid,
  -- La portada tiene que ser de la galería del mismo evento
  add constraint events_cover_fk foreign key (cover_id, id) references public.event_media (id, event_id) on delete set null (cover_id);
alter table public.events drop constraint events_description_check, add constraint events_description_check check (char_length(description) <= 1500);
create index events_cover_idx on public.events (cover_id, id);
grant update (theme, sections, story_title, cover_id) on public.events to authenticated;

-- Videos en las novedades de la obra
alter table public.work_updates
  add column video_path text,
  add column youtube_id text check (youtube_id ~ '^[A-Za-z0-9_-]{11}$'),
  add constraint work_updates_video_in_event check (video_path is null or video_path like event_id::text || '/%'),
  add constraint work_updates_one_video check (video_path is null or youtube_id is null);
grant insert (video_path, youtube_id) on public.work_updates to authenticated;

-- Videos: bucket aparte del de fotos, porque pesan mucho más y solo los suben los admins -------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('event-videos', 'event-videos', false, 52428800, array['video/mp4', 'video/quicktime', 'video/webm'])
on conflict (id) do nothing;

create policy "los miembros ven los videos de su evento" on storage.objects for select to authenticated
  using (bucket_id = 'event-videos' and private.is_member(private.event_of_path(name)));
create policy "los admins suben videos" on storage.objects for insert to authenticated
  with check (bucket_id = 'event-videos' and private.is_admin(private.event_of_path(name)));
create policy "los admins borran videos" on storage.objects for delete to authenticated
  using (bucket_id = 'event-videos' and private.is_admin(private.event_of_path(name)));

-- Crear un evento ya con su plantilla: cada temática arranca con sus propias etapas -------------------------------------------

drop function public.create_event(text, text, text, text, date, text, text, boolean, text);
create function public.create_event(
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
    when 'bebe' then array['Preparar el cuarto', 'Armar la cuna', 'Lavar la ropita', 'Tener listo el bolso']
    when 'cumple' then array['Reservar el lugar', 'Mandar las invitaciones', 'Encargar la torta', 'Decorar']
    when 'casamiento' then array['Reservar el lugar', 'Mandar las invitaciones', 'Elegir el menú', 'Preparar la música', 'Decorar']
    else array['Cerámicos', 'Pintura', 'Electricidad y luces', 'Baño y cocina', 'Limpieza final']
  end) with ordinality as stage (name, position);
  return v_event;
end;
$$;
revoke all on function public.create_event(text, text, text, text, date, text, text, boolean, text, text) from public, anon;
grant execute on function public.create_event(text, text, text, text, date, text, text, boolean, text, text) to authenticated;
