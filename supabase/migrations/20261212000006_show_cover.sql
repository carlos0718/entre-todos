-- La tarjeta con la foto o el video de la persona se puede apagar sin perder cuál estaba elegido.
alter table public.events add column show_cover boolean not null default true;
grant update (show_cover) on public.events to authenticated;
