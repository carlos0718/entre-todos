-- Imagen de un producto que vive en otro sitio. Se usa solo cuando ese sitio no deja guardar una copia en photo_path.
alter table public.items
  add column photo_url text constraint items_photo_url_https check (photo_url ~ '^https://\S+$' and char_length(photo_url) <= 2000),
  add constraint items_one_photo check (num_nonnulls(photo_path, photo_url) <= 1);
grant insert (photo_url), update (photo_url) on public.items to authenticated;
