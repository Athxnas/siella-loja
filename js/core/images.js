/* =========================================================
   images.js — imagens provisórias (silhuetas de roupas
   geradas em SVG) e redimensionamento de fotos enviadas.
   Produtos sem foto usam a silhueta na cor escolhida.
   ========================================================= */
(function (global) {
  'use strict';
  const Loja = (global.Loja = global.Loja || {});
  const { shade } = Loja.U;

  /* Cada função devolve o desenho dentro de um viewBox 400 x 500. */
  const shapes = {
    tee(f) {
      const d = shade(f, -0.2), l = shade(f, 0.1);
      return `
        <path d="M128 78 L166 58 Q200 88 234 58 L272 78 L352 140 L316 192 L276 162 L276 448 L124 448 L124 162 L84 192 L48 140 Z" fill="${f}"/>
        <path d="M124 162 L84 192 L48 140 L128 78 Z" fill="${d}" opacity=".16"/>
        <path d="M276 162 L316 192 L352 140 L272 78 Z" fill="${d}" opacity=".16"/>
        <path d="M166 58 Q200 88 234 58 Q200 122 166 58 Z" fill="${d}"/>
        <path d="M166 58 Q200 88 234 58" fill="none" stroke="${l}" stroke-width="3" opacity=".7"/>
        <path d="M150 300 Q200 322 250 300" fill="none" stroke="${d}" stroke-width="2.5" opacity=".28"/>
        <path d="M140 380 Q200 396 262 378" fill="none" stroke="${d}" stroke-width="2.5" opacity=".2"/>
        <path d="M124 440 H276" stroke="${d}" stroke-width="4" opacity=".25"/>`;
    },
    shirt(f) {
      const d = shade(f, -0.2), l = shade(f, 0.14);
      return `
        <path d="M128 84 L168 62 L232 62 L272 84 L346 330 L306 344 L276 232 L276 404 L124 404 L124 232 L94 344 L54 330 Z" fill="${f}"/>
        <path d="M168 62 L200 108 L232 62 L218 54 L200 74 L182 54 Z" fill="${l}" stroke="${d}" stroke-width="2"/>
        <path d="M200 108 V404" stroke="${d}" stroke-width="2.5" opacity=".45"/>
        <g fill="${d}" opacity=".7"><circle cx="200" cy="150" r="3.5"/><circle cx="200" cy="210" r="3.5"/><circle cx="200" cy="270" r="3.5"/><circle cx="200" cy="330" r="3.5"/></g>
        <path d="M54 330 L94 344 L90 360 L50 346 Z" fill="${d}" opacity=".35"/>
        <path d="M346 330 L306 344 L310 360 L350 346 Z" fill="${d}" opacity=".35"/>
        <rect x="222" y="168" width="38" height="36" rx="3" fill="none" stroke="${d}" stroke-width="2" opacity=".4"/>`;
    },
    hoodie(f) {
      const d = shade(f, -0.22), l = shade(f, 0.08);
      return `
        <path d="M132 98 L170 74 L230 74 L268 98 L352 334 L310 350 L276 250 L276 396 L124 396 L124 250 L90 350 L48 334 Z" fill="${f}"/>
        <path d="M124 250 L90 350 L48 334 L132 98 Z" fill="${d}" opacity=".14"/>
        <path d="M276 250 L310 350 L352 334 L268 98 Z" fill="${d}" opacity=".14"/>
        <path d="M160 80 Q146 18 200 16 Q254 18 240 80 Q200 118 160 80 Z" fill="${l}" stroke="${d}" stroke-width="2.5"/>
        <path d="M172 76 Q200 34 228 76 Q200 108 172 76 Z" fill="${d}" opacity=".55"/>
        <path d="M188 104 V160 M212 104 V160" stroke="${shade(f, 0.5)}" stroke-width="3.5" stroke-linecap="round"/>
        <path d="M146 318 H254 L274 372 H126 Z" fill="${d}" opacity=".2" stroke="${d}" stroke-width="2"/>
        <path d="M124 384 H276 M48 334 L90 350" stroke="${d}" stroke-width="7" opacity=".3"/>`;
    },
    jacket(f) {
      const d = shade(f, -0.22), l = shade(f, 0.12);
      return `
        <path d="M130 90 L168 68 L232 68 L270 90 L352 338 L312 352 L278 244 L278 400 L122 400 L122 244 L88 352 L48 338 Z" fill="${f}"/>
        <path d="M122 244 L88 352 L48 338 L130 90 Z" fill="${d}" opacity=".14"/>
        <path d="M278 244 L312 352 L352 338 L270 90 Z" fill="${d}" opacity=".14"/>
        <path d="M168 68 L200 120 L232 68 L226 44 Q200 58 174 44 Z" fill="${l}" stroke="${d}" stroke-width="2.5"/>
        <path d="M200 120 V400" stroke="${d}" stroke-width="4" opacity=".6"/>
        <path d="M200 120 V400" stroke="${shade(f, 0.6)}" stroke-width="1.5" stroke-dasharray="4 5"/>
        <path d="M140 310 H178 M222 310 H260" stroke="${d}" stroke-width="3" opacity=".5" stroke-linecap="round"/>
        <path d="M122 392 H278" stroke="${d}" stroke-width="6" opacity=".3"/>`;
    },
    pants(f) {
      const d = shade(f, -0.2), l = shade(f, 0.1);
      return `
        <path d="M126 58 H274 L280 98 H120 Z" fill="${d}"/>
        <path d="M120 98 H280 L304 450 H216 L200 196 L184 450 H96 Z" fill="${f}"/>
        <path d="M120 98 L96 450 H146 Z" fill="${d}" opacity=".12"/>
        <path d="M200 98 V196" stroke="${d}" stroke-width="2.5" opacity=".5"/>
        <g fill="${d}" opacity=".45"><rect x="142" y="104" width="2.500" height="0"/></g>
        <path d="M122 110 Q150 150 158 172" fill="none" stroke="${d}" stroke-width="2.5" opacity=".5"/>
        <path d="M278 110 Q250 150 242 172" fill="none" stroke="${d}" stroke-width="2.5" opacity=".5"/>
        <rect x="126" y="268" width="46" height="52" rx="3" fill="${l}" stroke="${d}" stroke-width="2" opacity=".85"/>
        <rect x="228" y="268" width="46" height="52" rx="3" fill="${l}" stroke="${d}" stroke-width="2" opacity=".85"/>
        <path d="M100 436 H190 M210 436 H300" stroke="${d}" stroke-width="5" opacity=".3"/>`;
    },
    shorts(f) {
      const d = shade(f, -0.2), l = shade(f, 0.1);
      return `
        <path d="M126 96 H274 L280 134 H120 Z" fill="${d}"/>
        <path d="M120 134 H280 L306 330 H214 L200 214 L186 330 H94 Z" fill="${f}"/>
        <path d="M120 134 L94 330 H140 Z" fill="${d}" opacity=".13"/>
        <path d="M200 134 V214" stroke="${d}" stroke-width="2.5" opacity=".5"/>
        <path d="M122 144 Q150 184 158 204 M278 144 Q250 184 242 204" fill="none" stroke="${d}" stroke-width="2.5" opacity=".5"/>
        <path d="M188 134 V176 M212 134 V176" stroke="${l}" stroke-width="3.500" stroke-linecap="round"/>
        <path d="M98 318 H190 M210 318 H302" stroke="${d}" stroke-width="5" opacity=".3"/>`;
    },
    dress(f) {
      const d = shade(f, -0.2);
      return `
        <path d="M168 44 L186 44 L192 104 Q200 118 208 104 L214 44 L232 44 L246 138 L316 448 L84 448 L154 138 Z" fill="${f}"/>
        <path d="M154 138 L84 448 H150 Z" fill="${d}" opacity=".14"/>
        <path d="M154 138 H246 L250 164 H150 Z" fill="${d}" opacity=".55"/>
        <path d="M170 250 Q200 270 230 250 M150 340 Q200 366 250 340" fill="none" stroke="${d}" stroke-width="2.500" opacity=".25"/>`;
    },
    cap(f) {
      const d = shade(f, -0.22), l = shade(f, 0.1);
      return `
        <path d="M98 300 Q94 148 204 144 Q314 148 302 300 Z" fill="${f}"/>
        <path d="M98 300 Q94 148 204 144 L204 300 Z" fill="${d}" opacity=".12"/>
        <path d="M204 144 Q168 200 164 300 M204 144 Q246 200 256 300" fill="none" stroke="${d}" stroke-width="2.500" opacity=".4"/>
        <circle cx="204" cy="144" r="8" fill="${l}" stroke="${d}" stroke-width="2"/>
        <path d="M98 300 Q210 320 350 306 Q356 336 214 340 Q106 342 98 300 Z" fill="${d}"/>
        <path d="M110 306 Q214 324 340 312" fill="none" stroke="${l}" stroke-width="2.500" opacity=".5"/>`;
    },
  };

  const BACKGROUNDS = ['#e4e8ee', '#e7e5e0', '#e1e9e4', '#ebe3e8', '#dfe6f1', '#ece8dd'];
  const hash = (s) => Array.from(String(s || '')).reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);

  function guessKind(name = '', category = '') {
    const t = (name + ' ' + category).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
    if (/bone|chapeu|acessorio/.test(t)) return 'cap';
    if (/vestido|saia/.test(t)) return 'dress';
    if (/jaqueta|corta-vento|casaco/.test(t)) return 'jacket';
    if (/moletom|canguru|hoodie|blusa/.test(t)) return 'hoodie';
    if (/bermuda|short/.test(t)) return 'shorts';
    if (/calca|jeans|cargo|legging/.test(t)) return 'pants';
    if (/camisa|social|linho/.test(t)) return 'shirt';
    return 'tee';
  }

  const toUri = (svg) => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg.replace(/\s+/g, ' ').trim());

  /** Silhueta de roupa na cor `color` (hex), em data URI. */
  function placeholder({ kind = 'tee', color = '#9aa3ad', seed = '' } = {}) {
    const light = Loja.U.luminance(color) > 0.55;
    const bg = light ? ['#bfc7d2', '#c9c4b8', '#b9c6c0'][hash(seed || kind) % 3] : BACKGROUNDS[hash(seed || kind) % BACKGROUNDS.length];
    const draw = (shapes[kind] || shapes.tee)(color);
    return toUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 500">
      <rect width="400" height="500" fill="${bg}"/>
      <ellipse cx="200" cy="466" rx="124" ry="11" fill="#000" opacity=".09"/>
      ${draw}</svg>`);
  }

  /** Imagem de capa de um produto (primeira foto, ou silhueta). */
  function cover(product, categoryName = '', colorHex) {
    if (product.images && product.images.length) return product.images[0];
    const hex = colorHex || (product.colors[0] && product.colors[0].hex) || '#9aa3ad';
    return placeholder({ kind: guessKind(product.name, categoryName), color: hex, seed: product.id });
  }

  /** Arte do destaque da página inicial quando não há banner enviado. */
  function heroArt(colors) {
    const bg = colors.primary;
    const ink = colors.ink;
    const hi = colors.highlight;
    const paper = '#f3f3ef';
    return toUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 1000" preserveAspectRatio="xMidYMid slice">
      <rect width="800" height="1000" fill="${bg}"/>
      <circle cx="560" cy="300" r="250" fill="${hi}"/>
      <g transform="translate(-40 250) rotate(-9 200 250) scale(1.9)">${shapes.hoodie(ink)}</g>
      <g transform="translate(330 360) rotate(7 200 250) scale(1.35)">${shapes.tee(paper)}</g>
      <g transform="translate(470 40) rotate(14 200 250) scale(.78)">${shapes.cap(ink)}</g>
    </svg>`);
  }

  /** Lê um arquivo de imagem, redimensiona e devolve data URL (para caber no localStorage). */
  function fileToDataUrl(file, { max = 900, quality = 0.78, keepPng = false } = {}) {
    return new Promise((resolve, reject) => {
      if (!file || !/^image\//.test(file.type)) return reject(new Error('Escolha um arquivo de imagem (JPG, PNG ou WebP).'));
      if (file.size > 12 * 1024 * 1024) return reject(new Error('A imagem tem mais de 12 MB. Escolha uma menor.'));
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Não foi possível ler este arquivo.'));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error('Não foi possível abrir esta imagem.'));
        img.onload = () => {
          const scale = Math.min(1, max / Math.max(img.width, img.height));
          const w = Math.max(1, Math.round(img.width * scale));
          const h = Math.max(1, Math.round(img.height * scale));
          const canvas = document.createElement('canvas');
          canvas.width = w; canvas.height = h;
          const ctx = canvas.getContext('2d');
          const asPng = keepPng && file.type === 'image/png';
          if (!asPng) { ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, w, h); }
          ctx.drawImage(img, 0, 0, w, h);
          resolve(asPng ? canvas.toDataURL('image/png') : canvas.toDataURL('image/jpeg', quality));
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  /** Envia uma foto para o bucket "produtos" do Supabase e devolve
      a URL pública. Exige sessão de administrador (o Storage só
      aceita upload de admin). Se falhar, lança erro — NUNCA salva
      base64 silenciosamente no banco. */
  async function uploadToStorage(file, { max = 900, quality = 0.78, keepPng = false } = {}) {
    const sb = Loja.Supabase && Loja.Supabase.client;
    if (!sb) throw new Error('Não foi possível conectar ao banco de dados para enviar a foto.');
    const { data: { session } } = await sb.auth.getSession();
    if (!session) throw new Error('Entre no painel com o e-mail e a senha de administrador para enviar fotos.');
    const dataUrl = await fileToDataUrl(file, { max, quality, keepPng });
    const blob = await (await fetch(dataUrl)).blob();
    const ext = keepPng && file.type === 'image/png' ? 'png' : 'jpg';
    const base = (file.name || 'foto').replace(/\.[^.]*$/, '').toLowerCase()
      .normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'foto';
    const key = Date.now() + '-' + base + '.' + ext;
    const { error } = await sb.storage.from('produtos').upload(key, blob, { contentType: 'image/' + ext, upsert: false });
    if (error) throw new Error('Não foi possível enviar a foto: ' + (error.message || 'tente de novo.'));
    return sb.storage.from('produtos').getPublicUrl(key).data.publicUrl;
  }

  /** Envio de foto: no modo banco vai para o Storage; no modo
      local vira data URL (como antes). */
  async function upload(file, opts) {
    if (Loja.Supabase && Loja.Supabase.mode === 'supabase') return uploadToStorage(file, opts);
    return fileToDataUrl(file, opts);
  }

  Loja.Img = { placeholder, cover, heroArt, guessKind, fileToDataUrl, upload, uploadToStorage };
})(window);
