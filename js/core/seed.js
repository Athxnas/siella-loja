/* =========================================================
   seed.js — configurações padrão e catálogo da loja
   Catálogo real da Siella: os 9 acessórios com as fotos
   enviadas pelo lojista (img/produtos/). Preços e promoções
   conforme os valores confirmados pelo lojista em 08/12.
   Pulseira Riviera e Conjunto Azul Celeste estão inativos
   (active: false) porque ainda não têm preço — ative em
   Painel > Produtos (ou aqui) quando informar os valores.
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
    banner: '',
    heroTitle: 'Siella | Semijoias e Acessórios',
    heroText:
      'Descubra semijoias e acessórios escolhidos para valorizar sua beleza e elevar seu estilo. Encontre peças especiais para todos os momentos. Faça seu pedido pelo WhatsApp!',
    heroCta: 'Conheça nossas peças',
    colors: { primary: '#74020c', highlight: '#c9a227', background: '#f8f3ea', ink: '#221c12' },
    fontPair: 'luxo',
    titleEffect: 'gradient',
    whatsapp: '65984190364',
    instagram: '@sielladesign',
    email: '',
    phone: '',
    address: 'Diamantino - MT',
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
      name: 'Conjunto Colar e Brincos Pedra Rosa Oval', categoryId: 'cat_acessorios', price: 235, stock: 10, featured: true,
      description: 'Conjunto delicado com colar e brincos em pedra oval rosa, rodeada por brilho de cristais e acabamento prateado. Uma peça romântica que ilumina o look sem pesar — perfeita para o dia a dia e para ocasiões especiais.',
      sizes: ['Único'], colors: [{ name: 'Rosa', hex: '#e8a7b8' }],
      images: ['img/produtos/conjunto-rosa.jpg'],
    }),
    product(2, {
      name: 'Brinco Gota Cristal Cascata', categoryId: 'cat_acessorios', price: 150, promoPrice: 80, stock: 10,
      description: 'Brinco em formato de gota com cristais transparentes em cascata, que refletem a luz a cada movimento. Leve, elegante e marcante na medida certa — do trabalho à festa.',
      sizes: ['Único'], colors: [{ name: 'Cristal', hex: '#e8e8e8' }],
      images: ['img/produtos/brinco-gota.jpg'],
    }),
    product(3, {
      name: 'Presilha Banana Creme Bianca', categoryId: 'cat_acessorios', price: 125, promoPrice: 84.99, stock: 10,
      description: 'Presilha banana em tom creme com acabamento perolado e detalhe dourado, da Bianca. Prende o cabelo com firmeza e dá aquele toque arrumado ao penteado, do rabo de cavalo ao coque despojado.',
      sizes: ['Único'], colors: [{ name: 'Creme', hex: '#efe6d0' }],
      images: ['img/produtos/presilha-banana.jpg'],
    }),
    product(4, {
      name: 'Conjunto Colar e Brincos Ponto de Luz Grafite Siella', categoryId: 'cat_acessorios', price: 180, stock: 10, featured: true,
      description: 'Conjunto com colar e brincos em pedra redonda grafite, com brilho profundo e acabamento prateado. Sofisticado e versátil, combina com looks claros e escuros e vai do dia à noite.',
      sizes: ['Único'], colors: [{ name: 'Grafite', hex: '#3b4046' }],
      images: ['img/produtos/conjunto-grafite.jpg'],
    }),
    product(5, {
      name: 'Bracelete Cruzado Pedra Retangular', categoryId: 'cat_acessorios', price: 185, stock: 10,
      description: 'Bracelete rígido de tiras cruzadas cravejadas de cristais, com pedra retangular ao centro. Disponível em prata e dourado — sozinho já faz o look, e em dupla fica ainda mais chique.',
      sizes: ['Único'], colors: [{ name: 'Prata', hex: '#c0c0c0' }, { name: 'Dourado', hex: '#c9a227' }],
      images: ['img/produtos/bracelete-cruzado.jpg'],
    }),
    product(6, {
      name: 'Anel Solitário Pedra Colorida', categoryId: 'cat_acessorios', price: 250, promoPrice: 180, stock: 10,
      description: 'Anel solitário com pedra redonda colorida em aro dourado, disponível em roxo, verde, rosa, amarelo, azul-turquesa e âmbar. Escolha sua cor favorita — ou combine várias e monte o seu mix.',
      sizes: ['Único'],
      colors: [
        { name: 'Roxo', hex: '#7b2fbe' }, { name: 'Verde', hex: '#2fae5f' },
        { name: 'Rosa', hex: '#e85a9b' }, { name: 'Amarelo', hex: '#e8c832' },
        { name: 'Azul-turquesa', hex: '#1fb6b6' }, { name: 'Âmbar', hex: '#d99a2b' },
      ],
      images: ['img/produtos/anel-colorido.jpg'],
    }),
    product(7, {
      name: 'Conjunto Colar e Brincos Flor Cristal Siella', categoryId: 'cat_acessorios', price: 180, stock: 10, featured: true,
      description: 'Conjunto em formato de flor de quatro pétalas com cristais, em colar e brincos combinando. Disponível em cristal transparente e verde-limão — delicado, iluminado e cheio de charme.',
      sizes: ['Único'], colors: [{ name: 'Cristal', hex: '#e8e8e8' }, { name: 'Verde', hex: '#8fd400' }],
      images: ['img/produtos/conjunto-flor.jpg'],
    }),
    product(8, {
      name: 'Pulseira Riviera Cristal', categoryId: 'cat_acessorios', price: 0, stock: 10, active: false, // sem preço ainda — ativar quando informar o valor
      description: 'Pulseira riviera com fileira de pedras retangulares em cristal e acabamento prateado. Brilho contínuo que alonga o pulso — clássica, elegante e fácil de combinar com qualquer produção.',
      sizes: ['Único'], colors: [{ name: 'Prata', hex: '#c0c0c0' }],
      images: ['img/produtos/pulseira-riviera.jpg'],
    }),
    product(9, {
      name: 'Conjunto Colar e Brincos Pedra Azul Celeste Siella', categoryId: 'cat_acessorios', price: 0, stock: 10, featured: true, active: false, // sem preço ainda — ativar quando informar o valor
      description: 'Conjunto com colar e brincos em pedra redonda azul-celeste, de brilho intenso e acabamento prateado. Uma peça que chama atenção na medida certa e levanta até o look mais básico.',
      sizes: ['Único'], colors: [{ name: 'Azul', hex: '#7ec8e3' }],
      images: ['img/produtos/conjunto-azul.jpg'],
    }),
  ];

  Loja.Seed = {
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
