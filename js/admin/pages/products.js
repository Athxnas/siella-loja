/* Painel > Produtos (lista, estoque rápido e formulário completo) */
(function (global) {
  'use strict';
  const { U, Icons, Repo, Domain, Img, Admin } = global.Loja;
  const { esc, qs, qsa, on, toast, fmtBRL, parseMoney, moneyInputValue } = U;

  const SIZE_PRESETS = [
    { label: 'P M G GG', sizes: ['P', 'M', 'G', 'GG'] },
    { label: 'PP ao XG', sizes: ['PP', 'P', 'M', 'G', 'GG', 'XG'] },
    { label: '38 ao 46', sizes: ['38', '40', '42', '44', '46'] },
    { label: 'Único', sizes: ['Único'] },
  ];
  const COLOR_PRESETS = [
    { name: 'Preto', hex: '#1b1d20' }, { name: 'Branco', hex: '#f3f3ef' }, { name: 'Cinza', hex: '#a3a8ae' },
    { name: 'Bege', hex: '#cdb99a' }, { name: 'Azul marinho', hex: '#1f2f4d' }, { name: 'Azul', hex: '#2c4bd6' },
    { name: 'Vermelho', hex: '#c62828' }, { name: 'Verde', hex: '#3f6b4a' }, { name: 'Rosa', hex: '#e08aa8' },
  ];

  let ctx = { products: [], cats: [], settings: null, filters: { q: '', cat: '', status: '' } };
  const catName = (id) => (ctx.cats.find((c) => c.id === id) || { name: '' }).name;
  const plain = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

  /* ---------- tabela ---------- */
  function filtered() {
    const f = ctx.filters;
    const q = plain(f.q).trim();
    return ctx.products.filter((p) => {
      if (f.cat === '__none') { if (p.categoryId) return false; } else if (f.cat && p.categoryId !== f.cat) return false;
      if (f.status === 'ativo' && !p.active) return false;
      if (f.status === 'inativo' && p.active) return false;
      if (f.status === 'baixo' && !Domain.isLowStock(p, ctx.settings.lowStockThreshold)) return false;
      if (q && !plain(p.name + ' ' + catName(p.categoryId)).includes(q)) return false;
      return true;
    });
  }

  function rowHTML(p) {
    const cn = catName(p.categoryId);
    const low = Domain.isLowStock(p, ctx.settings.lowStockThreshold);
    return `
      <tr data-id="${esc(p.id)}" class="${p.active ? '' : 'is-off'}">
        <td><div class="cell-prod"><img src="${esc(Img.cover(p, cn))}" alt="">
          <div><b>${esc(p.name)}</b><small>${esc(cn || 'Sem categoria')}${p.images.length ? ` · ${p.images.length} foto${p.images.length > 1 ? 's' : ''}` : ''}</small></div></div></td>
        <td class="num row-price">${Domain.isPromo(p) ? `<b>${fmtBRL(Domain.effectivePrice(p))}</b><small>${fmtBRL(p.price)}</small>` : fmtBRL(p.price)}</td>
        <td class="num"><input class="stock-input input ${low ? 'is-low' : ''}" type="number" min="0" step="1" inputmode="numeric" value="${p.stock}" data-stock aria-label="Estoque de ${esc(p.name)}"></td>
        <td><label class="switch" title="${p.active ? 'À venda na loja' : 'Oculto na loja'}"><input type="checkbox" data-active ${p.active ? 'checked' : ''} aria-label="Produto ativo: ${esc(p.name)}"><i></i></label></td>
        <td><button type="button" class="icon-btn icon-btn--sm star-btn ${p.featured ? 'is-on' : ''}" data-featured aria-pressed="${p.featured}" aria-label="${p.featured ? 'Remover dos destaques' : 'Destacar na página inicial'}" title="${p.featured ? 'Em destaque na página inicial' : 'Destacar na página inicial'}">${p.featured ? Icons.starFill : Icons.star}</button></td>
        <td class="actions">
          <button type="button" class="icon-btn icon-btn--sm" data-edit aria-label="Editar ${esc(p.name)}" title="Editar">${Icons.edit}</button>
          <button type="button" class="icon-btn icon-btn--sm icon-btn--danger" data-del aria-label="Excluir ${esc(p.name)}" title="Excluir">${Icons.trash}</button>
        </td>
      </tr>`;
  }

  function drawTable(root) {
    const list = filtered();
    const box = qs('#prod-table', root);
    if (!ctx.products.length) {
      box.innerHTML = `<div class="empty-block"><h2>Nenhum produto cadastrado</h2><p class="muted">Cadastre o primeiro produto para ele aparecer na loja.</p><button type="button" class="btn btn--primary" data-new>${Icons.plus}Novo produto</button></div>`;
      return;
    }
    box.innerHTML = list.length
      ? `<div class="table-wrap"><table class="table">
          <thead><tr><th>Produto</th><th class="num">Preço</th><th class="num">Estoque</th><th>Ativo</th><th>Destaque</th><th></th></tr></thead>
          <tbody>${list.map(rowHTML).join('')}</tbody></table></div>`
      : '<p class="empty-note">Nenhum produto com esses filtros.</p>';
    qs('#prod-count', root).textContent = `${list.length} de ${ctx.products.length} produto${ctx.products.length > 1 ? 's' : ''}`;
  }

  /* ---------- formulário ---------- */
  function openForm(product) {
    const editing = !!product;
    const st = {
      images: product ? product.images.slice() : [],
      sizes: product ? product.sizes.slice() : [],
      colors: product ? product.colors.map((c) => ({ ...c })) : [],
    };
    const p = product || { name: '', description: '', price: '', promoPrice: null, categoryId: '', stock: 0, active: true, featured: false };

    const m = U.openModal({
      title: editing ? 'Editar produto' : 'Novo produto', size: 'xl',
      body: `<form id="prod-form" novalidate class="form-sections">
        <section class="fs">
          <h3 class="fs__title">Informações</h3>
          <div class="form-grid">
            <div class="field span-2" data-f="name"><label for="p-name">Nome <span class="req">*</span></label>
              <input id="p-name" name="name" type="text" maxlength="90" value="${esc(p.name)}" placeholder="Ex.: Camiseta Oversized"><p class="error-msg" hidden></p></div>
            <div class="field"><label for="p-cat">Categoria</label>
              <select id="p-cat" name="categoryId"><option value="">Sem categoria</option>
                ${ctx.cats.map((c) => `<option value="${esc(c.id)}" ${p.categoryId === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select>
              ${ctx.cats.length ? '' : '<p class="hint">Crie categorias na tela Categorias.</p>'}</div>
            <div class="field" data-f="stock"><label for="p-stock">Quantidade em estoque</label>
              <input id="p-stock" name="stock" type="number" min="0" step="1" inputmode="numeric" value="${p.stock}"><p class="error-msg" hidden></p></div>
            <div class="field span-2"><label for="p-desc">Descrição</label>
              <textarea id="p-desc" name="description" rows="3" placeholder="Material, caimento, cuidados...">${esc(p.description)}</textarea></div>
          </div>
        </section>

        <section class="fs">
          <h3 class="fs__title">Preço e promoção</h3>
          <div class="form-grid">
            <div class="field" data-f="price"><label for="p-price">Preço <span class="req">*</span></label>
              <div class="prefix"><span>R$</span><input id="p-price" name="price" type="text" inputmode="decimal" value="${esc(moneyInputValue(p.price))}" placeholder="0,00"></div><p class="error-msg" hidden></p></div>
            <div class="field" data-f="promoPrice"><label for="p-promo">Preço promocional <span class="muted">(opcional)</span></label>
              <div class="prefix"><span>R$</span><input id="p-promo" name="promoPrice" type="text" inputmode="decimal" value="${esc(moneyInputValue(p.promoPrice))}" placeholder="Deixe vazio se não há promoção"></div>
              <p class="hint">Se preenchido, a loja mostra o preço antigo riscado e a etiqueta de desconto.</p><p class="error-msg" hidden></p></div>
          </div>
        </section>

        <section class="fs">
          <h3 class="fs__title">Tamanhos</h3>
          <div class="tags" id="size-tags" aria-live="polite"></div>
          <div class="add-line">
            <input class="input" id="size-input" type="text" maxlength="12" placeholder="Ex.: M ou 42" aria-label="Novo tamanho">
            <button type="button" class="btn btn--ghost btn--sm" id="size-add">${Icons.plus}Adicionar</button>
          </div>
          <div class="quick"><span>Atalhos:</span>${SIZE_PRESETS.map((s, i) => `<button type="button" class="btn-chip" data-size-preset="${i}">${esc(s.label)}</button>`).join('')}</div>
        </section>

        <section class="fs">
          <h3 class="fs__title">Cores</h3>
          <div class="color-rows" id="color-rows"></div>
          <div class="quick"><span>Adicionar:</span>${COLOR_PRESETS.map((c, i) => `<button type="button" class="btn-chip" data-color-preset="${i}">${esc(c.name)}</button>`).join('')}
            <button type="button" class="btn-chip" id="color-custom">Outra cor…</button></div>
        </section>

        <section class="fs">
          <h3 class="fs__title">Fotos</h3>
          <div class="img-grid" id="img-grid"></div>
          <label class="drop" id="drop"><input type="file" id="img-file" accept="image/*" multiple>
            ${Icons.upload}<b>Escolher fotos</b><span class="muted small">ou arraste para cá · JPG, PNG ou WebP · a primeira é a capa</span></label>
          <p class="hint">As fotos são reduzidas e guardadas no navegador. Para uma loja com muitas fotos, use o armazenamento do Supabase (veja o README). Sem fotos, a loja mostra uma silhueta da peça.</p>
        </section>

        <section class="fs">
          <h3 class="fs__title">Exibição na loja</h3>
          <div class="field-inline"><div><b>Produto ativo</b><small>Desative para esconder da loja sem apagar.</small></div>
            <label class="switch"><input type="checkbox" name="active" ${p.active ? 'checked' : ''} aria-label="Produto ativo"><i></i></label></div>
          <div class="field-inline"><div><b>Destacar na página inicial</b><small>Aparece na vitrine “Em destaque”.</small></div>
            <label class="switch"><input type="checkbox" name="featured" ${p.featured ? 'checked' : ''} aria-label="Destacar na página inicial"><i></i></label></div>
        </section>
      </form>`,
      footer: `<span class="muted small grow" id="form-msg" role="alert"></span>
               <button type="button" class="btn btn--ghost" data-close>Cancelar</button>
               <button type="submit" form="prod-form" class="btn btn--primary">${editing ? 'Salvar alterações' : 'Cadastrar produto'}</button>`,
    });

    const form = qs('#prod-form', m.el);
    const setErr = (name, msg) => {
      const f = qs(`[data-f="${name}"]`, form); if (!f) return;
      f.classList.toggle('has-error', !!msg);
      const e = qs('.error-msg', f); e.hidden = !msg; e.textContent = msg || '';
    };
    form.addEventListener('input', (ev) => { if (ev.target.name) setErr(ev.target.name, ''); qs('#form-msg', m.el).textContent = ''; });

    /* tamanhos */
    const drawSizes = () => {
      qs('#size-tags', m.el).innerHTML = st.sizes.length
        ? st.sizes.map((s, i) => `<span class="tag">${esc(s)}<button type="button" data-size-del="${i}" aria-label="Remover tamanho ${esc(s)}">${Icons.close}</button></span>`).join('')
        : '<span class="muted small">Nenhum tamanho. Sem tamanho, o cliente não precisa escolher.</span>';
    };
    const addSize = (raw) => {
      const v = String(raw).trim();
      if (!v) return;
      if (st.sizes.some((s) => s.toLowerCase() === v.toLowerCase())) { toast(`O tamanho ${v} já foi adicionado.`, 'info'); return; }
      st.sizes.push(v);
    };
    qs('#size-add', m.el).onclick = () => { const i = qs('#size-input', m.el); addSize(i.value); i.value = ''; i.focus(); drawSizes(); };
    qs('#size-input', m.el).addEventListener('keydown', (ev) => { if (ev.key === 'Enter') { ev.preventDefault(); qs('#size-add', m.el).click(); } });
    on(m.el, 'click', '[data-size-del]', (ev, b) => { st.sizes.splice(Number(b.dataset.sizeDel), 1); drawSizes(); });
    on(m.el, 'click', '[data-size-preset]', (ev, b) => { SIZE_PRESETS[Number(b.dataset.sizePreset)].sizes.forEach(addSize); drawSizes(); });

    /* cores */
    const drawColors = () => {
      qs('#color-rows', m.el).innerHTML = st.colors.length
        ? st.colors.map((c, i) => `
          <div class="color-row" data-ci="${i}">
            <input type="color" value="${esc(c.hex)}" data-color-hex aria-label="Cor ${esc(c.name)}">
            <input class="input" type="text" maxlength="30" value="${esc(c.name)}" data-color-name aria-label="Nome da cor">
            <button type="button" class="icon-btn icon-btn--sm icon-btn--danger" data-color-del aria-label="Remover cor ${esc(c.name)}">${Icons.trash}</button>
          </div>`).join('')
        : '<span class="muted small">Nenhuma cor. Sem cor, o cliente não precisa escolher.</span>';
    };
    on(m.el, 'input', '[data-color-hex]', (ev, el) => { st.colors[Number(el.closest('.color-row').dataset.ci)].hex = el.value; });
    on(m.el, 'input', '[data-color-name]', (ev, el) => { st.colors[Number(el.closest('.color-row').dataset.ci)].name = el.value; });
    on(m.el, 'click', '[data-color-del]', (ev, b) => { st.colors.splice(Number(b.closest('.color-row').dataset.ci), 1); drawColors(); });
    on(m.el, 'click', '[data-color-preset]', (ev, b) => {
      const c = COLOR_PRESETS[Number(b.dataset.colorPreset)];
      if (st.colors.some((x) => x.name.toLowerCase() === c.name.toLowerCase())) { toast(`A cor ${c.name} já foi adicionada.`, 'info'); return; }
      st.colors.push({ ...c }); drawColors();
    });
    qs('#color-custom', m.el).onclick = () => {
      st.colors.push({ name: '', hex: '#888888' }); drawColors();
      const rows = qsa('.color-row [data-color-name]', m.el); rows[rows.length - 1].focus();
    };

    /* fotos */
    const drawImages = () => {
      qs('#img-grid', m.el).innerHTML = st.images.map((src, i) => `
        <div class="img-item" data-ii="${i}">
          <img src="${esc(src)}" alt="Foto ${i + 1}">
          ${i === 0 ? '<span class="img-item__cover">Capa</span>' : ''}
          <div class="img-item__bar">
            ${i === 0 ? '<span></span>' : '<button type="button" data-img-cover>Tornar capa</button>'}
            <button type="button" data-img-del aria-label="Remover foto ${i + 1}">Remover</button>
          </div>
        </div>`).join('');
    };
    on(m.el, 'click', '[data-img-del]', (ev, b) => { st.images.splice(Number(b.closest('.img-item').dataset.ii), 1); drawImages(); });
    on(m.el, 'click', '[data-img-cover]', (ev, b) => {
      const i = Number(b.closest('.img-item').dataset.ii);
      st.images.unshift(st.images.splice(i, 1)[0]); drawImages();
    });
    const addFiles = async (files) => {
      const list = Array.from(files || []);
      if (!list.length) return;
      const msg = qs('#form-msg', m.el);
      msg.textContent = 'Processando fotos…';
      let failed = 0;
      for (const f of list) {
        try { st.images.push(await Img.fileToDataUrl(f)); }
        catch (e) { failed += 1; toast(`${f.name}: ${e.message}`, 'error'); }
      }
      msg.textContent = failed ? '' : '';
      drawImages();
    };
    qs('#img-file', m.el).addEventListener('change', (ev) => { addFiles(ev.target.files); ev.target.value = ''; });
    const drop = qs('#drop', m.el);
    ['dragenter', 'dragover'].forEach((t) => drop.addEventListener(t, (ev) => { ev.preventDefault(); drop.classList.add('is-over'); }));
    ['dragleave', 'drop'].forEach((t) => drop.addEventListener(t, (ev) => { ev.preventDefault(); drop.classList.remove('is-over'); }));
    drop.addEventListener('drop', (ev) => addFiles(ev.dataTransfer.files));

    drawSizes(); drawColors(); drawImages();

    /* salvar */
    form.addEventListener('submit', async (ev) => {
      ev.preventDefault();
      ['name', 'stock', 'price', 'promoPrice'].forEach((n) => setErr(n, ''));
      let first = null;
      const bad = (n, msg) => { setErr(n, msg); first = first || n; };

      const name = form.name.value.trim();
      const price = parseMoney(form.price.value);
      const promoRaw = form.promoPrice.value.trim();
      const promo = promoRaw ? parseMoney(promoRaw) : null;
      const stockRaw = String(form.stock.value).trim();
      const stock = stockRaw === '' ? 0 : Number(stockRaw);

      if (!name) bad('name', 'Informe o nome do produto.');
      if (!Number.isFinite(price) || price <= 0) bad('price', 'Informe um preço maior que zero.');
      if (promoRaw) {
        if (!Number.isFinite(promo) || promo <= 0) bad('promoPrice', 'Informe um valor válido ou deixe vazio.');
        else if (Number.isFinite(price) && promo >= price) bad('promoPrice', 'O preço promocional precisa ser menor que o preço normal.');
      }
      if (!Number.isInteger(stock) || stock < 0) bad('stock', 'Use um número inteiro, 0 ou maior.');
      if (first) { qs(`[name="${first}"]`, form).focus(); qs('#form-msg', m.el).textContent = 'Corrija os campos destacados.'; return; }

      const colors = st.colors.map((c) => ({ name: c.name.trim(), hex: c.hex })).filter((c) => c.name);
      const dropped = st.colors.length - colors.length;
      const btn = qs('button[type=submit]', m.el);
      btn.disabled = true;
      try {
        await Repo.products.save({
          id: product && product.id, name, description: form.description.value.trim(),
          price, promoPrice: promo, categoryId: form.categoryId.value, stock,
          images: st.images, sizes: st.sizes, colors,
          active: form.active.checked, featured: form.featured.checked,
        });
        m.close();
        toast(editing ? 'Produto atualizado.' : 'Produto cadastrado.');
        if (dropped) toast(`${dropped} cor${dropped > 1 ? 'es' : ''} sem nome ${dropped > 1 ? 'foram ignoradas' : 'foi ignorada'}.`, 'info');
        Admin.refresh();
      } catch (e) {
        btn.disabled = false;
        qs('#form-msg', m.el).textContent = Admin.errorText(e);
        Admin.fail(e);
      }
    });
  }

  /* ---------- tela ---------- */
  Admin.register('produtos', {
    title: 'Produtos', icon: 'box',
    async render() {
      const [products, cats, settings] = await Promise.all([Repo.products.list(), Repo.categories.list(), Repo.settings.get()]);
      ctx = { products, cats, settings, filters: ctx.filters };
      const html = `
        <div class="toolbar">
          <input class="input" type="search" id="f-q" placeholder="Buscar por nome ou categoria" value="${esc(ctx.filters.q)}" aria-label="Buscar produtos">
          <select class="select" id="f-cat" aria-label="Filtrar por categoria">
            <option value="">Todas as categorias</option>
            ${cats.map((c) => `<option value="${esc(c.id)}" ${ctx.filters.cat === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}
            <option value="__none" ${ctx.filters.cat === '__none' ? 'selected' : ''}>Sem categoria</option>
          </select>
          <select class="select" id="f-status" aria-label="Filtrar por situação">
            ${[['', 'Todos'], ['ativo', 'Ativos'], ['inativo', 'Inativos'], ['baixo', 'Estoque baixo']].map(([v, l]) => `<option value="${v}" ${ctx.filters.status === v ? 'selected' : ''}>${l}</option>`).join('')}
          </select>
          <span class="muted small" id="prod-count" aria-live="polite"></span>
        </div>
        <section class="panel"><div id="prod-table"></div></section>
        <p class="muted small">Altere o estoque direto na tabela: o valor é salvo ao sair do campo. Estoque de ${settings.lowStockThreshold} unidades ou menos aparece como baixo.</p>`;
      return { html, actions: `<button type="button" class="btn btn--primary" data-new>${Icons.plus}Novo produto</button>` };
    },
    mount(root) {
      drawTable(root);
      const topNew = qs('#page-actions [data-new]');
      if (topNew) topNew.onclick = () => openForm(null);
      on(root, 'click', '[data-new]', () => openForm(null));

      const apply = () => {
        ctx.filters = { q: qs('#f-q', root).value, cat: qs('#f-cat', root).value, status: qs('#f-status', root).value };
        drawTable(root);
      };
      qs('#f-q', root).addEventListener('input', U.debounce(apply, 150));
      qs('#f-cat', root).addEventListener('change', apply);
      qs('#f-status', root).addEventListener('change', apply);

      const prodOf = (el) => ctx.products.find((x) => x.id === el.closest('tr').dataset.id);
      on(root, 'click', '[data-edit]', (ev, b) => openForm(prodOf(b)));

      on(root, 'click', '[data-del]', async (ev, b) => {
        const p = prodOf(b);
        const ok = await U.confirmDialog({
          title: 'Excluir produto', danger: true, confirmLabel: 'Excluir produto',
          message: `Excluir "${p.name}"? Ele sai da loja e do carrinho dos clientes. Pedidos já registrados continuam no histórico. Esta ação não pode ser desfeita.`,
        });
        if (!ok) return;
        try { await Repo.products.remove(p.id); toast('Produto excluído.'); Admin.refresh(); } catch (e) { Admin.fail(e); }
      });

      on(root, 'click', '[data-featured]', async (ev, b) => {
        const p = prodOf(b);
        try {
          await Repo.products.save({ ...p, featured: !p.featured });
          toast(!p.featured ? 'Produto em destaque na página inicial.' : 'Produto removido dos destaques.');
          Admin.refresh();
        } catch (e) { Admin.fail(e); }
      });

      root.addEventListener('change', async (ev) => {
        const t = ev.target;
        if (t.matches('[data-active]')) {
          const p = prodOf(t);
          try { await Repo.products.save({ ...p, active: t.checked }); toast(t.checked ? 'Produto ativado: já aparece na loja.' : 'Produto desativado: oculto da loja.'); Admin.refresh(); }
          catch (e) { t.checked = !t.checked; Admin.fail(e); }
        } else if (t.matches('[data-stock]')) {
          const p = prodOf(t);
          const v = Number(t.value);
          if (t.value.trim() === '' || !Number.isInteger(v) || v < 0) { toast('Use um número inteiro, 0 ou maior.', 'error'); t.value = p.stock; return; }
          if (v === p.stock) return;
          try { await Repo.products.setStock(p.id, v); toast(`Estoque de "${p.name}" atualizado para ${v}.`); Admin.refresh(); }
          catch (e) { t.value = p.stock; Admin.fail(e); }
        }
      });
    },
  });
})(window);
