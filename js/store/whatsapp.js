/* =========================================================
   whatsapp.js — monta a mensagem do pedido e o link wa.me,
   e faz o caminho inverso (ler uma mensagem recebida) para
   o painel cadastrar pedidos com um colar.
   ========================================================= */
(function (global) {
  'use strict';
  const Loja = (global.Loja = global.Loja || {});
  const { fmtBRLPlain, normalizeWhats, parseMoney } = Loja.U;

  const PAYMENT_METHODS = ['pix', 'card', 'cash'];
  const PAYMENT_LABELS = { pix: 'Pix', card: 'Cartão (link de pagamento)', cash: 'Dinheiro' };
  const paymentLabel = (m) => PAYMENT_LABELS[m] || '';

  /**
   * lines: [{ product, size, color, qty, unitPrice, subtotal }]
   * customer: { name, phone, city, address, notes }
   * payment: { method: 'pix'|'card'|'cash', changeFor: number|null, noChange: boolean }
   */
  function buildMessage({ storeName, lines, customer, total, payment }) {
    const out = [];
    out.push(`*Novo pedido — ${storeName}*`, '', 'Olá! Gostaria de fazer um pedido:', '');
    lines.forEach((l, idx) => {
      out.push(`${idx + 1}. ${l.product.name}`);
      if (l.size) out.push(`Tamanho: ${l.size}`);
      if (l.color) out.push(`Cor: ${l.color}`);
      out.push(`Quantidade: ${l.qty}`);
      out.push(`Valor unitário: ${fmtBRLPlain(l.unitPrice)}`);
      out.push(`Subtotal: ${fmtBRLPlain(l.subtotal)}`);
      out.push('');
    });
    out.push(`*TOTAL: ${fmtBRLPlain(total)}*`, '');
    const pay = payment && PAYMENT_METHODS.includes(payment.method) ? payment : null;
    if (pay) {
      out.push(`Pagamento: ${PAYMENT_LABELS[pay.method]}`);
      if (pay.method === 'cash') {
        if (pay.noChange) out.push('Troco: não precisa');
        else if (Number.isFinite(pay.changeFor) && pay.changeFor > 0) out.push(`Troco para: ${fmtBRLPlain(pay.changeFor)}`);
      }
      out.push('');
    }
    out.push(`Cliente: ${customer.name}`);
    if (customer.phone) out.push(`Telefone: ${customer.phone}`);
    out.push(`Cidade: ${customer.city}`);
    if (customer.address) out.push(`Endereço/retirada: ${customer.address}`);
    if (customer.notes) out.push(`Observações: ${customer.notes}`);
    out.push('', 'Aguardo confirmação!');
    return out.join('\n');
  }

  /** Link oficial wa.me com a mensagem codificada. Retorna '' se não houver número. */
  function buildUrl(number, message) {
    const n = normalizeWhats(number);
    if (!n) return '';
    return `https://wa.me/${n}?text=${encodeURIComponent(message)}`;
  }

  /** Link para abrir conversa sem mensagem. */
  const chatUrl = (number) => (normalizeWhats(number) ? `https://wa.me/${normalizeWhats(number)}` : '');

  const plain = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();

  /**
   * Lê uma mensagem no formato gerado por buildMessage (e variações simples).
   * Retorna { customer, items, warnings } — items já ligados aos produtos pelo nome.
   */
  function parseMessage(text, products) {
    const warnings = [];
    const lines = String(text || '').replace(/\r/g, '').split('\n').map((l) => l.replace(/\*/g, '').trim());
    const items = [];
    const customer = { name: '', phone: '', city: '', address: '', notes: '', payment: '', changeFor: null, noChange: false };
    let current = null;
    let afterTotal = false;

    const valueOf = (line, ...labels) => {
      for (const label of labels) {
        const m = line.match(new RegExp('^' + label + '\\s*:\\s*(.*)$', 'i'));
        if (m) return m[1].trim();
      }
      return null;
    };

    for (const line of lines) {
      if (!line) continue;
      if (/^total\s*:/i.test(line)) { afterTotal = true; current = null; continue; }
      if (!afterTotal) {
        const head = line.match(/^(\d+)[.)]\s+(.+)$/);
        if (head) { current = { name: head[2].trim(), size: '', color: '', qty: 1, unitPrice: NaN }; items.push(current); continue; }
        if (current) {
          let v;
          if ((v = valueOf(line, 'tamanho')) !== null) current.size = v;
          else if ((v = valueOf(line, 'cor')) !== null) current.color = v;
          else if ((v = valueOf(line, 'quantidade', 'qtd', 'qtde')) !== null) current.qty = Math.max(1, parseInt(v, 10) || 1);
          else if ((v = valueOf(line, 'valor unit[aá]rio', 'valor', 'pre[cç]o')) !== null) current.unitPrice = parseMoney(v);
        }
      } else {
        let v;
        if ((v = valueOf(line, 'cliente', 'nome')) !== null) customer.name = v;
        else if ((v = valueOf(line, 'telefone', 'whatsapp', 'contato')) !== null) customer.phone = v;
        else if ((v = valueOf(line, 'cidade')) !== null) customer.city = v;
        else if ((v = valueOf(line, 'endere[cç]o/retirada', 'endere[cç]o', 'retirada')) !== null) customer.address = v;
        else if ((v = valueOf(line, 'observa[cç][aãoõ]+es', 'observa[cç][aã]o', 'obs')) !== null) customer.notes = v;
        else if ((v = valueOf(line, 'pagamento')) !== null) {
          const p = plain(v);
          customer.payment = p.startsWith('pix') ? 'pix' : p.startsWith('cart') ? 'card' : p.startsWith('dinheiro') ? 'cash' : '';
        }
        else if ((v = valueOf(line, 'troco para')) !== null) {
          const n = parseMoney(v);
          customer.changeFor = Number.isFinite(n) && n > 0 ? n : null;
        }
        else if ((v = valueOf(line, 'troco')) !== null) {
          if (/n[aã]o precisa/i.test(v)) customer.noChange = true;
        }
      }
    }

    items.forEach((it) => {
      const p = products.find((x) => plain(x.name) === plain(it.name));
      if (p) {
        it.productId = p.id;
        if (!Number.isFinite(it.unitPrice)) it.unitPrice = Loja.Domain.effectivePrice(p);
      } else {
        it.productId = null;
        warnings.push(`"${it.name}" não foi encontrado no catálogo; entrou como item avulso. Confira o nome e o valor.`);
        if (!Number.isFinite(it.unitPrice)) it.unitPrice = 0;
      }
    });
    if (!items.length) warnings.push('Não encontrei itens nessa mensagem. Cole a mensagem completa do cliente.');
    return { customer, items, warnings };
  }

  Loja.WhatsApp = { buildMessage, buildUrl, chatUrl, parseMessage, paymentLabel, PAYMENT_METHODS };
})(window);
