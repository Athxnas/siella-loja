-- settings-sync.sql — sincroniza as CONFIGURAÇÕES do site no banco Supabase.
-- Gerado a partir de js/core/seed.js (DEFAULT_SETTINGS, versão 2026-12-09-02).
-- COMO USAR: no Supabase, SQL Editor -> New query -> cole este arquivo -> Run.
-- O que faz: substitui a linha de settings (id=1) pelas configurações novas do
-- seed (paleta #6e1631/#b08d3c/#faf8f5, par de fontes Editorial, novo heroTitle)
-- e marca a meta seedVersion como 2026-12-09-02. NÃO toca em produtos, pedidos,
-- categorias nem na tabela de admins. É idempotente: pode rodar de novo sem
-- duplicar nada. Depois de rodar, recarregue o site: a nova identidade aparece
-- na hora (o banco é a verdade do catálogo e das configurações).
-- ATENÇÃO: se você mudou alguma configuração direto no painel depois desta
-- versão, este SQL vai substituí-la pela do seed. Confira o painel antes.

insert into public.settings (id, data)
values (1, '{"storeName":"Siella","tagline":"Semijoias | Acessórios","description":"A Siella é uma loja de semijoias e acessórios que acredita no poder dos detalhes. Trabalhamos com uma curadoria de peças selecionadas para realçar sua essência, valorizar seu estilo e tornar cada momento ainda mais especial. Estamos em Diamantino - MT, realizamos envios para todo o Brasil e atendemos pelo WhatsApp. Acompanhe nossas lives semanais e descubra novidades!","logo":"img/logo-siella.jpg","banner":"img/banner.jpg","heroTitle":"Semijoias e acessórios para realçar a sua essência","heroText":"Descubra semijoias e acessórios escolhidos para valorizar sua beleza e elevar seu estilo. Encontre peças especiais para todos os momentos. Faça seu pedido pelo WhatsApp!","heroCta":"Conheça nossas peças","colors":{"primary":"#6e1631","highlight":"#b08d3c","background":"#faf8f5","ink":"#16110f"},"fontPair":"editorial","titleEffect":"italic","whatsapp":"65984190364","instagram":"@sielladesign","email":"","phone":"","address":"","hours":"","lowStockThreshold":5}'::jsonb)
on conflict (id) do update set data = excluded.data;

insert into public.meta (key, value)
values ('seedVersion', '"2026-12-09-02"'::jsonb)
on conflict (key) do update set value = excluded.value;
