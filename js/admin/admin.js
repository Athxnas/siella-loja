/* =========================================================
   admin.js — estrutura do painel: login, menu lateral, rotas
   Cada tela fica em js/admin/pages/*.js e se registra com
   Loja.Admin.register(chave, { title, icon, render, mount })
   ========================================================= */
(function (global) {
  'use strict';
  const Loja = (global.Loja = global.Loja || {});
  const { U, Icons, Repo, Theme, Auth } = Loja;
  const { esc, qs, qsa, toast } = U;

  const pages = {};
  const ORDER = ['dashboard', 'produtos', 'categorias', 'pedidos', 'personalizar', 'dados'];
  const Admin = (Loja.Admin = {
    pages,
    settings: null,
    register(key, def) { pages[key] = def; },
    /** Redesenha a tela atual (depois de salvar algo). */
    refresh() { return renderPage({ keepScroll: true }); },
    async loadSettings() {
      Admin.settings = await Repo.settings.get();
      Theme.apply(Admin.settings);
      return Admin.settings;
    },
  });

  /** Mensagem de erro amigável para exibir ao usuário. */
  Admin.errorText = (e) => (e && e.message) || 'Algo deu errado. Tente de novo.';
  Admin.fail = (e) => { toast(Admin.errorText(e), 'error'); };

  /* ---------- login ---------- */
  function showLogin() {
    const setup = !Auth.hasPassword();
    const root = qs('#auth');
    qs('#app').hidden = true;
    root.hidden = false;
    document.title = 'Acesso — Painel';
    const name = esc((Admin.settings && Admin.settings.storeName) || 'Loja');
    root.innerHTML = `
      <div class="auth__card">
        <p class="auth__brand">${name}</p>
        <h1 class="auth__title">${setup ? 'Crie a senha do painel' : 'Entrar no painel'}</h1>
        <p class="muted">${setup
          ? 'Primeiro acesso. Escolha uma senha com pelo menos 8 caracteres para abrir o painel neste navegador.'
          : 'Digite a senha para gerenciar a loja.'}</p>
        <form id="auth-form" class="stack" novalidate>
          <div class="field" data-f="pw"><label for="a-pw">${setup ? 'Nova senha' : 'Senha'}</label>
            <input id="a-pw" name="pw" type="password" autocomplete="${setup ? 'new-password' : 'current-password'}"><p class="error-msg" hidden></p></div>
          ${setup ? `<div class="field" data-f="pw2"><label for="a-pw2">Repita a senha</label>
            <input id="a-pw2" name="pw2" type="password" autocomplete="new-password"><p class="error-msg" hidden></p></div>` : ''}
          <button class="btn btn--primary btn--lg btn--block" type="submit">${setup ? 'Criar senha e entrar' : 'Entrar'}</button>
        </form>
        ${setup ? '' : '<button type="button" class="linklike" data-forgot>Esqueci a senha</button>'}
        <p class="auth__note">Proteção local, só para este navegador. Para publicar a loja de verdade, o acesso precisa ser validado por um servidor (veja o README).</p>
        <a class="auth__back" href="index.html">← Voltar para a loja</a>
      </div>`;
    const form = qs('#auth-form');
    const err = (n, m) => {
      const f = qs(`[data-f="${n}"]`, form); if (!f) return;
      f.classList.toggle('has-error', !!m);
      const e = qs('.error-msg', f); e.hidden = !m; e.textContent = m || '';
    };
    form.addEventListener('input', () => { err('pw', ''); err('pw2', ''); });
    form.addEventListener('submit', async (ev) => {
      ev.preventDefault();
      const pw = form.pw.value;
      const btn = qs('button[type=submit]', form);
      err('pw', ''); err('pw2', '');
      try {
        if (setup) {
          if (pw.length < 8) return err('pw', 'Use pelo menos 8 caracteres.');
          if (pw !== form.pw2.value) return err('pw2', 'As senhas não são iguais.');
          btn.disabled = true;
          await Auth.setPassword(pw);
          start();
        } else {
          if (!pw) return err('pw', 'Digite a senha.');
          btn.disabled = true;
          const r = await Auth.login(pw);
          if (r.ok) start();
          else err('pw', r.wait ? `Muitas tentativas. Aguarde ${r.wait} segundos.` : 'Senha incorreta.');
        }
      } catch (e) { err('pw', Admin.errorText(e)); }
      btn.disabled = false;
    });
    const forgot = qs('[data-forgot]', root);
    if (forgot) forgot.addEventListener('click', async () => {
      const ok = await U.confirmDialog({
        title: 'Redefinir a senha', danger: true, confirmLabel: 'Apagar senha',
        message: 'Esta versão guarda a senha só neste navegador. Para redefinir, a senha atual é apagada e você cria outra. Os produtos e pedidos não são afetados. Qualquer pessoa com acesso a este navegador pode fazer isso — por isso ela não substitui a segurança de um servidor.',
      });
      if (ok) { Auth.resetPassword(); showLogin(); }
    });
    qs('input', form).focus();
  }

  /* ---------- estrutura ---------- */
  function shell() {
    const s = Admin.settings;
    qs('#auth').hidden = true;
    const app = qs('#app');
    app.hidden = false;
    app.innerHTML = `
      <aside class="side" id="side" aria-label="Menu do painel">
        <div class="side__brand">
          ${s.logo ? `<img src="${esc(s.logo)}" alt="" class="side__logo">` : ''}
          <div><p class="side__name">${esc(s.storeName)}</p><p class="side__sub">Painel da loja</p></div>
        </div>
        <nav class="side__nav">
          ${ORDER.map((k) => `<a href="#/${k}" data-page="${k}">${Icons[pages[k].icon] || ''}<span>${esc(pages[k].title)}</span><i class="badge" data-badge="${k}" hidden></i></a>`).join('')}
        </nav>
        <div class="side__foot">
          <a class="side__link" href="index.html" target="_blank" rel="noopener">${Icons.external}<span>Ver a loja</span></a>
          <button type="button" class="side__link" data-logout>${Icons.logout}<span>Sair</span></button>
        </div>
      </aside>
      <div class="side-scrim" data-side-close></div>
      <div class="main">
        <header class="topbar">
          <button class="icon-btn side-toggle" type="button" data-side-open aria-label="Abrir menu">${Icons.menu}</button>
          <h1 class="topbar__title" id="page-title"></h1>
          <div class="topbar__actions" id="page-actions"></div>
        </header>
        <main id="page" class="page" tabindex="-1"></main>
      </div>`;
    app.addEventListener('click', (ev) => {
      if (ev.target.closest('[data-side-open]')) document.body.classList.add('side-open');
      else if (ev.target.closest('[data-side-close]') || ev.target.closest('.side__nav a')) document.body.classList.remove('side-open');
      else if (ev.target.closest('[data-logout]')) { Auth.logout(); location.hash = ''; showLogin(); }
    });
  }

  async function updateBadges() {
    try {
      const [orders] = await Promise.all([Repo.orders.list()]);
      const n = orders.filter((o) => o.status === 'aguardando').length;
      const b = qs('[data-badge="pedidos"]');
      if (b) { b.textContent = String(n); b.hidden = n === 0; b.title = n + (n === 1 ? ' pedido aguardando confirmação' : ' pedidos aguardando confirmação'); }
    } catch (e) { /* ignora */ }
  }

  let token = 0;
  async function renderPage({ keepScroll = false } = {}) {
    if (!Auth.isLoggedIn()) { showLogin(); return; }
    const key = (location.hash.replace(/^#\//, '') || 'dashboard').split('?')[0];
    const def = pages[key] || pages.dashboard;
    const current = pages[key] ? key : 'dashboard';
    const my = ++token;
    qsa('.side__nav a').forEach((a) => {
      if (a.dataset.page === current) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    qs('#page-title').textContent = def.title;
    document.title = `${def.title} — Painel`;
    const el = qs('#page');
    const y = window.scrollY;
    try {
      const out = await def.render();
      if (my !== token) return;
      // troca o nó para descartar ouvintes antigos
      const fresh = el.cloneNode(false);
      el.replaceWith(fresh);
      fresh.innerHTML = out.html;
      qs('#page-actions').innerHTML = out.actions || '';
      if (def.mount) def.mount(fresh, out.ctx);
    } catch (e) {
      console.error(e);
      qs('#page').innerHTML = `<div class="notice notice--error"><b>Não foi possível abrir esta tela.</b><br>${esc(Admin.errorText(e))}</div>`;
    }
    updateBadges();
    if (keepScroll) window.scrollTo(0, y); else { window.scrollTo(0, 0); qs('#page').focus({ preventScroll: true }); }
  }

  async function start() {
    await Admin.loadSettings();
    if (!Auth.isLoggedIn()) { showLogin(); return; }
    shell();
    await renderPage();
  }

  async function boot() {
    try {
      await Repo.init();
      await Admin.loadSettings();
    } catch (e) {
      qs('#auth').hidden = false;
      qs('#auth').innerHTML = `<div class="auth__card"><h1 class="auth__title">Não foi possível abrir o painel</h1><p class="muted">O navegador bloqueou o armazenamento local. Ative o armazenamento do site e recarregue.</p></div>`;
      return;
    }
    window.addEventListener('hashchange', () => { if (Auth.isLoggedIn()) renderPage(); });
    await start();
  }

  document.addEventListener('DOMContentLoaded', boot);
})(window);
