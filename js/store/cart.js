/* =========================================================
   cart.js — carrinho do cliente (fica salvo no navegador)
   Guarda só produto + tamanho + cor + quantidade. Preços e
   nomes são lidos do catálogo na hora, então o carrinho
   nunca mostra um valor desatualizado.
   ========================================================= */
(function (global) {
  'use strict';
  const Loja = (global.Loja = global.Loja || {});
  const KEY = 'loja:cart';

  const valid = (i) => i && i.productId && Number.isInteger(i.qty) && i.qty > 0;
  const keyOf = (productId, size, color) => [productId, size || '', color || ''].join('|');

  function load() {
    try {
      const v = JSON.parse(global.localStorage.getItem(KEY));
      return Array.isArray(v) ? v.filter(valid) : [];
    } catch (e) { return []; }
  }
  let items = load();

  function save() {
    try { global.localStorage.setItem(KEY, JSON.stringify(items)); } catch (e) { /* sem espaço: mantém em memória */ }
    document.dispatchEvent(new CustomEvent('cart:change'));
  }

  // atualiza quando o carrinho é alterado em outra aba
  global.addEventListener('storage', (ev) => {
    if (ev.key === KEY) { items = load(); document.dispatchEvent(new CustomEvent('cart:change')); }
  });

  const qtyOfProduct = (productId) => items.filter((i) => i.productId === productId).reduce((s, i) => s + i.qty, 0);

  const Cart = {
    keyOf,
    count() { return items.reduce((s, i) => s + i.qty, 0); },
    isEmpty() { return items.length === 0; },

    /** Linhas prontas para exibir, com dados atuais do catálogo. */
    lines(products) {
      const { effectivePrice } = Loja.Domain;
      return items.map((i) => {
        const product = products.find((p) => p.id === i.productId);
        if (!product) return null;
        const unitPrice = effectivePrice(product);
        return {
          key: keyOf(i.productId, i.size, i.color), product, size: i.size, color: i.color,
          qty: i.qty, unitPrice, subtotal: Math.round(unitPrice * i.qty * 100) / 100,
        };
      }).filter(Boolean);
    },
    total(products) { return Math.round(Cart.lines(products).reduce((s, l) => s + l.subtotal, 0) * 100) / 100; },

    add(product, size, color, qty = 1) {
      if (!product.active || product.stock <= 0) return { ok: false, message: 'Este produto está esgotado.' };
      const inCart = qtyOfProduct(product.id);
      if (inCart + qty > product.stock) {
        const left = Math.max(0, product.stock - inCart);
        return {
          ok: false,
          message: left === 0
            ? `Você já colocou no carrinho todas as ${product.stock} unidades disponíveis.`
            : `Só dá para adicionar mais ${left} unidade${left > 1 ? 's' : ''} deste produto.`,
        };
      }
      const key = keyOf(product.id, size, color);
      const found = items.find((i) => keyOf(i.productId, i.size, i.color) === key);
      if (found) found.qty += qty; else items.push({ productId: product.id, size: size || '', color: color || '', qty });
      save();
      return { ok: true };
    },

    setQty(key, qty, products) {
      const item = items.find((i) => keyOf(i.productId, i.size, i.color) === key);
      if (!item) return { ok: false, message: '' };
      if (qty <= 0) return Cart.remove(key);
      const product = products.find((p) => p.id === item.productId);
      const others = qtyOfProduct(item.productId) - item.qty;
      const max = product ? Math.max(0, product.stock - others) : qty;
      if (qty > max) {
        item.qty = Math.max(1, max); save();
        return { ok: false, message: `Só temos ${product.stock} unidade${product.stock > 1 ? 's' : ''} em estoque.` };
      }
      item.qty = qty; save();
      return { ok: true };
    },

    remove(key) {
      items = items.filter((i) => keyOf(i.productId, i.size, i.color) !== key);
      save();
      return { ok: true };
    },
    clear() { items = []; save(); },

    /**
     * Confere o carrinho com o catálogo atual: remove o que saiu da loja ou esgotou
     * e reduz quantidades acima do estoque. Retorna a lista de avisos para o cliente.
     */
    sync(products) {
      const notes = [];
      const next = [];
      const used = new Map();
      items.forEach((i) => {
        const p = products.find((x) => x.id === i.productId);
        if (!p || !p.active) { notes.push('Um produto do carrinho não está mais à venda e foi removido.'); return; }
        if (p.stock <= 0) { notes.push(`"${p.name}" esgotou e foi removido do carrinho.`); return; }
        const taken = used.get(p.id) || 0;
        const allowed = p.stock - taken;
        if (allowed <= 0) return;
        const qty = Math.min(i.qty, allowed);
        if (qty < i.qty) notes.push(`A quantidade de "${p.name}" foi ajustada para o estoque disponível (${qty}).`);
        used.set(p.id, taken + qty);
        next.push(Object.assign({}, i, { qty }));
      });
      const changed = JSON.stringify(next) !== JSON.stringify(items);
      if (changed) { items = next; save(); }
      return notes;
    },
  };

  Loja.Cart = Cart;
})(window);
