// =====================================================
// MODEL - tbl_contratos_prazos
// Prazos descritos do contrato (ex.: "iniciar os procedimentos corretivos
// em até 2 dias úteis"). Cada prazo pode calcular o prazo de atendimento
// ou de solução dos chamados do tipo escolhido; quando calcula, substitui
// a tabela de SLA por prioridade (tbl_contratos_sla) para aquele prazo.
// Constantes 0-based (índice direto no array de ReadContractsPrazos();
// use col + 1 em getRange).
// =====================================================

let contractsPrazosTableName = 'tbl_contratos_prazos'
let firstLineContractsPrazos = 3
let numColumnsContractsPrazos = 11

let contractsPrazosIdCol = 0
let contractsPrazosIdContratoCol = 1
let contractsPrazosDescricaoCol = 2
let contractsPrazosQuantidadeCol = 3
let contractsPrazosUnidadeCol = 4       // horas | horas_uteis | dias_corridos | dias_uteis
let contractsPrazosContagemCol = 5      // abertura | dia_util_seguinte | realizacao
let contractsPrazosTipoChamadoCol = 6   // '' = todos | corretiva | preventiva | ... (valores do Tipo do chamado)
let contractsPrazosUsoCol = 7           // atendimento | solucao | registro
let contractsPrazosDataCadastroCol = 8
let contractsPrazosDataAlteracaoCol = 9
let contractsPrazosDataExclusaoCol = 10

const CABECALHO_CONTRATOS_PRAZOS = ['ID', 'CONTRATO_ID', 'DESCRICAO', 'QUANTIDADE', 'UNIDADE', 'CONTAGEM', 'TIPO_CHAMADO', 'USO',
  'DATA_CADASTRO', 'DATA_ALTERACAO', 'DATA_EXCLUSAO']

const UNIDADES_PRAZO_CONTRATO = ['horas', 'horas_uteis', 'dias_corridos', 'dias_uteis']
const CONTAGENS_PRAZO_CONTRATO = ['abertura', 'dia_util_seguinte', 'realizacao']
const USOS_PRAZO_CONTRATO = ['atendimento', 'solucao', 'registro']

function ReadContractsPrazos() {
  const objRows = ReadSheetSeExistir(contractsPrazosTableName, firstLineContractsPrazos, numColumnsContractsPrazos)

  return objRows.map(linha =>
    linha.map(valor => (valor instanceof Date) ? dateToString(valor) : valor)
  )
}
