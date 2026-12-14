-- Productos que quien organiza marca como importantes: salen antes en la cuadrícula de la portada.
-- No se puede fijar al insertar (quien sugiere no decide la portada); solo al editar, que es cosa de admins.
alter table public.items add column important boolean not null default false;
grant update (important) on public.items to authenticated;
