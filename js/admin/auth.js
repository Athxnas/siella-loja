/* =========================================================
   auth.js — acesso ao painel (VERSÃO SUPABASE)

   O login é feito com o e-mail e a senha do usuário
   administrador criado em Authentication no Supabase, e
   a sessão fica guardada pelo próprio supabase-js. Só
   entra quem está na tabela public.admins (confirmado
   com a função is_admin() do banco). As regras de
   acesso ficam por conta do RLS — a senha local antiga
   (loja:auth, guardada no navegador) NÃO vale mais.

   Se o Supabase estiver fora do ar, o painel mostra
   erro (a loja continua funcionando no modo local
   para os visitantes).
   ========================================================= */
(function (global) {
  'use strict';
  const Loja = (global.Loja = global.Loja || {});
  const SESSION_FLAG = 'loja:session';

  function client() {
    return (Loja.Supabase && Loja.Supabase.client) || null;
  }

  const Auth = {
    /** Sessão marcada localmente (a validade real é conferida em refresh()). */
    isLoggedIn() {
      try { return sessionStorage.getItem(SESSION_FLAG) === '1'; } catch (e) { return false; }
    },

    /** Valida/renova a sessão com o Supabase. Chamar no boot do painel. */
    async refresh() {
      const sb = client();
      if (!sb) return false;
      try {
        const { data } = await sb.auth.getSession();
        const ok = !!(data && data.session);
        try { sessionStorage.setItem(SESSION_FLAG, ok ? '1' : '0'); } catch (e) { /* ok */ }
        return ok;
      } catch (e) {
        return false;
      }
    },

    async currentUser() {
      const sb = client();
      if (!sb) return null;
      try {
        const { data } = await sb.auth.getUser();
        return data && data.user ? { id: data.user.id, email: data.user.email } : null;
      } catch (e) {
        return null;
      }
    },

    /** Retorna { ok } — ok false com notAdmin quando o usuário
        existe mas não está na tabela de administradores. */
    async login(email, password) {
      const sb = client();
      if (!sb) throw new Error('Não foi possível conectar ao banco de dados. Verifique a conexão e recarregue a página.');
      const { error } = await sb.auth.signInWithPassword({ email, password });
      if (error) return { ok: false };
      const { data, error: rpcErr } = await sb.rpc('is_admin');
      if (rpcErr || !data) {
        try { await sb.auth.signOut(); } catch (e) { /* ok */ }
        try { sessionStorage.setItem(SESSION_FLAG, '0'); } catch (e) { /* ok */ }
        return { ok: false, notAdmin: true };
      }
      try { sessionStorage.setItem(SESSION_FLAG, '1'); } catch (e) { /* ok */ }
      return { ok: true };
    },

    async logout() {
      const sb = client();
      try { if (sb) await sb.auth.signOut(); } catch (e) { /* ok */ }
      try { sessionStorage.removeItem(SESSION_FLAG); } catch (e) { /* ok */ }
    },

    /** Altera a senha do usuário logado. */
    async changePassword(newPassword) {
      const sb = client();
      if (!sb) throw new Error('Não foi possível conectar ao banco de dados.');
      const { error } = await sb.auth.updateUser({ password: newPassword });
      if (error) throw new Error('Não foi possível alterar a senha: ' + (error.message || 'tente de novo.'));
    },

    /** Envia o e-mail de redefinição de senha (volta para admin.html). */
    async sendResetEmail(email) {
      const sb = client();
      if (!sb) throw new Error('Não foi possível conectar ao banco de dados.');
      const redirectTo = global.location.origin + global.location.pathname.replace(/[^/]*$/, 'admin.html');
      const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo });
      if (error) throw new Error('Não foi possível enviar o e-mail: ' + (error.message || 'tente de novo.'));
    },

    /* Compatibilidade com o código antigo: a senha local não
       existe mais — estes métodos só estão aqui para não
       quebrar chamadas antigas com erro estranho. */
    hasPassword() { return true; },
    async verify() { return false; },
    async setPassword() { throw new Error('A senha do painel agora é a do seu usuário no Supabase. Use "Esqueci a senha" na tela de login.'); },
    resetPassword() { /* a senha local não existe mais; use o e-mail de redefinição */ },
  };

  Loja.Auth = Auth;
})(window);
