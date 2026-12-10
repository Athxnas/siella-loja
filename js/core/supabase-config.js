/* =========================================================
   supabase-config.js — ligação com o banco (Supabase)

   A chave abaixo é a chave PUBLISHABLE (anon) do projeto:
   ela é PÚBLICA por design e vai dentro do código do site
   mesmo — qualquer visitante pode vê-la no navegador. O
   que protege os dados são as regras de acesso (RLS) do
   banco, já criadas em supabase/schema.sql: o público só
   lê o catálogo ativo e as configurações; escrever, ver
   pedidos e ver produtos inativos é só para administradores
   (tabela public.admins).

   NUNCA coloque aqui (nem em nenhum arquivo do site) a
   chave service_role: ela ignora as regras e dá acesso
   total ao banco. Ela fica só no painel do Supabase.
   ========================================================= */
(function (global) {
  'use strict';
  const Loja = (global.Loja = global.Loja || {});
  Loja.SupabaseConfig = {
    url: 'https://xleptkrdqytivrfhkkyp.supabase.co',
    anonKey: 'sb_publishable_BudvJcv6cWj0djwvdxl0nQ_vbi55ctw',
  };
})(window);
