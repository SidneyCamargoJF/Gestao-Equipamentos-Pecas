function showFornecedor() {
  const form = HtmlService.createTemplateFromFile("apps/Controller/Fornecedor/consulta/ConsultaFornecedorForm");
  const showForm = form.evaluate().setSandboxMode(HtmlService.SandboxMode.IFRAME);
  showForm.setTitle("Consulta de Fornecedor").setHeight(900).setWidth(1400);
  SpreadsheetApp.getUi().showModalDialog(showForm, "Consulta de Fornecedor");
}

function filtrarFornecedores(criterios) {
  let dados = ReadSuppliers();
  let res = [];

  let cnpjBuscado = (criterios && criterios.cnpj) ? String(criterios.cnpj).replace(/[^A-Za-z0-9]/g, '').toUpperCase() : "";
  let razaoBuscada = (criterios && criterios.razaoSocial) ? String(criterios.razaoSocial).trim().toLowerCase() : "";
  let fantasiaBuscada = (criterios && criterios.nomeFantasia) ? String(criterios.nomeFantasia).trim().toLowerCase() : "";
  let estadoBuscado = (criterios && criterios.estado) ? String(criterios.estado).trim().toLowerCase() : "";
  let cidadeBuscada = (criterios && criterios.cidade) ? String(criterios.cidade).trim().toLowerCase() : "";
  // 'prestador' | 'distribuidor' | 'interno' | '' (todos)
  let tipoBuscado = (criterios && criterios.tipo) ? String(criterios.tipo).trim().toLowerCase() : "";
  const verExcluidos = verExcluidos_(criterios);

  for (let i = 0; i < dados.length; i++) {
    let colCNPJ = String(dados[i][5] || '').replace(/[^A-Za-z0-9]/g, '').toUpperCase();
    let colRazaoSocial = String(dados[i][3] || '').trim().toLowerCase();
    let colNomeFantasia = String(dados[i][4] || '').trim().toLowerCase();
    let colEstado = String(dados[i][17] || '').trim().toLowerCase();
    let colCidade = String(dados[i][16] || '').trim().toLowerCase();
    let colStatus = String(dados[i][21] || '').trim().toLowerCase();
    let desativado = (colStatus === 'inativo');
    if (desativado && !verExcluidos) continue;   // excluídos: só administrador que pedir
    let prestadorServico = String(dados[i][1] || '').trim().toLowerCase() === 'sim';
    let distribuidorProdutos = String(dados[i][2] || '').trim().toLowerCase() === 'sim';
    let interno = String(dados[i][23] || '').trim().toLowerCase() === 'sim';

    // Campo único de nome busca em Razão Social OU Nome Fantasia (o cliente manda
    // o mesmo texto digitado nos dois critérios) -- por isso é OR, não AND.
    let termoNomeBuscado = razaoBuscada || fantasiaBuscada;

    let cCNPJ  = (cnpjBuscado === ""       || colCNPJ.includes(cnpjBuscado));
    let cNome  = (termoNomeBuscado === ""  || colRazaoSocial.includes(termoNomeBuscado) || colNomeFantasia.includes(termoNomeBuscado));
    let cEstado = (estadoBuscado === ""    || colEstado.includes(estadoBuscado));
    let cCidade = (cidadeBuscada === ""    || colCidade.includes(cidadeBuscada));
    let cTipo = (tipoBuscado === "")
      || (tipoBuscado === "prestador" && prestadorServico)
      || (tipoBuscado === "distribuidor" && distribuidorProdutos)
      || (tipoBuscado === "interno" && interno);

    if(cCNPJ && cNome && cEstado && cCidade && cTipo) {
      res.push({
        id: dados[i][0],
        cnpj: dados[i][5],
        razaoSocial: dados[i][3],
        nomeFantasia: dados[i][4],
        telefone: dados[i][9] || dados[i][10] || '',
        email: dados[i][8],
        estado: dados[i][17],
        cidade: dados[i][16],
        desativado: desativado,
        prestadorServico: prestadorServico,
        distribuidorProdutos: distribuidorProdutos,
        interno: interno
      });
    }
  }

  // Fornecedores desativados sempre por último na lista.
  res.sort((a, b) => (a.desativado ? 1 : 0) - (b.desativado ? 1 : 0));

  return res;
}

/**
 * Busca um fornecedor por ID com TODOS os campos (pro "ver detalhes" da
 * Consulta) -- diferente de filtrarFornecedores(), que só traz um resumo
 * pra tabela. Mesmos índices de array já usados em filtrarFornecedores()
 * acima (0-based, batendo com a ordem real das colunas da planilha).
 */
function buscarFornecedorDetalhado(idInput) {
  try {
    const idBuscado = Number(idInput);
    if (!idBuscado) {
      return { sucesso: false, mensagem: "ID do fornecedor inválido." };
    }

    const dados = ReadSuppliers();

    for (let i = 0; i < dados.length; i++) {
      if (Number(dados[i][0]) === idBuscado) {
        const linha = dados[i];
        return {
          sucesso: true,
          fornecedor: {
            id: linha[0],
            prestadorServico: String(linha[1] || '').trim().toLowerCase() === 'sim',
            distribuidorProdutos: String(linha[2] || '').trim().toLowerCase() === 'sim',
            razaoSocial: linha[3],
            nomeFantasia: linha[4],
            cnpj: linha[5],
            inscEstadual: linha[6],
            inscMunicipal: linha[7],
            email: linha[8],
            telefone: linha[9],
            celular: linha[10],
            whatsapp: linha[11],
            cep: linha[12],
            logradouro: linha[13],
            numero: linha[14],
            bairro: linha[15],
            cidade: linha[16],
            estado: linha[17],
            complemento: linha[18],
            contato: linha[22] || '',
            interno: String(linha[23] || '').trim().toLowerCase() === 'sim',
            dtCadastro: linha[19],
            dtAlteracao: linha[20],
            desativado: String(linha[21] || '').trim().toLowerCase() === 'inativo'
          }
        };
      }
    }

    return { sucesso: false, mensagem: "Fornecedor não encontrado." };
  } catch (e) {
    return { sucesso: false, mensagem: "Erro no servidor: " + e.message };
  }
}

/**
 * Desativa (soft-delete) um fornecedor: marca a coluna Status como "Inativo",
 * grava a data de alteração e pinta a linha de vermelho na planilha -- mesmo
 * padrão usado em desativarPeca() (ConsultaPeca.js). Não remove a linha.
 * Retorna { sucesso: boolean, mensagem: string }
 */
function desativarFornecedor(idInput) {
  const semAcesso = semPermissao_('nav-fornecedores'); if (semAcesso) return semAcesso;
  try {
    const idBuscado = Number(idInput);
    if (!idBuscado) {
      return { sucesso: false, mensagem: "ID do fornecedor inválido." };
    }

    const planilha = SpreadsheetApp.getActiveSpreadsheet();
    const abaTabelaFornecedor = planilha.getSheetByName(supplierTableName);
    if (!abaTabelaFornecedor) {
      return { sucesso: false, mensagem: "Aba 'tbl_fornecedor' não foi encontrada no Banco de Dados." };
    }

    const dados = ReadSuppliers();

    for (let i = 0; i < dados.length; i++) {
      if (Number(dados[i][0]) === idBuscado) {
        const linhaReal = i + firstLineSupplier;
        const dataAtual = Utilities.formatDate(new Date(), "GMT-3", "dd/MM/yyyy");

        abaTabelaFornecedor.getRange(linhaReal, supplierDtAlteracaoCol).setValue(dataAtual);
        garantirColunasFornecedor_(abaTabelaFornecedor);
        abaTabelaFornecedor.getRange(linhaReal, supplierStatusCol).setValue("Inativo");
        abaTabelaFornecedor.getRange(linhaReal, 1, 1, numColumnsupplier).setBackground("#F4CCCC");

        return { sucesso: true, mensagem: "Fornecedor excluído com sucesso." };
      }
    }

    return { sucesso: false, mensagem: "Fornecedor não encontrado (ID " + idBuscado + ")." };
  } catch (e) {
    return { sucesso: false, mensagem: "Erro no servidor: " + e.message };
  }
}

/**
 * Reativa um fornecedor previamente desativado: volta o Status pra "Ativo",
 * grava a data de alteração e remove o fundo vermelho da linha.
 * Retorna { sucesso: boolean, mensagem: string }
 */
function reativarFornecedor(idInput) {
  const semAcesso = semPermissao_('nav-fornecedores'); if (semAcesso) return semAcesso;
  try {
    const idBuscado = Number(idInput);
    if (!idBuscado) {
      return { sucesso: false, mensagem: "ID do fornecedor inválido." };
    }

    const planilha = SpreadsheetApp.getActiveSpreadsheet();
    const abaTabelaFornecedor = planilha.getSheetByName(supplierTableName);
    if (!abaTabelaFornecedor) {
      return { sucesso: false, mensagem: "Aba 'tbl_fornecedor' não foi encontrada no Banco de Dados." };
    }

    const dados = ReadSuppliers();

    for (let i = 0; i < dados.length; i++) {
      if (Number(dados[i][0]) === idBuscado) {
        const linhaReal = i + firstLineSupplier;
        const dataAtual = Utilities.formatDate(new Date(), "GMT-3", "dd/MM/yyyy");

        abaTabelaFornecedor.getRange(linhaReal, supplierDtAlteracaoCol).setValue(dataAtual);
        garantirColunasFornecedor_(abaTabelaFornecedor);
        abaTabelaFornecedor.getRange(linhaReal, supplierStatusCol).setValue("Ativo");
        abaTabelaFornecedor.getRange(linhaReal, 1, 1, numColumnsupplier).setBackground("#FFFFFF");

        return { sucesso: true, mensagem: "Fornecedor reativado com sucesso." };
      }
    }

    return { sucesso: false, mensagem: "Fornecedor não encontrado (ID " + idBuscado + ")." };
  } catch (e) {
    return { sucesso: false, mensagem: "Erro no servidor: " + e.message };
  }
}
