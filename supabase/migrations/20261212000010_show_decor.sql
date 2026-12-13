-- Adornos de la plantilla (guirnalda, bordes y lluvia del inicio): vienen prendidos y se pueden apagar.
alter table public.events add column show_decor boolean not null default true;
grant update (show_decor) on public.events to authenticated;
