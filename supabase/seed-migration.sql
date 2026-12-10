-- =====================================================================
-- Migração inicial da loja para o Supabase.
-- Rode no SQL Editor do Supabase (projeto Banco de dados).
-- Gera DO a partir de js/core/seed.js (versão 2026-12-08-07), já conferido
-- contra o backup do painel (backup-loja-2026-12-08__1.json).
-- É idempotente (ON CONFLICT): pode rodar de novo sem duplicar nada.
-- NÃO migra pedidos: o pedido nº 1 do backup era só um teste no
-- navegador do lojista e fica lá. Pedidos e dados de cliente nunca
-- vão para o repositório.
-- Depois de rodar, a loja passa a ler o catálogo do banco (o painel
-- já mostra o aviso de migração até lá).
-- =====================================================================

-- Configurações da loja (linha única id=1)
insert into public.settings (id, data) values (1, '{"storeName":"Siella","tagline":"Semijoias | Acessórios","description":"A Siella é uma loja de semijoias e acessórios que acredita no poder dos detalhes. Trabalhamos com uma curadoria de peças selecionadas para realçar sua essência, valorizar seu estilo e tornar cada momento ainda mais especial. Estamos em Diamantino - MT, realizamos envios para todo o Brasil e atendemos pelo WhatsApp. Acompanhe nossas lives semanais e descubra novidades!","logo":"img/logo-siella.jpg","banner":"img/banner.jpg","heroTitle":"Semijoias e acessórios para realçar a sua essência","heroText":"Descubra semijoias e acessórios escolhidos para valorizar sua beleza e elevar seu estilo. Encontre peças especiais para todos os momentos. Faça seu pedido pelo WhatsApp!","heroCta":"Conheça nossas peças","colors":{"primary":"#6e1631","highlight":"#b08d3c","background":"#faf8f5","ink":"#16110f"},"fontPair":"editorial","titleEffect":"italic","whatsapp":"65984190364","instagram":"@sielladesign","email":"","phone":"","address":"","hours":"","lowStockThreshold":5}'::jsonb)
  on conflict (id) do update set data = excluded.data;

-- Categorias
insert into public.categories (id, name) values ('cat_acessorios', 'Acessórios')
  on conflict (id) do update set name = excluded.name;

-- Produtos (7 acessórios ativos)
insert into public.products (id, name, description, price, promo_price, category_id, images, sizes, colors, stock, active, featured, created_at, updated_at) values (
  'prod_seed_1', 'Conjunto Colar e Brincos Pedra Rosa Oval', 'pedra rosa com cristais, acabamento prateado', 235, NULL, 'cat_acessorios',
  ARRAY['img/produtos/conjunto-rosa.jpg'], ARRAY['Único'], '[{"name":"Rosa","hex":"#e08aa8"},{"name":"Verde","hex":"#3f6b4a"},{"name":"Azul marinho","hex":"#1f2f4d"},{"name":"Branco","hex":"#f3f3ef"}]'::jsonb, 50, true, false,
  now() - interval '1 hours', now() - interval '1 hours'
) on conflict (id) do update set
  name = excluded.name, description = excluded.description, price = excluded.price,
  promo_price = excluded.promo_price, category_id = excluded.category_id,
  images = excluded.images, sizes = excluded.sizes, colors = excluded.colors,
  stock = excluded.stock, active = excluded.active, featured = excluded.featured,
  updated_at = excluded.updated_at;
insert into public.products (id, name, description, price, promo_price, category_id, images, sizes, colors, stock, active, featured, created_at, updated_at) values (
  'prod_seed_2', 'Brinco Gota Cristal Cascata', 'gotas transparentes em cascata', 150, 80, 'cat_acessorios',
  ARRAY['img/produtos/brinco-gota.jpg'], ARRAY['Único'], '[{"name":"Cinza","hex":"#a3a8ae"},{"name":"Vermelho","hex":"#c62828"},{"name":"Rosa","hex":"#e08aa8"}]'::jsonb, 32, true, false,
  now() - interval '2 hours', now() - interval '2 hours'
) on conflict (id) do update set
  name = excluded.name, description = excluded.description, price = excluded.price,
  promo_price = excluded.promo_price, category_id = excluded.category_id,
  images = excluded.images, sizes = excluded.sizes, colors = excluded.colors,
  stock = excluded.stock, active = excluded.active, featured = excluded.featured,
  updated_at = excluded.updated_at;
insert into public.products (id, name, description, price, promo_price, category_id, images, sizes, colors, stock, active, featured, created_at, updated_at) values (
  'prod_seed_3', 'Presilha Banana Creme Bianca', 'tom creme perolado com detalhe dourado', 125, 84.99, 'cat_acessorios',
  ARRAY['img/produtos/presilha-banana.jpg'], ARRAY['Único'], '[{"name":"Bege","hex":"#cdb99a"},{"name":"Azul marinho","hex":"#1f2f4d"},{"name":"Rosa","hex":"#e08aa8"}]'::jsonb, 4, true, false,
  now() - interval '3 hours', now() - interval '3 hours'
) on conflict (id) do update set
  name = excluded.name, description = excluded.description, price = excluded.price,
  promo_price = excluded.promo_price, category_id = excluded.category_id,
  images = excluded.images, sizes = excluded.sizes, colors = excluded.colors,
  stock = excluded.stock, active = excluded.active, featured = excluded.featured,
  updated_at = excluded.updated_at;
insert into public.products (id, name, description, price, promo_price, category_id, images, sizes, colors, stock, active, featured, created_at, updated_at) values (
  'prod_seed_4', 'Conjunto Colar e Brincos Ponto de Luz Grafite Siella', 'pedra grafite, prateado', 180, NULL, 'cat_acessorios',
  ARRAY['img/produtos/conjunto-grafite.jpg'], ARRAY['Único'], '[{"name":"Cinza","hex":"#a3a8ae"},{"name":"Bege","hex":"#cdb99a"}]'::jsonb, 32, true, false,
  now() - interval '4 hours', now() - interval '4 hours'
) on conflict (id) do update set
  name = excluded.name, description = excluded.description, price = excluded.price,
  promo_price = excluded.promo_price, category_id = excluded.category_id,
  images = excluded.images, sizes = excluded.sizes, colors = excluded.colors,
  stock = excluded.stock, active = excluded.active, featured = excluded.featured,
  updated_at = excluded.updated_at;
insert into public.products (id, name, description, price, promo_price, category_id, images, sizes, colors, stock, active, featured, created_at, updated_at) values (
  'prod_seed_5', 'Bracelete Cruzado Pedra Retangular', 'prata e dourado, pedra retangular ao centro', 185, NULL, 'cat_acessorios',
  ARRAY['img/produtos/pulseira-riviera.jpg'], ARRAY['Único'], '[{"name":"Preto","hex":"#1b1d20"},{"name":"Branco","hex":"#f3f3ef"},{"name":"Cinza","hex":"#a3a8ae"},{"name":"Bege","hex":"#cdb99a"},{"name":"Vermelho","hex":"#c62828"}]'::jsonb, 30, true, false,
  now() - interval '5 hours', now() - interval '5 hours'
) on conflict (id) do update set
  name = excluded.name, description = excluded.description, price = excluded.price,
  promo_price = excluded.promo_price, category_id = excluded.category_id,
  images = excluded.images, sizes = excluded.sizes, colors = excluded.colors,
  stock = excluded.stock, active = excluded.active, featured = excluded.featured,
  updated_at = excluded.updated_at;
insert into public.products (id, name, description, price, promo_price, category_id, images, sizes, colors, stock, active, featured, created_at, updated_at) values (
  'prod_seed_6', 'Anel Solitário Pedra Colorida', 'roxo, verde, rosa, amarelo, azul-turquesa e âmbar', 250, 180, 'cat_acessorios',
  ARRAY['img/produtos/anel-colorido.jpg'], ARRAY['Único'], '[{"name":"Branco","hex":"#f3f3ef"},{"name":"Cinza","hex":"#a3a8ae"},{"name":"Bege","hex":"#cdb99a"},{"name":"Azul","hex":"#2c4bd6"},{"name":"Vermelho","hex":"#c62828"},{"name":"Rosa","hex":"#e08aa8"}]'::jsonb, 52, true, false,
  now() - interval '6 hours', now() - interval '6 hours'
) on conflict (id) do update set
  name = excluded.name, description = excluded.description, price = excluded.price,
  promo_price = excluded.promo_price, category_id = excluded.category_id,
  images = excluded.images, sizes = excluded.sizes, colors = excluded.colors,
  stock = excluded.stock, active = excluded.active, featured = excluded.featured,
  updated_at = excluded.updated_at;
insert into public.products (id, name, description, price, promo_price, category_id, images, sizes, colors, stock, active, featured, created_at, updated_at) values (
  'prod_seed_7', 'Conjunto Colar e Brincos Flor Cristal Siella', 'flor de 4 pétalas, cristal ou verde-limão', 180, NULL, 'cat_acessorios',
  ARRAY['img/produtos/conjunto-flor.jpg'], ARRAY['Único'], '[{"name":"Cinza","hex":"#a3a8ae"},{"name":"Verde","hex":"#3f6b4a"}]'::jsonb, 31, true, false,
  now() - interval '7 hours', now() - interval '7 hours'
) on conflict (id) do update set
  name = excluded.name, description = excluded.description, price = excluded.price,
  promo_price = excluded.promo_price, category_id = excluded.category_id,
  images = excluded.images, sizes = excluded.sizes, colors = excluded.colors,
  stock = excluded.stock, active = excluded.active, featured = excluded.featured,
  updated_at = excluded.updated_at;

-- Metadados do sistema
insert into public.meta (key, value) values ('initialized', 'true'::jsonb)
  on conflict (key) do update set value = excluded.value;
insert into public.meta (key, value) values ('seedVersion', '"2026-12-08-07"'::jsonb)
  on conflict (key) do update set value = excluded.value;
insert into public.meta (key, value) values ('orderSeq', '0'::jsonb)
  on conflict (key) do update set value = excluded.value;
