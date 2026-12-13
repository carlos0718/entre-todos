-- Dibujo elegido a mano para un producto sin foto. Vacío = se elige solo por el nombre. La lista está en src/features/items/itemIcon.ts
alter table public.items add column icon text constraint items_icon_format check (icon ~ '^[a-z-]{1,30}$');
grant update (icon) on public.items to authenticated;
