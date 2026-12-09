/* =========================================================
   seed.js — configurações padrão e dados de exemplo
   Os produtos de exemplo servem para você ver a loja
   funcionando. Remova-os em Painel > Dados e backup.
   ========================================================= */
(function (global) {
  'use strict';
  const Loja = (global.Loja = global.Loja || {});

  const DEFAULT_SETTINGS = {
    storeName: 'Siella',
    tagline: 'Roupas e acessórios para o dia a dia',
    description:
      'Roupas e acessórios escolhidos com carinho, para vestir bem todos os dias. Você escolhe as peças aqui, monta o pedido e a gente combina pagamento e entrega direto pelo WhatsApp.',
    logo: 'img/logo-siella.jpg',
    banner: '',
    heroTitle: 'Peças boas pro dia inteiro',
    heroText:
      'Roupas e acessórios escolhidos a dedo, feitos pra durar. Monte seu pedido e finalize pelo WhatsApp.',
    heroCta: 'Ver a loja',
    colors: { primary: '#74020c', highlight: '#c9a227', background: '#f8f3ea', ink: '#221c12' },
    fontPair: 'luxo',
    titleEffect: 'none',
    whatsapp: '',
    instagram: '',
    email: '',
    phone: '',
    address: '',
    hours: '',
    lowStockThreshold: 5,
  };

  const CATEGORIES = [
    { id: 'cat_camisetas', name: 'Camisetas' },
    { id: 'cat_camisas', name: 'Camisas' },
    { id: 'cat_calcas', name: 'Calças' },
    { id: 'cat_bermudas', name: 'Bermudas' },
    { id: 'cat_moletons', name: 'Moletons' },
    { id: 'cat_jaquetas', name: 'Jaquetas' },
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
      name: 'Camiseta Oversized', categoryId: 'cat_camisetas', price: 79.9, stock: 24, featured: true,
      description: 'Algodão penteado 100%, modelagem ampla com ombro caído. Toque macio e caimento que não marca.',
      sizes: LETTERS, colors: [C.preto, C.branco, C.mescla],
    }),
    product(2, {
      name: 'Calça Cargo', categoryId: 'cat_calcas', price: 119.9, stock: 14, featured: true,
      description: 'Sarja leve com bolsos laterais e barra ajustável. Cintura com elástico interno para mais conforto.',
      sizes: PANTS, colors: [C.bege, C.militar, C.preto],
    }),
    product(3, {
      name: 'Moletom Canguru', categoryId: 'cat_moletons', price: 149.9, promoPrice: 129.9, stock: 9, featured: true,
      description: 'Moletom flanelado com capuz forrado e bolso frontal. Punhos e barra em ribana.',
      sizes: LETTERS, colors: [C.grafite, C.vinho, C.offwhite],
    }),
    product(4, {
      name: 'Bermuda Sarja', categoryId: 'cat_bermudas', price: 99.9, stock: 18,
      description: 'Sarja com elastano, cintura com botão e zíper. Passa do joelho de leve.',
      sizes: ['38', '40', '42', '44'], colors: [C.areia, C.marinho, C.preto],
    }),
    product(5, {
      name: 'Camiseta Básica Algodão', categoryId: 'cat_camisetas', price: 49.9, promoPrice: 39.9, stock: 40,
      description: 'A básica de todo dia: gola redonda, malha 30.1 e costura reforçada.',
      sizes: LETTERS, colors: [C.branco, C.preto, C.royal],
    }),
    product(6, {
      name: 'Calça Jeans Reta', categoryId: 'cat_calcas', price: 159.9, stock: 3,
      description: 'Jeans com 2% de elastano, corte reto e lavagem estonada. Fecho em botão e zíper.',
      sizes: ['38', '40', '42', '44', '46'], colors: [C.jeansEscuro, C.jeansClaro],
    }),
    product(7, {
      name: 'Jaqueta Corta-vento', categoryId: 'cat_jaquetas', price: 189.9, promoPrice: 159.9, stock: 6, featured: true,
      description: 'Tecido leve e repelente à água, com capuz embutido na gola e zíper até o queixo.',
      sizes: ['M', 'G', 'GG'], colors: [C.preto, C.laranja],
    }),
    product(8, {
      name: 'Boné Aba Curva', categoryId: 'cat_acessorios', price: 59.9, stock: 30,
      description: 'Sarja de algodão com regulagem traseira. Tamanho único.',
      sizes: ['Único'], colors: [C.preto, C.bege, C.verde],
    }),
    product(9, {
      name: 'Camisa Linho Manga Longa', categoryId: 'cat_camisas', price: 139.9, stock: 7, featured: true,
      description: 'Mistura de linho e algodão, respirável e com textura natural. Botões de madeira.',
      sizes: LETTERS, colors: [C.branco, C.azulCeu],
    }),
    product(10, {
      name: 'Bermuda Moletom', categoryId: 'cat_bermudas', price: 89.9, stock: 12,
      description: 'Moletom leve com cordão e dois bolsos laterais. Ótima para casa e para o dia a dia.',
      sizes: ['P', 'M', 'G'], colors: [C.mescla, C.preto],
    }),
    product(11, {
      name: 'Moletom Zíper', categoryId: 'cat_moletons', price: 169.9, stock: 0,
      description: 'Moletom com zíper inteiro, capuz e bolsos embutidos. Peça esgotada no momento.',
      sizes: ['M', 'G', 'GG'], colors: [C.preto, C.grafite],
    }),
    product(12, {
      name: 'Camiseta Estampada Cerrado', categoryId: 'cat_camisetas', price: 69.9, promoPrice: 59.9, stock: 15,
      description: 'Estampa serigrafada com tinta à base de água. Malha 100% algodão.',
      sizes: ['P', 'M', 'G'], colors: [C.areia, C.verde],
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
