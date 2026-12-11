// Lotações e os setores de cada lotação (Cadastros > Lotações e Setores).
// tbl_setores.LOTACAO_ID -> tbl_lotacoes.ID. Em tbl_usuarios ficam os nomes
// (LOTACAO e SETOR), como já era; renomear aqui atualiza os usuários.
let lotacoesTableName = 'tbl_lotacoes'
let firstLineLotacoes = 3
let numColumnsLotacoes = 5
const CABECALHO_LOTACOES = ['ID', 'NOME', 'DATA_CADASTRO', 'DATA_EXCLUSAO', 'DATA_ALTERACAO'];

let lotacaoIdCol = 0
let lotacaoNomeCol = 1
let lotacaoDtCadastroCol = 2
let lotacaoDtExclusaoCol = 3
let lotacaoDtAlteracaoCol = 4

let setoresTableName = 'tbl_setores'
let firstLineSetores = 3
let numColumnsSetores = 6
const CABECALHO_SETORES = ['ID', 'LOTACAO_ID', 'NOME', 'DATA_CADASTRO', 'DATA_EXCLUSAO', 'DATA_ALTERACAO'];

let setorIdCol = 0
let setorLotacaoIdCol = 1
let setorNomeCol = 2
let setorDtCadastroCol = 3
let setorDtExclusaoCol = 4
let setorDtAlteracaoCol = 5

function ReadLotacoes_() { return ReadSheetSeExistir(lotacoesTableName, firstLineLotacoes, numColumnsLotacoes); }

function ReadSetores_() { return ReadSheetSeExistir(setoresTableName, firstLineSetores, numColumnsSetores); }
