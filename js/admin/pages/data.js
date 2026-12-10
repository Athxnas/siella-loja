/* Painel > Dados e segurança (backup, restauração, senha) */
(function (global) {
  'use strict';
  const { U, Icons, Repo, Auth, Admin } = global.Loja;
  const { esc, qs, on, toast } = U;

  const kb = (bytes) => (bytes >= 1048576 ? (bytes / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(bytes / 1024)) + ' KB');

  function changePassword() {
    const m = U.openModal({
      title: 'Alterar senha do painel', size: 'sm',
      body: `<form id="pw-form" class="stack" novalidate>
        <div class="field" data-f="n1"><label for="pw-n1">Nova senha</label><input id="pw-n1" name="n1" type="password" autocomplete="new-password"><p class="error-msg" hidden></p></div>
        <div class="field" data-f="n2"><label for="pw-n2">Repita a nova senha</label><input id="pw-n2" name="n2" type="password" autocomplete="new-password"><p class="error-msg" hidden></p></div>
      </form>`,
      footer: '<button type="button" class="btn btn--ghost" data-close>Cancelar</button><button type="submit" form="pw-form" class="btn btn--primary">Alterar senha</button>',
    });
    const form = qs('#pw-form', m.el);
    const err = (n, msg) => { const f = qs(`[data-f="${n}"]`, form); f.classList.toggle('has-error', !!msg); const e = qs('.error-msg', f); e.hidden = !msg; e.textContent = msg || ''; };
    form.addEventListener('submit', async (ev) => {
      ev.preventDefault();
      ['n1', 'n2'].forEach((n) => err(n, ''));
      try {
        if (form.n1.value.length < 8) return err('n1', 'Use pelo menos 8 caracteres.');
        if (form.n1.value !== form.n2.value) return err('n2', 'As senhas não são iguais.');
        await Auth.changePassword(form.n1.value);
        m.close(); toast('Senha alterada.');
      } catch (e) { Admin.fail(e); }
    });
  }

  Admin.register('dados', {
    title: 'Dados e segurança', icon: 'database',
    async render() {
      const [products, orders, cats] = await Promise.all([Repo.products.list(), Repo.orders.list(), Repo.categories.list()]);
      const used = Repo.adapter.usage ? Repo.adapter.usage() : 0;
      const inSupabase = Loja.Supabase && Loja.Supabase.mode === 'supabase';
      const dbEmpty = inSupabase && Loja.Supabase.dbEmpty;
      const notice = inSupabase
        ? `<div class="notice notice--info"><b>Os dados desta loja ficam no banco de dados (Supabase) e valem para todos os visitantes.</b> O que você mudar aqui no painel aparece no site na hora, sem precisar exportar backup nem sincronizar nada. Exporte um backup de vez em quando por segurança.</div>`
        : `<div class="notice notice--warn"><b>Os dados desta loja ficam neste navegador.</b> Se você limpar os dados do navegador ou trocar de computador, eles somem. Exporte um backup com frequência e guarde o arquivo em local seguro.<br><br><b>Como o site se atualiza:</b> quando sai uma versão nova do site, os navegadores passam a usá-la sozinhos na próxima visita (produtos, preços, banner e cores novos aparecem sem você fazer nada). Mas o que você cadastrar ou mudar aqui no painel <b>não</b> vai para o site sozinho: para isso, exporte o backup aqui e envie para sincronizar no git antes de pedir a atualização. <b>Se você mudar algo no painel e depois sair uma atualização sem o backup, a atualização substitui pelo que está no git e a sua mudança se perde.</b> Por isso, exporte o backup sempre que mudar algo no painel.</div>`;
      const migration = dbEmpty
        ? `<div class="notice notice--warn"><b>O banco de dados está vazio.</b> Rode o arquivo <code>supabase/seed-migration.sql</code> no SQL Editor do Supabase para migrar os produtos e as configurações da loja. Até lá, a loja mostra o catálogo padrão para os visitantes.</div>`
        : '';
      const subtitle = inSupabase
        ? `${products.length} produtos · ${cats.length} categorias · ${orders.length} pedidos · dados no banco Supabase`
        : `${products.length} produtos · ${cats.length} categorias · ${orders.length} pedidos · ${kb(used)} em uso (limite do navegador: cerca de 5 MB)`;
      const html = `
        ${notice}
        ${migration}
        <section class="panel"><div class="panel__head"><h2 class="panel__title">Backup</h2><span class="muted small">${subtitle}</span></div>
          <div class="panel__body data-actions">
            <div class="item"><p><b>Exportar backup</b><span class="muted">Baixa um arquivo com produtos, categorias, pedidos e configurações. Não inclui a senha.</span></p><button type="button" class="btn btn--primary" data-export>${Icons.download}Exportar backup</button></div>
            <div class="item"><p><b>Restaurar backup</b><span class="muted">Substitui os dados atuais pelos de um arquivo exportado antes.</span></p>
              <label class="btn btn--ghost">${Icons.upload}Escolher arquivo<input type="file" accept="application/json,.json" data-import hidden></label></div>
          </div></section>
        <section class="panel"><div class="panel__head"><h2 class="panel__title">Acesso</h2></div>
          <div class="panel__body data-actions">
            <div class="item"><p><b>Alterar senha do painel</b><span class="muted">A senha é a do seu usuário administrador no Supabase. Se esquecer, use "Esqueci a senha" na tela de login.</span></p><button type="button" class="btn btn--ghost" data-pw>Alterar senha</button></div>
          </div></section>
        <section class="panel danger-zone"><div class="panel__head"><h2 class="panel__title">Começar do zero</h2></div>
          <div class="panel__body data-actions">
            <div class="item"><p><b>Apagar produtos, categorias e pedidos</b><span class="muted">Deixa a loja vazia para você cadastrar os seus produtos. As configurações (nome, cores, WhatsApp) continuam.</span></p><button type="button" class="btn btn--danger-ghost" data-clear>Apagar catálogo e pedidos</button></div>
            <div class="item"><p><b>Restaurar produtos de exemplo</b><span class="muted">Troca tudo pelos produtos de demonstração e apaga os pedidos.</span></p><button type="button" class="btn btn--danger-ghost" data-sample>Restaurar exemplos</button></div>
          </div></section>`;
      return { html };
    },
    mount(root) {
      on(root, 'click', '[data-export]', async () => {
        try {
          const data = await Repo.data.exportAll();
          const d = new Date();
          U.download(`backup-loja-${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}.json`, JSON.stringify(data));
          toast('Backup exportado.');
        } catch (e) { Admin.fail(e); }
      });
      root.addEventListener('change', async (ev) => {
        const f = ev.target.closest('[data-import]');
        if (!f || !f.files[0]) return;
        const file = f.files[0]; f.value = '';
        let data;
        try { data = JSON.parse(await file.text()); } catch (e) { toast('Este arquivo não é um backup válido.', 'error'); return; }
        const ok = await U.confirmDialog({
          title: 'Restaurar backup', danger: true, confirmLabel: 'Substituir dados',
          message: `Os dados atuais serão substituídos pelos do arquivo (${(data.products || []).length} produtos, ${(data.orders || []).length} pedidos). Exporte um backup antes se quiser guardar o que existe agora.`,
        });
        if (!ok) return;
        try { await Repo.data.importAll(data); await Admin.loadSettings(); toast('Backup restaurado.'); Admin.refresh(); } catch (e) { Admin.fail(e); }
      });
      on(root, 'click', '[data-pw]', changePassword);
      on(root, 'click', '[data-clear]', async () => {
        const ok = await U.confirmDialog({ title: 'Apagar catálogo e pedidos', danger: true, confirmLabel: 'Apagar tudo', message: 'Todos os produtos, categorias e pedidos serão apagados. Esta ação não pode ser desfeita. Exporte um backup antes se precisar.' });
        if (!ok) return;
        try { await Repo.data.clearCatalogAndOrders(); toast('Catálogo e pedidos apagados.'); Admin.refresh(); } catch (e) { Admin.fail(e); }
      });
      on(root, 'click', '[data-sample]', async () => {
        const ok = await U.confirmDialog({ title: 'Restaurar exemplos', danger: true, confirmLabel: 'Restaurar exemplos', message: 'Produtos, categorias, pedidos e as configurações da loja voltam ao modelo de demonstração. Esta ação não pode ser desfeita.' });
        if (!ok) return;
        try { await Repo.data.resetToSample(); await Admin.loadSettings(); toast('Exemplos restaurados.'); Admin.refresh(); } catch (e) { Admin.fail(e); }
      });
    },
  });
})(window);
