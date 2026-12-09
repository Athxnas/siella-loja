# Loja de roupas com painel administrativo e pedidos pelo WhatsApp

Loja virtual completa em HTML, CSS e JavaScript puros: não precisa instalar nada, não usa serviços pagos e não tem gateway de pagamento. O cliente monta o carrinho e o pedido segue para o WhatsApp da loja. Quem administra usa o painel para cadastrar produtos, acompanhar pedidos e personalizar o site, sem mexer no código.

## Novidades desta versão

- **Catálogo real da Siella:** o catálogo de exemplo (roupas genéricas) foi substituído pelos acessórios da loja, com as fotos enviadas pelo lojista em `img/produtos/` e os títulos e descrições prontos. 7 produtos ativos com preços reais: conjunto pedra rosa R$ 235,00; brinco gota R$ 80,00 (era R$ 150,00); presilha banana R$ 84,99 (era R$ 125,00); conjunto grafite R$ 180,00; bracelete R$ 185,00; anel R$ 180,00 (era R$ 250,00); conjunto flor R$ 180,00. Pulseira riviera e conjunto azul celeste estão inativos no catálogo até terem preço. Só existe a categoria **Acessórios**. WhatsApp da loja: 65984190364; Instagram: @sielladesign; Diamantino - MT. **Quem já usava a versão anterior e tem dados salvos no navegador continua vendo o catálogo antigo** (os dados ficam no `localStorage`): para ver o catálogo novo, use **Dados e segurança > Apagar catálogo e pedidos** e recarregue, ou abra o site em um navegador limpo.
- **Identidade Siella:** a loja agora nasce com o nome Siella, o logotipo dourado sobre vermelho (em `img/logo-siella.jpg`, também no cabeçalho, no rodapé e no painel) e o ícone da aba do navegador com o mesmo logo (favicon em vários tamanhos + `favicon.ico`). Paleta padrão quente: fundo creme `#f8f3ea`, texto quase-preto `#221c12`, vermelho Siella `#74020c` e dourado `#c9a227`, com a fonte Luxo (DM Serif Display + DM Sans). Há também um preset novo chamado **Siella** em Personalizar loja > Cores.
- **Navegação estilo joalheria:** faixa de anúncio no topo com a frase da loja, cabeçalho que ganha sombra ao rolar, menu com sublinhado que cresce da esquerda para a direita, e submenu de categorias ao passar o mouse sobre Loja (no celular, as categorias aparecem dentro do menu aberto). A troca de tela tem um fade leve.
- **Visual mais natural:** mais respiro entre as seções, micro-rótulos em caixa alta (“Nossas peças”, “Ofertas”), cards mais limpos com a imagem protagonista, preço com menos peso visual, botões mais retangulares e em caixa alta na vitrine, e rodapé com o logotipo. Nada de gradientes chamativos ou enfeites genéricos.
- **Atenção — quem já usava a versão anterior:** as cores, o nome, o logo e a fonte ficam salvos no navegador de quem administra, então uma instalação que já tem configurações salvas **não muda sozinha** para o visual Siella. Para aplicar o novo visual, abra **Personalizar loja**, clique no preset **Siella**, escolha a fonte **Luxo**, confira o nome (Siella) e o logotipo (envie o arquivo `img/logo-siella.jpg` no campo Logotipo, se estiver vazio) e salve. Em uma instalação nova, tudo isso já vem pronto.
- **Tipografia personalizável:** em **Personalizar loja > Tipografia** há 6 pares de fontes elegantes (Moderna, Clássica, Editorial, Minimalista, Luxo e Suave), com prévia real do nome da loja. A escolha vale para a loja e para o painel; sem internet, a fonte local Archivo é usada como alternativa.
- **Efeito do título:** em **Personalizar loja > Efeito do título** dá para deixar o título de apresentação com degradê, itálico de destaque na última palavra, brilho suave animado ou sublinhado elegante. O título também entra na página palavra por palavra, com uma animação suave. Correção: o degradê e o brilho agora são aplicados em cada palavra do título (antes ficavam no título inteiro e as letras sumiam em alguns navegadores, principalmente no celular); o itálico usa uma letra serifada de verdade (Playfair Display, com Georgia como alternativa sem internet).
- **Cores novas:** 5 combinações prontas a mais — Champagne, Noir, Blush, Esmeralda e Terracota — somando 10 presets.
- **Botões mais chiques:** no hover, os botões sobem levemente, ganham sombra macia e um brilho que atravessa o botão; o botão principal escurece um pouco e o botão fantasma ganha a cor principal. O menu do topo ganhou sublinhado animado.
- **Mais fluidez:** seções e cards aparecem suavemente ao rolar a página, o carrinho e os modais abrem com movimento mais suave, e o cartão do produto dá um zoom maior no hover. Quem prefere menos movimento (configuração do sistema) continua vendo tudo parado, sem animação.

## Leia primeiro: o que esta versão é e o que não é

**Todos os dados (produtos, pedidos, configurações, fotos) ficam no `localStorage` do navegador de quem administra.** Isso tem uma consequência importante:

- Os produtos que você cadastra no painel aparecem na loja **no mesmo navegador e no mesmo endereço**. Um cliente que abrir o site publicado em outro celular **não verá** o que você cadastrou no seu computador: verá o catálogo padrão (os 9 acessórios da Siella).
- Esta versão é ideal para **testar, aprender, apresentar e montar o catálogo**. Para vender de verdade a clientes reais, é preciso conectar um banco de dados (próxima seção).
- Se você limpar os dados do navegador, tudo some. Use **Dados e segurança > Exportar backup** com frequência.

A senha do painel também fica no navegador e **não é segurança real**. Ela só evita abrir o painel por engano.

## Como abrir

1. Descompacte a pasta.
2. Abra `index.html` (loja) e `admin.html` (painel) no navegador. Para um funcionamento completo, prefira servir a pasta por HTTP, por exemplo `python3 -m http.server 8000` dentro da pasta e acessar `http://localhost:8000`.
3. Loja e painel precisam estar **no mesmo endereço** (mesma origem) para enxergarem os mesmos dados.

## Primeiros passos no painel

1. Abra `admin.html`. No primeiro acesso você cria a senha (mínimo 8 caracteres).
2. Vá em **Personalizar loja** e preencha o **número de WhatsApp** (sem ele a loja não consegue finalizar pedidos). Aproveite para trocar nome, logotipo, banner, cores e textos.
3. Em **Dados e segurança > Apagar catálogo e pedidos**, você volta ao catálogo padrão (os 9 acessórios) e pode cadastrar os seus em **Categorias** e **Produtos**.

## Como funciona o pedido

1. O cliente escolhe tamanho e cor, adiciona ao carrinho e clica em **Finalizar pedido**.
2. Preenche nome, cidade (obrigatórios), telefone, endereço/retirada e observações (opcionais).
3. O sistema abre `https://wa.me/<seu número>?text=<mensagem>` com o pedido organizado e codificado. **O cliente ainda precisa apertar "enviar" no WhatsApp.**
4. **O pedido não chega sozinho ao painel.** Você recebe a mensagem no WhatsApp, abre **Pedidos > Cadastrar pedido**, cola a mensagem (os campos são preenchidos automaticamente; confira) e salva.
5. Nenhum pedido é considerado confirmado ou pago automaticamente. Você altera o status manualmente.

### Estoque e vendas

- Pedido **Aguardando confirmação** não mexe no estoque nem conta como venda.
- A partir de **Confirmado** (Em preparação, Pronto para retirada, Enviado, Concluído) o estoque dos itens é baixado e o pedido entra em "Vendas registradas".
- Voltar para **Aguardando** ou **Cancelado** devolve o estoque. Se não houver estoque suficiente para confirmar, o sistema avisa e não salva.
- O carrinho do cliente é conferido com o estoque atual; itens esgotados são removidos com aviso.

## Estrutura do projeto

```
index.html / admin.html        páginas da loja e do painel
css/    base.css (tokens e componentes) · store.css · admin.css
js/core/
  storage.js      adaptador de armazenamento (localStorage)
  repository.js   acesso aos dados + regras (estoque, status, indicadores)
  seed.js         configurações padrão e catálogo da loja (9 acessórios Siella)
  images.js       silhuetas provisórias e redução de fotos enviadas
  theme.js        aplica as cores salvas
  utils.js        formatação, ícones, modais, avisos
js/store/         cart.js · whatsapp.js (monta e lê mensagens) · app.js (telas)
js/admin/         auth.js · admin.js · pages/ (uma tela por arquivo)
supabase/schema.sql   esquema para a migração (não testado)
img/    logotipo Siella (logo-siella.jpg) e favicons em vários tamanhos
fonts/            Archivo (licença OFL), hospedada localmente
```

Para mudar a aparência, as cores e a tipografia ficam como variáveis no topo de `css/base.css`.

## Conectar a um banco real (Supabase)

As telas nunca falam direto com o `localStorage`: tudo passa por `Loja.Repo` (`js/core/repository.js`), que usa um **adaptador** (`js/core/storage.js`). Para migrar:

1. Crie um projeto no Supabase (há plano gratuito) e rode `supabase/schema.sql` no SQL Editor. **Revise o arquivo antes**: ele não foi testado em um projeto real.
2. Crie seu usuário em Authentication e inclua o UUID na tabela `admins`.
3. Crie o bucket público `produtos` para as fotos.
4. Escreva um adaptador com a mesma interface do `LocalAdapter` (`getAll`, `getOne`, `put`, `putMany`, `remove`, `getSettings`, `saveSettings`, `getMeta`, `setMeta`, `exportAll`, `importAll`, `clearAll`) usando `@supabase/supabase-js`, e registre-o com `Loja.Repo.use(meuAdaptador)` antes de `Repo.init()`. Em `getAll`/`put`, converta `snake_case` do banco para os campos do sistema (`promo_price` ↔ `promoPrice`).
5. Troque `js/admin/auth.js` por login via **Supabase Auth** e deixe as regras de acesso por conta do RLS.
6. Troque o envio de fotos (hoje convertidas em texto base64) por upload para o Storage, guardando só a URL no produto.

Esta integração **não está implementada** nesta versão. O esquema e o passo a passo são o ponto de partida.

## Publicar com segurança

- Publique por **HTTPS** (Netlify, Vercel, Cloudflare Pages e GitHub Pages têm plano gratuito).
- **Não use a senha local como proteção.** Qualquer pessoa pode abrir `admin.html` e apagar a senha pelo navegador dela. Em produção, o acesso ao painel e às gravações deve ser validado por servidor (Supabase Auth + RLS).
- Nunca coloque no código do site a chave `service_role` do Supabase nem senhas. Só a chave pública (`anon`) pode ir para o navegador, e só com o RLS ativo.
- Cadastre apenas os e-mails que devem administrar na tabela `admins`.
- Defina o número de WhatsApp e os textos pelo painel; eles são públicos por natureza.
- Faça backups (Supabase) ou exporte o JSON do painel regularmente.
- Considere adicionar cabeçalhos de segurança (CSP) no provedor de hospedagem.

## Limites conhecidos

- Cerca de 5 MB de armazenamento no navegador: as fotos são reduzidas (lado maior de 900 px) para caber, mas muitas fotos enchem o espaço. O painel avisa quando acaba.
- Um navegador por vez: duas pessoas administrando em computadores diferentes não compartilham dados (só com banco real).
- Pedidos não são numerados nem sincronizados entre aparelhos.
- A leitura da mensagem colada funciona com o formato gerado por esta loja; mensagens editadas à mão podem exigir ajuste dos campos.
