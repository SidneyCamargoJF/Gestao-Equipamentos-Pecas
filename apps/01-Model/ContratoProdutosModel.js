// =====================================================
// MODEL - tbl_contratos_itens_incluidos (antiga tbl_contratos_produtos)
// Itens incluídos no contrato (produtos, peças, materiais que fazem parte
// da contratação -- não podem ser cobrados à parte). Na tela: aba
// "Itens incluídos". Os nomes internos (contractsProdutos...) ficaram.
// Constantes 0-based (índice direto no array do Read*(); use col + 1
// em getRange).
// =====================================================

let contractsProdutosTableName = 'tbl_contratos_itens_incluidos'
const ABA_ITENS_INCLUIDOS_ANTIGA = 'tbl_contratos_produtos'
let firstLineContractsProdutos = 3
let numColumnsContractsProdutos = 5

let contractsProdutosIdCol = 0
let contractsProdutosIdContratoCol = 1
let contractsProdutosNomeCol = 2
let contractProdutosDataCadastroCol = 3
let contractsProdutosDataExclusaoCol = 4

// Planilhas antigas: renomeia a aba tbl_contratos_produtos para o nome novo
// (uma vez só; os dados não mudam). Chamado antes de ler/gravar e na migração.
function garantirNomeAbaItensIncluidos_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  if (ss.getSheetByName(contractsProdutosTableName)) return;
  const antiga = ss.getSheetByName(ABA_ITENS_INCLUIDOS_ANTIGA);
  if (antiga) antiga.setName(contractsProdutosTableName);
}

function ReadContractsProdutos() {
  garantirNomeAbaItensIncluidos_()
  const objRows = ReadSheet(contractsProdutosTableName, firstLineContractsProdutos, numColumnsContractsProdutos)

  return objRows.map(linha =>
    linha.map(valor => (valor instanceof Date) ? dateToString(valor) : valor)
  )
}
