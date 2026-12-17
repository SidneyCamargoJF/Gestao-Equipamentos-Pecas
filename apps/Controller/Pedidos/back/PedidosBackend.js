// =====================================================
// PEDIDOS (Compras > Pedidos)
// - Relatório/intenção de compra: NÃO mexe no estoque sozinho -- a entrada
//   de verdade só acontece quando a nota fiscal da compra é lançada (ver
//   EstoqueBackend.js / sincronizarEntradasNota_). Pedido aqui é só pra
//   organizar "o que precisamos comprar" e guardar o histórico disso.
// - "Gerar lista de pedidos" (tela de Estoque) traz os itens com quantidade
//   anotada na coluna "Qtd. a pedir" ou, sem anotação, a sugestão pronta com
//   tudo que está abaixo do mínimo ou zerado; a pessoa pode tirar/ajustar
//   quantidade e incluir outros itens na mão antes de salvar.
// - Status: Aberto -> Enviado -> Recebido (ou Cancelado a qualquer momento).
// =====================================================

function garantirAbasPedidos_() {
  return [
    criarAbaSeNaoExistir_(pedidosTableName, CABECALHO_PEDIDOS),
    criarAbaSeNaoExistir_(pedidoItensTableName, CABECALHO_PEDIDOS_ITENS)
  ];
}

function hojePedido_() { return Utilities.formatDate(new Date(), 'GMT-3', 'dd/MM/yyyy'); }

// DATA_PEDIDO vem como 'dd/MM/yyyy' -- o <input type="date"> da tela
// precisa de 'yyyy-MM-dd'.
function dataPedidoParaInput_(valor) {
  const m = String(valor || '').trim().match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  return m ? (m[3] + '-' + m[2] + '-' + m[1]) : '';
}

function numeroPedido_(v) {
  if (v === '' || v === null || v === undefined) return '';
  const n = typeof v === 'number' ? v : Number(String(v).trim().replace(/\./g, '').replace(',', '.'));
  return isFinite(n) ? n : '';
}

// Número vindo da planilha (preço, saldo, mínimo, total) pode estar como
// texto ("R$ 1.234,56"), data (célula com formato trocado) ou erro (#NUM!);
// nunca devolve NaN: com ele a resposta pode chegar vazia à tela.
function valorPecaPedido_(v) {
  if (typeof v === 'number') return isFinite(v) ? v : '';
  if (String(v || '').indexOf('/') !== -1) return '';   // data no lugar do número
  let t = String(v === null || v === undefined ? '' : v).replace(/[^\d,.\-]/g, '');
  if (t.indexOf(',') !== -1) t = t.replace(/\./g, '').replace(',', '.');
  const n = t === '' ? NaN : Number(t);
  return isFinite(n) ? n : '';
}

// Pedidos antigos podem ter 'enviado', 'recebido' ou 'cancelado' (antes do
// check "Finalizado"): recebido/cancelado contam como finalizado.
function statusPedido_(valor) {
  const s = String(valor || '').trim().toLowerCase();
  return s === 'finalizado' || s === 'recebido' || s === 'cancelado' ? 'finalizado' : 'aberto';
}

function mapaPecasPedido_() {
  const mapa = {};
  ReadParts().forEach(function (l) {
    mapa[Number(l[partsIdCol])] = {
      id: Number(l[partsIdCol]), nome: String(l[partsNameCol] || ''), marca: String(l[partsBrandCol] || ''),
      modelo: String(l[partsModelCol] || ''), tipo: tipoItemEstoque_(l[partsTipoCol]),
      categoria: String(l[partsCategoriaCol] || ''),
      fornecedor: String(l[partsSuplierCol] || ''), valor: valorPecaPedido_(l[partsValueCol]),
      desativada: String(l[partsDtExclusaoCol] || '').trim() !== ''
    };
  });
  return mapa;
}

// ===== SUGESTÃO PARA O BOTÃO "GERAR LISTA DE PEDIDOS" =====

/**
 * Itens abaixo do mínimo ou zerados, prontos pra virar um pedido novo:
 * quantidade sugerida = o que falta pra voltar ao mínimo (pelo menos 1).
 * anotados (opcional): { pecaId: quantidade } da coluna "Qtd. a pedir" do
 * Saldo -- com ele vêm só esses itens, com a quantidade anotada.
 */
function gerarSugestaoPedido(anotados) {
  try {
    const anotada = function (id) { return valorPecaPedido_((anotados || {})[id]) || 0; };
    const comAnotacao = Object.keys(anotados || {}).length > 0;
    const r = listarEstoque({});
    if (!r.sucesso) return { sucesso: false, mensagem: r.mensagem, itens: [] };
    // mapaPecasPedido_() só pra fornecedor/preço (listarEstoque já traz o
    // resto) -- montado uma vez só, nunca dentro do .map() abaixo: cada
    // peça/material fazia essa função reler as abas inteiras de novo, o que
    // deixava "Gerar lista de pedidos" bem lento com a planilha maior.
    const pecas = mapaPecasPedido_();
    const itens = r.itens
      // só itens controlados (com movimentação ou mínimo), como na tela de Saldo
      .filter(function (it) {
        if (comAnotacao) return anotada(it.id) > 0;
        return (it.movimentado || it.minimo !== '') && (it.situacao === 'abaixo' || it.situacao === 'zerado');
      })
      .map(function (it) {
        const minimo = it.minimo === '' ? 0 : Number(it.minimo);
        const faltam = Math.max(1, Math.round((minimo - it.saldo) * 10000) / 10000);
        const p = pecas[Number(it.id)] || {};
        return {
          pecaId: it.id, nome: it.nome, marca: it.marca, modelo: it.modelo, tipo: it.tipo, categoria: it.categoria,
          fornecedor: p.fornecedor || '', precoUnitario: p.valor === undefined ? '' : p.valor,
          saldoAtual: it.saldo, estoqueMinimo: it.minimo, unidade: it.unidade || 'UN',
          quantidade: comAnotacao ? anotada(it.id) : faltam
        };
      });
    return { sucesso: true, itens: itens };
  } catch (e) {
    return { sucesso: false, mensagem: 'Erro no servidor: ' + e.message, itens: [] };
  }
}

/** Monta um item pra tela (sugestão ou adicionado na mão), com dados atuais da peça/estoque. */
function montarItemSugeridoPedido_(pecaId, quantidadeSugerida) {
  const pecas = mapaPecasPedido_();
  const p = pecas[Number(pecaId)];
  if (!p) return null;
  const saldos = saldosEstoque_()[Number(pecaId)] || { saldo: 0 };
  const params = parametrosEstoque_()[Number(pecaId)] || { minimo: '', unidade: 'UN' };
  return {
    pecaId: p.id, nome: p.nome, marca: p.marca, modelo: p.modelo, tipo: p.tipo, categoria: p.categoria,
    fornecedor: p.fornecedor, precoUnitario: p.valor,
    saldoAtual: saldos.saldo, estoqueMinimo: params.minimo, unidade: params.unidade || 'UN',
    quantidade: quantidadeSugerida === undefined ? 1 : quantidadeSugerida
  };
}

/** Monta um item (quantidade sugerida = 1) pra incluir na tela quando a pessoa escolhe um produto na busca manual. */
function montarItemParaAdicionarPedido(pecaId) {
  try {
    const item = montarItemSugeridoPedido_(pecaId, 1);
    if (!item) return { sucesso: false, mensagem: 'Item não encontrado.' };
    return { sucesso: true, item: item };
  } catch (e) {
    return { sucesso: false, mensagem: 'Erro no servidor: ' + e.message };
  }
}

/**
 * Produtos do estoque para o campo "Produto" da tela, na ordem do Saldo:
 * críticos (vermelho), quase acabando (amarelo) e os demais.
 */
function buscarItensParaPedido() {
  try {
    const r = listarEstoque({});
    if (!r.sucesso) return { sucesso: false, mensagem: r.mensagem, itens: [] };
    return {
      sucesso: true,
      itens: r.itens.map(function (it) {
        const controlado = it.movimentado || it.minimo !== '';
        return {
          id: it.id, nome: it.nome, marca: it.marca, modelo: it.modelo, categoria: it.categoria,
          saldo: it.saldo, unidade: it.unidade, situacao: controlado ? it.situacao : 'ok'
        };
      })
    };
  } catch (e) {
    return { sucesso: false, mensagem: 'Erro no servidor: ' + e.message, itens: [] };
  }
}

/**
 * Botão (+) ao lado do produto no pedido: cadastra o item que ainda não
 * existe (só o nome; o resto completa depois em Peças e materiais).
 * dados: { nome, tipo }. Mesmo nome de um item ativo: devolve o existente.
 */
function cadastrarProdutoDoPedido(dados) {
  const semAcesso = semPermissao_('nav-pedidos-view'); if (semAcesso) return semAcesso;
  try {
    const d = dados || {};
    const nome = String(d.nome || '').replace(/\s+/g, ' ').trim();
    if (!nome) return { sucesso: false, mensagem: 'Informe o nome do item.' };
    const igual = ReadParts().find(function (l) {
      return Number(l[partsIdCol]) && !String(l[partsDtExclusaoCol] || '').trim() && String(l[partsNameCol] || '').trim().toLowerCase() === nome.toLowerCase();
    });
    if (igual) return { sucesso: true, existente: true, mensagem: 'Já existe um item com esse nome: ele foi escolhido.', item: { id: Number(igual[partsIdCol]), nome: String(igual[partsNameCol]).trim() } };
    const tipo = tipoItemEstoque_(d.tipo || 'produto');
    const r = salvarPecaComTrava_({
      nome: nome, tipo: tipo, modelo: '', marca: '', capacidade: '', numero_serie: '', local: '', fornecedor: '',
      notaFiscal: '', dataNotaFiscal: '', garantia: '', dtGarantia: '', modalidade: 'compra', valor: '', seiNum: ''
    });
    if (!r || !r.sucesso) return r || { sucesso: false, mensagem: 'Não foi possível cadastrar o item.' };
    return { sucesso: true, mensagem: (tipo === 'produto' ? 'Material de consumo' : 'Peça') + ' cadastrado no estoque. Complete os dados depois em Cadastros → Peças e materiais.', item: { id: Number(r.id), nome: nome } };
  } catch (e) {
    return { sucesso: false, mensagem: 'Erro no servidor: ' + e.message };
  }
}

// ===== CONSULTA =====

function itensAtivosPedido_(pedidoId, todos) {
  return (todos || ReadPedidosItens()).filter(function (l) {
    return Number(l[pedidoItemPedidoIdCol]) === Number(pedidoId) && !String(l[pedidoItemDtExclusaoCol] || '').trim();
  });
}

/** filtros: { texto, status, de, ate (yyyy-MM-dd) } */
function listarPedidos(filtros) {
  try {
    const f = filtros || {};
    const texto = String(f.texto || '').trim().toLowerCase();
    const de = parseDataFlex(f.de), ate = parseDataFlex(f.ate);
    const pecas = mapaPecasPedido_();
    const todosItens = ReadPedidosItens();
    const lista = ReadPedidos()
      .filter(function (l) { return String(l[pedidoIdCol] || '').trim() !== ''; })
      .map(function (l) {
        const id = Number(l[pedidoIdCol]);
        const its = itensAtivosPedido_(id, todosItens);
        const fornecedores = [...new Set(its.map(function (i) { return String(i[pedidoItemFornecedorCol] || '').trim(); }).filter(Boolean))];
        const nomes = its.map(function (i) { return (pecas[Number(i[pedidoItemPecaIdCol])] || {}).nome || ''; });
        return {
          id: id, data: String(l[pedidoDataCol] || ''), status: statusPedido_(l[pedidoStatusCol]),
          statusTexto: STATUS_PEDIDO[statusPedido_(l[pedidoStatusCol])],
          observacao: String(l[pedidoObservacaoCol] || ''), usuario: String(l[pedidoUsuarioCol] || ''),
          valorTotal: valorPecaPedido_(l[pedidoValorTotalCol]) || 0,
          qtdItens: its.length, nomesItens: nomes.filter(Boolean), fornecedores: fornecedores.join(', '),
          desativado: String(l[pedidoDtExclusaoCol] || '').trim() !== '',
          _busca: [l[pedidoObservacaoCol], fornecedores.join(' '), nomes.join(' ')].join(' ').toLowerCase()
        };
      })
      .filter(function (p) {
        if (p.desativado && !verExcluidos_({ incluirExcluidos: f.incluirDesativados || f.incluirExcluidos })) return false;   // excluídos: só administrador
        if (f.status && p.status !== f.status) return false;
        if (texto && p._busca.indexOf(texto) === -1) return false;
        const d = parseDataFlex(p.data);
        if (de && (!d || d < de)) return false;
        if (ate && (!d || d > ate)) return false;
        return true;
      })
      .map(function (p) { delete p._busca; return p; })
      .sort(function (a, b) {
        // finalizados no fim da lista
        const fa = a.status === 'finalizado' ? 1 : 0, fb = b.status === 'finalizado' ? 1 : 0;
        const da = parseDataFlex(a.data), db = parseDataFlex(b.data);
        return (fa - fb) || ((db ? db.getTime() : 0) - (da ? da.getTime() : 0)) || b.id - a.id;
      });
    return { sucesso: true, pedidos: lista };
  } catch (e) {
    return { sucesso: false, mensagem: 'Erro no servidor: ' + e.message, pedidos: [] };
  }
}

function buscarPedidoDetalhado(idInput) {
  try {
    const id = Number(idInput);
    const l = ReadPedidos().find(function (x) { return Number(x[pedidoIdCol]) === id; });
    if (!l) return { sucesso: false, mensagem: 'Pedido não encontrado.' };
    const pecas = mapaPecasPedido_();
    const saldos = saldosEstoque_();
    const itens = itensAtivosPedido_(id).map(function (i) {
      const pecaId = Number(i[pedidoItemPecaIdCol]);
      const p = pecas[pecaId] || {};
      return {
        id: Number(i[pedidoItemIdCol]), pecaId: pecaId, nome: p.nome || ('item ' + pecaId), marca: p.marca || '', modelo: p.modelo || '',
        categoria: p.categoria || '',
        fornecedor: String(i[pedidoItemFornecedorCol] || ''), quantidade: valorPecaPedido_(i[pedidoItemQuantidadeCol]) || 0,
        precoUnitario: valorPecaPedido_(i[pedidoItemPrecoUnitCol]),
        saldoNoMomento: valorPecaPedido_(i[pedidoItemSaldoMomentoCol]),
        estoqueMinimoNoMomento: valorPecaPedido_(i[pedidoItemMinimoMomentoCol]),
        saldoAtual: (saldos[pecaId] || { saldo: 0 }).saldo,
        observacao: String(i[pedidoItemObservacaoCol] || '')
      };
    });
    return {
      sucesso: true,
      pedido: {
        id: id, data: String(l[pedidoDataCol] || ''), dataInput: dataPedidoParaInput_(l[pedidoDataCol]), status: statusPedido_(l[pedidoStatusCol]),
        observacao: String(l[pedidoObservacaoCol] || ''), usuario: String(l[pedidoUsuarioCol] || ''),
        valorTotal: valorPecaPedido_(l[pedidoValorTotalCol]) || 0,
        desativado: String(l[pedidoDtExclusaoCol] || '').trim() !== '', itens: itens
      }
    };
  } catch (e) {
    return { sucesso: false, mensagem: 'Erro no servidor: ' + e.message };
  }
}

// ===== GRAVAÇÃO =====

/**
 * dados: { id, data, observacao, itens: [{ pecaId, fornecedor,
 * quantidade, precoUnitario, observacao }] }
 */
function salvarPedido(dados) {
  const semAcesso = semPermissao_('nav-pedidos-view'); if (semAcesso) return semAcesso;
  try {
    return executarComLock(function () { return salvarPedido_(dados || {}); });
  } catch (e) {
    return { sucesso: false, mensagem: 'Erro no servidor: ' + e.message };
  }
}

function salvarPedido_(d) {
  garantirAbasPedidos_();
  const data = d.data ? parseDataFlex(d.data) : new Date();
  if (!data) return { sucesso: false, mensagem: 'Data do pedido inválida.' };
  const observacao = String(d.observacao || '').trim();

  const pecas = mapaPecasPedido_();
  const saldos = saldosEstoque_();
  const params = parametrosEstoque_();
  const listaItens = Array.isArray(d.itens) ? d.itens : [];
  const itens = [];
  for (let i = 0; i < listaItens.length; i++) {
    const it = listaItens[i] || {};
    const pecaId = Number(it.pecaId);
    if (!pecaId || !pecas[pecaId]) return { sucesso: false, mensagem: 'Item ' + (i + 1) + ': escolha um item do cadastro.' };
    const quantidade = numeroPedido_(it.quantidade);
    if (quantidade === '' || quantidade <= 0) return { sucesso: false, mensagem: 'Item ' + (i + 1) + ' (' + pecas[pecaId].nome + '): informe uma quantidade maior que zero.' };
    const preco = it.precoUnitario === '' || it.precoUnitario === undefined || it.precoUnitario === null ? '' : numeroPedido_(it.precoUnitario);
    if (preco !== '' && preco < 0) return { sucesso: false, mensagem: 'Item ' + (i + 1) + ': preço não pode ser negativo.' };
    const s = saldos[pecaId] || { saldo: 0 };
    const p = params[pecaId] || { minimo: '' };
    itens.push({
      pecaId: pecaId, fornecedor: String(it.fornecedor || '').trim(), quantidade: quantidade, precoUnitario: preco,
      saldoNoMomento: s.saldo, estoqueMinimoNoMomento: p.minimo === '' ? '' : p.minimo,
      observacao: String(it.observacao || '').trim()
    });
  }
  if (!itens.length) return { sucesso: false, mensagem: 'Inclua pelo menos um item no pedido.' };

  const valorTotal = Math.round(itens.reduce(function (s, it) { return s + (it.precoUnitario === '' ? 0 : it.precoUnitario * it.quantidade); }, 0) * 100) / 100;

  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const abaPedidos = ss.getSheetByName(pedidosTableName);
  const pedidos = ReadPedidos();
  const hoje = hojePedido_();
  const dataTexto = Utilities.formatDate(data, 'GMT-3', 'dd/MM/yyyy');
  let pedidoId = Number(d.id) || 0;

  if (pedidoId) {
    const idx = pedidos.findIndex(function (l) { return Number(l[pedidoIdCol]) === pedidoId; });
    if (idx === -1) return { sucesso: false, mensagem: 'Pedido não encontrado.' };
    const linha = idx + firstLinePedidos;
    // o status (Finalizado) só muda pelo check da consulta
    abaPedidos.getRange(linha, pedidoDataCol + 1).setValue(dataTexto);
    abaPedidos.getRange(linha, pedidoObservacaoCol + 1).setValue(observacao);
    abaPedidos.getRange(linha, pedidoValorTotalCol + 1).setValue(valorTotal);
    abaPedidos.getRange(linha, pedidoDtAlteracaoCol + 1).setValue(hoje);
  } else {
    const pos = proximoIdTabela(abaPedidos, firstLinePedidos);
    pedidoId = pos.novoId;
    abaPedidos.getRange(pos.proximaLinha, 1, 1, numColumnsPedidos).setValues([[
      pedidoId, dataTexto, 'aberto', observacao, nomeUsuarioLogado(), valorTotal, hoje, '', ''
    ]]);
  }

  // itens: os anteriores saem (exclusão lógica) e entram os atuais
  const abaItens = ss.getSheetByName(pedidoItensTableName);
  const todosItens = ReadPedidosItens();
  todosItens.forEach(function (l, i) {
    if (Number(l[pedidoItemPedidoIdCol]) === pedidoId && !String(l[pedidoItemDtExclusaoCol] || '').trim()) {
      abaItens.getRange(i + firstLinePedidoItens, pedidoItemDtExclusaoCol + 1).setValue(hoje);
    }
  });
  const pos2 = proximoIdTabela(abaItens, firstLinePedidoItens);
  abaItens.getRange(pos2.proximaLinha, 1, itens.length, numColumnsPedidoItens).setValues(itens.map(function (it, k) {
    return [pos2.novoId + k, pedidoId, it.pecaId, it.fornecedor, it.quantidade, it.precoUnitario,
      it.saldoNoMomento, it.estoqueMinimoNoMomento, it.observacao, ''];
  }));

  return { sucesso: true, mensagem: 'Pedido ' + (d.id ? 'atualizado' : 'criado') + ' com sucesso!', id: pedidoId };
}

/** Check "Finalizado" da consulta: marcado = finalizado, desmarcado = volta a em aberto. */
function marcarPedidoFinalizado(idInput, finalizado) {
  const semAcesso = semPermissao_('nav-pedidos-view'); if (semAcesso) return semAcesso;
  try {
    return executarComLock(function () {
      const id = Number(idInput);
      const status = finalizado ? 'finalizado' : 'aberto';
      const aba = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(pedidosTableName);
      const idx = aba ? ReadPedidos().findIndex(function (l) { return Number(l[pedidoIdCol]) === id; }) : -1;
      if (idx === -1) return { sucesso: false, mensagem: 'Pedido não encontrado.' };
      aba.getRange(idx + firstLinePedidos, pedidoStatusCol + 1).setValue(status);
      aba.getRange(idx + firstLinePedidos, pedidoDtAlteracaoCol + 1).setValue(hojePedido_());
      return { sucesso: true, status: status };
    });
  } catch (e) {
    return { sucesso: false, mensagem: 'Erro no servidor: ' + e.message };
  }
}

function alterarSituacaoPedido_(idInput, desativar) {
  try {
    return executarComLock(function () {
      const id = Number(idInput);
      const aba = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(pedidosTableName);
      const idx = aba ? ReadPedidos().findIndex(function (l) { return Number(l[pedidoIdCol]) === id; }) : -1;
      if (idx === -1) return { sucesso: false, mensagem: 'Pedido não encontrado.' };
      aba.getRange(idx + firstLinePedidos, pedidoDtExclusaoCol + 1).setValue(desativar ? hojePedido_() : '');
      return { sucesso: true, mensagem: desativar ? 'Pedido excluído. Ele continua guardado em "Mostrar excluídos".' : 'Pedido reativado.' };
    });
  } catch (e) {
    return { sucesso: false, mensagem: 'Erro no servidor: ' + e.message };
  }
}

function excluirPedido(id) { return semPermissao_('nav-pedidos-view') || alterarSituacaoPedido_(id, true); }
function reativarPedido(id) { return semPermissao_('nav-pedidos-view') || alterarSituacaoPedido_(id, false); }

// ===== E-MAIL / PDF / IMPRESSÃO DO PEDIDO =====
// O mesmo HTML (estilos inline, para o e-mail) serve para os três.

function escHtmlPedido_(s) {
  return String(s === null || s === undefined ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function milharPedido_(inteiro) { return String(inteiro).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }

function moedaPedido_(v) {
  const n = Math.round((Number(v) || 0) * 100) / 100;
  const partes = Math.abs(n).toFixed(2).split('.');
  return (n < 0 ? '-' : '') + 'R$ ' + milharPedido_(partes[0]) + ',' + partes[1];
}

function qtdPedido_(v) {
  if (v === '' || v === null || v === undefined) return '--';
  const n = Math.round((Number(v) || 0) * 10000) / 10000;
  const partes = String(Math.abs(n)).split('.');
  return (n < 0 ? '-' : '') + milharPedido_(partes[0]) + (partes[1] ? ',' + partes[1] : '');
}

function htmlPedido_(p) {
  const td = 'padding:6px 8px;border:1px solid #cbd5e1;font-size:12px;vertical-align:top;';
  const th = td + 'background:#f1f5f9;text-align:left;font-weight:bold;';
  const num = td + 'text-align:right;white-space:nowrap;';
  const total = p.itens.reduce(function (s, it) { return s + (Number(it.quantidade) || 0) * (Number(it.precoUnitario) || 0); }, 0);
  const linhas = p.itens.map(function (it) {
    const desc = [it.marca, it.modelo].filter(Boolean).join(' ');
    return '<tr>' +
      '<td style="' + td + '">' + escHtmlPedido_(it.nome) + (desc ? ' (' + escHtmlPedido_(desc) + ')' : '') + (it.categoria ? ' [' + escHtmlPedido_(it.categoria) + ']' : '') + '</td>' +
      '<td style="' + td + '">' + escHtmlPedido_(it.fornecedor || '--') + '</td>' +
      '<td style="' + num + '">' + qtdPedido_(it.quantidade) + '</td>' +
      '<td style="' + num + '">' + (it.precoUnitario === '' ? '--' : moedaPedido_(it.precoUnitario)) + '</td>' +
      '<td style="' + num + '">' + moedaPedido_((Number(it.quantidade) || 0) * (Number(it.precoUnitario) || 0)) + '</td>' +
      '</tr>';
  }).join('') || '<tr><td colspan="5" style="' + td + '">Nenhum item neste pedido.</td></tr>';
  const info = function (rotulo, valor) {
    return '<td style="padding:4px 16px 4px 0;font-size:12px;"><span style="color:#64748b;">' + rotulo + ':</span> <b>' + escHtmlPedido_(valor) + '</b></td>';
  };
  return '<!DOCTYPE html><html><head><meta charset="UTF-8"><title>Pedido #' + p.id + '</title></head>' +
    '<body style="font-family:Arial,Helvetica,sans-serif;color:#1e293b;margin:24px;">' +
    '<h2 style="margin:0 0 12px;font-size:18px;">Pedido de compra #' + p.id + '</h2>' +
    '<table style="border-collapse:collapse;margin-bottom:12px;"><tr>' +
      info('Data', p.data || '--') + info('Situação', STATUS_PEDIDO[p.status] || p.status) +
      info('Itens', String(p.itens.length)) + info('Valor total', moedaPedido_(total)) + info('Criado por', p.usuario || '--') +
    '</tr></table>' +
    (p.observacao ? '<p style="font-size:12px;margin:0 0 12px;white-space:pre-wrap;"><b>Observação:</b> ' + escHtmlPedido_(p.observacao) + '</p>' : '') +
    '<table style="border-collapse:collapse;width:100%;">' +
      '<thead><tr><th style="' + th + '">Item</th><th style="' + th + '">Fornecedor</th><th style="' + th + 'text-align:right;">Quantidade</th>' +
      '<th style="' + th + 'text-align:right;">Preço unitário</th><th style="' + th + 'text-align:right;">Total</th></tr></thead>' +
      '<tbody>' + linhas + '</tbody>' +
      '<tfoot><tr><td colspan="4" style="' + td + 'text-align:right;font-weight:bold;">Valor total</td><td style="' + num + 'font-weight:bold;">' + moedaPedido_(total) + '</td></tr></tfoot>' +
    '</table>' +
    '<p style="font-size:10px;color:#94a3b8;margin-top:16px;">Gestão de Equipamentos e Peças — gerado em ' + Utilities.formatDate(new Date(), 'GMT-3', 'dd/MM/yyyy HH:mm') + '</p>' +
    '</body></html>';
}

function textoPedido_(p) {
  const total = p.itens.reduce(function (s, it) { return s + (Number(it.quantidade) || 0) * (Number(it.precoUnitario) || 0); }, 0);
  return ['Pedido de compra #' + p.id, 'Data: ' + (p.data || '--') + ' | Situação: ' + (STATUS_PEDIDO[p.status] || p.status), '']
    .concat(p.itens.map(function (it) {
      return '- ' + it.nome + ' | Fornecedor: ' + (it.fornecedor || '--') + ' | Qtd: ' + qtdPedido_(it.quantidade) +
        ' | Preço: ' + (it.precoUnitario === '' ? '--' : moedaPedido_(it.precoUnitario));
    }))
    .concat(['', 'Valor total: ' + moedaPedido_(total)], p.observacao ? ['Observação: ' + p.observacao] : [])
    .join('\n');
}

/** Envia o pedido para o e-mail do usuário logado (o do cadastro; sem ele, o da conta Google). */
function enviarPedidoPorEmail(idInput) {
  const semAcesso = semPermissao_('nav-pedidos-view'); if (semAcesso) return semAcesso;
  try {
    const r = buscarPedidoDetalhado(idInput);
    if (!r.sucesso) return r;
    const u = buscarUsuarioLogado();
    const para = String(u.emailContato || u.email || '').trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(para)) return { sucesso: false, mensagem: 'Não achei um e-mail válido no seu cadastro de usuário.' };
    if (MailApp.getRemainingDailyQuota() < 1) return { sucesso: false, mensagem: 'A cota diária de envio de e-mails da sua conta acabou. Tente amanhã.' };
    MailApp.sendEmail({
      to: para, subject: 'Pedido de compra #' + r.pedido.id + ' — ' + r.pedido.data,
      body: textoPedido_(r.pedido), htmlBody: htmlPedido_(r.pedido), name: 'Gestão de Equipamentos e Peças'
    });
    return { sucesso: true, mensagem: 'Pedido enviado para ' + para + '.' };
  } catch (e) {
    return { sucesso: false, mensagem: 'Erro no servidor: ' + e.message };
  }
}

/** PDF do pedido em base64, para a tela baixar. */
function exportarPedidoPdf(idInput) {
  const semAcesso = semPermissao_('nav-pedidos-view'); if (semAcesso) return semAcesso;
  try {
    const r = buscarPedidoDetalhado(idInput);
    if (!r.sucesso) return r;
    const nome = 'Pedido-' + r.pedido.id + '.pdf';
    const pdf = Utilities.newBlob(htmlPedido_(r.pedido), 'text/html', 'pedido.html').getAs('application/pdf');
    return { sucesso: true, nome: nome, base64: Utilities.base64Encode(pdf.getBytes()) };
  } catch (e) {
    return { sucesso: false, mensagem: 'Erro no servidor: ' + e.message };
  }
}

/** HTML do pedido para a tela mandar à impressora. */
function htmlPedidoImpressao(idInput) {
  try {
    const r = buscarPedidoDetalhado(idInput);
    if (!r.sucesso) return r;
    return { sucesso: true, html: htmlPedido_(r.pedido) };
  } catch (e) {
    return { sucesso: false, mensagem: 'Erro no servidor: ' + e.message };
  }
}
