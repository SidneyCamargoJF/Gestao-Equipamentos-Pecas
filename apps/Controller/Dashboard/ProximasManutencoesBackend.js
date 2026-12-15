// =====================================================
// DASHBOARD - PRÓXIMAS MANUTENÇÕES
// - "Abrir chamado": preventivas previstas (dos 6 meses anteriores até o
//   mês seguinte) que ainda não têm a OS -- as de meses passados (ou com o
//   prazo já vencido) vêm como atrasadas -- mesmas regras de gerarPreventivasDoMes_
//   (contrato vigente no mês, serviço Preventiva, itens do checklist
//   devidos pela periodicidade, equipamentos ativos da categoria/tipo),
//   só leitura. O atraso conta a partir do último chamado preventivo do
//   contrato: meses até a competência dele não entram como atrasados (se o
//   próprio chamado estiver vencido, ele conta em "Agendar com a empresa").
// - "Agendar com a empresa": chamados preventivos ainda Abertos com data
//   prevista até o fim do mês seguinte, e os Em andamento já vencidos,
//   com o último e-mail enviado à empresa (tbl_chamado_emails).
// =====================================================

const MESES_ATRAS_PREVENTIVAS = 6;   // até quantos meses para trás procurar preventiva sem chamado

function competenciaSomarMeses_(competencia, n) {
  const c = parseCompetencia_(competencia);
  const d = new Date(c.ano, c.mes - 1 + n, 1);
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
}

/** Contratos com preventiva devida na competência: [{ contratoId, numero, empresa, equipamentos, itens, chamadoId }] */
function preventivasPrevistasNaCompetencia_(competencia, cache) {
  const comp = parseCompetencia_(competencia);
  if (!comp) return [];
  const primeiroDia = new Date(comp.ano, comp.mes - 1, 1);
  const ultimoDia = new Date(comp.ano, comp.mes, 0);
  const resultado = [];
  cache.contratos.forEach(function (c) {
    const contratoId = Number(c[contractIdCol]);
    if (!contratoId || !contratoAtivoSemEncerramento_(c)) return;
    const ini = parseDataFlex(c[contractDataInicialCol]);
    const fim = parseDataFlex(c[contractDataFinalCol]);
    if (!ini || !fim || inicioDoDia(ini) > ultimoDia || inicioDoDia(fim) < primeiroDia) return;
    if (!cache.contratosComPreventiva.has(contratoId)) return;
    const dataBase = parseDataFlex(c[contractDataBasePreventivaCol]) || ini;
    const m = mesesDesdeBase(dataBase, comp.ano, comp.mes);
    if (m < 0) return;
    const devidos = itensDevidosNoMes(cache.itensPorContrato[contratoId] || [], m);
    if (!devidos.length) return;
    let equipamentos = 0, itens = 0;
    (cache.equipPorContrato[contratoId] || []).forEach(function (idEquip) {
      const n = devidos.filter(function (item) { return itemChecklistValeParaEquipamento_(item, cache.equipPorId[idEquip]); }).length;
      if (n) { equipamentos++; itens += n; }
    });
    if (!equipamentos) return;
    resultado.push({
      contratoId: contratoId, numero: String(c[contractNumberCol] || ''), empresa: String(c[contractEmpresaCol] || '').trim(),
      equipamentos: equipamentos, itens: itens, competencia: competencia,
      prazo: prazoPreventivaContrato_(c),
      dataPrevista: Utilities.formatDate(dataPrevistaPreventiva_(c, dataBase, comp.ano, comp.mes), Session.getScriptTimeZone(), 'dd/MM/yyyy'),
      chamadoId: cache.osPorContratoComp[contratoId + '|' + competencia] || null
    });
  });
  return resultado;
}

function cacheProximasManutencoes_() {
  const chamados = ReadTickets();
  const equipPorId = {};
  const ativos = new Set(ReadEquipments()
    .filter(function (e) { return String(e[8] || '').trim().toUpperCase() !== 'N'; })
    .map(function (e) { equipPorId[Number(e[0])] = e; return Number(e[0]); }));
  const equipPorContrato = {};
  ReadContractsEquipaments().forEach(function (v) {
    const cid = Number(v[contractsEquipamentsIdContratoCol]), eid = Number(v[contractEquipamentsIdEquipamentCol]);
    if (v[contractsEquipamentsDataExclusaoCol] || !ativos.has(eid)) return;
    if (!equipPorContrato[cid]) equipPorContrato[cid] = [];
    if (equipPorContrato[cid].indexOf(eid) === -1) equipPorContrato[cid].push(eid);
  });
  const itensPorContrato = {};
  ReadContractsChecklist().forEach(function (l) {
    if (l[contractsChecklistDataExclusaoCol]) return;
    const cid = Number(l[contractsChecklistIdContratoCol]);
    (itensPorContrato[cid] = itensPorContrato[cid] || []).push(lerItemChecklistContrato(l));
  });
  const osPorContratoComp = {};
  chamados.forEach(function (l) {
    if (String(l[ticketsOrigemCol - 1] || '').trim().toLowerCase() !== ORIGEM_CHAMADO_AUTOMATICA) return;
    osPorContratoComp[Number(l[ticketsContratoIdCol - 1]) + '|' + String(l[ticketsCompetenciaCol - 1] || '').trim()] = Number(l[0]);
  });
  return {
    chamados: chamados, contratos: ReadContracts(), equipPorId: equipPorId, equipPorContrato: equipPorContrato,
    itensPorContrato: itensPorContrato, osPorContratoComp: osPorContratoComp,
    contratosComPreventiva: new Set(ReadContractsServicos()
      .filter(function (l) { return !l[contractsServicosDataExclusaoCol] && String(l[contractsServicosTipoManutencaoCol] || '').trim().toLowerCase() === 'preventiva'; })
      .map(function (l) { return Number(l[contractsServicosIdContratoCol]); }))
  };
}

/**
 * Último chamado preventivo de cada contrato: { contratoId: { id, competencia, cobreAte } }.
 * É ele que decide o atraso do contrato no Dashboard. Vale o chamado automático
 * e o manual, em qualquer situação menos cancelado; sem competência gravada,
 * usa o mês da data prevista ou o da abertura. Chamado de mês futuro (gerado
 * com antecedência) só vale quando o contrato não tem outro até o mês atual:
 * senão esconderia o atraso.
 * cobreAte: até que mês o chamado dispensa os meses sem chamado -- a competência
 * ou, se foi aberto depois dela (contrato lançado com atraso), o mês da abertura.
 */
function ultimaPreventivaPorContrato_(chamados) {
  const tz = Session.getScriptTimeZone();
  const atual = competenciaAtual_();
  const ultima = {};
  chamados.forEach(function (l) {
    const contratoId = Number(l[ticketsContratoIdCol - 1]);
    if (!contratoId || String(l[ticketsTypeCol - 1] || '').trim().toLowerCase() !== 'preventiva') return;
    if (String(l[ticketsStatusCol - 1] || '').trim().toLowerCase() === 'cancelado') return;
    let comp = String(l[ticketsCompetenciaCol - 1] || '').trim();
    if (!parseCompetencia_(comp)) {
      const d = parseDataFlex(l[ticketsDataPrevistaCol - 1]) || parseDataFlex(l[ticketsDtAberturaCol - 1]);
      if (!d) return;
      comp = Utilities.formatDate(d, tz, 'yyyy-MM');
    }
    const abertura = parseDataFlex(l[ticketsDtAberturaCol - 1]);
    const mesAbertura = abertura ? Utilities.formatDate(abertura, tz, 'yyyy-MM') : '';
    const novo = { id: Number(l[0]), competencia: comp, cobreAte: mesAbertura > comp ? mesAbertura : comp };
    const u = ultima[contratoId];
    const futuro = comp > atual;
    if (!u) { ultima[contratoId] = novo; return; }
    const uFuturo = u.competencia > atual;
    const troca = futuro !== uFuturo ? uFuturo                                   // até o mês atual vale mais que futuro
      : comp === u.competencia ? novo.id > u.id
      : futuro ? comp < u.competencia : comp > u.competencia;                    // entre futuros, o mais próximo
    if (troca) ultima[contratoId] = novo;
  });
  return ultima;
}

/** O chamado preventivo conta para o atraso? Só o último do contrato (sem contrato, cada um conta). */
function preventivaContaAtraso_(linha, ultimas) {
  const u = ultimas[Number(linha[ticketsContratoIdCol - 1])];
  return !u || u.id === Number(linha[0]);
}

/**
 * Data a partir da qual a preventiva conta como atrasada (Date | null).
 * Normalmente é a data prevista. Se o chamado foi aberto depois dela (contrato
 * lançado no sistema com a competência já passada), conta da abertura: prazo de
 * atendimento do chamado ou do contrato e, sem prazo definido, o dia da abertura.
 * prazos: { sla, lista } já lidos (evita reler as abas a cada chamado).
 */
function limiteAtrasoPreventiva_(linha, prazos) {
  const prevista = parseDataFlex(linha[ticketsDataPrevistaCol - 1]);
  if (!prevista) return null;
  const abertura = parseDataFlex(linha[ticketsDtAberturaCol - 1]);
  if (!abertura || inicioDoDia(abertura) <= inicioDoDia(prevista)) return prevista;
  const prazo = parseDataFlex(linha[ticketsPrazoAtendimentoCol - 1]) ||
    parseDataFlex(calcularPrazosChamado(Number(linha[ticketsContratoIdCol - 1]) || 0, linha[ticketsPriorityCol - 1],
      abertura, prazos.sla, 'preventiva', prazos.lista).prazoAtendimento);
  return prazo && prazo > abertura ? prazo : abertura;
}

/** Painel "Próximas manutenções" do Dashboard. */
function buscarProximasManutencoes() {
  try {
    const cache = cacheProximasManutencoes_();
    const atual = competenciaAtual_();
    const competencias = [atual, competenciaSomarMeses_(atual, 1)];
    const hoje = inicioDoDia(new Date());
    const limite = new Date(hoje.getFullYear(), hoje.getMonth() + 2, 0);   // fim do mês seguinte

    // ----- abrir chamado: 6 meses para trás até o mês seguinte
    const analisadas = [];
    for (let k = -MESES_ATRAS_PREVENTIVAS; k <= 1; k++) analisadas.push(competenciaSomarMeses_(atual, k));
    const ultimaPreventiva = ultimaPreventivaPorContrato_(cache.chamados);
    const abrir = [];
    analisadas.forEach(function (comp) {
      preventivasPrevistasNaCompetencia_(comp, cache).forEach(function (p) {
        if (p.chamadoId) return;
        const prevista = parseDataFlex(p.dataPrevista);
        p.atrasado = comp < atual || (!!prevista && inicioDoDia(prevista) < hoje);
        // o atraso conta a partir do último chamado do contrato
        const ultimo = ultimaPreventiva[p.contratoId];
        if (p.atrasado && ultimo && comp <= ultimo.cobreAte) return;
        abrir.push(p);
      });
    });

    // ----- agendar com a empresa
    const emails = {};
    ReadTicketEmails().forEach(function (l) {
      if (String(l[ticketEmailDtExclusaoCol - 1] || '').trim()) return;
      emails[Number(l[ticketEmailChamadoIdCol - 1])] = { enviadoEm: String(l[ticketEmailEnviadoEmCol - 1] || ''), assunto: String(l[ticketEmailAssuntoCol - 1] || '') };
    });
    const contratos = {};
    cache.contratos.forEach(function (c) { contratos[Number(c[contractIdCol])] = { numero: String(c[contractNumberCol] || ''), empresa: String(c[contractEmpresaCol] || '') }; });
    const prazos = { sla: ReadContractsSla(), lista: ReadContractsPrazos() };
    const estaAtrasada = function (l) {
      const lim = limiteAtrasoPreventiva_(l, prazos);
      return !!lim && inicioDoDia(lim) < hoje && preventivaContaAtraso_(l, ultimaPreventiva);
    };
    const agendar = cache.chamados
      .filter(function (l) {
        if (String(l[ticketsTypeCol - 1] || '').trim().toLowerCase() !== 'preventiva') return false;
        const st = String(l[ticketsStatusCol - 1] || '').trim().toLowerCase();
        const prevista = parseDataFlex(l[ticketsDataPrevistaCol - 1]);
        if (st === 'em andamento') return estaAtrasada(l);   // começou e venceu
        if (st !== 'aberto') return false;
        return !prevista || inicioDoDia(prevista) <= limite;
      })
      .map(function (l) {
        const id = Number(l[0]);
        const prevista = parseDataFlex(l[ticketsDataPrevistaCol - 1]);
        const c = contratos[Number(l[ticketsContratoIdCol - 1])] || {};
        return {
          id: id, assunto: String(l[ticketsReasonCol - 1] || ''), contrato: c.numero || '', empresa: c.empresa || String(l[ticketsAtribuidoCol - 1] || ''),
          dataPrevista: String(l[ticketsDataPrevistaCol - 1] || ''), atrasado: estaAtrasada(l),
          emAndamento: String(l[ticketsStatusCol - 1] || '').trim().toLowerCase() === 'em andamento',
          ultimoEmail: emails[id] || null, _ts: prevista ? prevista.getTime() : 0
        };
      })
      .sort(function (a, b) { return (a._ts || 9e15) - (b._ts || 9e15) || a.id - b.id; })
      .map(function (a) { delete a._ts; return a; });

    return {
      sucesso: true, competencias: competencias, competenciasAnalisadas: analisadas, abrir: abrir, agendar: agendar,
      atrasadas: abrir.filter(function (p) { return p.atrasado; }).length + agendar.filter(function (a) { return a.atrasado; }).length,
      admin: podeGerarPreventivas()
    };
  } catch (e) {
    return { sucesso: false, mensagem: 'Erro no servidor: ' + e.message, abrir: [], agendar: [] };
  }
}
