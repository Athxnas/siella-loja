/* =========================================================
   app.js (loja) — rotas, telas, carrinho e finalização
   Rotas:  #/            página inicial
           #/loja?...    catálogo com filtros
           #/produto/ID  página do produto
   ========================================================= */
(function (global) {
  'use strict';
  const Loja = global.Loja;
  const { U, Icons, Repo, Domain, Img, Theme, Cart, WhatsApp } = Loja;
  const { esc, fmtBRL, qs, qsa, on, toast } = U;

  const state = { settings: null, products: [], categories: [] };
  const viewEl = () => qs('#view');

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

  function setTitle(part) {
    const s = state.settings;
    document.title = part ? `${part} — ${s.storeName}` : `${s.storeName} — ${s.tagline}`;
  }

  /* ---------- peças de interface ---------- */
  function priceHTML(p) {
    return Domain.isPromo(p)
      ? `<span class="price price--promo">${fmtBRL(priceOf(p))}</span> <span class="price-old">${fmtBRL(p.price)}</span>`
      : `<span class="price">${fmtBRL(p.price)}</span>`;
  }

  function cardHTML(p) {
    const cn = catName(p.categoryId);
    const pct = Domain.discountPercent(p);
    const soldOut = p.stock <= 0;
    const second = p.images[1] ? `<img class="card__img card__img--alt" loading="lazy" src="${esc(p.images[1])}" alt="">` : '';
    const dots = p.colors.slice(0, 5).map((c) => `<li style="background:${esc(c.hex)}" title="${esc(c.name)}"></li>`).join('');
    return `
      <a class="card${soldOut ? ' is-soldout' : ''}" href="#/produto/${esc(p.id)}">
        <div class="card__media">
          <img class="card__img" loading="lazy" src="${esc(Img.cover(p, cn))}" alt="${esc(p.name)}">
          ${second}
          ${pct ? `<span class="hangtag"><b>−${pct}%</b></span>` : ''}
          ${soldOut ? '<span class="card__soldout">Esgotado</span>' : ''}
        </div>
        <div class="card__body">
          <h3 class="card__name">${esc(p.name)}</h3>
          <p class="card__meta">${esc(cn)}${p.colors.length ? ` · ${p.colors.length} cor${p.colors.length > 1 ? 'es' : ''}` : ''}</p>
          <p class="card__price">${priceHTML(p)}</p>
          ${dots ? `<ul class="dots" aria-hidden="true">${dots}</ul>` : ''}
        </div>
      </a>`;
  }

  function emptyHTML(title, text, action = '') {
    return `<div class="empty"><h2>${esc(title)}</h2><p class="muted">${esc(text)}</p>${action}</div>`;
  }

  /* ---------- cabeçalho e rodapé ---------- */
  function renderChrome() {
    const s = state.settings;
    const hasPromo = visible().some(Domain.isPromo);
    const brand = s.logo
      ? `<img class="brand__logo" src="${esc(s.logo)}" alt="${esc(s.storeName)}">`
      : `<span class="brand__name">${esc(s.storeName)}</span>`;
    const cats = state.categories
      .map((c) => ({ c, n: visible().filter((p) => p.categoryId === c.id).length }))
      .filter((x) => x.n > 0);
    /* faixa de anúncio acima do cabeçalho (rola junto com a página,
       não fica grudada): usa a frase curta da loja */
    if (!qs('#announce')) {
      qs('#site-header').insertAdjacentHTML('beforebegin', '<div class="announce" id="announce" role="note"></div>');
    }
    qs('#announce').textContent = s.tagline || 'Peças selecionadas com carinho — fale com a gente no WhatsApp';
    qs('#site-header').innerHTML = `
      <div class="header__inner">
        <button class="icon-btn menu-btn" type="button" data-action="menu" aria-label="Abrir menu" aria-expanded="false" aria-controls="nav">${Icons.menu}</button>
        <a class="brand" href="#/" aria-label="${esc(s.storeName)} — início">${brand}</a>
        <nav class="nav" id="nav" aria-label="Principal">
          <a href="#/" data-nav="home">Início</a>
          <div class="nav__item">
            <a href="#/loja" data-nav="loja" aria-haspopup="true" aria-expanded="false">Loja</a>
            ${cats.length ? `<div class="nav__drop">
              ${cats.map(({ c, n }) => `<a href="#/loja?cat=${esc(c.id)}"><span>${esc(c.name)}</span><span>${n}</span></a>`).join('')}
              <a class="nav__drop-all" href="#/loja"><span>Ver tudo</span></a>
            </div>` : ''}
          </div>
          ${hasPromo ? '<a href="#/loja?promo=1" data-nav="promo">Promoções</a>' : ''}
          <a href="#contato" data-scroll="contato">Contato</a>
        </nav>
        <form class="search" role="search" data-search>
          <input type="search" name="q" placeholder="Buscar produtos" aria-label="Buscar produtos" autocomplete="off">
          <button type="submit" class="icon-btn icon-btn--sm" aria-label="Buscar">${Icons.search}</button>
        </form>
        <button class="cart-btn" type="button" data-action="cart" aria-label="Abrir carrinho">
          ${Icons.cart}<span class="cart-btn__count" data-cart-count hidden>0</span>
        </button>
      </div>`;
    /* o submenu abre por CSS (:hover / :focus-within); aqui só
       mantemos o aria-expanded sincronizado */
    const navItem = qs('.nav__item');
    if (navItem) {
      const lojaLink = qs('a[data-nav="loja"]', navItem);
      ['mouseenter', 'focusin'].forEach((ev) => navItem.addEventListener(ev, () => lojaLink.setAttribute('aria-expanded', 'true')));
      ['mouseleave', 'focusout'].forEach((ev) => navItem.addEventListener(ev, () => lojaLink.setAttribute('aria-expanded', 'false')));
    }
    renderFooter();
    updateCartBadge();
  }

  function renderFooter() {
    const s = state.settings;
    const wa = WhatsApp.chatUrl(s.whatsapp);
    const ig = U.instagramUrl(s.instagram);
    const contacts = [
      wa ? `<li><a href="${esc(wa)}" target="_blank" rel="noopener">${Icons.whatsapp}<span>WhatsApp ${esc(s.whatsapp)}</span></a></li>` : '',
      s.phone ? `<li><a href="tel:${esc(U.digits(s.phone))}"><span>${esc(s.phone)}</span></a></li>` : '',
      s.email ? `<li><a href="mailto:${esc(s.email)}"><span>${esc(s.email)}</span></a></li>` : '',
      s.address ? `<li><span>${esc(s.address)}</span></li>` : '',
      s.hours ? `<li><span>${esc(s.hours)}</span></li>` : '',
    ].filter(Boolean).join('');
    qs('#site-footer').innerHTML = `
      <div class="container footer__grid">
        <div class="footer__brand">
          ${s.logo ? `<img class="footer__logo" src="${esc(s.logo)}" alt="">` : ''}
          <p class="footer__name">${esc(s.storeName)}</p>
          <p class="muted">${esc(s.tagline)}</p>
        </div>
        <div>
          <h2 class="footer__h">Atendimento</h2>
          <ul class="footer__list">${contacts || '<li class="muted">Informações de contato em breve.</li>'}</ul>
        </div>
        <div>
          <h2 class="footer__h">Redes</h2>
          <ul class="footer__list">
            ${ig ? `<li><a href="${esc(ig)}" target="_blank" rel="noopener">${Icons.instagram}<span>${esc(U.instagramLabel(s.instagram))}</span></a></li>` : '<li class="muted">Em breve.</li>'}
          </ul>
        </div>
      </div>
      <div class="container footer__base">
        <p>© ${new Date().getFullYear()} ${esc(s.storeName)}. Pedidos finalizados pelo WhatsApp.</p>
        <a href="admin.html">Acesso da loja</a>
      </div>`;
  }

  function updateCartBadge() {
    const n = Cart.count();
    const el = qs('[data-cart-count]');
    if (!el) return;
    el.textContent = n > 99 ? '99+' : String(n);
    el.hidden = n === 0;
    const btn = qs('.cart-btn');
    if (btn) btn.setAttribute('aria-label', n ? `Abrir carrinho, ${n} ${n === 1 ? 'item' : 'itens'}` : 'Abrir carrinho');
  }

  function markNav(route) {
    qsa('#nav a[data-nav]').forEach((a) => {
      const k = a.dataset.nav;
      const active = (k === 'home' && route.name === 'home')
        || (k === 'loja' && (route.name === 'loja' || route.name === 'produto') && !route.params.get('promo'))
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

  /* Dados de contato do lado direito, com ícones discretos. */
  function contactRowsHTML(s) {
    const rows = [
      [s.phone, Icons.phone],
      [s.email, Icons.mail],
      [s.address, Icons.pin],
      [s.hours, Icons.clock],
    ].filter(([v]) => v);
    if (!rows.length) return '';
    return `<ul class="about__contact">${rows.map(([v, icon]) => `<li>${icon}<span>${esc(v)}</span></li>`).join('')}</ul>`;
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
    /* Progresso pelo topo do texto na tela: 0 quando entra (90% da
       altura) e 1 quando chega a 30% — assim a revelação sempre
       completa, mesmo com a seção perto do fim da página (onde não há
       rolagem suficiente para o topo chegar a 0). */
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
    // a itálica serifada das palavras-chave (mesma fonte do título)
    if (Theme && typeof Theme.loadAccentItalic === 'function') Theme.loadAccentItalic();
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
      }, { threshold: 0.1, rootMargin: '0px 0px -48px 0px' });
    }
    qsa('#view .hero, #view .section, #view .cats, #view .card').forEach((el) => {
      if (el.classList.contains('reveal')) return;
      el.classList.add('reveal');
      const sibs = el.parentElement ? Array.from(el.parentElement.children).filter((c) => c.classList.contains('reveal')) : [el];
      el.style.setProperty('--reveal-delay', `${Math.min(Math.max(sibs.indexOf(el), 0), 5) * 70}ms`);
      revealObserver.observe(el);
    });
    setupAboutScroll();
  }

  function homeView() {
    const s = state.settings;
    const list = visible();
    if (!list.length) {
      return `<section class="container section">${emptyHTML('A loja está sendo montada', 'Ainda não há produtos à venda. Volte em breve.')}</section>`;
    }
    let featured = list.filter((p) => p.featured);
    if (!featured.length) featured = list;
    featured = featured.slice(0, featured.length >= 8 ? 8 : 4);
    const promos = list.filter(Domain.isPromo).slice(0, 4);
    const cats = state.categories
      .map((c) => ({ c, n: list.filter((p) => p.categoryId === c.id).length }))
      .filter((x) => x.n > 0);
    const art = s.banner || Img.heroArt(s.colors);
    const wa = WhatsApp.chatUrl(s.whatsapp);

    return `
      <section class="hero">
        <div class="container hero__grid">
          <div class="hero__copy">
            ${heroTitleHTML(s)}
            <p class="hero__text">${esc(s.heroText)}</p>
            <div class="row hero__cta">
              <a class="btn btn--primary btn--lg" href="#/loja">${esc(s.heroCta || 'Ver a loja')}</a>
              ${promos.length ? '<a class="btn btn--ghost btn--lg" href="#/loja?promo=1">Ver promoções</a>' : ''}
            </div>
          </div>
          <div class="hero__art">
            <img src="${esc(art)}" alt="">
            <div class="hangtag hangtag--lg"><b>Finalize pelo WhatsApp</b><span>Sem cadastro e sem taxa de cartão</span></div>
          </div>
        </div>
      </section>

      ${cats.length ? `
      <nav class="cats container" aria-label="Categorias">
        <a class="cats__item" href="#/loja"><span class="cats__name">Tudo</span><span class="cats__n">${list.length}</span></a>
        ${cats.map(({ c, n }) => `<a class="cats__item" href="#/loja?cat=${esc(c.id)}"><span class="cats__name">${esc(c.name)}</span><span class="cats__n">${n}</span></a>`).join('')}
      </nav>` : ''}

      <section class="container section">
        <div class="section__head">
          <p class="eyebrow">Nossas peças</p>
          <h2 class="section__title">Em destaque</h2>
          <a class="link" href="#/loja">Ver tudo</a>
        </div>
        <div class="grid">${featured.map(cardHTML).join('')}</div>
      </section>

      ${promos.length ? `
      <section class="promo-band">
        <div class="container section">
          <div class="section__head">
            <p class="eyebrow">Ofertas</p>
            <h2 class="section__title">Promoções</h2>
            <a class="link" href="#/loja?promo=1">Ver todas</a>
          </div>
          <div class="grid">${promos.map(cardHTML).join('')}</div>
        </div>
      </section>` : ''}

      <section class="container section about" id="contato">
        <div class="about__main">
          <p class="eyebrow about__eyebrow">Sobre a Siella</p>
          <span class="about__rule" aria-hidden="true"></span>
          <p class="about__text">${aboutWordsHTML(s.description)}</p>
        </div>
        <div class="about__side">
          ${wa ? `<a class="btn btn--primary btn--lg" href="${esc(wa)}" target="_blank" rel="noopener">${Icons.whatsapp}Falar no WhatsApp</a>` : ''}
          ${contactRowsHTML(s)}
        </div>
      </section>`;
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
      min: n('min'), max: n('max'), promo: params.get('promo') === '1', sort: SORTS[params.get('ord')] ? params.get('ord') : 'novos',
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
    if (f.sort !== 'novos') p.set('ord', f.sort);
    const qsStr = p.toString();
    return '#/loja' + (qsStr ? '?' + qsStr : '');
  }
  const plain = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

  function applyFilters(list, f) {
    const q = plain(f.q).trim();
    let out = list.filter((p) => {
      if (f.cat && p.categoryId !== f.cat) return false;
      if (f.promo && !Domain.isPromo(p)) return false;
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

    const chip = (name, value, checked, label, extra = '') =>
      `<label class="chip"><input type="checkbox" name="${name}" value="${esc(value)}" ${checked ? 'checked' : ''}><span ${extra}>${label}</span></label>`;

    return `
      <section class="container shop">
        <div class="shop__head">
          <div>
            <h1 class="shop__title">${f.promo ? 'Promoções' : 'Loja'}</h1>
            <p class="muted" id="result-count" aria-live="polite"></p>
          </div>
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
              ${cats.length ? `
              <fieldset class="fgroup">
                <legend class="fgroup__title">Categoria</legend>
                <label class="radio"><input type="radio" name="cat" value="" ${!f.cat ? 'checked' : ''}><span>Todas</span></label>
                ${cats.map(({ c, n }) => `<label class="radio"><input type="radio" name="cat" value="${esc(c.id)}" ${f.cat === c.id ? 'checked' : ''}><span>${esc(c.name)} <em>${n}</em></span></label>`).join('')}
              </fieldset>` : ''}
              ${sizes.length ? `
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
              <label class="check fgroup"><input type="checkbox" name="promo" ${f.promo ? 'checked' : ''}><span>Só promoções</span></label>
            </div>
            <div class="filters__foot">
              <button type="button" class="btn btn--ghost" data-action="filters-clear">Limpar filtros</button>
              <button type="button" class="btn btn--primary" data-action="filters-close">Ver produtos</button>
            </div>
          </aside>
          <div class="shop__results"><div class="grid grid--shop" id="results"></div></div>
        </div>
      </section>`;
  }

  function collectFilters() {
    const root = qs('#filters');
    const f = {
      q: qs('[name=q]', root).value.trim(),
      cat: (qs('[name=cat]:checked', root) || { value: '' }).value,
      sizes: qsa('[name=tam]:checked', root).map((i) => i.value),
      colors: qsa('[name=cor]:checked', root).map((i) => i.value),
      min: qs('[name=min]', root).value === '' ? '' : parseFloat(qs('[name=min]', root).value),
      max: qs('[name=max]', root).value === '' ? '' : parseFloat(qs('[name=max]', root).value),
      promo: qs('[name=promo]', root).checked,
      sort: qs('select[name=ord]').value,
    };
    if (f.min !== '' && !Number.isFinite(f.min)) f.min = '';
    if (f.max !== '' && !Number.isFinite(f.max)) f.max = '';
    return f;
  }

  function renderResults(f) {
    const out = applyFilters(visible(), f);
    qs('#result-count').textContent = out.length === 1 ? '1 produto' : `${out.length} produtos`;
    qs('.shop__title').textContent = f.promo ? 'Promoções' : 'Loja';
    qs('#results').innerHTML = out.length
      ? out.map(cardHTML).join('')
      : emptyHTML('Nada encontrado', 'Nenhum produto combina com esses filtros.', '<button type="button" class="btn btn--primary" data-action="filters-clear">Limpar filtros</button>');
    qsa('[data-action="filters-close"].btn').forEach((b) => { b.textContent = out.length ? `Ver ${out.length} produto${out.length > 1 ? 's' : ''}` : 'Ver produtos'; });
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
  }

  /* ---------- produto ---------- */
  function productView(id) {
    const p = state.products.find((x) => x.id === id);
    if (!p || !p.active) {
      return `<section class="container section">${emptyHTML('Produto não encontrado', 'Esse produto não está mais disponível.', '<a class="btn btn--primary" href="#/loja">Ver a loja</a>')}</section>`;
    }
    const cn = catName(p.categoryId);
    const pct = Domain.discountPercent(p);
    const threshold = state.settings.lowStockThreshold;
    const soldOut = p.stock <= 0;
    const photos = p.images;
    const firstColor = p.colors.length === 1 ? p.colors[0] : null;
    const related = visible().filter((x) => x.id !== p.id && x.categoryId === p.categoryId).slice(0, 4);

    const mainSrc = photos[0] || Img.cover(p, cn, firstColor && firstColor.hex);
    return `
      <section class="container pdp" data-product="${esc(p.id)}">
        <nav class="crumbs" aria-label="Você está em">
          <a href="#/">Início</a><span aria-hidden="true">/</span>
          ${cn ? `<a href="#/loja?cat=${esc(p.categoryId)}">${esc(cn)}</a><span aria-hidden="true">/</span>` : ''}
          <span aria-current="page">${esc(p.name)}</span>
        </nav>
        <div class="pdp__grid">
          <div class="gallery">
            <div class="gallery__main">
              <img id="g-main" src="${esc(mainSrc)}" alt="${esc(p.name)}">
              ${pct ? `<span class="hangtag"><b>−${pct}%</b></span>` : ''}
            </div>
            ${photos.length > 1 ? `<div class="gallery__thumbs">${photos.map((src, i) => `
              <button type="button" class="thumb ${i === 0 ? 'is-active' : ''}" data-thumb="${i}" aria-label="Ver foto ${i + 1}"><img src="${esc(src)}" alt=""></button>`).join('')}</div>` : ''}
          </div>
          <div class="pdp__info">
            <h1 class="pdp__title">${esc(p.name)}</h1>
            <p class="pdp__price">${priceHTML(p)}</p>
            ${p.description ? `<p class="pdp__desc">${esc(p.description)}</p>` : ''}

            ${p.sizes.length ? `
            <fieldset class="opt" id="opt-size">
              <legend class="opt__label">Tamanho</legend>
              <div class="chips">${p.sizes.map((s) => `<label class="chip chip--size"><input type="radio" name="size" value="${esc(s)}" ${p.sizes.length === 1 ? 'checked' : ''}><span>${esc(s)}</span></label>`).join('')}</div>
              <p class="error-msg" data-error="size" hidden>Escolha um tamanho.</p>
            </fieldset>` : ''}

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

            <button type="button" class="btn btn--primary btn--lg btn--block" data-action="add" ${soldOut ? 'disabled' : ''}>${Icons.cart}${soldOut ? 'Esgotado' : 'Adicionar ao carrinho'}</button>
            <p class="pdp__note">A entrega é combinada com a loja pelo WhatsApp, depois que você enviar o pedido. A forma de pagamento você escolhe na finalização.</p>
          </div>
        </div>
      </section>
      ${related.length ? `
      <section class="container section">
        <div class="section__head"><p class="eyebrow">Continue explorando</p><h2 class="section__title">Mais de ${esc(cn)}</h2></div>
        <div class="grid">${related.map(cardHTML).join('')}</div>
      </section>` : ''}`;
  }

  function mountProduct(id) {
    const p = state.products.find((x) => x.id === id);
    if (!p || !p.active) return;
    const root = viewEl();
    let qty = 1;
    const cn = catName(p.categoryId);
    const main = qs('#g-main');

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
    if (raw.startsWith('contato')) return { name: 'home', params: new URLSearchParams(), anchor: 'contato' };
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

    if (route.name === 'loja') { el.innerHTML = shopView(route); mountShop(route); setTitle('Loja'); }
    else if (route.name === 'produto') {
      el.innerHTML = productView(route.id); mountProduct(route.id);
      const p = state.products.find((x) => x.id === route.id);
      setTitle(p ? p.name : 'Produto');
    } else { el.innerHTML = homeView(); setTitle(''); }

    markNav(route);
    currentView = route.name;
    setupReveal();
    if (!keepScroll) {
      if (route.anchor) setTimeout(() => qs('#' + route.anchor)?.scrollIntoView({ behavior: 'smooth' }), 30);
      else window.scrollTo(0, 0);
      el.focus({ preventScroll: true });
    }
  }

  function bindGlobal() {
    const header = qs('#site-header');
    /* cabeçalho ganha sombra e fundo mais sólido ao rolar */
    const onScroll = () => header.classList.toggle('is-scrolled', window.scrollY > 8);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    on(header, 'click', '[data-action="menu"]', (ev, btn) => {
      const open = header.classList.toggle('is-menu-open');
      btn.setAttribute('aria-expanded', String(open));
    });
    on(header, 'click', '#nav a', () => { header.classList.remove('is-menu-open'); qs('[data-action="menu"]').setAttribute('aria-expanded', 'false'); });
    on(header, 'click', '[data-action="cart"]', openCart);
    on(header, 'click', '[data-scroll]', (ev, a) => {
      ev.preventDefault();
      if (currentView !== 'home') { location.hash = '#contato'; return; }
      qs('#' + a.dataset.scroll)?.scrollIntoView({ behavior: 'smooth' });
    });
    header.addEventListener('submit', (ev) => {
      if (!ev.target.matches('[data-search]')) return;
      ev.preventDefault();
      const q = ev.target.q.value.trim();
      location.hash = '#/loja' + (q ? '?q=' + encodeURIComponent(q) : '');
      ev.target.q.blur();
    });

    on(document, 'click', '[data-action="filters"]', () => document.body.classList.add('filters-open'));
    on(document, 'click', '[data-action="filters-close"]', () => document.body.classList.remove('filters-open'));
    on(document, 'click', '[data-action="filters-clear"]', () => {
      history.replaceState(null, '', '#/loja');
      document.body.classList.remove('filters-open');
      render({ keepScroll: true });
    });
    on(document, 'click', '.empty [data-close]', () => { /* links dentro da gaveta fecham via modal */ });

    window.addEventListener('hashchange', () => { document.body.classList.remove('filters-open'); render(); });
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
