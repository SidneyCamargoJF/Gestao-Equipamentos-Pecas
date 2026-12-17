let supplierTableName = 'tbl_fornecedor'
let firstLineSupplier  = 3
let numColumnsupplier = 24

// Ordem real das colunas na planilha (reorganizada pelo usuário: Prestador/
// Distribuidor logo após o ID, datas de cadastro/alteração quase no final,
// Status por último).
let supplierIdCol = 1
let supplierPrestadorServicoCol = 2
let supplierDistribuidorProdutosCol = 3
let supplierRazaoSocialCol = 4
let supplierNameCol = 5
let supplierCNPJCol = 6
let supplierInscEstadualCol = 7
let supplierInscMunicipalCol = 8
let supplierEmailCol = 9
let supplierTelefoneCol = 10
let supplierCelularCol = 11
let supplierWhatsappCol = 12
let supplierCEPCol = 13
let supplierLogradouroCol = 14
let supplierNumeroCol = 15
let supplierBairroCol = 16
let supplierCidadeCol = 17
let supplierEstadoCol = 18
let supplierComplementoCol = 19
let supplierDtCadastroCol = 20
let supplierDtAlteracaoCol = 21
let supplierStatusCol = 22
let supplierContatoCol = 23   // W - nome da pessoa de contato (coluna nova, no fim da aba)
let supplierInternoCol = 24   // X - tipo "Interno": outra seção do próprio órgão ('Sim' ou vazio)

// Abas antigas ainda sem as colunas CONTATO e INTERNO: cria antes de gravar (a migração
// também cria; isto evita erro de gravação antes de rodá-la).
function garantirColunasFornecedor_(aba) {
  if (!aba) return;
  if (aba.getMaxColumns() < numColumnsupplier) aba.insertColumnsAfter(aba.getMaxColumns(), numColumnsupplier - aba.getMaxColumns());
  const linha = linhaCabecalhoAba_(aba, numColumnsupplier);
  [[supplierContatoCol, 'CONTATO'], [supplierInternoCol, 'INTERNO']].forEach(function (c) {
    const cab = aba.getRange(linha, c[0]);
    if (!String(cab.getValue() || '').trim()) cab.setValue(c[1]);
  });
}

// Só os fornecedores ativos (status diferente de "Inativo") -- para os
// selects dos cadastros. Mesmo formato de ReadSuppliers.
function ReadSuppliersAtivos() {
  return ReadSuppliers().filter(function (l) {
    return l[supplierIdCol - 1] !== '' && String(l[supplierStatusCol - 1] || '').trim().toLowerCase() !== 'inativo';
  });
}

function ReadSuppliers() {

  const dados = ReadSheet(supplierTableName, firstLineSupplier, numColumnsupplier)

  return dados.map(linha =>
    linha.map(valor => (valor instanceof Date) ? dateToString(valor) : valor)
  );
}


