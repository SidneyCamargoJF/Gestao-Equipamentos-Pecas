// =====================================================
// MODEL - ESTOQUE (menu Estoque)
// Saldo de cada peça/material do cadastro = soma das movimentações ativas.
// Constantes 0-based. Abas criadas sozinhas no primeiro uso
// (garantirAbasEstoque_) ou por criarTabelasNovasSeNecessario().
// =====================================================

// ===== tbl_estoque_movimentos =====
let estoqueMovTableName = 'tbl_estoque_movimentos'
let firstLineEstoqueMov = 3
let numColumnsEstoqueMov = 16

let movIdCol = 0
let movPecaIdCol = 1
let movTipoCol = 2              // 'entrada' | 'saida' | 'ajuste'
let movQuantidadeCol = 3        // entrada/saída: positiva; ajuste: diferença (+/-)
let movDataCol = 4              // dd/MM/yyyy
let movOrigemCol = 5            // 'nota_fiscal' | 'compra' | 'secao' | 'manual' | 'chamado' | 'equipamento'
let movOrigemIdCol = 6          // id da nota / do chamado / do equipamento
let movDocumentoCol = 7         // texto: "NF 1001", "Chamado #12", "Patrimônio 123"...
let movValorUnitCol = 8
let movObservacaoCol = 9
let movUsuarioCol = 10
let movDtCadastroCol = 11
let movDtExclusaoCol = 12       // estorno (exclusão lógica)
// Colunas novas, no fim da aba: de onde veio a entrada
let movFornecedorCol = 13       // N -- compra externa (e entradas de nota)
let movLotacaoCol = 14          // O -- recebido de outra seção: lotação (nome)
let movSetorCol = 15            // P -- recebido de outra seção: setor (nome, opcional)

const CABECALHO_ESTOQUE_MOV = ['ID', 'PECA_ID', 'TIPO', 'QUANTIDADE', 'DATA', 'ORIGEM', 'ORIGEM_ID', 'DOCUMENTO',
  'VALOR_UNITARIO', 'OBSERVACAO', 'USUARIO', 'DATA_CADASTRO', 'DATA_EXCLUSAO', 'FORNECEDOR', 'LOTACAO', 'SETOR']

// ===== tbl_estoque_parametros: mínimo, ideal e unidade por item =====
let estoqueParamTableName = 'tbl_estoque_parametros'
let firstLineEstoqueParam = 3
let numColumnsEstoqueParam = 6

let paramIdCol = 0
let paramPecaIdCol = 1
let paramMinimoCol = 2
let paramUnidadeCol = 3
let paramDtAlteracaoCol = 4
let paramIdealCol = 5             // quantidade ideal ('' = usa o mínimo): até onde repor ao fazer o pedido

const CABECALHO_ESTOQUE_PARAM = ['ID', 'PECA_ID', 'ESTOQUE_MINIMO', 'UNIDADE', 'DATA_ALTERACAO', 'QUANTIDADE_IDEAL']

// Aba criada antes das colunas novas: completa as colunas e o cabeçalho
function garantirColunasEstoqueMov_(aba) {
  if (!aba) return;
  if (aba.getMaxColumns() < numColumnsEstoqueMov) aba.insertColumnsAfter(aba.getMaxColumns(), numColumnsEstoqueMov - aba.getMaxColumns());
  const linhaCab = linhaCabecalhoAba_(aba, numColumnsEstoqueMov);
  [movFornecedorCol, movLotacaoCol, movSetorCol].forEach(function (c) {
    const cab = aba.getRange(linhaCab, c + 1);
    if (!String(cab.getValue() || '').trim()) cab.setValue(CABECALHO_ESTOQUE_MOV[c]);
  });
}

// Aba criada antes da QUANTIDADE_IDEAL: completa a coluna e o cabeçalho
function garantirColunasEstoqueParam_(aba) {
  if (!aba) return;
  if (aba.getMaxColumns() < numColumnsEstoqueParam) aba.insertColumnsAfter(aba.getMaxColumns(), numColumnsEstoqueParam - aba.getMaxColumns());
  const cab = aba.getRange(linhaCabecalhoAba_(aba, numColumnsEstoqueParam), paramIdealCol + 1);
  if (!String(cab.getValue() || '').trim()) cab.setValue(CABECALHO_ESTOQUE_PARAM[paramIdealCol]);
}

function ReadEstoqueMovimentos() { return lerAbaDatas_(estoqueMovTableName, firstLineEstoqueMov, numColumnsEstoqueMov) }
function ReadEstoqueParametros() { return lerAbaDatas_(estoqueParamTableName, firstLineEstoqueParam, numColumnsEstoqueParam) }
