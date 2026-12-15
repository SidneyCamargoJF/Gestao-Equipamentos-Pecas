function normalizarNomeFornecedor_(s) {
  return String(s || '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '');
}

function buscarIndicadoresFornecedor() {
  const fornecedores = filtrarFornecedores({});
  const ativos = fornecedores.filter(f => !f.desativado);

  const tipos = {
    prestador: ativos.filter(f => f.prestadorServico && !f.distribuidorProdutos).length,
    distribuidor: ativos.filter(f => f.distribuidorProdutos && !f.prestadorServico).length,
    ambos: ativos.filter(f => f.prestadorServico && f.distribuidorProdutos).length,
    nenhum: ativos.filter(f => !f.prestadorServico && !f.distribuidorProdutos).length
  };

  const contagemPecas = {};
  ReadParts()
    .filter(l => !l[partsDtExclusaoCol])
    .forEach(l => {
      const chave = normalizarNomeFornecedor_(l[partsSuplierCol]);
      if (!chave) return;
      contagemPecas[chave] = (contagemPecas[chave] || 0) + 1;
    });

  const contagemContratos = {};
  ReadContracts()
    .filter(l => !l[contractDataExclusaoCol])
    .forEach(l => {
      const chave = normalizarNomeFornecedor_(l[contractEmpresaCol]);
      if (!chave) return;
      contagemContratos[chave] = (contagemContratos[chave] || 0) + 1;
    });

  const comVinculo = ativos.map(f => {
    const chaveRazao = normalizarNomeFornecedor_(f.razaoSocial);
    const chaveFantasia = normalizarNomeFornecedor_(f.nomeFantasia);
    const nPecas = contagemPecas[chaveRazao] || contagemPecas[chaveFantasia] || 0;
    const nContratos = contagemContratos[chaveRazao] || contagemContratos[chaveFantasia] || 0;
    return {
      id: f.id,
      nome: f.nomeFantasia || f.razaoSocial,
      pecas: nPecas,
      contratos: nContratos
    };
  });

  const topPecas = comVinculo.filter(f => f.pecas > 0).sort((a, b) => b.pecas - a.pecas).slice(0, 8);
  const semVinculo = comVinculo.filter(f => f.pecas === 0 && f.contratos === 0);

  return {
    totalAtivos: ativos.length,
    tipos: tipos,
    topPecas: topPecas,
    semVinculo: semVinculo
  };
}

// =====================================================
// DASHBOARD - Indicadores de Peças
// =====================================================

function paraRankingOrdenado_(mapaContagem) {
  return Object.keys(mapaContagem)
    .map(k => ({ label: k, valor: mapaContagem[k] }))
    .sort((a, b) => b.valor - a.valor);
}

function buscarIndicadoresPecas() {
  const hoje = new Date();
  const pecas = ReadParts().filter(l => !l[partsDtExclusaoCol]);

  let garantiaAtiva = 0, garantiaVencendo = 0, garantiaVencida = 0;
  let cadastradas30Dias = 0;
  const porMarca = {};
  const porLocalizacao = {};
  const vencendoLista = [];

  pecas.forEach(l => {
    const dtGarantiaRaw = l[partsDtGarantiaCol];
    const dtGarantia = dtGarantiaRaw instanceof Date ? dtGarantiaRaw : (dtGarantiaRaw ? stringToDate(String(dtGarantiaRaw)) : null);
    if (dtGarantia && !isNaN(dtGarantia)) {
      const dias = calculaDias(dtGarantia, new Date());
      const status = statusGarantia(dias);
      if (status === 'ativa') {
        garantiaAtiva++;
      } else if (status === 'vencendo') {
        garantiaVencendo++;
        vencendoLista.push({ id: l[partsIdCol], nome: String(l[partsNameCol] || ''), dias: dias });
      } else {
        garantiaVencida++;
      }
    }

    const dtCadastroRaw = l[partsDtCadastroCol];
    const dtCadastro = dtCadastroRaw instanceof Date ? dtCadastroRaw : (dtCadastroRaw ? stringToDate(String(dtCadastroRaw)) : null);
    if (dtCadastro && !isNaN(dtCadastro)) {
      const diasDesdeCadastro = Math.floor((hoje - dtCadastro) / (1000 * 60 * 60 * 24));
      if (diasDesdeCadastro >= 0 && diasDesdeCadastro <= 30) cadastradas30Dias++;
    }

    const marca = String(l[partsBrandCol] || '').trim();
    if (marca) porMarca[marca] = (porMarca[marca] || 0) + 1;

    const local = String(l[partsLocalCol] || '').trim();
    if (local) porLocalizacao[local] = (porLocalizacao[local] || 0) + 1;
  });

  return {
    totalAtivas: pecas.length,
    cadastradas30Dias: cadastradas30Dias,
    garantia: { ativa: garantiaAtiva, vencendo: garantiaVencendo, vencida: garantiaVencida },
    porMarca: paraRankingOrdenado_(porMarca).slice(0, 8),
    porLocalizacao: paraRankingOrdenado_(porLocalizacao).slice(0, 8),
    vencendoLista: vencendoLista.sort((a, b) => a.dias - b.dias).slice(0, 8),
    // acionamentos de garantia em andamento (GarantiasBackend)
    acionamentos: indicadoresGarantias_(),
    // estoque: itens abaixo do mínimo e zerados (EstoqueBackend)
    estoque: indicadoresEstoque_()
  };
}

function buscarIndicadoresChamados() {
  const ativos = ReadTickets().filter(l => String(l[11] || '').trim().toLowerCase() !== 'cancelado');

  let abertos = 0, andamento = 0, concluidos = 0;
  const porPrioridade = {};
  const porTipo = {};

  ativos.forEach(l => {
    const status = String(l[11] || '').trim().toLowerCase();
    if (status === 'aberto') abertos++;
    else if (status === 'em andamento') andamento++;
    else if (status === 'concluido') concluidos++;

    if (status === 'aberto') {
    // Sempre conta, mesmo sem prioridade/tipo preenchido -- cair fora do
    // ranking nesse caso fazia a soma do gráfico não bater com o card de
    // "Abertos" (chamado contava ali, mas desaparecia do gráfico).
    const prioridade = String(l[4] || '').trim().toLowerCase() || 'indefinida';
    porPrioridade[prioridade] = (porPrioridade[prioridade] || 0) + 1;

    const tipo = String(l[3] || '').trim().toLowerCase() || 'indefinido';
    porTipo[tipo] = (porTipo[tipo] || 0) + 1;
    }
  });

  return {
    abertos: abertos,
    andamento: andamento,
    concluidos: concluidos,
    porPrioridade: paraRankingOrdenado_(porPrioridade),
    porTipo: paraRankingOrdenado_(porTipo)
  };
}

/**
 * Equipamentos de cada chamado, lendo as abas uma vez só: Map(chamadoId -> Set de ids).
 * Junta a coluna B do chamado, a lista do chamado e o checklist (preventivas
 * antigas não têm a lista; as geradas ficam com a coluna B vazia).
 */
function equipamentosPorChamado_(chamados) {
  const mapa = new Map();
  const incluir = (chamadoId, equipId) => {
    const c = Number(chamadoId), e = Number(equipId);
    if (!c || !e) return;
    if (!mapa.has(c)) mapa.set(c, new Set());
    mapa.get(c).add(e);
  };
  ReadTicketEquipamentos().forEach(l => {
    if (!l[ticketEquipDataExclusaoCol - 1]) incluir(l[ticketEquipChamadoIdCol - 1], l[ticketEquipEquipamentoIdCol - 1]);
  });
  ReadTicketChecklist().forEach(l => {
    if (!l[ticketChecklistDataExclusaoCol - 1]) incluir(l[ticketChecklistChamadoIdCol - 1], l[ticketChecklistEquipamentoIdCol - 1]);
  });
  chamados.forEach(l => incluir(l[0], l[ticketsEquipamentoIdCol - 1]));
  return mapa;
}

function buscarIndicadoresEquipamentos() {
  const model = new EquipmentsModel();
  // Lê todas as colunas da aba (a data de exclusão fica na coluna S, fora
  // das 12 primeiras) e aplica os mesmos filtros da Consulta de
  // Equipamentos: sem linhas vazias e sem os excluídos.
  const linhas = ReadSheet('tbl_equipamentos', 3, model.numColumns)
    .filter(l => String(l[model.colNome] || '').trim() || String(l[model.colPatrimonio] || '').trim())
    .filter(l => String(l[model.colDtExclusao] || '').trim() === '');

  const porMarca = {};
  const porLocalizacao = {};

  linhas.forEach(l => {
    const marca = String(l[model.colMarca] || '').trim();
    if (marca) porMarca[marca] = (porMarca[marca] || 0) + 1;

    const local = String(l[model.colLocalizacao] || '').trim();
    if (local) porLocalizacao[local] = (porLocalizacao[local] || 0) + 1;
  });

  // Equipamentos com pelo menos 1 chamado em aberto ou em andamento (não
  // conta concluído/cancelado). Considera todos os equipamentos do chamado.
  const chamadosAbertos = ReadTickets().filter(t => {
    const status = String(t[11] || '').trim().toLowerCase();
    return status === 'aberto' || status === 'em andamento';
  });
  const equipDosChamados = equipamentosPorChamado_(chamadosAbertos);
  const idsComChamadoAberto = new Set();
  chamadosAbertos.forEach(t => (equipDosChamados.get(Number(t[0])) || new Set()).forEach(id => idsComChamadoAberto.add(id)));
  const comChamadoAberto = linhas.filter(l => idsComChamadoAberto.has(Number(l[model.colId]))).length;

  return {
    totalAtivos: linhas.length,
    comChamadoAberto: comChamadoAberto,
    porMarca: paraRankingOrdenado_(porMarca).slice(0, 8),
    porLocalizacao: paraRankingOrdenado_(porLocalizacao).slice(0, 8)
  };
}

// =====================================================
// DASHBOARD - Indicadores de Contratos
// Mesma lógica de "situação" (ativo/vencendo/vencido/encerrado) já usada em
// ConsultaContratoBackend.js -- reaproveitada aqui pra bater com o que a
// Consulta de Contratos mostra, em vez de confiar na coluna Situação
// gravada na planilha (que pode estar desatualizada).
// =====================================================

function buscarIndicadoresContratos() {
  const hoje = new Date();
  const ativos = ReadContracts().filter(l => String(l[contractActiveCol] || '').trim().toUpperCase() === 'Y');

  let qtdAtivo = 0, qtdVencendo = 0, qtdVencido = 0, qtdEncerrado = 0;
  let valorTotalVigentes = 0;
  const vencendoLista = [];

  ativos.forEach(l => {
    let situacao = 'ativo';
    let dtFinal = null;

    if (l[contractDataEncerramento]) {
      situacao = 'encerrado';
    } else {
      // mesma conta da Consulta de Contratos (filtrarContratos), em dias inteiros
      dtFinal = parseDataFlex(l[contractDataFinalCol]);
      if (dtFinal) {
        const diasParaVencer = Math.round((inicioDoDia(dtFinal) - inicioDoDia(hoje)) / (1000 * 60 * 60 * 24));
        if (diasParaVencer < 0) situacao = 'vencido';
        else if (diasParaVencer <= 30) situacao = 'vencendo';
      }
    }

    const valor = Number(l[contractValorCol]) || 0;

    if (situacao === 'ativo') {
      qtdAtivo++;
      valorTotalVigentes += valor;
    } else if (situacao === 'vencendo') {
      qtdVencendo++;
      valorTotalVigentes += valor;
      const dias = Math.round((inicioDoDia(dtFinal) - inicioDoDia(hoje)) / (1000 * 60 * 60 * 24));
      vencendoLista.push({ id: l[contractIdCol], numero: String(l[contractNumberCol] || ''), nome: String(l[contractNameCol] || ''), dias: dias });
    } else if (situacao === 'vencido') {
      qtdVencido++;
    } else {
      qtdEncerrado++;
    }
  });

  return {
    totalAtivos: ativos.length,
    situacao: { ativo: qtdAtivo, vencendo: qtdVencendo, vencido: qtdVencido, encerrado: qtdEncerrado },
    valorTotalVigentes: valorTotalVigentes,
    vencendoLista: vencendoLista.sort((a, b) => a.dias - b.dias).slice(0, 8)
  };
}

// =====================================================
// DASHBOARD - Manutenção do mês
// Preventivas da competência atual (situação + % de itens de checklist
// executados), corretivas com prazo de SLA vencido e ranking de
// equipamentos com mais corretivas nos últimos 12 meses.
// =====================================================
const DIAS_PREVENTIVA_PERTO_PRAZO = 7;   // faltando até N dias, a preventiva fica em amarelo

function buscarIndicadoresManutencao() {
  const agora = new Date();
  const tz = Session.getScriptTimeZone();
  const competencia = Utilities.formatDate(agora, tz, 'yyyy-MM');
  const chamados = ReadTickets().filter(l => String(l[ticketsStatusCol - 1] || '').trim().toLowerCase() !== 'cancelado');
  const tipo = l => String(l[ticketsTypeCol - 1] || '').trim().toLowerCase();
  const status = l => String(l[ticketsStatusCol - 1] || '').trim().toLowerCase();

  // Preventiva "do mês": competência atual; sem competência (manual), pela
  // data prevista ou, na falta dela, pela data de abertura.
  const mesDe = valor => { const d = parseDataFlex(valor); return d ? Utilities.formatDate(d, tz, 'yyyy-MM') : ''; };
  const preventivas = chamados.filter(l => {
    if (tipo(l) !== 'preventiva') return false;
    const comp = String(l[ticketsCompetenciaCol - 1] || '').trim();
    if (comp) return comp === competencia;
    return (mesDe(l[ticketsDataPrevistaCol - 1]) || mesDe(l[ticketsDtAberturaCol - 1])) === competencia;
  });

  const prev = { total: 0, concluidas: 0, andamento: 0, abertas: 0, atrasadas: 0 };

  // Atrasadas: preventiva não concluída com a data prevista vencida, de
  // qualquer competência, quando é o último chamado preventivo do contrato
  // (havendo um mais novo, é ele que vale). Chamado aberto depois da data
  // prevista conta da abertura (limiteAtrasoPreventiva_).
  // A lista (mais atrasadas primeiro) aparece no painel "Situação das preventivas".
  const hojeIni = inicioDoDia(agora);
  const ultimasPreventivas = ultimaPreventivaPorContrato_(chamados);
  const prazosContratos = { sla: ReadContractsSla(), lista: ReadContractsPrazos() };
  const atrasadasLista = chamados
    .filter(l => tipo(l) === 'preventiva' && status(l) !== 'concluido' && preventivaContaAtraso_(l, ultimasPreventivas))
    .map(l => ({ l: l, prevista: parseDataFlex(l[ticketsDataPrevistaCol - 1]), limite: limiteAtrasoPreventiva_(l, prazosContratos) }))
    .filter(x => x.limite && inicioDoDia(x.limite) < hojeIni)
    .map(x => ({
      id: x.l[0],
      motivo: String(x.l[ticketsReasonCol - 1] || ''),
      competencia: String(x.l[ticketsCompetenciaCol - 1] || '').trim(),
      prevista: Utilities.formatDate(x.prevista, tz, 'dd/MM/yyyy'),
      // prazo contado da abertura, quando o chamado foi aberto depois da data prevista
      prazo: inicioDoDia(x.limite) > inicioDoDia(x.prevista) ? Utilities.formatDate(x.limite, tz, 'dd/MM/yyyy') : '',
      dias: Math.round((hojeIni - inicioDoDia(x.limite)) / 86400000),
      status: String(x.l[ticketsStatusCol - 1] || '').trim() || 'Aberto'
    }))
    .sort((a, b) => (b.dias - a.dias) || (Number(a.id) - Number(b.id)));
  prev.atrasadas = atrasadasLista.length;

  // Preventivas do mês (indicador, gráfico de situação e itens de checklist):
  // as da competência atual, mais as de outra competência que ainda
  // estão em aberto (último chamado do contrato) ou foram concluídas neste mês.
  // Cada chamado entra numa situação só; "em atraso" vale mais que o status.
  const idsPreventivas = new Set(preventivas.map(l => Number(l[0])));
  const idsPainel = new Set();
  const pertoLista = [], tranquilasLista = [];   // não concluídas e dentro do prazo
  const idsAtrasadas = new Set(atrasadasLista.map(a => Number(a.id)));
  chamados.forEach(l => {
    if (tipo(l) !== 'preventiva') return;
    const s = status(l);
    const entra = idsPreventivas.has(Number(l[0])) || (s === 'concluido'
      ? mesDe(l[ticketsDtFinalizacaoCol - 1]) === competencia
      : preventivaContaAtraso_(l, ultimasPreventivas));
    if (!entra) return;
    idsPainel.add(Number(l[0]));
    if (idsAtrasadas.has(Number(l[0]))) return;   // já contada em prev.atrasadas
    if (s === 'concluido') { prev.concluidas++; return; }
    if (s === 'em andamento') prev.andamento++;
    else prev.abertas++;
    // prazo: o mesmo limite usado no atraso; sem data prevista não há prazo a vencer
    const limitePrazo = limiteAtrasoPreventiva_(l, prazosContratos);
    const faltam = limitePrazo ? Math.round((inicioDoDia(limitePrazo) - hojeIni) / 86400000) : null;
    (faltam !== null && faltam <= DIAS_PREVENTIVA_PERTO_PRAZO ? pertoLista : tranquilasLista).push({
      id: l[0],
      motivo: String(l[ticketsReasonCol - 1] || ''),
      prazo: limitePrazo ? Utilities.formatDate(limitePrazo, tz, 'dd/MM/yyyy') : '',
      faltam: faltam,
      status: s === 'em andamento' ? 'Em andamento' : 'Aberto (aguardando execução)'
    });
  });
  prev.total = idsPainel.size;
  prev.perto = pertoLista.length;
  prev.tranquilas = tranquilasLista.length;
  const prazoMenorPrimeiro = lista => lista
    .sort((a, b) => ((a.faltam === null) - (b.faltam === null)) || (a.faltam - b.faltam) || (Number(a.id) - Number(b.id)))
    .slice(0, 8);

  const itens = ReadTicketChecklist().filter(l =>
    idsPainel.has(Number(l[ticketChecklistChamadoIdCol - 1])) && !l[ticketChecklistDataExclusaoCol - 1]);
  const executados = itens.filter(l => String(l[ticketChecklistResultadoCol - 1] || 'pendente').trim().toLowerCase() !== 'pendente').length;

  const corretivasForaPrazo = chamados
    .filter(l => tipo(l) === 'corretiva')
    .map(l => ({ l: l, atraso: avaliarAtrasoChamado(l, agora) }))
    .filter(x => x.atraso.prazoVencido)
    .map(x => ({
      id: x.l[0],
      motivo: String(x.l[ticketsReasonCol - 1] || ''),
      atribuidoA: String(x.l[ticketsAtribuidoCol - 1] || ''),
      situacao: x.atraso.motivos.filter(m => m.indexOf('prazo') === 0).join(', ')
    }))
    .sort((a, b) => Number(a.id) - Number(b.id));

  // Ranking: corretivas abertas nos últimos 12 meses, por equipamento.
  const limite = new Date(agora.getFullYear() - 1, agora.getMonth(), agora.getDate());
  const porEquip = {};
  const equipDosChamados = equipamentosPorChamado_(chamados);
  chamados.forEach(l => {
    if (tipo(l) !== 'corretiva') return;
    const abertura = parseDataFlex(l[ticketsDtAberturaCol - 1]);
    if (!abertura || abertura < limite) return;
    (equipDosChamados.get(Number(l[0])) || new Set()).forEach(id => { porEquip[id] = (porEquip[id] || 0) + 1; });
  });
  const equipamentos = {};
  ReadEquipments().forEach(e => { equipamentos[Number(e[0])] = e; });
  const rankingEquipamentos = Object.keys(porEquip)
    .map(id => {
      const e = equipamentos[Number(id)];
      const label = e ? ((e[5] ? e[5] + ' - ' : '') + e[1] + (e[7] ? ' (' + e[7] + ')' : '')) : ('Equipamento #' + id);
      return { label: label, patrimonio: e ? String(e[5] || '') : '', valor: porEquip[id] };
    })
    .sort((a, b) => b.valor - a.valor)
    .slice(0, 8);

  return {
    competencia: competencia,
    preventivas: prev,
    preventivasAtrasadasLista: atrasadasLista.slice(0, 8),
    preventivasPertoLista: prazoMenorPrimeiro(pertoLista),
    preventivasTranquilasLista: prazoMenorPrimeiro(tranquilasLista),
    itens: { total: itens.length, executados: executados, percentual: itens.length ? Math.round(executados * 100 / itens.length) : 0 },
    corretivasForaPrazo: corretivasForaPrazo.length,
    corretivasForaPrazoLista: corretivasForaPrazo.slice(0, 8),
    rankingEquipamentos: rankingEquipamentos
  };
}
