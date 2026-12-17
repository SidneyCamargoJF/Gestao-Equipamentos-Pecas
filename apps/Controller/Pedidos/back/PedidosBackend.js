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
// - Situação: em aberto ou finalizado. Um pedido em aberto pode ter data
//   agendada (quando fazer a compra), que aparece na Agenda.
// - Pedido novo vira um pedido por categoria; os itens de fornecedor interno
//   (tipo "Interno" no cadastro) ficam juntos em um pedido à parte
//   (grupoItemPedido_). O fornecedor do item é opcional.
// - Já havendo pedido em aberto com a mesma categoria e o mesmo fornecedor, a
//   tela pergunta se junta (prepararPedidoNovo / juntarAo).
// =====================================================

function garantirAbasPedidos_() {
  const r = [
    criarAbaSeNaoExistir_(pedidosTableName, CABECALHO_PEDIDOS),
    criarAbaSeNaoExistir_(pedidoItensTableName, CABECALHO_PEDIDOS_ITENS)
  ];
  garantirColunasPedidos_(SpreadsheetApp.getActiveSpreadsheet().getSheetByName(pedidosTableName));
  return r;
}

// compara nomes de fornecedor sem acento, maiúsculas nem espaços a mais
function chaveFornecedorPedido_(nome) {
  return String(nome || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim().toLowerCase();
}

/** Nomes (chaveFornecedorPedido_) dos fornecedores do tipo Interno: razão social e nome fantasia. */
function fornecedoresInternosPedido_() {
  const internos = {};
  ReadSuppliers().forEach(function (l) {
    if (String(l[supplierInternoCol - 1] || '').trim().toLowerCase() !== 'sim') return;
    [l[supplierRazaoSocialCol - 1], l[supplierNameCol - 1]].forEach(function (n) {
      const k = chaveFornecedorPedido_(n);
      if (k) internos[k] = true;
    });
  });
  return internos;
}

/** Em que pedido o item entra: { chave, nome } -- "Interno" ou a categoria da peça/material. */
function grupoItemPedido_(peca, fornecedor, internos) {
  if (internos[chaveFornecedorPedido_(fornecedor)]) return { chave: 'interno', nome: 'Interno' };
  const categoria = String((peca || {}).categoria || '').trim();
  return { chave: 'categoria:' + chaveFornecedorPedido_(categoria), nome: categoria || 'Sem categoria' };
}

/** Separa os itens por grupo: categorias em ordem alfabética, depois sem categoria e Interno. */
function agruparItensPedido_(itens, pecas, internos) {
  const grupos = {};
  itens.forEach(function (it) {
    const g = grupoItemPedido_(pecas[Number(it.pecaId)], it.fornecedor, internos);
    (grupos[g.chave] || (grupos[g.chave] = { chave: g.chave, nome: g.nome, itens: [] })).itens.push(it);
  });
  const peso = function (g) { return g.chave === 'interno' ? 2 : g.chave === 'categoria:' ? 1 : 0; };
  return Object.keys(grupos).map(function (k) { return grupos[k]; })
    .sort(function (a, b) { return peso(a) - peso(b) || a.nome.localeCompare(b.nome, 'pt-BR'); });
}

function pedidoEmAberto_(l) {
  return !String(l[pedidoDtExclusaoCol] || '').trim() && statusPedido_(l[pedidoStatusCol]) === 'aberto';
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
          saldoAtual: it.saldo, estoqueMinimo: it.minimo, unidade: it.unidade || 'UN', emPedido: it.emPedido || 0,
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
    const r = cadastrarItemSimples_({ nome: d.nome, tipo: d.tipo });
    if (!r.sucesso) return r;
    const item = { id: r.id, nome: r.nome };
    if (r.existente) return { sucesso: true, existente: true, mensagem: 'Já existe um item com esse nome: ele foi escolhido.', item: item };
    return { sucesso: true, mensagem: (tipoItemEstoque_(d.tipo || 'produto') === 'produto' ? 'Material de consumo' : 'Peça') + ' cadastrado no estoque. Complete os dados depois em Cadastros → Peças e materiais.', item: item };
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

/** Quantidade de cada peça/material nos pedidos em aberto: { pecaId: { quantidade, pedidos: [ids] } }. */
function quantidadeEmPedidosAbertos_() {
  const abertos = {};
  ReadPedidos().forEach(function (l) { if (Number(l[pedidoIdCol]) && pedidoEmAberto_(l)) abertos[Number(l[pedidoIdCol])] = true; });
  const porPeca = {};
  ReadPedidosItens().forEach(function (l) {
    const pedidoId = Number(l[pedidoItemPedidoIdCol]), pecaId = Number(l[pedidoItemPecaIdCol]);
    if (!abertos[pedidoId] || !pecaId || String(l[pedidoItemDtExclusaoCol] || '').trim()) return;
    const q = porPeca[pecaId] || (porPeca[pecaId] = { quantidade: 0, pedidos: [] });
    q.quantidade = Math.round((q.quantidade + (valorPecaPedido_(l[pedidoItemQuantidadeCol]) || 0)) * 10000) / 10000;
    if (q.pedidos.indexOf(pedidoId) === -1) q.pedidos.push(pedidoId);
  });
  return porPeca;
}

/** filtros: { texto, status ('aberto' | 'finalizado' | 'agendado'), de, ate (yyyy-MM-dd) } */
function listarPedidos(filtros) {
  try {
    const f = filtros || {};
    const texto = String(f.texto || '').trim().toLowerCase();
    const de = parseDataFlex(f.de), ate = parseDataFlex(f.ate);
    const pecas = mapaPecasPedido_();
    const todosItens = ReadPedidosItens();
    const internos = fornecedoresInternosPedido_();
    const lista = ReadPedidos()
      .filter(function (l) { return String(l[pedidoIdCol] || '').trim() !== ''; })
      .map(function (l) {
        const id = Number(l[pedidoIdCol]);
        const its = itensAtivosPedido_(id, todosItens);
        const fornecedores = [...new Set(its.map(function (i) { return String(i[pedidoItemFornecedorCol] || '').trim(); }).filter(Boolean))];
        const itens = its.map(function (i) {
          const p = pecas[Number(i[pedidoItemPecaIdCol])] || {};
          return {
            nome: p.nome || ('item ' + i[pedidoItemPecaIdCol]), descricao: [p.marca, p.modelo].filter(Boolean).join(' '),
            fornecedor: String(i[pedidoItemFornecedorCol] || ''), quantidade: valorPecaPedido_(i[pedidoItemQuantidadeCol]) || 0,
            precoUnitario: valorPecaPedido_(i[pedidoItemPrecoUnitCol])
          };
        });
        const nomes = itens.map(function (i) { return i.nome; });
        const categorias = agruparItensPedido_(its.map(function (i) {
          return { pecaId: Number(i[pedidoItemPecaIdCol]), fornecedor: i[pedidoItemFornecedorCol] };
        }), pecas, internos).map(function (g) { return g.nome; }).join(', ');
        const status = statusPedido_(l[pedidoStatusCol]);
        return {
          id: id, data: String(l[pedidoDataCol] || ''), status: status, statusTexto: STATUS_PEDIDO[status],
          dataAgendada: String(l[pedidoDtAgendadaCol] || ''), agendamentoVencido: agendamentoVencidoPedido_(l),
          observacao: String(l[pedidoObservacaoCol] || ''), usuario: String(l[pedidoUsuarioCol] || ''),
          valorTotal: valorPecaPedido_(l[pedidoValorTotalCol]) || 0,
          itens: itens, fornecedores: fornecedores.join(', '), categorias: categorias,
          desativado: String(l[pedidoDtExclusaoCol] || '').trim() !== '',
          _busca: [l[pedidoObservacaoCol], fornecedores.join(' '), categorias, nomes.join(' ')].join(' ').toLowerCase()
        };
      })
      .filter(function (p) {
        if (p.desativado && !verExcluidos_({ incluirExcluidos: f.incluirDesativados || f.incluirExcluidos })) return false;   // excluídos: só administrador
        if (f.status === 'agendado') { if (p.status !== 'aberto' || !p.dataAgendada) return false; }
        else if (f.status && p.status !== f.status) return false;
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
        id: id, data: String(l[pedidoDataCol] || ''), dataInput: dataPedidoParaInput_(l[pedidoDataCol]),
        dataAgendada: String(l[pedidoDtAgendadaCol] || ''), dataAgendadaInput: dataPedidoParaInput_(l[pedidoDtAgendadaCol]), status: statusPedido_(l[pedidoStatusCol]),
        observacao: String(l[pedidoObservacaoCol] || ''), usuario: String(l[pedidoUsuarioCol] || ''),
        valorTotal: valorPecaPedido_(l[pedidoValorTotalCol]) || 0,
        desativado: String(l[pedidoDtExclusaoCol] || '').trim() !== '', itens: itens
      }
    };
  } catch (e) {
    return { sucesso: false, mensagem: 'Erro no servidor: ' + e.message };
  }
}

// em aberto e com o dia agendado já passado
function agendamentoVencidoPedido_(l) {
  const d = parseDataFlex(l[pedidoDtAgendadaCol]);
  return !!d && pedidoEmAberto_(l) && inicioDoDia(d) < inicioDoDia(new Date());
}

/** Pedidos em aberto com data agendada no período (Agenda). */
function eventosAgendaPedidos_(inicio, fim) {
  const pedidos = ReadPedidos().filter(function (l) {
    const d = parseDataFlex(l[pedidoDtAgendadaCol]);
    return Number(l[pedidoIdCol]) && d && d >= inicio && d <= fim && pedidoEmAberto_(l);
  });
  if (!pedidos.length) return [];
  const todosItens = ReadPedidosItens();
  return pedidos.map(function (l) {
    const id = Number(l[pedidoIdCol]);
    const its = itensAtivosPedido_(id, todosItens);
    const fornecedores = [...new Set(its.map(function (i) { return String(i[pedidoItemFornecedorCol] || '').trim(); }).filter(Boolean))];
    return {
      tipo: 'pedido', data: formatarDataISOAgenda_(parseDataFlex(l[pedidoDtAgendadaCol])), id: id,
      titulo: 'Pedido nº ' + id + (fornecedores.length ? ' — ' + fornecedores.join(', ') : '') + ' (' + its.length + (its.length === 1 ? ' item)' : ' itens)')
    };
  });
}

/**
 * Antes de salvar um pedido novo: em que grupo cada item entra (categoria ou
 * Interno; cada grupo vira um pedido) e os pedidos em aberto que podem
 * recebê-lo -- os que já têm item do mesmo grupo e do mesmo fornecedor (item
 * sem fornecedor: basta o grupo).
 * itens: [{ pecaId, fornecedor }]. Retorna { grupos: [{ nome, indices }],
 * juntar: [{ grupo, fornecedor, indices, pedidos }] } (indices = posição em itens).
 */
function prepararPedidoNovo(itens) {
  const semAcesso = semPermissao_('nav-pedidos-view'); if (semAcesso) return semAcesso;
  try {
    const pecas = mapaPecasPedido_();
    const internos = fornecedoresInternosPedido_();
    const lista = (itens || []).map(function (it, i) { return { pecaId: Number(it.pecaId), fornecedor: String(it.fornecedor || '').trim(), indice: i }; });
    const indices = function (l) { return l.map(function (it) { return it.indice; }); };
    const grupos = agruparItensPedido_(lista, pecas, internos);

    const todosItens = ReadPedidosItens();
    const abertos = ReadPedidos().filter(function (l) { return Number(l[pedidoIdCol]) && pedidoEmAberto_(l); }).map(function (l) {
      const its = itensAtivosPedido_(Number(l[pedidoIdCol]), todosItens);
      const tem = {};
      its.forEach(function (i) {
        const g = grupoItemPedido_(pecas[Number(i[pedidoItemPecaIdCol])], i[pedidoItemFornecedorCol], internos).chave;
        tem[g] = true;
        tem[g + '|' + chaveFornecedorPedido_(i[pedidoItemFornecedorCol])] = true;
      });
      return { tem: tem, resumo: { id: Number(l[pedidoIdCol]), data: String(l[pedidoDataCol] || ''), dataAgendada: String(l[pedidoDtAgendadaCol] || ''), qtdItens: its.length } };
    });

    const juntar = [];
    grupos.forEach(function (g) {
      const porFornecedor = {};
      g.itens.forEach(function (it) {
        const k = chaveFornecedorPedido_(it.fornecedor);
        (porFornecedor[k] || (porFornecedor[k] = { grupo: g.nome, fornecedor: it.fornecedor, itens: [] })).itens.push(it);
      });
      Object.keys(porFornecedor).forEach(function (k) {
        const pedidos = abertos.filter(function (p) { return p.tem[k ? g.chave + '|' + k : g.chave]; }).map(function (p) { return p.resumo; });
        const f = porFornecedor[k];
        if (pedidos.length) juntar.push({ grupo: f.grupo, fornecedor: f.fornecedor, indices: indices(f.itens), pedidos: pedidos });
      });
    });
    return { sucesso: true, grupos: grupos.map(function (g) { return { nome: g.nome, indices: indices(g.itens) }; }), juntar: juntar };
  } catch (e) {
    return { sucesso: false, mensagem: 'Erro no servidor: ' + e.message };
  }
}

// ===== GRAVAÇÃO =====

/**
 * dados: { id, data, dataAgendada, observacao, itens: [{ pecaId, fornecedor,
 * quantidade, precoUnitario, observacao, juntarAo }] }
 * juntarAo (só em pedido novo): nº do pedido em aberto que recebe o item.
 * Pedido novo: grava um pedido por grupo (agruparItensPedido_); a data, o
 * agendamento e a observação se repetem em todos. Na edição não separa.
 * Retorna { sucesso, mensagem, id, ids } (ids: os pedidos criados).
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
  const agendada = d.dataAgendada ? parseDataFlex(d.dataAgendada) : null;
  if (d.dataAgendada && !agendada) return { sucesso: false, mensagem: 'Data agendada inválida.' };
  if (agendada && inicioDoDia(agendada) < inicioDoDia(data)) return { sucesso: false, mensagem: 'A data agendada não pode ser antes da data do pedido.' };
  const agendadaTexto = agendada ? Utilities.formatDate(agendada, 'GMT-3', 'dd/MM/yyyy') : '';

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
      observacao: String(it.observacao || '').trim(), juntarAo: Number(d.id) ? 0 : Number(it.juntarAo) || 0
    });
  }
  if (!itens.length) return { sucesso: false, mensagem: 'Inclua pelo menos um item no pedido.' };

  const paraJuntar = itens.filter(function (it) { return it.juntarAo; });
  if (paraJuntar.length) return juntarItensPedidos_(d, paraJuntar, itens.filter(function (it) { return !it.juntarAo; }), observacao, agendadaTexto);

  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const abaPedidos = ss.getSheetByName(pedidosTableName);
  const abaItens = ss.getSheetByName(pedidoItensTableName);
  const hoje = hojePedido_();
  const dataTexto = Utilities.formatDate(data, 'GMT-3', 'dd/MM/yyyy');
  const pedidoId = Number(d.id) || 0;

  if (!pedidoId) {
    const usuario = nomeUsuarioLogado();
    const criados = agruparItensPedido_(itens, pecas, fornecedoresInternosPedido_()).map(function (g) {
      const pos = proximoIdTabela(abaPedidos, firstLinePedidos);
      abaPedidos.getRange(pos.proximaLinha, 1, 1, numColumnsPedidos).setValues([[
        pos.novoId, dataTexto, 'aberto', observacao, usuario, totalItensPedido_(g.itens), hoje, '', '', agendadaTexto
      ]]);
      incluirItensPedido_(abaItens, pos.novoId, g.itens);
      return { id: pos.novoId, texto: 'nº ' + pos.novoId + ' — ' + g.nome + ' (' + g.itens.length + (g.itens.length === 1 ? ' item)' : ' itens)') };
    });
    return {
      sucesso: true, id: criados[0].id, ids: criados.map(function (c) { return c.id; }),
      mensagem: criados.length === 1 ? 'Pedido criado com sucesso!'
        : 'Foram criados ' + criados.length + ' pedidos, separados por categoria:\n' + criados.map(function (c) { return '• ' + c.texto; }).join('\n')
    };
  }

  const pedidos = ReadPedidos();
  const idx = pedidos.findIndex(function (l) { return Number(l[pedidoIdCol]) === pedidoId; });
  if (idx === -1) return { sucesso: false, mensagem: 'Pedido não encontrado.' };
  const linha = idx + firstLinePedidos;
  // o status (Finalizado) só muda pelo check da consulta
  abaPedidos.getRange(linha, pedidoDataCol + 1).setValue(dataTexto);
  abaPedidos.getRange(linha, pedidoObservacaoCol + 1).setValue(observacao);
  abaPedidos.getRange(linha, pedidoValorTotalCol + 1).setValue(totalItensPedido_(itens));
  abaPedidos.getRange(linha, pedidoDtAlteracaoCol + 1).setValue(hoje);
  abaPedidos.getRange(linha, pedidoDtAgendadaCol + 1).setValue(agendadaTexto);

  // itens: os anteriores saem (exclusão lógica) e entram os atuais
  const todosItens = ReadPedidosItens();
  todosItens.forEach(function (l, i) {
    if (Number(l[pedidoItemPedidoIdCol]) === pedidoId && !String(l[pedidoItemDtExclusaoCol] || '').trim()) {
      abaItens.getRange(i + firstLinePedidoItens, pedidoItemDtExclusaoCol + 1).setValue(hoje);
    }
  });
  incluirItensPedido_(abaItens, pedidoId, itens);

  return { sucesso: true, mensagem: 'Pedido atualizado com sucesso!', id: pedidoId, ids: [pedidoId] };
}

function totalItensPedido_(itens) {
  return Math.round(itens.reduce(function (s, it) { return s + (Number(it.precoUnitario) || 0) * (Number(it.quantidade) || 0); }, 0) * 100) / 100;
}

function incluirItensPedido_(abaItens, pedidoId, itens) {
  if (!itens.length) return;
  const pos = proximoIdTabela(abaItens, firstLinePedidoItens);
  abaItens.getRange(pos.proximaLinha, 1, itens.length, numColumnsPedidoItens).setValues(itens.map(function (it, k) {
    return [pos.novoId + k, pedidoId, it.pecaId, it.fornecedor, it.quantidade, it.precoUnitario,
      it.saldoNoMomento, it.estoqueMinimoNoMomento, it.observacao, ''];
  }));
}

/**
 * Acrescenta itens a um pedido que já existe e devolve o novo valor total.
 * Mesmo item do mesmo fornecedor soma a quantidade; o preço só muda com
 * trocarPreco ou se ainda não havia um. todosItens: ReadPedidosItens().
 */
function somarItensNoPedido_(abaItens, todosItens, id, itens, trocarPreco) {
  const chave = function (pecaId, fornecedor) { return Number(pecaId) + '|' + chaveFornecedorPedido_(fornecedor); };
  const novos = [];
  const mudou = {};   // índices de todosItens a regravar
  itens.forEach(function (it) {
    const k = chave(it.pecaId, it.fornecedor);
    const i = todosItens.findIndex(function (l) {
      return Number(l[pedidoItemPedidoIdCol]) === id && !String(l[pedidoItemDtExclusaoCol] || '').trim() && chave(l[pedidoItemPecaIdCol], l[pedidoItemFornecedorCol]) === k;
    });
    if (i !== -1) {
      const l = todosItens[i];
      l[pedidoItemQuantidadeCol] = Math.round(((valorPecaPedido_(l[pedidoItemQuantidadeCol]) || 0) + it.quantidade) * 10000) / 10000;
      if (it.precoUnitario !== '' && (trocarPreco || valorPecaPedido_(l[pedidoItemPrecoUnitCol]) === '')) l[pedidoItemPrecoUnitCol] = it.precoUnitario;
      mudou[i] = true;
      return;
    }
    const n = novos.find(function (x) { return chave(x.pecaId, x.fornecedor) === k; });
    if (!n) { novos.push(Object.assign({}, it)); return; }
    n.quantidade = Math.round((n.quantidade + it.quantidade) * 10000) / 10000;
    if (it.precoUnitario !== '' && (trocarPreco || n.precoUnitario === '')) n.precoUnitario = it.precoUnitario;
  });
  Object.keys(mudou).forEach(function (i) {
    const linha = Number(i) + firstLinePedidoItens;
    abaItens.getRange(linha, pedidoItemQuantidadeCol + 1).setValue(todosItens[i][pedidoItemQuantidadeCol]);
    abaItens.getRange(linha, pedidoItemPrecoUnitCol + 1).setValue(valorPecaPedido_(todosItens[i][pedidoItemPrecoUnitCol]));
  });
  incluirItensPedido_(abaItens, id, novos);
  const atuais = itensAtivosPedido_(id, todosItens).map(function (l) {
    return { quantidade: valorPecaPedido_(l[pedidoItemQuantidadeCol]), precoUnitario: valorPecaPedido_(l[pedidoItemPrecoUnitCol]) };
  });
  return totalItensPedido_(atuais.concat(novos));
}

/**
 * Botão "Unir selecionados" da consulta: os itens dos outros pedidos passam
 * para o destino, e os outros são excluídos (exclusão lógica, com a
 * observação "Unido ao pedido nº X"; os itens deles ficam guardados).
 */
function unirPedidos(idsInput, destinoInput) {
  const semAcesso = semPermissao_('nav-pedidos-view'); if (semAcesso) return semAcesso;
  try {
    return executarComLock(function () {
      garantirAbasPedidos_();
      const destino = Number(destinoInput);
      const ids = [...new Set((idsInput || []).map(Number))].filter(Boolean);
      if (ids.length < 2 || ids.indexOf(destino) === -1) return { sucesso: false, mensagem: 'Selecione pelo menos dois pedidos e escolha qual deles fica.' };
      const pedidos = ReadPedidos();
      const linhaDe = {};
      for (let k = 0; k < ids.length; k++) {
        const i = pedidos.findIndex(function (l) { return Number(l[pedidoIdCol]) === ids[k]; });
        if (i === -1 || !pedidoEmAberto_(pedidos[i])) return { sucesso: false, mensagem: 'O pedido nº ' + ids[k] + ' não está mais em aberto. Consulte de novo.' };
        linhaDe[ids[k]] = i;
      }
      const ss = SpreadsheetApp.getActiveSpreadsheet();
      const abaPedidos = ss.getSheetByName(pedidosTableName);
      const abaItens = ss.getSheetByName(pedidoItensTableName);
      const todosItens = ReadPedidosItens();
      const outros = ids.filter(function (id) { return id !== destino; }).sort(function (a, b) { return a - b; });
      const itens = [];
      outros.forEach(function (id) {
        itensAtivosPedido_(id, todosItens).forEach(function (l) {
          itens.push({
            pecaId: Number(l[pedidoItemPecaIdCol]), fornecedor: String(l[pedidoItemFornecedorCol] || '').trim(),
            quantidade: valorPecaPedido_(l[pedidoItemQuantidadeCol]) || 0, precoUnitario: valorPecaPedido_(l[pedidoItemPrecoUnitCol]),
            saldoNoMomento: valorPecaPedido_(l[pedidoItemSaldoMomentoCol]), estoqueMinimoNoMomento: valorPecaPedido_(l[pedidoItemMinimoMomentoCol]),
            observacao: String(l[pedidoItemObservacaoCol] || '')
          });
        });
      });

      const hoje = hojePedido_();
      const lDest = pedidos[linhaDe[destino]];
      const linhaDest = linhaDe[destino] + firstLinePedidos;
      const total = somarItensNoPedido_(abaItens, todosItens, destino, itens, false);
      abaPedidos.getRange(linhaDest, pedidoValorTotalCol + 1).setValue(total);
      abaPedidos.getRange(linhaDest, pedidoDtAlteracaoCol + 1).setValue(hoje);
      // observações diferentes se somam; sem data agendada, vale a mais próxima dos outros
      const obs = [];
      [destino].concat(outros).forEach(function (id) {
        const t = String(pedidos[linhaDe[id]][pedidoObservacaoCol] || '').trim();
        if (t && obs.indexOf(t) === -1) obs.push(t);
      });
      abaPedidos.getRange(linhaDest, pedidoObservacaoCol + 1).setValue(obs.join('\n'));
      if (!parseDataFlex(lDest[pedidoDtAgendadaCol])) {
        const datas = outros.map(function (id) { return parseDataFlex(pedidos[linhaDe[id]][pedidoDtAgendadaCol]); }).filter(Boolean).sort(function (a, b) { return a - b; });
        if (datas.length) abaPedidos.getRange(linhaDest, pedidoDtAgendadaCol + 1).setValue(Utilities.formatDate(datas[0], 'GMT-3', 'dd/MM/yyyy'));
      }
      outros.forEach(function (id) {
        const linha = linhaDe[id] + firstLinePedidos;
        const t = String(pedidos[linhaDe[id]][pedidoObservacaoCol] || '').trim();
        abaPedidos.getRange(linha, pedidoObservacaoCol + 1).setValue((t ? t + '\n' : '') + 'Unido ao pedido nº ' + destino + ' em ' + hoje + '.');
        abaPedidos.getRange(linha, pedidoDtExclusaoCol + 1).setValue(hoje);
      });
      return { sucesso: true, id: destino, mensagem: (outros.length === 1 ? 'O pedido nº ' + outros[0] + ' foi unido' : 'Os pedidos nº ' + outros.join(', ') + ' foram unidos') + ' ao pedido nº ' + destino + '.' };
    });
  } catch (e) {
    return { sucesso: false, mensagem: 'Erro no servidor: ' + e.message };
  }
}

/**
 * Pedido novo com itens que vão para pedidos em aberto do mesmo fornecedor:
 * item repetido soma a quantidade (o preço informado agora substitui o
 * anterior) e os demais itens (restantes) viram pedido novo. Sem
 * restantes, a observação e a data agendada (se o pedido não tiver uma)
 * passam para os pedidos que receberam os itens.
 */
function juntarItensPedidos_(d, paraJuntar, restantes, observacao, agendadaTexto) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const abaPedidos = ss.getSheetByName(pedidosTableName);
  const abaItens = ss.getSheetByName(pedidoItensTableName);
  const pedidos = ReadPedidos();
  const todosItens = ReadPedidosItens();
  const ids = [...new Set(paraJuntar.map(function (it) { return it.juntarAo; }))];
  for (let k = 0; k < ids.length; k++) {
    const l = pedidos.find(function (x) { return Number(x[pedidoIdCol]) === ids[k]; });
    if (!l || !pedidoEmAberto_(l)) return { sucesso: false, mensagem: 'O pedido nº ' + ids[k] + ' não está mais em aberto. Salve de novo para escolher outro.' };
  }

  // o pedido novo primeiro: se ele falhar, nada foi juntado ainda
  let idNovo = 0, idsNovos = [];
  if (restantes.length) {
    const r = salvarPedido_({ data: d.data, dataAgendada: d.dataAgendada, observacao: observacao, itens: restantes });
    if (!r.sucesso) return r;
    idNovo = r.id;
    idsNovos = r.ids;
  }

  const partes = ids.map(function (id) {
    const idx = pedidos.findIndex(function (x) { return Number(x[pedidoIdCol]) === id; });
    const linha = idx + firstLinePedidos;
    const daqui = paraJuntar.filter(function (it) { return it.juntarAo === id; });
    abaPedidos.getRange(linha, pedidoValorTotalCol + 1).setValue(somarItensNoPedido_(abaItens, todosItens, id, daqui, true));
    abaPedidos.getRange(linha, pedidoDtAlteracaoCol + 1).setValue(hojePedido_());
    if (!idNovo) {
      const obsAtual = String(pedidos[idx][pedidoObservacaoCol] || '').trim();
      if (observacao && observacao !== obsAtual) abaPedidos.getRange(linha, pedidoObservacaoCol + 1).setValue(obsAtual ? obsAtual + '\n' + observacao : observacao);
      if (agendadaTexto && !String(pedidos[idx][pedidoDtAgendadaCol] || '').trim()) abaPedidos.getRange(linha, pedidoDtAgendadaCol + 1).setValue(agendadaTexto);
    }
    return daqui.length + (daqui.length === 1 ? ' item incluído' : ' itens incluídos') + ' no pedido nº ' + id + '.';
  });
  if (idsNovos.length === 1) partes.push('Pedido nº ' + idNovo + ' criado com os demais itens.');
  if (idsNovos.length > 1) partes.push('Pedidos nº ' + idsNovos.join(', ') + ' criados com os demais itens, separados por categoria.');
  return { sucesso: true, mensagem: partes.join(' '), id: idNovo || ids[0], juntados: ids };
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
      info('Data', p.data || '--') + (p.dataAgendada ? info('Agendado para', p.dataAgendada) : '') + info('Situação', STATUS_PEDIDO[p.status] || p.status) +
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
  return ['Pedido de compra #' + p.id, 'Data: ' + (p.data || '--') + (p.dataAgendada ? ' | Agendado para: ' + p.dataAgendada : '') + ' | Situação: ' + (STATUS_PEDIDO[p.status] || p.status), '']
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
