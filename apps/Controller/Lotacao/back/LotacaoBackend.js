// =====================================================
// LOTAÇÕES E SETORES (Cadastros > Lotações e Setores)
// Cada setor pertence a uma lotação. No cadastro de usuários a lotação é
// escolhida na lista e o setor, entre os setores dela.
// =====================================================

const MENU_LOTACOES = 'nav-lotacoes-view';

function textoLotacao_(v) { return String(v === undefined || v === null ? '' : v).replace(/\s+/g, ' ').trim(); }
function chaveLotacao_(v) { return textoLotacao_(v).toLowerCase(); }
function hojeLotacao_() { return Utilities.formatDate(new Date(), 'GMT-3', 'dd/MM/yyyy'); }

function abaLotacoes_() {
  criarAbaSeNaoExistir_(lotacoesTableName, CABECALHO_LOTACOES);
  return SpreadsheetApp.getActiveSpreadsheet().getSheetByName(lotacoesTableName);
}

function abaSetores_() {
  criarAbaSeNaoExistir_(setoresTableName, CABECALHO_SETORES);
  return SpreadsheetApp.getActiveSpreadsheet().getSheetByName(setoresTableName);
}

/** Todas as lotações com os seus setores, inclusive as excluídas, por nome. */
function lotacoesComSetores_() {
  const porNome = function (a, b) { return a.nome.localeCompare(b.nome, 'pt-BR'); };
  const setores = ReadSetores_().filter(function (l) { return Number(l[setorIdCol]); }).map(function (l) {
    return { id: Number(l[setorIdCol]), lotacaoId: Number(l[setorLotacaoIdCol]), nome: textoLotacao_(l[setorNomeCol]),
      desativado: textoLotacao_(l[setorDtExclusaoCol]) !== '' };
  });
  return ReadLotacoes_().filter(function (l) { return Number(l[lotacaoIdCol]); }).map(function (l) {
    const id = Number(l[lotacaoIdCol]);
    return { id: id, nome: textoLotacao_(l[lotacaoNomeCol]), desativado: textoLotacao_(l[lotacaoDtExclusaoCol]) !== '',
      setores: setores.filter(function (s) { return s.lotacaoId === id; }).sort(porNome) };
  }).sort(porNome);
}

function lotacoesAtivas_() {
  return lotacoesComSetores_().filter(function (l) { return !l.desativado; }).map(function (l) {
    return { id: l.id, nome: l.nome, setores: l.setores.filter(function (s) { return !s.desativado; }) };
  });
}

/**
 * Lotações e setores ativos, só os nomes, para as listas dos formulários
 * (inclusive o pedido de acesso da tela de login, antes da sessão).
 */
function buscarLotacoesSetores() {
  return lotacoesAtivas_().map(function (l) {
    return { id: l.id, nome: l.nome, setores: l.setores.map(function (s) { return s.nome; }) };
  });
}

/** Para a tela de cadastro (excluídos: só para administrador que pedir). */
function listarLotacoes(criterios) {
  try {
    const semAcesso = semPermissao_(MENU_LOTACOES); if (semAcesso) return semAcesso;
    const todas = verExcluidos_(criterios);
    return { sucesso: true, lotacoes: lotacoesComSetores_().filter(function (l) { return todas || !l.desativado; }).map(function (l) {
      return Object.assign({}, l, { setores: l.setores.filter(function (s) { return todas || !s.desativado; }) });
    }) };
  } catch (e) {
    return { sucesso: false, mensagem: 'Erro no servidor: ' + e.message };
  }
}

/**
 * Confere a lotação e o setor de um usuário. Devolve a mensagem do problema
 * ou ''. antes: { lotacao, setor } já gravados -- sem mudança, passa (cadastro
 * antigo com lotação que saiu da lista). Sem lotação cadastrada, não confere.
 */
function problemaLotacaoSetor_(lotacao, setor, antes) {
  const lot = chaveLotacao_(lotacao), set = chaveLotacao_(setor);
  if (!lot && !set) return '';
  if (antes && chaveLotacao_(antes.lotacao) === lot && chaveLotacao_(antes.setor) === set) return '';
  const lista = lotacoesAtivas_();
  if (!lista.length) return '';
  if (!lot) return 'Escolha a lotação do setor.';
  const l = lista.find(function (x) { return chaveLotacao_(x.nome) === lot; });
  if (!l) return 'A lotação "' + textoLotacao_(lotacao) + '" não está cadastrada.';
  if (set && !l.setores.some(function (s) { return chaveLotacao_(s.nome) === set; })) {
    return 'O setor "' + textoLotacao_(setor) + '" não é da lotação "' + l.nome + '".';
  }
  return '';
}

/** Linhas (da planilha) dos usuários da lotação e, se vier, do setor. */
function linhasUsuariosLotacao_(lotacao, setor, soAtivos) {
  const linhas = [];
  ReadUsers().forEach(function (u, i) {
    if (!Number(u[userIdCol]) || chaveLotacao_(u[userLotacao]) !== chaveLotacao_(lotacao)) return;
    if (setor !== undefined && chaveLotacao_(u[userSetorCol]) !== chaveLotacao_(setor)) return;
    if (soAtivos && textoLotacao_(u[userDtExclusaoCol])) return;
    linhas.push(i + firstLineUsers);
  });
  return linhas;
}

function renomearNosUsuarios_(linhas, coluna, nome) {
  if (!linhas.length) return;
  const aba = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(userTableName);
  linhas.forEach(function (linha) { aba.getRange(linha, coluna + 1).setValue(nome); });
}

/**
 * Permissão + trava + try, iguais em todas as gravações abaixo. Incluir pode
 * também quem usa o botão (+) dos cadastros de peças, equipamentos e usuários.
 */
function gravarLotacao_(fn, menus) {
  try {
    const semAcesso = semPermissao_(menus || MENU_LOTACOES); if (semAcesso) return semAcesso;
    return executarComLock(fn);
  } catch (e) {
    return { sucesso: false, mensagem: 'Erro no servidor: ' + e.message };
  }
}

function renomearLotacaoNasPecas_(antes, nome) {
  const aba = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(PartsTableName);
  if (!aba) return;
  ReadParts().forEach(function (p, i) {
    if (Number(p[partsIdCol]) && chaveLotacao_(p[partsLotacaoCol]) === chaveLotacao_(antes)) {
      aba.getRange(i + firstLineParts, partsLotacaoCol + 1).setValue(nome);
    }
  });
}

function renomearLotacaoNosEquipamentos_(antes, nome) {
  const aba = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('tbl_equipamentos');
  const model = new EquipmentsModel();
  if (!aba || aba.getMaxColumns() <= model.colLotacao) return;
  ReadSheet('tbl_equipamentos', 3, model.numColumns).forEach(function (l, i) {
    if (Number(l[model.colId]) && chaveLotacao_(l[model.colLotacao]) === chaveLotacao_(antes)) {
      aba.getRange(i + 3, model.colLotacao + 1).setValue(nome);
    }
  });
}

// ----- lotações

function incluirLotacao_(nome) {
  const aba = abaLotacoes_();
  const id = proximoIdColuna(aba, firstLineLotacoes, lotacaoIdCol + 1);
  aba.appendRow([id, nome, hojeLotacao_(), '', '']);
  return id;
}

/** idInput vazio = nova; senão renomeia (e atualiza os usuários dela). */
function salvarLotacao(idInput, nomeInput) {
  return gravarLotacao_(function () {
    const nome = textoLotacao_(nomeInput), id = Number(idInput) || 0;
    if (!nome) return { sucesso: false, mensagem: 'Digite o nome da lotação.' };
    const lista = ReadLotacoes_();
    const igual = lista.find(function (l) { return Number(l[lotacaoIdCol]) !== id && chaveLotacao_(l[lotacaoNomeCol]) === chaveLotacao_(nome); });
    if (igual) {
      // nova com o nome de uma excluída: reativa
      if (!id && textoLotacao_(igual[lotacaoDtExclusaoCol])) return mudarSituacaoLotacao_(Number(igual[lotacaoIdCol]), false);
      return { sucesso: false, mensagem: 'Já existe uma lotação com esse nome' + (textoLotacao_(igual[lotacaoDtExclusaoCol]) ? ' (desativada).' : '.') };
    }
    if (!id) return { sucesso: true, mensagem: 'Lotação cadastrada com sucesso!', id: incluirLotacao_(nome), nome: nome };

    const idx = lista.findIndex(function (l) { return Number(l[lotacaoIdCol]) === id; });
    if (idx === -1) return { sucesso: false, mensagem: 'Lotação não encontrada.' };
    const usuarios = linhasUsuariosLotacao_(lista[idx][lotacaoNomeCol]);
    const aba = abaLotacoes_(), linha = idx + firstLineLotacoes;
    aba.getRange(linha, lotacaoNomeCol + 1).setValue(nome);
    aba.getRange(linha, lotacaoDtAlteracaoCol + 1).setValue(hojeLotacao_());
    renomearNosUsuarios_(usuarios, userLotacao, nome);
    renomearLotacaoNasPecas_(lista[idx][lotacaoNomeCol], nome);
    renomearLotacaoNosEquipamentos_(lista[idx][lotacaoNomeCol], nome);
    return { sucesso: true, mensagem: 'Lotação alterada com sucesso!', id: id, nome: nome };
  }, Number(idInput) ? null : [MENU_LOTACOES, 'nav-pecas', 'nav-equipamentos', 'nav-configuracoes-usuarios']);
}

function mudarSituacaoLotacao_(id, desativar) {
  const lista = ReadLotacoes_();
  const idx = lista.findIndex(function (l) { return Number(l[lotacaoIdCol]) === id; });
  if (idx === -1) return { sucesso: false, mensagem: 'Lotação não encontrada.' };
  const nome = textoLotacao_(lista[idx][lotacaoNomeCol]);
  if (desativar) {
    const n = linhasUsuariosLotacao_(nome, undefined, true).length;
    if (n) return { sucesso: false, mensagem: 'Não dá para desativar: ' + n + ' usuário(s) nesta lotação. Troque a lotação deles antes.' };
  }
  const aba = abaLotacoes_(), linha = idx + firstLineLotacoes;
  aba.getRange(linha, lotacaoDtExclusaoCol + 1, 1, 2).setValues([[desativar ? hojeLotacao_() : '', hojeLotacao_()]]);
  return { sucesso: true, mensagem: desativar ? 'Lotação desativada com sucesso!' : 'Lotação reativada com sucesso!', id: id, nome: nome };
}

function desativarLotacao(idInput) { return gravarLotacao_(function () { return mudarSituacaoLotacao_(Number(idInput), true); }); }

function reativarLotacao(idInput) { return gravarLotacao_(function () { return mudarSituacaoLotacao_(Number(idInput), false); }); }

// ----- setores

function incluirSetor_(lotacaoId, nome) {
  const aba = abaSetores_();
  const id = proximoIdColuna(aba, firstLineSetores, setorIdCol + 1);
  aba.appendRow([id, lotacaoId, nome, hojeLotacao_(), '', '']);
  return id;
}

/** idInput vazio = novo setor da lotação; senão renomeia (e atualiza os usuários dele). */
function salvarSetor(idInput, lotacaoIdInput, nomeInput) {
  return gravarLotacao_(function () {
    const nome = textoLotacao_(nomeInput), id = Number(idInput) || 0;
    if (!nome) return { sucesso: false, mensagem: 'Digite o nome do setor.' };
    const lista = ReadSetores_();
    const idx = id ? lista.findIndex(function (s) { return Number(s[setorIdCol]) === id; }) : -1;
    if (id && idx === -1) return { sucesso: false, mensagem: 'Setor não encontrado.' };
    const lotacaoId = id ? Number(lista[idx][setorLotacaoIdCol]) : Number(lotacaoIdInput);
    const lotacao = ReadLotacoes_().find(function (l) { return Number(l[lotacaoIdCol]) === lotacaoId; });
    if (!lotacao || textoLotacao_(lotacao[lotacaoDtExclusaoCol])) return { sucesso: false, mensagem: 'Escolha uma lotação ativa.' };

    const igual = lista.find(function (s) {
      return Number(s[setorIdCol]) !== id && Number(s[setorLotacaoIdCol]) === lotacaoId && chaveLotacao_(s[setorNomeCol]) === chaveLotacao_(nome);
    });
    if (igual) {
      if (!id && textoLotacao_(igual[setorDtExclusaoCol])) return mudarSituacaoSetor_(Number(igual[setorIdCol]), false);
      return { sucesso: false, mensagem: 'Já existe um setor com esse nome nesta lotação' + (textoLotacao_(igual[setorDtExclusaoCol]) ? ' (desativado).' : '.') };
    }
    if (!id) return { sucesso: true, mensagem: 'Setor cadastrado com sucesso!', id: incluirSetor_(lotacaoId, nome), nome: nome };

    const usuarios = linhasUsuariosLotacao_(lotacao[lotacaoNomeCol], lista[idx][setorNomeCol]);
    const aba = abaSetores_(), linha = idx + firstLineSetores;
    aba.getRange(linha, setorNomeCol + 1).setValue(nome);
    aba.getRange(linha, setorDtAlteracaoCol + 1).setValue(hojeLotacao_());
    renomearNosUsuarios_(usuarios, userSetorCol, nome);
    return { sucesso: true, mensagem: 'Setor alterado com sucesso!', id: id, nome: nome };
  }, Number(idInput) ? null : [MENU_LOTACOES, 'nav-configuracoes-usuarios']);
}

function mudarSituacaoSetor_(id, desativar) {
  const lista = ReadSetores_();
  const idx = lista.findIndex(function (s) { return Number(s[setorIdCol]) === id; });
  if (idx === -1) return { sucesso: false, mensagem: 'Setor não encontrado.' };
  const nome = textoLotacao_(lista[idx][setorNomeCol]);
  if (desativar) {
    const lotacao = ReadLotacoes_().find(function (l) { return Number(l[lotacaoIdCol]) === Number(lista[idx][setorLotacaoIdCol]); });
    const n = lotacao ? linhasUsuariosLotacao_(lotacao[lotacaoNomeCol], nome, true).length : 0;
    if (n) return { sucesso: false, mensagem: 'Não dá para desativar: ' + n + ' usuário(s) neste setor. Troque o setor deles antes.' };
  }
  const aba = abaSetores_(), linha = idx + firstLineSetores;
  aba.getRange(linha, setorDtExclusaoCol + 1, 1, 2).setValues([[desativar ? hojeLotacao_() : '', hojeLotacao_()]]);
  return { sucesso: true, mensagem: desativar ? 'Setor desativado com sucesso!' : 'Setor reativado com sucesso!', id: id, nome: nome };
}

function desativarSetor(idInput) { return gravarLotacao_(function () { return mudarSituacaoSetor_(Number(idInput), true); }); }

function reativarSetor(idInput) { return gravarLotacao_(function () { return mudarSituacaoSetor_(Number(idInput), false); }); }

// ----- migração: cria as lotações e os setores que já estão nos usuários

function migrarLotacoesDosUsuarios_() {
  let nLot = 0, nSet = 0;
  const lotacoes = {}, setores = {};
  ReadLotacoes_().forEach(function (l) { lotacoes[chaveLotacao_(l[lotacaoNomeCol])] = Number(l[lotacaoIdCol]); });
  ReadSetores_().forEach(function (s) { setores[Number(s[setorLotacaoIdCol]) + '|' + chaveLotacao_(s[setorNomeCol])] = true; });
  ReadUsers().forEach(function (u) {
    if (!Number(u[userIdCol]) || textoLotacao_(u[userDtExclusaoCol])) return;
    const lot = textoLotacao_(u[userLotacao]), set = textoLotacao_(u[userSetorCol]);
    if (!lot) return;
    let id = lotacoes[chaveLotacao_(lot)];
    if (!id) { id = incluirLotacao_(lot); lotacoes[chaveLotacao_(lot)] = id; nLot++; }
    const chave = id + '|' + chaveLotacao_(set);
    if (set && !setores[chave]) { incluirSetor_(id, set); setores[chave] = true; nSet++; }
  });
  return { sucesso: true, mensagem: nLot + ' lotação(ões) e ' + nSet + ' setor(es) criados a partir dos usuários' };
}
