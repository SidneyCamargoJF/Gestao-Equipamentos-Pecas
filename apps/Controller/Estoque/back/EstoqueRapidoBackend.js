// =====================================================
// ESTOQUE RÁPIDO (celular) -- Baixa e Inventário
// Telas mínimas para usar no celular (#page-estoque-rapido):
// - Baixa: saída de um item para um chamado, patrimônio ou observação
//   (a mesma regra da movimentação manual: registrarMovimentoEstoque).
// - Inventário: informa a quantidade contada; o sistema grava o ajuste da
//   diferença. Contagem igual ao saldo também fica registrada (ajuste de
//   quantidade 0, "Contagem confere"), para saber o que já foi contado.
// Quem usa: quem tem o menu da tela (ou o de Movimentações).
// =====================================================

const DOC_INVENTARIO_ESTOQUE = 'Inventário';

/** Sessão de quem pode usar a tela ('baixa' | 'inventario'), ou null. */
function sessaoEstoqueRapido_(tela) {
  const s = sessaoAtual_();
  if (!s) return null;
  const menus = menusDoGrupo_(s.grupo);
  return menus.indexOf('nav-estoque-rapido-' + tela) !== -1 || menus.indexOf('nav-estoque-movimentos-view') !== -1 ? s : null;
}

/**
 * Itens ativos com saldo e a data da última contagem (inventário).
 * tela 'baixa': só os que têm saldo.
 */
function listarEstoqueRapido(tela) {
  try {
    const t = tela === 'inventario' ? 'inventario' : 'baixa';
    if (!sessaoEstoqueRapido_(t)) return { sucesso: false, mensagem: 'Você não tem acesso a esta tela.', itens: [] };
    const movs = movimentosAtivos_();
    const saldos = saldosEstoque_(movs);
    const params = parametrosEstoque_();
    // última contagem por item (dd/MM/yyyy)
    const contagem = {};
    movs.forEach(function (l) {
      if (String(l[movTipoCol]) !== 'ajuste' || String(l[movDocumentoCol] || '') !== DOC_INVENTARIO_ESTOQUE) return;
      const id = Number(l[movPecaIdCol]);
      const d = parseDataFlex(l[movDataCol]);
      if (d && (!contagem[id] || d.getTime() >= contagem[id].ts)) contagem[id] = { ts: d.getTime(), data: String(l[movDataCol]) };
    });
    const itens = ReadParts()
      .filter(function (l) { return String(l[partsIdCol] || '').trim() !== '' && !String(l[partsDtExclusaoCol] || '').trim(); })
      .map(function (l) {
        const id = Number(l[partsIdCol]);
        return {
          id: id, nome: String(l[partsNameCol] || ''), marca: String(l[partsBrandCol] || ''), modelo: String(l[partsModelCol] || ''),
          numeroSerie: String(l[partsNSCol] || ''), localizacao: String(l[partsLocalCol] || ''), categoria: String(l[partsCategoriaCol] || ''),
          codigoBarras: String(l[partsCodigoBarrasCol] || '').trim(),
          saldo: (saldos[id] || { saldo: 0 }).saldo, unidade: (params[id] && params[id].unidade) || 'UN',
          contadoEm: contagem[id] ? contagem[id].data : ''
        };
      })
      .filter(function (it) { return t === 'inventario' || it.saldo > 0; })
      .sort(function (a, b) { return a.nome.localeCompare(b.nome, 'pt-BR'); });
    return { sucesso: true, tela: t, hoje: hojeEstoque_(), itens: itens };
  } catch (e) {
    return { sucesso: false, mensagem: 'Erro no servidor: ' + e.message, itens: [] };
  }
}

/** Baixa (saída) pela tela rápida. dados: { pecaId, quantidade, chamadoId, patrimonio, observacao } */
function registrarBaixaRapida(dados) {
  try {
    if (!sessaoEstoqueRapido_('baixa')) return { sucesso: false, mensagem: 'Você não tem acesso à baixa de estoque.' };
    const d = dados || {};
    return registrarMovimentoEstoque_({
      tipo: 'saida', pecaId: d.pecaId, quantidade: d.quantidade, data: '',
      chamadoId: d.chamadoId, patrimonio: d.patrimonio, observacao: d.observacao
    });
  } catch (e) {
    return { sucesso: false, mensagem: 'Erro no servidor: ' + e.message };
  }
}

/**
 * Botão "Cadastrar material" do inventário: item achado na contagem que não
 * está no cadastro. dados: { nome, tipo ('produto' | 'peca'), codigoBarras,
 * unidade, estoqueMinimo, quantidadeIdeal }. Mesmo nome de um item ativo: devolve o existente, sem mudar nada.
 */
function cadastrarItemInventario(dados) {
  try {
    if (!sessaoEstoqueRapido_('inventario')) return { sucesso: false, mensagem: 'Você não tem acesso ao inventário.' };
    return executarComLock(function () {
      const d = dados || {};
      const r = cadastrarItemSimples_({ nome: d.nome, tipo: d.tipo, codigoBarras: d.codigoBarras, estoqueMinimo: d.estoqueMinimo, quantidadeIdeal: d.quantidadeIdeal });
      if (!r.sucesso) return r;
      if (r.existente) return { sucesso: true, existente: true, id: r.id, mensagem: r.nome + ' já estava no cadastro (nº ' + r.id + '). Nada foi alterado nele.' };
      const unidade = String(d.unidade || '').trim().toUpperCase() || 'UN';
      if (unidade !== 'UN') {
        garantirAbasEstoque_();
        const p = parametrosEstoque_()[r.id] || { minimo: '' };   // o mínimo acabou de ser gravado com o item
        gravarParametrosEstoque_(r.id, p.minimo, unidade);
      }
      return {
        sucesso: true, id: r.id, mensagem: r.nome + ' cadastrado. Informe a quantidade contada.',
        item: { id: r.id, nome: r.nome, marca: '', modelo: '', numeroSerie: '', localizacao: '', categoria: '', codigoBarras: String(d.codigoBarras || '').trim(), saldo: 0, unidade: unidade, contadoEm: '' }
      };
    });
  } catch (e) {
    return { sucesso: false, mensagem: 'Erro no servidor: ' + e.message };
  }
}

/**
 * Contagem de inventário. dados: { pecaId, contado, observacao }.
 * Diferença: ajuste para o contado. Igual: registra "Contagem confere".
 */
function registrarContagemInventario(dados) {
  try {
    if (!sessaoEstoqueRapido_('inventario')) return { sucesso: false, mensagem: 'Você não tem acesso ao inventário.' };
    return executarComLock(function () {
      garantirAbasEstoque_();
      const d = dados || {};
      const pecaId = Number(d.pecaId);
      const peca = ReadParts().find(function (l) { return Number(l[partsIdCol]) === pecaId; });
      if (!peca) return { sucesso: false, mensagem: 'Item não encontrado.' };
      if (String(peca[partsDtExclusaoCol] || '').trim()) return { sucesso: false, mensagem: 'Este item está desativado.' };
      const contado = qtdEstoque_(d.contado);
      if (isNaN(contado) || contado < 0) return { sucesso: false, mensagem: 'Informe a quantidade contada (zero ou mais).' };
      const nome = String(peca[partsNameCol] || '');
      const saldo = (saldosEstoque_()[pecaId] || { saldo: 0 }).saldo;
      const obs = String(d.observacao || '').trim();
      if (contado === saldo) {
        gravarMovimento_(pecaId, 'ajuste', 0, hojeEstoque_(), 'manual', '', DOC_INVENTARIO_ESTOQUE, '', obs ? 'Contagem confere. ' + obs : 'Contagem confere');
        return { sucesso: true, mensagem: nome + ': contagem confere (' + saldo + ').', saldo: saldo, ajustado: false };
      }
      const m = montarMovimentoManual_({ tipo: 'ajuste', pecaId: pecaId, novaQuantidade: contado, observacao: obs || 'Contagem de inventário' }, saldo);
      if (m.erro) return { sucesso: false, mensagem: m.erro };
      gravarMovimento_(m.pecaId, m.tipo, m.quantidade, m.data, m.origem, m.origemId, m.documento, m.valorUnitario, m.observacao);
      return { sucesso: true, mensagem: nome + ': saldo ajustado de ' + m.saldoAntes + ' para ' + m.saldoFinal + '.', saldo: m.saldoFinal, ajustado: true };
    });
  } catch (e) {
    return { sucesso: false, mensagem: 'Erro no servidor: ' + e.message };
  }
}
