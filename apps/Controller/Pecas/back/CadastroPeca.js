// ===== FUNÇÕES DO SERVIDOR (Backend .gs) =====

function salvarPeca(dadosPeca) {
  const semAcesso = semPermissao_('nav-pecas'); if (semAcesso) return semAcesso;
  return salvarPecaComTrava_(dadosPeca);
}

/** Sem checar o menu: usada também pela nota fiscal (criarItemEstoqueDaNota). */
function salvarPecaComTrava_(dadosPeca) {
  // trava: dois salvamentos ao mesmo tempo não geram o mesmo ID
  return executarComLock(function () { return salvarPeca_(dadosPeca); });
}

/**
 * Cadastro simples (pedido e inventário rápido): nome, tipo e código de
 * barras; o resto completa depois em Peças e materiais. Mesmo nome de um
 * item ativo: devolve o existente. Sem checar o menu. Estoque mínimo e
 * quantidade ideal são opcionais.
 */
function cadastrarItemSimples_(dados) {
  const d = dados || {};
  const nome = String(d.nome || '').replace(/\s+/g, ' ').trim();
  if (!nome) return { sucesso: false, mensagem: 'Informe o nome do item.' };
  return executarComLock(function () {
    const igual = ReadParts().find(function (l) {
      return Number(l[partsIdCol]) && !String(l[partsDtExclusaoCol] || '').trim() && String(l[partsNameCol] || '').trim().toLowerCase() === nome.toLowerCase();
    });
    if (igual) return { sucesso: true, existente: true, id: Number(igual[partsIdCol]), nome: String(igual[partsNameCol]).trim() };
    const r = salvarPeca_({
      nome: nome, tipo: tipoItemEstoque_(d.tipo || 'produto'), modelo: '', marca: '', capacidade: '', numero_serie: '', local: '', fornecedor: '',
      notaFiscal: '', dataNotaFiscal: '', garantia: '', dtGarantia: '', modalidade: 'compra', valor: '', seiNum: '', codigoBarras: d.codigoBarras,
      estoqueMinimo: d.estoqueMinimo, quantidadeIdeal: d.quantidadeIdeal
    });
    if (!r || !r.sucesso) return r || { sucesso: false, mensagem: 'Não foi possível cadastrar o item.' };
    return { sucesso: true, id: Number(r.id), nome: nome };
  });
}

function salvarPeca_(dadosPeca) {
  try {
    const planilha = SpreadsheetApp.getActiveSpreadsheet();
    let abaRegistroPecas = planilha.getSheetByName("tbl_pecas");

    if (!abaRegistroPecas) {
      return { sucesso: false, mensagem: "Aba 'tbl_pecas' não foi encontrada no Banco de Dados." };
    }

    if (!dadosPeca.nome || dadosPeca.nome.trim() === "") {
      return { sucesso: false, mensagem: "O campo 'Nome da Peça' é obrigatório." };
    }

    // código de barras / QR: sem espaços nas pontas e sem repetir em outro item ativo
    const codigoBarras = String(dadosPeca.codigoBarras || '').trim();
    const repetido = codigoBarrasEmUso_(codigoBarras, dadosPeca.id);
    if (repetido) {
      return { sucesso: false, mensagem: "O código de barras " + codigoBarras + " já está no item nº " + repetido.id + " (" + repetido.nome + ")." };
    }

    // confere antes de gravar o item, para não salvar pela metade
    const qtdsEstoque = lerMinimoIdealEstoque_(dadosPeca.estoqueMinimo, dadosPeca.quantidadeIdeal);
    if (qtdsEstoque.erro) return { sucesso: false, mensagem: qtdsEstoque.erro };

    if (dadosPeca.id) {
      const idBuscado = Number(dadosPeca.id)
      const ultimaLinha = abaRegistroPecas.getLastRow();

      if (ultimaLinha >= firstLineParts) {
        const numLinhas = ultimaLinha - firstLineParts + 1;
        const idExistentes = abaRegistroPecas.getRange(firstLineParts, 1, numLinhas, 1).getValues();

        for (let i = 0; i < idExistentes.length; i++){
          if (Number(idExistentes[i][0]) === idBuscado) {
            const linhaReal = i + firstLineParts;

            const linhaAtualizada = [
              idBuscado,
              dadosPeca.nome,
              dadosPeca.marca,
              dadosPeca.modelo,
              dadosPeca.capacidade,
              dadosPeca.numero_serie,
              dadosPeca.local,
              dadosPeca.fornecedor,
              dadosPeca.notaFiscal,
              dadosPeca.dataNotaFiscal,
              dadosPeca.garantia,
              dadosPeca.dtGarantia,
              dadosPeca.modalidade,
              dadosPeca.valor,
              dadosPeca.seiNum
            ];

            abaRegistroPecas.getRange(linhaReal, 1, 1, linhaAtualizada.length).setValues([linhaAtualizada]);

            // Marca a data de alteração sem mexer em dataCadastro (coluna anterior)
            // nem em dataExclusao (coluna seguinte, usada pra desativar a peça).
            const dataAlteracao = Utilities.formatDate(new Date(), "GMT-3", "dd/MM/yyyy");
            abaRegistroPecas.getRange(linhaReal, partsDtAlteracaoCol + 1).setValue(dataAlteracao);
            abaRegistroPecas.getRange(linhaReal, partsTipoCol + 1).setValue(tipoItemEstoque_(dadosPeca.tipo));
            abaRegistroPecas.getRange(linhaReal, partsCategoriaCol + 1).setValue(dadosPeca.categoria || '');
            abaRegistroPecas.getRange(linhaReal, partsCodigoBarrasCol + 1).setValue(codigoBarras);
            if (dadosPeca.lotacao !== undefined) abaRegistroPecas.getRange(linhaReal, partsLotacaoCol + 1).setValue(dadosPeca.lotacao);
            gravarMinimoIdealPeca_(idBuscado, dadosPeca, qtdsEstoque);

            return { sucesso: true, mensagem: (tipoItemEstoque_(dadosPeca.tipo) === 'produto' ? "Material atualizado" : "Peça atualizada") + " com sucesso!", id: idBuscado};
          }
        }
      }
      return { sucesso: false, mensagem: "Peça não econtrada para edição (ID "+ idBuscado +")"};
    }

    // maior ID + 1 (não o da última linha, que muda se a aba for ordenada)
    const novoId = proximoIdColuna(abaRegistroPecas, firstLineParts, partsIdCol + 1);

    const dataHoje = Utilities.formatDate(new Date(), "GMT-3", "dd/MM/yyyy");

    const linhaNova = [
      novoId,
      dadosPeca.nome,
      dadosPeca.marca,
      dadosPeca.modelo,
      dadosPeca.capacidade,
      dadosPeca.numero_serie,
      dadosPeca.local,
      dadosPeca.fornecedor,
      dadosPeca.notaFiscal,
      dadosPeca.dataNotaFiscal,
      dadosPeca.garantia,
      dadosPeca.dtGarantia,
      dadosPeca.modalidade,
      dadosPeca.valor,
      dadosPeca.seiNum,
      dataHoje,
      '',                                  // data de alteração
      '',                                  // data de exclusão
      tipoItemEstoque_(dadosPeca.tipo),    // S: peça | produto
      dadosPeca.categoria || '',           // T: categoria (elétrica, hidráulica...)
      codigoBarras,                        // U: código de barras / QR
      dadosPeca.lotacao || ''              // V: lotação
    ];

    abaRegistroPecas.appendRow(linhaNova);
    gravarMinimoIdealPeca_(novoId, dadosPeca, qtdsEstoque);

    return { sucesso: true, mensagem: (tipoItemEstoque_(dadosPeca.tipo) === 'produto' ? "Material cadastrado" : "Peça cadastrada") + " com sucesso!", id: novoId };

  } catch (e) {
    Logger.log("Erro ao salvar peça: " + e.message);
    return { sucesso: false, mensagem: "Erro no servidor: " + e.message };
  }
}

/**
 * Estoque mínimo e quantidade ideal do cadastro vão para os parâmetros do
 * estoque (os mesmos do ⚙️ do Saldo). Só grava se a tela mandou os campos e
 * algo mudou; a unidade do item não é alterada.
 */
function gravarMinimoIdealPeca_(pecaId, dadosPeca, qtds) {
  if (dadosPeca.estoqueMinimo === undefined && dadosPeca.quantidadeIdeal === undefined) return;
  const atual = parametrosEstoque_()[pecaId] || { minimo: '', ideal: '', unidade: '' };
  if (atual.minimo === qtds.minimo && atual.ideal === qtds.ideal) return;
  garantirAbasEstoque_();
  gravarParametrosEstoque_(pecaId, qtds.minimo, atual.unidade || 'UN', qtds.ideal);
}

function buscarPecaPorId(id) {
  try {
    const idBuscado = Number(id);
    if (!idBuscado) return null;

    const dados = ReadParts();
    if (!dados) return null;

    for (let i = 0; i < dados.length; i++) {
      if (Number(dados[i][partsIdCol]) === idBuscado) {
        const linha = dados[i];
        const param = parametrosEstoque_()[idBuscado] || { minimo: '', ideal: '' };
        return {
          id: idBuscado,
          nome: String(linha[partsNameCol] || ''),
          marca: String(linha[partsBrandCol] || ''),
          modelo: String(linha[partsModelCol] || ''),
          capacidade: String(linha[partsCapacityCol] || ''),
          numero_serie: String(linha[partsNSCol] || ''),
          local: String(linha[partsLocalCol] || ''),
          fornecedor: String(linha[partsSuplierCol] || ''),
          notaFiscal: String(linha[partsNumNFCol] || ''),
          dataNotaFiscal: converterParaInputDate(linha[partsDtNFCol]),
          garantia: String(linha[partsGarantiaCol] || ''),
          dtGarantia: converterParaInputDate(linha[partsDtGarantiaCol]),
          modalidade: String(linha[partsModalidadeCol] || ''),
          valor: linha[partsValueCol],
          seiNum: String(linha[partsSEINumCol] || ''),
          tipo: tipoItemEstoque_(linha[partsTipoCol]),
          categoria: String(linha[partsCategoriaCol] || ''),
          codigoBarras: String(linha[partsCodigoBarrasCol] || ''),
          lotacao: String(linha[partsLotacaoCol] || ''),
          estoqueMinimo: param.minimo,
          quantidadeIdeal: param.ideal
        };
      }
    }

    return null;
  } catch (e) {
    Logger.log("Erro ao buscar peça por ID: " + e.message);
    return null;
  }
}

/**
 * Item ativo (outro que não idIgnorar) que já usa o código de barras:
 * { id, nome } ou null. Sem diferenciar maiúsculas.
 */
function codigoBarrasEmUso_(codigo, idIgnorar) {
  const c = String(codigo || '').trim().toLowerCase();
  if (!c) return null;
  const l = ReadParts().find(function (x) {
    return Number(x[partsIdCol]) !== Number(idIgnorar || 0) && !String(x[partsDtExclusaoCol] || '').trim() &&
      String(x[partsCodigoBarrasCol] || '').trim().toLowerCase() === c;
  });
  return l ? { id: Number(l[partsIdCol]), nome: String(l[partsNameCol] || '') } : null;
}

/**
 * Converte uma célula (Date, "yyyy-MM-dd" ou "dd/MM/yyyy") para o formato
 * "yyyy-MM-dd" exigido por <input type="date">. Devolve "" se não der pra
 * reconhecer o valor.
 */
function converterParaInputDate(valorCelula) {
  if (!valorCelula) return '';

  if (valorCelula instanceof Date) {
    return Utilities.formatDate(valorCelula, "GMT-3", "yyyy-MM-dd");
  }

  const texto = String(valorCelula).trim();
  if (!texto) return '';

  if (/^\d{4}-\d{2}-\d{2}$/.test(texto)) return texto;

  if (/^\d{2}\/\d{2}\/\d{4}$/.test(texto)) {
    const partes = texto.split('/');
    return partes[2] + '-' + partes[1] + '-' + partes[0];
  }

  return '';
}