# Loja de roupas com painel administrativo e pedidos pelo WhatsApp

Loja virtual completa em HTML, CSS e JavaScript puros: não precisa instalar nada, não usa serviços pagos e não tem gateway de pagamento. O cliente monta o carrinho e o pedido segue para o WhatsApp da loja. Quem administra usa o painel para cadastrar produtos, acompanhar pedidos e personalizar o site, sem mexer no código.

## Novidades desta versão

- **Redesign completo da vitrine (estilo joalheria de luxo):** novo visual inspirado em Pandora, Vivara e Prada — fundo claro, tipografia serifada elegante (Cormorant Garamond + Jost, já incluídas na pasta `fonts/`, sem depender do Google Fonts), botões retos em caixa alta e a foto como protagonista. Novidades: faixa de avisos que alterna mensagens; cabeçalho com logo centralizado, que encolhe ao rolar; menu "Loja" com mega menu; busca em tela cheia com resultados ao vivo; hero em tela dividida; faixa de benefícios; "Compre por categoria" (gerado automaticamente a partir dos produtos); carrossel de Novidades; destaque em fundo escuro; promoções; seção Sobre com foto; faixa das lives do Instagram; rodapé escuro completo; botão flutuante de WhatsApp. No catálogo há filtros com chips removíveis e uma página de produto com zoom na foto, acordeões (detalhes, envio, pagamento, cuidados), botão "Tirar dúvidas no WhatsApp" e barra de compra fixa no celular. **Favoritos:** o coração nos produtos salva as peças no navegador do cliente. O carrinho, a finalização pelo WhatsApp, o painel e o Supabase continuam iguais.
- **Nova paleta e fonte padrão (modo local):** vinho `#6e1631`, dourado champagne `#b08d3c`, fundo `#faf8f5`, par de fontes "Editorial". No modo banco, as configurações vêm do Supabase: para ver a nova paleta, rode `supabase/settings-sync.sql` no SQL Editor (ele copia as configurações do seed para o banco, sem tocar em produtos ou pedidos) ou escolha o preset **Siella** em Personalizar loja > Cores e o par **Editorial** em Tipografia.

- **Banco de dados real (Supabase) — migração pronta:** o site agora pode ler e gravar no Supabase em vez de só no navegador. Com o banco migrado, o que você muda no painel aparece no site na hora, para todo mundo — sem exportar backup nem sincronizar nada. O login do painel passa a ser com o **e-mail e a senha de administrador** cadastrados no Supabase (a senha local antiga não vale mais). As fotos enviadas no painel vão para o Storage (bucket `produtos`) e o site guarda só a URL. Se o banco estiver fora do ar ou vazio (migração ainda não rodada), a loja continua funcionando no modo local, com o catálogo padrão — o site nunca fica em branco por causa do banco. **Para ativar:** rode `supabase/seed-migration.sql` no SQL Editor (o arquivo já vem com os 7 produtos e as configurações atuais) e entre no painel com o e-mail e a senha que você criou. Veja a seção "Banco de dados (Supabase)" abaixo.
- **O site agora se atualiza sozinho:** quem já visitou a loja passa a ver a versão nova automaticamente na próxima visita — sem limpar cache nem apagar dados. Cada publicação tem um número de versão (`Loja.Seed.VERSION` em `js/core/seed.js`): quando ele muda, o navegador baixa os arquivos novos (`?v=`) e, no modo local, aplica o catálogo e as configurações novos por conta própria, mantendo os pedidos e a senha do painel. No modo banco, a versão não reescreve o catálogo do banco — o banco é a verdade. Veja a seção "Como o site se atualiza sozinho" abaixo.
- **Seção "Sobre a Siella" mais dinâmica:** o texto grande agora revela palavra por palavra conforme a rolagem (as palavras começam apagadas e ganham cor ao entrar na tela), no computador e no celular, sem travar a rolagem. As palavras-chave *detalhes* e *Diamantino* ganham itálico serifado e um sublinhado dourado que cresce junto com a revelação. A seção tem rótulo "Sobre a Siella", divisor dourado fino e um fundo creme/dourado bem suave, e os dados de contato do lado direito aparecem com ícones discretos (telefone, e-mail, endereço e horário) ao lado do botão do WhatsApp. O texto, o número e os dados não mudaram — só a apresentação. Quem prefere menos movimento (configuração do sistema) vê o texto inteiro de uma vez, sem animação.
- **Formas de pagamento na finalização:** o cliente escolhe **Pix**, **Cartão (a loja envia o link de pagamento no WhatsApp)** ou **Dinheiro** antes de enviar o pedido. Em dinheiro, pode informar **troco para quanto** (com validação: o valor precisa ser pelo menos o total do pedido) ou marcar **“Não preciso de troco”**. A forma de pagamento e o troco vão na mensagem do WhatsApp, aparecem na lista de pedidos do painel e ficam salvos no pedido. A preferência do cliente é lembrada na próxima compra.
- **Catálogo sincronizado com o painel do lojista:** 7 acessórios ativos, com nome, descrição, cores, preços e estoques exatos do backup novo do painel (exportado 2026-12-09): conjunto pedra rosa R$ 235,00 (50 un.); brinco gota R$ 80,00 (era R$ 150,00, 32 un.); presilha banana R$ 84,99 (era R$ 125,00, 4 un.); conjunto grafite R$ 180,00 (32 un.); bracelete R$ 185,00 (30 un.); anel R$ 180,00 (era R$ 250,00, 52 un.); conjunto flor R$ 180,00 (31 un.). O pedido nº 1 do backup (Leticia Queiroz, concluído) NÃO foi para o repositório — pedidos e dados de cliente ficam só no navegador do lojista, e o mecanismo de versão preserva os pedidos. Nenhum produto está marcado como destaque — a home mostra os 4 mais recentes (rosa, brinco, presilha e grafite). Pulseira riviera e conjunto azul celeste não estão no catálogo (ele nunca cadastrou) e as 9 roupas de exemplo do backup ficaram só no backup dele. Só existe a categoria **Acessórios**. WhatsApp da loja: 65984190364; Instagram: @sielladesign; Diamantino - MT.
- **Banner como arquivo do site:** a foto do banner agora é `img/banner.jpg` (1170×1400, 168 KB) e aparece para todo mundo, no computador e no celular. Antes ela só existia no navegador do lojista, por isso no celular aparecia a ilustração gerada. O upload de banner no painel continua funcionando e salvando só neste navegador; para trocar o banner para todos, troque o arquivo `img/banner.jpg` e publique.
- **Identidade Siella:** a loja agora nasce com o nome Siella, o logotipo dourado sobre vermelho (em `img/logo-siella.jpg`, também no cabeçalho, no rodapé e no painel) e o ícone da aba do navegador com o mesmo logo (favicon em vários tamanhos + `favicon.ico`). Paleta padrão quente: fundo creme `#f1ecec`, texto quase-preto `#1d1215`, vermelho Siella `#7a1f3d` e dourado `#dcb31e`, com a fonte Luxo (DM Serif Display + DM Sans). Há também um preset chamado **Siella** em Personalizar loja > Cores.
- **Navegação estilo joalheria:** faixa de anúncio no topo com a frase da loja, cabeçalho que ganha sombra ao rolar, menu com sublinhado que cresce da esquerda para a direita, e submenu de categorias ao passar o mouse sobre Loja (no celular, as categorias aparecem dentro do menu aberto). A troca de tela tem um fade leve.
- **Visual mais natural:** mais respiro entre as seções, micro-rótulos em caixa alta (“Nossas peças”, “Ofertas”), cards mais limpos com a imagem protagonista, preço com menos peso visual, botões mais retangulares e em caixa alta na vitrine, e rodapé com o logotipo. Nada de gradientes chamativos ou enfeites genéricos.
- **Atenção — quem já usava a versão anterior:** a partir desta versão, uma instalação com dados salvos **muda sozinha** para o catálogo e as configurações novos quando sai uma publicação (veja "Como o site se atualiza sozinho").
- **Tipografia personalizável:** em **Personalizar loja > Tipografia** há 6 pares de fontes elegantes (Moderna, Clássica, Editorial, Minimalista, Luxo e Suave), com prévia real do nome da loja. A escolha vale para a loja e para o painel; sem internet, a fonte local Archivo é usada como alternativa.
- **Efeito do título:** em **Personalizar loja > Efeito do título** dá para deixar o título de apresentação com degradê, itálico de destaque na última palavra, brilho suave animado ou sublinhado elegante. O título também entra na página palavra por palavra, com uma animação suave. Correção: o degradê e o brilho agora são aplicados em cada palavra do título (antes ficavam no título inteiro e as letras sumiam em alguns navegadores, principalmente no celular); o itálico usa uma letra serifada de verdade (Playfair Display, com Georgia como alternativa sem internet).
- **Cores novas:** 5 combinações prontas a mais — Champagne, Noir, Blush, Esmeralda e Terracota — somando 10 presets.
- **Botões mais chiques:** no hover, os botões sobem levemente, ganham sombra macia e um brilho que atravessa o botão; o botão principal escurece um pouco e o botão fantasma ganha a cor principal. O menu do topo ganhou sublinhado animado.
- **Mais fluidez:** seções e cards aparecem suavemente ao rolar a página, o carrinho e os modais abrem com movimento mais suave, e o cartão do produto dá um zoom maior no hover. Quem prefere menos movimento (configuração do sistema) continua vendo tudo parado, sem animação.

## Leia primeiro: o que esta versão é e o que não é

**Com o banco migrado, os dados (produtos, pedidos, configurações, fotos) ficam no Supabase e valem para todo mundo.** O que você muda no painel aparece no site na hora, em qualquer aparelho. Antes da migração (ou se o banco estiver fora do ar), a loja usa o modo local: os dados ficam no `localStorage` do navegador de quem administra, com as consequências abaixo. O painel avisa quando o banco está vazio e a migração ainda não foi rodada.

- No modo local, os produtos que você cadastra no painel aparecem na loja **no mesmo navegador e no mesmo endereço**. Um cliente que abrir o site publicado em outro celular **não verá** o que você cadastrou no seu computador: verá o catálogo padrão (os 7 acessórios da Siella). Para o catálogo do site mudar para todo mundo, é preciso sincronizar o backup no código e publicar (veja "Como o site se atualiza sozinho" abaixo).
- O mesmo vale para o **banner, o logotipo e as outras configurações** no modo local: trocar o banner no painel muda só neste navegador. Para o banner aparecer para todo mundo, ele precisa ser um arquivo do site (por exemplo, `img/banner.jpg`) publicado junto com o código — envie a imagem para colocarmos no repositório.
- Esta versão é ideal para **testar, aprender, apresentar e montar o catálogo**. Para vender de verdade a clientes reais, rode a migração do banco (próxima seção).
- Se você limpar os dados do navegador no modo local, tudo some. Use **Dados e segurança > Exportar backup** com frequência.

A senha do painel agora é a do seu usuário no Supabase (e-mail + senha) e **é segurança real**: só quem está na tabela `admins` entra, e as gravações são validadas pelas regras do banco (RLS).

## Como o site se atualiza sozinho

**O problema que existia:** quem já tinha visitado a loja continuava vendo a versão velha, porque o navegador guardava os dados (produtos e configurações) e os arquivos de código em cache. Publicar uma versão nova não mudava nada para essas pessoas.

**Como funciona agora (modo local):**

1. **Versão do seed:** `js/core/seed.js` tem `Loja.Seed.VERSION` (ex.: `'2026-12-09-02'`). Na abertura, o site compara essa versão com a guardada no navegador (`seedVersion`). Se for diferente, ele aplica o catálogo e as configurações novos **sozinho** (`Repo.data.applySeedUpdate()`), mantendo os **pedidos** (sem apagar e sem renumerar). Na primeira visita, o site nasce com o seed normalmente.
2. **Versão nos arquivos (`?v=`):** `index.html` e `admin.html` carregam os CSS e JS com `?v=2026-12-09-02`. Quando a versão muda, o endereço do arquivo muda junto e o navegador baixa o código novo em vez de usar o guardado.
3. **Restaurar backup não é desfeito:** ao restaurar um backup (ou voltar aos exemplos), a versão guardada passa a ser a atual — senão, a próxima abertura substituiria o backup restaurado pelo seed do site.
4. **O carrinho continua seguro:** se um produto sumir do catálogo novo, ele é removido do carrinho com aviso (`Cart.sync`), sem quebrar a loja.

**No modo banco (Supabase), a versão NÃO reescreve o catálogo:** o banco é a verdade depois da migração. A versão só força o navegador a baixar os arquivos novos (`?v=`). Para mudar o catálogo de todo mundo, mude no painel (vale na hora) ou rode o SQL de migração de novo.

**Para publicar uma versão nova que mude o catálogo ou as configurações (modo local):**

1. Aumente `Loja.Seed.VERSION` em `js/core/seed.js` (ex.: `'2026-12-08-06'`).
2. Use **o mesmo valor** nos `?v=` de `index.html` e de `admin.html` (todos os CSS e JS).
3. Publique. Em até ~10 minutos (tempo que o GitHub Pages pode guardar a página inicial em cache), todo mundo passa a ver a versão nova sozinho — visitante novo e quem já tinha visitado.

**Fluxo de trabalho do lojista (modo local — importante):** o que você muda no painel **não** vai para o site sozinho. Para o site mostrar o que você cadastrou ou alterou no painel: **1)** exporte o backup em **Dados e segurança > Exportar backup**; **2)** envie o backup para sincronizar no código (catálogo/configurações) e publicar. **Se sair uma atualização sem o seu backup, o site passa a mostrar o que está no git e a sua mudança no painel se perde** — por isso, exporte o backup sempre que mudar algo no painel, antes de pedir uma atualização. **No modo banco, esse fluxo não existe: o painel já é o site.**

## Como abrir

1. Descompacte a pasta.
2. Abra `index.html` (loja) e `admin.html` (painel) no navegador. Para um funcionamento completo, prefira servir a pasta por HTTP, por exemplo `python3 -m http.server 8000` dentro da pasta e acessar `http://localhost:8000`.
3. Loja e painel precisam estar **no mesmo endereço** (mesma origem) para enxergarem os mesmos dados.

## Primeiros passos no painel

1. Abra `admin.html`. Entre com o **e-mail e a senha de administrador** cadastrados no Supabase. Se esqueceu a senha, use "Esqueci a senha" na tela de login.
2. Vá em **Personalizar loja** e preencha o **número de WhatsApp** (sem ele a loja não consegue finalizar pedidos). Aproveite para trocar nome, logotipo, banner, cores e textos.
3. Em **Dados e segurança > Apagar catálogo e pedidos**, você volta ao catálogo padrão (os 7 acessórios) e pode cadastrar os seus em **Categorias** e **Produtos**.

## Como funciona o pedido

1. O cliente escolhe tamanho e cor, adiciona ao carrinho e clica em **Finalizar pedido**.
2. Preenche nome, cidade (obrigatórios), telefone, endereço/retirada e observações (opcionais) e escolhe a **forma de pagamento**: Pix, Cartão (link) ou Dinheiro. Em dinheiro, pode informar o **troco** ou marcar que não precisa.
3. O sistema abre `https://wa.me/<seu número>?text=<mensagem>` com o pedido organizado e codificado, incluindo a forma de pagamento e o troco. **O cliente ainda precisa apertar "enviar" no WhatsApp.**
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
  storage.js      adaptador de armazenamento (localStorage — modo local/fallback)
  supabase-config.js  URL e chave pública do Supabase (só a anon — nunca a service_role)
  supabase-adapter.js adaptador do banco + escolha com fallback local
  repository.js   acesso aos dados + regras (estoque, status, indicadores)
  seed.js         configurações padrão e catálogo da loja (7 acessórios Siella) + VERSION do seed
  images.js       silhuetas provisórias, redução de fotos e upload para o Storage
  theme.js        aplica as cores salvas
  utils.js        formatação, ícones, modais, avisos
js/store/         cart.js · whatsapp.js (monta e lê mensagens) · app.js (telas)
js/admin/         auth.js (login via Supabase Auth) · admin.js · pages/ (uma tela por arquivo)
supabase/schema.sql        esquema do banco (tabelas + RLS)
supabase/storage.sql       políticas do bucket de fotos
supabase/seed-migration.sql  migração inicial: 7 produtos + configurações (rodar no SQL Editor)
supabase/settings-sync.sql   sincroniza só as configurações do seed com o banco (rodar no SQL Editor quando uma versão nova mudar cores/fontes/título)
img/    logotipo Siella (logo-siella.jpg) e favicons em vários tamanhos
fonts/            Archivo (licença OFL), hospedada localmente
```

Para mudar a aparência, as cores e a tipografia ficam como variáveis no topo de `css/base.css`.

## Banco de dados (Supabase)

As telas nunca falam direto com o `localStorage` nem com o banco: tudo passa por `Loja.Repo` (`js/core/repository.js`), que usa um **adaptador**. O adaptador é escolhido em `Repo.init()` (`js/core/supabase-adapter.js`):

- **Banco acessível e com produtos → Supabase** (`js/core/supabase-adapter.js`, mesma interface do `LocalAdapter`, com conversão `snake_case` ↔ `camelCase`: `promo_price` ↔ `promoPrice` etc.). O login do painel é via **Supabase Auth** (`js/admin/auth.js`): e-mail + senha, e só entra quem está na tabela `admins` (confirmado com a função `is_admin()`). As regras de acesso ficam por conta do **RLS**: o público só lê o catálogo ativo, as categorias e as configurações; escrever, ver pedidos e ver produtos inativos é só para administradores.
- **Banco fora do ar (projeto pausado, sem rede, CDN fora) ou vazio (migração ainda não rodada) → modo local** (`LocalAdapter`, `localStorage`), com o catálogo padrão. A loja **nunca** fica em branco por causa do banco. O painel mostra um aviso quando o banco está vazio.
- **Fotos:** o upload no painel envia para o bucket público `produtos` do Storage e guarda só a URL pública no produto. Se o envio falhar, o painel mostra o erro — nunca salva a foto como base64 no banco. As fotos atuais do catálogo continuam como arquivos do site (`img/produtos/*.jpg`).

**Para migrar (feito uma vez):**

1. Crie o projeto no Supabase e rode `supabase/schema.sql` no SQL Editor.
2. Crie o bucket público `produtos` e rode `supabase/storage.sql` no SQL Editor.
3. Crie seu usuário em Authentication e inclua o UUID na tabela `admins` (`insert into public.admins (user_id) values ('<UUID>');`).
4. Rode `supabase/seed-migration.sql` no SQL Editor — ele insere as configurações, a categoria Acessórios, os 7 produtos e os metadados (é idempotente: pode rodar de novo sem duplicar). Ele **não** migra pedidos.
5. Entre no painel com o e-mail e a senha que você criou.

**Quando uma versão nova mudar as configurações (cores, fontes, título):** no modo banco o seed não reescreve nada sozinho — rode `supabase/settings-sync.sql` no SQL Editor (gerado a partir do `DEFAULT_SETTINGS` do seed; atualiza só a linha de settings e a meta `seedVersion`, sem tocar em produtos ou pedidos) ou mude direto no painel, que vale na hora.

**Se o projeto pausar:** o Supabase pausa projetos gratuitos sem uso. A loja continua funcionando no modo local para os visitantes (o painel avisa que o banco está fora do ar). Para voltar, reative o projeto no painel do Supabase — os dados continuam lá.

**Nunca** coloque no código do site a chave `service_role` do Supabase nem senhas. Só a chave pública (`anon`, em `js/core/supabase-config.js`) pode ir para o navegador, e só com o RLS ativo. A chave `service_role` ignora as regras e dá acesso total ao banco: ela fica só no painel do Supabase.

**E-mail de redefinição de senha:** o link de "Esqueci a senha" volta para `admin.html`. Para funcionar, cadastre a URL do painel (ex.: `https://athxnas.github.io/siella-loja/admin.html`) em **Authentication > URL Configuration > Redirect URLs** no Supabase.

## Publicar com segurança

- Publique por **HTTPS** (Netlify, Vercel, Cloudflare Pages e GitHub Pages têm plano gratuito).
- O acesso ao painel e às gravações é validado pelo servidor (Supabase Auth + RLS). A senha local antiga não existe mais.
- Nunca coloque no código do site a chave `service_role` do Supabase nem senhas. Só a chave pública (`anon`) pode ir para o navegador, e só com o RLS ativo.
- Cadastre apenas os e-mails que devem administrar na tabela `admins`.
- Defina o número de WhatsApp e os textos pelo painel; eles são públicos por natureza.
- Faça backups (Supabase) ou exporte o JSON do painel regularmente.
- Considere adicionar cabeçalhos de segurança (CSP) no provedor de hospedagem.

## Limites conhecidos

- No modo local, cerca de 5 MB de armazenamento no navegador: as fotos são reduzidas (lado maior de 900 px) para caber, mas muitas fotos enchem o espaço. O painel avisa quando acaba. No modo banco, as fotos vão para o Storage e esse limite não existe.
- Pedidos não são numerados nem sincronizados entre aparelhos no modo local; no modo banco, os pedidos ficam no banco e valem para o painel em qualquer aparelho (a numeração vem do banco).
- A leitura da mensagem colada funciona com o formato gerado por esta loja; mensagens editadas à mão podem exigir ajuste dos campos.
