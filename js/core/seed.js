/* =========================================================
   seed.js — configurações padrão e catálogo da loja
   Sincronizado com o backup novo do painel do lojista
   (backup-loja-2026-12-08__1.json, exportado 2026-12-09):
   7 acessórios ativos com nome, descrição, cores, preços,
   promoções, estoques e tamanhos EXATOS do painel (o painel
   é a verdade — as cores/descrições do documento docx eram
   diferentes e foram corrigidas aqui). Fotos em
   img/produtos/*.jpg. O pedido nº 1 do backup (cliente
   Leticia Queiroz) NÃO está aqui: pedidos e dados de
   cliente nunca vão para o repositório — o mecanismo de
   versão preserva os pedidos de cada navegador.
   As 9 roupas de exemplo do backup (inativas, sem foto)
   NÃO estão aqui — ficaram só no backup dele. Instagram
   mantido como @sielladesign (o backup estava vazio, mas
   os prints do lojista mostravam @sielladesign no rodapé).
   ATENÇÃO: no painel do lojista, o produto "Bracelete
   Cruzado" está com a foto da pulseira riviera (foto
   trocada no cadastro); o seed usa essa mesma foto para
   ficar igual ao painel dele. A foto dos dois braceletes
   cruzados (img/produtos/bracelete-cruzado.jpg) é a certa
   para o produto — se ele quiser trocar, é só pedir.
   ========================================================= */
(function (global) {
  'use strict';
  const Loja = (global.Loja = global.Loja || {});

  const DEFAULT_SETTINGS = {
    storeName: 'Siella',
    tagline: 'Semijoias | Acessórios',
    description:
      'A Siella é uma loja de semijoias e acessórios que acredita no poder dos detalhes. Trabalhamos com uma curadoria de peças selecionadas para realçar sua essência, valorizar seu estilo e tornar cada momento ainda mais especial. Estamos em Diamantino - MT, realizamos envios para todo o Brasil e atendemos pelo WhatsApp. Acompanhe nossas lives semanais e descubra novidades!',
    logo: 'img/logo-siella.jpg',
    banner: 'img/banner.jpg',
    heroTitle: 'Semijoias e acessórios para realçar a sua essência',
    heroText:
      'Descubra semijoias e acessórios escolhidos para valorizar sua beleza e elevar seu estilo. Encontre peças especiais para todos os momentos. Faça seu pedido pelo WhatsApp!',
    heroCta: 'Conheça nossas peças',
    colors: { primary: '#6e1631', highlight: '#b08d3c', background: '#faf8f5', ink: '#16110f' },
    fontPair: 'editorial',
    titleEffect: 'italic',
    whatsapp: '65984190364',
    instagram: '@sielladesign',
    email: '',
    phone: '',
    address: '',
    hours: '',
    lowStockThreshold: 5,
  };

  const CATEGORIES = [
    { id: 'cat_acessorios', name: 'Acessórios' },
  ];

  const LETTERS = ['P', 'M', 'G', 'GG'];
  const PANTS = ['38', '40', '42', '44', '46'];
  const C = {
    preto: { name: 'Preto', hex: '#1b1d20' },
    branco: { name: 'Branco', hex: '#f3f3ef' },
    mescla: { name: 'Cinza mescla', hex: '#a3a8ae' },
    bege: { name: 'Bege', hex: '#cdb99a' },
    militar: { name: 'Verde militar', hex: '#4d5b3d' },
    grafite: { name: 'Grafite', hex: '#3b4046' },
    vinho: { name: 'Vinho', hex: '#6d2b38' },
    offwhite: { name: 'Off-white', hex: '#e7e1d3' },
    marinho: { name: 'Azul marinho', hex: '#1f2f4d' },
    areia: { name: 'Areia', hex: '#d9c6a3' },
    royal: { name: 'Azul royal', hex: '#2c4bd6' },
    jeansEscuro: { name: 'Azul escuro', hex: '#26354f' },
    jeansClaro: { name: 'Azul claro', hex: '#7393ba' },
    laranja: { name: 'Laranja', hex: '#e8591a' },
    verde: { name: 'Verde', hex: '#3f6b4a' },
    azulCeu: { name: 'Azul céu', hex: '#a9c4de' },
  };

  function product(n, o) {
    const t = Date.now() - n * 3600 * 1000;
    return Object.assign({
      images: [], promoPrice: null, active: true, featured: false,
      createdAt: new Date(t).toISOString(), updatedAt: new Date(t).toISOString(),
    }, o, { id: 'prod_seed_' + n });
  }

  const PRODUCTS = [
    product(1, {
      name: 'Conjunto Colar e Brincos Pedra Rosa Oval', categoryId: 'cat_acessorios', price: 235, stock: 50,
      description: 'pedra rosa com cristais, acabamento prateado',
      sizes: ['Único'], colors: [{ name: 'Rosa', hex: '#e08aa8' }, { name: 'Verde', hex: '#3f6b4a' }, { name: 'Azul marinho', hex: '#1f2f4d' }, { name: 'Branco', hex: '#f3f3ef' }],
      images: ['img/produtos/conjunto-rosa.jpg'],
    }),
    product(2, {
      name: 'Brinco Gota Cristal Cascata', categoryId: 'cat_acessorios', price: 150, promoPrice: 80, stock: 32,
      description: 'gotas transparentes em cascata',
      sizes: ['Único'], colors: [{ name: 'Cinza', hex: '#a3a8ae' }, { name: 'Vermelho', hex: '#c62828' }, { name: 'Rosa', hex: '#e08aa8' }],
      images: ['img/produtos/brinco-gota.jpg'],
    }),
    product(3, {
      name: 'Presilha Banana Creme Bianca', categoryId: 'cat_acessorios', price: 125, promoPrice: 84.99, stock: 4,
      description: 'tom creme perolado com detalhe dourado',
      sizes: ['Único'], colors: [{ name: 'Bege', hex: '#cdb99a' }, { name: 'Azul marinho', hex: '#1f2f4d' }, { name: 'Rosa', hex: '#e08aa8' }],
      images: ['img/produtos/presilha-banana.jpg'],
    }),
    product(4, {
      name: 'Conjunto Colar e Brincos Ponto de Luz Grafite Siella', categoryId: 'cat_acessorios', price: 180, stock: 32,
      description: 'pedra grafite, prateado',
      sizes: ['Único'], colors: [{ name: 'Cinza', hex: '#a3a8ae' }, { name: 'Bege', hex: '#cdb99a' }],
      images: ['img/produtos/conjunto-grafite.jpg'],
    }),
    product(5, {
      name: 'Bracelete Cruzado Pedra Retangular', categoryId: 'cat_acessorios', price: 185, stock: 30,
      description: 'prata e dourado, pedra retangular ao centro',
      sizes: ['Único'], colors: [{ name: 'Preto', hex: '#1b1d20' }, { name: 'Branco', hex: '#f3f3ef' }, { name: 'Cinza', hex: '#a3a8ae' }, { name: 'Bege', hex: '#cdb99a' }, { name: 'Vermelho', hex: '#c62828' }],
      // A foto no painel do lojista para este produto é a da pulseira riviera — o seed usa a mesma, para ficar igual ao painel dele.
      images: ['img/produtos/pulseira-riviera.jpg'],
    }),
    product(6, {
      name: 'Anel Solitário Pedra Colorida', categoryId: 'cat_acessorios', price: 250, promoPrice: 180, stock: 52,
      description: 'roxo, verde, rosa, amarelo, azul-turquesa e âmbar',
      sizes: ['Único'],
      colors: [
        { name: 'Branco', hex: '#f3f3ef' }, { name: 'Cinza', hex: '#a3a8ae' },
        { name: 'Bege', hex: '#cdb99a' }, { name: 'Azul', hex: '#2c4bd6' },
        { name: 'Vermelho', hex: '#c62828' }, { name: 'Rosa', hex: '#e08aa8' },
      ],
      images: ['img/produtos/anel-colorido.jpg'],
    }),
    product(7, {
      name: 'Conjunto Colar e Brincos Flor Cristal Siella', categoryId: 'cat_acessorios', price: 180, stock: 31,
      description: 'flor de 4 pétalas, cristal ou verde-limão',
      sizes: ['Único'], colors: [{ name: 'Cinza', hex: '#a3a8ae' }, { name: 'Verde', hex: '#3f6b4a' }],
      images: ['img/produtos/conjunto-flor.jpg'],
    }),
  ];

  Loja.Seed = {
    /* Versão do catálogo/configurações. AUMENTE a cada
       publicação que mudar produtos ou configurações (e
       use o mesmo valor nos ?v= de index.html e admin.html):
       na próxima abertura, cada navegador baixa os arquivos
       novos. No modo local, o navegador também aplica o
       catálogo e as configurações novos por conta própria
       (pedidos e senha do painel são mantidos). No modo
       banco, a versão NÃO reescreve o catálogo do banco —
       o banco é a verdade depois da migração; para mudar
       o catálogo de todo mundo, mude no painel (vale na
       hora) ou rode o SQL de migração. Veja o README,
       seção "Como o site se atualiza". */
    VERSION: '2026-12-09-02',
    DEFAULT_SETTINGS,
    build() {
      return {
        settings: JSON.parse(JSON.stringify(DEFAULT_SETTINGS)),
        categories: JSON.parse(JSON.stringify(CATEGORIES)),
        products: JSON.parse(JSON.stringify(PRODUCTS)),
        orders: [],
      };
    },
  };
})(window);
