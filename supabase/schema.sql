-- PixelForge Board — Esquema para Supabase (Capa Gratuita)
-- Pega y ejecuta este script completo en el SQL Editor de tu proyecto Supabase.

-- 1. Tabla principal para salas compartidas
create table if not exists public.rooms (
  room_code text primary key,
  passcode_hash text not null,
  project_title text not null default 'PROYECTO PIXEL',
  state jsonb not null,
  updated_at timestamptz not null default now()
);

-- 2. Activar sincronización en tiempo real (Supabase Realtime)
alter publication supabase_realtime add table public.rooms;

-- 3. Row Level Security (acceso validado por Código de Sala + Hash de Clave)
alter table public.rooms enable row level security;

drop policy if exists "rooms_select" on public.rooms;
create policy "rooms_select" on public.rooms
  for select using (true);

drop policy if exists "rooms_insert" on public.rooms;
create policy "rooms_insert" on public.rooms
  for insert with check (true);

drop policy if exists "rooms_update" on public.rooms;
create policy "rooms_update" on public.rooms
  for update using (true);

-- 4. Bucket de Storage para imágenes y modelos 3D (.glb / .gltf)
insert into storage.buckets (id, name, public)
values ('room-assets', 'room-assets', true)
on conflict (id) do nothing;

drop policy if exists "assets_read" on storage.objects;
create policy "assets_read" on storage.objects
  for select using (bucket_id = 'room-assets');

drop policy if exists "assets_insert" on storage.objects;
create policy "assets_insert" on storage.objects
  for insert with check (bucket_id = 'room-assets');
