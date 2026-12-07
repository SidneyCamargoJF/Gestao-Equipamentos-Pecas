function ReadSheet(table, firstLine, columns) {
  const ss = SpreadsheetApp.getActive();
  const sheetSS = ss.getSheetByName(table);

  let lastLine = sheetSS.getLastRow();

  if ((lastLine === 0) || (lastLine === (firstLine -1))) {
    return Array()
  }

  // Coluna nova no código antes da migração criar na aba: se a grade da aba
  // for menor que o pedido, lê o que existe e completa com vazio (em vez de
  // dar erro e derrubar a tela).
  const largura = Math.min(columns, sheetSS.getMaxColumns());
  const valores = sheetSS.getRange(firstLine, 1, lastLine -firstLine +1, largura).getValues();
  if (largura === columns) return valores;
  return valores.map(linha => linha.concat(new Array(columns - largura).fill('')));
 
}

// Igual ReadSheet, mas devolve [] se a aba não existir ou não tiver dados --
// usado nas abas novas (tbl_contratos_sla, tbl_chamado_checklist) pra que a
// ausência delas não derrube telas que já funcionavam.
function ReadSheetSeExistir(table, firstLine, columns) {
  const aba = SpreadsheetApp.getActive().getSheetByName(table);
  if (!aba) return [];
  const lastLine = aba.getLastRow();
  if (lastLine < firstLine) return [];
  return aba.getRange(firstLine, 1, lastLine - firstLine + 1, columns).getValues();
}

function filterMultipleColumns(table, conditions = [], startLine = 3, numColumns = 2) {
  const tab = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(table);
  const numRows = tab.getLastRow() - startLine;
  
  const intervaloRows = tab.getRange(startLine, firstColumn, numRows, numColumns); 
  const dados = intervaloRows.getValues();
  
  // 2. Monta os critérios
  var criterioColunaA = "Ativo";
  var termoPesquisa = "Londrina";
  
  // 3. Aplique o filtro usando os índices das colunas (0 = Coluna A, 1 = Coluna B, etc.)
  let dadosFiltrados = dados.filter(function(linha) {

    for ( let i = 0 ; i <= numRows; i++ ) {
      condition[2]  (conditions[2] == "" || conditions[2] == linha[i][2] )
    }
    let condicao1 = linha[0] === criterioColunaA; // Coluna A
    let condicao2 = linha[1].toString().includes(termoPesquisa) || linha[2].toString().includes(termoPesquisa); 
    
    return condicao1 && condicao2;
  });
}

function FindContext(table, context, firstLine, numColumns) {
  return ReadSheetColumns(table, firstLine, numColumns, context, true)
}

function SearchContext(table, context, firstLine, numColumns) {

  return ReadSheetColumns(table, firstLine, numColumns, context, false)
}

function ReadSheetColumns(sheetName, startLine, numColumns, context, fixed = false) {
  var planilha = SpreadsheetApp.getActiveSpreadsheet();
  var aba = planilha.getSheetByName(sheetName); // Nome da sua aba
  
  // Define a coluna (coluna firstColumn), da linha startLine até a última linha preenchida e a quantidade de colunas (numColumns)
  var numRows = aba.getLastRow() - startLine;
  var intervaloColuna = aba.getRange(startLine, firstColumn, numRows, numColumns); 
  
  // Cria o localizador restrito à coluna e busca o contexto exato
  var encontrador = intervaloColuna.createTextFinder(context);
  encontrador.matchEntireCell(fixed); // Exige que a célula seja exatamente o contexto (true) ou não (false)
  
  var resultado = encontrador.findNext();
  
  if (resultado) {
    // Opcional: Seleciona a célula na planilha
    resultado.activate();
  }
}
 
// Cada desativar* checa o menu da sua tela (semPermissao_, LoginBackend.js).
function ExcluirRegistro( table, id ) {

  if (table === 'tbl_marca') {
    return (desativarMarca(id))
  }
  if (table === 'tbl_localizacao') {
    return (desativarLocalizacao(id))
  }
  if (table === 'tbl_categoria_peca') {
    return (desativarCategoriaPeca(id))
  }
  return { sucesso: false, mensagem: 'Tabela não reconhecida para exclusão.' };

}

function readContext ( table, criterios ) {

  if (table === 'tbl_equipment') {
    return
  }
}