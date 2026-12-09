-- =====================================================================
-- Esquema para migrar a loja para o Supabase.
-- ATENÇÃO: este arquivo NÃO é usado pelo sistema atual e NÃO foi testado
-- contra um projeto Supabase real. Revise antes de rodar no SQL Editor.
-- Ele espelha os dados que hoje ficam no localStorage (veja js/core/storage.js).
-- =====================================================================

-- Quem pode administrar (usuários criados em Authentication > Users)
create table if not exists public.admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;

create table if not exists public.categories (
  id text primary key,
  name text not null
);

create table if not exists public.products (
  id text primary key,
  name text not null,
  description text not null default '',
  price numeric(10,2) not null check (price > 0),
  promo_price numeric(10,2) check (promo_price is null or (promo_price > 0 and promo_price < price)),
  category_id text references public.categories(id) on delete set null,
  images text[] not null default '{}',          -- URLs do Supabase Storage
  sizes text[] not null default '{}',
  colors jsonb not null default '[]',            -- [{ "name": "Preto", "hex": "#1b1d20" }]
  stock integer not null default 0 check (stock >= 0),
  active boolean not null default true,
  featured boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.orders (
  id text primary key,
  number bigint generated always as identity,
  customer jsonb not null,                       -- { name, phone, city, address, notes }
  items jsonb not null,                          -- [{ productId, name, size, color, qty, unitPrice }]
  total numeric(10,2) not null,
  status text not null default 'aguardando'
    check (status in ('aguardando','confirmado','preparacao','pronto','enviado','concluido','cancelado')),
  source text not null default 'manual',
  internal_notes text not null default '',
  stock_deducted boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Configurações da loja: uma única linha. Só dados públicos (nada de senhas/chaves).
create table if not exists public.settings (
  id integer primary key default 1 check (id = 1),
  data jsonb not null default '{}'
);

-- ---------------------------------------------------------------------
-- Segurança por linha (RLS): o público só LÊ o catálogo ativo.
-- Escrever, ver pedidos e ver produtos inativos: só administradores.
-- ---------------------------------------------------------------------
alter table public.admins     enable row level security;
alter table public.categories enable row level security;
alter table public.products   enable row level security;
alter table public.orders     enable row level security;
alter table public.settings   enable row level security;

create policy "público lê categorias" on public.categories for select using (true);
create policy "público lê produtos ativos" on public.products for select using (active or public.is_admin());
create policy "público lê configurações" on public.settings for select using (true);

create policy "admin gerencia categorias" on public.categories for all using (public.is_admin()) with check (public.is_admin());
create policy "admin gerencia produtos"   on public.products   for all using (public.is_admin()) with check (public.is_admin());
create policy "admin gerencia pedidos"    on public.orders     for all using (public.is_admin()) with check (public.is_admin());
create policy "admin gerencia configurações" on public.settings for all using (public.is_admin()) with check (public.is_admin());
-- A tabela admins não tem policy: ninguém lê pelo navegador. Inclua-se pelo SQL Editor:
--   insert into public.admins (user_id) values ('<UUID do seu usuário>');

-- ---------------------------------------------------------------------
-- Fotos: crie no painel do Supabase um bucket PÚBLICO chamado "produtos"
-- (leitura pública; upload só para administradores):
-- ---------------------------------------------------------------------
-- create policy "admin envia fotos" on storage.objects for insert
--   with check (bucket_id = 'produtos' and public.is_admin());
-- create policy "admin remove fotos" on storage.objects for delete
--   using (bucket_id = 'produtos' and public.is_admin());
