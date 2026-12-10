/* =========================================================
   app.js (loja) — rotas, telas, carrinho e finalização
   Rotas:  #/            página inicial
           #/loja?...    catálogo com filtros
           #/produto/ID  página do produto
           #sobre, #novidades, #contato   âncoras da página inicial
   ========================================================= */
(function (global) {
  'use strict';
  const Loja = global.Loja;
  const { U, Icons, Repo, Domain, Img, Theme, Cart, WhatsApp } = Loja;
  const { esc, fmtBRL, qs, qsa, on, toast } = U;

  const state = { settings: null, products: [], categories: [] };
  const viewEl = () => qs('#view');
  const ANCHORS = ['sobre', 'novidades', 'contato'];

  /* ícones extras da vitrine (traço fino, estilo joalheria) */
  const ic = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const X = {
    heart: ic('<path d="M12 20.5s-7.3-4.2-9.3-9C1.4 8.300 3.400 5 6.800 5c2 0 3.500 1.100 5.200 3.100C13.700 6.100 15.200 5 17.200 5c3.400 0 5.400 3.300 4.100 6.500-2 4.800-9.300 9-9.300 9z"/>'),
    truck: ic('<path d="M2.500 6.500h11v10h-11zM13.500 10h4l3 3v3.500h-7"/><circle cx="7" cy="18" r="1.700"/><circle cx="17" cy="18" r="1.700"/>'),
    chat: ic('<path d="M4 5h16v11H9.500L5 20v-4H4z"/><path d="M8 9.500h8M8 12.500h5"/>'),
    card: ic('<rect x="2.500" y="5" width="19" height="14" rx="1.500"/><path d="M2.500 10h19M6 15h4"/>'),
    gem: ic('<path d="M6.500 3.500h11L22 9.500 12 21 2 9.500z"/><path d="M2 9.500h20M9 3.500 7.500 9.500 12 21l4.500-11.500-1.500-6"/>'),
    live: ic('<circle cx="12" cy="12" r="2.200"/><path d="M7.500 7.500a6.400 6.400 0 0 0 0 9M16.500 7.500a6.400 6.400 0 0 1 0 9M4.500 4.500a10.500 10.500 0 0 0 0 15M19.500 4.500a10.500 10.500 0 0 1 0 15"/>'),
    gift: ic('<rect x="3.500" y="8.500" width="17" height="4"/><path d="M5 12.500v8h14v-8M12 8.500v12M12 8.500S12 4 9.200 4a2.200 2.200 0 0 0 0 4.500zM12 8.500S12 4 14.800 4a2.200 2.200 0 0 1 0 4.500z"/>'),
  };

  /* ---------- favoritos (ficam neste navegador) ---------- */
  const FAV_KEY = 'loja:favs';
  let favs = (() => { try { const v = JSON.parse(localStorage.getItem(FAV_KEY)); return Array.isArray(v) ? v : []; } catch (e) { return []; } })();
  const isFav = (id) => favs.includes(id);
  function toggleFav(id) {
    favs = isFav(id) ? favs.filter((x) => x !== id) : favs.concat(id);
    try { localStorage.setItem(FAV_KEY, JSON.stringify(favs)); } catch (e) { /* ok */ }
    document.dispatchEvent(new CustomEvent('favs:change'));
    return isFav(id);
  }
  const liveFavs = () => favs.filter((id) => state.products.some((p) => p.id === id && p.active));

  /* ---------- dados ---------- */
  async function loadData() {
    const [settings, products, categories] = await Promise.all([Repo.settings.get(), Repo.products.list(), Repo.categories.list()]);
    state.settings = settings;
    state.products = products;
    state.categories = categories;
    Theme.apply(settings);
  }
  const visible = () => state.products.filter((p) => p.active);
  const catName = (id) => (state.categories.find((c) => c.id === id) || { name: '' }).name;
  const priceOf = Domain.effectivePrice;
  const newest = () => visible().slice().sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
  const photo = (p) => Img.cover(p, catName(p.categoryId));

  function setTitle(part) {
    const s = state.settings;
    document.title = part ? `${part} — ${s.storeName}` : `${s.storeName} — ${s.tagline}`;
  }

  /* tipos de peça (a partir do nome): usados quando a loja só tem
     uma categoria — dão ao cliente um jeito de navegar por tipo */
  const PIECE_TYPES = [
    { label: 'Conjuntos', q: 'conjunto', kw: ['conjunto'] },
    { label: 'Brincos', q: 'brinco', kw: ['brinco'] },
    { label: 'Braceletes e pulseiras', q: 'bracelete', alt: 'pulseira', kw: ['bracelete', 'pulseira'] },
    { label: 'Anéis', q: 'anel', kw: ['anel', 'aneis'] },
    { label: 'Colares', q: 'colar', kw: ['colar', 'gargantilha'], skipIfConjunto: true },
    { label: 'Presilhas', q: 'presilha', kw: ['presilha'] },
  ];
  const plain = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  function browseGroups() {
    const list = visible();
    const withProducts = state.categories
      .map((c) => ({ c, items: list.filter((p) => p.categoryId === c.id) }))
      .filter((x) => x.items.length);
    if (withProducts.length >= 2) {
      return withProducts.map(({ c, items }) => ({ label: c.name, href: `#/loja?cat=${esc(c.id)}`, items }));
    }
    const out = [];
    PIECE_TYPES.forEach((t) => {
      const items = list.filter((p) => t.kw.some((k) => plain(p.name).includes(k)));
      if (!items.length) return;
      if (t.skipIfConjunto && items.every((p) => plain(p.name).includes('conjunto'))) return;
      /* a foto do grupo: preferimos a peça cujo nome começa com a palavra */
      items.sort((a, b) => Number(t.kw.some((k) => plain(b.name).startsWith(k))) - Number(t.kw.some((k) => plain(a.name).startsWith(k))));
      out.push({ label: t.label, href: `#/loja?q=${encodeURIComponent(t.q)}`, items });
    });
    return out;
  }

  /* ---------- peças de interface ---------- */
  function priceHTML(p) {
    return Domain.isPromo(p)
      ? `<span class="price price--promo">${fmtBRL(priceOf(p))}</span> <span class="price-old">${fmtBRL(p.price)}</span>`
      : `<span class="price">${fmtBRL(p.price)}</span>`;
  }

  const NEW_WINDOW_MS = 1000 * 60 * 60 * 24 * 21;
  function favBtn(p, large = false) {
    const on = isFav(p.id);
    return `<button type="button" class="fav${large ? ' fav--lg' : ''}" data-fav="${esc(p.id)}" aria-pressed="${on}" aria-label="${on ? 'Remover dos favoritos' : 'Salvar nos favoritos'}: ${esc(p.name)}">${X.heart}</button>`;
  }

  function cardHTML(p, opts = {}) {
    const cn = catName(p.categoryId);
    const pct = Domain.discountPercent(p);
    const soldOut = p.stock <= 0;
    const lowStock = !soldOut && p.stock <= state.settings.lowStockThreshold;
    const second = p.images[1] ? `<img class="card__img card__img--alt" loading="lazy" decoding="async" src="${esc(p.images[1])}" alt="">` : '';
    const dots = p.colors.slice(0, 5).map((c) => `<li style="background:${esc(c.hex)}" title="${esc(c.name)}"></li>`).join('');
    const more = p.colors.length > 5 ? `<li class="more">+${p.colors.length - 5}</li>` : '';
    const badges = [
      pct ? `<span class="badge badge--sale">−${pct}%</span>` : '',
      soldOut ? '<span class="badge badge--out">Esgotado</span>' : (lowStock ? '<span class="badge">Últimas unidades</span>' : ''),
    ].join('');
    return `
      <article class="card${soldOut ? ' is-soldout' : ''}">
        <div class="card__media">
          <img class="card__img" loading="${opts.eager ? 'eager' : 'lazy'}" decoding="async" src="${esc(photo(p))}" alt="${esc(p.name)}">
          ${second}
          ${badges ? `<div class="card__badges">${badges}</div>` : ''}
          <span class="card__quick" aria-hidden="true">Ver peça</span>
        </div>
        ${favBtn(p)}
        <div class="card__body">
          ${cn ? `<p class="card__cat">${esc(cn)}</p>` : ''}
          <h3 class="card__name"><a href="#/produto/${esc(p.id)}">${esc(p.name)}</a></h3>
          <p class="card__price">${priceHTML(p)}</p>
          ${dots ? `<ul class="dots" aria-label="${p.colors.length} cor${p.colors.length > 1 ? 'es' : ''}">${dots}${more}</ul>` : ''}
        </div>
      </article>`;
  }

  function emptyHTML(title, text, action = '') {
    return `<div class="empty"><h2>${esc(title)}</h2><p class="muted">${esc(text)}</p>${action}</div>`;
  }

  /* ---------- cabeçalho e rodapé ---------- */
  function announceMessages() {
    const s = state.settings;
    const msgs = ['Envios para todo o Brasil', 'Atendimento pelo WhatsApp', 'Pague com Pix, cartão ou dinheiro'];
    if (s.instagram) msgs.push('Lives semanais no Instagram');
    return msgs;
  }
  let announceTimer = null;
  function renderAnnounce() {
    if (!qs('#announce')) qs('#site-header').insertAdjacentHTML('beforebegin', '<div class="announce" id="announce" role="region" aria-label="Avisos da loja"></div>');
    const el = qs('#announce');
    const msgs = announceMessages();
    el.innerHTML = msgs.map((m, i) => `<p class="announce__msg${i === 0 ? ' is-on' : ''}"${i === 0 ? '' : ' aria-hidden="true"'}>${esc(m)}</p>`).join('');
    clearInterval(announceTimer);
    if (msgs.length < 2 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let i = 0;
    const items = qsa('.announce__msg', el);
    announceTimer = setInterval(() => {
      items[i].classList.remove('is-on'); items[i].setAttribute('aria-hidden', 'true');
      i = (i + 1) % items.length;
      items[i].classList.add('is-on'); items[i].removeAttribute('aria-hidden');
    }, 4200);
  }

  function renderChrome() {
    const s = state.settings;
    const hasPromo = visible().some(Domain.isPromo);
    const brand = s.logo
      ? `<img class="brand__logo" src="${esc(s.logo)}" alt="${esc(s.storeName)}">`
      : `<span class="brand__name">${esc(s.storeName)}</span>`;
    const groups = browseGroups();
    const latest = newest();
    const promoP = visible().find(Domain.isPromo);
    const wa = WhatsApp.chatUrl(s.whatsapp);
    renderAnnounce();
    qs('#site-header').innerHTML = `
      <div class="header__inner">
        <div class="header__left">
          <button class="hbtn menu-btn" type="button" data-action="menu" aria-label="Abrir menu" aria-expanded="false" aria-controls="nav">${Icons.menu}</button>
          <div class="nav-scrim" data-action="menu-close"></div>
          <nav class="nav" id="nav" aria-label="Principal">
            <div class="nav__top"><span>Menu</span><button class="hbtn" type="button" data-action="menu-close" aria-label="Fechar menu">${Icons.close}</button></div>
            <div class="nav__item">
              <a href="#/loja" data-nav="loja">Loja</a>
              <div class="mega">
                <div class="mega__inner">
                  <div class="mega__list">
                    <p class="mega__h">Compre por</p>
                    ${groups.map((g) => `<a href="${g.href}"><span>${esc(g.label)}</span><span>${g.items.length}</span></a>`).join('')}
                    <a href="#/loja"><span>Ver tudo</span><span>${visible().length}</span></a>
                  </div>
                  <div class="mega__tiles">
                    ${latest[0] ? `<a class="mega__tile" href="#/loja"><img src="${esc(photo(latest[0]))}" alt="" loading="lazy"><span><small>Acabou de chegar</small>Novidades</span></a>` : ''}
                    ${promoP ? `<a class="mega__tile" href="#/loja?promo=1"><img src="${esc(photo(promoP))}" alt="" loading="lazy"><span><small>Preços especiais</small>Promoções</span></a>` : (latest[1] ? `<a class="mega__tile" href="#/produto/${esc(latest[1].id)}"><img src="${esc(photo(latest[1]))}" alt="" loading="lazy"><span><small>Em destaque</small>${esc(latest[1].name.split(' ').slice(0, 3).join(' '))}</span></a>` : '')}
                  </div>
                </div>
              </div>
            </div>
            <a href="#novidades" data-scroll="novidades">Novidades</a>
            ${hasPromo ? '<a href="#/loja?promo=1" data-nav="promo">Promoções</a>' : ''}
            <a href="#sobre" data-scroll="sobre">Sobre nós</a>
            <a href="#contato" data-scroll="contato">Contato</a>
            <div class="nav__foot">
              <a href="#/loja?fav=1">${X.heart}<span>Meus favoritos</span></a>
              ${wa ? `<a href="${esc(wa)}" target="_blank" rel="noopener">${Icons.whatsapp}<span>Falar no WhatsApp</span></a>` : ''}
            </div>
          </nav>
        </div>
        <a class="brand" href="#/" aria-label="${esc(s.storeName)} — início">${brand}</a>
        <div class="header__right">
          <button class="hbtn" type="button" data-action="search" aria-label="Buscar" aria-expanded="false">${Icons.search}</button>
          <a class="hbtn hbtn--fav" href="#/loja?fav=1" aria-label="Favoritos">${X.heart}<span class="hbtn__count" data-fav-count hidden>0</span></a>
          <button class="hbtn" type="button" data-action="cart" aria-label="Abrir carrinho">
            ${Icons.cart}<span class="hbtn__count" data-cart-count hidden>0</span>
          </button>
        </div>
      </div>
      <div class="searchbar" id="searchbar" hidden>
        <div class="searchbar__inner">
          <form role="search" data-search>
            <input type="search" name="q" placeholder="O que você procura?" aria-label="Buscar produtos" autocomplete="off">
            <button type="submit" class="hbtn" aria-label="Buscar">${Icons.search}</button>
            <button type="button" class="hbtn" data-action="search-close" aria-label="Fechar busca">${Icons.close}</button>
          </form>
          <div id="search-out"></div>
        </div>
      </div>`;
    renderFooter();
    updateCartBadge();
    updateFavBadge();
    renderFab();
    if (!qs('#scroll-progress')) document.body.insertAdjacentHTML('afterbegin', '<div class="scroll-progress" id="scroll-progress" aria-hidden="true"></div>');
  }

  function renderFab() {
    const wa = WhatsApp.chatUrl(state.settings.whatsapp);
    let fab = qs('#wa-fab');
    if (!wa) { if (fab) fab.remove(); return; }
    if (!fab) { document.body.insertAdjacentHTML('beforeend', '<a class="wa-fab" id="wa-fab" target="_blank" rel="noopener"></a>'); fab = qs('#wa-fab'); }
    fab.href = wa;
    fab.setAttribute('aria-label', 'Falar com a loja no WhatsApp');
    fab.innerHTML = `${Icons.whatsapp}<span>Fale conosco</span>`;
  }

  /* busca: painel que desce do cabeçalho, com resultados ao vivo */
  function searchSuggestionsHTML() {
    const groups = browseGroups();
    return `
      <p class="searchbar__label">Buscas populares</p>
      <div class="searchbar__tags">
        ${groups.slice(0, 6).map((g) => `<a class="tag-link" href="${g.href}">${esc(g.label)}</a>`).join('')}
        ${visible().some(Domain.isPromo) ? '<a class="tag-link" href="#/loja?promo=1">Promoções</a>' : ''}
      </div>`;
  }
  function renderSearchResults(q) {
    const out = qs('#search-out');
    if (!out) return;
    const term = plain(q).trim();
    if (!term) { out.innerHTML = searchSuggestionsHTML(); return; }
    const hits = visible().filter((p) => term.split(/\s+/).every((w) => plain(p.name + ' ' + p.description + ' ' + catName(p.categoryId)).includes(w)));
    out.innerHTML = hits.length
      ? `<p class="searchbar__label">${hits.length} resultado${hits.length > 1 ? 's' : ''}</p>
         <div class="searchbar__results">${hits.slice(0, 4).map((p) => `<a class="sres" href="#/produto/${esc(p.id)}"><img src="${esc(photo(p))}" alt=""><div><b>${esc(p.name)}</b><span>${fmtBRL(priceOf(p))}</span></div></a>`).join('')}</div>
         <div class="searchbar__more"><a class="link-arrow" href="#/loja?q=${encodeURIComponent(q.trim())}">Ver todos os resultados ${Icons.arrowRight}</a></div>`
      : `<p class="searchbar__label">Nada encontrado para “${esc(q.trim())}”</p>${searchSuggestionsHTML()}`;
  }
  function openSearch() {
    const bar = qs('#searchbar');
    if (!bar) return;
    bar.hidden = false;
    qs('[data-action="search"]').setAttribute('aria-expanded', 'true');
    renderSearchResults('');
    setTimeout(() => qs('input', bar).focus(), 30);
  }
  function closeSearch() {
    const bar = qs('#searchbar');
    if (!bar || bar.hidden) return;
    bar.hidden = true;
    const b = qs('[data-action="search"]'); if (b) b.setAttribute('aria-expanded', 'false');
  }

  function socialIcon(href, icon, label) {
    return href ? `<a href="${esc(href)}" target="_blank" rel="noopener" aria-label="${esc(label)}">${icon}</a>` : '';
  }

  function renderFooter() {
    const s = state.settings;
    const wa = WhatsApp.chatUrl(s.whatsapp);
    const ig = U.instagramUrl(s.instagram);
    const groups = browseGroups();
    const hasPromo = visible().some(Domain.isPromo);
    const contacts = [
      wa ? `<li><a href="${esc(wa)}" target="_blank" rel="noopener">${Icons.whatsapp}<span>${esc(s.whatsapp)}</span></a></li>` : '',
      s.phone ? `<li><a href="tel:${esc(U.digits(s.phone))}">${Icons.phone}<span>${esc(s.phone)}</span></a></li>` : '',
      s.email ? `<li><a href="mailto:${esc(s.email)}">${Icons.mail}<span>${esc(s.email)}</span></a></li>` : '',
      s.address ? `<li><span>${Icons.pin}${esc(s.address)}</span></li>` : '',
      s.hours ? `<li><span>${Icons.clock}${esc(s.hours)}</span></li>` : '',
      ig ? `<li><a href="${esc(ig)}" target="_blank" rel="noopener">${Icons.instagram}<span>${esc(U.instagramLabel(s.instagram))}</span></a></li>` : '',
    ].filter(Boolean).join('');
    qs('#site-footer').innerHTML = `
      <div class="container footer__top" id="contato">
        <p class="eyebrow eyebrow--light">Atendimento exclusivo</p>
        <h2 class="section__title">Precisa de ajuda para escolher?</h2>
        <p>Fale com a nossa equipe pelo WhatsApp. Tiramos dúvidas, indicamos peças e finalizamos o seu pedido com cuidado.</p>
        ${wa ? `<a class="btn btn--light btn--lg" href="${esc(wa)}" target="_blank" rel="noopener">${Icons.whatsapp}Falar no WhatsApp</a>` : ''}
      </div>
      <div class="container footer__grid">
        <div class="footer__brand">
          ${s.logo ? `<img class="footer__logo" src="${esc(s.logo)}" alt="">` : ''}
          <p class="footer__name">${esc(s.storeName)}</p>
          <p class="footer__tag">${esc(s.tagline)}</p>
          <div class="footer__social">${socialIcon(ig, Icons.instagram, 'Instagram')}${socialIcon(wa, Icons.whatsapp, 'WhatsApp')}</div>
        </div>
        <div>
          <h2 class="footer__h">Loja</h2>
          <ul class="footer__list">
            <li><a href="#/loja">Todas as peças</a></li>
            ${groups.slice(0, 5).map((g) => `<li><a href="${g.href}">${esc(g.label)}</a></li>`).join('')}
            ${hasPromo ? '<li><a href="#/loja?promo=1">Promoções</a></li>' : ''}
            <li><a href="#/loja?fav=1">Meus favoritos</a></li>
          </ul>
        </div>
        <div>
          <h2 class="footer__h">Atendimento</h2>
          <ul class="footer__list">${contacts || '<li>Informações de contato em breve.</li>'}</ul>
        </div>
        <div>
          <h2 class="footer__h">Pagamento</h2>
          <div class="pay-chips"><span>Pix</span><span>Cartão</span><span>Dinheiro</span></div>
          <p class="footer__pay-note">Você monta o pedido aqui e finaliza pelo WhatsApp. Enviamos para todo o Brasil.</p>
        </div>
      </div>
      <div class="container footer__base">
        <p>© ${new Date().getFullYear()} ${esc(s.storeName)}. Todos os direitos reservados.</p>
        <a href="admin.html">Acesso da loja</a>
      </div>`;
  }

  function updateCartBadge() {
    const n = Cart.count();
    const el = qs('[data-cart-count]');
    if (!el) return;
    el.textContent = n > 99 ? '99+' : String(n);
    el.hidden = n === 0;
    const btn = qs('[data-action="cart"]');
    if (btn) btn.setAttribute('aria-label', n ? `Abrir carrinho, ${n} ${n === 1 ? 'item' : 'itens'}` : 'Abrir carrinho');
  }
  function updateFavBadge() {
    const n = liveFavs().length;
    const el = qs('[data-fav-count]');
    if (el) { el.textContent = String(n); el.hidden = n === 0; }
    qsa('[data-fav]').forEach((b) => {
      const on = isFav(b.dataset.fav);
      b.setAttribute('aria-pressed', String(on));
      const p = state.products.find((x) => x.id === b.dataset.fav);
      if (p) b.setAttribute('aria-label', `${on ? 'Remover dos favoritos' : 'Salvar nos favoritos'}: ${p.name}`);
    });
  }

  function markNav(route) {
    qsa('#nav a[data-nav]').forEach((a) => {
      const k = a.dataset.nav;
      const active = (k === 'loja' && (route.name === 'loja' || route.name === 'produto') && !route.params.get('promo'))
        || (k === 'promo' && route.name === 'loja' && route.params.get('promo'));
      if (active) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
  }

  /* ---------- página inicial ---------- */
  /** Título do hero com o efeito escolhido no painel e entrada por palavra. */
  function heroTitleHTML(s) {
    const effect = s.titleEffect || 'none';
    const cls = 'hero__title' + (effect !== 'none' ? ' hero__title--' + effect : '');
    const words = esc(s.heroTitle).split(/\s+/).filter(Boolean);
    const last = words.length - 1;
    const inner = words.map((w, i) => {
      const text = effect === 'italic' && i === last ? `<em>${w}</em>` : w;
      return `<span class="hero__word" style="--i:${i}"><span>${text}</span></span>`;
    }).join(' ');
    return `<h1 class="${cls}">${inner}</h1>`;
  }

  /* Sobre: cada palavra do texto vira um span para a revelação ligada
     à rolagem; palavras-chave ganham itálico serifado + sublinhado
     dourado. O texto em si não muda — só a marcação ao redor dele. */
  const ABOUT_KEY_WORDS = ['detalhes', 'diamantino'];
  function aboutWordsHTML(text) {
    return String(text || '').split(/\s+/).filter(Boolean).map((w) => {
      const core = w.replace(/^[«"“(]+|[.,;:!?…"”")]+$/g, '').toLowerCase();
      const key = ABOUT_KEY_WORDS.includes(core) ? ' about__word--key' : '';
      return `<span class="about__word${key}">${esc(w)}</span>`;
    }).join(' ');
  }

  /* Sobre: revelação do texto ligada à rolagem (palavra por palavra).
     As palavras nascem visíveis no CSS (--wp: 1); o JS só ajusta o
     progresso enquanto a seção passa pela tela. Sem IntersectionObserver
     ou com prefers-reduced-motion, o texto aparece inteiro de uma vez. */
  let aboutTextEl = null;
  let aboutWords = [];
  let aboutActive = false;
  let aboutTicking = false;
  let aboutObserver = null;
  function updateAboutWords() {
    aboutTicking = false;
    if (!aboutTextEl || !aboutWords.length) return;
    const rect = aboutTextEl.getBoundingClientRect();
    const vh = window.innerHeight || 1;
    const p = Math.min(1, Math.max(0, (0.9 * vh - rect.top) / (0.6 * vh)));
    const n = aboutWords.length;
    for (let i = 0; i < n; i++) {
      aboutWords[i].style.setProperty('--wp', Math.min(1, Math.max(0, p * n - i)).toFixed(3));
    }
  }
  function onAboutScroll() {
    if (!aboutActive || aboutTicking) return;
    aboutTicking = true;
    requestAnimationFrame(updateAboutWords);
  }
  function setupAboutScroll() {
    const text = qs('#view .about__text');
    const section = qs('#view .about');
    aboutTextEl = text;
    aboutWords = text ? Array.from(text.querySelectorAll('.about__word')) : [];
    if (!section || !text) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      section.classList.add('is-inview');
      return;
    }
    if (!aboutObserver) {
      aboutObserver = new IntersectionObserver((entries) => {
        entries.forEach((en) => {
          if (en.isIntersecting) {
            en.target.classList.add('is-inview');
            aboutActive = true;
            updateAboutWords();
          } else {
            aboutActive = false;
          }
        });
      }, { threshold: 0 });
      window.addEventListener('scroll', onAboutScroll, { passive: true });
      window.addEventListener('resize', onAboutScroll, { passive: true });
    } else {
      aboutObserver.disconnect();
      aboutActive = false;
    }
    aboutObserver.observe(section);
  }

  /* Revelação suave ao rolar: os elementos só ganham o estado
     inicial (.reveal) via JS; sem JS, tudo fica visível. */
  let revealObserver = null;
  function setupReveal() {
    if (!('IntersectionObserver' in window)) return;
    document.documentElement.classList.add('js-reveal');
    if (!revealObserver) {
      revealObserver = new IntersectionObserver((entries) => {
        entries.forEach((en) => {
          if (en.isIntersecting) { en.target.classList.add('is-visible'); revealObserver.unobserve(en.target); }
        });
      }, { threshold: 0.08, rootMargin: '0px 0px -40px 0px' });
    }
    qsa('#view [data-reveal], #view .card').forEach((el) => {
      if (el.classList.contains('reveal') || el.closest('.carousel')) return;
      el.classList.add('reveal');
      const sibs = el.parentElement ? Array.from(el.parentElement.children).filter((c) => c.classList.contains('reveal')) : [el];
      el.style.setProperty('--reveal-delay', `${Math.min(Math.max(sibs.indexOf(el), 0), 5) * 90}ms`);
      revealObserver.observe(el);
    });
    setupAboutScroll();
    setupMotion();
  }

  /* Movimento contínuo: parallax das imagens + barra de progresso.
     Um só loop de scroll (rAF) para não pesar a rolagem. O parallax
     usa a propriedade `translate` (não o `transform`), então não
     briga com o zoom do hover nem com a entrada do hero. */
  const motion = { items: [], raf: false, bound: false };
  function reduceMotion() { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; }
  function collectMotion() {
    motion.items = qsa('[data-parallax]').map((el) => ({ el, f: parseFloat(el.dataset.parallax) || 0.08 }));
  }
  function updateMotion() {
    motion.raf = false;
    const doc = document.documentElement;
    const max = doc.scrollHeight - doc.clientHeight;
    const bar = qs('#scroll-progress');
    if (bar) bar.style.width = (max > 0 ? `${(window.scrollY / max) * 100}%` : '0%');
    if (reduceMotion()) return;
    const vh = window.innerHeight;
    motion.items.forEach(({ el, f }) => {
      const r = el.getBoundingClientRect();
      if (r.bottom < -80 || r.top > vh + 80) return;
      const raw = (r.top + r.height / 2 - vh / 2) * f;
      const cap = el.clientHeight * 0.05;
      el.style.setProperty('--py', `${Math.max(-cap, Math.min(cap, raw)).toFixed(1)}px`);
    });
  }
  function queueMotion() { if (!motion.raf) { motion.raf = true; requestAnimationFrame(updateMotion); } }
  function setupMotion() {
    collectMotion();
    if (motion.bound) { queueMotion(); return; }
    motion.bound = true;
    window.addEventListener('scroll', queueMotion, { passive: true });
    window.addEventListener('resize', queueMotion, { passive: true });
    queueMotion();
  }

  function perksHTML(s) {
    const items = [
      [X.truck, 'Envio para todo o Brasil', s.address ? `Enviamos de ${esc(s.address)}` : 'Enviamos de Diamantino, MT'],
      [X.chat, 'Atendimento no WhatsApp', 'Tire dúvidas e finalize com a gente'],
      [X.card, 'Pix, cartão ou dinheiro', 'Você escolhe a forma de pagamento'],
      [X.gem, 'Curadoria Siella', 'Peças selecionadas com carinho'],
    ];
    return `<section class="perks" aria-label="Vantagens"><div class="perks__grid">${items.map(([i, t, d]) => `<div class="perk" data-reveal>${i}<div><b>${t}</b><span>${d}</span></div></div>`).join('')}</div></section>`;
  }

  function tilesHTML(groups) {
    if (groups.length < 2) return '';
    const g = groups.slice(0, 6);
    const n = g.length <= 4 ? g.length : (g.length === 5 ? 5 : 3);
    return `
      <section class="container section">
        <div class="section__head section--center" data-reveal style="text-align:center;justify-items:center">
          <p class="eyebrow">Explore</p>
          <h2 class="section__title">Compre por categoria</h2>
        </div>
        <div class="tiles" style="--n:${n}">
          ${g.map((x) => `
            <a class="tile" href="${x.href}" data-reveal>
              <img src="${esc(photo(x.items[0]))}" alt="" loading="lazy" decoding="async" data-parallax="0.09">
              <span class="tile__label"><span><span class="tile__name">${esc(x.label)}</span><span class="tile__n">${x.items.length} ${x.items.length > 1 ? 'peças' : 'peça'}</span></span><span class="tile__arrow">${Icons.arrowRight}</span></span>
            </a>`).join('')}
        </div>
      </section>`;
  }

  /* Destaque editorial em fundo escuro */
  function spotlightHTML(p) {
    if (!p) return '';
    const dots = p.colors.slice(0, 6).map((c) => `<i style="background:${esc(c.hex)}" title="${esc(c.name)}"></i>`).join('');
    return `
      <section class="spotlight on-dark" data-reveal>
        <div class="spotlight__grid">
          <div class="spotlight__media"><img loading="lazy" src="${esc(photo(p))}" alt="${esc(p.name)}" data-parallax="0.06"></div>
          <div class="spotlight__body">
            <p class="eyebrow">Peça em destaque</p>
            <h2 class="spotlight__title">${esc(p.name)}</h2>
            ${p.description ? `<p class="spotlight__desc">${esc(p.description.charAt(0).toUpperCase() + p.description.slice(1))}.</p>` : ''}
            ${dots ? `<div class="spotlight__swatches" aria-hidden="true">${dots}</div>` : ''}
            <p class="spotlight__price">${priceHTML(p)}</p>
            <a class="btn btn--light btn--lg" href="#/produto/${esc(p.id)}">Conhecer a peça</a>
          </div>
        </div>
      </section>`;
  }

  function homeView() {
    const s = state.settings;
    const list = visible();
    if (!list.length) {
      return `<section class="container section">${emptyHTML('A loja está sendo montada', 'Ainda não há produtos à venda. Volte em breve.')}</section>`;
    }
    const latest = newest();
    const flagged = list.filter((p) => p.featured);
    const shelf = (flagged.length ? flagged.concat(latest.filter((p) => !p.featured)) : latest).slice(0, 8);
    const promos = list.filter(Domain.isPromo).slice(0, 4);
    const art = s.banner || Img.heroArt(s.colors);
    const wa = WhatsApp.chatUrl(s.whatsapp);
    const ig = U.instagramUrl(s.instagram);
    const spot = flagged[0] || list.slice().sort((a, b) => priceOf(b) - priceOf(a))[0];

    return `
      <section class="hero">
        <div class="hero__copy">
          <p class="eyebrow hero__eyebrow">${esc(s.tagline)}</p>
          ${heroTitleHTML(s)}
          <p class="hero__text">${esc(s.heroText)}</p>
          <div class="row hero__cta">
            <a class="btn btn--primary btn--lg" href="#/loja">${esc(s.heroCta || 'Ver a loja')}</a>
            ${promos.length ? '<a class="btn btn--ghost btn--lg" href="#/loja?promo=1">Ver promoções</a>' : ''}
          </div>
        </div>
        <div class="hero__art">
          <img src="${esc(art)}" alt="" fetchpriority="high" data-parallax="0.04">
          <div class="hero__badge">${X.gem}<div><b>Curadoria ${esc(s.storeName)}</b><span>Peças selecionadas com carinho</span></div></div>
        </div>
      </section>

      ${perksHTML(s)}

      ${tilesHTML(browseGroups())}

      <section class="container section" id="novidades" data-reveal>
        <div class="section__head section__head--row">
          <div class="section__titles">
            <p class="eyebrow">Acabou de chegar</p>
            <h2 class="section__title">Novidades</h2>
          </div>
          <div class="row" style="gap:28px">
            <a class="link-arrow" href="#/loja">Ver tudo ${Icons.arrowRight}</a>
            <div class="arrows" aria-hidden="false">
              <button type="button" class="arrow-btn" data-carousel="-1" aria-label="Ver anteriores">${Icons.chevLeft}</button>
              <button type="button" class="arrow-btn" data-carousel="1" aria-label="Ver próximas">${Icons.chevRight}</button>
            </div>
          </div>
        </div>
        <div class="carousel"><div class="carousel__track" data-track tabindex="0" aria-label="Produtos em destaque">${shelf.map((p, i) => cardHTML(p, { eager: i < 4 })).join('')}</div></div>
      </section>

      ${spotlightHTML(spot)}

      ${promos.length ? `
      <section class="promo-band">
        <div class="container section" data-reveal>
          <div class="section__head section--center" style="text-align:center;justify-items:center">
            <p class="eyebrow">Ofertas especiais</p>
            <h2 class="section__title">Promoções</h2>
            <p class="section__sub">Preços especiais por tempo limitado, enquanto durarem os estoques.</p>
          </div>
          <div class="grid ${promos.length === 3 ? 'grid--3' : ''}" style="${promos.length < 3 ? `grid-template-columns:repeat(${promos.length},minmax(0,340px));justify-content:center` : ''}">${promos.map(cardHTML).join('')}</div>
          <div style="text-align:center;margin-top:48px"><a class="link-arrow" href="#/loja?promo=1">Ver todas as promoções ${Icons.arrowRight}</a></div>
        </div>
      </section>` : ''}

      <section class="container section about" id="sobre">
        <div class="about__media" data-reveal><img loading="lazy" src="${esc(art)}" alt=""></div>
        <div class="about__main">
          <p class="eyebrow about__eyebrow">Sobre a ${esc(s.storeName)}</p>
          <h2 class="about__title">O poder dos <em>detalhes</em></h2>
          <p class="about__text">${aboutWordsHTML(s.description)}</p>
          <div class="about__cta">
            ${wa ? `<a class="btn btn--primary btn--lg" href="${esc(wa)}" target="_blank" rel="noopener">${Icons.whatsapp}Falar no WhatsApp</a>` : ''}
            <a class="btn btn--ghost btn--lg" href="#/loja">Ver a coleção</a>
          </div>
        </div>
      </section>

      ${ig ? `
      <section class="lives on-dark" data-reveal>
        <span class="lives__ring lives__ring--l" aria-hidden="true"></span>
        <span class="lives__ring lives__ring--r" aria-hidden="true"></span>
        <div class="container lives__inner">
          <p class="eyebrow">Ao vivo no Instagram</p>
          <h2 class="lives__title">Acompanhe nossas lives semanais</h2>
          <p class="lives__text">Descubra as novidades em primeira mão, veja as peças de perto e escolha com a nossa equipe.</p>
          <a class="btn btn--light btn--lg lives__handle" href="${esc(ig)}" target="_blank" rel="noopener">${Icons.instagram}${esc(U.instagramLabel(s.instagram))}</a>
        </div>
      </section>` : ''}`;
  }

  /* carrossel: setas + estado dos botões */
  function mountHome() {
    const track = qs('[data-track]');
    if (!track) return;
    const prev = qs('[data-carousel="-1"]');
    const next = qs('[data-carousel="1"]');
    const upd = () => {
      if (!prev || !next) return;
      prev.disabled = track.scrollLeft < 8;
      next.disabled = track.scrollLeft + track.clientWidth >= track.scrollWidth - 8;
    };
    track.addEventListener('scroll', upd, { passive: true });
    window.addEventListener('resize', upd, { passive: true });
    upd();
    [prev, next].forEach((b) => b && b.addEventListener('click', () => {
      const first = track.firstElementChild;
      const step = first ? first.getBoundingClientRect().width + 24 : track.clientWidth * 0.8;
      track.scrollBy({ left: Number(b.dataset.carousel) * step * 2, behavior: 'smooth' });
    }));
    track.addEventListener('keydown', (ev) => {
      if (ev.key === 'ArrowRight') { ev.preventDefault(); next.click(); }
      if (ev.key === 'ArrowLeft') { ev.preventDefault(); prev.click(); }
    });
  }

  /* ---------- catálogo ---------- */
  const SIZE_ORDER = ['PP', 'P', 'M', 'G', 'GG', 'XG', 'XGG', 'Único', 'Unico'];
  const sizeRank = (s) => {
    if (/^\d/.test(s)) return parseFloat(s);
    const i = SIZE_ORDER.indexOf(s);
    return 1000 + (i < 0 ? 99 : i);
  };
  const SORTS = {
    novos: 'Mais recentes',
    'menor-preco': 'Menor preço',
    'maior-preco': 'Maior preço',
    nome: 'Nome (A–Z)',
  };

  function readFilters(params) {
    const list = (k) => (params.get(k) ? params.get(k).split(',').filter(Boolean) : []);
    const n = (k) => { const v = parseFloat(params.get(k)); return Number.isFinite(v) ? v : ''; };
    return {
      q: params.get('q') || '', cat: params.get('cat') || '', sizes: list('tam'), colors: list('cor'),
      min: n('min'), max: n('max'), promo: params.get('promo') === '1', fav: params.get('fav') === '1',
      sort: SORTS[params.get('ord')] ? params.get('ord') : 'novos',
    };
  }
  function filtersToHash(f) {
    const p = new URLSearchParams();
    if (f.q) p.set('q', f.q);
    if (f.cat) p.set('cat', f.cat);
    if (f.sizes.length) p.set('tam', f.sizes.join(','));
    if (f.colors.length) p.set('cor', f.colors.join(','));
    if (f.min !== '') p.set('min', f.min);
    if (f.max !== '') p.set('max', f.max);
    if (f.promo) p.set('promo', '1');
    if (f.fav) p.set('fav', '1');
    if (f.sort !== 'novos') p.set('ord', f.sort);
    const qsStr = p.toString();
    return '#/loja' + (qsStr ? '?' + qsStr : '');
  }

  function applyFilters(list, f) {
    const q = plain(f.q).trim();
    let out = list.filter((p) => {
      if (f.cat && p.categoryId !== f.cat) return false;
      if (f.promo && !Domain.isPromo(p)) return false;
      if (f.fav && !isFav(p.id)) return false;
      if (f.sizes.length && !f.sizes.some((s) => p.sizes.includes(s))) return false;
      if (f.colors.length && !f.colors.some((c) => p.colors.some((pc) => plain(pc.name) === plain(c)))) return false;
      const price = priceOf(p);
      if (f.min !== '' && price < f.min) return false;
      if (f.max !== '' && price > f.max) return false;
      if (q) {
        const hay = plain(p.name + ' ' + p.description + ' ' + catName(p.categoryId));
        if (!q.split(/\s+/).every((w) => hay.includes(w))) return false;
      }
      return true;
    });
    const cmp = {
      novos: (a, b) => String(b.createdAt).localeCompare(String(a.createdAt)),
      'menor-preco': (a, b) => priceOf(a) - priceOf(b),
      'maior-preco': (a, b) => priceOf(b) - priceOf(a),
      nome: (a, b) => a.name.localeCompare(b.name, 'pt-BR'),
    }[f.sort];
    return out.sort(cmp);
  }

  const shopTitle = (f) => (f.fav ? 'Favoritos' : f.promo ? 'Promoções' : (f.cat ? catName(f.cat) || 'Loja' : 'Loja'));
  const shopSub = (f) => (f.fav ? 'As peças que você salvou neste aparelho.' : f.promo ? 'Preços especiais em peças selecionadas.' : 'Semijoias e acessórios escolhidos para realçar a sua essência.');

  function shopView(route) {
    const f = readFilters(route.params);
    const list = visible();
    const sizes = Array.from(new Set(list.flatMap((p) => p.sizes))).sort((a, b) => sizeRank(a) - sizeRank(b));
    const colorMap = new Map();
    list.forEach((p) => p.colors.forEach((c) => { const k = plain(c.name); if (!colorMap.has(k)) colorMap.set(k, c); }));
    const colors = Array.from(colorMap.values()).sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
    const cats = state.categories
      .map((c) => ({ c, n: list.filter((p) => p.categoryId === c.id).length }))
      .filter((x) => x.n > 0);
    const prices = list.map(priceOf);
    const pMin = prices.length ? Math.floor(Math.min(...prices)) : 0;
    const pMax = prices.length ? Math.ceil(Math.max(...prices)) : 0;

    const chip = (name, value, checked, label) =>
      `<label class="chip"><input type="checkbox" name="${name}" value="${esc(value)}" ${checked ? 'checked' : ''}><span>${label}</span></label>`;

    return `
      <header class="shop-hero">
        <div class="container">
          <nav class="crumbs" aria-label="Você está em"><a href="#/">Início</a><span aria-hidden="true">/</span><span aria-current="page" id="crumb-now">${esc(shopTitle(f))}</span></nav>
          <h1 class="shop__title">${esc(shopTitle(f))}</h1>
          <p class="shop-hero__sub" id="shop-sub">${esc(shopSub(f))}</p>
        </div>
      </header>
      <section class="container shop">
        <div class="shop__bar">
          <p class="shop__count" id="result-count" aria-live="polite"></p>
          <div class="shop__tools">
            <button type="button" class="btn btn--ghost btn--sm filter-toggle" data-action="filters">${Icons.filter}Filtros</button>
            <label class="sort"><span class="sr-only">Ordenar por</span>
              <select name="ord" class="select" aria-label="Ordenar por">
                ${Object.entries(SORTS).map(([k, v]) => `<option value="${k}" ${f.sort === k ? 'selected' : ''}>${v}</option>`).join('')}
              </select>
            </label>
          </div>
        </div>
        <div class="shop__layout">
          <aside class="filters" id="filters" aria-label="Filtros">
            <div class="filters__head">
              <h2>Filtros</h2>
              <button type="button" class="icon-btn" data-action="filters-close" aria-label="Fechar filtros">${Icons.close}</button>
            </div>
            <div class="filters__body">
              <div class="fgroup">
                <label class="fgroup__title" for="f-q">Buscar</label>
                <input id="f-q" class="input" type="search" name="q" value="${esc(f.q)}" placeholder="Nome ou descrição" autocomplete="off">
              </div>
              ${cats.length > 1 ? `
              <fieldset class="fgroup">
                <legend class="fgroup__title">Categoria</legend>
                <label class="radio"><input type="radio" name="cat" value="" ${!f.cat ? 'checked' : ''}><span>Todas</span></label>
                ${cats.map(({ c, n }) => `<label class="radio"><input type="radio" name="cat" value="${esc(c.id)}" ${f.cat === c.id ? 'checked' : ''}><span>${esc(c.name)}</span><em>${n}</em></label>`).join('')}
              </fieldset>` : `<input type="hidden" name="cat" value="${esc(f.cat)}">`}
              ${sizes.length > 1 ? `
              <fieldset class="fgroup">
                <legend class="fgroup__title">Tamanho</legend>
                <div class="chips">${sizes.map((s) => chip('tam', s, f.sizes.includes(s), esc(s))).join('')}</div>
              </fieldset>` : ''}
              ${colors.length ? `
              <fieldset class="fgroup">
                <legend class="fgroup__title">Cor</legend>
                <div class="swatches">${colors.map((c) => `
                  <label class="swatch" title="${esc(c.name)}">
                    <input type="checkbox" name="cor" value="${esc(c.name)}" ${f.colors.some((x) => plain(x) === plain(c.name)) ? 'checked' : ''}>
                    <span style="background:${esc(c.hex)}"></span><em class="sr-only">${esc(c.name)}</em>
                  </label>`).join('')}</div>
              </fieldset>` : ''}
              <fieldset class="fgroup">
                <legend class="fgroup__title">Preço (R$)</legend>
                <div class="price-range">
                  <input class="input" type="number" name="min" min="0" step="1" inputmode="numeric" placeholder="${pMin}" value="${f.min}" aria-label="Preço mínimo">
                  <span aria-hidden="true">até</span>
                  <input class="input" type="number" name="max" min="0" step="1" inputmode="numeric" placeholder="${pMax}" value="${f.max}" aria-label="Preço máximo">
                </div>
              </fieldset>
              <div class="fgroup" style="display:grid;gap:12px">
                <label class="check"><input type="checkbox" name="promo" ${f.promo ? 'checked' : ''}><span>Só promoções</span></label>
                <label class="check"><input type="checkbox" name="fav" ${f.fav ? 'checked' : ''}><span>Só favoritos</span></label>
              </div>
            </div>
            <div class="filters__foot">
              <button type="button" class="btn btn--ghost" data-action="filters-clear">Limpar</button>
              <button type="button" class="btn btn--primary" data-action="filters-close">Ver produtos</button>
            </div>
          </aside>
          <div class="shop__results">
            <div class="active-filters" id="active-filters"></div>
            <div class="grid grid--shop" id="results"></div>
          </div>
        </div>
      </section>`;
  }

  function collectFilters() {
    const root = qs('#filters');
    const f = {
      q: qs('[name=q]', root).value.trim(),
      cat: (qs('[name=cat]:checked', root) || qs('input[type=hidden][name=cat]', root) || { value: '' }).value,
      sizes: qsa('[name=tam]:checked', root).map((i) => i.value),
      colors: qsa('[name=cor]:checked', root).map((i) => i.value),
      min: qs('[name=min]', root).value === '' ? '' : parseFloat(qs('[name=min]', root).value),
      max: qs('[name=max]', root).value === '' ? '' : parseFloat(qs('[name=max]', root).value),
      promo: qs('[name=promo]', root).checked,
      fav: qs('[name=fav]', root).checked,
      sort: qs('select[name=ord]').value,
    };
    if (f.min !== '' && !Number.isFinite(f.min)) f.min = '';
    if (f.max !== '' && !Number.isFinite(f.max)) f.max = '';
    return f;
  }

  function activeChipsHTML(f) {
    const chips = [];
    const chipBtn = (kind, val, label) => `<button type="button" class="fchip" data-unset="${kind}" data-val="${esc(val)}">${esc(label)}${Icons.close}</button>`;
    if (f.q) chips.push(chipBtn('q', '', `“${f.q}”`));
    if (f.cat) chips.push(chipBtn('cat', '', catName(f.cat) || 'Categoria'));
    f.sizes.forEach((s) => chips.push(chipBtn('tam', s, `Tam. ${s}`)));
    f.colors.forEach((c) => chips.push(chipBtn('cor', c, c)));
    if (f.min !== '' || f.max !== '') chips.push(chipBtn('price', '', `R$ ${f.min === '' ? '0' : f.min} – ${f.max === '' ? '∞' : f.max}`));
    if (f.promo) chips.push(chipBtn('promo', '', 'Promoções'));
    if (f.fav) chips.push(chipBtn('fav', '', 'Favoritos'));
    return chips.length ? chips.join('') + '<button type="button" class="fchip fchip--clear" data-action="filters-clear">Limpar tudo</button>' : '';
  }

  function renderResults(f) {
    const out = applyFilters(visible(), f);
    qs('#result-count').textContent = out.length === 1 ? '1 peça' : `${out.length} peças`;
    const title = shopTitle(f);
    qs('.shop__title').textContent = title;
    const crumb = qs('#crumb-now'); if (crumb) crumb.textContent = title;
    const sub = qs('#shop-sub'); if (sub) sub.textContent = shopSub(f);
    qs('#active-filters').innerHTML = activeChipsHTML(f);
    qs('#results').innerHTML = out.length
      ? out.map(cardHTML).join('')
      : emptyHTML(f.fav ? 'Nenhum favorito ainda' : 'Nada encontrado', f.fav ? 'Toque no coração das peças que você gostar para salvá-las aqui.' : 'Nenhuma peça combina com esses filtros.', f.fav ? '<a class="btn btn--primary" href="#/loja">Explorar a loja</a>' : '<button type="button" class="btn btn--primary" data-action="filters-clear">Limpar filtros</button>');
    qsa('[data-action="filters-close"].btn').forEach((b) => { b.textContent = out.length ? `Ver ${out.length} peça${out.length > 1 ? 's' : ''}` : 'Ver produtos'; });
    setupReveal();
  }

  function mountShop(route) {
    renderResults(readFilters(route.params));
    const sync = () => {
      const f = collectFilters();
      history.replaceState(null, '', filtersToHash(f));
      renderResults(f);
      markNav({ name: 'loja', params: new URLSearchParams(location.hash.split('?')[1] || '') });
    };
    const root = viewEl();
    root.addEventListener('change', (ev) => { if (ev.target.closest('#filters, .sort')) sync(); });
    root.addEventListener('input', U.debounce((ev) => {
      if (ev.target.matches('#filters [name=q], #filters [name=min], #filters [name=max]')) sync();
    }, 180));
    root.addEventListener('click', (ev) => {
      const b = ev.target.closest('[data-unset]');
      if (!b) return;
      const f = readFilters(new URLSearchParams(location.hash.split('?')[1] || ''));
      const k = b.dataset.unset;
      if (k === 'q') f.q = '';
      else if (k === 'cat') f.cat = '';
      else if (k === 'tam') f.sizes = f.sizes.filter((x) => x !== b.dataset.val);
      else if (k === 'cor') f.colors = f.colors.filter((x) => x !== b.dataset.val);
      else if (k === 'price') { f.min = ''; f.max = ''; }
      else if (k === 'promo') f.promo = false;
      else if (k === 'fav') f.fav = false;
      history.replaceState(null, '', filtersToHash(f));
      render({ keepScroll: true });
    });
  }

  /* ---------- produto ---------- */
  function productView(id) {
    const p = state.products.find((x) => x.id === id);
    if (!p || !p.active) {
      return `<section class="container section">${emptyHTML('Produto não encontrado', 'Esse produto não está mais disponível.', '<a class="btn btn--primary" href="#/loja">Ver a loja</a>')}</section>`;
    }
    const s = state.settings;
    const cn = catName(p.categoryId);
    const pct = Domain.discountPercent(p);
    const threshold = s.lowStockThreshold;
    const soldOut = p.stock <= 0;
    const photos = p.images;
    const firstColor = p.colors.length === 1 ? p.colors[0] : null;
    let related = visible().filter((x) => x.id !== p.id && x.categoryId === p.categoryId);
    if (related.length < 4) related = related.concat(visible().filter((x) => x.id !== p.id && !related.includes(x)));
    related = related.slice(0, 4);
    const mainSrc = photos[0] || Img.cover(p, cn, firstColor && firstColor.hex);
    const wa = WhatsApp.chatUrl(s.whatsapp);
    const askUrl = wa ? WhatsApp.buildUrl(s.whatsapp, `Olá! Tenho interesse nesta peça da ${s.storeName}: ${p.name}. Poderia me ajudar?`) : '';
    const sizeOnly = p.sizes.length === 1 && /^[uú]nico$/i.test(p.sizes[0]);
    const showSizes = p.sizes.length && !(sizeOnly);

    return `
      <section class="container pdp" data-product="${esc(p.id)}">
        <nav class="crumbs" aria-label="Você está em">
          <a href="#/">Início</a><span aria-hidden="true">/</span><a href="#/loja">Loja</a><span aria-hidden="true">/</span>
          <span aria-current="page">${esc(p.name)}</span>
        </nav>
        <div class="pdp__grid">
          <div class="gallery${photos.length > 1 ? '' : ' gallery--single'}">
            <div class="gallery__main" id="g-frame">
              <img id="g-main" src="${esc(mainSrc)}" alt="${esc(p.name)}" fetchpriority="high">
              ${pct || soldOut ? `<div class="card__badges">${pct ? `<span class="badge badge--sale">−${pct}%</span>` : ''}${soldOut ? '<span class="badge badge--out">Esgotado</span>' : ''}</div>` : ''}
            </div>
            ${photos.length > 1 ? `<div class="gallery__thumbs">${photos.map((src, i) => `
              <button type="button" class="thumb ${i === 0 ? 'is-active' : ''}" data-thumb="${i}" aria-label="Ver foto ${i + 1}"><img src="${esc(src)}" alt=""></button>`).join('')}</div>` : ''}
          </div>
          <div class="pdp__info">
            <div>
              ${cn ? `<p class="pdp__cat">${esc(cn)}</p>` : ''}
              <h1 class="pdp__title">${esc(p.name)}</h1>
            </div>
            <p class="pdp__price">${priceHTML(p)}${pct ? `<span class="pdp__save">Economize ${pct}%</span>` : ''}</p>
            ${p.description ? `<p class="pdp__desc">${esc(p.description.charAt(0).toUpperCase() + p.description.slice(1))}${/[.!?]$/.test(p.description) ? '' : '.'}</p>` : ''}

            ${showSizes ? `
            <fieldset class="opt" id="opt-size">
              <legend class="opt__label">Tamanho</legend>
              <div class="chips">${p.sizes.map((sz) => `<label class="chip chip--size"><input type="radio" name="size" value="${esc(sz)}" ${p.sizes.length === 1 ? 'checked' : ''}><span>${esc(sz)}</span></label>`).join('')}</div>
              <p class="error-msg" data-error="size" hidden>Escolha um tamanho.</p>
            </fieldset>` : (sizeOnly ? `<input type="radio" name="size" value="${esc(p.sizes[0])}" checked hidden>` : '')}

            ${p.colors.length ? `
            <fieldset class="opt" id="opt-color">
              <legend class="opt__label">Cor <span class="opt__value" id="color-name">${firstColor ? esc(firstColor.name) : ''}</span></legend>
              <div class="swatches swatches--lg">${p.colors.map((c) => `
                <label class="swatch" title="${esc(c.name)}">
                  <input type="radio" name="color" value="${esc(c.name)}" data-hex="${esc(c.hex)}" ${p.colors.length === 1 ? 'checked' : ''}>
                  <span style="background:${esc(c.hex)}"></span><em class="sr-only">${esc(c.name)}</em>
                </label>`).join('')}</div>
              <p class="error-msg" data-error="color" hidden>Escolha uma cor.</p>
            </fieldset>` : ''}

            ${soldOut ? `<p class="stock stock--out">Esgotado no momento</p>` : `
            <div class="opt opt--qty">
              <span class="opt__label">Quantidade</span>
              <div class="stepper" data-stepper>
                <button type="button" class="icon-btn icon-btn--sm" data-qty="-1" aria-label="Diminuir quantidade">${Icons.minus}</button>
                <output id="qty" aria-live="polite">1</output>
                <button type="button" class="icon-btn icon-btn--sm" data-qty="1" aria-label="Aumentar quantidade">${Icons.plus}</button>
              </div>
              ${p.stock <= threshold ? `<span class="stock stock--low">Últimas ${p.stock} unidade${p.stock > 1 ? 's' : ''}</span>` : ''}
            </div>`}

            <div class="pdp__actions">
              <button type="button" class="btn btn--primary btn--lg" id="pdp-add" data-action="add" ${soldOut ? 'disabled' : ''}>${soldOut ? 'Esgotado' : 'Adicionar ao carrinho'}</button>
              ${favBtn(p, true)}
            </div>
            ${askUrl ? `<a class="btn btn--ghost pdp__wa" href="${esc(askUrl)}" target="_blank" rel="noopener">${Icons.whatsapp}Tirar dúvidas no WhatsApp</a>` : ''}

            <div class="accs">
              <details class="acc" open>
                <summary>Detalhes da peça</summary>
                <div class="acc__body">
                  <ul>
                    ${p.description ? `<li>${esc(p.description.charAt(0).toUpperCase() + p.description.slice(1))}</li>` : ''}
                    ${cn ? `<li>Categoria: ${esc(cn)}</li>` : ''}
                    ${p.colors.length ? `<li>Cores disponíveis: ${p.colors.map((c) => esc(c.name)).join(', ')}</li>` : ''}
                    ${sizeOnly ? '<li>Tamanho único</li>' : ''}
                  </ul>
                </div>
              </details>
              <details class="acc">
                <summary>Envio e entrega</summary>
                <div class="acc__body"><p>Enviamos para todo o Brasil${s.address ? `, saindo de ${esc(s.address)}` : ''}. Depois que você enviar o pedido, combinamos prazo e frete pelo WhatsApp.</p></div>
              </details>
              <details class="acc">
                <summary>Formas de pagamento</summary>
                <div class="acc__body"><p>Você escolhe na finalização: <b>Pix</b>, <b>cartão</b> (enviamos o link de pagamento pelo WhatsApp) ou <b>dinheiro</b> na entrega ou retirada.</p></div>
              </details>
              <details class="acc">
                <summary>Cuidados com a peça</summary>
                <div class="acc__body"><ul>
                  <li>Evite contato com perfume, cremes e produtos de limpeza.</li>
                  <li>Retire para tomar banho, nadar e praticar exercícios.</li>
                  <li>Guarde separada, em local seco e protegido.</li>
                  <li>Limpe com um pano macio e seco.</li>
                </ul></div>
              </details>
            </div>
          </div>
        </div>
      </section>
      ${related.length ? `
      <section class="container section">
        <div class="section__head section--center" style="text-align:center;justify-items:center">
          <p class="eyebrow">Continue explorando</p>
          <h2 class="section__title">Você também pode gostar</h2>
        </div>
        <div class="grid">${related.map(cardHTML).join('')}</div>
      </section>` : ''}
      <div class="pdp-sticky" id="pdp-sticky" aria-hidden="true">
        <div class="pdp-sticky__info"><b>${esc(p.name)}</b><span>${fmtBRL(priceOf(p))}</span></div>
        <button type="button" class="btn btn--primary" data-action="add" tabindex="-1" ${soldOut ? 'disabled' : ''}>${soldOut ? 'Esgotado' : 'Adicionar'}</button>
      </div>`;
  }

  function mountProduct(id) {
    const p = state.products.find((x) => x.id === id);
    if (!p || !p.active) return;
    const root = viewEl();
    let qty = 1;
    const cn = catName(p.categoryId);
    const main = qs('#g-main');
    document.body.classList.add('pdp-open');

    /* zoom da foto seguindo o mouse */
    const frame = qs('#g-frame');
    if (frame) frame.addEventListener('mousemove', (ev) => {
      const r = frame.getBoundingClientRect();
      frame.style.setProperty('--zx', `${((ev.clientX - r.left) / r.width * 100).toFixed(1)}%`);
      frame.style.setProperty('--zy', `${((ev.clientY - r.top) / r.height * 100).toFixed(1)}%`);
    });

    /* barra de compra fixa no celular quando o botão sai da tela */
    const sticky = qs('#pdp-sticky');
    const addBtn = qs('#pdp-add');
    if (sticky && addBtn && 'IntersectionObserver' in window) {
      new IntersectionObserver(([en]) => {
        const on = !en.isIntersecting && en.boundingClientRect.top < 0;
        sticky.classList.toggle('is-on', on);
        sticky.setAttribute('aria-hidden', String(!on));
        qs('button', sticky).tabIndex = on ? 0 : -1;
      }).observe(addBtn);
    }

    root.addEventListener('click', (ev) => {
      const thumb = ev.target.closest('[data-thumb]');
      if (thumb) {
        main.src = p.images[Number(thumb.dataset.thumb)];
        qsa('.thumb', root).forEach((t) => t.classList.toggle('is-active', t === thumb));
        return;
      }
      const q = ev.target.closest('[data-qty]');
      if (q) {
        qty = Math.min(p.stock, Math.max(1, qty + Number(q.dataset.qty)));
        qs('#qty').textContent = String(qty);
        return;
      }
      if (ev.target.closest('[data-action="add"]')) addToCart();
    });

    root.addEventListener('change', (ev) => {
      if (ev.target.name === 'color') {
        qs('#color-name').textContent = ev.target.value;
        if (!p.images.length) main.src = Img.cover(p, cn, ev.target.dataset.hex);
        qs('[data-error="color"]')?.setAttribute('hidden', '');
      }
      if (ev.target.name === 'size') qs('[data-error="size"]')?.setAttribute('hidden', '');
    });

    function addToCart() {
      const size = (qs('[name=size]:checked', root) || { value: '' }).value;
      const colorInput = qs('[name=color]:checked', root);
      let ok = true;
      if (p.sizes.length && !size) { qs('[data-error="size"]').hidden = false; ok = false; }
      if (p.colors.length && !colorInput) { qs('[data-error="color"]').hidden = false; ok = false; }
      if (!ok) { (qs('.error-msg:not([hidden])', root)?.closest('fieldset') || root).scrollIntoView({ block: 'center', behavior: 'smooth' }); return; }
      const res = Cart.add(p, size, colorInput ? colorInput.value : '', qty);
      if (!res.ok) { toast(res.message, 'error'); return; }
      openCart();
    }
  }

  /* ---------- carrinho (gaveta) ---------- */
  let cartModal = null;

  function cartBodyHTML() {
    const lines = Cart.lines(state.products);
    if (!lines.length) {
      return `<div class="empty empty--cart"><h3>Seu carrinho está vazio</h3><p class="muted">Escolha tamanho e cor nos produtos para montar seu pedido.</p>
        <a class="btn btn--primary" href="#/loja" data-close>Ver a loja</a></div>`;
    }
    return `<ul class="cart-lines">${lines.map((l) => {
      const cn = catName(l.product.categoryId);
      const colorHex = (l.product.colors.find((c) => c.name === l.color) || {}).hex;
      const opts = [l.size && `Tam. ${l.size}`, l.color].filter(Boolean).join(' · ');
      return `
        <li class="cl" data-key="${esc(l.key)}">
          <a class="cl__img" href="#/produto/${esc(l.product.id)}" data-close><img src="${esc(Img.cover(l.product, cn, colorHex))}" alt=""></a>
          <div class="cl__main">
            <p class="cl__name">${esc(l.product.name)}</p>
            ${opts ? `<p class="cl__opts">${esc(opts)}</p>` : ''}
            <div class="cl__row">
              <div class="stepper stepper--sm">
                <button type="button" class="icon-btn icon-btn--sm" data-cart-qty="-1" aria-label="Diminuir quantidade de ${esc(l.product.name)}">${Icons.minus}</button>
                <output>${l.qty}</output>
                <button type="button" class="icon-btn icon-btn--sm" data-cart-qty="1" aria-label="Aumentar quantidade de ${esc(l.product.name)}">${Icons.plus}</button>
              </div>
              <span class="cl__price">${fmtBRL(l.subtotal)}</span>
            </div>
            ${l.qty > 1 ? `<p class="cl__unit">${fmtBRL(l.unitPrice)} cada</p>` : ''}
          </div>
          <button type="button" class="icon-btn icon-btn--sm icon-btn--danger" data-cart-remove aria-label="Remover ${esc(l.product.name)} do carrinho">${Icons.trash}</button>
        </li>`;
    }).join('')}</ul>`;
  }

  function cartFootHTML() {
    if (Cart.isEmpty()) return '';
    const total = Cart.total(state.products);
    return `
      <dl class="totals">
        <div><dt>Subtotal</dt><dd>${fmtBRL(total)}</dd></div>
        <div class="totals__total"><dt>Total</dt><dd>${fmtBRL(total)}</dd></div>
      </dl>
      <p class="muted small">A entrega você combina no WhatsApp.</p>
      <button type="button" class="btn btn--primary btn--lg btn--block" data-action="checkout">Finalizar pedido</button>
      <button type="button" class="btn btn--ghost btn--block" data-close>Continuar comprando</button>`;
  }

  function renderCart() {
    if (!cartModal) return;
    qs('.modal__body', cartModal.el).innerHTML = cartBodyHTML();
    const foot = qs('.modal__foot', cartModal.el);
    foot.innerHTML = cartFootHTML();
    foot.hidden = Cart.isEmpty();
  }

  function openCart() {
    if (cartModal) return;
    const notes = Cart.sync(state.products);
    cartModal = U.openModal({
      title: 'Seu carrinho', drawer: true, body: '', footer: ' ',
      onClose: () => { cartModal = null; },
    });
    renderCart();
    notes.forEach((n) => toast(n, 'info'));
    cartModal.el.addEventListener('click', (ev) => {
      const line = ev.target.closest('.cl');
      const qtyBtn = ev.target.closest('[data-cart-qty]');
      if (qtyBtn && line) {
        const cur = Cart.lines(state.products).find((l) => l.key === line.dataset.key);
        if (cur) {
          const res = Cart.setQty(cur.key, cur.qty + Number(qtyBtn.dataset.cartQty), state.products);
          if (!res.ok && res.message) toast(res.message, 'error');
        }
      } else if (ev.target.closest('[data-cart-remove]') && line) {
        Cart.remove(line.dataset.key);
      } else if (ev.target.closest('[data-action="checkout"]')) {
        openCheckout();
      }
    });
  }

  /* ---------- finalização pelo WhatsApp ---------- */
  const CUSTOMER_KEY = 'loja:customer';
  const loadCustomer = () => { try { return JSON.parse(localStorage.getItem(CUSTOMER_KEY)) || {}; } catch (e) { return {}; } };

  /** payment: { method: 'pix'|'card'|'cash', changeFor: number|null, noChange: boolean } */
  function paymentSummaryHTML(payment, total) {
    if (!payment || !payment.method) return '';
    const lines = [`<div class="sum-pay"><span>Pagamento</span><b>${esc(WhatsApp.paymentLabel(payment.method))}</b></div>`];
    if (payment.method === 'cash') {
      if (payment.noChange) lines.push('<div class="sum-pay"><span>Troco</span><b>Não precisa</b></div>');
      else if (Number.isFinite(payment.changeFor) && payment.changeFor > 0) {
        lines.push(`<div class="sum-pay"><span>Troco para</span><b>${fmtBRL(payment.changeFor)}</b></div>`);
        lines.push(`<div class="sum-pay"><span>Troco</span><b>${fmtBRL(Math.max(0, payment.changeFor - total))}</b></div>`);
      }
    }
    return lines.join('');
  }

  function checkoutSummaryHTML(lines, total, payment) {
    return `
      <ul class="sum-lines">${lines.map((l) => `
        <li><span>${l.qty}× ${esc(l.product.name)}<small>${esc([l.size, l.color].filter(Boolean).join(' · '))}</small></span><b>${fmtBRL(l.subtotal)}</b></li>`).join('')}
      </ul>
      <div class="totals__total row"><span>Total</span><b class="grow text-right">${fmtBRL(total)}</b></div>
      <div id="sum-payment">${paymentSummaryHTML(payment, total)}</div>`;
  }

  function openCheckout() {
    if (cartModal) cartModal.close();
    const s = state.settings;
    const notes = Cart.sync(state.products);
    notes.forEach((n) => toast(n, 'info'));
    const lines = Cart.lines(state.products);
    if (!lines.length) { toast('Seu carrinho está vazio.', 'error'); return; }

    if (!WhatsApp.chatUrl(s.whatsapp)) {
      U.openModal({
        title: 'Não foi possível finalizar', size: 'sm',
        body: `<p>Esta loja ainda não configurou o número de WhatsApp para receber pedidos. Seus itens continuam salvos no carrinho.</p>`,
        footer: '<button type="button" class="btn btn--primary" data-close>Entendi</button>',
      });
      return;
    }

    const total = Cart.total(state.products);
    const saved = loadCustomer();
    const m = U.openModal({
      title: 'Finalizar pedido', size: 'lg',
      body: `
        <div class="checkout">
          <form id="checkout-form" class="stack" novalidate>
            <p class="muted">Preencha seus dados. Depois abriremos o WhatsApp da loja com o pedido pronto para enviar.</p>
            <div class="field" data-f="name"><label for="c-name">Nome <span class="req">*</span></label>
              <input id="c-name" name="name" type="text" autocomplete="name" value="${esc(saved.name || '')}"><p class="error-msg" hidden></p></div>
            <div class="form-grid">
              <div class="field" data-f="phone"><label for="c-phone">Telefone <span class="muted">(opcional)</span></label>
                <input id="c-phone" name="phone" type="tel" autocomplete="tel" inputmode="tel" placeholder="(65) 90000-0000" value="${esc(saved.phone || '')}"><p class="error-msg" hidden></p></div>
              <div class="field" data-f="city"><label for="c-city">Cidade <span class="req">*</span></label>
                <input id="c-city" name="city" type="text" autocomplete="address-level2" value="${esc(saved.city || '')}"><p class="error-msg" hidden></p></div>
            </div>
            <div class="field"><label for="c-address">Endereço ou forma de retirada <span class="muted">(opcional)</span></label>
              <input id="c-address" name="address" type="text" autocomplete="street-address" placeholder="Rua, número, bairro — ou “retiro na loja”" value="${esc(saved.address || '')}"></div>
            <div class="field"><label for="c-notes">Observações <span class="muted">(opcional)</span></label>
              <textarea id="c-notes" name="notes" rows="3" placeholder="Algo que a loja precisa saber?"></textarea></div>
            <fieldset class="field pay" data-f="payment">
              <legend class="pay__label">Forma de pagamento <span class="req">*</span></legend>
              <div class="pay-grid" role="radiogroup" aria-label="Forma de pagamento">
                <label class="pay-opt"><input type="radio" name="payment" value="pix" ${saved.payment !== 'card' && saved.payment !== 'cash' ? 'checked' : ''}>
                  <span class="pay-opt__name">Pix</span><span class="pay-opt__desc">Você paga pelo Pix e envia o comprovante no WhatsApp</span></label>
                <label class="pay-opt"><input type="radio" name="payment" value="card" ${saved.payment === 'card' ? 'checked' : ''}>
                  <span class="pay-opt__name">Cartão</span><span class="pay-opt__desc">A loja envia o link de pagamento no WhatsApp</span></label>
                <label class="pay-opt"><input type="radio" name="payment" value="cash" ${saved.payment === 'cash' ? 'checked' : ''}>
                  <span class="pay-opt__name">Dinheiro</span><span class="pay-opt__desc">Pagamento na entrega ou retirada</span></label>
              </div>
              <div class="change-box" id="change-box" ${saved.payment === 'cash' ? '' : 'hidden'}>
                <div class="field" data-f="changeFor"><label for="c-change">Troco para quanto? <span class="muted">(opcional)</span></label>
                  <input id="c-change" name="changeFor" type="text" inputmode="decimal" placeholder="Ex.: 100,00" value="${esc(U.moneyInputValue(saved.changeFor))}" ${saved.noChange ? 'disabled' : ''}><p class="error-msg" hidden></p></div>
                <label class="check"><input type="checkbox" name="noChange" id="c-nochange" ${saved.noChange ? 'checked' : ''}><span>Não preciso de troco</span></label>
              </div>
            </fieldset>
          </form>
          <aside class="checkout__sum" aria-label="Resumo do pedido">
            <h3>Resumo</h3>
            ${checkoutSummaryHTML(lines, total, { method: saved.payment === 'card' || saved.payment === 'cash' ? saved.payment : 'pix', changeFor: Number.isFinite(Number(saved.changeFor)) ? Number(saved.changeFor) : null, noChange: !!saved.noChange })}
            <p class="muted small">O pedido só é confirmado depois que a loja responder no WhatsApp.</p>
          </aside>
        </div>`,
      footer: `<button type="button" class="btn btn--ghost" data-close>Voltar ao carrinho</button>
               <button type="submit" form="checkout-form" class="btn btn--primary btn--lg">${Icons.whatsapp}Enviar pelo WhatsApp</button>`,
      onClose: (res) => { if (res !== 'sent') openCart(); },
    });

    const form = qs('#checkout-form', m.el);
    const setError = (name, msg) => {
      const f = qs(`[data-f="${name}"]`, form);
      if (!f) return;
      f.classList.toggle('has-error', !!msg);
      const e = qs('.error-msg', f); e.hidden = !msg; e.textContent = msg || '';
    };
    const readPayment = () => {
      const method = (qs('[name="payment"]:checked', form) || { value: 'pix' }).value;
      const noChange = qs('#c-nochange', form).checked;
      const v = U.parseMoney(qs('#c-change', form).value);
      return { method, noChange, changeFor: method === 'cash' && !noChange && Number.isFinite(v) && v > 0 ? v : null };
    };
    const syncPaymentUI = () => {
      const p = readPayment();
      qs('#change-box', form).hidden = p.method !== 'cash';
      qs('#c-change', form).disabled = p.noChange;
      const sum = qs('#sum-payment', m.el);
      if (sum) sum.innerHTML = paymentSummaryHTML(p, total);
    };
    form.addEventListener('change', (ev) => {
      if (ev.target.name === 'payment' || ev.target.name === 'noChange') {
        if (ev.target.name === 'noChange' && ev.target.checked) setError('changeFor', '');
        syncPaymentUI();
      }
    });
    form.addEventListener('input', (ev) => { if (ev.target.name) setError(ev.target.name, ''); if (ev.target.name === 'changeFor') syncPaymentUI(); });
    form.addEventListener('submit', (ev) => {
      ev.preventDefault();
      const data = Object.fromEntries(new FormData(form).entries());
      Object.keys(data).forEach((k) => { data[k] = String(data[k]).trim(); });
      let firstBad = null;
      const bad = (name, msg) => { setError(name, msg); firstBad = firstBad || name; };
      ['name', 'phone', 'city'].forEach((n) => setError(n, ''));
      if (!data.name) bad('name', 'Informe seu nome.');
      if (!data.city) bad('city', 'Informe sua cidade.');
      if (data.phone && U.digits(data.phone).length < 10) bad('phone', 'Digite o telefone com DDD.');
      if (firstBad) { qs(`[name="${firstBad}"]`, form).focus(); return; }

      // confere de novo o carrinho (o estoque pode ter mudado)
      const warn = Cart.sync(state.products);
      const fresh = Cart.lines(state.products);
      if (warn.length || !fresh.length) {
        warn.forEach((n) => toast(n, 'error'));
        m.close('retry');
        return;
      }
      const totalNow = Cart.total(state.products);
      const payment = readPayment();
      if (payment.method === 'cash' && !payment.noChange) {
        const raw = U.parseMoney(form.changeFor.value);
        if (Number.isFinite(raw) && raw > 0 && raw < totalNow) {
          setError('changeFor', `O troco precisa ser de pelo menos ${fmtBRL(totalNow)}, o total do pedido.`);
          qs('#c-change', form).focus();
          return;
        }
      }
      const message = WhatsApp.buildMessage({ storeName: s.storeName, lines: fresh, customer: data, total: totalNow, payment });
      const url = WhatsApp.buildUrl(s.whatsapp, message);
      try { localStorage.setItem(CUSTOMER_KEY, JSON.stringify({ name: data.name, phone: data.phone, city: data.city, address: data.address, payment: payment.method, changeFor: payment.changeFor, noChange: payment.noChange })); } catch (e) { /* ok */ }

      openWhatsApp(url);
      m.close('sent');
      showSent(url, message);
    });
  }

  function openWhatsApp(url) {
    const a = document.createElement('a');
    a.href = url; a.target = '_blank'; a.rel = 'noopener';
    document.body.appendChild(a); a.click(); a.remove();
  }

  function showSent(url, message) {
    const m = U.openModal({
      title: 'Falta só enviar no WhatsApp', size: 'sm',
      body: `
        <div class="stack">
          <p>Abrimos o WhatsApp da loja com o seu pedido escrito. <b>Aperte enviar lá</b> para a loja receber.</p>
          <p class="muted">Não abriu? Use um dos botões abaixo. O pedido só vale depois que a loja confirmar com você.</p>
          <a class="btn btn--primary btn--block" href="${esc(url)}" target="_blank" rel="noopener">${Icons.whatsapp}Abrir o WhatsApp de novo</a>
          <button type="button" class="btn btn--ghost btn--block" data-copy>Copiar mensagem do pedido</button>
        </div>`,
      footer: `<button type="button" class="btn btn--ghost" data-close>Manter o carrinho</button>
               <button type="button" class="btn btn--primary" data-clear>Já enviei, limpar carrinho</button>`,
    });
    qs('[data-copy]', m.el).addEventListener('click', async (ev) => {
      const ok = await U.copyText(message);
      ev.currentTarget.textContent = ok ? 'Mensagem copiada' : 'Não foi possível copiar';
    });
    qs('[data-clear]', m.el).addEventListener('click', () => { Cart.clear(); m.close(); toast('Carrinho limpo. Obrigado pelo pedido!'); });
  }

  /* ---------- rotas ---------- */
  function parseRoute() {
    const raw = location.hash.replace(/^#/, '') || '/';
    if (ANCHORS.includes(raw)) return { name: 'home', params: new URLSearchParams(), anchor: raw };
    const [path, query = ''] = raw.split('?');
    const params = new URLSearchParams(query);
    if (path === '/loja') return { name: 'loja', params };
    const m = path.match(/^\/produto\/(.+)$/);
    if (m) return { name: 'produto', params, id: decodeURIComponent(m[1]) };
    return { name: 'home', params };
  }

  let currentView = null;
  function render({ keepScroll = false } = {}) {
    const route = parseRoute();
    // troca o nó da área principal para descartar os ouvintes da tela anterior
    const old = viewEl();
    const fresh = old.cloneNode(false);
    old.replaceWith(fresh);
    const el = viewEl();
    document.body.classList.remove('pdp-open');
    closeSearch();

    if (route.name === 'loja') { el.innerHTML = shopView(route); mountShop(route); setTitle(shopTitle(readFilters(route.params)) === 'Loja' ? 'Loja' : shopTitle(readFilters(route.params))); }
    else if (route.name === 'produto') {
      el.innerHTML = productView(route.id); mountProduct(route.id);
      const p = state.products.find((x) => x.id === route.id);
      setTitle(p ? p.name : 'Produto');
    } else { el.innerHTML = homeView(); mountHome(); setTitle(''); }

    markNav(route);
    currentView = route.name;
    setupReveal();
    if (!keepScroll) {
      if (route.anchor) setTimeout(() => qs('#' + route.anchor)?.scrollIntoView({ behavior: 'smooth' }), 30);
      else window.scrollTo(0, 0);
      el.focus({ preventScroll: true });
    }
  }

  function closeMenu() {
    const header = qs('#site-header');
    header.classList.remove('is-menu-open');
    document.body.classList.remove('menu-open');
    const b = qs('[data-action="menu"]'); if (b) b.setAttribute('aria-expanded', 'false');
  }

  function bindGlobal() {
    const header = qs('#site-header');
    /* cabeçalho ganha sombra e encolhe ao rolar; some ao descer e volta ao subir */
    let lastY = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      header.classList.toggle('is-scrolled', y > 24);
      const dy = y - lastY;
      const busy = header.classList.contains('is-menu-open') || (qs('#searchbar') && !qs('#searchbar').hidden) || header.matches(':focus-within');
      if (!reduceMotion() && y > 520 && dy > 8 && !busy) header.classList.add('is-hidden');
      else if (dy < -6 || y < 520) header.classList.remove('is-hidden');
      lastY = y;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    on(header, 'click', '[data-action="menu"]', (ev, btn) => {
      const open = header.classList.toggle('is-menu-open');
      btn.setAttribute('aria-expanded', String(open));
      document.body.classList.toggle('menu-open', open);
    });
    on(header, 'click', '[data-action="menu-close"]', closeMenu);
    on(header, 'click', '#nav a', closeMenu);
    on(header, 'click', '[data-action="cart"]', openCart);
    on(header, 'click', '[data-action="search"]', () => { const bar = qs('#searchbar'); if (bar.hidden) openSearch(); else closeSearch(); });
    on(header, 'click', '[data-action="search-close"]', closeSearch);
    on(header, 'click', '#searchbar a', closeSearch);
    on(header, 'click', '[data-scroll]', (ev, a) => {
      ev.preventDefault();
      if (currentView !== 'home') { location.hash = '#' + a.dataset.scroll; return; }
      qs('#' + a.dataset.scroll)?.scrollIntoView({ behavior: 'smooth' });
    });
    header.addEventListener('input', (ev) => { if (ev.target.matches('#searchbar input')) renderSearchResults(ev.target.value); });
    header.addEventListener('submit', (ev) => {
      if (!ev.target.matches('[data-search]')) return;
      ev.preventDefault();
      const q = ev.target.q.value.trim();
      closeSearch();
      location.hash = '#/loja' + (q ? '?q=' + encodeURIComponent(q) : '');
      ev.target.q.blur();
    });
    document.addEventListener('keydown', (ev) => {
      if (ev.key !== 'Escape') return;
      closeSearch(); closeMenu();
    });
    document.addEventListener('click', (ev) => {
      const bar = qs('#searchbar');
      if (bar && !bar.hidden && !ev.target.closest('#site-header')) closeSearch();
    });

    on(document, 'click', '[data-fav]', (ev, btn) => {
      ev.preventDefault(); ev.stopPropagation();
      const p = state.products.find((x) => x.id === btn.dataset.fav);
      const now = toggleFav(btn.dataset.fav);
      toast(now ? `${p ? p.name : 'Peça'} salva nos favoritos.` : 'Removida dos favoritos.', 'info');
    });
    document.addEventListener('favs:change', () => {
      updateFavBadge();
      if (currentView === 'loja' && qs('#filters')) {
        const f = collectFilters();
        if (f.fav) renderResults(f);
      }
    });

    on(document, 'click', '[data-action="filters"]', () => document.body.classList.add('filters-open'));
    on(document, 'click', '[data-action="filters-close"]', () => document.body.classList.remove('filters-open'));
    on(document, 'click', '[data-action="filters-clear"]', () => {
      history.replaceState(null, '', '#/loja');
      document.body.classList.remove('filters-open');
      render({ keepScroll: true });
    });
    on(document, 'click', '.empty [data-close]', () => { /* links dentro da gaveta fecham via modal */ });

    window.addEventListener('hashchange', () => { document.body.classList.remove('filters-open'); closeMenu(); render(); });
    document.addEventListener('cart:change', () => { updateCartBadge(); renderCart(); });

    // mudanças feitas no painel (outra aba) aparecem aqui sem recarregar
    window.addEventListener('storage', async (ev) => {
      if (!ev.key || !ev.key.startsWith(Loja.STORAGE_PREFIX)) return;
      await loadData();
      renderChrome();
      render({ keepScroll: true });
      renderCart();
    });
  }

  async function start() {
    try {
      await Repo.init();
      await loadData();
    } catch (e) {
      qs('#view').innerHTML = `<section class="container section">${emptyHTML('Não foi possível carregar a loja', 'Seu navegador bloqueou o armazenamento local. Ative o armazenamento do site e recarregue a página.')}</section>`;
      return;
    }
    renderChrome();
    bindGlobal();
    render();
    Cart.sync(state.products);
  }

  document.addEventListener('DOMContentLoaded', start);
})(window);
