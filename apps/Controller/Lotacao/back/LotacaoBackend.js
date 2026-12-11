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
  if (!aba) return;
  const model = new EquipmentsModel();
  ReadSheet('tbl_equipamentos', 3, model.numColumns).forEach(function (e, i) {
    if (Number(e[model.colId]) && chaveLotacao_(e[model.colLotacao]) === chaveLotacao_(antes)) {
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

// ----- equipamentos: lotação a partir do texto da localização

/**
 * "2ª Vara Federal (3º JEF) – Secretaria" -> { lotacao: '2ª Vara Federal',
 * localizacao: 'Secretaria' }. Só reconhece textos que começam por
 * "Nª Vara Federal"; o "(...)" logo depois do nome da vara sai. Outro texto
 * devolve null (não adivinha).
 */
function separarLotacaoLocalizacao_(texto) {
  const t = textoLotacao_(texto);
  const m = t.match(/^(\d{1,2})\s*[ªaº°]?\.?\s*Vara\s+Federal(?![A-Za-zÀ-ÿ])\s*/i);
  if (!m) return null;
  const resto = t.slice(m[0].length).replace(/^\([^)]*\)\s*/, '').replace(/^[–—\-:,;\/|]+\s*/, '').trim();
  return { lotacao: Number(m[1]) + 'ª Vara Federal', localizacao: resto };
}

const ABA_BKP_LOTACAO_EQUIP = 'bkp_lotacao_localizacao_equip';

/**
 * Migração: separa a vara (lotação) do texto da localização.
 * - tbl_equipamentos: LOTACAO = "Nª Vara Federal", LOCALIZACAO = o restante.
 * - tbl_localizacao: uma localização por nome, sem lotação. A antiga com o
 *   texto completo vira o restante na mesma linha; se o restante já existe
 *   (ou é vazio), a antiga é desativada.
 * - tbl_lotacoes: cadastra (ou reativa) as varas que faltarem.
 * Texto sem "Nª Vara Federal" no início fica como está. Tudo (inclusive os
 * não reconhecidos) é registrado na aba bkp_lotacao_localizacao_equip.
 */
function migrarLotacaoDaLocalizacaoEquipamentos_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const abaEq = ss.getSheetByName('tbl_equipamentos');
  const abaLoc = ss.getSheetByName(LocalTableName);
  const model = new EquipmentsModel();
  if (!abaEq || !abaLoc) return { sucesso: false, mensagem: 'Faltam as abas tbl_equipamentos ou ' + LocalTableName + '.' };

  // tbl_localizacao precisa estar na ordem nova (B = LOTACAO, C = LOCALIZADOR)
  const cab = abaLoc.getRange(linhaCabecalhoAba_(abaLoc, numColumnsLocal), 1, 1, 3).getValues()[0]
    .map(function (v) { return String(v || '').trim().toUpperCase(); });
  if (cab[1] !== 'LOTACAO' || cab[2] !== 'LOCALIZADOR') {
    return { sucesso: false, mensagem: LocalTableName + ' não está na ordem nova (A=ID, B=LOTACAO, C=LOCALIZADOR...); cabeçalho atual: ' +
      cab.join(', ') + '. Nada foi alterado. Reorganize a aba e rode as migrações de novo.' };
  }
  if (abaEq.getMaxColumns() <= model.colLotacao) return { sucesso: false, mensagem: 'tbl_equipamentos ainda sem a coluna LOTACAO.' };

  const hoje = Utilities.formatDate(new Date(), 'GMT-3', 'dd/MM/yyyy');
  const agora = Utilities.formatDate(new Date(), 'GMT-3', 'dd/MM/yyyy HH:mm');
  const bkp = [];
  const registrar = function (abaNome, id, patrimonio, original, lotAntes, lotNova, locNova, situacao) {
    bkp.push([agora, abaNome, id, patrimonio, original, lotAntes, lotNova, locNova, situacao]);
  };

  // lotações existentes (reativa a desativada em vez de duplicar)
  const lotacoes = {}, lotExcluidas = {};
  ReadLotacoes_().forEach(function (l) {
    const id = Number(l[lotacaoIdCol]);
    if (!id) return;
    lotacoes[chaveLotacao_(l[lotacaoNomeCol])] = id;
    if (textoLotacao_(l[lotacaoDtExclusaoCol])) lotExcluidas[id] = true;
  });
  let nLot = 0;
  const garantirLotacao = function (nome) {
    let id = lotacoes[chaveLotacao_(nome)];
    if (!id) { id = incluirLotacao_(nome); lotacoes[chaveLotacao_(nome)] = id; nLot++; }
    else if (lotExcluidas[id]) { mudarSituacaoLotacao_(id, false); delete lotExcluidas[id]; }
  };

  // ----- tbl_localizacao
  const dadosLoc = ReadLocalizacoesCompleto();
  const locAtivas = {};   // chave do nome -> true
  dadosLoc.forEach(function (l) {
    if (l[localIdCol - 1] !== '' && !String(l[LocalDtExclusaoCol - 1] || '').trim()) locAtivas[chaveLotacao_(l[localNameCol - 1])] = true;
  });
  const mudancasLoc = [];  // [linha, coluna, valor]
  let nLocConv = 0, nLocDesat = 0, nLocNova = 0;
  dadosLoc.forEach(function (l, i) {
    if (l[localIdCol - 1] === '' || String(l[LocalDtExclusaoCol - 1] || '').trim()) return;
    const original = textoLotacao_(l[localNameCol - 1]);
    const s = separarLotacaoLocalizacao_(original);
    if (!s) return;
    const linha = i + firstLineLocal;
    garantirLotacao(s.lotacao);
    delete locAtivas[chaveLotacao_(original)];
    if (s.localizacao && !locAtivas[chaveLotacao_(s.localizacao)]) {
      mudancasLoc.push([linha, localNameCol, s.localizacao], [linha, localLotacaoCol, ''], [linha, LocalDtAlteracao, hoje]);
      locAtivas[chaveLotacao_(s.localizacao)] = true;
      nLocConv++;
      registrar(LocalTableName, l[localIdCol - 1], '', original, '', s.lotacao, s.localizacao, 'localização convertida na mesma linha');
    } else {
      mudancasLoc.push([linha, LocalDtExclusaoCol, hoje], [linha, LocalDtAlteracao, hoje]);
      nLocDesat++;
      registrar(LocalTableName, l[localIdCol - 1], '', original, '', s.lotacao, s.localizacao,
        s.localizacao ? 'localização desativada: "' + s.localizacao + '" já existe' : 'localização desativada: o texto é só a vara');
    }
  });

  // ----- tbl_equipamentos
  const linhas = ReadSheet('tbl_equipamentos', 3, model.numColumns);
  const colLoc = linhas.map(function (l) { return [l[model.colLocalizacao]]; });
  const colLot = linhas.map(function (l) { return [l[model.colLotacao]]; });
  const novasLoc = [];
  let nEquip = 0, nSem = 0, nConflito = 0;
  linhas.forEach(function (l, i) {
    if (!Number(l[model.colId])) return;
    const original = textoLotacao_(l[model.colLocalizacao]);
    if (!original) return;
    const lotAntes = textoLotacao_(l[model.colLotacao]);
    const pat = String(l[model.colPatrimonio] || '');
    const s = separarLotacaoLocalizacao_(original);
    if (!s && lotAntes) return;   // já tem lotação (já separado antes)
    if (!s) { nSem++; registrar('tbl_equipamentos', l[model.colId], pat, original, lotAntes, '', '', 'NÃO RECONHECIDA: sem "Nª Vara Federal" no início; nada mudou'); return; }
    if (lotAntes && chaveLotacao_(lotAntes) !== chaveLotacao_(s.lotacao)) {
      nConflito++; registrar('tbl_equipamentos', l[model.colId], pat, original, lotAntes, s.lotacao, s.localizacao, 'JÁ TINHA OUTRA LOTAÇÃO; nada mudou'); return;
    }
    garantirLotacao(s.lotacao);
    if (s.localizacao && !locAtivas[chaveLotacao_(s.localizacao)]) { novasLoc.push(s.localizacao); locAtivas[chaveLotacao_(s.localizacao)] = true; }
    colLot[i] = [s.lotacao];
    colLoc[i] = [s.localizacao];
    nEquip++;
    registrar('tbl_equipamentos', l[model.colId], pat, original, lotAntes, s.lotacao, s.localizacao, 'separada');
  });

  // cópia antes de gravar
  let abaBkp = ss.getSheetByName(ABA_BKP_LOTACAO_EQUIP);
  if (!abaBkp) {
    abaBkp = ss.insertSheet(ABA_BKP_LOTACAO_EQUIP);
    abaBkp.getRange(1, 1, 1, 9).setValues([['DATA', 'ABA', 'ID', 'PATRIMONIO', 'TEXTO_ORIGINAL', 'LOTACAO_ANTES',
      'LOTACAO_NOVA', 'LOCALIZACAO_NOVA', 'SITUACAO']]).setFontWeight('bold');
    abaBkp.setFrozenRows(1);
  }
  if (bkp.length) abaBkp.getRange(abaBkp.getLastRow() + 1, 1, bkp.length, 9).setValues(bkp);

  mudancasLoc.forEach(function (m) { abaLoc.getRange(m[0], m[1]).setValue(m[2]); });
  novasLoc.forEach(function (nome) {
    const r = cadastrarLocalizacaoCompleta_(nome, '');
    if (r && r.sucesso === false && !/já está cadastrada/i.test(r.mensagem || '')) throw new Error('Localização "' + nome + '": ' + r.mensagem);
    nLocNova++;
  });
  if (linhas.length) {
    abaEq.getRange(3, model.colLocalizacao + 1, linhas.length, 1).setValues(colLoc);
    abaEq.getRange(3, model.colLotacao + 1, linhas.length, 1).setValues(colLot);
  }

  return { sucesso: true, mensagem: nEquip + ' equipamento(s) separados; ' + nLot + ' lotação(ões) cadastradas; localizações: ' +
    nLocConv + ' convertidas, ' + nLocDesat + ' desativadas, ' + nLocNova + ' novas; ' + nSem + ' equipamento(s) sem vara no texto e ' +
    nConflito + ' com outra lotação ficaram como estavam (veja a aba ' + ABA_BKP_LOTACAO_EQUIP + ')' };
}
