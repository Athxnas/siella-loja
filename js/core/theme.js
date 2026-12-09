/* =========================================================
   theme.js — aplica as cores, as fontes e o efeito do
   título salvos no painel ao site (loja e painel)
   ========================================================= */
(function (global) {
  'use strict';
  const Loja = (global.Loja = global.Loja || {});
  const { mix, readableOn, luminance, contrast } = Loja.U;

  /* ---------- pares de fontes ----------
     display: fonte dos títulos e da marca
     body:    fonte do texto corrido
     google:  famílias do Google Fonts (null = já instalada
              localmente; offline, o fallback resolve)
     weight / stretch / spacing: ajustes do título */
  const FONT_PAIRS = [
    {
      id: 'moderna', name: 'Moderna', desc: 'Geométrica e direta, ótima para o dia a dia',
      display: "'Archivo Variable', 'Archivo', system-ui, sans-serif",
      body: "'Archivo Variable', 'Archivo', system-ui, sans-serif",
      google: null, weight: 800, stretch: '125%', spacing: '-0.03em',
    },
    {
      id: 'classica', name: 'Clássica', desc: 'Serifa elegante com texto limpo e legível',
      display: "'Playfair Display', Georgia, 'Times New Roman', serif",
      body: "'Inter', system-ui, -apple-system, 'Segoe UI', sans-serif",
      google: ['Playfair+Display:ital,wght@0,600;0,700;0,800;1,600;1,700', 'Inter:wght@400;500;600;700'],
      weight: 700, stretch: 'normal', spacing: '-0.015em',
    },
    {
      id: 'editorial', name: 'Editorial', desc: 'Ar de revista: serifa leve e letras altas',
      display: "'Cormorant Garamond', Georgia, serif",
      body: "'Jost', system-ui, sans-serif",
      google: ['Cormorant+Garamond:ital,wght@0,500;0,600;0,700;1,500;1,600', 'Jost:wght@400;500;600'],
      weight: 600, stretch: 'normal', spacing: '-0.01em',
    },
    {
      id: 'minimalista', name: 'Minimalista', desc: 'Limpa e espaçada, sem excessos',
      display: "'Montserrat', system-ui, sans-serif",
      body: "'Inter', system-ui, -apple-system, 'Segoe UI', sans-serif",
      google: ['Montserrat:wght@500;600;700;800', 'Inter:wght@400;500;600;700'],
      weight: 700, stretch: 'normal', spacing: '-0.02em',
    },
    {
      id: 'luxo', name: 'Luxo', desc: 'Serifa de alto contraste, cara de grife',
      display: "'DM Serif Display', Georgia, serif",
      body: "'DM Sans', system-ui, sans-serif",
      google: ['DM+Serif+Display:ital@0;1', 'DM+Sans:opsz,wght@9..40,400;9..40,500;9..40,700'],
      weight: 400, stretch: 'normal', spacing: '-0.01em',
    },
    {
      id: 'suave', name: 'Suave', desc: 'Acolhedora e redonda, com um toque retrô',
      display: "'Fraunces', Georgia, serif",
      body: "'Nunito Sans', system-ui, sans-serif",
      google: ['Fraunces:ital,opsz,wght@0,9..144,500;0,9..144,600;0,9..144,700;1,9..144,500;1,9..144,600', 'Nunito+Sans:opsz,wght@6..12,400;6..12,600;6..12,700'],
      weight: 600, stretch: 'normal', spacing: '-0.015em',
    },
  ];

  const TITLE_EFFECTS = [
    { id: 'none', name: 'Nenhum', desc: 'Título simples, sem efeito' },
    { id: 'gradient', name: 'Degradê', desc: 'Do tom principal ao destaque' },
    { id: 'italic', name: 'Itálico de destaque', desc: 'Última palavra em itálico' },
    { id: 'shimmer', name: 'Brilho suave', desc: 'Reflexo que atravessa o título' },
    { id: 'underline', name: 'Sublinhado', desc: 'Traço elegante sob o título' },
  ];

  const fontPair = (id) => FONT_PAIRS.find((p) => p.id === id) || FONT_PAIRS[0];

  /** Carrega as fontes do par no Google Fonts (uma única vez por par). */
  function loadFonts(pair) {
    if (!pair || !pair.google || typeof document === 'undefined') return;
    if (document.getElementById('gf-' + pair.id)) return;
    const link = document.createElement('link');
    link.id = 'gf-' + pair.id;
    link.rel = 'stylesheet';
    link.href = 'https://fonts.googleapis.com/css2?' + pair.google.map((f) => 'family=' + f).join('&') + '&display=swap';
    document.head.appendChild(link);
  }

  /** Carrega a itálica serifada (Playfair Display) usada na palavra
      em destaque do efeito "itálico" — uma única vez. Offline, o
      fallback Georgia itálico resolve. */
  function loadAccentItalic() {
    if (typeof document === 'undefined') return;
    if (document.getElementById('gf-accent-italic')) return;
    const link = document.createElement('link');
    link.id = 'gf-accent-italic';
    link.rel = 'stylesheet';
    link.href = 'https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@1,500;1,600&display=swap';
    document.head.appendChild(link);
  }

  function apply(settings) {
    const c = settings.colors;
    const root = document.documentElement.style;
    const darkBg = luminance(c.background) < 0.35;
    root.setProperty('--c-primary', c.primary);
    root.setProperty('--c-on-primary', readableOn(c.primary));
    root.setProperty('--c-highlight', c.highlight);
    root.setProperty('--c-on-highlight', readableOn(c.highlight));
    root.setProperty('--c-bg', c.background);
    root.setProperty('--c-ink', c.ink);
    root.setProperty('--c-surface', darkBg ? mix(c.background, '#ffffff', 0.07) : mix(c.background, '#ffffff', 0.72));
    root.setProperty('--c-muted', mix(c.ink, c.background, 0.38));
    root.setProperty('--c-line', mix(c.ink, c.background, 0.84));
    root.setProperty('--c-line-strong', mix(c.ink, c.background, 0.62));

    const pair = fontPair(settings.fontPair);
    loadFonts(pair);
    if (settings.titleEffect === 'italic') loadAccentItalic();
    root.setProperty('--font-display', pair.display);
    root.setProperty('--font-body', pair.body);
    root.setProperty('--font-display-weight', String(pair.weight));
    root.setProperty('--font-display-stretch', pair.stretch);
    root.setProperty('--font-display-spacing', pair.spacing);
  }

  /** Avisos de legibilidade para o painel (retorna lista de textos). */
  function check(colors) {
    const warnings = [];
    if (contrast(colors.ink, colors.background) < 4.5) warnings.push('O texto tem pouco contraste com o fundo; fica difícil de ler.');
    if (contrast(readableOn(colors.primary), colors.primary) < 4.5) warnings.push('A cor principal é média demais: o texto dos botões pode ficar apagado.');
    return warnings;
  }

  Loja.Theme = {
    apply, check, loadFonts, loadAccentItalic, fontPair,
    FONT_PAIRS, TITLE_EFFECTS,
    PRESETS: [
      { name: 'Cobalto', primary: '#2c3bea', highlight: '#ff4d2e', background: '#eceff2', ink: '#101418' },
      { name: 'Floresta', primary: '#1f5d46', highlight: '#e9a521', background: '#eef0ea', ink: '#14201a' },
      { name: 'Vinho', primary: '#7a1f3d', highlight: '#2b7a78', background: '#f1ecec', ink: '#1d1215' },
      { name: 'Noite', primary: '#7b8cff', highlight: '#ffb347', background: '#14171c', ink: '#eef1f5' },
      { name: 'Grafite', primary: '#111418', highlight: '#e5392a', background: '#f2f2f0', ink: '#111418' },
      { name: 'Champagne', primary: '#9c7c2e', highlight: '#d4af6a', background: '#f8f3ea', ink: '#221c12' },
      { name: 'Noir', primary: '#c9a227', highlight: '#e8e3d8', background: '#101014', ink: '#f2efe8' },
      { name: 'Blush', primary: '#a34d63', highlight: '#d9a5b3', background: '#f7ecee', ink: '#241418' },
      { name: 'Esmeralda', primary: '#0f5b4a', highlight: '#c9a227', background: '#edf3ef', ink: '#122019' },
      { name: 'Terracota', primary: '#b4552d', highlight: '#e0a458', background: '#f7efe8', ink: '#241812' },
      { name: 'Siella', primary: '#74020c', highlight: '#c9a227', background: '#f8f3ea', ink: '#221c12' },
    ],
  };
})(window);
