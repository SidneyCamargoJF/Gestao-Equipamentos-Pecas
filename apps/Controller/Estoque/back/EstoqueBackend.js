// =====================================================
// ESTOQUE -- saldo por peça/material e movimentações
// - Entradas das notas fiscais (Compras): cada item relacionado ao cadastro
//   entra com a quantidade da nota; alterar/desativar a nota refaz as
//   entradas dela (sincronizarEntradasNota_).
// - Entradas sem nota (compra externa, recebido de outra seção ou outra
//   origem: devolução, doação...), saídas (para um chamado, um equipamento ou
//   outro destino) e ajustes de inventário (contagem), com estorno.
// - Saída não deixa o saldo negativo. Estoque mínimo, quantidade ideal e
//   unidade por item: o mínimo avisa; o ideal é até onde o pedido repõe.
// =====================================================

const TIPOS_MOV_ESTOQUE = { entrada: 'Entrada', saida: 'Saída', ajuste: 'Ajuste de inventário' };
const ORIGENS_MOV_ESTOQUE = { nota_fiscal: 'Nota fiscal', compra: 'Compra externa', secao: 'Recebido de outra seção', manual: 'Manual', chamado: 'Chamado', equipamento: 'Equipamento' };

function garantirAbasEstoque_() {
  const r = [
    criarAbaSeNaoExistir_(estoqueMovTableName, CABECALHO_ESTOQUE_MOV),
    criarAbaSeNaoExistir_(estoqueParamTableName, CABECALHO_ESTOQUE_PARAM)
  ];
  garantirColunasEstoqueMov_(SpreadsheetApp.getActiveSpreadsheet().getSheetByName(estoqueMovTableName));
  garantirColunasEstoqueParam_(SpreadsheetApp.getActiveSpreadsheet().getSheetByName(estoqueParamTableName));
  return r;
}

function hojeEstoque_() { return Utilities.formatDate(new Date(), 'GMT-3', 'dd/MM/yyyy'); }

// quantidade com até 4 casas (aceita "1,5")
function qtdEstoque_(v) {
  if (v === '' || v === null || v === undefined) return NaN;
  const n = typeof v === 'number' ? v : Number(String(v).trim().replace(/\./g, function (m, i, s) { return /,/.test(s) ? '' : m; }).replace(',', '.'));
  return isFinite(n) ? Math.round(n * 10000) / 10000 : NaN;
}

function movimentosAtivos_() {
  return ReadEstoqueMovimentos().filter(function (l) {
    return String(l[movIdCol] || '').trim() !== '' && !String(l[movDtExclusaoCol] || '').trim();
  });
}

// quantidade com sinal: saída negativa
function efeitoMov_(l) {
  const q = Number(l[movQuantidadeCol]) || 0;
  return String(l[movTipoCol]) === 'saida' ? -Math.abs(q) : (String(l[movTipoCol]) === 'entrada' ? Math.abs(q) : q);
}

/** { pecaId: { saldo, ultimaData, ultimaTs } } */
function saldosEstoque_(movs) {
  const mapa = {};
  (movs || movimentosAtivos_()).forEach(function (l) {
    const id = Number(l[movPecaIdCol]);
    if (!mapa[id]) mapa[id] = { saldo: 0, ultimaData: '', ultimaTs: 0 };
    mapa[id].saldo = Math.round((mapa[id].saldo + efeitoMov_(l)) * 10000) / 10000;
    const d = parseDataFlex(l[movDataCol]);
    if (d && d.getTime() >= mapa[id].ultimaTs) { mapa[id].ultimaTs = d.getTime(); mapa[id].ultimaData = String(l[movDataCol]); }
  });
  return mapa;
}

function numeroIdealEstoque_(v) {
  const n = qtdEstoque_(v);
  return isNaN(n) ? '' : n;
}

/** Até onde o pedido repõe o item: a quantidade ideal ou, sem ela, o mínimo ('' = nenhum dos dois). */
function quantidadeAlvoEstoque_(minimo, ideal) {
  return ideal !== '' && ideal !== undefined ? ideal : minimo;
}

function parametrosEstoque_() {
  const mapa = {};
  ReadEstoqueParametros().forEach(function (l, i) {
    mapa[Number(l[paramPecaIdCol])] = {
      linha: i + firstLineEstoqueParam,
      minimo: l[paramMinimoCol] === '' ? '' : Number(l[paramMinimoCol]),
      ideal: numeroIdealEstoque_(l[paramIdealCol]),
      unidade: String(l[paramUnidadeCol] || '')
    };
  });
  return mapa;
}

// 'zerado' e 'abaixo' (igual ou abaixo do mínimo) são críticos (vermelho);
// 'alerta' é só aviso -- até 5 unidades acima do mínimo, "vai acabar" (amarelo).
function situacaoEstoque_(saldo, minimo) {
  if (saldo <= 0) return 'zerado';
  if (minimo !== '' && minimo !== undefined) {
    const m = Number(minimo);
    if (saldo <= m) return 'abaixo';
    if (saldo <= m + 5) return 'alerta';
  }
  return 'ok';
}

// ===== CONSULTA DO SALDO =====

/**
 * filtros: { texto, tipo ('peca'|'produto'), situacao ('com_saldo' |
 * 'abaixo' | 'zerado' | 'movimentados' | '' todos) }
 */
function listarEstoque(filtros) {
  try {
    const f = filtros || {};
    const texto = String(f.texto || '').trim().toLowerCase();
    const saldos = saldosEstoque_();
    const params = parametrosEstoque_();
    const emPedidos = quantidadeEmPedidosAbertos_();
    const lista = ReadParts()
      .filter(function (l) { return String(l[partsIdCol] || '').trim() !== '' && !String(l[partsDtExclusaoCol] || '').trim(); })
      .map(function (l) {
        const id = Number(l[partsIdCol]);
        const s = saldos[id] || { saldo: 0, ultimaData: '' };
        const p = params[id] || { minimo: '', ideal: '', unidade: '' };
        return {
          id: id, nome: String(l[partsNameCol] || ''), tipo: tipoItemEstoque_(l[partsTipoCol]), marca: String(l[partsBrandCol] || ''),
          modelo: String(l[partsModelCol] || ''), numeroSerie: String(l[partsNSCol] || ''), localizacao: String(l[partsLocalCol] || ''),
          categoria: String(l[partsCategoriaCol] || ''),
          saldo: s.saldo, ultimaMovimentacao: s.ultimaData, movimentado: !!saldos[id],
          minimo: p.minimo, ideal: p.ideal, unidade: p.unidade || 'UN', situacao: situacaoEstoque_(s.saldo, p.minimo),
          emPedido: emPedidos[id] ? emPedidos[id].quantidade : 0, pedidosAbertos: emPedidos[id] ? emPedidos[id].pedidos : []
        };
      })
      .filter(function (it) {
        if (f.tipo && it.tipo !== f.tipo) return false;
        if (f.situacao === 'com_saldo' && it.saldo <= 0) return false;
        if (f.situacao === 'abaixo' && it.situacao !== 'abaixo') return false;
        if (f.situacao === 'zerado' && !(it.situacao === 'zerado' && (it.movimentado || it.minimo !== ''))) return false;
        if (f.situacao === 'alerta' && it.situacao !== 'alerta') return false;
        if (f.situacao === 'movimentados' && !it.movimentado) return false;
        if (texto && [it.nome, it.marca, it.modelo, it.numeroSerie, it.localizacao].join(' ').toLowerCase().indexOf(texto) === -1) return false;
        return true;
      })
      .sort(function (a, b) {
        // críticos (zerado/abaixo) no topo, depois alerta, depois ok, depois sem controle nenhum
        const peso = { zerado: 0, abaixo: 0, alerta: 1, ok: 2 };
        const pa = a.movimentado || a.minimo !== '' ? peso[a.situacao] : 3, pb = b.movimentado || b.minimo !== '' ? peso[b.situacao] : 3;
        return (pa - pb) || a.nome.localeCompare(b.nome, 'pt-BR');
      });
    const controlados = lista.filter(function (i) { return i.movimentado || i.minimo !== ''; });
    return {
      sucesso: true, itens: lista,
      resumo: {
        comSaldo: lista.filter(function (i) { return i.saldo > 0; }).length,
        abaixo: lista.filter(function (i) { return i.situacao === 'abaixo'; }).length,
        zerados: controlados.filter(function (i) { return i.situacao === 'zerado'; }).length,
        alerta: lista.filter(function (i) { return i.situacao === 'alerta'; }).length
      }
    };
  } catch (e) {
    return { sucesso: false, mensagem: 'Erro no servidor: ' + e.message, itens: [] };
  }
}

/** Movimentações. filtros: { pecaId, tipo, origem, de, ate, texto, incluirEstornados } */
function listarMovimentosEstoque(filtros) {
  try {
    const f = filtros || {};
    const de = parseDataFlex(f.de), ate = parseDataFlex(f.ate);
    const texto = String(f.texto || '').trim().toLowerCase();
    const pecas = {};
    ReadParts().forEach(function (l) { pecas[Number(l[partsIdCol])] = String(l[partsNameCol] || ''); });
    const params = parametrosEstoque_();
    const lista = ReadEstoqueMovimentos()
      .filter(function (l) { return String(l[movIdCol] || '').trim() !== ''; })
      .map(function (l) {
        const pecaId = Number(l[movPecaIdCol]);
        return {
          id: Number(l[movIdCol]), pecaId: pecaId, item: pecas[pecaId] || ('item ' + pecaId), tipo: String(l[movTipoCol]),
          tipoTexto: TIPOS_MOV_ESTOQUE[String(l[movTipoCol])] || String(l[movTipoCol]),
          quantidade: Number(l[movQuantidadeCol]) || 0, efeito: efeitoMov_(l), data: String(l[movDataCol] || ''),
          origem: String(l[movOrigemCol] || ''), origemTexto: ORIGENS_MOV_ESTOQUE[String(l[movOrigemCol])] || '',
          origemId: l[movOrigemIdCol], documento: String(l[movDocumentoCol] || ''), valorUnitario: l[movValorUnitCol],
          observacao: String(l[movObservacaoCol] || ''), usuario: String(l[movUsuarioCol] || ''),
          unidade: (params[pecaId] && params[pecaId].unidade) || 'UN',
          estornado: String(l[movDtExclusaoCol] || '').trim() !== '',
          podeEstornar: String(l[movOrigemCol]) !== 'nota_fiscal' && !String(l[movDtExclusaoCol] || '').trim(),
          // para preencher a edição
          chamadoId: String(l[movOrigemCol]) === 'chamado' ? Number(l[movOrigemIdCol]) || '' : '',
          fornecedor: String(l[movFornecedorCol] || ''), lotacao: String(l[movLotacaoCol] || ''), setor: String(l[movSetorCol] || ''),
          patrimonio: (String(l[movDocumentoCol] || '').match(/Patrimônio (.+)$/) || [])[1] || ''
        };
      })
      .filter(function (m) {
        if (m.estornado && !(f.incluirEstornados && verExcluidos_({ incluirExcluidos: true }))) return false;   // excluídas: só administrador
        if (f.pecaId && m.pecaId !== Number(f.pecaId)) return false;
        if (f.tipo && m.tipo !== f.tipo) return false;
        if (f.origem && m.origem !== f.origem) return false;
        const d = parseDataFlex(m.data);
        if (de && (!d || d < de)) return false;
        if (ate && (!d || d > ate)) return false;
        if (texto && [m.item, m.documento, m.observacao, m.usuario].join(' ').toLowerCase().indexOf(texto) === -1) return false;
        return true;
      })
      .sort(function (a, b) {
        const da = parseDataFlex(a.data), db = parseDataFlex(b.data);
        return ((db ? db.getTime() : 0) - (da ? da.getTime() : 0)) || b.id - a.id;
      });
    return { sucesso: true, movimentos: lista };
  } catch (e) {
    return { sucesso: false, mensagem: 'Erro no servidor: ' + e.message, movimentos: [] };
  }
}

// ===== MOVIMENTAÇÃO MANUAL =====

function gravarMovimento_(pecaId, tipo, quantidade, data, origem, origemId, documento, valorUnitario, observacao, procedencia) {
  const p = procedencia || {};   // entrada: { fornecedor, lotacao, setor }
  const aba = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(estoqueMovTableName);
  const pos = proximoIdTabela(aba, firstLineEstoqueMov);
  aba.getRange(pos.proximaLinha, 1, 1, numColumnsEstoqueMov).setValues([[
    pos.novoId, Number(pecaId), tipo, quantidade, data, origem, origemId === undefined ? '' : origemId, documento || '',
    valorUnitario === undefined ? '' : valorUnitario, observacao || '', nomeUsuarioLogado(), hojeEstoque_(), '',
    p.fornecedor || '', p.lotacao || '', p.setor || ''
  ]]);
  return pos.novoId;
}

/**
 * Valida os dados de uma movimentação manual e monta o que gravar.
 * saldoBase: saldo do item SEM esta movimentação (na edição, o saldo atual
 * menos o efeito da original). Devolve { erro } ou { pecaId, nome, tipo,
 * quantidade, data, origem, origemId, documento, valorUnitario,
 * observacao, fornecedor, lotacao, setor, chamadoId, patrimonio, saldoFinal }.
 */
function montarMovimentoManual_(d, saldoBase) {
  const tipo = String(d.tipo || '');
  if (!TIPOS_MOV_ESTOQUE[tipo]) return { erro: 'Escolha o tipo da movimentação.' };
  const pecaId = Number(d.pecaId);
  const peca = ReadParts().find(function (l) { return Number(l[partsIdCol]) === pecaId; });
  if (!peca) return { erro: 'Escolha a peça/material.' };
  if (String(peca[partsDtExclusaoCol] || '').trim()) return { erro: 'Este item está desativado.' };
  const dt = d.data ? parseDataFlex(d.data) : new Date();
  if (!dt) return { erro: 'Data inválida.' };
  const data = Utilities.formatDate(dt, 'GMT-3', 'dd/MM/yyyy');
  const observacao = String(d.observacao || '').trim();
  const nome = String(peca[partsNameCol] || '');
  const r = function (n) { return Math.round(n * 10000) / 10000; };
  const base = { pecaId: pecaId, nome: nome, tipo: tipo, data: data, observacao: observacao, origem: 'manual', origemId: '', valorUnitario: '', chamadoId: 0, patrimonio: '',
    fornecedor: '', lotacao: '', setor: '' };

  if (tipo === 'ajuste') {
    const contado = qtdEstoque_(d.novaQuantidade);
    if (isNaN(contado) || contado < 0) return { erro: 'Informe a quantidade contada (zero ou mais).' };
    if (!observacao) return { erro: 'Informe o motivo do ajuste.' };
    const diferenca = r(contado - saldoBase);
    if (diferenca === 0) return { erro: 'A quantidade contada é igual ao saldo (' + saldoBase + '). Nada a ajustar.' };
    return Object.assign(base, { quantidade: diferenca, documento: 'Inventário', saldoFinal: contado, saldoAntes: saldoBase });
  }

  const qtd = qtdEstoque_(d.quantidade);
  if (isNaN(qtd) || qtd <= 0) return { erro: 'Informe uma quantidade maior que zero.' };

  if (tipo === 'entrada') {
    // de onde veio: compra externa (fornecedor), outra seção (lotação/setor) ou outra origem (texto)
    const origemEntrada = String(d.origemEntrada || 'manual');
    const proc = { origem: 'manual', documento: 'Entrada manual' };
    if (origemEntrada === 'compra') {
      const fornecedor = String(d.fornecedor || '').trim();
      if (!fornecedor) return { erro: 'Informe o fornecedor da compra externa.' };
      Object.assign(proc, { origem: 'compra', documento: 'Compra externa — ' + fornecedor, fornecedor: fornecedor });
    } else if (origemEntrada === 'secao') {
      const lotacao = String(d.lotacao || '').trim(), setor = String(d.setor || '').trim();
      if (!lotacao) return { erro: 'Informe a lotação de onde o material veio.' };
      Object.assign(proc, { origem: 'secao', documento: 'Recebido de ' + lotacao + (setor ? ' / ' + setor : ''), lotacao: lotacao, setor: setor });
    } else if (origemEntrada !== 'manual') {
      return { erro: 'Origem da entrada inválida.' };
    } else if (!observacao) {
      return { erro: 'Informe de onde veio a entrada (as compras com nota entram por Compras > Notas fiscais).' };
    }
    const valor = d.valorUnitario === '' || d.valorUnitario === undefined ? '' : qtdEstoque_(d.valorUnitario);
    return Object.assign(base, proc, { quantidade: qtd, valorUnitario: isNaN(valor) ? '' : valor, saldoFinal: r(saldoBase + qtd) });
  }

  // saída: destino (chamado, equipamento ou observação) e saldo suficiente
  if (qtd > saldoBase) return { erro: 'Saldo insuficiente de ' + nome + ': há ' + saldoBase + ' e a saída é de ' + qtd + '.' };
  let origem = 'manual', origemId = '', documento = '';
  const chamadoId = Number(d.chamadoId) || 0;
  const patrimonio = String(d.patrimonio || '').trim();
  if (chamadoId) {
    if (!ReadTickets().some(function (l) { return Number(l[0]) === chamadoId; })) return { erro: 'Chamado nº ' + chamadoId + ' não encontrado.' };
    origem = 'chamado'; origemId = chamadoId; documento = 'Chamado #' + chamadoId;
  }
  if (patrimonio) {
    const eq = ReadEquipments().find(function (e) { return String(e[5] || '').trim().toLowerCase() === patrimonio.toLowerCase(); });
    if (!eq) return { erro: 'Patrimônio ' + patrimonio + ' não encontrado no cadastro de equipamentos.' };
    documento = (documento ? documento + ' · ' : '') + 'Patrimônio ' + patrimonio;
    if (!chamadoId) { origem = 'equipamento'; origemId = Number(eq[0]); }
  }
  if (!chamadoId && !patrimonio && !observacao) return { erro: 'Informe o destino da saída: chamado, patrimônio do equipamento ou observação.' };
  return Object.assign(base, { quantidade: qtd, origem: origem, origemId: origemId, documento: documento || 'Saída manual',
    chamadoId: chamadoId, patrimonio: patrimonio, saldoFinal: r(saldoBase - qtd) });
}

/**
 * dados: { tipo ('entrada'|'saida'|'ajuste'), pecaId, quantidade (entrada/
 * saída), novaQuantidade (ajuste: o que foi contado), data, valorUnitario,
 * chamadoId, patrimonio, observacao, origemEntrada ('compra' com fornecedor |
 * 'secao' com lotacao e setor | 'manual' com observacao) }
 */
function registrarMovimentoEstoque(dados) {
  const semAcesso = semPermissao_(['nav-estoque-view', 'nav-estoque-movimentos-view']); if (semAcesso) return semAcesso;
  return registrarMovimentoEstoque_(dados);
}

/** Sem checar o menu: a baixa rápida (registrarBaixaRapida) já checa o dela. */
function registrarMovimentoEstoque_(dados) {
  try {
    return executarComLock(function () {
      garantirAbasEstoque_();
      const d = dados || {};
      const saldo = (saldosEstoque_()[Number(d.pecaId)] || { saldo: 0 }).saldo;
      const m = montarMovimentoManual_(d, saldo);
      if (m.erro) return { sucesso: false, mensagem: m.erro };
      gravarMovimento_(m.pecaId, m.tipo, m.quantidade, m.data, m.origem, m.origemId, m.documento, m.valorUnitario, m.observacao, m);
      if (m.tipo === 'saida' && m.chamadoId) {
        adicionarHistoricoSistema_(m.chamadoId, 'Saída de estoque: ' + m.quantidade + ' × ' + m.nome + (m.patrimonio ? ' (patrimônio ' + m.patrimonio + ')' : '') + (m.observacao ? '. ' + m.observacao : ''));
      }
      const msg = m.tipo === 'ajuste' ? 'Ajuste salvo: ' + m.nome + ' passou de ' + m.saldoAntes + ' para ' + m.saldoFinal + '.'
        : (m.tipo === 'entrada' ? 'Entrada salva: ' : 'Saída salva: ') + m.quantidade + ' × ' + m.nome + '. Saldo: ' + m.saldoFinal + '.';
      return { sucesso: true, mensagem: msg, saldo: m.saldoFinal };
    });
  } catch (e) {
    return { sucesso: false, mensagem: 'Erro no servidor: ' + e.message };
  }
}

/**
 * Edição de uma movimentação manual (não vale para as de nota fiscal nem
 * para as excluídas). O tipo não muda. Valida de novo com o saldo sem a
 * própria movimentação e não deixa nenhum saldo negativo.
 */
function alterarMovimentoEstoque(idInput, dados) {
  const semAcesso = semPermissao_(['nav-estoque-view', 'nav-estoque-movimentos-view']); if (semAcesso) return semAcesso;
  try {
    return executarComLock(function () {
      garantirAbasEstoque_();
      const id = Number(idInput);
      const aba = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(estoqueMovTableName);
      const movs = ReadEstoqueMovimentos();
      const idx = aba ? movs.findIndex(function (l) { return Number(l[movIdCol]) === id; }) : -1;
      if (idx === -1) return { sucesso: false, mensagem: 'Movimentação não encontrada.' };
      const orig = movs[idx];
      if (String(orig[movDtExclusaoCol] || '').trim()) return { sucesso: false, mensagem: 'Esta movimentação foi excluída.' };
      if (String(orig[movOrigemCol]) === 'nota_fiscal') return { sucesso: false, mensagem: 'Entrada de nota fiscal: altere a nota em Compras > Notas fiscais.' };
      const d = Object.assign({}, dados || {}, { tipo: String(orig[movTipoCol]) });   // o tipo não muda
      const saldos = saldosEstoque_();
      const pecaOrig = Number(orig[movPecaIdCol]), pecaNova = Number(d.pecaId);
      const efeitoOrig = efeitoMov_(orig);
      const saldoNova = (saldos[pecaNova] || { saldo: 0 }).saldo - (pecaNova === pecaOrig ? efeitoOrig : 0);
      const m = montarMovimentoManual_(d, Math.round(saldoNova * 10000) / 10000);
      if (m.erro) return { sucesso: false, mensagem: m.erro };
      if (m.saldoFinal < 0) return { sucesso: false, mensagem: 'A alteração deixaria o saldo de ' + m.nome + ' negativo (' + m.saldoFinal + ').' };
      if (pecaNova !== pecaOrig) {
        const restante = Math.round(((saldos[pecaOrig] || { saldo: 0 }).saldo - efeitoOrig) * 10000) / 10000;
        if (restante < 0) return { sucesso: false, mensagem: 'Trocar o item deixaria o saldo do item anterior negativo (' + restante + ').' };
      }
      const linha = idx + firstLineEstoqueMov;
      // PECA_ID .. OBSERVACAO; mantém ID, usuário e data de cadastro
      aba.getRange(linha, movPecaIdCol + 1, 1, movObservacaoCol - movPecaIdCol + 1).setValues([[
        m.pecaId, m.tipo, m.quantidade, m.data, m.origem, m.origemId, m.documento, m.valorUnitario, m.observacao
      ]]);
      aba.getRange(linha, movFornecedorCol + 1, 1, 3).setValues([[m.fornecedor, m.lotacao, m.setor]]);
      const chamadoAntes = String(orig[movOrigemCol]) === 'chamado' ? Number(orig[movOrigemIdCol]) : 0;
      const texto = 'Saída de estoque alterada por ' + nomeUsuarioLogado() + ': ' + m.quantidade + ' × ' + m.nome + (m.patrimonio ? ' (patrimônio ' + m.patrimonio + ')' : '');
      if (m.chamadoId) adicionarHistoricoSistema_(m.chamadoId, texto);
      if (chamadoAntes && chamadoAntes !== m.chamadoId) adicionarHistoricoSistema_(chamadoAntes, 'Saída de estoque desvinculada deste chamado (' + orig[movQuantidadeCol] + ' item(ns)).');
      return { sucesso: true, mensagem: 'Movimentação alterada. Saldo de ' + m.nome + ': ' + m.saldoFinal + '.', saldo: m.saldoFinal };
    });
  } catch (e) {
    return { sucesso: false, mensagem: 'Erro no servidor: ' + e.message };
  }
}

/** Exclusão lógica (estorno) de uma movimentação que não veio de nota fiscal. */
function estornarMovimentoEstoque(idInput, motivo) {
  const semAcesso = semPermissao_(['nav-estoque-view', 'nav-estoque-movimentos-view']); if (semAcesso) return semAcesso;
  try {
    return executarComLock(function () {
      const id = Number(idInput);
      const m = String(motivo || '').trim();
      if (!m) return { sucesso: false, mensagem: 'Informe o motivo da exclusão.' };
      const aba = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(estoqueMovTableName);
      const movs = ReadEstoqueMovimentos();
      const idx = aba ? movs.findIndex(function (l) { return Number(l[movIdCol]) === id; }) : -1;
      if (idx === -1) return { sucesso: false, mensagem: 'Movimentação não encontrada.' };
      const l = movs[idx];
      if (String(l[movDtExclusaoCol] || '').trim()) return { sucesso: false, mensagem: 'Esta movimentação já foi excluída.' };
      if (String(l[movOrigemCol]) === 'nota_fiscal') return { sucesso: false, mensagem: 'Entrada de nota fiscal: altere ou exclua a nota em Compras > Notas fiscais.' };
      // estornar uma entrada/ajuste positivo não pode deixar o saldo negativo
      const saldo = (saldosEstoque_()[Number(l[movPecaIdCol])] || { saldo: 0 }).saldo;
      if (saldo - efeitoMov_(l) < 0) return { sucesso: false, mensagem: 'A exclusão deixaria o saldo negativo (saldo atual ' + saldo + ').' };
      const linha = idx + firstLineEstoqueMov;
      aba.getRange(linha, movDtExclusaoCol + 1).setValue(hojeEstoque_());
      aba.getRange(linha, movObservacaoCol + 1).setValue(String(l[movObservacaoCol] || '') + ' [Excluído por ' + nomeUsuarioLogado() + ': ' + m + ']');
      if (String(l[movOrigemCol]) === 'chamado' && Number(l[movOrigemIdCol])) {
        adicionarHistoricoSistema_(Number(l[movOrigemIdCol]), 'Saída de estoque excluída (' + l[movQuantidadeCol] + ' item(ns)). Motivo: ' + m);
      }
      return { sucesso: true, mensagem: 'Movimentação excluída.' };
    });
  } catch (e) {
    return { sucesso: false, mensagem: 'Erro no servidor: ' + e.message };
  }
}

/**
 * Confere estoque mínimo e quantidade ideal digitados (os dois opcionais:
 * vazio vira ''). Devolve { minimo, ideal } ou { erro }.
 */
function lerMinimoIdealEstoque_(estoqueMinimo, quantidadeIdeal) {
  const vazio = function (v) { return v === undefined || v === null || String(v).trim() === ''; };
  let minimo = '';
  if (!vazio(estoqueMinimo)) {
    minimo = qtdEstoque_(estoqueMinimo);
    if (isNaN(minimo) || minimo < 0) return { erro: 'Estoque mínimo inválido.' };
  }
  let ideal = '';
  if (!vazio(quantidadeIdeal)) {
    ideal = qtdEstoque_(quantidadeIdeal);
    if (isNaN(ideal) || ideal <= 0) return { erro: 'Quantidade ideal inválida.' };
    if (minimo !== '' && ideal < minimo) return { erro: 'A quantidade ideal não pode ser menor que o estoque mínimo.' };
  }
  return { minimo: minimo, ideal: ideal };
}

/** dados: { pecaId, estoqueMinimo ('' = sem mínimo), quantidadeIdeal ('' = usa o mínimo), unidade } */
function salvarParametrosEstoque(dados) {
  const semAcesso = semPermissao_(['nav-estoque-view', 'nav-estoque-movimentos-view']); if (semAcesso) return semAcesso;
  try {
    return executarComLock(function () {
      garantirAbasEstoque_();
      const d = dados || {};
      const pecaId = Number(d.pecaId);
      if (!pecaId || !ReadParts().some(function (l) { return Number(l[partsIdCol]) === pecaId; })) return { sucesso: false, mensagem: 'Item não encontrado.' };
      const q = lerMinimoIdealEstoque_(d.estoqueMinimo, d.quantidadeIdeal);
      if (q.erro) return { sucesso: false, mensagem: q.erro };
      const unidade = String(d.unidade || '').trim().toUpperCase() || 'UN';
      gravarParametrosEstoque_(pecaId, q.minimo, unidade, q.ideal);
      return { sucesso: true, mensagem: 'Estoque mínimo, quantidade ideal e unidade gravados.' };
    });
  } catch (e) {
    return { sucesso: false, mensagem: 'Erro no servidor: ' + e.message };
  }
}

/** Grava estoque mínimo ('' = sem mínimo), unidade e quantidade ideal (undefined = não muda). Chamar dentro da trava. */
function gravarParametrosEstoque_(pecaId, minimo, unidade, ideal) {
  const aba = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(estoqueParamTableName);
  const p = parametrosEstoque_()[pecaId];
  if (p) {
    aba.getRange(p.linha, paramMinimoCol + 1, 1, 4).setValues([[minimo, unidade, hojeEstoque_(), ideal === undefined ? p.ideal : ideal]]);
  } else {
    const pos = proximoIdTabela(aba, firstLineEstoqueParam);
    aba.getRange(pos.proximaLinha, 1, 1, numColumnsEstoqueParam).setValues([[pos.novoId, pecaId, minimo, unidade, hojeEstoque_(), ideal === undefined ? '' : ideal]]);
  }
}

// ===== ENTRADAS DAS NOTAS FISCAIS =====

/**
 * Confere, ANTES de gravar, se trocar as entradas de estoque da nota nfId
 * pelas novas deixaria algum saldo negativo (parte da entrada já saiu do
 * estoque). novas: [{ pecaId, quantidade }] -- [] quando a nota vai ser
 * desativada. Devolve null se está tudo certo, ou a lista de problemas
 * ["Capacitor 35uF: ficaria -3", ...]. Sem lock próprio.
 */
function conferirSaldoTrocaEntradasNota_(nfId, novas) {
  const movs = movimentosAtivos_();
  const saldos = saldosEstoque_(movs);
  const delta = {};
  movs.forEach(function (l) {
    if (String(l[movOrigemCol]) === 'nota_fiscal' && Number(l[movOrigemIdCol]) === Number(nfId)) {
      const p = Number(l[movPecaIdCol]);
      delta[p] = (delta[p] || 0) - efeitoMov_(l);
    }
  });
  (novas || []).forEach(function (n) {
    const p = Number(n.pecaId), q = Number(n.quantidade);
    if (p && q > 0) delta[p] = (delta[p] || 0) + q;
  });
  const negativos = Object.keys(delta).filter(function (p) {
    return delta[p] < 0 && Math.round(((saldos[p] || { saldo: 0 }).saldo + delta[p]) * 10000) / 10000 < 0;
  });
  if (!negativos.length) return null;
  const nomes = {};
  ReadParts().forEach(function (l) { nomes[Number(l[partsIdCol])] = String(l[partsNameCol] || ''); });
  return negativos.map(function (p) {
    const atual = (saldos[p] || { saldo: 0 }).saldo;
    return (nomes[p] || 'Item ' + p) + ': saldo atual ' + atual + ', ficaria ' + (Math.round((atual + delta[p]) * 10000) / 10000);
  });
}

/**
 * Refaz as entradas de uma nota: as anteriores dela saem (exclusão lógica)
 * e cada item relacionado entra com a quantidade da nota (nota ativa).
 * Sem lock próprio (chamado de dentro do salvar/desativar da nota).
 */
function sincronizarEntradasNota_(nfId) {
  garantirAbasEstoque_();
  const aba = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(estoqueMovTableName);
  const nota = ReadNotasFiscais().find(function (l) { return Number(l[nfIdCol]) === Number(nfId); });
  const hoje = hojeEstoque_();
  ReadEstoqueMovimentos().forEach(function (l, i) {
    if (String(l[movOrigemCol]) === 'nota_fiscal' && Number(l[movOrigemIdCol]) === Number(nfId) && !String(l[movDtExclusaoCol] || '').trim()) {
      aba.getRange(i + firstLineEstoqueMov, movDtExclusaoCol + 1).setValue(hoje);
    }
  });
  if (!nota || String(nota[nfDtExclusaoCol] || '').trim()) return 0;
  const linhas = itensAtivosNota_(nfId)
    .filter(function (i) { return Number(i[nfItemPecaIdCol]) && Number(i[nfItemQuantidadeCol]) > 0; })
    .map(function (i) {
      return [Number(i[nfItemPecaIdCol]), 'entrada', Number(i[nfItemQuantidadeCol]), String(nota[nfDataEmissaoCol] || hoje), 'nota_fiscal',
        Number(nfId), 'NF ' + nota[nfNumeroCol] + (nota[nfSerieCol] ? '/' + nota[nfSerieCol] : '') + ' — ' + nota[nfFornecedorCol],
        i[nfItemValorUnitCol], String(i[nfItemDescricaoCol] || '')];
    });
  if (!linhas.length) return 0;
  const pos = proximoIdTabela(aba, firstLineEstoqueMov);
  const usuario = nomeUsuarioLogado();
  aba.getRange(pos.proximaLinha, 1, linhas.length, numColumnsEstoqueMov).setValues(linhas.map(function (v, k) {
    return [pos.novoId + k].concat(v).concat([usuario, hoje, '', String(nota[nfFornecedorCol] || ''), '', '']);
  }));
  return linhas.length;
}

/**
 * Botão "Atualizar entradas das notas": refaz as entradas das notas.
 * filtros (opcional; vazio = todas): { de, ate } (data de emissão),
 * numero (nº da nota, com ou sem zeros à esquerda), pecaId (notas que
 * têm o item). Cada nota escolhida é refeita inteira (todos os itens dela).
 */
function sincronizarEntradasTodasNotas(filtros) {
  const semAcesso = semPermissao_(['nav-estoque-view', 'nav-estoque-movimentos-view']); if (semAcesso) return semAcesso;
  return sincronizarEntradasTodasNotas_(filtros);
}

/** Sem checar o menu: a migração '2026-11-estoque-entradas-notas' roda sem sessão (editor). */
function sincronizarEntradasTodasNotas_(filtros) {
  try {
    return executarComLock(function () {
      const f = (filtros && typeof filtros === 'object') ? filtros : {};
      const de = f.de ? parseDataFlex(f.de) : null, ate = f.ate ? parseDataFlex(f.ate) : null;
      if ((f.de && !de) || (f.ate && !ate)) return { sucesso: false, mensagem: 'Período inválido.' };
      if (de && ate && de > ate) return { sucesso: false, mensagem: 'A data inicial do período é maior que a final.' };
      const semZeros = function (s) { return String(s || '').trim().replace(/^0+(?=\d)/, '').toLowerCase(); };
      const numero = semZeros(f.numero);
      const pecaId = Number(f.pecaId) || 0;
      const notasDoItem = {};
      if (pecaId) {
        ReadNfItens().forEach(function (i) {
          if (Number(i[nfItemPecaIdCol]) === pecaId && !String(i[nfItemDtExclusaoCol] || '').trim()) notasDoItem[Number(i[nfItemNfIdCol])] = true;
        });
      }
      let notas = 0, itens = 0;
      ReadNotasFiscais().forEach(function (l) {
        if (!String(l[nfIdCol] || '').trim()) return;
        const id = Number(l[nfIdCol]);
        if (numero && semZeros(l[nfNumeroCol]) !== numero) return;
        if (pecaId && !notasDoItem[id]) return;
        if (de || ate) {
          const d = parseDataFlex(l[nfDataEmissaoCol]);
          if (!d || (de && d < de) || (ate && d > ate)) return;
        }
        notas++;
        itens += sincronizarEntradasNota_(id);
      });
      const filtrado = !!(de || ate || numero || pecaId);
      if (!notas) return { sucesso: true, notas: 0, itens: 0, mensagem: filtrado ? 'Nenhuma nota fiscal encontrada com esses filtros.' : 'Nenhuma nota fiscal cadastrada.' };
      return { sucesso: true, notas: notas, itens: itens, mensagem: notas + ' nota(s) conferida(s); ' + itens + ' entrada(s) de itens relacionados no estoque.' };
    });
  } catch (e) {
    return { sucesso: false, mensagem: 'Erro no servidor: ' + e.message };
  }
}

// ===== DASHBOARD =====
function indicadoresEstoque_() {
  const r = listarEstoque({});
  return { abaixo: (r.resumo || {}).abaixo || 0, zerados: (r.resumo || {}).zerados || 0, comSaldo: (r.resumo || {}).comSaldo || 0 };
}
