/* =========================================================
   utils.js — funções utilitárias compartilhadas (loja + painel)
   ========================================================= */
(function (global) {
  'use strict';
  const Loja = (global.Loja = global.Loja || {});

  /* ---------- texto e formatação ---------- */
  const esc = (s) =>
    String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
  const fmtBRL = (n) => brl.format(Number(n) || 0);
  /** Mesmo que fmtBRL, mas com espaço comum (para mensagens de texto). */
  const fmtBRLPlain = (n) => fmtBRL(n).replace(/ /g, ' ');

  /** Converte "1.234,56", "79,90" ou "79.90" em número. Retorna NaN se inválido. */
  function parseMoney(value) {
    let s = String(value ?? '').trim().replace(/[^\d,.-]/g, '');
    if (!s) return NaN;
    if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
    else if ((s.match(/\./g) || []).length > 1) s = s.replace(/\./g, '');
    const n = parseFloat(s);
    return Number.isFinite(n) ? Math.round(n * 100) / 100 : NaN;
  }
  const moneyInputValue = (n) => (n == null || n === '' ? '' : Number(n).toFixed(2).replace('.', ','));

  const fmtDate = (iso) => {
    if (!iso) return '';
    const d = new Date(iso);
    return d.toLocaleDateString('pt-BR') + ' ' + d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  };
  const fmtDay = (iso) => (iso ? new Date(iso).toLocaleDateString('pt-BR') : '');

  const slug = (s) =>
    String(s || '')
      .normalize('NFD').replace(/[̀-ͯ]/g, '')
      .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

  const uid = (prefix = 'id') => prefix + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

  const digits = (s) => String(s ?? '').replace(/\D/g, '');

  /** Número de WhatsApp para wa.me: só dígitos; adiciona 55 se vier sem o código do país. */
  function normalizeWhats(num) {
    let d = digits(num);
    if (!d) return '';
    if (d.length === 10 || d.length === 11) d = '55' + d;
    return d;
  }

  function instagramUrl(handle) {
    const h = String(handle || '').trim();
    if (!h) return '';
    if (/^https?:\/\//i.test(h)) return h;
    return 'https://instagram.com/' + h.replace(/^@/, '').replace(/^instagram\.com\//i, '');
  }
  const instagramLabel = (handle) => {
    const h = String(handle || '').trim();
    if (!h) return '';
    if (/^https?:\/\//i.test(h)) return '@' + h.replace(/\/+$/, '').split('/').pop();
    return '@' + h.replace(/^@/, '');
  };

  const debounce = (fn, ms = 200) => {
    let t;
    return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); };
  };

  /* ---------- cores ---------- */
  function hexToRgb(hex) {
    let h = String(hex || '').replace('#', '');
    if (h.length === 3) h = h.split('').map((c) => c + c).join('');
    if (!/^[0-9a-f]{6}$/i.test(h)) return { r: 0, g: 0, b: 0 };
    return { r: parseInt(h.slice(0, 2), 16), g: parseInt(h.slice(2, 4), 16), b: parseInt(h.slice(4, 6), 16) };
  }
  const rgbToHex = ({ r, g, b }) =>
    '#' + [r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
  function luminance(hex) {
    const { r, g, b } = hexToRgb(hex);
    const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
  }
  function contrast(a, b) {
    const la = luminance(a), lb = luminance(b);
    return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
  }
  /** Cor de texto (branco ou quase preto) legível sobre `hex`. */
  const readableOn = (hex) => (contrast(hex, '#ffffff') >= contrast(hex, '#101418') ? '#ffffff' : '#101418');
  function mix(a, b, t) {
    const A = hexToRgb(a), B = hexToRgb(b);
    return rgbToHex({ r: A.r + (B.r - A.r) * t, g: A.g + (B.g - A.g) * t, b: A.b + (B.b - A.b) * t });
  }
  /** amt > 0 clareia, amt < 0 escurece. */
  const shade = (hex, amt) => (amt >= 0 ? mix(hex, '#ffffff', amt) : mix(hex, '#000000', -amt));

  /* ---------- DOM ---------- */
  const qs = (sel, root = document) => root.querySelector(sel);
  const qsa = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  /** Delegação de eventos: on(root, 'click', '[data-action]', (ev, el) => ...) */
  function on(root, type, selector, handler) {
    root.addEventListener(type, (ev) => {
      const el = ev.target.closest(selector);
      if (el && root.contains(el)) handler(ev, el);
    });
  }

  function download(filename, text, mime = 'application/json') {
    const blob = new Blob([text], { type: mime + ';charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = filename;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  }

  async function copyText(text) {
    try { await navigator.clipboard.writeText(text); return true; }
    catch (e) {
      const ta = document.createElement('textarea');
      ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      let ok = false;
      try { ok = document.execCommand('copy'); } catch (_) { /* ignore */ }
      ta.remove();
      return ok;
    }
  }

  /* ---------- ícones (traço, 24x24) ---------- */
  const ic = (d, extra = '') =>
    `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ${extra}>${d}</svg>`;
  const Icons = {
    cart: ic('<path d="M3 4h2.2l2.1 10.2a1.6 1.6 0 0 0 1.6 1.3h8.2a1.6 1.6 0 0 0 1.6-1.2L20.4 8H6.2"/><circle cx="9.5" cy="19.5" r="1.3"/><circle cx="17" cy="19.5" r="1.3"/>'),
    search: ic('<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>'),
    menu: ic('<path d="M4 7h16M4 12h16M4 17h16"/>'),
    close: ic('<path d="M6 6l12 12M18 6 6 18"/>'),
    plus: ic('<path d="M12 5v14M5 12h14"/>'),
    minus: ic('<path d="M5 12h14"/>'),
    trash: ic('<path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a1.5 1.5 0 0 0 1.5 1.4h7A1.5 1.5 0 0 0 17 19l1-12M9 7V4.5h6V7"/>'),
    edit: ic('<path d="M4 20h4L19 9a2.1 2.1 0 0 0-3-3L5 17z"/><path d="m14.5 7.5 3 3"/>'),
    check: ic('<path d="m5 12.5 4.5 4.5L19 7.5"/>'),
    star: ic('<path d="m12 3.5 2.6 5.4 5.9.8-4.3 4.1 1 5.9L12 16.9 6.8 19.7l1-5.9L3.5 9.7l5.9-.8z"/>'),
    starFill: ic('<path d="m12 3.5 2.6 5.4 5.9.8-4.3 4.1 1 5.9L12 16.9 6.8 19.7l1-5.9L3.5 9.7l5.9-.8z" fill="currentColor"/>'),
    arrowLeft: ic('<path d="M19 12H5M11 6l-6 6 6 6"/>'),
    arrowRight: ic('<path d="M5 12h14M13 6l6 6-6 6"/>'),
    chevLeft: ic('<path d="m15 5-7 7 7 7"/>'),
    chevRight: ic('<path d="m9 5 7 7-7 7"/>'),
    whatsapp: `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12.04 2a9.9 9.9 0 0 0-8.5 14.9L2 22l5.25-1.5A9.9 9.9 0 1 0 12.04 2Zm0 1.8a8.1 8.1 0 1 1-4.3 15l-.3-.2-3.1.9.9-3-.2-.3A8.1 8.1 0 0 1 12.04 3.8Zm-3 3.9c-.2 0-.5.1-.7.4-.3.3-1 1-1 2.4s1 2.8 1.2 3c.1.2 2 3.2 5 4.400 2.5 1 3 .8 3.500.7.600-.1 1.800-.7 2-1.400.3-.7.300-1.300.2-1.400-.1-.1-.3-.2-.6-.4l-1.900-.9c-.3-.1-.5-.1-.7.1l-.9 1.100c-.2.2-.3.2-.6.1-.3-.1-1.200-.4-2.300-1.400-.8-.8-1.400-1.700-1.500-2-.2-.3 0-.4.100-.6l.4-.5c.1-.2.2-.3.300-.5.100-.2 0-.4 0-.5l-.9-2.100c-.2-.5-.4-.5-.6-.5h-.5Z"/></svg>`,
    instagram: ic('<rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.2" cy="6.8" r=".6" fill="currentColor"/>'),
    filter: ic('<path d="M4 6h16M7 12h10M10 18h4"/>'),
    image: ic('<rect x="3.5" y="4.5" width="17" height="15" rx="2"/><circle cx="9" cy="10" r="1.6"/><path d="m4 17 5-4.5 3.5 3L16 12l4 4.5"/>'),
    upload: ic('<path d="M12 16V5M7.500 9.500 12 5l4.500 4.500M5 19h14"/>'),
    dashboard: ic('<rect x="3.500" y="3.500" width="7" height="8" rx="1.500"/><rect x="13.500" y="3.500" width="7" height="5" rx="1.500"/><rect x="13.500" y="11.500" width="7" height="9" rx="1.500"/><rect x="3.500" y="14.500" width="7" height="6" rx="1.500"/>'),
    box: ic('<path d="M3.500 7.500 12 3l8.500 4.500v9L12 21l-8.500-4.500z"/><path d="m3.500 7.500 8.500 4.500 8.500-4.500M12 12v9"/>'),
    tag: ic('<path d="M3.500 12.500V4.500a1 1 0 0 1 1-1h8l8 8-9 9z"/><circle cx="8" cy="8" r="1.300"/>'),
    receipt: ic('<path d="M6 3.500h12v17l-3-2-3 2-3-2-3 2z"/><path d="M9 8.500h6M9 12.500h6"/>'),
    palette: ic('<path d="M12 3.500a8.500 8.500 0 1 0 0 17c1.300 0 2-.8 2-1.700 0-1.200-1-1.500-1-2.600 0-.9.700-1.500 1.600-1.500H17a3.500 3.500 0 0 0 3.500-3.500C20.500 6.800 16.700 3.500 12 3.500Z"/><circle cx="7.800" cy="11" r="1"/><circle cx="10.500" cy="7.500" r="1"/><circle cx="15" cy="7.800" r="1"/>'),
    database: ic('<ellipse cx="12" cy="6" rx="7.500" ry="3"/><path d="M4.500 6v6c0 1.700 3.400 3 7.500 3s7.500-1.300 7.500-3V6M4.500 12v6c0 1.700 3.400 3 7.500 3s7.500-1.300 7.500-3v-6"/>'),
    external: ic('<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>'),
    logout: ic('<path d="M10 4H6a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h4M15 8l4 4-4 4M19 12H9"/>'),
    alert: ic('<path d="M12 4 2.800 19.500h18.400z"/><path d="M12 10v4.500M12 17v.1"/>'),
    paste: ic('<rect x="6" y="5" width="12" height="16" rx="2"/><path d="M9 5V3.500h6V5M9 11h6M9 15h4"/>'),
    download: ic('<path d="M12 4v11M7.500 10.500 12 15l4.500-4.500M5 19h14"/>'),
    eye: ic('<path d="M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12z"/><circle cx="12" cy="12" r="2.800"/>'),
    shirt: ic('<path d="M8.500 4 3.500 7l2 4.500 2-1V20h9V10.500l2 1 2-4.500-5-3a3.500 3.500 0 0 1-7 0z"/>'),
    phone: ic('<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6A19.79 19.79 0 0 1 2.12 4.18 2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z"/>'),
    mail: ic('<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-10 6L2 7"/>'),
    pin: ic('<path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/>'),
    clock: ic('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'),
  };

  /* ---------- toasts ---------- */
  function toast(message, type = 'success') {
    let stack = qs('.toast-stack');
    if (!stack) {
      stack = document.createElement('div');
      stack.className = 'toast-stack';
      document.body.appendChild(stack);
    }
    const el = document.createElement('div');
    el.className = 'toast' + (type === 'error' ? ' toast--error' : type === 'info' ? ' toast--info' : '');
    el.setAttribute('role', type === 'error' ? 'alert' : 'status');
    el.textContent = message;
    stack.appendChild(el);
    const ttl = type === 'error' ? 6500 : 3800;
    const remove = () => { el.classList.add('is-leaving'); setTimeout(() => el.remove(), 220); };
    const timer = setTimeout(remove, ttl);
    el.addEventListener('click', () => { clearTimeout(timer); remove(); });
  }

  /* ---------- modais ---------- */
  const modalStack = [];
  document.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape' && modalStack.length) {
      const top = modalStack[modalStack.length - 1];
      if (top.dismissible) top.close();
    }
  });

  /**
   * openModal({ title, body, footer, size, drawer, dismissible, onClose })
   * Retorna { el, root, close }.  `el` é o painel (use qs(..., el) para achar campos).
   */
  function openModal({ title = '', body = '', footer = '', size = 'md', drawer = false, dismissible = true, onClose } = {}) {
    const root = document.createElement('div');
    root.className = drawer ? 'drawer-root' : 'modal-root';
    const titleId = 'm' + Math.random().toString(36).slice(2, 8);
    const panelClass = drawer ? 'drawer' : 'modal modal--' + size;
    root.innerHTML = `
      <div class="modal-backdrop" data-backdrop></div>
      <div class="${panelClass}" role="dialog" aria-modal="true" aria-labelledby="${titleId}">
        <div class="modal__head">
          <h2 class="modal__title" id="${titleId}">${esc(title)}</h2>
          ${dismissible ? `<button type="button" class="icon-btn" data-close aria-label="Fechar">${Icons.close}</button>` : ''}
        </div>
        <div class="modal__body">${body}</div>
        ${footer ? `<div class="modal__foot">${footer}</div>` : ''}
      </div>`;
    document.body.appendChild(root);
    document.body.classList.add('is-locked');
    const el = qs('[role="dialog"]', root);
    const entry = { dismissible, close: null };
    let closed = false;
    const previouslyFocused = document.activeElement;
    entry.close = (result) => {
      if (closed) return;
      closed = true;
      modalStack.splice(modalStack.indexOf(entry), 1);
      root.remove();
      if (!modalStack.length) document.body.classList.remove('is-locked');
      if (previouslyFocused && previouslyFocused.focus) { try { previouslyFocused.focus(); } catch (_) { /* ignore */ } }
      if (onClose) onClose(result);
    };
    modalStack.push(entry);
    root.addEventListener('click', (ev) => {
      if (ev.target.closest('[data-close]')) entry.close();
      else if (dismissible && ev.target.hasAttribute('data-backdrop')) entry.close();
    });
    const first = qs('input:not([type=hidden]):not([type=file]), select, textarea', el);
    setTimeout(() => (first || qs('button', el))?.focus({ preventScroll: true }), 30);
    return { el, root, close: entry.close };
  }

  function confirmDialog({ title = 'Confirmar', message = '', confirmLabel = 'Confirmar', cancelLabel = 'Cancelar', danger = false } = {}) {
    return new Promise((resolve) => {
      let answer = false;
      const m = openModal({
        title, size: 'sm',
        body: `<p>${esc(message)}</p>`,
        footer: `<button type="button" class="btn btn--ghost" data-close>${esc(cancelLabel)}</button>
                 <button type="button" class="btn ${danger ? 'btn--danger' : 'btn--primary'}" data-ok>${esc(confirmLabel)}</button>`,
        onClose: () => resolve(answer),
      });
      qs('[data-ok]', m.el).addEventListener('click', () => { answer = true; m.close(); });
      qs('[data-ok]', m.el).focus();
    });
  }

  Object.assign(Loja, {
    U: {
      esc, fmtBRL, fmtBRLPlain, parseMoney, moneyInputValue, fmtDate, fmtDay, slug, uid, digits, normalizeWhats,
      instagramUrl, instagramLabel, debounce, hexToRgb, rgbToHex, luminance, contrast, readableOn, mix, shade,
      qs, qsa, on, download, copyText, toast, openModal, confirmDialog,
    },
    Icons,
  });
})(window);
