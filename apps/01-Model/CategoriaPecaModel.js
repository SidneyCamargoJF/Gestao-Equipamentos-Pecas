// Categoria da peça (elétrica, hidráulica, depósito, consumo...) -- lista
// aberta, a pessoa cadastra as que precisar. Mesmo padrão de MarcasModel.js
// (só nome, sem observação). Não confundir com o campo "Tipo" da peça
// (peça x produto adquirido) -- são eixos diferentes, ver partsTipoCol em
// PecasModel.js.
let categoriaPecaTableName = 'tbl_categoria_peca'
let firstLineCategoriaPeca = 3
let numColumnsCategoriaPeca = 5

let categoriaPecaIdCol = 0
let categoriaPecaNomeCol = 1
let categoriaPecaDtCadastroCol = 2
let categoriaPecaDtExclusaoCol = 3
let categoriaPecaDtAlteracaoCol = 4

// Só as categorias não excluídas -- para os selects dos cadastros.
function ReadCategoriasPecaAtivas() {
  return ReadCategoriasPeca().filter(function (l) { return l[categoriaPecaIdCol] !== '' && !String(l[categoriaPecaDtExclusaoCol] || '').trim(); });
}

function ReadCategoriasPeca() {
  const objRows = ReadSheet(categoriaPecaTableName, firstLineCategoriaPeca, numColumnsCategoriaPeca)

  objRows.forEach(item => {
    item[categoriaPecaDtCadastroCol] = isEmpty(item[categoriaPecaDtCadastroCol]) ? "" : dateToString(item[categoriaPecaDtCadastroCol])
    item[categoriaPecaDtExclusaoCol] = isEmpty(item[categoriaPecaDtExclusaoCol]) ? "" : dateToString(item[categoriaPecaDtExclusaoCol])
    item[categoriaPecaDtAlteracaoCol] = isEmpty(item[categoriaPecaDtAlteracaoCol]) ? "" : dateToString(item[categoriaPecaDtAlteracaoCol])
  })

  return objRows
}
