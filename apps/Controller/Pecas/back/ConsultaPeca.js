function ConsultaPecasHtml() {
  return HtmlService.createHtmlOutputFromFile('apps/Controller/Pecas/front/ConsultaPecasFormH').getContent();
}

function showPecas() {
  const form = HtmlService.createTemplateFromFile("apps/Controller/Pecas/front/ConsultaPecasFormH");
  const showForm = form.evaluate().setSandboxMode(HtmlService.SandboxMode.IFRAME);
  showForm.setTitle("Consulta de Peças").setHeight(900).setWidth(1600);

  SpreadsheetApp.getUi().showModalDialog(showForm, "Consulta de Peças");
}

function FiltrarPecas(criterios) {
  let dados = ReadParts();
  if (!dados || dados.length === 0) return "NoData";

  criterios = criterios || {};
  const verExcluidosPecas = verExcluidos_(criterios);
  let cNomeFiltro        = String(criterios.nome || '').trim().toLowerCase();
  let cMarcaFiltro       = String(criterios.marca || '').trim().toLowerCase();
  let cLocalizacaoFiltro = String(criterios.localizacao || '').trim().toLowerCase();
  let cLotacaoFiltro     = String(criterios.lotacao || '').trim().toLowerCase();
  let cFornecedorFiltro  = String(criterios.fornecedor || '').trim().toLowerCase();
  let cGarantiaFiltro    = String(criterios.garantia || '').trim().toLowerCase();
  let cTipoFiltro        = String(criterios.tipo || '').trim().toLowerCase();
  let cCategoriaFiltro   = String(criterios.categoria || '').trim().toLowerCase();

  // Acionamento de garantia em andamento por item (botão da linha)
  const garantiaEmAndamento = {};
  if (typeof ReadGarantias === 'function') {
    ReadGarantias().forEach(function (g) {
      if (!garantiaEncerrada_(g[garantiaStatusCol])) garantiaEmAndamento[Number(g[garantiaPecaIdCol])] = Number(g[garantiaIdCol]);
    });
  }

  let res = [];

  let inicio = (dados.length > 0 && String(dados[0][0]).toLowerCase().includes('id')) ? 1 : 0;

  for (let l = inicio; l < dados.length; l++) {
    let colNome        = String(dados[l][1] || '').trim().toLowerCase();
    let colMarca       = String(dados[l][2] || '').trim().toLowerCase();
    let colLocalizacao = String(dados[l][6] || '').trim().toLowerCase();
    let colFornecedor  = String(dados[l][7] || '').trim().toLowerCase();


    let dtGarantiaRaw = dados[l][partsDtGarantiaCol];
    let dtGarantiaData = dtGarantiaRaw instanceof Date
      ? dtGarantiaRaw
      : (dtGarantiaRaw ? stringToDate(String(dtGarantiaRaw)) : null);
    let dtGarantiaValida = dtGarantiaData && !isNaN(dtGarantiaData);

    let diasGarantia = (typeof calculaDias === 'function' && dtGarantiaValida)
      ? calculaDias(dtGarantiaData, new Date())
      : 0;

    // sem data válida não há situação (antes contava 0 dias e aparecia "vencendo")
    let garantiaStatus = (typeof statusGarantia === 'function' && dtGarantiaValida) ? statusGarantia(diasGarantia) : '';
    let colGarantia = String(garantiaStatus || '').trim().toLowerCase();

    let cNome        = (cNomeFiltro === ""        || colNome.includes(cNomeFiltro));
    let cMarca       = (cMarcaFiltro === ""       || colMarca.includes(cMarcaFiltro));
    let cLocalizacao = (cLocalizacaoFiltro === "" || colLocalizacao.includes(cLocalizacaoFiltro));
    let cFornecedor  = (cFornecedorFiltro === ""  || colFornecedor.includes(cFornecedorFiltro));
    let cGarantia    = (cGarantiaFiltro === ""    || colGarantia === cGarantiaFiltro);
    let colTipo      = tipoItemEstoque_(dados[l][partsTipoCol]);
    let cTipo        = (cTipoFiltro === ""        || colTipo === cTipoFiltro);
    let colCategoria = String(dados[l][partsCategoriaCol] || '').trim().toLowerCase();
    let cCategoria   = (cCategoriaFiltro === ""   || colCategoria === cCategoriaFiltro);

    let cLotacao     = (cLotacaoFiltro === ""     || String(dados[l][partsLotacaoCol] || '').trim().toLowerCase().includes(cLotacaoFiltro));

    if (cNome && cMarca && cLotacao && cLocalizacao && cFornecedor && cGarantia && cTipo && cCategoria) {
      let dtGarantiaTexto = '';
      if (dtGarantiaValida && typeof dateToString === 'function') {
        dtGarantiaTexto = dateToString(dtGarantiaData);
      } else if (dtGarantiaRaw && !(dtGarantiaRaw instanceof Date)) {
        dtGarantiaTexto = String(dtGarantiaRaw);
      }

      let valorDtExclusao = dados[l][partsDtExclusaoCol];
      let desativada = !!(valorDtExclusao && String(valorDtExclusao).trim() !== '');
      if (desativada && !verExcluidosPecas) continue;   // excluídas: só administrador que pedir

      let objRes = {
        id: dados[l][partsIdCol],
        nome: String(dados[l][partsNameCol] || ''),
        marca: String(dados[l][partsBrandCol] || ''),
        modelo: String(dados[l][partsModelCol] || ''),
        numero_serie: String(dados[l][partsNSCol] || ''),
        fornecedor: String(dados[l][partsSuplierCol] || ''),
        lotacao: String(dados[l][partsLotacaoCol] || ''),
        localizacao: String(dados[l][partsLocalCol] || ''),
        garantia: garantiaStatus,
        garantia_texto: String(dados[l][partsGarantiaCol] || '').trim(),   // prazo digitado no cadastro
        dt_garantia: dtGarantiaTexto,
        dias_garantia: diasGarantia,
        valor: dados[l][partsValueCol],
        sei_num: String(dados[l][partsSEINumCol] || ''),
        desativada: desativada,
        tipo: colTipo,
        categoria: String(dados[l][partsCategoriaCol] || ''),
        // garantia vigente (data final >= hoje) e acionamento em andamento
        garantia_vigente: !!dtGarantiaValida && diasGarantia >= 0,
        garantia_aberta_id: garantiaEmAndamento[Number(dados[l][partsIdCol])] || null
      };

      res.push(objRes);
    }
  }

  if (res.length === 0) {
    return "NoData";
  }

  // Peças desativadas vão pro final da lista, mesmo padrão do filtrarMarcas.
  res.sort((a, b) => (a.desativada ? 1 : 0) - (b.desativada ? 1 : 0));

  return res;
}

/**
 * "Ver detalhes" da Consulta de Peças: todos os dados do item, o estoque e
 * um histórico montado do que o sistema já registra (sem tabela nova):
 * cadastro/desativação, aquisições (notas), movimentações de estoque (a
 * saída guarda o chamado/patrimônio onde a peça foi usada) e garantias.
 * Só leitura.
 */
function buscarPecaDetalhada(idInput) {
  try {
    const id = Number(idInput);
    if (!id) return { sucesso: false, mensagem: 'ID da peça inválido.' };
    const l = ReadParts().find(function (x) { return Number(x[partsIdCol]) === id; });
    if (!l) return { sucesso: false, mensagem: 'Peça não encontrada.' };

    const txt = function (v) { return (v instanceof Date) ? dateToString(v) : String(v === undefined || v === null ? '' : v).trim(); };
    const peca = {
      id: id,
      nome: txt(l[partsNameCol]),
      tipo: tipoItemEstoque_(l[partsTipoCol]),
      categoria: txt(l[partsCategoriaCol]),
      marca: txt(l[partsBrandCol]),
      modelo: txt(l[partsModelCol]),
      capacidade: txt(l[partsCapacityCol]),
      numeroSerie: txt(l[partsNSCol]),
      codigoBarras: txt(l[partsCodigoBarrasCol]),
      lotacao: txt(l[partsLotacaoCol]),
      localizacao: txt(l[partsLocalCol]),
      fornecedor: txt(l[partsSuplierCol]),
      notaFiscal: txt(l[partsNumNFCol]),
      dataNota: txt(l[partsDtNFCol]),
      garantia: txt(l[partsGarantiaCol]),
      dataGarantia: txt(l[partsDtGarantiaCol]),
      modalidade: txt(l[partsModalidadeCol]),
      valor: l[partsValueCol] === '' || l[partsValueCol] === null ? '' : l[partsValueCol],
      sei: txt(l[partsSEINumCol]),
      dtCadastro: txt(l[partsDtCadastroCol]),
      dtAlteracao: txt(l[partsDtAlteracaoCol]),
      dtExclusao: txt(l[partsDtExclusaoCol])
    };
    peca.desativada = !!peca.dtExclusao;

    // ----- estoque -----
    const movs = (typeof movimentosAtivos_ === 'function') ? movimentosAtivos_().filter(function (m) { return Number(m[movPecaIdCol]) === id; }) : [];
    const saldo = (typeof saldosEstoque_ === 'function') ? (saldosEstoque_(movs)[id] || { saldo: 0, ultimaData: '' }) : { saldo: 0, ultimaData: '' };
    const param = (typeof parametrosEstoque_ === 'function') ? (parametrosEstoque_()[id] || {}) : {};
    const estoque = { saldo: saldo.saldo, ultimaMovimentacao: saldo.ultimaData, minimo: param.minimo === undefined ? '' : param.minimo, ideal: param.ideal === undefined ? '' : param.ideal, unidade: param.unidade || '' };

    // ----- histórico -----
    const historico = [];
    const add = function (data, tipo, titulo, detalhe, link) {
      const d = parseDataFlex(data);
      historico.push({ data: txt(data), ts: d ? d.getTime() : 0, ordem: historico.length, tipo: tipo, titulo: titulo, detalhe: detalhe || '', link: link || '' });
    };
    const qtd = function (n) { return String(Math.abs(Number(n) || 0)).replace('.', ',') + (estoque.unidade ? ' ' + estoque.unidade : ''); };

    if (peca.dtCadastro) add(peca.dtCadastro, 'cadastro', 'Item cadastrado', '');

    if (typeof aquisicoesAtivasPeca_ === 'function') {
      aquisicoesAtivasPeca_(id).forEach(function (a) {
        add(a.dataAquisicao, 'aquisicao', 'Aquisição' + (a.numeroNF ? ' — NF ' + a.numeroNF : ''), a.fornecedor, a.arquivoUrl);
      });
    }

    movs.forEach(function (m) {
      const tipo = String(m[movTipoCol] || '');
      const doc = txt(m[movDocumentoCol]);
      const obs = txt(m[movObservacaoCol]);
      const detalhe = [doc, obs].filter(Boolean).join(' · ');
      if (tipo === 'entrada') add(m[movDataCol], 'entrada', 'Entrada no estoque: ' + qtd(m[movQuantidadeCol]), detalhe);
      else if (tipo === 'saida') add(m[movDataCol], 'saida', 'Saída do estoque: ' + qtd(m[movQuantidadeCol]), detalhe);
      else {
        const q = Number(m[movQuantidadeCol]) || 0;
        add(m[movDataCol], 'ajuste', 'Ajuste de inventário: ' + (q > 0 ? '+' : q < 0 ? '−' : '') + qtd(q), detalhe);
      }
    });

    if (typeof ReadGarantias === 'function') {
      ReadGarantias().forEach(function (g) {
        if (Number(g[garantiaPecaIdCol]) !== id) return;
        const gid = Number(g[garantiaIdCol]);
        const status = txt(g[garantiaStatusCol]);
        add(g[garantiaDtAberturaCol], 'garantia', 'Garantia nº ' + gid + ' aberta', [txt(g[garantiaDefeitoCol]), txt(g[garantiaFornecedorCol])].filter(Boolean).join(' · '));
        if (txt(g[garantiaDtEncerramentoCol]) && typeof garantiaEncerrada_ === 'function' && garantiaEncerrada_(status)) {
          const res = (typeof GARANTIA_RESULTADOS !== 'undefined' && GARANTIA_RESULTADOS[txt(g[garantiaResultadoCol])]) || txt(g[garantiaResultadoCol]);
          add(g[garantiaDtEncerramentoCol], 'garantia', 'Garantia nº ' + gid + ' encerrada: ' + status + (res && status !== res ? ' (' + res + ')' : ''), txt(g[garantiaResolucaoCol]));
        } else if (!garantiaEncerrada_(status)) {
          historico[historico.length - 1].detalhe += (historico[historico.length - 1].detalhe ? ' · ' : '') + 'Situação: ' + status;
        }
      });
    }

    if (peca.dtExclusao) add(peca.dtExclusao, 'desativacao', 'Item desativado', '');

    // mais recente primeiro; mesma data: o registrado por último primeiro
    historico.sort(function (a, b) { return (b.ts - a.ts) || (b.ordem - a.ordem); });
    historico.forEach(function (h) { delete h.ts; delete h.ordem; });

    return { sucesso: true, peca: peca, estoque: estoque, historico: historico };
  } catch (e) {
    return { sucesso: false, mensagem: 'Erro no servidor: ' + e.message };
  }
}

/**
 * Desativa uma peça (não exclui de verdade -- marca a data de exclusão e
 * pinta a linha de vermelho, mesmo padrão do desativarMarca). Chamado pelo
 * botão de lixeira na Consulta de Peças.
 */
function desativarPeca(idInput) {
  const semAcesso = semPermissao_('nav-pecas'); if (semAcesso) return semAcesso;
  try {
    const idBuscado = Number(idInput);
    if (!idBuscado) {
      return { sucesso: false, mensagem: "ID da peça inválido." };
    }

    const planilha = SpreadsheetApp.getActiveSpreadsheet();
    const abaRegistroPecas = planilha.getSheetByName("tbl_pecas");
    if (!abaRegistroPecas) {
      return { sucesso: false, mensagem: "Aba 'tbl_pecas' não foi encontrada no Banco de Dados." };
    }

    return executarComLock(function () {
      const dados = ReadParts();
      for (let i = 0; i < (dados || []).length; i++) {
        if (Number(String(dados[i][partsIdCol]).trim()) !== idBuscado) continue;
        const linhaReal = i + firstLineParts;
        if (String(dados[i][partsDtExclusaoCol] || '').trim() !== '') {
          return { sucesso: true, mensagem: "Esta peça já estava desativada." };
        }
        const dataExclusao = Utilities.formatDate(new Date(), "GMT-3", "dd/MM/yyyy");
        abaRegistroPecas.getRange(linhaReal, partsDtExclusaoCol + 1).setValue(dataExclusao);
        abaRegistroPecas.getRange(linhaReal, 1, 1, numColumnsParts).setBackground("#F4CCCC");
        SpreadsheetApp.flush();
        return { sucesso: true, mensagem: "Peça excluída com sucesso!" };
      }
      return { sucesso: false, mensagem: "Peça não encontrada (ID " + idBuscado + ")." };
    });
  } catch (e) {
    Logger.log("Erro ao desativar peça: " + e.message);
    return { sucesso: false, mensagem: "Erro no servidor: " + e.message };
  }
}

/**
 * Reativa uma peça previamente desativada: limpa a data de exclusão e volta
 * a linha para o fundo branco. Mesmo padrão do reativarFornecedor.
 */
function reativarPeca(idInput) {
  const semAcesso = semPermissao_('nav-pecas'); if (semAcesso) return semAcesso;
  try {
    const idBuscado = Number(idInput);
    if (!idBuscado) {
      return { sucesso: false, mensagem: "ID da peça inválido." };
    }

    const planilha = SpreadsheetApp.getActiveSpreadsheet();
    const abaRegistroPecas = planilha.getSheetByName("tbl_pecas");
    if (!abaRegistroPecas) {
      return { sucesso: false, mensagem: "Aba 'tbl_pecas' não foi encontrada no Banco de Dados." };
    }

    const dados = ReadParts();
    if (!dados) {
      return { sucesso: false, mensagem: "Peça não encontrada (ID " + idBuscado + ")." };
    }

    for (let i = 0; i < dados.length; i++) {
      if (Number(dados[i][partsIdCol]) === idBuscado) {
        const linhaReal = i + firstLineParts;

        abaRegistroPecas.getRange(linhaReal, partsDtExclusaoCol + 1).clearContent();
        abaRegistroPecas.getRange(linhaReal, 1, 1, numColumnsParts).setBackground("#FFFFFF");

        return { sucesso: true, mensagem: "Peça reativada com sucesso!" };
      }
    }

    return { sucesso: false, mensagem: "Peça não encontrada (ID " + idBuscado + ")." };
  } catch (e) {
    Logger.log("Erro ao reativar peça: " + e.message);
    return { sucesso: false, mensagem: "Erro no servidor: " + e.message };
  }
}