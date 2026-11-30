// =====================================================
// MODEL - PEDIDOS (Compras > Pedidos)
// Pedido é só intenção/relatório de compra -- NÃO gera entrada de estoque
// sozinho (a entrada de verdade continua vindo de Nota Fiscal, quando a
// mercadoria chega de fato). Constantes 0-based. Abas criadas sozinhas no
// primeiro uso (garantirAbasPedidos_) ou por executarMigracoes().
// =====================================================

// ===== tbl_pedidos: cabeçalho do pedido =====
let pedidosTableName = 'tbl_pedidos'
let firstLinePedidos = 3
let numColumnsPedidos = 9

let pedidoIdCol = 0
let pedidoDataCol = 1            // dd/MM/yyyy
let pedidoStatusCol = 2          // 'aberto' | 'enviado' | 'recebido' | 'cancelado'
let pedidoObservacaoCol = 3
let pedidoUsuarioCol = 4
let pedidoValorTotalCol = 5
let pedidoDtCadastroCol = 6
let pedidoDtAlteracaoCol = 7
let pedidoDtExclusaoCol = 8

const CABECALHO_PEDIDOS = ['ID', 'DATA_PEDIDO', 'STATUS', 'OBSERVACAO', 'USUARIO', 'VALOR_TOTAL', 'DATA_CADASTRO', 'DATA_ALTERACAO', 'DATA_EXCLUSAO']

const STATUS_PEDIDO = { aberto: 'Aberto', enviado: 'Enviado', recebido: 'Recebido', cancelado: 'Cancelado' }

// ===== tbl_pedidos_itens: um produto por linha dentro do pedido =====
let pedidoItensTableName = 'tbl_pedidos_itens'
let firstLinePedidoItens = 3
let numColumnsPedidoItens = 10

let pedidoItemIdCol = 0
let pedidoItemPedidoIdCol = 1
let pedidoItemPecaIdCol = 2
let pedidoItemFornecedorCol = 3
let pedidoItemQuantidadeCol = 4
let pedidoItemPrecoUnitCol = 5
let pedidoItemSaldoMomentoCol = 6          // saldo de estoque no momento em que o pedido foi gerado
let pedidoItemMinimoMomentoCol = 7         // estoque mínimo no momento (pode ter mudado depois -- é histórico)
let pedidoItemObservacaoCol = 8
let pedidoItemDtExclusaoCol = 9

const CABECALHO_PEDIDOS_ITENS = ['ID', 'PEDIDO_ID', 'PECA_ID', 'FORNECEDOR', 'QUANTIDADE', 'PRECO_UNITARIO',
  'SALDO_NO_MOMENTO', 'ESTOQUE_MINIMO_NO_MOMENTO', 'OBSERVACAO', 'DATA_EXCLUSAO']

function ReadPedidos() { return lerAbaDatas_(pedidosTableName, firstLinePedidos, numColumnsPedidos) }
function ReadPedidosItens() { return lerAbaDatas_(pedidoItensTableName, firstLinePedidoItens, numColumnsPedidoItens) }
