/* Painel > Personalizar loja */
(function (global) {
  'use strict';
  const { U, Icons, Repo, Img, Theme, WhatsApp, Admin } = global.Loja;
  const { esc, qs, qsa, on, toast } = U;

  const COLOR_FIELDS = [
    ['primary', 'Cor principal', 'Botões e destaques'],
    ['highlight', 'Cor de destaque', 'Etiquetas e promoções'],
    ['background', 'Fundo do site', ''],
    ['ink', 'Texto', 'Letras e contornos'],
  ];

  function imageBox(id, label, src, wide, hint) {
    return `
      <div class="field"><span class="label">${label}</span>
        <div class="upload-box" data-box="${id}">
          <div class="upload-box__preview ${wide ? 'upload-box__preview--wide' : ''}">${src ? `<img src="${esc(src)}" alt="">` : 'Sem imagem'}</div>
          <div class="upload-box__actions">
            <label class="btn btn--ghost btn--sm">${Icons.upload}Escolher imagem<input type="file" accept="image/*" data-file="${id}" hidden></label>
            <button type="button" class="btn btn--ghost btn--sm" data-clear="${id}" ${src ? '' : 'hidden'}>Remover</button>
            <span class="hint">${hint}</span>
          </div>
        </div></div>`;
  }

  Admin.register('personalizar', {
    title: 'Personalizar loja', icon: 'palette',
    async render() {
      const s = await Repo.settings.get();
      const html = `
        <form id="set-form" class="settings-grid" novalidate>
          <section class="panel"><div class="panel__head"><h2 class="panel__title">Identidade</h2></div><div class="panel__body stack">
            <div class="form-grid">
              <div class="field" data-f="storeName"><label for="s-name">Nome da loja <span class="req">*</span></label><input id="s-name" name="storeName" type="text" maxlength="40" value="${esc(s.storeName)}"><p class="error-msg" hidden></p></div>
              <div class="field"><label for="s-tag">Frase curta</label><input id="s-tag" name="tagline" type="text" maxlength="70" value="${esc(s.tagline)}"></div>
            </div>
            ${imageBox('logo', 'Logotipo', s.logo, false, 'Aparece no topo da loja no lugar do nome. Prefira fundo transparente (PNG).')}
            ${imageBox('banner', 'Banner principal', s.banner, true, 'Aparece na página inicial. Imagem vertical ou quadrada funciona melhor. Sem banner, usamos uma arte com as suas cores.')}
            <p class="notice notice--info small">O banner, o logotipo, os produtos e as configurações ficam salvos só neste navegador. Se você trocar o banner aqui, ele muda neste aparelho, mas não aparece no celular dos clientes nem em outro computador. Para o banner valer para todo mundo, envie a imagem para colocar como arquivo do site (img/banner.jpg) e publicar.</p>
          </div></section>

          <section class="panel"><div class="panel__head"><h2 class="panel__title">Página inicial</h2></div><div class="panel__body stack">
            <div class="field"><label for="s-ht">Título de apresentação</label><input id="s-ht" name="heroTitle" type="text" maxlength="60" value="${esc(s.heroTitle)}"></div>
            <div class="field"><label for="s-hx">Texto de apresentação</label><textarea id="s-hx" name="heroText" rows="3" maxlength="220">${esc(s.heroText)}</textarea></div>
            <div class="field"><label for="s-hc">Texto do botão principal</label><input id="s-hc" name="heroCta" type="text" maxlength="24" value="${esc(s.heroCta)}"></div>
            <div class="field"><label for="s-d">Sobre a loja</label><textarea id="s-d" name="description" rows="4" maxlength="400">${esc(s.description)}</textarea>
              <p class="hint">Aparece no fim da página inicial.</p></div>
          </div></section>

          <section class="panel"><div class="panel__head"><h2 class="panel__title">Tipografia</h2></div><div class="panel__body stack">
            <p class="hint">O par de fontes da loja e do painel. Toque num cartão para ver como fica na prévia abaixo.</p>
            <div class="font-grid" role="group" aria-label="Pares de fontes">${Theme.FONT_PAIRS.map((p) => `
              <button type="button" class="font-card ${p.id === (s.fontPair || 'moderna') ? 'is-selected' : ''}" data-font="${p.id}">
                <span class="font-card__name">${esc(p.name)}</span>
                <span class="font-card__sample" style="font-family:${esc(p.display)}">${esc(s.storeName || 'Sua loja')}</span>
                <span class="font-card__body" style="font-family:${esc(p.body)}">Roupa boa pro dia inteiro</span>
                <span class="font-card__desc">${esc(p.desc)}</span>
              </button>`).join('')}</div>
          </div></section>

          <section class="panel"><div class="panel__head"><h2 class="panel__title">Efeito do título</h2></div><div class="panel__body stack">
            <p class="hint">Como o título de apresentação aparece na página inicial da loja.</p>
            <div class="effect-grid" role="group" aria-label="Efeitos do título">${Theme.TITLE_EFFECTS.map((e) => `
              <button type="button" class="effect-card ${e.id === (s.titleEffect || 'none') ? 'is-selected' : ''}" data-effect="${e.id}">
                <span class="effect-card__sample${e.id !== 'none' ? ' hero__title--' + e.id : ''}${e.id === 'gradient' ? ' fx-gradient' : ''}${e.id === 'shimmer' ? ' fx-shimmer' : ''}">${e.id === 'italic' ? 'Roupa <em>boa</em>' : 'Roupa boa'}</span>
                <span class="effect-card__name">${esc(e.name)}</span>
                <span class="effect-card__desc">${esc(e.desc)}</span>
              </button>`).join('')}</div>
          </div></section>

          <section class="panel"><div class="panel__head"><h2 class="panel__title">Cores</h2></div><div class="panel__body stack">
            <div class="presets" role="group" aria-label="Combinações prontas">${Theme.PRESETS.map((p, i) => `
              <button type="button" class="preset" data-preset="${i}"><i><span style="background:${p.primary}"></span><span style="background:${p.highlight}"></span><span style="background:${p.background}"></span><span style="background:${p.ink}"></span></i>${esc(p.name)}</button>`).join('')}</div>
            <div class="palette">${COLOR_FIELDS.map(([k, l, h]) => `
              <label class="color-field"><input type="color" name="color-${k}" value="${esc(s.colors[k])}"><span><b>${l}</b><small>${h || '&nbsp;'}</small></span></label>`).join('')}</div>
            <div id="color-warn"></div>
            <div class="mini-preview" id="mini-preview" aria-label="Prévia das cores">
              <h3 id="mp-title"></h3><p id="mp-text" class="muted">Assim ficam os botões e as etiquetas da loja.</p>
              <div class="row"><span class="btn btn--primary" aria-hidden="true">Comprar</span><span class="btn btn--ghost" aria-hidden="true">Ver mais</span><span class="pill" id="mp-tag" style="position:static"></span></div>
            </div>
          </div></section>

          <section class="panel"><div class="panel__head"><h2 class="panel__title">Contato e redes</h2></div><div class="panel__body stack">
            <div class="form-grid">
              <div class="field span-2" data-f="whatsapp"><label for="s-wa">WhatsApp que recebe os pedidos <span class="req">*</span></label>
                <input id="s-wa" name="whatsapp" type="tel" inputmode="tel" value="${esc(s.whatsapp)}" placeholder="(65) 90000-0000">
                <p class="hint">Com DDD. Se faltar o código do país, usamos 55 (Brasil). Sem este número, a loja não consegue finalizar pedidos.</p><p class="error-msg" hidden></p></div>
              <div class="field"><label for="s-ig">Instagram</label><input id="s-ig" name="instagram" type="text" value="${esc(s.instagram)}" placeholder="@sualoja ou link do perfil"></div>
              <div class="field"><label for="s-ph">Telefone para exibir</label><input id="s-ph" name="phone" type="tel" value="${esc(s.phone)}"></div>
              <div class="field"><label for="s-em">E-mail</label><input id="s-em" name="email" type="email" value="${esc(s.email)}"></div>
              <div class="field"><label for="s-hr">Horário de atendimento</label><input id="s-hr" name="hours" type="text" value="${esc(s.hours)}" placeholder="Seg a sáb, 8h às 18h"></div>
              <div class="field span-2"><label for="s-ad">Endereço</label><input id="s-ad" name="address" type="text" value="${esc(s.address)}"></div>
            </div>
          </div></section>

          <section class="panel"><div class="panel__head"><h2 class="panel__title">Estoque</h2></div><div class="panel__body">
            <div class="field" data-f="lowStockThreshold" style="max-width:320px"><label for="s-low">Avisar estoque baixo até (unidades)</label>
              <input id="s-low" name="lowStockThreshold" type="number" min="0" step="1" value="${s.lowStockThreshold}"><p class="error-msg" hidden></p></div>
          </div></section>

          <div class="sticky-save"><span class="muted" id="save-msg" role="status"></span>
            <a class="btn btn--ghost" href="index.html" target="_blank" rel="noopener">${Icons.external}Ver a loja</a>
            <button type="submit" class="btn btn--primary btn--lg">Salvar alterações</button></div>
        </form>`;
      return { html, ctx: { s } };
    },
    mount(root, { s }) {
      const form = qs('#set-form', root);
      const draft = { logo: s.logo, banner: s.banner, fontPair: s.fontPair || 'moderna', titleEffect: s.titleEffect || 'none' };
      /* carrega as fontes de todos os pares para as prévias dos cartões serem reais */
      Theme.FONT_PAIRS.forEach((p) => Theme.loadFonts(p));
      Theme.loadAccentItalic();
      const err = (n, msg) => { const f = qs(`[data-f="${n}"]`, form); if (!f) return; f.classList.toggle('has-error', !!msg); const e = qs('.error-msg', f); e.hidden = !msg; e.textContent = msg || ''; };
      const colors = () => Object.fromEntries(COLOR_FIELDS.map(([k]) => [k, form[`color-${k}`].value]));

      /** Título com o efeito "itálico de destaque" (última palavra em itálico). */
      const effectTitle = (text, effect) => {
        if (effect !== 'italic') return esc(text);
        const words = esc(text).split(/\s+/).filter(Boolean);
        return words.map((w, i) => (i === words.length - 1 ? `<em>${w}</em>` : w)).join(' ');
      };

      const preview = () => {
        const c = colors();
        /* aplica fonte e cores na hora, sem precisar salvar */
        Theme.apply(Object.assign({}, s, { colors: c, fontPair: draft.fontPair, titleEffect: draft.titleEffect }));
        const box = qs('#mini-preview', root);
        box.style.cssText = `background:${c.background};color:${c.ink};border-color:${U.mix(c.ink, c.background, 0.8)}`;
        const title = qs('#mp-title', root);
        /* a prévia tem texto direto (sem spans de palavra): o gradiente/
           brilho vai direto no elemento via .fx-*; itálico e sublinhado
           usam a classe hero__title--* como antes */
        title.className = draft.titleEffect === 'gradient' ? 'fx-gradient'
          : draft.titleEffect === 'shimmer' ? 'fx-shimmer'
          : draft.titleEffect !== 'none' ? 'hero__title--' + draft.titleEffect : '';
        title.innerHTML = effectTitle(form.storeName.value || 'Sua loja', draft.titleEffect);
        qs('#mp-text', root).style.color = U.mix(c.ink, c.background, 0.4);
        qsa('.btn--primary', box).forEach((b) => { b.style.cssText = `background:${c.primary};border-color:${c.primary};color:${U.readableOn(c.primary)}`; });
        qsa('.btn--ghost', box).forEach((b) => { b.style.cssText = `color:${c.ink};border-color:${U.mix(c.ink, c.background, 0.6)}`; });
        const tag = qs('#mp-tag', root);
        tag.style.cssText = `background:${c.highlight};color:${U.readableOn(c.highlight)};border-color:transparent;position:static`;
        tag.textContent = '−20%';
        const w = Theme.check(c);
        qs('#color-warn', root).innerHTML = w.length ? `<div class="notice notice--warn small">${w.map(esc).join('<br>')}</div>` : '';
      };
      form.addEventListener('input', (ev) => { if (ev.target.name) err(ev.target.name, ''); if (ev.target.name && (ev.target.name.startsWith('color-') || ev.target.name === 'storeName')) preview(); qs('#save-msg', root).textContent = ''; });
      on(root, 'click', '[data-font]', (ev, b) => {
        draft.fontPair = b.dataset.font;
        qsa('[data-font]', root).forEach((x) => x.classList.toggle('is-selected', x === b));
        preview();
      });
      on(root, 'click', '[data-effect]', (ev, b) => {
        draft.titleEffect = b.dataset.effect;
        qsa('[data-effect]', root).forEach((x) => x.classList.toggle('is-selected', x === b));
        preview();
      });
      on(root, 'click', '[data-preset]', (ev, b) => {
        const p = Theme.PRESETS[Number(b.dataset.preset)];
        COLOR_FIELDS.forEach(([k]) => { form[`color-${k}`].value = p[k]; });
        preview();
      });
      preview();

      /* imagens */
      const drawBox = (id) => {
        const box = qs(`[data-box="${id}"]`, root);
        const src = draft[id];
        qs('.upload-box__preview', box).innerHTML = src ? `<img src="${esc(src)}" alt="">` : 'Sem imagem';
        qs('[data-clear]', box).hidden = !src;
      };
      root.addEventListener('change', async (ev) => {
        const f = ev.target.closest('[data-file]');
        if (!f || !f.files[0]) return;
        const id = f.dataset.file;
        try {
          draft[id] = await Img.fileToDataUrl(f.files[0], id === 'logo' ? { max: 480, keepPng: true } : { max: 1400, quality: 0.8 });
          drawBox(id);
          toast('Imagem carregada. Clique em Salvar alterações para publicar.', 'info');
        } catch (e) { Admin.fail(e); }
        f.value = '';
      });
      on(root, 'click', '[data-clear]', (ev, b) => { draft[b.dataset.clear] = ''; drawBox(b.dataset.clear); });

      /* salvar */
      form.addEventListener('submit', async (ev) => {
        ev.preventDefault();
        ['storeName', 'whatsapp', 'lowStockThreshold'].forEach((n) => err(n, ''));
        let first = null;
        const bad = (n, m) => { err(n, m); first = first || n; };
        if (!form.storeName.value.trim()) bad('storeName', 'Informe o nome da loja.');
        const waDigits = U.digits(form.whatsapp.value);
        if (!waDigits) bad('whatsapp', 'Informe o WhatsApp que vai receber os pedidos.');
        else if (U.normalizeWhats(form.whatsapp.value).length < 12 || U.normalizeWhats(form.whatsapp.value).length > 13) bad('whatsapp', 'Número inválido. Digite DDD + número, por exemplo (65) 90000-0000.');
        const low = Number(form.lowStockThreshold.value);
        if (!Number.isInteger(low) || low < 0) bad('lowStockThreshold', 'Use um número inteiro, 0 ou maior.');
        if (first) { form[first].focus(); qs('#save-msg', root).textContent = 'Corrija os campos destacados.'; return; }
        try {
          await Repo.settings.save({
            storeName: form.storeName.value.trim(), tagline: form.tagline.value.trim(),
            heroTitle: form.heroTitle.value.trim(), heroText: form.heroText.value.trim(), heroCta: form.heroCta.value.trim(),
            description: form.description.value.trim(),
            logo: draft.logo, banner: draft.banner, colors: colors(),
            fontPair: draft.fontPair, titleEffect: draft.titleEffect,
            whatsapp: form.whatsapp.value.trim(), instagram: form.instagram.value.trim(), phone: form.phone.value.trim(),
            email: form.email.value.trim(), hours: form.hours.value.trim(), address: form.address.value.trim(),
            lowStockThreshold: low,
          });
          await Admin.loadSettings();
          toast('Configurações salvas. A loja já está atualizada.');
          qs('#save-msg', root).textContent = 'Salvo agora.';
          const n = qs('.side__name'); if (n) n.textContent = Admin.settings.storeName;
        } catch (e) { Admin.fail(e); }
      });
    },
  });
})(window);
