-- =====================================================================
-- Políticas do Storage — rode DEPOIS de criar o bucket PÚBLICO "produtos"
-- no painel do Supabase (Storage > New bucket > nome "produtos", Public).
-- Upload e remoção de fotos: só administradores (tabela public.admins).
-- Leitura pública: o próprio bucket público já permite.
-- =====================================================================

create policy "admin envia fotos" on storage.objects for insert
  with check (bucket_id = 'produtos' and public.is_admin());

create policy "admin remove fotos" on storage.objects for delete
  using (bucket_id = 'produtos' and public.is_admin());
