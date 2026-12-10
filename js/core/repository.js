/* =========================================================
   repository.js — acesso aos dados (produtos, categorias,
   pedidos, configurações) + regras de negócio

   A interface (telas) só usa Loja.Repo e Loja.Domain.
   O adaptador é escolhido em Repo.init(): Supabase quando o
   banco está acessível e com dados (ou sempre, no painel),
   com fallback para o LocalAdapter (localStorage) quando o
   banco está fora do ar ou vazio — veja js/core/supabase-adapter.js.
   ========================================================= */
(function (global) {
  'use strict';
  const Loja = (global.Loja = global.Loja || {});
  const { uid } = Loja.U;

  /* ---------- constantes de negócio ---------- */
  const ORDER_STATUSES = [
    { key: 'aguardando', label: 'Aguardando confirmação' },
    { key: 'confirmado', label: 'Confirmado' },
    { key: 'preparacao', label: 'Em preparação' },
    { key: 'pronto', label: 'Pronto para retirada' },
    { key: 'enviado', label: 'Enviado' },
    { key: 'concluido', label: 'Concluído' },
    { key: 'cancelado', label: 'Cancelado' },
  ];
  /** Status em que o pedido já foi confirmado pela loja: baixa o estoque e conta como venda. */
  const COUNTED_STATUSES = new Set(['confirmado', 'preparacao', 'pronto', 'enviado', 'concluido']);
  const statusLabel = (key) => (ORDER_STATUSES.find((s) => s.key === key) || { label: key }).label;

  /* ---------- normalização ---------- */
  const num = (v, d = 0) => (Number.isFinite(Number(v)) ? Number(v) : d);

  function normalizeProduct(p) {
    return {
      id: p.id,
      name: String(p.name || '').trim(),
      description: String(p.description || '').trim(),
      price: num(p.price),
      promoPrice: p.promoPrice == null || p.promoPrice === '' ? null : num(p.promoPrice),
      categoryId: p.categoryId || '',
      images: Array.isArray(p.images) ? p.images.filter(Boolean) : [],
      sizes: Array.isArray(p.sizes) ? p.sizes.map(String).filter(Boolean) : [],
      colors: Array.isArray(p.colors)
        ? p.colors.filter((c) => c && c.name).map((c) => ({ name: String(c.name), hex: c.hex || '#cccccc' }))
        : [],
      stock: Math.max(0, Math.floor(num(p.stock))),
      active: p.active !== false,
      featured: !!p.featured,
      createdAt: p.createdAt || new Date().toISOString(),
      updatedAt: p.updatedAt || new Date().toISOString(),
    };
  }

  const orderTotal = (items) =>
    Math.round(items.reduce((s, i) => s + num(i.unitPrice) * num(i.qty), 0) * 100) / 100;

  function normalizeOrder(o) {
    const items = (o.items || []).map((i) => ({
      productId: i.productId || null,
      name: String(i.name || '').trim(),
      size: String(i.size || '').trim(),
      color: String(i.color || '').trim(),
      qty: Math.max(1, Math.floor(num(i.qty, 1))),
      unitPrice: num(i.unitPrice),
    }));
    const c = o.customer || {};
    const pay = ['pix', 'card', 'cash'].includes(c.payment) ? c.payment : '';
    const changeFor = pay === 'cash' && Number.isFinite(Number(c.changeFor)) && Number(c.changeFor) > 0 ? Math.round(Number(c.changeFor) * 100) / 100 : null;
    return {
      id: o.id,
      number: o.number,
      customer: {
        name: String(c.name || '').trim(),
        phone: String(c.phone || '').trim(),
        city: String(c.city || '').trim(),
        address: String(c.address || '').trim(),
        notes: String(c.notes || '').trim(),
        payment: pay,
        changeFor,
        noChange: pay === 'cash' && !!c.noChange,
      },
      items,
      total: orderTotal(items),
      status: ORDER_STATUSES.some((s) => s.key === o.status) ? o.status : 'aguardando',
      source: o.source === 'whatsapp' ? 'whatsapp' : 'manual',
      internalNotes: String(o.internalNotes || '').trim(),
      stockDeducted: !!o.stockDeducted,
      createdAt: o.createdAt || new Date().toISOString(),
      updatedAt: o.updatedAt || new Date().toISOString(),
    };
  }

  const byName = (a, b) => a.name.localeCompare(b.name, 'pt-BR');

  /* ---------- repositório ---------- */
  const Repo = {
    adapter: Loja.LocalAdapter,
    use(adapter) { Repo.adapter = adapter; },

    /** Escolhe o adaptador (Supabase com fallback local) e prepara os
        dados. Com o banco ativo, NUNCA semeia dados de exemplo: o
        visitante anônimo nem tem permissão de escrita, e a migração
        é feita pelo SQL (supabase/seed-migration.sql). Com o modo
        local, mantém o comportamento atual: na primeira abertura
        grava os dados de exemplo e, quando o seed publicado tiver
        uma versão nova, aplica o catálogo e as configurações do
        seed (pedidos e senha do painel são mantidos — veja
        Repo.data.applySeedUpdate). */
    async init(options) {
      if (Loja.Supabase && Loja.Supabase.selectAdapter) {
        await Loja.Supabase.selectAdapter(options && options.forPanel);
      }
      const a = Repo.adapter;
      if (a === Loja.SupabaseAdapter) return;
      if (!(await a.getMeta('initialized'))) await Repo.data.resetToSample();
      if ((await a.getMeta('seedVersion')) !== Loja.Seed.VERSION) await Repo.data.applySeedUpdate();
    },

    settings: {
      async get() {
        const stored = (await Repo.adapter.getSettings()) || {};
        const d = Loja.Seed.DEFAULT_SETTINGS;
        return Object.assign({}, d, stored, { colors: Object.assign({}, d.colors, stored.colors || {}) });
      },
      async save(patch) {
        const current = await Repo.settings.get();
        const next = Object.assign({}, current, patch, {
          colors: Object.assign({}, current.colors, (patch && patch.colors) || {}),
        });
        await Repo.adapter.saveSettings(next);
        return next;
      },
    },

    categories: {
      async list() { return (await Repo.adapter.getAll('categories')).sort(byName); },
      async get(id) { return Repo.adapter.getOne('categories', id); },
      async save(cat) {
        const item = { id: cat.id || uid('cat'), name: String(cat.name || '').trim() };
        await Repo.adapter.put('categories', item);
        return item;
      },
      async remove(id) { await Repo.adapter.remove('categories', id); },
    },

    products: {
      async list() {
        return (await Repo.adapter.getAll('products')).map(normalizeProduct)
          .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
      },
      async get(id) {
        const p = await Repo.adapter.getOne('products', id);
        return p ? normalizeProduct(p) : null;
      },
      async save(product) {
        const now = new Date().toISOString();
        const existing = product.id ? await Repo.adapter.getOne('products', product.id) : null;
        const item = normalizeProduct(Object.assign({}, existing || {}, product, {
          id: product.id || uid('prod'),
          createdAt: (existing && existing.createdAt) || now,
          updatedAt: now,
        }));
        await Repo.adapter.put('products', item);
        return item;
      },
      async setStock(id, stock) {
        const p = await Repo.products.get(id);
        if (!p) throw new Error('Produto não encontrado.');
        p.stock = Math.max(0, Math.floor(num(stock)));
        return Repo.products.save(p);
      },
      async remove(id) { await Repo.adapter.remove('products', id); },
    },

    orders: {
      async list() {
        return (await Repo.adapter.getAll('orders')).map(normalizeOrder)
          .sort((a, b) => num(b.number) - num(a.number));
      },
      async get(id) {
        const o = await Repo.adapter.getOne('orders', id);
        return o ? normalizeOrder(o) : null;
      },
      async nextNumber() {
        const all = await Repo.adapter.getAll('orders');
        const fromMeta = num(await Repo.adapter.getMeta('orderSeq'));
        const fromData = all.reduce((m, o) => Math.max(m, num(o.number)), 0);
        const next = Math.max(fromMeta, fromData) + 1;
        await Repo.adapter.setMeta('orderSeq', next);
        return next;
      },
    },

    data: {
      async exportAll() {
        const data = await Repo.adapter.exportAll();
        return Object.assign({ app: 'loja-roupas', version: 1, exportedAt: new Date().toISOString() }, data);
      },
      async importAll(data) {
        if (!data || typeof data !== 'object' || !Array.isArray(data.products) || !Array.isArray(data.categories)) {
          throw new Error('Arquivo inválido. Use um backup exportado por este painel.');
        }
        await Repo.adapter.importAll({
          settings: data.settings || null,
          categories: data.categories,
          products: data.products.map(normalizeProduct),
          orders: (data.orders || []).map(normalizeOrder),
        });
        await Repo.adapter.setMeta('initialized', true);
        /* Marca o backup restaurado como "versão atual" para a
           próxima abertura não substituí-lo pelo seed do site. */
        await Repo.adapter.setMeta('seedVersion', Loja.Seed.VERSION);
      },
      async resetToSample() {
        const s = Loja.Seed.build();
        await Repo.adapter.importAll(s);
        await Repo.adapter.setMeta('initialized', true);
        await Repo.adapter.setMeta('orderSeq', 0);
        await Repo.adapter.setMeta('seedVersion', Loja.Seed.VERSION);
      },
      /**
       * Aplica o catálogo e as configurações do seed publicado,
       sem tocar nos pedidos (nem apagar, nem renumerar) e sem
       tocar na senha do painel (que fica em outra chave).
       Roda sozinho quando a versão do seed muda.
       */
      async applySeedUpdate() {
        const s = Loja.Seed.build();
        const orders = await Repo.adapter.getAll('orders');
        await Repo.adapter.importAll({
          settings: s.settings,
          categories: s.categories,
          products: s.products.map(normalizeProduct),
          orders: orders.map(normalizeOrder),
        });
        await Repo.adapter.setMeta('seedVersion', Loja.Seed.VERSION);
      },
      /** Remove produtos, categorias e pedidos, mantendo as configurações da loja. */
      async clearCatalogAndOrders() {
        await Repo.adapter.importAll({ products: [], categories: [], orders: [] });
        await Repo.adapter.setMeta('orderSeq', 0);
      },
    },
  };

  /* ---------- regras de negócio ---------- */
  const Domain = {
    ORDER_STATUSES, COUNTED_STATUSES, statusLabel, orderTotal, normalizeOrder,

    effectivePrice(p) {
      return p.promoPrice != null && p.promoPrice > 0 && p.promoPrice < p.price ? p.promoPrice : p.price;
    },
    isPromo(p) { return Domain.effectivePrice(p) < p.price; },
    discountPercent(p) {
      return Domain.isPromo(p) ? Math.round((1 - Domain.effectivePrice(p) / p.price) * 100) : 0;
    },
    isLowStock(p, threshold) { return p.stock <= threshold; },

    /**
     * Salva um pedido aplicando a regra de estoque:
     * - ao entrar em um status "contado" (Confirmado em diante) baixa o estoque;
     * - ao voltar para Aguardando ou Cancelado devolve o estoque;
     * - se os itens mudarem num pedido já confirmado, o estoque é reajustado.
     * Lança erro (sem gravar nada) se faltar estoque.
     */
    async saveOrder(input) {
      const prev = input.id ? await Repo.orders.get(input.id) : null;
      const order = normalizeOrder(Object.assign({}, prev || {}, input));
      const now = new Date().toISOString();
      order.updatedAt = now;
      if (!prev) {
        order.id = uid('ord');
        order.number = await Repo.orders.nextNumber();
        order.createdAt = now;
      }

      const shouldDeduct = COUNTED_STATUSES.has(order.status);
      const products = await Repo.products.list();
      const map = new Map(products.map((p) => [p.id, { ...p }]));
      const touched = new Set();

      if (prev && prev.stockDeducted) {
        prev.items.forEach((i) => {
          const p = i.productId && map.get(i.productId);
          if (p) { p.stock += i.qty; touched.add(p.id); }
        });
      }
      if (shouldDeduct) {
        for (const i of order.items) {
          const p = i.productId && map.get(i.productId);
          if (!p) continue;
          if (p.stock < i.qty) {
            throw new Error(`Estoque insuficiente para "${p.name}": disponível ${p.stock}, pedido ${i.qty}.`);
          }
          p.stock -= i.qty; touched.add(p.id);
        }
      }
      order.stockDeducted = shouldDeduct;

      for (const id of touched) await Repo.products.save(map.get(id));
      await Repo.adapter.put('orders', order);
      return order;
    },

    async changeOrderStatus(id, status) {
      const o = await Repo.orders.get(id);
      if (!o) throw new Error('Pedido não encontrado.');
      return Domain.saveOrder(Object.assign({}, o, { status }));
    },

    async deleteOrder(id) {
      const o = await Repo.orders.get(id);
      if (!o) return;
      if (o.stockDeducted) {
        const products = await Repo.products.list();
        for (const i of o.items) {
          const p = products.find((x) => x.id === i.productId);
          if (p) { p.stock += i.qty; await Repo.products.save(p); }
        }
      }
      await Repo.adapter.remove('orders', id);
    },

    /** Indicadores do painel. */
    async stats() {
      const [products, orders, settings] = await Promise.all([Repo.products.list(), Repo.orders.list(), Repo.settings.get()]);
      const counted = orders.filter((o) => COUNTED_STATUSES.has(o.status));
      const top = new Map();
      counted.forEach((o) => o.items.forEach((i) => {
        const key = i.productId || 'x:' + i.name;
        const t = top.get(key) || { name: i.name, qty: 0, revenue: 0 };
        t.qty += i.qty; t.revenue += i.qty * i.unitPrice;
        top.set(key, t);
      }));
      return {
        totalProducts: products.length,
        activeProducts: products.filter((p) => p.active).length,
        lowStock: products.filter((p) => Domain.isLowStock(p, settings.lowStockThreshold)),
        ordersCount: orders.length,
        awaiting: orders.filter((o) => o.status === 'aguardando').length,
        salesTotal: counted.reduce((s, o) => s + o.total, 0),
        topProducts: Array.from(top.values()).sort((a, b) => b.qty - a.qty || b.revenue - a.revenue).slice(0, 5),
        recentOrders: orders.slice(0, 6),
        threshold: settings.lowStockThreshold,
      };
    },
  };

  Loja.Repo = Repo;
  Loja.Domain = Domain;
})(window);
