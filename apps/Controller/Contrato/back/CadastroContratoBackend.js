const contratoAnexosTableName = 'tbl_contratos_anexos';
const firstLineContratoAnexos = 3;
const numColumnsContratoAnexos = 8;

function adicionarAnexoContrato(contratoId, tipo, arquivo) {
  const semAcesso = semPermissao_('nav-contratos-form'); if (semAcesso) return semAcesso;
  return adicionarAnexoGenerico_({
    tabelaAnexos: contratoAnexosTableName,
    idRegistro: contratoId,
    tipo: tipo,
    arquivo: arquivo,
    firstLine: firstLineContratoAnexos,
    numColumns: numColumnsContratoAnexos
  });
}

function buscarAnexosContrato(contratoId) {
  return buscarAnexosGenerico(contratoAnexosTableName, contratoId, firstLineContratoAnexos, numColumnsContratoAnexos);
}

function excluirAnexoContrato(anexoId) {
  const semAcesso = semPermissao_('nav-contratos-form'); if (semAcesso) return semAcesso;
  return executarComLock(function () {
    return excluirAnexoGenerico_(contratoAnexosTableName, anexoId, firstLineContratoAnexos, numColumnsContratoAnexos);
  });
}

function buscarFornecedoresParaEmpresa() {
  return ReadSuppliers()
    .filter(function (l) {
      return l[0] && String(l[21] || '').trim().toLowerCase() !== 'inativo';
    })
    .map(function (l) {
      return {
        nome: l[3] || l[4] || '',
        telefone: l[9] || l[10] || '',
        email: l[8] || '',
        contato: l[22] || ''
      };
    })
    .filter(function (f) { return f.nome; });
}

// Roda fn() e devolve o resultado; se der erro, loga qual bloco/contrato
// falhou e devolve [] em vez de derrubar buscarContratoParaEdicao inteiro.
function tentarListaContrato_(nomeBloco, contratoId, fn) {
  try {
    return fn();
  } catch (e) {
    console.error('buscarContratoParaEdicao: bloco "' + nomeBloco + '" falhou pro contrato ID ' + contratoId + ': ' + e.message);
    return [];
  }
}

// Busca um contrato completo
function buscarContratoParaEdicao(idInput) {
  try {
    const idBuscado = Number(idInput);
    const todasLinhas = ReadContracts();
    const linha = todasLinhas.find(function (l) { return Number(l[contractIdCol]) === idBuscado; });
    if (!linha) {
      // Log pra diferenciar "ID realmente não existe" de "tem um ID
      // parecido/duplicado" -- aparece no console do navegador (espelhado
      // pelo HtmlService) e também nas Execuções do Apps Script.
      console.error('buscarContratoParaEdicao: ID buscado=' + idBuscado + ' (recebido="' + idInput + '") não bateu com nenhuma linha. IDs existentes em tbl_contratos: [' +
        todasLinhas.map(function (l) { return l[contractIdCol]; }).join(', ') + ']');
      return null;
    }

    const equipamentos = tentarListaContrato_('equipamentos', idBuscado, function () {
      const equipamentosTodos = ReadEquipments();
      return ReadContractsEquipaments()
        .filter(function (l) {
          return Number(l[contractsEquipamentsIdContratoCol]) === idBuscado && !l[contractsEquipamentsDataExclusaoCol];
        })
        .map(function (l) {
          const idEquip = Number(l[contractEquipamentsIdEquipamentCol]);
          const equip = equipamentosTodos.find(function (e) { return Number(e[0]) === idEquip; });
          if (!equip) return null;
          return {
            equipamento: equip[1] || '',
            marca: equip[2] || '',
            capacidade: equip[3] || '',
            modelo: equip[4] || '',
            patrimonio: equip[5] || '',
            localizacao: equip[7] || ''
          };
        })
        .filter(function (e) { return e !== null; });
    });

    const servicos = tentarListaContrato_('servicos', idBuscado, function () {
      return ReadContractsServicos()
        .filter(function (l) {
          return Number(l[contractsServicosIdContratoCol]) === idBuscado && !l[contractsServicosDataExclusaoCol];
        })
        .map(function (l) {
          return {
            tipoManutencao: l[contractsServicosTipoManutencaoCol] || '',
            categoria: l[contractsServicosCategoriaCol] || '',
            tipo: l[contractsServicosTipoCol] || '',
            capacidade: l[contractsServicosCapacidadeCol] || '',
            periodicidade: l[contractsServicosPeriodicidadeCol] || '',
            valorUnitario: lerValorUnitarioServico(l)
          };
        });
    });

    const produtos = tentarListaContrato_('produtos', idBuscado, function () {
      return ReadContractsProdutos()
        .filter(function (l) {
          return Number(l[contractsProdutosIdContratoCol]) === idBuscado && !l[contractsProdutosDataExclusaoCol];
        })
        .map(function (l) { return { nome: l[contractsProdutosNomeCol] }; });
    });

    // PERIODICIDADE em coluna própria; linhas antigas com prefixo
    // "[Mensal] "/"[Anual] " no texto ainda são lidas (plano B).
    const checklist = tentarListaContrato_('checklist', idBuscado, function () {
      return ReadContractsChecklist()
        .filter(function (l) {
          return Number(l[contractsChecklistIdContratoCol]) === idBuscado && !l[contractsChecklistDataExclusaoCol];
        })
        .map(function (l) {
          const item = lerItemChecklistContrato(l);
          return { descricao: item.descricao, periodo: item.periodo, categoria: item.categoria, tipo: item.tipo, observacao: item.observacao };
        });
    });

    const sla = tentarListaContrato_('sla', idBuscado, function () { return lerSlaContrato(idBuscado); });
    const prazos = tentarListaContrato_('prazos', idBuscado, function () { return lerPrazosContrato(idBuscado); });

    return {
      id: linha[contractIdCol],
      numero: linha[contractNumberCol],
      contrato: linha[contractNameCol],
      dataEncerramento: converterParaInputDate(linha[contractDataEncerramento]),
      sei: linha[contractSEICol],
      dataFechamento: converterParaInputDate(linha[contractDataFechamentoCol]),
      empresa: linha[contractEmpresaCol],
      objeto: linha[contractObjetoCol],
      observacoes: linha[contractObservacoesCol],
      valor: linha[contractValorCol],
      dataInicial: converterParaInputDate(linha[contractDataInicialCol]),
      dataFinal: converterParaInputDate(linha[contractDataFinalCol]),
      contatoEmpresa: linha[contractContatoEmpresaCol],
      telefone: linha[contractTelefoneCol],
      email: linha[contractEmailCol],
      gestor: linha[contractGestorCol],
      dataBasePreventiva: converterParaInputDate(linha[contractDataBasePreventivaCol]),
      prazoPreventiva: prazoPreventivaContrato_(linha),
      cobrancaPeriodicidade: String(linha[contractCobrancaPeriodicidadeCol] || '').trim() === 'maior' ? 'maior' : 'soma',
      artigoItensIncluidos: String(linha[contractArtigoItensIncluidosCol] || ''),
      artigoChecklist: String(linha[contractArtigoChecklistCol] || ''),
      equipamentos: equipamentos,
      servicos: servicos,
      produtos: produtos,
      checklist: checklist,
      sla: sla,
      prazos: prazos
    };
  } catch (e) {
    console.error('Erro em buscarContratoParaEdicao: ' + e.message);
    return null;
  }
}

function proximoIdTabela(aba, firstLine) {
  const ultimaLinha = Math.max(aba.getLastRow(), firstLine - 1);
  let idAtual = (ultimaLinha >= firstLine) ? aba.getRange(ultimaLinha, 1).getValue() : 0;
  if (idAtual === '' || isNaN(Number(idAtual))) idAtual = 0;
  return { novoId: Number(idAtual) + 1, proximaLinha: ultimaLinha + 1 };
}

// Marca como excluídas (DataExclusao = hoje) todas as linhas ativas desse
// contrato numa tabela filha -- chamado antes de reinserir a lista inteira
// em cada salvar*Contrato. Sem isso, toda vez que um contrato existente é
// editado e salvo de novo, a lista completa (equipamentos/serviços/
// produtos/checklist) era inserida por cima da anterior sem nunca excluir
// a de antes, duplicando tudo a cada edição salva.
function excluirAnterioresContrato_(aba, leitura, firstLine, idContratoCol, dataExclusaoCol, contratoId, dataAtual) {
  leitura.forEach(function (linha, idx) {
    if (Number(linha[idContratoCol]) === Number(contratoId) && !linha[dataExclusaoCol]) {
      aba.getRange(idx + firstLine, dataExclusaoCol + 1).setValue(dataAtual);
    }
  });
}

function salvarEquipamentosContrato_(contratoId, lista) {
  const aba = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(contractsEquipamentsTableName);
  if (!aba) return;
  const dataAtual = Utilities.formatDate(new Date(), 'GMT-3', 'dd/MM/yyyy');

  excluirAnterioresContrato_(aba, ReadContractsEquipaments(), firstLineContractsEquipaments,
    contractsEquipamentsIdContratoCol, contractsEquipamentsDataExclusaoCol, contratoId, dataAtual);

  (lista || []).forEach(function (item) {
    const idEquipamento = buscarEquipamentoIdPorPatrimonio(item.patrimonio);
    if (!idEquipamento) return;

    const pos = proximoIdTabela(aba, firstLineContractsEquipaments);
    const linha = [pos.novoId, contratoId, idEquipamento, dataAtual, ''];
    aba.getRange(pos.proximaLinha, 1, 1, numColumnsContractsEquipaments).setValues([linha]);
  });
}

function salvarServicosContrato_(contratoId, lista) {
  const aba = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(contractsServicosTableName);
  if (!aba) return;
  const dataAtual = Utilities.formatDate(new Date(), 'GMT-3', 'dd/MM/yyyy');

  excluirAnterioresContrato_(aba, ReadContractsServicos(), firstLineContractsServicos,
    contractsServicosIdContratoCol, contractsServicosDataExclusaoCol, contratoId, dataAtual);

  (lista || []).forEach(function (item) {
    const pos = proximoIdTabela(aba, firstLineContractsServicos);
    // ordem das colunas: Id, IdContrato, TipoManutencao, Categoria, Tipo, Capacidade, Periodicidade, DataCadastro, DataExclusao, DataAlteracao, ValorUnitario
    const valor = Number(item.valorUnitario);
    const valorUnitario = (item.valorUnitario === '' || item.valorUnitario === null || item.valorUnitario === undefined || isNaN(valor)) ? '' : valor;
    const linha = [pos.novoId, contratoId, item.tipoManutencao || '', item.categoria || '', item.tipo || '', item.capacidade || '', item.periodicidade || '', dataAtual, '', '', valorUnitario];
    aba.getRange(pos.proximaLinha, 1, 1, numColumnsContractsServicos).setValues([linha]);
  });
}

function salvarProdutosContrato_(contratoId, lista) {
  garantirNomeAbaItensIncluidos_();
  const aba = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(contractsProdutosTableName);
  if (!aba) return;
  const dataAtual = Utilities.formatDate(new Date(), 'GMT-3', 'dd/MM/yyyy');

  excluirAnterioresContrato_(aba, ReadContractsProdutos(), firstLineContractsProdutos,
    contractsProdutosIdContratoCol, contractsProdutosDataExclusaoCol, contratoId, dataAtual);

  (lista || []).forEach(function (item) {
    const pos = proximoIdTabela(aba, firstLineContractsProdutos);
    const linha = [pos.novoId, contratoId, item.nome, dataAtual, ''];
    aba.getRange(pos.proximaLinha, 1, 1, numColumnsContractsProdutos).setValues([linha]);
  });
}

function salvarChecklistContrato_(contratoId, lista) {
  const aba = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(contractsChecklistTableName);
  if (!aba) return;
  garantirColunasChecklistContrato_(aba);
  const dataAtual = Utilities.formatDate(new Date(), 'GMT-3', 'dd/MM/yyyy');

  excluirAnterioresContrato_(aba, ReadContractsChecklist(), firstLineContractsChecklist,
    contractsChecklistIdContratoCol, contractsChecklistDataExclusaoCol, contratoId, dataAtual);

  // Blindagem contra duplicidade: mesmo item (descrição + periodicidade +
  // categoria/tipo do equipamento)
  // só entra uma vez por contrato, mesmo que a lista mandada pela tela
  // tenha vindo com repetição por engano -- Sheets não tem restrição de
  // unicidade de banco, então a garantia tem que ser aqui.
  const vistos = {};
  const listaUnica = (lista || []).filter(function (item) {
    const periodo = normalizarPeriodicidade(item.periodo) || 'mensal';
    const chave = String(item.descricao || '').trim().toLowerCase() + '|' + periodo + '|' +
      String(item.categoria || '').trim().toLowerCase() + '|' + String(item.tipo || '').trim().toLowerCase();
    if (vistos[chave]) return false;
    vistos[chave] = true;
    return true;
  });

  listaUnica.forEach(function (item) {
    const pos = proximoIdTabela(aba, firstLineContractsChecklist);
    // Periodicidade gravada na coluna PERIODICIDADE (G), sem prefixo no texto.
    const periodo = normalizarPeriodicidade(item.periodo) || 'mensal';
    // ordem das colunas: Id, IdContrato, Nome, DataCadastro, DataExclusao, DataAlteracao, Periodicidade,
    // ContratoServicoId, Categoria, Tipo, Observacao
    const linha = [pos.novoId, contratoId, String(item.descricao || '').trim(), dataAtual, '', '', periodo, '',
      String(item.categoria || '').trim(), String(item.tipo || '').trim(), String(item.observacao || '').trim()];
    aba.getRange(pos.proximaLinha, 1, 1, numColumnsContractsChecklist).setValues([linha]);
  });
}

// ===== SLA (tbl_contratos_sla) =====
// Lista do SLA ativo do contrato, uma entrada por prioridade, na ordem de
// PRIORIDADES_CHAMADO. Horas vêm como número (ou '' se não informadas).
function lerSlaContrato(contratoId, linhasSla) {
  const idBuscado = Number(contratoId);
  const linhas = (linhasSla || ReadContractsSla()).filter(function (l) {
    return Number(l[contractsSlaIdContratoCol]) === idBuscado && !l[contractsSlaDataExclusaoCol];
  });
  return PRIORIDADES_CHAMADO.map(function (prioridade) {
    const l = linhas.find(function (x) { return String(x[contractsSlaPrioridadeCol]).trim().toLowerCase() === prioridade; });
    return {
      prioridade: prioridade,
      prazoAtendimento: l && l[contractsSlaPrazoAtendimentoCol] !== '' ? Number(l[contractsSlaPrazoAtendimentoCol]) : '',
      prazoSolucao: l && l[contractsSlaPrazoSolucaoCol] !== '' ? Number(l[contractsSlaPrazoSolucaoCol]) : '',
      horasUteis: l ? String(l[contractsSlaHorasUteisCol]).trim().toUpperCase() === 'Y' : false
    };
  });
}

// Normaliza a lista que veio da tela: só prioridades conhecidas, horas
// numéricas >= 0. Lança erro com mensagem amigável se algo vier inválido.
function normalizarSlaContrato_(lista) {
  const horas = function (v, rotulo) {
    if (v === '' || v === null || v === undefined) return '';
    const n = Number(String(v).replace(',', '.'));
    if (isNaN(n) || n < 0) throw new Error('SLA: ' + rotulo + ' precisa ser um número de horas maior ou igual a zero.');
    return n;
  };
  return (lista || [])
    .filter(function (item) { return PRIORIDADES_CHAMADO.indexOf(String(item.prioridade || '').toLowerCase()) !== -1; })
    .map(function (item) {
      const p = String(item.prioridade).toLowerCase();
      return {
        prioridade: p,
        prazoAtendimento: horas(item.prazoAtendimento, 'prazo de atendimento (' + p + ')'),
        prazoSolucao: horas(item.prazoSolucao, 'prazo de solução (' + p + ')'),
        horasUteis: !!item.horasUteis
      };
    })
    // prioridade sem nenhum prazo informado não vira linha
    .filter(function (item) { return item.prazoAtendimento !== '' || item.prazoSolucao !== ''; });
}

// Mesmo padrão de salvarServicosContrato_: marca as linhas ativas do
// contrato como excluídas e reinsere a lista inteira (em lote).
// Devolve { sucesso, mensagem } -- antes devolvia undefined e saía calado
// quando a aba não existia (SLA digitado na tela desaparecia sem aviso).
function salvarSlaContrato_(contratoId, listaNormalizada) {
  const aba = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(contractsSlaTableName);
  if (!aba) {
    return {
      sucesso: false,
      mensagem: "Aba '" + contractsSlaTableName + "' não existe no Banco de Dados -- o SLA não foi salvo. " +
        "Rode a função criarTabelasNovasSeNecessario() uma vez pelo editor do Apps Script (Extensões > Apps Script) pra criá-la."
    };
  }
  const dataAtual = Utilities.formatDate(new Date(), 'GMT-3', 'dd/MM/yyyy');

  excluirAnterioresContrato_(aba, ReadContractsSla(), firstLineContractsSla,
    contractsSlaIdContratoCol, contractsSlaDataExclusaoCol, contratoId, dataAtual);

  if (!listaNormalizada.length) return { sucesso: true };
  const pos = proximoIdTabela(aba, firstLineContractsSla);
  // ordem das colunas: ID, CONTRATO_ID, PRIORIDADE, PRAZO_ATENDIMENTO_HORAS,
  // PRAZO_SOLUCAO_HORAS, HORAS_UTEIS, DATA_CADASTRO, DATA_ALTERACAO, DATA_EXCLUSAO
  const linhas = listaNormalizada.map(function (item, i) {
    return [pos.novoId + i, contratoId, item.prioridade, item.prazoAtendimento, item.prazoSolucao,
      item.horasUteis ? 'Y' : 'N', dataAtual, '', ''];
  });
  aba.getRange(pos.proximaLinha, 1, linhas.length, numColumnsContractsSla).setValues(linhas);
  return { sucesso: true };
}

// ===== PRAZOS DESCRITOS (tbl_contratos_prazos) =====
// Lista dos prazos ativos do contrato, na ordem em que foram cadastrados.
function lerPrazosContrato(contratoId, linhasPrazos) {
  const idBuscado = Number(contratoId);
  return (linhasPrazos || ReadContractsPrazos())
    .filter(function (l) { return Number(l[contractsPrazosIdContratoCol]) === idBuscado && !l[contractsPrazosDataExclusaoCol]; })
    .map(function (l) {
      const qtd = l[contractsPrazosQuantidadeCol];
      return {
        descricao: String(l[contractsPrazosDescricaoCol] || ''),
        quantidade: (qtd === '' || isNaN(Number(qtd))) ? '' : Number(qtd),
        unidade: String(l[contractsPrazosUnidadeCol] || '').trim(),
        contagem: String(l[contractsPrazosContagemCol] || '').trim(),
        tipoChamado: String(l[contractsPrazosTipoChamadoCol] || '').trim().toLowerCase(),
        uso: String(l[contractsPrazosUsoCol] || '').trim()
      };
    });
}

// Valida a lista que veio da tela. Lança erro com mensagem amigável.
// Contagem "realização da manutenção" não tem data na abertura do
// chamado: o prazo fica só como registro.
function normalizarPrazosContrato_(lista) {
  return (lista || []).map(function (item) {
    const descricao = String(item.descricao || '').trim();
    if (!descricao) throw new Error('Prazos do contrato: informe a descrição de cada prazo.');
    const unidade = UNIDADES_PRAZO_CONTRATO.indexOf(item.unidade) !== -1 ? item.unidade : 'dias_uteis';
    const qtdTexto = String(item.quantidade === undefined || item.quantidade === null ? '' : item.quantidade).trim();
    const qtd = Number(qtdTexto.replace(',', '.'));
    if (!qtdTexto || isNaN(qtd) || qtd <= 0) throw new Error('Prazo "' + descricao + '": a quantidade precisa ser maior que zero.');
    if (unidade.indexOf('dias') === 0 && qtd % 1 !== 0) throw new Error('Prazo "' + descricao + '": em dias, a quantidade precisa ser um número inteiro.');
    const contagem = CONTAGENS_PRAZO_CONTRATO.indexOf(item.contagem) !== -1 ? item.contagem : 'abertura';
    let uso = USOS_PRAZO_CONTRATO.indexOf(item.uso) !== -1 ? item.uso : 'registro';
    if (contagem === 'realizacao') uso = 'registro';
    return { descricao: descricao, quantidade: qtd, unidade: unidade, contagem: contagem,
      tipoChamado: String(item.tipoChamado || '').trim().toLowerCase(), uso: uso };
  });
}

// Mesmo padrão do SLA: exclui (logicamente) os prazos ativos do contrato e
// grava a lista inteira de novo. A aba é criada se ainda não existir.
function salvarPrazosContrato_(contratoId, listaNormalizada) {
  criarAbaSeNaoExistir_(contractsPrazosTableName, CABECALHO_CONTRATOS_PRAZOS);
  const aba = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(contractsPrazosTableName);
  const dataAtual = Utilities.formatDate(new Date(), 'GMT-3', 'dd/MM/yyyy');

  excluirAnterioresContrato_(aba, ReadContractsPrazos(), firstLineContractsPrazos,
    contractsPrazosIdContratoCol, contractsPrazosDataExclusaoCol, contratoId, dataAtual);

  if (!listaNormalizada.length) return;
  const pos = proximoIdTabela(aba, firstLineContractsPrazos);
  // ordem: ID, CONTRATO_ID, DESCRICAO, QUANTIDADE, UNIDADE, CONTAGEM, TIPO_CHAMADO, USO,
  // DATA_CADASTRO, DATA_ALTERACAO, DATA_EXCLUSAO
  const linhas = listaNormalizada.map(function (p, i) {
    return [pos.novoId + i, contratoId, p.descricao, p.quantidade, p.unidade, p.contagem, p.tipoChamado, p.uso, dataAtual, '', ''];
  });
  aba.getRange(pos.proximaLinha, 1, linhas.length, numColumnsContractsPrazos).setValues(linhas);
}

function salvarContratoBackend (dados) {
  const semAcesso = semPermissao_('nav-contratos-form'); if (semAcesso) return semAcesso;
  try {
    return executarComLock(function () { return salvarContratoBackend_(dados); });
  } catch (e) {
    return { sucesso: false, mensagem: 'Erro no servidor: ' + e.message };
  }
}

function salvarContratoBackend_ (dados) {
  try {
    if (!dados) {
      return { sucesso: false, mensagem: 'Dados do contrato não informados.' };
    }

    const camposObrigatorios = [
      { campo: 'numero', rotulo: 'Número' }, { campo: 'contrato', rotulo: 'Nome do Contrato' },
      { campo: 'empresa', rotulo: 'Empresa' }, { campo: 'sei', rotulo:'SEI'},
      { campo: 'dataFechamento', rotulo:'Data do fechamento do contrato'},
      { campo: 'objeto', rotulo: 'Objeto do Contrato'}, { campo: 'dataInicial', rotulo: 'Data Inicial'},
      { campo: 'dataFinal', rotulo: 'Data Final'}, { campo: 'telefone', rotulo: 'Telefone'},
      { campo: 'email', rotulo:'E-mail'}, { campo: 'gestor', rotulo:'Gestor do Contrato'}
    ]

    for(let i = 0; i < camposObrigatorios.length; i++) {
      const item = camposObrigatorios[i]
      if (!String(dados[item.campo] || '').trim()) {
        return { sucesso: false, mensagem: 'Preencha o campo ' + item.rotulo + '.' }
      }
    }

    if (!(dados.servicos || []).length) {
      return { sucesso: false, mensagem: 'Especifique pelo menos um serviço antes de salvar o contrato.' };
    }
    if (!(dados.equipamentos || []).length) {
      return { sucesso: false, mensagem: 'Vincule pelo menos um equipamento (por patrimônio) antes de salvar o contrato.' };
    }

    let slaNormalizado;
    try {
      slaNormalizado = normalizarSlaContrato_(dados.sla);
    } catch (erroSla) {
      return { sucesso: false, mensagem: erroSla.message };
    }
    // prazos descritos: só grava quando a tela mandou a lista
    let prazosNormalizados = null;
    try {
      if (Array.isArray(dados.prazos)) prazosNormalizados = normalizarPrazosContrato_(dados.prazos);
    } catch (erroPrazo) {
      return { sucesso: false, mensagem: erroPrazo.message };
    }

    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const abaContratos = ss.getSheetByName(contractTableName);
    if (!abaContratos) {
      return { sucesso: false, mensagem: "Aba 'tbl_contratos' não foi encontrada no Banco de Dados." };
    }

    garantirColunasContratos_(abaContratos);
    const dataAtual = Utilities.formatDate(new Date(), 'GMT-3', 'dd/MM/yyyy');
    const idEdicao = dados.id ? Number(dados.id) : null;
    const cobrancaPeriodicidade = dados.cobrancaPeriodicidade === 'maior' ? 'maior' : 'soma';   // W
    const artigoItensIncluidos = String(dados.artigoItensIncluidos || '').trim();                // X
    const artigoChecklist = String(dados.artigoChecklist || '').trim();                          // Y

    // ===== MODO EDIÇÃO =====
    if (idEdicao) {
      const todasLinhas = ReadContracts();
      const idx = todasLinhas.findIndex(l => Number(l[0]) === idEdicao);
      if (idx === -1) {
        return { sucesso: false, mensagem: 'Contrato não encontrado para edição (ID ' + idEdicao + ').' };
      }

      const linhaReal = idx + firstLineContracts;
      // cópia do conteúdo da linha atual
      const linhaAtual = todasLinhas[idx];

      const linhaAtualizada = [
        idEdicao,
        dados.numero,
        dados.contrato,
        dados.dataEncerramento || '',
        dados.sei,
        dados.dataFechamento,
        dados.empresa,
        dados.objeto,
        dados.observacoes || '',
        dados.valor || '',
        dados.dataInicial,
        dados.dataFinal,
        dados.contatoEmpresa || '',
        dados.telefone,
        dados.email,
        dados.gestor || '',
        linhaAtual[contractActiveCol],
        '', // Situação não é mais escolhida na tela -- é calculada na Consulta (data final/encerramento)
        dataAtual,
        linhaAtual[contractDataExclusaoCol],
        dados.dataBasePreventiva || dados.dataInicial,
        dados.prazoPreventiva === 'data_base' ? 'data_base' : 'fim_mes',   // V: prazo da preventiva
        cobrancaPeriodicidade,
        artigoItensIncluidos,
        artigoChecklist
      ];

      abaContratos.getRange(linhaReal, 1, 1, numColumnsContracts).setValues([linhaAtualizada]);

      const respostasAnexos = (dados.anexos || []).map(arquivo => adicionarAnexoContrato(idEdicao, 'Documento', arquivo));
      const existeAnexoDuplicado = respostasAnexos.some(r => r && r.duplicado);

      salvarEquipamentosContrato_(idEdicao, dados.equipamentos);
      salvarServicosContrato_(idEdicao, dados.servicos);
      salvarProdutosContrato_(idEdicao, dados.produtos);
      salvarChecklistContrato_(idEdicao, dados.checklist);
      const resultadoSla = salvarSlaContrato_(idEdicao, slaNormalizado);
      if (prazosNormalizados) salvarPrazosContrato_(idEdicao, prazosNormalizados);

      return {
        sucesso: true,
        mensagem: 'Contrato atualizado com sucesso!' + (resultadoSla && resultadoSla.sucesso === false ? '\n⚠️ ' + resultadoSla.mensagem : ''),
        id: idEdicao,
        duplicado: existeAnexoDuplicado
      };
    }

    // ===== MODO CRIAÇÃO =====
    const ultimaLinhaPlanilha = abaContratos.getLastRow();
    const ultimaLinha = Math.max(ultimaLinhaPlanilha, firstLineContracts - 1);

    let novoId;
    if (ultimaLinha < firstLineContracts) {
      novoId = 1;
    } else {
      let idAtual = abaContratos.getRange(ultimaLinha, 1).getValue();
      if (idAtual === '' || isNaN(Number(idAtual))) idAtual = 0;
      novoId = Number(idAtual) + 1;
    }

    // Ordem: ID, NUMERO, CONTRATO_NOME, DATA_FECHAMENTO, SEI, DATA_FECHAMENTO,
    // EMPRESA, OBJETO, OBSERVAÇÕES, VALOR, DATA_INICIAL, DATA_FINAL, CONTATO_EMPRESA
    // TELEFONE, EMAIL, GESTOR, ACTIVE, SITUACAO, DATA_ALTERACAO E DATA_EXCLUSAO
    const novaLinha = [
      novoId,
      dados.numero,
      dados.contrato,
      dados.dataEncerramento || '',
      dados.sei,
      dados.dataFechamento,
      dados.empresa,
      dados.objeto,
      dados.observacoes || '',
      dados.valor || '',
      dados.dataInicial,
      dados.dataFinal,
      dados.contatoEmpresa || '',
      dados.telefone,
      dados.email,
      dados.gestor || '',
      'Y',
      '', // Situação não é mais escolhida na tela -- é calculada na Consulta (data final/encerramento)
      '',
      '',
      dados.dataBasePreventiva || dados.dataInicial,
      dados.prazoPreventiva === 'data_base' ? 'data_base' : 'fim_mes',   // V: prazo da preventiva
      cobrancaPeriodicidade,
      artigoItensIncluidos,
      artigoChecklist
    ];

    abaContratos.getRange(ultimaLinha + 1, 1, 1, numColumnsContracts).setValues([novaLinha]);

    const respostasAnexos = (dados.anexos || []).map(arquivo => adicionarAnexoContrato(novoId, 'Documento', arquivo));
    const existeAnexoDuplicado = respostasAnexos.some(r => r && r.duplicado);

    salvarEquipamentosContrato_(novoId, dados.equipamentos);
    salvarServicosContrato_(novoId, dados.servicos);
    salvarProdutosContrato_(novoId, dados.produtos);
    salvarChecklistContrato_(novoId, dados.checklist);
    const resultadoSla = salvarSlaContrato_(novoId, slaNormalizado);
    if (prazosNormalizados) salvarPrazosContrato_(novoId, prazosNormalizados);

    return {
      sucesso: true,
      mensagem: 'Contrato criado com sucesso.' + (resultadoSla && resultadoSla.sucesso === false ? '\n⚠️ ' + resultadoSla.mensagem : ''),
      id: novoId,
      duplicado: existeAnexoDuplicado
    };

  } catch (e) {
    return { sucesso: false, mensagem: 'Erro no servidor: ' + e.message };
  }
}