/* Painel > Dashboard */
(function (global) {
  'use strict';
  const { U, Icons, Domain, Img, Admin } = global.Loja;
  const { esc, fmtBRL, fmtDate } = U;

  const statusTone = { aguardando: 'warn', confirmado: 'info', preparacao: 'info', pronto: 'info', enviado: 'info', concluido: 'ok', cancelado: 'bad' };
  Admin.statusPill = (key) => `<span class="pill pill--${statusTone[key] || ''}">${esc(Domain.statusLabel(key))}</span>`;

  Admin.register('dashboard', {
    title: 'Dashboard', icon: 'dashboard',
    async render() {
      const st = await Domain.stats();
      const kpi = (label, value, hint = '', cls = '') =>
        `<div class="kpi ${cls}"><span class="kpi__label">${label}</span><span class="kpi__value">${value}</span>${hint ? `<span class="kpi__hint">${hint}</span>` : ''}</div>`;

      const low = st.lowStock.slice().sort((a, b) => a.stock - b.stock).slice(0, 6);
      const top = st.topProducts;

      const html = `
        ${st.awaiting ? `<div class="notice notice--warn"><b>${st.awaiting} pedido${st.awaiting > 1 ? 's' : ''} aguardando confirmação.</b> Responda o cliente no WhatsApp e atualize o status. <a href="#/pedidos">Ver pedidos</a></div>` : ''}
        <div class="kpis">
          ${kpi('Produtos cadastrados', st.totalProducts)}
          ${kpi('Produtos ativos', st.activeProducts, st.totalProducts - st.activeProducts ? `${st.totalProducts - st.activeProducts} inativo${st.totalProducts - st.activeProducts > 1 ? 's' : ''}` : 'Todos à venda')}
          ${kpi('Estoque baixo', st.lowStock.length, `${st.threshold} unidades ou menos`, st.lowStock.length ? 'kpi--alert' : '')}
          ${kpi('Pedidos registrados', st.ordersCount, st.awaiting ? `${st.awaiting} aguardando` : '')}
          ${kpi('Vendas registradas', fmtBRL(st.salesTotal), 'Pedidos confirmados em diante', 'kpi--main')}
        </div>
        <div class="dash-grid">
          <section class="panel">
            <div class="panel__head"><h2 class="panel__title">Produtos mais vendidos</h2></div>
            ${top.length ? `<ol class="rank">${top.map((t, i) => `
              <li><span class="rank__n">${i + 1}</span><span class="rank__name">${esc(t.name)}</span><span class="rank__val">${t.qty} un · ${fmtBRL(t.revenue)}</span></li>`).join('')}</ol>`
              : '<p class="empty-note">Ainda não há vendas confirmadas. Quando você confirmar pedidos, os mais vendidos aparecem aqui.</p>'}
          </section>
          <section class="panel">
            <div class="panel__head"><h2 class="panel__title">Estoque baixo</h2><a class="btn btn--ghost btn--sm" href="#/produtos">Ver produtos</a></div>
            ${low.length ? `<ol class="rank">${low.map((p) => `
              <li><span class="rank__n">${Icons.alert}</span><span class="rank__name">${esc(p.name)}</span><span class="rank__val">${p.stock === 0 ? 'Esgotado' : p.stock + ' un'}</span></li>`).join('')}</ol>`
              : '<p class="empty-note">Nenhum produto com estoque baixo.</p>'}
          </section>
        </div>
        <section class="panel">
          <div class="panel__head"><h2 class="panel__title">Pedidos recentes</h2><a class="btn btn--ghost btn--sm" href="#/pedidos">Ver todos</a></div>
          ${st.recentOrders.length ? `<div class="table-wrap"><table class="table">
            <thead><tr><th>Pedido</th><th>Cliente</th><th>Data</th><th class="num">Total</th><th>Status</th></tr></thead>
            <tbody>${st.recentOrders.map((o) => `
              <tr><td><b>#${o.number}</b></td><td>${esc(o.customer.name)}<br><small class="muted">${esc(o.customer.city)}</small></td><td>${esc(fmtDate(o.createdAt))}</td><td class="num">${fmtBRL(o.total)}</td><td>${Admin.statusPill(o.status)}</td></tr>`).join('')}
            </tbody></table></div>`
            : `<div class="empty-block"><h2>Nenhum pedido ainda</h2><p class="muted">Quando um cliente enviar um pedido pelo WhatsApp, cadastre-o em Pedidos para acompanhar o status e baixar o estoque.</p><a class="btn btn--primary" href="#/pedidos">Cadastrar pedido</a></div>`}
        </section>`;
      return { html };
    },
  });
})(window);
