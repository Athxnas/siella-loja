/* Painel > Pedidos (cadastro manual, colar mensagem do WhatsApp, status) */
(function (global) {
  'use strict';
  const { U, Icons, Repo, Domain, WhatsApp, Admin } = global.Loja;
  const { esc, qs, qsa, on, toast, fmtBRL, fmtDate, parseMoney, moneyInputValue } = U;

  let ctx = { orders: [], products: [], filters: { q: '', status: '' } };
  const plain = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

  const statusOptions = (cur) => Domain.ORDER_STATUSES.map((s) => `<option value="${s.key}" ${cur === s.key ? 'selected' : ''}>${esc(s.label)}</option>`).join('');

  /** Texto curto da forma de pagamento para a lista (ex.: "Dinheiro · Troco para R$ 100,00"). */
  const paymentText = (c) => {
    if (!c.payment) return '';
    const label = WhatsApp.paymentLabel(c.payment);
    if (c.payment === 'cash' && Number.isFinite(c.changeFor) && c.changeFor > 0) return `${label} · Troco para ${fmtBRL(c.changeFor)}`;
    if (c.payment === 'cash' && c.noChange) return `${label} · Sem troco`;
    return label;
  };

  function filtered() {
    const { q, status } = ctx.filters;
    const t = plain(q).trim();
    return ctx.orders.filter((o) => {
      if (status && o.status !== status) return false;
      if (t && !plain(`${o.number} ${o.customer.name} ${o.customer.city} ${o.customer.phone}`).includes(t)) return false;
      return true;
    });
  }

  function drawTable(root) {
    const box = qs('#ord-table', root);
    if (!ctx.orders.length) {
      box.innerHTML = `<div class="empty-block"><h2>Nenhum pedido registrado</h2>
        <p class="muted">Quando um cliente enviar o pedido pelo WhatsApp, cole a mensagem aqui para registrar. O pedido só conta como venda depois que você confirmar.</p>
        <button type="button" class="btn btn--primary" data-new>${Icons.plus}Cadastrar pedido</button></div>`;
      return;
    }
    const list = filtered();
    qs('#ord-count', root).textContent = `${list.length} de ${ctx.orders.length} pedido${ctx.orders.length > 1 ? 's' : ''}`;
    box.innerHTML = list.length ? `<div class="table-wrap"><table class="table">
      <thead><tr><th>Pedido</th><th>Cliente</th><th>Itens</th><th class="num">Total</th><th>Status</th><th></th></tr></thead>
      <tbody>${list.map((o) => `
        <tr data-id="${esc(o.id)}">
          <td><b>#${o.number}</b><br><small class="muted">${esc(fmtDate(o.createdAt))}</small></td>
          <td>${esc(o.customer.name)}<br><small class="muted">${esc(o.customer.city)}${o.customer.phone ? ' · ' + esc(o.customer.phone) : ''}${paymentText(o.customer) ? ' · ' + esc(paymentText(o.customer)) : ''}</small></td>
          <td>${o.items.reduce((s, i) => s + i.qty, 0)} un<br><small class="muted">${esc(o.items.slice(0, 2).map((i) => i.name).join(', '))}${o.items.length > 2 ? '…' : ''}</small></td>
          <td class="num">${fmtBRL(o.total)}</td>
          <td><select class="select status-select" data-status aria-label="Status do pedido ${o.number}">${statusOptions(o.status)}</select></td>
          <td class="actions">
            <button type="button" class="icon-btn icon-btn--sm" data-edit aria-label="Abrir pedido ${o.number}" title="Abrir">${Icons.edit}</button>
            <button type="button" class="icon-btn icon-btn--sm icon-btn--danger" data-del aria-label="Excluir pedido ${o.number}" title="Excluir">${Icons.trash}</button>
          </td></tr>`).join('')}</tbody></table></div>`
      : '<p class="empty-note">Nenhum pedido com esses filtros.</p>';
  }

  /* ---------- formulário de pedido ---------- */
  function itemRowHTML(it, idx) {
    const p = it.productId ? ctx.products.find((x) => x.id === it.productId) : null;
    return `
      <div class="oi" data-i="${idx}">
        <div class="field"><label>Produto</label>
          <select class="select" data-oi="product">
            <option value="">Item avulso (digitar nome)</option>
            ${ctx.products.map((x) => `<option value="${esc(x.id)}" ${it.productId === x.id ? 'selected' : ''}>${esc(x.name)}${x.active ? '' : ' (inativo)'}</option>`).join('')}
          </select></div>
        <div class="field"><label>Tamanho</label><input class="input" data-oi="size" list="dl-size-${idx}" value="${esc(it.size)}" maxlength="12">
          <datalist id="dl-size-${idx}">${(p ? p.sizes : []).map((s) => `<option value="${esc(s)}">`).join('')}</datalist></div>
        <div class="field"><label>Cor</label><input class="input" data-oi="color" list="dl-color-${idx}" value="${esc(it.color)}" maxlength="30">
          <datalist id="dl-color-${idx}">${(p ? p.colors : []).map((c) => `<option value="${esc(c.name)}">`).join('')}</datalist></div>
        <div class="field"><label>Qtd.</label><input class="input" data-oi="qty" type="number" min="1" step="1" value="${it.qty || 1}"></div>
        <div class="field"><label>Valor unit.</label><input class="input" data-oi="price" inputmode="decimal" value="${esc(moneyInputValue(it.unitPrice))}" placeholder="0,00"></div>
        <button type="button" class="icon-btn icon-btn--danger oi__del" data-oi-del aria-label="Remover item" title="Remover item">${Icons.trash}</button>
        <div class="field oi__name" data-oi-name ${p ? 'hidden' : ''}><label>Nome do item</label><input class="input" data-oi="name" value="${esc(it.name)}" maxlength="90"></div>
      </div>`;
  }

  function openForm(order, prefill) {
    const editing = !!order;
    const base = order || prefill || {};
    const items = (base.items || []).map((i) => ({ ...i }));
    if (!items.length) items.push({ productId: '', name: '', size: '', color: '', qty: 1, unitPrice: '' });
    const c = base.customer || {};
    const wasDeducted = editing && order.stockDeducted;

    const m = U.openModal({
      title: editing ? `Pedido #${order.number}` : 'Cadastrar pedido', size: 'xl',
      body: `
        ${editing ? '' : `
        <div class="paste" id="paste-box">
          <div><b>Recebeu o pedido pelo WhatsApp?</b><p class="muted small">Cole a mensagem do cliente e preencheremos os campos. Confira tudo antes de salvar.</p></div>
          <textarea class="textarea" id="paste-text" placeholder="Cole aqui a mensagem do pedido"></textarea>
          <div class="row"><button type="button" class="btn btn--ghost btn--sm" id="paste-go">${Icons.paste}Preencher com a mensagem</button><span class="small muted" id="paste-msg" role="status"></span></div>
        </div>`}
        <form id="ord-form" class="form-sections" novalidate>
          <section class="fs"><h3 class="fs__title">Cliente</h3>
            <div class="form-grid">
              <div class="field" data-f="name"><label for="o-name">Nome <span class="req">*</span></label><input id="o-name" name="name" type="text" value="${esc(c.name || '')}"><p class="error-msg" hidden></p></div>
              <div class="field"><label for="o-phone">Telefone / WhatsApp</label><input id="o-phone" name="phone" type="tel" value="${esc(c.phone || '')}" placeholder="(65) 90000-0000"></div>
              <div class="field" data-f="city"><label for="o-city">Cidade <span class="req">*</span></label><input id="o-city" name="city" type="text" value="${esc(c.city || '')}"><p class="error-msg" hidden></p></div>
              <div class="field"><label for="o-address">Endereço ou retirada</label><input id="o-address" name="address" type="text" value="${esc(c.address || '')}"></div>
              <div class="field span-2"><label for="o-notes">Observações do cliente</label><textarea id="o-notes" name="notes" rows="2">${esc(c.notes || '')}</textarea></div>
            </div></section>
          <section class="fs"><h3 class="fs__title">Itens</h3>
            <div class="order-items" id="oi-list"></div>
            <div><button type="button" class="btn btn--ghost btn--sm" id="oi-add">${Icons.plus}Adicionar item</button></div>
            <p class="error-msg" id="items-error" hidden></p>
            <div class="order-total"><span>Total do pedido</span><b id="o-total">R$ 0,00</b></div>
          </section>
          <section class="fs"><h3 class="fs__title">Acompanhamento</h3>
            <div class="form-grid">
              <div class="field"><label for="o-status">Status</label><select id="o-status" name="status" class="select">${statusOptions(base.status || 'aguardando')}</select>
                <p class="hint">Confirmado em diante baixa o estoque e conta como venda. Cancelado ou Aguardando devolvem o estoque.</p></div>
              <div class="field"><label for="o-pay">Forma de pagamento</label><select id="o-pay" name="payment" class="select">
                <option value="">—</option>
                <option value="pix" ${c.payment === 'pix' ? 'selected' : ''}>Pix</option>
                <option value="card" ${c.payment === 'card' ? 'selected' : ''}>Cartão (link)</option>
                <option value="cash" ${c.payment === 'cash' ? 'selected' : ''}>Dinheiro</option>
              </select></div>
              <div class="field" id="o-change-field" ${c.payment === 'cash' ? '' : 'hidden'}><label for="o-change">Troco para</label><input id="o-change" name="changeFor" inputmode="decimal" placeholder="0,00" value="${esc(moneyInputValue(c.changeFor))}"><p class="hint">Só para pagamento em dinheiro. Deixe em branco se o cliente não precisa de troco.</p></div>
              <div class="field"><label for="o-inotes">Anotações internas</label><textarea id="o-inotes" name="internalNotes" rows="3" placeholder="Pagamento, entrega, combinados… (o cliente não vê)">${esc(base.internalNotes || '')}</textarea></div>
            </div>
            ${wasDeducted ? '<div class="notice notice--info small">O estoque deste pedido já foi baixado. Se você mudar os itens, o estoque é reajustado.</div>' : ''}
          </section>
        </form>`,
      footer: `<span class="muted small grow" id="ord-msg" role="alert"></span>
        ${editing && order.customer.phone && WhatsApp.chatUrl(order.customer.phone) ? `<a class="btn btn--ghost" href="${esc(WhatsApp.chatUrl(order.customer.phone))}" target="_blank" rel="noopener">${Icons.whatsapp}Responder no WhatsApp</a>` : ''}
        <button type="button" class="btn btn--ghost" data-close>Cancelar</button>
        <button type="submit" form="ord-form" class="btn btn--primary">${editing ? 'Salvar pedido' : 'Registrar pedido'}</button>`,
    });

    const form = qs('#ord-form', m.el);
    const list = qs('#oi-list', m.el);
    const err = (n, msg) => { const f = qs(`[data-f="${n}"]`, form); if (!f) return; f.classList.toggle('has-error', !!msg); const e = qs('.error-msg', f); e.hidden = !msg; e.textContent = msg || ''; };

    const readItems = () => qsa('.oi', list).map((row) => {
      const get = (k) => qs(`[data-oi="${k}"]`, row).value;
      const productId = get('product');
      const p = ctx.products.find((x) => x.id === productId);
      return {
        productId: productId || null, name: p ? p.name : get('name').trim(), size: get('size').trim(), color: get('color').trim(),
        qty: Number(get('qty')), unitPrice: get('price').trim() === '' ? NaN : parseMoney(get('price')),
      };
    });
    const drawItems = () => { list.innerHTML = items.map(itemRowHTML).join(''); updateTotal(); };
    const syncFromDom = () => { const cur = readItems(); cur.forEach((it, i) => { if (items[i]) Object.assign(items[i], it, { unitPrice: Number.isFinite(it.unitPrice) ? it.unitPrice : '' }); }); };
    function updateTotal() {
      const t = readItems().reduce((s, i) => s + (Number.isFinite(i.unitPrice) && i.qty > 0 ? i.unitPrice * i.qty : 0), 0);
      qs('#o-total', m.el).textContent = fmtBRL(t);
    }
    drawItems();

    const paySel = qs('#o-pay', m.el);
    const changeField = qs('#o-change-field', m.el);
    const syncPay = () => {
      const isCash = paySel.value === 'cash';
      changeField.hidden = !isCash;
      if (!isCash) qs('#o-change', m.el).value = '';
    };
    paySel.addEventListener('change', syncPay);

    on(list, 'change', '[data-oi="product"]', (ev, sel) => {
      const row = sel.closest('.oi');
      const p = ctx.products.find((x) => x.id === sel.value);
      qs('[data-oi-name]', row).hidden = !!p;
      if (p) {
        qs('[data-oi="price"]', row).value = moneyInputValue(Domain.effectivePrice(p));
        const idx = row.dataset.i;
        qs(`#dl-size-${idx}`, row).innerHTML = p.sizes.map((s) => `<option value="${esc(s)}">`).join('');
        qs(`#dl-color-${idx}`, row).innerHTML = p.colors.map((x) => `<option value="${esc(x.name)}">`).join('');
        if (p.sizes.length === 1) qs('[data-oi="size"]', row).value = p.sizes[0];
        if (p.colors.length === 1) qs('[data-oi="color"]', row).value = p.colors[0].name;
      }
      updateTotal();
    });
    list.addEventListener('input', updateTotal);
    on(list, 'click', '[data-oi-del]', (ev, b) => {
      syncFromDom();
      if (items.length === 1) { toast('O pedido precisa ter ao menos um item.', 'info'); return; }
      items.splice(Number(b.closest('.oi').dataset.i), 1); drawItems();
    });
    qs('#oi-add', m.el).onclick = () => { syncFromDom(); items.push({ productId: '', name: '', size: '', color: '', qty: 1, unitPrice: '' }); drawItems(); const rows = qsa('.oi', list); qs('select', rows[rows.length - 1]).focus(); };

    const pasteGo = qs('#paste-go', m.el);
    if (pasteGo) pasteGo.onclick = () => {
      const r = WhatsApp.parseMessage(qs('#paste-text', m.el).value, ctx.products);
      const msg = qs('#paste-msg', m.el);
      if (!r.items.length) { msg.textContent = r.warnings[0]; return; }
      items.length = 0; r.items.forEach((i) => items.push(i)); drawItems();
      ['name', 'phone', 'city', 'address', 'notes'].forEach((k) => { if (r.customer[k]) form[k].value = r.customer[k]; });
      if (r.customer.payment) form.payment.value = r.customer.payment;
      if (r.customer.changeFor != null) form.changeFor.value = moneyInputValue(r.customer.changeFor);
      syncPay();
      msg.textContent = r.warnings.length ? r.warnings.join(' ') : `${r.items.length} item(ns) preenchido(s). Confira os dados.`;
    };

    form.addEventListener('input', (ev) => { if (ev.target.name) err(ev.target.name, ''); qs('#ord-msg', m.el).textContent = ''; });
    form.addEventListener('submit', async (ev) => {
      ev.preventDefault();
      ['name', 'city'].forEach((n) => err(n, ''));
      const itemsErr = qs('#items-error', m.el); itemsErr.hidden = true;
      const msg = qs('#ord-msg', m.el); msg.textContent = '';
      let first = null;
      if (!form.name.value.trim()) { err('name', 'Informe o nome do cliente.'); first = 'name'; }
      if (!form.city.value.trim()) { err('city', 'Informe a cidade.'); first = first || 'city'; }
      const its = readItems();
      const badItem = its.find((i) => !i.name || !Number.isInteger(i.qty) || i.qty < 1 || !Number.isFinite(i.unitPrice) || i.unitPrice < 0);
      if (badItem) {
        itemsErr.hidden = false;
        itemsErr.textContent = !badItem.name ? 'Escolha um produto ou digite o nome do item.' : (!Number.isInteger(badItem.qty) || badItem.qty < 1) ? 'A quantidade precisa ser 1 ou mais.' : 'Informe o valor unitário de cada item.';
        first = first || 'items';
      }
      if (first) { if (first !== 'items') form[first].focus(); msg.textContent = 'Corrija os campos destacados.'; return; }

      const btn = qs('button[type=submit]', m.el); btn.disabled = true;
      try {
        const saved = await Domain.saveOrder({
          id: order && order.id, source: order ? order.source : (prefill ? 'whatsapp' : 'manual'),
          customer: {
            name: form.name.value, phone: form.phone.value, city: form.city.value, address: form.address.value, notes: form.notes.value,
            payment: form.payment.value, changeFor: form.payment.value === 'cash' && form.changeFor.value.trim() ? parseMoney(form.changeFor.value) : null,
          },
          items: its, status: form.status.value, internalNotes: form.internalNotes.value,
        });
        m.close();
        toast(editing ? `Pedido #${saved.number} atualizado.` : `Pedido #${saved.number} registrado.`);
        Admin.refresh();
      } catch (e) { btn.disabled = false; msg.textContent = Admin.errorText(e); Admin.fail(e); }
    });
  }

  Admin.register('pedidos', {
    title: 'Pedidos', icon: 'receipt',
    async render() {
      const [orders, products] = await Promise.all([Repo.orders.list(), Repo.products.list()]);
      ctx = { orders, products, filters: ctx.filters };
      const html = `
        <div class="notice notice--info"><b>Pedidos feitos pelo WhatsApp não aparecem aqui sozinhos.</b> O cliente envia a mensagem para o seu WhatsApp; você cadastra o pedido e atualiza o status depois de confirmar e receber. Nada é considerado pago automaticamente.</div>
        <div class="toolbar">
          <input class="input" type="search" id="f-q" placeholder="Buscar por cliente, cidade ou número" value="${esc(ctx.filters.q)}" aria-label="Buscar pedidos">
          <select class="select" id="f-status" aria-label="Filtrar por status"><option value="">Todos os status</option>${statusOptions(ctx.filters.status)}</select>
          <span class="muted small" id="ord-count" aria-live="polite"></span>
        </div>
        <section class="panel"><div id="ord-table"></div></section>`;
      return { html, actions: `<button type="button" class="btn btn--primary" data-new>${Icons.plus}Cadastrar pedido</button>` };
    },
    mount(root) {
      drawTable(root);
      const topNew = qs('#page-actions [data-new]');
      if (topNew) topNew.onclick = () => openForm(null);
      on(root, 'click', '[data-new]', () => openForm(null));
      const apply = () => { ctx.filters = { q: qs('#f-q', root).value, status: qs('#f-status', root).value }; drawTable(root); };
      qs('#f-q', root).addEventListener('input', U.debounce(apply, 150));
      qs('#f-status', root).addEventListener('change', apply);
      const ord = (el) => ctx.orders.find((o) => o.id === el.closest('tr').dataset.id);
      on(root, 'click', '[data-edit]', (ev, b) => openForm(ord(b)));
      on(root, 'click', '[data-del]', async (ev, b) => {
        const o = ord(b);
        const ok = await U.confirmDialog({
          title: 'Excluir pedido', danger: true, confirmLabel: 'Excluir pedido',
          message: `Excluir o pedido #${o.number} de ${o.customer.name}?${o.stockDeducted ? ' O estoque dos itens será devolvido.' : ''} Esta ação não pode ser desfeita. Para manter o histórico, prefira marcar como Cancelado.`,
        });
        if (!ok) return;
        try { await Domain.deleteOrder(o.id); toast('Pedido excluído.'); Admin.refresh(); } catch (e) { Admin.fail(e); }
      });
      root.addEventListener('change', async (ev) => {
        const sel = ev.target.closest('[data-status]');
        if (!sel) return;
        const o = ord(sel);
        try {
          await Domain.changeOrderStatus(o.id, sel.value);
          toast(`Pedido #${o.number}: ${Domain.statusLabel(sel.value)}.`);
        } catch (e) { sel.value = o.status; Admin.fail(e); return; }
        Admin.refresh();
      });
    },
  });
})(window);
