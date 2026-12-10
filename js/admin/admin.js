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
    const root = qs('#auth');
    qs('#app').hidden = true;
    root.hidden = false;
    document.title = 'Acesso — Painel';
    const name = esc((Admin.settings && Admin.settings.storeName) || 'Loja');
    const dbDown = !(Loja.Supabase && Loja.Supabase.client) || Loja.Supabase.mode === 'unavailable';
    root.innerHTML = `
      <div class="auth__card">
        <p class="auth__brand">${name}</p>
        <h1 class="auth__title">Entrar no painel</h1>
        <p class="muted">Use o e-mail e a senha de administrador cadastrados no Supabase.</p>
        ${dbDown ? '<div class="notice notice--error"><b>Não foi possível conectar ao banco de dados.</b><br>A loja continua funcionando para os visitantes. Verifique a conexão e recarregue a página.</div>' : ''}
        <form id="auth-form" class="stack" novalidate>
          <div class="field" data-f="email"><label for="a-email">E-mail</label>
            <input id="a-email" name="email" type="email" autocomplete="username" inputmode="email"><p class="error-msg" hidden></p></div>
          <div class="field" data-f="pw"><label for="a-pw">Senha</label>
            <input id="a-pw" name="pw" type="password" autocomplete="current-password"><p class="error-msg" hidden></p></div>
          <button class="btn btn--primary btn--lg btn--block" type="submit" ${dbDown ? 'disabled' : ''}>Entrar</button>
        </form>
        <button type="button" class="linklike" data-forgot>Esqueci a senha</button>
        <p class="auth__note">O acesso é validado pelo servidor (Supabase Auth). Só entra quem está na lista de administradores da loja.</p>
        <a class="auth__back" href="index.html">← Voltar para a loja</a>
      </div>`;
    const form = qs('#auth-form');
    const err = (n, m) => {
      const f = qs(`[data-f="${n}"]`, form); if (!f) return;
      f.classList.toggle('has-error', !!m);
      const e = qs('.error-msg', f); e.hidden = !m; e.textContent = m || '';
    };
    form.addEventListener('input', () => { err('email', ''); err('pw', ''); });
    form.addEventListener('submit', async (ev) => {
      ev.preventDefault();
      const email = form.email.value.trim();
      const pw = form.pw.value;
      const btn = qs('button[type=submit]', form);
      err('email', ''); err('pw', '');
      try {
        if (!email) return err('email', 'Informe o e-mail.');
        if (!pw) return err('pw', 'Digite a senha.');
        btn.disabled = true;
        const r = await Auth.login(email, pw);
        if (r.ok) start();
        else if (r.notAdmin) err('pw', 'Este usuário não é administrador da loja.');
        else err('pw', 'E-mail ou senha inválidos.');
      } catch (e) { err('pw', Admin.errorText(e)); }
      btn.disabled = false;
    });
    const forgot = qs('[data-forgot]', root);
    if (forgot) forgot.addEventListener('click', async () => {
      const email = form.email.value.trim();
      if (!email) { err('email', 'Digite o e-mail acima para receber o link.'); qs('#a-email', form).focus(); return; }
      forgot.disabled = true;
      try {
        await Auth.sendResetEmail(email);
        toast('Link de redefinição enviado para ' + email + '. Verifique a caixa de entrada (e o spam).');
      } catch (e) { Admin.fail(e); }
      forgot.disabled = false;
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
    await Auth.refresh();
    await Admin.loadSettings();
    if (!Auth.isLoggedIn()) { showLogin(); return; }
    shell();
    await renderPage();
  }

  async function boot() {
    try {
      await Repo.init({ forPanel: true });
      await Admin.loadSettings();
    } catch (e) {
      qs('#auth').hidden = false;
      qs('#auth').innerHTML = `<div class="auth__card"><h1 class="auth__title">Não foi possível abrir o painel</h1><p class="muted">Não foi possível conectar ao banco de dados. A loja continua funcionando para os visitantes. Verifique a conexão e recarregue a página.</p></div>`;
      return;
    }
    if (Loja.Supabase && Loja.Supabase.mode === 'unavailable') {
      qs('#auth').hidden = false;
      qs('#auth').innerHTML = `<div class="auth__card"><h1 class="auth__title">Banco de dados fora do ar</h1><p class="muted">Não foi possível conectar ao Supabase (projeto pausado, sem conexão ou erro ao carregar). A loja continua funcionando para os visitantes no modo local. Verifique o projeto no painel do Supabase e recarregue.</p></div>`;
      return;
    }
    window.addEventListener('hashchange', () => { if (Auth.isLoggedIn()) renderPage(); });
    await start();
  }

  document.addEventListener('DOMContentLoaded', boot);
})(window);
