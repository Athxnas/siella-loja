/* =========================================================
   supabase-adapter.js — adaptador do banco (Supabase)

   Implementa a MESMA interface do LocalAdapter (veja
   js/core/storage.js): getAll, getOne, put, putMany,
   remove, getSettings, saveSettings, getMeta, setMeta,
   exportAll, importAll, clearAll. As telas só falam com
   Loja.Repo, então nada nelas precisa mudar.

   Conversão snake_case ↔ camelCase (promo_price ↔
   promoPrice, category_id ↔ categoryId, created_at ↔
   createdAt, updated_at ↔ updatedAt); customer e items
   dos pedidos passam como jsonb.

   Seleção com fallback (Loja.Supabase.selectAdapter):
   - banco acessível E com produtos → SupabaseAdapter;
   - banco fora do ar (CDN fora, projeto pausado, sem
     rede) OU banco vazio (migração ainda não rodada) →
     LocalAdapter (comportamento atual, seed local).
   A loja NUNCA fica em branco por causa do banco.
   No painel, o banco acessível (mesmo vazio) sempre
   vence, para o admin ver o banco real e o aviso de
   migração — o painel não funciona sem o banco.
   ========================================================= */
(function (global) {
  'use strict';
  const Loja = (global.Loja = global.Loja || {});
  const cfg = Loja.SupabaseConfig || {};

  let client = null;
  if (global.supabase && global.supabase.createClient && cfg.url && cfg.anonKey) {
    try {
      client = global.supabase.createClient(cfg.url, cfg.anonKey);
    } catch (e) {
      client = null;
    }
  }

  /* ---------- conversão banco ↔ app ---------- */
  const toAppCategory = (r) => r && { id: r.id, name: r.name };
  const toRowCategory = (c) => ({ id: c.id, name: c.name });

  const toAppProduct = (r) => r && {
    id: r.id,
    name: r.name,
    description: r.description || '',
    price: Number(r.price),
    promoPrice: r.promo_price == null ? null : Number(r.promo_price),
    categoryId: r.category_id || '',
    images: Array.isArray(r.images) ? r.images : [],
    sizes: Array.isArray(r.sizes) ? r.sizes : [],
    colors: Array.isArray(r.colors) ? r.colors : [],
    stock: r.stock,
    active: r.active !== false,
    featured: !!r.featured,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
  const toRowProduct = (p) => ({
    id: p.id,
    name: p.name,
    description: p.description || '',
    price: p.price,
    promo_price: p.promoPrice,
    category_id: p.categoryId || null,
    images: p.images || [],
    sizes: p.sizes || [],
    colors: p.colors || [],
    stock: p.stock,
    active: p.active !== false,
    featured: !!p.featured,
    created_at: p.createdAt,
    updated_at: p.updatedAt,
  });

  const toAppOrder = (r) => r && {
    id: r.id,
    number: r.number,
    customer: r.customer || {},
    items: r.items || [],
    total: Number(r.total),
    status: r.status,
    source: r.source,
    internalNotes: r.internal_notes || '',
    stockDeducted: !!r.stock_deducted,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
  const toRowOrder = (o) => {
    const row = {
      id: o.id,
      customer: o.customer || {},
      items: o.items || [],
      total: o.total,
      status: o.status,
      source: o.source,
      internal_notes: o.internalNotes || '',
      stock_deducted: !!o.stockDeducted,
      created_at: o.createdAt,
      updated_at: o.updatedAt,
    };
    /* Sem número, o banco gera um (identity "by default"). */
    if (o.number != null) row.number = o.number;
    return row;
  };

  const TABLES = { products: 'products', categories: 'categories', orders: 'orders' };
  const MAPS = {
    products: { fromDb: toAppProduct, toDb: toRowProduct },
    categories: { fromDb: toAppCategory, toDb: toRowCategory },
    orders: { fromDb: toAppOrder, toDb: toRowOrder },
  };

  function fail(res, what) {
    const msg = (res.error && res.error.message) || 'erro desconhecido';
    if (/row-level security|permission denied|not authorized|JWT/i.test(msg)) {
      throw new Error('Sem permissão para ' + what + '. Entre no painel com o e-mail e a senha de administrador.');
    }
    throw new Error('Falha ao ' + what + ': ' + msg);
  }

  /* ---------- adaptador ---------- */
  const SupabaseAdapter = {
    name: 'supabase',

    async getAll(collection) {
      const res = await client.from(TABLES[collection]).select('*');
      if (res.error) fail(res, 'ler ' + collection);
      return (res.data || []).map(MAPS[collection].fromDb);
    },

    async getOne(collection, id) {
      const res = await client.from(TABLES[collection]).select('*').eq('id', id).maybeSingle();
      if (res.error) fail(res, 'ler ' + collection);
      return res.data ? MAPS[collection].fromDb(res.data) : null;
    },

    async put(collection, item) {
      const row = MAPS[collection].toDb(item);
      const res = await client.from(TABLES[collection]).upsert(row, { onConflict: 'id' }).select().single();
      if (res.error) fail(res, 'salvar em ' + collection);
      return MAPS[collection].fromDb(res.data);
    },

    async putMany(collection, items) {
      if (!items.length) return [];
      const rows = items.map(MAPS[collection].toDb);
      const res = await client.from(TABLES[collection]).upsert(rows, { onConflict: 'id' }).select();
      if (res.error) fail(res, 'salvar em ' + collection);
      return (res.data || []).map(MAPS[collection].fromDb);
    },

    async remove(collection, id) {
      const res = await client.from(TABLES[collection]).delete().eq('id', id);
      if (res.error) fail(res, 'remover de ' + collection);
    },

    async getSettings() {
      const res = await client.from('settings').select('data').eq('id', 1).maybeSingle();
      if (res.error) fail(res, 'ler as configurações');
      return res.data ? res.data.data : null;
    },

    async saveSettings(settings) {
      const res = await client.from('settings').upsert({ id: 1, data: settings }, { onConflict: 'id' }).select().single();
      if (res.error) fail(res, 'salvar as configurações');
      return res.data.data;
    },

    async getMeta(key) {
      const res = await client.from('meta').select('value').eq('key', key).maybeSingle();
      if (res.error) fail(res, 'ler metadados');
      return res.data ? res.data.value : null;
    },

    async setMeta(key, value) {
      const res = await client.from('meta').upsert({ key, value }, { onConflict: 'key' }).select().single();
      if (res.error) fail(res, 'salvar metadados');
      return res.data.value;
    },

    async exportAll() {
      const [settings, products, categories, orders] = await Promise.all([
        this.getSettings(), this.getAll('products'), this.getAll('categories'), this.getAll('orders'),
      ]);
      return { settings, products, categories, orders };
    },

    /* Mesma semântica do LocalAdapter: substitui o conteúdo
       inteiro das coleções (apaga o que não está nos dados). */
    async importAll(data) {
      for (const c of ['categories', 'products', 'orders']) {
        const del = await client.from(TABLES[c]).delete().neq('id', '');
        if (del.error) fail(del, 'substituir ' + c);
        const items = Array.isArray(data[c]) ? data[c] : [];
        if (items.length) await this.putMany(c, items);
      }
      if (data.settings) await this.saveSettings(data.settings);
    },

    async clearAll() {
      const wipes = [
        client.from('products').delete().neq('id', ''),
        client.from('categories').delete().neq('id', ''),
        client.from('orders').delete().neq('id', ''),
        client.from('settings').delete().neq('id', 0),
        client.from('meta').delete().neq('key', ''),
      ];
      for (const res of await Promise.all(wipes)) {
        if (res.error) fail(res, 'apagar os dados');
      }
    },
  };

  /* ---------- seleção com fallback ---------- */
  const Supabase = {
    client,
    /** 'supabase' | 'local' | 'unavailable' (só faz sentido após selectAdapter). */
    mode: client ? 'local' : 'unavailable',
    reachable: false,
    dbEmpty: false,
    _selected: false,

    /** Probe barato: lê a linha de configurações e conta os produtos. */
    async probe() {
      if (!client) return { reachable: false, hasData: false };
      const timeout = new Promise((_, reject) => setTimeout(() => reject(new Error('tempo esgotado')), 6000));
      try {
        const [s, p] = await Promise.race([
          Promise.all([
            client.from('settings').select('id').eq('id', 1).maybeSingle(),
            client.from('products').select('id', { count: 'exact', head: true }),
          ]),
          timeout,
        ]);
        if (s.error) throw s.error;
        if (p.error) throw p.error;
        return { reachable: true, hasData: (p.count || 0) > 0, productCount: p.count || 0 };
      } catch (e) {
        return { reachable: false, hasData: false, error: e };
      }
    },

    /**
     * Escolhe o adaptador (idempotente, roda uma vez por abertura).
     * forPanel: no painel, o banco acessível (mesmo vazio) sempre
     * vence — o admin precisa ver o banco real e o aviso de
     * migração. Na loja, banco vazio cai para o modo local.
     */
    async selectAdapter(forPanel) {
      if (this._selected) return this.mode;
      this._selected = true;
      const probe = await this.probe();
      this.reachable = probe.reachable;
      this.dbEmpty = probe.reachable && !probe.hasData;
      if (probe.reachable && (probe.hasData || forPanel)) {
        Loja.Repo.use(SupabaseAdapter);
        this.mode = 'supabase';
      } else if (forPanel) {
        this.mode = 'unavailable';
      } else {
        Loja.Repo.use(Loja.LocalAdapter);
        this.mode = 'local';
      }
      return this.mode;
    },
  };

  Loja.Supabase = Supabase;
  Loja.SupabaseAdapter = SupabaseAdapter;
})(window);
