function converterParaInputDateEquip_(valorCelula) {
  if (!valorCelula) return '';

  if (valorCelula instanceof Date) {
    return Utilities.formatDate(valorCelula, 'GMT-3', 'yyyy-MM-dd');
  }

  const texto = String(valorCelula).trim();
  if (!texto) return '';

  if (/^\d{4}-\d{2}-\d{2}$/.test(texto)) return texto;

  if (/^\d{2}\/\d{2}\/\d{4}$/.test(texto)) {
    const partes = texto.split('/');
    return partes[2] + '-' + partes[1] + '-' + partes[0];
  }

  return texto;
}

function formatarDataExibicaoEquip_(valorCelula) {
  if (!valorCelula) return '';
  if (valorCelula instanceof Date) {
    return Utilities.formatDate(valorCelula, 'GMT-3', 'dd/MM/yyyy');
  }
  const texto = String(valorCelula).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(texto)) {
    const partes = texto.split('-');
    return partes[2] + '/' + partes[1] + '/' + partes[0];
  }
  return texto;
}

// Status da garantia ("vencida"/"vencendo"/"ativa") pro badge da Consulta --
// mesma lógica/helpers já usados em Peças (statusGarantia/calculaDias,
// apps/Helper/back/HelperDate.js). Devolve '' se não tiver data de garantia.
function calcularStatusGarantiaEquip_(valorCelula) {
  if (!valorCelula) return '';

  let data = null;
  if (valorCelula instanceof Date) {
    data = valorCelula;
  } else {
    const texto = String(valorCelula).trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(texto)) {
      data = new Date(texto + 'T00:00:00');
    } else if (/^\d{2}\/\d{2}\/\d{4}$/.test(texto)) {
      data = stringToDate(texto);
    }
  }

  if (!data || isNaN(data)) return '';

  const dias = calculaDias(data, new Date());
  return statusGarantia(dias);
}

function filtrarEquipamentos(criterios) {
  criterios = criterios || {};
  const model = new EquipmentsModel();
  const linhas = ReadSheet('tbl_equipamentos', 3, model.numColumns);

  // Nome e Patrimônio foram unidos num campo só na Consulta -- um termo que
  // bate em qualquer um dos dois já é suficiente (filtro "OU", não "E").
  const nomeOuPatrimonioBusca = String(criterios.nome || '').trim().toLowerCase();
  const capacidadeBusca = String(criterios.capacidade || '').replace(/\D/g, '');
  const marcaBusca = String(criterios.marca || '').trim().toLowerCase();
  const localizacaoBusca = String(criterios.localizacao || '').trim().toLowerCase();
  const seiBusca = String(criterios.sei || '').trim().toLowerCase();
  const estadoBusca = String(criterios.estado || '').trim().toLowerCase();

  const res = linhas
    .map(l => ({
      id: l[model.colId],
      patrimonio: String(l[model.colPatrimonio] || '').trim(),
      nome: String(l[model.colNome] || '').trim(),
      marca: String(l[model.colMarca] || '').trim(),
      capacidade: String(l[model.colCapacidade] || '').trim(),
      modelo: String(l[model.colModelo] || '').trim(),
      sequencia: String(l[model.colSequencia] || '').trim(),
      localizacao: String(l[model.colLocalizacao] || '').trim(),
      fornecedor: String(l[model.colFornecedor] || '').trim(),
      sei: String(l[model.colSei] || '').trim(),
      garantia: calcularStatusGarantiaEquip_(l[model.colDataGarantia]),
      estado: String(l[model.colEstado] || '').trim(),
      patrimonioAnterior: String(l[model.colPatrimonioAnterior] || '').trim(),
      desativada: !!(l[model.colDtExclusao] && String(l[model.colDtExclusao]).trim() !== ''),
      // desfeito = baixa patrimonial (também tem DT_EXCLUSAO, ver EquipamentosModel)
      desfeito: String(l[model.colDataDesfazimento] || '').trim() !== '',
      dataDesfazimento: formatarDataExibicaoEquip_(l[model.colDataDesfazimento]),
      motivoDesfazimento: rotuloMotivoDesfazimento_(l[model.colMotivoDesfazimento])
    }))
    .filter(eq => eq.nome || eq.patrimonio)
    // desfeitos: qualquer um que marcar "Mostrar desfeitos"; excluídos: só administrador que pedir
    .filter(eq => !eq.desativada || (eq.desfeito ? !!criterios.incluirDesfeitos : verExcluidos_(criterios)))
    .filter(eq => nomeOuPatrimonioBusca === '' || eq.nome.toLowerCase().includes(nomeOuPatrimonioBusca) || eq.patrimonio.toLowerCase().includes(nomeOuPatrimonioBusca))
    .filter(eq => capacidadeBusca === '' || eq.capacidade.replace(/\D/g, '').includes(capacidadeBusca))
    .filter(eq => marcaBusca === '' || eq.marca.toLowerCase().includes(marcaBusca))
    .filter(eq => localizacaoBusca === '' || eq.localizacao.toLowerCase().includes(localizacaoBusca))
    .filter(eq => seiBusca === '' || eq.sei.toLowerCase().includes(seiBusca))
    .filter(eq => estadoBusca === '' || eq.estado.toLowerCase() === estadoBusca);

  res.sort((a, b) => (a.desativada ? 1 : 0) - (b.desativada ? 1 : 0));

  return res;
}

function buscarNomesUnicosEquipamento() {
  const model = new EquipmentsModel();
  const linhas = ReadSheet('tbl_equipamentos', 3, model.numColumns);
  const nomes = linhas.map(l => String(l[model.colNome] || '').trim()).filter(Boolean);
  return [...new Set(nomes)];
}

function buscarEquipamentoParaEdicao(idInput) {
  try {
    const id = Number(idInput);
    if (!id) return { sucesso: false, mensagem: "ID do equipamento inválido." };

    const model = new EquipmentsModel();
    const linhas = ReadSheet('tbl_equipamentos', 3, model.numColumns);

    for (let i = 0; i < linhas.length; i++) {
      if (Number(linhas[i][model.colId]) === id) {
        const l = linhas[i];
        return {
          sucesso: true,
          equipamento: {
            id: l[model.colId],
            patrimonio: String(l[model.colPatrimonio] || ''),
            nome: String(l[model.colNome] || ''),
            marca: String(l[model.colMarca] || ''),
            capacidade: String(l[model.colCapacidade] || ''),
            modelo: String(l[model.colModelo] || ''),
            sequencia: String(l[model.colSequencia] || ''),
            lotacao: String(l[model.colLotacao] || ''),
            localizacao: String(l[model.colLocalizacao] || ''),
            fornecedor: String(l[model.colFornecedor] || ''),
            dataEntrada: converterParaInputDateEquip_(l[model.colDataEntrada]),
            notaFiscal: String(l[model.colNotaFiscal] || ''),
            sei: String(l[model.colSei] || ''),
            dataGarantia: converterParaInputDateEquip_(l[model.colDataGarantia]),
            valorAquisicao: l[model.colValorAquisicao] || '',
            observacoes: String(l[model.colObservacoes] || ''),
            estado: String(l[model.colEstado] || ''),
            patrimonioAnterior: String(l[model.colPatrimonioAnterior] || '')
          }
        };
      }
    }
    return { sucesso: false, mensagem: "Equipamento não encontrado." };
  } catch (e) {
    return { sucesso: false, mensagem: "Erro no servidor: " + e.message };
  }
}

function buscarEquipamentoDetalhado(idInput) {
  try {
    const id = Number(idInput);
    if (!id) return { sucesso: false, mensagem: "ID do equipamento inválido." };

    const model = new EquipmentsModel();
    const linhas = ReadSheet('tbl_equipamentos', 3, model.numColumns);

    for (let i = 0; i < linhas.length; i++) {
      if (Number(linhas[i][model.colId]) === id) {
        const l = linhas[i];
        return {
          sucesso: true,
          equipamento: {
            id: l[model.colId],
            patrimonio: String(l[model.colPatrimonio] || ''),
            nome: String(l[model.colNome] || ''),
            marca: String(l[model.colMarca] || ''),
            capacidade: String(l[model.colCapacidade] || ''),
            modelo: String(l[model.colModelo] || ''),
            sequencia: String(l[model.colSequencia] || ''),
            lotacao: String(l[model.colLotacao] || ''),
            localizacao: String(l[model.colLocalizacao] || ''),
            fornecedor: String(l[model.colFornecedor] || ''),
            dataEntrada: formatarDataExibicaoEquip_(l[model.colDataEntrada]),
            notaFiscal: String(l[model.colNotaFiscal] || ''),
            sei: String(l[model.colSei] || ''),
            dataGarantia: formatarDataExibicaoEquip_(l[model.colDataGarantia]),
            valorAquisicao: l[model.colValorAquisicao] || '',
            observacoes: String(l[model.colObservacoes] || ''),
            estado: String(l[model.colEstado] || ''),
            patrimonioAnterior: String(l[model.colPatrimonioAnterior] || ''),
            dtCadastro: formatarDataExibicaoEquip_(l[model.colDtCadastro]),
            dtAlteracao: formatarDataExibicaoEquip_(l[model.colDtAlteracao]),
            desativado: !!(l[model.colDtExclusao] && String(l[model.colDtExclusao]).trim() !== ''),
            desfeito: String(l[model.colDataDesfazimento] || '').trim() !== '',
            dataDesfazimento: formatarDataExibicaoEquip_(l[model.colDataDesfazimento]),
            motivoDesfazimento: rotuloMotivoDesfazimento_(l[model.colMotivoDesfazimento]),
            seiDesfazimento: String(l[model.colSeiDesfazimento] || '').trim(),
            obsDesfazimento: String(l[model.colObsDesfazimento] || '').trim()
          }
        };
      }
    }
    return { sucesso: false, mensagem: "Equipamento não encontrado." };
  } catch (e) {
    return { sucesso: false, mensagem: "Erro no servidor: " + e.message };
  }
}

function salvarEquipamento(dados) {
  const semAcesso = semPermissao_('nav-equipamentos'); if (semAcesso) return semAcesso;
  // trava: dois salvamentos ao mesmo tempo não geram o mesmo ID (o cálculo
  // abaixo já usa o maior ID; faltava só a trava)
  return executarComLock(function () { return salvarEquipamento_(dados); });
}

function salvarEquipamento_(dados) {
  try {
    dados = dados || {};
    const nome = String(dados.nome || '').trim();
    const marca = String(dados.marca || '').trim();
    const patrimonio = String(dados.patrimonio || '').trim();

    if (!nome) return { sucesso: false, mensagem: "Informe o nome do equipamento." };
    if (!marca) return { sucesso: false, mensagem: "Informe a marca." };
    if (!patrimonio) return { sucesso: false, mensagem: "Informe o patrimônio." };
    const estado = String(dados.estado || '').trim();
    if (estado && ESTADOS_EQUIPAMENTO.indexOf(estado) === -1) {
      return { sucesso: false, mensagem: "Estado inválido. Use: " + ESTADOS_EQUIPAMENTO.join(', ') + "." };
    }

    // Patrimônio anterior: opcional, mas se vier, só número (o patrimônio
    // da máquina antiga que estava no lugar -- ex: ar-condicionado trocado).
    const patrimonioAnteriorBruto = String(dados.patrimonioAnterior || '').trim();
    if (patrimonioAnteriorBruto && !/^\d+$/.test(patrimonioAnteriorBruto)) {
      return { sucesso: false, mensagem: "Substituto do equipamento: informe o nº de patrimônio, só números." };
    }

    const model = new EquipmentsModel();
    const aba = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('tbl_equipamentos');
    if (!aba) return { sucesso: false, mensagem: "Aba 'tbl_equipamentos' não foi encontrada na planilha." };

    if (aba.getMaxColumns() < model.numColumns) aba.insertColumnsAfter(aba.getMaxColumns(), model.numColumns - aba.getMaxColumns());
    const linhas = ReadSheet('tbl_equipamentos', 3, model.numColumns);
    const idEdicao = Number(dados.id) || 0;
    const lotacao = String(dados.lotacao || '').trim();
    const dataHoje = Utilities.formatDate(new Date(), 'GMT-3', 'dd/MM/yyyy');

    for (let i = 0; i < linhas.length; i++) {
      const linhaAtiva = !(linhas[i][model.colDtExclusao] && String(linhas[i][model.colDtExclusao]).trim() !== '');
      const mesmoPatrimonio = String(linhas[i][model.colPatrimonio] || '').trim().toLowerCase() === patrimonio.toLowerCase();
      const idLinha = Number(linhas[i][model.colId]);

      if (mesmoPatrimonio && linhaAtiva && idLinha !== idEdicao) {
        return { sucesso: false, mensagem: "Já existe um equipamento ativo com esse patrimônio." };
      }
    }

    if (idEdicao) {
      for (let i = 0; i < linhas.length; i++) {
        if (Number(linhas[i][model.colId]) === idEdicao) {
          const linhaReal = i + 3;
          aba.getRange(linhaReal, model.colNome + 1).setValue(nome);
          aba.getRange(linhaReal, model.colMarca + 1).setValue(marca);
          aba.getRange(linhaReal, model.colCapacidade + 1).setValue(dados.capacidade || '');
          aba.getRange(linhaReal, model.colModelo + 1).setValue(dados.modelo || '');
          aba.getRange(linhaReal, model.colPatrimonio + 1).setValue(patrimonio);
          aba.getRange(linhaReal, model.colSequencia + 1).setValue(dados.sequencia || '');
          if (dados.lotacao !== undefined) aba.getRange(linhaReal, model.colLotacao + 1).setValue(lotacao);
          aba.getRange(linhaReal, model.colLocalizacao + 1).setValue(dados.localizacao || '');
          aba.getRange(linhaReal, model.colFornecedor + 1).setValue(dados.fornecedor || '');
          aba.getRange(linhaReal, model.colDataEntrada + 1).setValue(dados.dataEntrada || '');
          aba.getRange(linhaReal, model.colNotaFiscal + 1).setValue(dados.notaFiscal || '');
          aba.getRange(linhaReal, model.colSei + 1).setValue(dados.sei || '');
          aba.getRange(linhaReal, model.colDataGarantia + 1).setValue(dados.dataGarantia || '');
          aba.getRange(linhaReal, model.colValorAquisicao + 1).setValue(dados.valorAquisicao || '');
          aba.getRange(linhaReal, model.colObservacoes + 1).setValue(dados.observacoes || '');
          aba.getRange(linhaReal, model.colEstado + 1).setValue(estado);
          aba.getRange(linhaReal, model.colPatrimonioAnterior + 1).setValue(patrimonioAnteriorBruto);
          aba.getRange(linhaReal, model.colDtAlteracao + 1).setValue(dataHoje);
          return { sucesso: true, mensagem: "Equipamento atualizado com sucesso!", id: idEdicao };
        }
      }
      return { sucesso: false, mensagem: "Equipamento não encontrado pra edição." };
    }

    let maiorId = 0;
    linhas.forEach(l => {
      const idLinha = Number(l[model.colId]);
      if (idLinha > maiorId) maiorId = idLinha;
    });
    const novoId = maiorId + 1;

    const novaLinha = [];
    novaLinha[model.colId] = novoId;
    novaLinha[model.colNome] = nome;
    novaLinha[model.colMarca] = marca;
    novaLinha[model.colCapacidade] = dados.capacidade || '';
    novaLinha[model.colModelo] = dados.modelo || '';
    novaLinha[model.colPatrimonio] = patrimonio;
    novaLinha[model.colSequencia] = dados.sequencia || '';
    novaLinha[model.colLocalizacao] = dados.localizacao || '';
    novaLinha[model.colFornecedor] = dados.fornecedor || '';
    novaLinha[model.colDataEntrada] = dados.dataEntrada || '';
    novaLinha[model.colNotaFiscal] = dados.notaFiscal || '';
    novaLinha[model.colSei] = dados.sei || '';
    novaLinha[model.colDataGarantia] = dados.dataGarantia || '';
    novaLinha[model.colValorAquisicao] = dados.valorAquisicao || '';
    novaLinha[model.colObservacoes] = dados.observacoes || '';
    novaLinha[model.colActive] = 'Y';
    novaLinha[model.colDtCadastro] = dataHoje;
    novaLinha[model.colDtAlteracao] = '';
    novaLinha[model.colDtExclusao] = '';
    novaLinha[model.colEstado] = estado;
    novaLinha[model.colPatrimonioAnterior] = patrimonioAnteriorBruto;
    novaLinha[model.colLotacao] = lotacao;
    for (let k = 0; k < novaLinha.length; k++) if (novaLinha[k] === undefined) novaLinha[k] = '';

    aba.appendRow(novaLinha);
    const novaUltimaLinha = aba.getLastRow();
    aba.getRange(novaUltimaLinha, 1, 1, model.numColumns).setBackground('#FFFFFF');

    return { sucesso: true, mensagem: "Equipamento cadastrado com sucesso!", id: novoId };
  } catch (e) {
    return { sucesso: false, mensagem: "Erro no servidor: " + e.message };
  }
}

function desativarEquipamento(idInput) {
  const semAcesso = semPermissao_('nav-equipamentos'); if (semAcesso) return semAcesso;
  try {
    const id = Number(idInput);
    if (!id) return { sucesso: false, mensagem: "ID do equipamento inválido." };

    const model = new EquipmentsModel();
    const aba = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('tbl_equipamentos');
    if (!aba) return { sucesso: false, mensagem: "Aba 'tbl_equipamentos' não foi encontrada." };

    const linhas = ReadSheet('tbl_equipamentos', 3, model.numColumns);
    for (let i = 0; i < linhas.length; i++) {
      if (Number(linhas[i][model.colId]) === id) {
        const linhaReal = i + 3;
        const dataHoje = Utilities.formatDate(new Date(), 'GMT-3', 'dd/MM/yyyy');
        aba.getRange(linhaReal, model.colDtExclusao + 1).setValue(dataHoje);
        aba.getRange(linhaReal, model.colActive + 1).setValue('N');
        aba.getRange(linhaReal, 1, 1, model.numColumns).setBackground('#F4CCCC');
        return { sucesso: true, mensagem: "Equipamento desativado com sucesso!" };
      }
    }
    return { sucesso: false, mensagem: "Equipamento não encontrado." };
  } catch (e) {
    return { sucesso: false, mensagem: "Erro no servidor: " + e.message };
  }
}

/**
 * Desfazimento (baixa patrimonial). dados: { data ('yyyy-MM-dd' ou
 * 'dd/MM/yyyy'), motivo (chave de MOTIVOS_DESFAZIMENTO_EQUIPAMENTO), sei,
 * observacao }. Grava também DT_EXCLUSAO/ACTIVE como a desativação, para o
 * equipamento sair das listas de ativos. Reativar desfaz a baixa.
 */
function desfazerEquipamento(idInput, dados) {
  const semAcesso = semPermissao_('nav-equipamentos'); if (semAcesso) return semAcesso;
  return executarComLock(function () { return desfazerEquipamento_(idInput, dados); });
}

function desfazerEquipamento_(idInput, dados) {
  try {
    const id = Number(idInput);
    if (!id) return { sucesso: false, mensagem: "ID do equipamento inválido." };
    const d = dados || {};
    const dt = parseDataFlex(d.data);
    if (!dt) return { sucesso: false, mensagem: "Informe a data do desfazimento." };
    if (inicioDoDia(dt) > inicioDoDia(new Date())) return { sucesso: false, mensagem: "A data do desfazimento não pode ser futura." };
    const motivo = String(d.motivo || '').trim();
    if (!MOTIVOS_DESFAZIMENTO_EQUIPAMENTO[motivo]) return { sucesso: false, mensagem: "Escolha o motivo do desfazimento." };
    const sei = String(d.sei || '').trim();
    const obs = String(d.observacao || '').trim();
    if (motivo === 'outro' && !obs) return { sucesso: false, mensagem: "Com o motivo \"Outro\", descreva o motivo na observação." };

    const model = new EquipmentsModel();
    const aba = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('tbl_equipamentos');
    if (!aba) return { sucesso: false, mensagem: "Aba 'tbl_equipamentos' não foi encontrada." };
    // cabeçalho na linha 2 (padrão) ou 1 (abas antigas)
    const semColunasDesfazimento = aba.getMaxColumns() < model.numColumns ||
      aba.getRange(1, model.colDataDesfazimento + 1, 2, 1).getValues().every(function (v) { return String(v[0] || '').trim() === ''; });
    if (semColunasDesfazimento) {
      return { sucesso: false, mensagem: "A planilha ainda não tem as colunas do desfazimento. Peça a um administrador para rodar Configuração > Migrações da planilha." };
    }

    const linhas = ReadSheet('tbl_equipamentos', 3, model.numColumns);
    for (let i = 0; i < linhas.length; i++) {
      if (Number(linhas[i][model.colId]) !== id) continue;
      if (String(linhas[i][model.colDtExclusao] || '').trim()) {
        return { sucesso: false, mensagem: "Este equipamento já está desativado ou desfeito." };
      }
      const linhaReal = i + 3;
      const hoje = Utilities.formatDate(new Date(), 'GMT-3', 'dd/MM/yyyy');
      aba.getRange(linhaReal, model.colDataDesfazimento + 1, 1, 4).setValues([[
        Utilities.formatDate(dt, 'GMT-3', 'dd/MM/yyyy'), motivo, sei, obs
      ]]);
      aba.getRange(linhaReal, model.colDtExclusao + 1).setValue(hoje);
      aba.getRange(linhaReal, model.colDtAlteracao + 1).setValue(hoje);
      aba.getRange(linhaReal, model.colActive + 1).setValue('N');
      aba.getRange(linhaReal, 1, 1, model.numColumns).setBackground('#E5E7EB'); // cinza: desfeito (vermelho = excluído)
      const patrimonio = String(linhas[i][model.colPatrimonio] || '').trim();
      return { sucesso: true, mensagem: "Desfazimento registrado" + (patrimonio ? " (patrimônio " + patrimonio + ")" : "") + "." };
    }
    return { sucesso: false, mensagem: "Equipamento não encontrado." };
  } catch (e) {
    return { sucesso: false, mensagem: "Erro no servidor: " + e.message };
  }
}

/** 'inservivel' -> 'Inservível' (chave desconhecida volta como está). */
function rotuloMotivoDesfazimento_(motivo) {
  const m = String(motivo || '').trim();
  return MOTIVOS_DESFAZIMENTO_EQUIPAMENTO[m] || m;
}

function reativarEquipamento(idInput) {
  const semAcesso = semPermissao_('nav-equipamentos'); if (semAcesso) return semAcesso;
  try {
    const id = Number(idInput);
    if (!id) return { sucesso: false, mensagem: "ID do equipamento inválido." };

    const model = new EquipmentsModel();
    const aba = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('tbl_equipamentos');
    if (!aba) return { sucesso: false, mensagem: "Aba 'tbl_equipamentos' não foi encontrada." };

    const linhas = ReadSheet('tbl_equipamentos', 3, model.numColumns);
    for (let i = 0; i < linhas.length; i++) {
      if (Number(linhas[i][model.colId]) === id) {
        const linhaReal = i + 3;
        const eraDesfeito = String(linhas[i][model.colDataDesfazimento] || '').trim() !== '';
        aba.getRange(linhaReal, model.colDtExclusao + 1).clearContent();
        aba.getRange(linhaReal, model.colActive + 1).setValue('Y');
        // reativar um desfeito = desfazer a baixa (limpa as 4 colunas)
        if (eraDesfeito) aba.getRange(linhaReal, model.colDataDesfazimento + 1, 1, 4).clearContent();
        aba.getRange(linhaReal, model.colDtAlteracao + 1).setValue(Utilities.formatDate(new Date(), 'GMT-3', 'dd/MM/yyyy'));
        aba.getRange(linhaReal, 1, 1, model.numColumns).setBackground('#FFFFFF');
        return { sucesso: true, mensagem: eraDesfeito ? "Desfazimento revertido: equipamento ativo de novo." : "Equipamento reativado com sucesso!" };
      }
    }
    return { sucesso: false, mensagem: "Equipamento não encontrado." };
  } catch (e) {
    return { sucesso: false, mensagem: "Erro no servidor: " + e.message };
  }
}
