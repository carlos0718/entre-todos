-- Sección nueva del inicio: lo que ya se consiguió. En los eventos que existen queda después de «Lo que falta».
alter table public.events drop constraint events_sections_supported;
alter table public.events
  add constraint events_sections_supported check (sections <@ '{story,items,done,works,pool}'::text[] and cardinality(sections) <= 5),
  alter column sections set default '{story,items,done,works,pool}';
update public.events
  set sections = sections[:array_position(sections, 'items')] || 'done'::text || sections[array_position(sections, 'items') + 1:]
  where 'items' = any (sections) and not 'done' = any (sections);
