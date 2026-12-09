/* Painel > Categorias */
(function (global) {
  'use strict';
  const { U, Icons, Repo, Admin } = global.Loja;
  const { esc, qs, on, toast } = U;

  function openForm(cat, existingNames, done) {
    const m = U.openModal({
      title: cat ? 'Editar categoria' : 'Nova categoria', size: 'sm',
      body: `<form id="cat-form" class="stack" novalidate>
        <div class="field" data-f="name"><label for="cat-name">Nome da categoria <span class="req">*</span></label>
          <input id="cat-name" name="name" type="text" maxlength="40" value="${esc(cat ? cat.name : '')}" placeholder="Ex.: Vestidos"><p class="error-msg" hidden></p></div>
      </form>`,
      footer: `<button type="button" class="btn btn--ghost" data-close>Cancelar</button>
               <button type="submit" form="cat-form" class="btn btn--primary">Salvar categoria</button>`,
    });
    const form = qs('#cat-form', m.el);
    const err = (msg) => { const f = qs('[data-f=name]', form); f.classList.toggle('has-error', !!msg); const e = qs('.error-msg', f); e.hidden = !msg; e.textContent = msg || ''; };
    form.addEventListener('input', () => err(''));
    form.addEventListener('submit', async (ev) => {
      ev.preventDefault();
      const name = form.name.value.trim();
      if (!name) return err('Informe o nome da categoria.');
      const clash = existingNames.some((n) => n.toLowerCase() === name.toLowerCase() && (!cat || n.toLowerCase() !== cat.name.toLowerCase()));
      if (clash) return err('Já existe uma categoria com esse nome.');
      try {
        await Repo.categories.save({ id: cat && cat.id, name });
        m.close();
        toast(cat ? 'Categoria atualizada.' : 'Categoria criada.');
        Admin.refresh();
      } catch (e) { Admin.fail(e); }
    });
  }

  Admin.register('categorias', {
    title: 'Categorias', icon: 'tag',
    async render() {
      const [cats, products] = await Promise.all([Repo.categories.list(), Repo.products.list()]);
      const count = (id) => products.filter((p) => p.categoryId === id).length;
      const html = `
        <section class="panel">
          ${cats.length ? `<div class="table-wrap"><table class="table">
            <thead><tr><th>Categoria</th><th class="num">Produtos</th><th></th></tr></thead>
            <tbody>${cats.map((c) => `
              <tr data-id="${esc(c.id)}"><td><b>${esc(c.name)}</b></td><td class="num">${count(c.id)}</td>
              <td class="actions">
                <button type="button" class="icon-btn icon-btn--sm" data-edit aria-label="Editar ${esc(c.name)}" title="Editar">${Icons.edit}</button>
                <button type="button" class="icon-btn icon-btn--sm icon-btn--danger" data-del aria-label="Excluir ${esc(c.name)}" title="Excluir">${Icons.trash}</button>
              </td></tr>`).join('')}</tbody></table></div>`
            : `<div class="empty-block"><h2>Nenhuma categoria</h2><p class="muted">Crie categorias para organizar os produtos e liberar o filtro na loja.</p><button type="button" class="btn btn--primary" data-new>Nova categoria</button></div>`}
        </section>`;
      return { html, actions: `<button type="button" class="btn btn--primary" data-new>${Icons.plus}Nova categoria</button>`, ctx: { cats, products } };
    },
    mount(root, ctx) {
      const names = ctx.cats.map((c) => c.name);
      const open = (cat) => openForm(cat, names);
      const topNew = qs('#page-actions [data-new]');
      if (topNew) topNew.onclick = () => open(null);
      on(root, 'click', '[data-new]', () => open(null));
      on(root, 'click', '[data-edit]', (ev, b) => open(ctx.cats.find((c) => c.id === b.closest('tr').dataset.id)));
      on(root, 'click', '[data-del]', async (ev, b) => {
        const cat = ctx.cats.find((c) => c.id === b.closest('tr').dataset.id);
        const n = ctx.products.filter((p) => p.categoryId === cat.id).length;
        const ok = await U.confirmDialog({
          title: 'Excluir categoria', danger: true, confirmLabel: 'Excluir categoria',
          message: n
            ? `Excluir "${cat.name}"? Os ${n} produto${n > 1 ? 's' : ''} dessa categoria não serão apagados, mas ficarão sem categoria até você escolher outra.`
            : `Excluir a categoria "${cat.name}"? Esta ação não pode ser desfeita.`,
        });
        if (!ok) return;
        try {
          for (const p of ctx.products.filter((x) => x.categoryId === cat.id)) await Repo.products.save(Object.assign({}, p, { categoryId: '' }));
          await Repo.categories.remove(cat.id);
          toast('Categoria excluída.');
          Admin.refresh();
        } catch (e) { Admin.fail(e); }
      });
    },
  });
})(window);
