let LocalTableName = 'tbl_localizacao'
let firstLineLocal  = 3
let numColumnsLocal = 6

let localIdCol = 1
let localNameCol = 2
let localObservacaoCol = 3
let localDtCadastroCol = 4
let LocalDtExclusaoCol = 5
let LocalDtAlteracao = 6

// Só as localizações não excluídas, no mesmo formato de ReadLocations
// ([id, nome]) -- para os selects dos cadastros.
function ReadLocationsAtivas() {
  return ReadSheet(LocalTableName, firstLineLocal, numColumnsLocal)
    .filter(function (l) { return l[localIdCol - 1] !== '' && !String(l[LocalDtExclusaoCol - 1] || '').trim(); })
    .map(function (l) { return [l[localIdCol - 1], l[localNameCol - 1]]; });
}

function ReadLocations() {

  return ReadSheet('tbl_localizacao', 3, 2)
}

/**
 * Cadastra uma nova localização (só o nome). Chamado pelo botão "+" ao lado
 * do campo Localização nos cadastros de Peças e de Equipamentos.
 */
function cadastrarLocalizacao(nomeLocalizacaoInput) {
  const semAcesso = semPermissao_(['nav-marcas-view-localizacoes', 'nav-pecas', 'nav-equipamentos']); if (semAcesso) return semAcesso;
  // trava: dois cadastros ao mesmo tempo não geram o mesmo ID
  // mesmo cadastro da tela de Localizações: data na coluna certa e reativa
  // uma excluída com o mesmo nome (que não aparece na lista)
  return executarComLock(function () { return cadastrarLocalizacaoCompleta_(nomeLocalizacaoInput, ''); });
}

function cadastrarLocalizacao_(nomeLocalizacaoInput) {
  try {
    const nomeLocalizacao = (nomeLocalizacaoInput || "").toString().trim();

    if (nomeLocalizacao === "") {
      return { sucesso: false, mensagem: "Digite o nome da localização." };
    }

    const planilha = SpreadsheetApp.getActiveSpreadsheet();
    const abaLocalizacao = planilha.getSheetByName(LocalTableName);

    if (!abaLocalizacao) {
      return { sucesso: false, mensagem: "Aba '" + LocalTableName + "' não foi encontrada na planilha." };
    }

    const dadosExistentes = ReadLocations();
    const jaExiste = dadosExistentes.some(linha => String(linha[1] || "").trim().toLowerCase() === nomeLocalizacao.toLowerCase());

    if (jaExiste) {
      return { sucesso: false, mensagem: "Esta localização já está cadastrada." };
    }

    // maior ID + 1 (não o da última linha, que muda se a aba for ordenada)
    const novoId = proximoIdColuna(abaLocalizacao, firstLineLocal, 1);
    const dataHoje = Utilities.formatDate(new Date(), "GMT-3", "dd/MM/yyyy");

    abaLocalizacao.appendRow([novoId, nomeLocalizacao, dataHoje]);

    return { sucesso: true, mensagem: "Localização cadastrada com sucesso!", id: novoId };
  } catch (e) {
    return { sucesso: false, mensagem: "Erro no servidor: " + e.message };
  }
}


