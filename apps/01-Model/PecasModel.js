let PartsTableName = 'tbl_pecas'
let firstLineParts  = 3
let numColumnsParts = 22

let partsIdCol = 0
let partsNameCol  = 1
let partsBrandCol = 2
let partsModelCol = 3
let partsCapacityCol = 4
let partsNSCol = 5
let partsLocalCol = 6
let partsSuplierCol = 7
let partsNumNFCol = 8
let partsDtNFCol = 9
let partsGarantiaCol = 10
let partsDtGarantiaCol = 11
let partsModalidadeCol = 12
let partsValueCol = 13
let partsSEINumCol = 14
let partsDtCadastroCol = 15
let partsDtAlteracaoCol = 16
let partsDtExclusaoCol = 17
// S -- 'peca' | 'produto' (nas telas: "Material de consumo"); vazio = peça.
// Coluna nova, no fim da aba.
let partsTipoCol = 18
// T -- categoria da peça (elétrica, hidráulica, depósito, consumo...), lista
// aberta cadastrada em tbl_categoria_peca (ver CategoriaPecaModel.js). Não
// confundir com partsTipoCol acima (peça x produto) -- eixos diferentes.
let partsCategoriaCol = 19
// U -- código de barras / QR Code do item (EAN da embalagem ou etiqueta),
// lido nas telas rápidas de estoque (Baixa e Inventário). Coluna nova, no fim da aba.
let partsCodigoBarrasCol = 20
// V -- lotação (nome, de tbl_lotacoes) onde o item está. Coluna nova, no fim da aba.
let partsLotacaoCol = 21

// 'produto' ou 'peca' (padrão)
function tipoItemEstoque_(valor) {
  return String(valor || '').trim().toLowerCase() === 'produto' ? 'produto' : 'peca'
}

function ReadParts() {

  objRows = ReadSheet(PartsTableName, firstLineParts, numColumnsParts)

  return objRows
}
// Encontrar a marca a partir do id 


