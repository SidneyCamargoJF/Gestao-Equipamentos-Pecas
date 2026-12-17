// =====================================================
// CATEGORIAS DE PEÇA (elétrica, hidráulica, depósito, consumo...)
// Mesmo padrão de apps/Controller/Marcas/back/ConsultaMarcaFormHtml.js
// (cadastro rápido com reativação automática) + apps/01-Model/MarcasModel.js
// (desativar/reativar). Usada pelo "+" no Cadastro de Peça e pela tela de
// gestão (Cadastros > Categorias de Peça).
// =====================================================

function filtrarCategoriasPeca(criterios) {
  const dados = ReadCategoriasPeca();
  const nomeBuscado = (criterios && criterios.nome) ? String(criterios.nome).trim().toLowerCase() : '';
  const res = [];

  dados.forEach(linha => {
    const nome = String(linha[categoriaPecaNomeCol] || '').trim();
    if (!nome) return;
    if (nomeBuscado && !nome.toLowerCase().includes(nomeBuscado)) return;

    res.push({
      id: linha[categoriaPecaIdCol],
      nome: nome,
      desativada: !!String(linha[categoriaPecaDtExclusaoCol] || '').trim()
    });
  });

  res.sort((a, b) => (a.desativada ? 1 : 0) - (b.desativada ? 1 : 0));
  // excluídas: só para administrador que pedir
  return verExcluidos_(criterios) ? res : res.filter(c => !c.desativada);
}

function cadastrarCategoriaPeca(nomeInput) {
  const semAcesso = semPermissao_(['nav-marcas-view-categorias', 'nav-pecas']); if (semAcesso) return semAcesso;
  // trava: dois cadastros ao mesmo tempo não geram o mesmo ID
  return executarComLock(function () { return cadastrarCategoriaPeca_(nomeInput); });
}

function cadastrarCategoriaPeca_(nomeInput) {
  try {
    const nome = (nomeInput || '').toString().trim();
    if (!nome) return { sucesso: false, mensagem: 'Digite o nome da categoria.' };

    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const aba = ss.getSheetByName(categoriaPecaTableName);
    if (!aba) return { sucesso: false, mensagem: "Aba '" + categoriaPecaTableName + "' não foi encontrada no Banco de Dados." };

    const dados = ReadCategoriasPeca();
    const dataHoje = Utilities.formatDate(new Date(), 'GMT-3', 'dd/MM/yyyy');
    let linhaInativaEncontrada = -1;

    for (let i = 0; i < dados.length; i++) {
      const nomeTabela = String(dados[i][categoriaPecaNomeCol] || '').trim().toLowerCase();
      if (nomeTabela !== nome.toLowerCase()) continue;
      const estaDesativada = !!String(dados[i][categoriaPecaDtExclusaoCol] || '').trim();
      if (!estaDesativada) return { sucesso: false, mensagem: 'Esta categoria já está cadastrada e ativa no sistema.' };
      linhaInativaEncontrada = i + firstLineCategoriaPeca;
    }

    if (linhaInativaEncontrada !== -1) {
      aba.getRange(linhaInativaEncontrada, categoriaPecaDtExclusaoCol + 1).clearContent();
      aba.getRange(linhaInativaEncontrada, categoriaPecaDtAlteracaoCol + 1).setValue(dataHoje);
      aba.getRange(linhaInativaEncontrada, 1, 1, numColumnsCategoriaPeca).setBackground('#FFFFFF');
      return { sucesso: true, mensagem: 'Esta categoria já existia e foi reativada com sucesso!' };
    }

    // maior ID + 1 (não o da última linha, que muda se a aba for ordenada)
    const novoId = proximoIdColuna(aba, firstLineCategoriaPeca, categoriaPecaIdCol + 1);

    aba.appendRow([novoId, nome, dataHoje, '', '']);
    return { sucesso: true, mensagem: 'Categoria cadastrada com sucesso!', id: novoId };
  } catch (e) {
    return { sucesso: false, mensagem: 'Erro no servidor: ' + e.message };
  }
}

function editarCategoriaPeca(idInput, novoNome) {
  const semAcesso = semPermissao_('nav-marcas-view-categorias'); if (semAcesso) return semAcesso;
  try {
    const id = Number(idInput);
    if (!id) return { sucesso: false, mensagem: 'ID da categoria inválido.' };
    const nome = (novoNome || '').toString().trim();
    if (!nome) return { sucesso: false, mensagem: 'O nome da categoria não pode ser vazio.' };

    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const aba = ss.getSheetByName(categoriaPecaTableName);
    if (!aba) return { sucesso: false, mensagem: "Aba '" + categoriaPecaTableName + "' não foi encontrada no Banco de Dados." };

    const dados = ReadCategoriasPeca();
    const idx = dados.findIndex(l => Number(l[categoriaPecaIdCol]) === id);
    if (idx === -1) return { sucesso: false, mensagem: 'Categoria não encontrada.' };

    const linhaReal = idx + firstLineCategoriaPeca;
    const dataHoje = Utilities.formatDate(new Date(), 'GMT-3', 'dd/MM/yyyy');

    aba.getRange(linhaReal, categoriaPecaNomeCol + 1).setValue(nome);
    aba.getRange(linhaReal, categoriaPecaDtAlteracaoCol + 1).setValue(dataHoje);

    return { sucesso: true, mensagem: 'Categoria editada com sucesso.', id: id, nome: nome };
  } catch (e) {
    return { sucesso: false, mensagem: 'Erro no servidor: ' + e.message };
  }
}

/** Usada por ExcluirRegistro('tbl_categoria_peca', id) -- ver Model.js. */
function desativarCategoriaPeca(idInput) {
  const semAcesso = semPermissao_('nav-marcas-view-categorias'); if (semAcesso) return semAcesso;
  try {
    const id = Number(idInput);
    if (!id) return { sucesso: false, mensagem: 'ID da categoria inválido.' };

    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const aba = ss.getSheetByName(categoriaPecaTableName);
    if (!aba) return { sucesso: false, mensagem: "Aba '" + categoriaPecaTableName + "' não foi encontrada no Banco de Dados." };

    const dados = ReadCategoriasPeca();
    const idx = dados.findIndex(l => Number(l[categoriaPecaIdCol]) === id);
    if (idx === -1) return { sucesso: false, mensagem: 'Categoria não encontrada (ou já excluída).' };

    const linhaReal = idx + firstLineCategoriaPeca;
    const dataHoje = Utilities.formatDate(new Date(), 'GMT-3', 'dd/MM/yyyy');

    aba.getRange(linhaReal, categoriaPecaDtExclusaoCol + 1).setValue(dataHoje);
    aba.getRange(linhaReal, categoriaPecaDtAlteracaoCol + 1).setValue(dataHoje);
    aba.getRange(linhaReal, 1, 1, numColumnsCategoriaPeca).setBackground('#F4CCCC');

    return { sucesso: true, mensagem: 'Categoria excluída com sucesso.' };
  } catch (e) {
    return { sucesso: false, mensagem: 'Erro no servidor: ' + e.message };
  }
}

function reativarCategoriaPeca(idInput) {
  const semAcesso = semPermissao_('nav-marcas-view-categorias'); if (semAcesso) return semAcesso;
  try {
    const id = Number(idInput);
    if (!id) return { sucesso: false, mensagem: 'ID da categoria inválido.' };

    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const aba = ss.getSheetByName(categoriaPecaTableName);
    if (!aba) return { sucesso: false, mensagem: "Aba '" + categoriaPecaTableName + "' não foi encontrada no Banco de Dados." };

    const dados = ReadCategoriasPeca();
    const idx = dados.findIndex(l => Number(l[categoriaPecaIdCol]) === id);
    if (idx === -1) return { sucesso: false, mensagem: 'Categoria não encontrada.' };

    const linhaReal = idx + firstLineCategoriaPeca;
    const dataHoje = Utilities.formatDate(new Date(), 'GMT-3', 'dd/MM/yyyy');

    aba.getRange(linhaReal, categoriaPecaDtExclusaoCol + 1).clearContent();
    aba.getRange(linhaReal, categoriaPecaDtAlteracaoCol + 1).setValue(dataHoje);
    aba.getRange(linhaReal, 1, 1, numColumnsCategoriaPeca).setBackground('#FFFFFF');

    return { sucesso: true, mensagem: 'Categoria reativada com sucesso.' };
  } catch (e) {
    return { sucesso: false, mensagem: 'Erro no servidor: ' + e.message };
  }
}
