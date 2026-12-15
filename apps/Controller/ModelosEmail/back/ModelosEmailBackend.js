// =====================================================
// MODELOS DE E-MAIL + ENVIO DE E-MAIL DO CHAMADO
// Modelos: Configuração > Modelos de e-mail (tbl_modelos_email). Assunto e
// corpo aceitam {{campo}}; os campos vêm de camposModeloEmail_ e são
// preenchidos com os dados do chamado (prepararEmailChamado). O envio sai
// pela conta de quem está usando o sistema (web app USER_ACCESSING) e fica
// registrado no histórico do chamado.
// =====================================================

// Contextos de modelo: e-mail do chamado (para a empresa do contrato) ou
// da garantia (para o fornecedor da peça/material).
const CONTEXTOS_MODELO_EMAIL = ['chamado', 'garantia'];

function contextoModeloEmail_(valor) {
  return String(valor || '').toLowerCase() === 'garantia' ? 'garantia' : 'chamado';
}

// Campos disponíveis nos modelos: { chave, rotulo }. A chave é o que vai
// entre {{ }}; o valor sai de valoresCamposEmailChamado_ /
// valoresCamposEmailGarantia_.
function camposModeloEmail_(contexto) {
  if (contextoModeloEmail_(contexto) === 'garantia') {
    return [
      { chave: 'numero_garantia', rotulo: 'Nº da garantia' },
      { chave: 'item', rotulo: 'Peça/material' },
      { chave: 'tipo_item', rotulo: 'Tipo (peça ou material de consumo)' },
      { chave: 'marca', rotulo: 'Marca' },
      { chave: 'modelo', rotulo: 'Modelo' },
      { chave: 'numero_serie', rotulo: 'Número de série' },
      { chave: 'nota_fiscal', rotulo: 'Nota fiscal' },
      { chave: 'data_nota', rotulo: 'Data da nota' },
      { chave: 'garantia_ate', rotulo: 'Garantia até' },
      { chave: 'fornecedor', rotulo: 'Fornecedor' },
      { chave: 'defeito', rotulo: 'Defeito' },
      { chave: 'data_abertura', rotulo: 'Data de abertura' },
      { chave: 'protocolo', rotulo: 'Protocolo do fornecedor' },
      { chave: 'prazo_resposta', rotulo: 'Prazo de resposta' }
    ].concat(camposRemetenteEmail_());
  }
  return [
    { chave: 'numero_chamado', rotulo: 'Nº do chamado' },
    { chave: 'assunto', rotulo: 'Assunto do chamado' },
    { chave: 'tipo', rotulo: 'Tipo de manutenção' },
    { chave: 'prioridade', rotulo: 'Prioridade' },
    { chave: 'status', rotulo: 'Status' },
    { chave: 'descricao', rotulo: 'Descrição' },
    { chave: 'equipamentos', rotulo: 'Equipamentos' },
    { chave: 'data_abertura', rotulo: 'Data de abertura' },
    { chave: 'aberto_por', rotulo: 'Aberto por' },
    { chave: 'atribuido_a', rotulo: 'Atribuído a' },
    { chave: 'contrato', rotulo: 'Nº do contrato' },
    { chave: 'empresa', rotulo: 'Empresa' },
    { chave: 'competencia', rotulo: 'Competência' },
    { chave: 'data_prevista', rotulo: 'Data prevista' },
    { chave: 'prazo_atendimento', rotulo: 'Prazo de atendimento' },
    { chave: 'prazo_solucao', rotulo: 'Prazo de solução' }
  ].concat(camposRemetenteEmail_());
}

// Campos de quem envia (cadastro em Configuração > Usuários), iguais no
// chamado e na garantia. Valores: valoresRemetenteEmail_.
function camposRemetenteEmail_() {
  return [
    { chave: 'usuario', rotulo: 'Seu nome' },
    { chave: 'usuario_email', rotulo: 'Seu e-mail' },
    { chave: 'usuario_telefone', rotulo: 'Seu telefone / ramal' },
    { chave: 'usuario_setor', rotulo: 'Seu setor' },
    { chave: 'data_hoje', rotulo: 'Data de hoje' }
  ];
}

/**
 * Dados de quem envia: nome, e-mail (do cadastro ou, vazio, o da conta
 * Google), telefone/ramal e setor.
 */
function valoresRemetenteEmail_() {
  const u = buscarUsuarioLogado();
  return {
    usuario: u.nome || 'Desconhecido',
    usuario_email: u.emailContato || u.email || '',
    usuario_telefone: u.telefone || '',
    usuario_setor: u.setor || ''
  };
}

// Modelos gravados na primeira vez que a aba é criada (os mesmos assuntos
// que a tela de detalhes do chamado oferecia antes, agora editáveis).
function modelosEmailIniciais_() {
  const rodape = '\n\nAtenciosamente,\n{{usuario}}';
  return [
    {
      nome: 'Solicitação de atendimento',
      assunto: 'Chamado #{{numero_chamado}} — Solicitação de atendimento (Contrato {{contrato}})',
      corpo: 'Prezados,\n\nSolicitamos atendimento referente ao chamado #{{numero_chamado}}, aberto em {{data_abertura}}.\n\n' +
        'Assunto: {{assunto}}\nEquipamento: {{equipamentos}}\nContrato: {{contrato}} — {{empresa}}\n' +
        'Prazo de atendimento: {{prazo_atendimento}}\n\nFicamos no aguardo do retorno.' + rodape
    },
    {
      nome: 'Cobrança de prazo de atendimento',
      assunto: 'Chamado #{{numero_chamado}} — Cobrança de prazo de atendimento (Contrato {{contrato}})',
      corpo: 'Prezados,\n\nO chamado #{{numero_chamado}} ({{assunto}}), vinculado ao contrato {{contrato}} — {{empresa}}, ' +
        'tem prazo de atendimento até {{prazo_atendimento}} e ainda não identificamos retorno.\n\n' +
        'Solicitamos posicionamento com urgência.' + rodape
    },
    {
      nome: 'Cobrança de prazo de solução',
      assunto: 'Chamado #{{numero_chamado}} — Cobrança de prazo de solução (Contrato {{contrato}})',
      corpo: 'Prezados,\n\nO chamado #{{numero_chamado}} ({{assunto}}), vinculado ao contrato {{contrato}} — {{empresa}}, ' +
        'tem prazo de solução até {{prazo_solucao}} e o atendimento ainda não foi concluído.\n\n' +
        'Solicitamos posicionamento sobre a solução definitiva.' + rodape
    },
    {
      nome: 'Agendamento da execução do serviço',
      assunto: 'Chamado #{{numero_chamado}} — Agendamento da execução do serviço (Contrato {{contrato}})',
      corpo: 'Prezados,\n\nGostaríamos de agendar a execução do serviço referente ao chamado #{{numero_chamado}} ({{assunto}}), ' +
        'equipamento {{equipamentos}}.\nData prevista: {{data_prevista}}\n\nPor favor, indiquem data e horário disponíveis.' + rodape
    },
    {
      nome: 'Solicitação de atualização',
      assunto: 'Chamado #{{numero_chamado}} — Solicitação de atualização',
      corpo: 'Prezados,\n\nSolicitamos uma atualização sobre o andamento do chamado #{{numero_chamado}} ({{assunto}}), ' +
        'vinculado ao contrato {{contrato}} — {{empresa}}.' + rodape
    }
  ].map(function (m) { m.contexto = 'chamado'; return m; }).concat(modelosEmailIniciaisGarantia_());
}

function modelosEmailIniciaisGarantia_() {
  const rodape = '\n\nAtenciosamente,\n{{usuario}}';
  return [
    {
      nome: 'Acionamento de garantia',
      assunto: 'Acionamento de garantia nº {{numero_garantia}} — {{item}}',
      corpo: 'Prezados,\n\nSolicitamos o atendimento em garantia do item abaixo, que apresentou defeito.\n\n' +
        '{{tipo_item}}: {{item}}\nMarca/modelo: {{marca}} {{modelo}}\nNúmero de série: {{numero_serie}}\n' +
        'Nota fiscal: {{nota_fiscal}} de {{data_nota}}\nGarantia até: {{garantia_ate}}\n\nDefeito: {{defeito}}\n\n' +
        'Pedimos que informem o número de protocolo e os próximos passos (troca, reparo ou reembolso).' + rodape
    },
    {
      nome: 'Cobrança de resposta da garantia',
      assunto: 'Garantia nº {{numero_garantia}} — Cobrança de resposta (protocolo {{protocolo}})',
      corpo: 'Prezados,\n\nO acionamento de garantia nº {{numero_garantia}} ({{item}}, NS {{numero_serie}}), protocolo {{protocolo}}, ' +
        'tinha resposta prevista até {{prazo_resposta}} e ainda não recebemos retorno.\n\nSolicitamos posicionamento com urgência.' + rodape
    }
  ].map(function (m) { m.contexto = 'garantia'; return m; });
}

/**
 * Cria a aba de modelos (com os modelos iniciais) se ainda não existir. Em
 * aba antiga, sem a coluna CONTEXTO, cria o cabeçalho e inclui os modelos
 * de garantia (uma vez só).
 */
function garantirAbaModelosEmail_() {
  const r = criarAbaSeNaoExistir_(modelosEmailTableName, CABECALHO_MODELOS_EMAIL);
  const aba = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(modelosEmailTableName);
  const hoje = Utilities.formatDate(new Date(), 'GMT-3', 'dd/MM/yyyy');
  const linhaModelo = function (m, id) { return [id, m.nome, m.assunto, m.corpo, hoje, '', '', m.contexto]; };
  if (r.criada) {
    const linhas = modelosEmailIniciais_().map(function (m, i) { return linhaModelo(m, i + 1); });
    aba.getRange(firstLineModelosEmail, 1, linhas.length, numColumnsModelosEmail).setValues(linhas);
    return r;
  }
  if (String(aba.getRange(firstLineModelosEmail - 1, modeloEmailContextoCol + 1).getValue() || '').trim() === '') {
    aba.getRange(firstLineModelosEmail - 1, modeloEmailContextoCol + 1).setValue('CONTEXTO');
    const pos = proximoIdTabela(aba, firstLineModelosEmail);
    const linhas = modelosEmailIniciaisGarantia_().map(function (m, i) { return linhaModelo(m, pos.novoId + i); });
    aba.getRange(pos.proximaLinha, 1, linhas.length, numColumnsModelosEmail).setValues(linhas);
    return { sucesso: true, criada: false, mensagem: "Aba '" + modelosEmailTableName + "': coluna CONTEXTO e modelos de garantia incluídos." };
  }
  return r;
}

function modelosEmailPrecisaSetup_() {
  const aba = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(modelosEmailTableName);
  return !aba || String(aba.getRange(firstLineModelosEmail - 1, modeloEmailContextoCol + 1).getValue() || '').trim() === '';
}

function modelosEmailAtivos_(contexto) {
  return ReadModelosEmail()
    .filter(function (l) { return String(l[modeloEmailIdCol] || '').trim() !== '' && !String(l[modeloEmailDtExclusaoCol] || '').trim(); })
    .map(function (l) {
      return {
        id: Number(l[modeloEmailIdCol]),
        nome: String(l[modeloEmailNomeCol] || '').trim(),
        assunto: String(l[modeloEmailAssuntoCol] || ''),
        corpo: String(l[modeloEmailCorpoCol] || ''),
        contexto: contextoModeloEmail_(l[modeloEmailContextoCol])
      };
    })
    .filter(function (m) { return !contexto || m.contexto === contextoModeloEmail_(contexto); })
    .sort(function (a, b) { return a.nome.localeCompare(b.nome, 'pt-BR'); });
}

/**
 * { sucesso, modelos: [{ id, nome, assunto, corpo, contexto }], campos, camposPorContexto }
 * contexto ('chamado' | 'garantia'): só os modelos dele; sem contexto, todos.
 */
function listarModelosEmail(contexto) {
  const camposPorContexto = { chamado: camposModeloEmail_('chamado'), garantia: camposModeloEmail_('garantia') };
  try {
    if (modelosEmailPrecisaSetup_()) executarComLock(garantirAbaModelosEmail_);
    return {
      sucesso: true, modelos: modelosEmailAtivos_(contexto),
      campos: camposModeloEmail_(contexto), camposPorContexto: camposPorContexto
    };
  } catch (e) {
    return { sucesso: false, mensagem: 'Erro no servidor: ' + e.message, modelos: [], campos: camposModeloEmail_(contexto), camposPorContexto: camposPorContexto };
  }
}

/** Inclui (sem id) ou altera (com id) um modelo. dados: { id, nome, assunto, corpo, contexto } */
function salvarModeloEmail(dados) {
  const semAcesso = semPermissao_('nav-configuracoes-modelos-email'); if (semAcesso) return semAcesso;
  try {
    return executarComLock(function () { return salvarModeloEmail_(dados); });
  } catch (e) {
    return { sucesso: false, mensagem: 'Erro no servidor: ' + e.message };
  }
}

function salvarModeloEmail_(dados) {
  const id = Number(dados && dados.id) || 0;
  const nome = String((dados && dados.nome) || '').trim();
  const assunto = String((dados && dados.assunto) || '').trim();
  const corpo = String((dados && dados.corpo) || '').replace(/\r\n/g, '\n').replace(/\s+$/, '');
  const contexto = contextoModeloEmail_(dados && dados.contexto);

  if (!nome) return { sucesso: false, mensagem: 'Digite o nome do modelo.' };
  if (!assunto) return { sucesso: false, mensagem: 'Digite o assunto do e-mail.' };
  if (!corpo.trim()) return { sucesso: false, mensagem: 'Digite o texto do e-mail.' };

  garantirAbaModelosEmail_();
  const aba = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(modelosEmailTableName);
  const linhas = ReadModelosEmail();

  const repetido = linhas.some(function (l) {
    return !String(l[modeloEmailDtExclusaoCol] || '').trim() && Number(l[modeloEmailIdCol]) !== id &&
      String(l[modeloEmailNomeCol] || '').trim().toLowerCase() === nome.toLowerCase();
  });
  if (repetido) return { sucesso: false, mensagem: 'Já existe um modelo com o nome "' + nome + '".' };

  const hoje = Utilities.formatDate(new Date(), 'GMT-3', 'dd/MM/yyyy');

  if (id) {
    const idx = linhas.findIndex(function (l) { return Number(l[modeloEmailIdCol]) === id; });
    if (idx === -1 || String(linhas[idx][modeloEmailDtExclusaoCol] || '').trim()) {
      return { sucesso: false, mensagem: 'Modelo não encontrado.' };
    }
    const linha = idx + firstLineModelosEmail;
    aba.getRange(linha, modeloEmailNomeCol + 1, 1, 3).setValues([[nome, assunto, corpo]]);
    aba.getRange(linha, modeloEmailDtAlteracaoCol + 1).setValue(hoje);
    aba.getRange(linha, modeloEmailContextoCol + 1).setValue(contexto);
    return { sucesso: true, mensagem: 'Modelo alterado com sucesso!', id: id };
  }

  const pos = proximoIdTabela(aba, firstLineModelosEmail);
  aba.getRange(pos.proximaLinha, 1, 1, numColumnsModelosEmail).setValues([[pos.novoId, nome, assunto, corpo, hoje, '', '', contexto]]);
  return { sucesso: true, mensagem: 'Modelo salvo com sucesso!', id: pos.novoId };
}

/** Exclusão lógica (preenche DATA_EXCLUSAO). */
function excluirModeloEmail(idInput) {
  const semAcesso = semPermissao_('nav-configuracoes-modelos-email'); if (semAcesso) return semAcesso;
  try {
    return executarComLock(function () {
      const id = Number(idInput);
      if (!id) return { sucesso: false, mensagem: 'ID do modelo inválido.' };
      const aba = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(modelosEmailTableName);
      if (!aba) return { sucesso: false, mensagem: 'Modelo não encontrado.' };
      const idx = ReadModelosEmail().findIndex(function (l) { return Number(l[modeloEmailIdCol]) === id; });
      if (idx === -1) return { sucesso: false, mensagem: 'Modelo não encontrado.' };
      const hoje = Utilities.formatDate(new Date(), 'GMT-3', 'dd/MM/yyyy');
      aba.getRange(idx + firstLineModelosEmail, modeloEmailDtExclusaoCol + 1).setValue(hoje);
      return { sucesso: true, mensagem: 'Modelo excluído com sucesso!' };
    });
  } catch (e) {
    return { sucesso: false, mensagem: 'Erro no servidor: ' + e.message };
  }
}

// ===== E-MAIL DO CHAMADO =====

function valoresCamposEmailChamado_(c) {
  const texto = function (v) { return String(v === undefined || v === null ? '' : v).trim(); };
  return Object.assign({
    numero_chamado: texto(c.id),
    assunto: texto(c.motivo),
    tipo: texto(c.tipo),
    prioridade: texto(c.prioridade),
    status: texto(c.status) === 'Concluido' ? 'Concluído' : texto(c.status),
    descricao: texto(c.observacao),
    equipamentos: texto(c.equipamento),
    data_abertura: texto(c.dataAbertura),
    aberto_por: texto(c.abertoPor),
    atribuido_a: texto(c.atribuidoA),
    contrato: texto(c.contratoNumero),
    empresa: texto(c.contratoEmpresa),
    competencia: texto(c.competencia),
    data_prevista: texto(c.dataPrevista),
    prazo_atendimento: texto(c.prazoAtendimento),
    prazo_solucao: texto(c.prazoSolucao),
    data_hoje: Utilities.formatDate(new Date(), 'GMT-3', 'dd/MM/yyyy')
  }, valoresRemetenteEmail_());   // usuario, usuario_email, usuario_telefone, usuario_setor
}

/** Último e-mail enviado pelo sistema para o chamado (ou null). */
function ultimoEmailChamado_(chamadoId) {
  const enviados = ReadTicketEmails().filter(function (l) {
    return Number(l[ticketEmailChamadoIdCol - 1]) === Number(chamadoId) && !String(l[ticketEmailDtExclusaoCol - 1] || '').trim();
  });
  if (!enviados.length) return null;
  const l = enviados[enviados.length - 1];
  return {
    para: String(l[ticketEmailParaCol - 1] || ''),
    cc: String(l[ticketEmailCcCol - 1] || ''),
    assunto: String(l[ticketEmailAssuntoCol - 1] || ''),
    corpo: String(l[ticketEmailCorpoCol - 1] || ''),
    enviadoEm: String(l[ticketEmailEnviadoEmCol - 1] || ''),
    enviadoPor: String(l[ticketEmailEnviadoPorCol - 1] || ''),
    total: enviados.length
  };
}

/** Guarda o e-mail enviado (cria a aba no 1º envio). */
function registrarEmailChamado_(chamadoId, para, cc, assunto, corpo) {
  executarComLock(function () {
    criarAbaSeNaoExistir_(ticketEmailsTableName, CABECALHO_CHAMADO_EMAILS);
    const aba = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(ticketEmailsTableName);
    const pos = proximoIdTabela(aba, firstLineTicketEmails);
    const agora = Utilities.formatDate(new Date(), 'GMT-3', 'dd/MM/yyyy HH:mm');
    aba.getRange(pos.proximaLinha, 1, 1, numColumnsTicketEmails)
      .setValues([[pos.novoId, chamadoId, para, cc, assunto, corpo, agora, nomeUsuarioLogado(), '']]);
  });
}

/**
 * Tudo que a tela de envio precisa: destinatário sugerido (e-mail do
 * contrato ou do fornecedor), valores dos campos, modelos e campos, e o
 * último e-mail enviado (para o "Reenviar e-mail" da edição).
 */
function prepararEmailChamado(chamadoId) {
  try {
    const det = buscarChamadoDetalhado(chamadoId);
    if (!det || !det.sucesso) return { sucesso: false, mensagem: (det && det.mensagem) || 'Chamado não encontrado.' };
    const c = det.chamado;
    const lista = listarModelosEmail('chamado');
    return {
      sucesso: true,
      contexto: 'chamado',
      registroId: c.id,
      chamadoId: c.id,
      para: String(c.contratoEmail || '').trim(),
      empresa: String(c.contratoEmpresa || '').trim(),
      valores: valoresCamposEmailChamado_(c),
      modelos: lista.modelos || [],
      campos: lista.campos || camposModeloEmail_('chamado'),
      ultimoEmail: ultimoEmailChamado_(c.id),
      // documentos para anexar: anexos do chamado (notas: busca no cadastro de peças)
      aquisicoes: [],
      anexosRegistro: anexosChamadoParaEmail_(c.id)
    };
  } catch (e) {
    return { sucesso: false, mensagem: 'Erro no servidor: ' + e.message };
  }
}

// "a@x.com; b@y.com" -> ['a@x.com', 'b@y.com'] (null se algum for inválido)
function listaEmails_(texto) {
  const itens = String(texto || '').split(/[;,\s]+/).map(function (s) { return s.trim(); }).filter(Boolean);
  const valido = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const invalidos = itens.filter(function (s) { return !valido.test(s); });
  return { itens: itens, invalidos: invalidos };
}

/**
 * Confere o e-mail digitado na tela (destinatários, assunto, texto, campos
 * de modelo sem preencher). { sucesso, mensagem } ou { sucesso, para, cc,
 * assunto, corpo }. Usado pelo chamado e pela garantia.
 */
function validarEmailDigitado_(dados) {
  const para = listaEmails_(dados && dados.para);
  const cc = listaEmails_(dados && dados.cc);
  if (!para.itens.length) return { sucesso: false, mensagem: 'Informe o e-mail do destinatário.' };
  const invalidos = para.invalidos.concat(cc.invalidos);
  if (invalidos.length) return { sucesso: false, mensagem: 'E-mail inválido: ' + invalidos.join(', ') };
  const assunto = String((dados && dados.assunto) || '').trim();
  const corpo = String((dados && dados.corpo) || '').replace(/\r\n/g, '\n');
  if (!assunto) return { sucesso: false, mensagem: 'Digite o assunto do e-mail.' };
  if (!corpo.trim()) return { sucesso: false, mensagem: 'Digite o texto do e-mail.' };
  if (/\{\{\s*\w+\s*\}\}/.test(assunto + corpo)) {
    return { sucesso: false, mensagem: 'O e-mail ainda tem campos do modelo sem preencher ({{...}}). Revise o texto antes de enviar.' };
  }
  return { sucesso: true, para: para.itens, cc: cc.itens, assunto: assunto, corpo: corpo };
}

// ===== CONFIRMAÇÃO DE LEITURA =====
// O MailApp não aceita cabeçalhos próprios; com a confirmação de leitura o
// e-mail vai pela API do Gmail (serviço avançado "Gmail", habilitado no
// appsscript.json) com Disposition-Notification-To / Return-Receipt-To
// apontando para quem envia. Quem decide devolver a confirmação é o
// programa de e-mail do destinatário (pode perguntar ou ignorar).

// Cabeçalho com acento (RFC 2047), em pedaços curtos
function cabecalhoMimeUtf8_(texto) {
  const s = String(texto || '');
  if (/^[\x20-\x7e]*$/.test(s)) return s;
  const pedacos = [];
  for (let i = 0; i < s.length; i += 30) {
    pedacos.push('=?UTF-8?B?' + Utilities.base64Encode(s.slice(i, i + 30), Utilities.Charset.UTF_8) + '?=');
  }
  return pedacos.join('\r\n ');
}

// Nome de arquivo para o cabeçalho do anexo (com acento: RFC 2047, inteiro)
function nomeArquivoMime_(nome) {
  const s = String(nome || 'anexo').replace(/["\r\n]/g, '');
  return /^[\x20-\x7e]*$/.test(s) ? s : '=?UTF-8?B?' + Utilities.base64Encode(s, Utilities.Charset.UTF_8) + '?=';
}

const base64EmLinhas_ = function (b64) { return b64.replace(/(.{76})/g, '$1\r\n'); };

/**
 * E-mail em MIME (API do Gmail). anexos: [Blob] -- com anexos, vira
 * multipart/mixed (texto + um bloco por arquivo).
 */
function montarMimeEmail_(para, cc, assunto, corpo, confirmarPara, anexos) {
  const linhas = ['To: ' + para.join(', ')];
  if (cc.length) linhas.push('Cc: ' + cc.join(', '));
  linhas.push('Subject: ' + cabecalhoMimeUtf8_(assunto));
  if (confirmarPara) {
    linhas.push('Disposition-Notification-To: ' + confirmarPara);
    linhas.push('Return-Receipt-To: ' + confirmarPara);
  }
  const corpo64 = base64EmLinhas_(Utilities.base64Encode(corpo.replace(/\n/g, '\r\n'), Utilities.Charset.UTF_8));
  if (!anexos || !anexos.length) {
    linhas.push('MIME-Version: 1.0', 'Content-Type: text/plain; charset=UTF-8', 'Content-Transfer-Encoding: base64', '');
    linhas.push(corpo64);
    return linhas.join('\r\n');
  }
  const limite = 'limite_' + Utilities.getUuid().replace(/-/g, '');
  linhas.push('MIME-Version: 1.0', 'Content-Type: multipart/mixed; boundary="' + limite + '"', '');
  linhas.push('--' + limite, 'Content-Type: text/plain; charset=UTF-8', 'Content-Transfer-Encoding: base64', '', corpo64);
  anexos.forEach(function (blob) {
    const nome = nomeArquivoMime_(blob.getName());
    linhas.push('--' + limite,
      'Content-Type: ' + (blob.getContentType() || 'application/octet-stream') + '; name="' + nome + '"',
      'Content-Disposition: attachment; filename="' + nome + '"',
      'Content-Transfer-Encoding: base64', '',
      base64EmLinhas_(Utilities.base64Encode(blob.getBytes())));
  });
  linhas.push('--' + limite + '--');
  return linhas.join('\r\n');
}

/**
 * Envia e diz se a confirmação de leitura foi pedida. Sem o serviço do
 * Gmail habilitado (ou sem o e-mail de quem envia), vai pelo MailApp, sem
 * confirmação. anexos: [Blob] (opcional).
 */
function enviarEmailComConfirmacao_(para, cc, assunto, corpo, pedirConfirmacao, anexos) {
  const remetente = pedirConfirmacao ? emailUsuarioLogado_() : '';
  const temGmail = typeof Gmail !== 'undefined' && Gmail && Gmail.Users && Gmail.Users.Messages;
  if (pedirConfirmacao && remetente && temGmail) {
    const mime = montarMimeEmail_(para, cc, assunto, corpo, remetente, anexos);
    Gmail.Users.Messages.send({ raw: Utilities.base64EncodeWebSafe(mime, Utilities.Charset.UTF_8) }, 'me');
    return { confirmacao: true };
  }
  if (MailApp.getRemainingDailyQuota() < para.length + cc.length) {
    throw new Error('a cota diária de envio de e-mails da sua conta acabou. Tente amanhã.');
  }
  const opcoes = { to: para.join(','), subject: assunto, body: corpo };
  if (cc.length) opcoes.cc = cc.join(',');
  if (anexos && anexos.length) opcoes.attachments = anexos;
  MailApp.sendEmail(opcoes);
  return {
    confirmacao: false,
    aviso: pedirConfirmacao ? (temGmail ? 'Não foi possível identificar o seu e-mail para pedir a confirmação de leitura.'
      : 'Confirmação de leitura não solicitada: o serviço do Gmail não está habilitado no projeto.') : ''
  };
}

// ===== DOCUMENTOS ANEXADOS (chamado e garantia) =====

// Anexos do chamado (sem a aba de anexos, lista vazia)
function anexosChamadoParaEmail_(chamadoId) {
  try { return buscarAnexosChamado(chamadoId) || []; } catch (e) { return []; }
}

const LIMITE_ANEXOS_EMAIL_BYTES = 20 * 1024 * 1024;   // Gmail aceita 25 MB com a codificação

/**
 * Blobs dos documentos escolhidos na tela de envio. anexos: {
 * aquisicoes: [id da nota em tbl_pecas_aquisicoes], registro: [id do anexo
 * do chamado/garantia] (garantia: nome antigo), arquivos: [{ nome, tipo,
 * base64 }] }. anexosDoRegistro: lista de buscarAnexos* do registro.
 */
function blobsAnexosEmail_(anexos, anexosDoRegistro) {
  const a = anexos || {};
  const blobs = [];
  (a.aquisicoes || []).forEach(function (idAq) { blobs.push(blobAquisicao_(idAq)); });
  (a.registro || a.garantia || []).forEach(function (idAn) {
    const an = (anexosDoRegistro || []).find(function (x) { return Number(x.id) === Number(idAn); });
    const idArq = an ? idArquivoDrive_(an.url) : '';
    if (!idArq) throw new Error('anexo ' + idAn + ' não encontrado.');
    blobs.push(DriveApp.getFileById(idArq).getBlob().setName(String(an.nomeArquivo || 'anexo')));
  });
  (a.arquivos || []).forEach(function (arq) {
    if (!arq || !arq.base64) return;
    blobs.push(Utilities.newBlob(Utilities.base64Decode(arq.base64), arq.tipo || 'application/octet-stream', arq.nome || 'anexo'));
  });
  const total = blobs.reduce(function (s, b) { return s + b.getBytes().length; }, 0);
  if (total > LIMITE_ANEXOS_EMAIL_BYTES) throw new Error('os anexos passam de 20 MB no total. Escolha menos documentos.');
  return blobs;
}

/** dados: { chamadoId, para, cc, assunto, corpo, confirmacaoLeitura, anexos } */
function enviarEmailChamado(dados) {
  const semAcesso = semPermissao_('nav-chamado-view'); if (semAcesso) return semAcesso;
  try {
    const chamadoId = Number(dados && dados.chamadoId);
    if (!chamadoId) return { sucesso: false, mensagem: 'Chamado inválido.' };
    if (!ReadTickets().some(function (l) { return Number(l[0]) === chamadoId; })) {
      return { sucesso: false, mensagem: 'Chamado não encontrado (ID ' + chamadoId + ').' };
    }

    const v = validarEmailDigitado_(dados);
    if (!v.sucesso) return v;
    const para = { itens: v.para }, cc = { itens: v.cc }, assunto = v.assunto, corpo = v.corpo;

    // documentos escolhidos (notas do cadastro de peças, anexos do chamado, arquivos do computador)
    let blobs;
    try { blobs = blobsAnexosEmail_(dados.anexos, dados.anexos && (dados.anexos.registro || []).length ? anexosChamadoParaEmail_(chamadoId) : []); }
    catch (erroAnexo) { return { sucesso: false, mensagem: 'Não foi possível anexar: ' + erroAnexo.message }; }
    const nomesAnexos = blobs.map(function (b) { return b.getName(); });

    // confirmação de leitura: pedida, a não ser que venha desmarcada
    const envio = enviarEmailComConfirmacao_(para.itens, cc.itens, assunto, corpo, dados.confirmacaoLeitura !== false, blobs);

    // Guarda o e-mail para poder reenviar; falha aqui não desfaz o envio
    try {
      registrarEmailChamado_(chamadoId, para.itens.join('; '), cc.itens.join('; '), assunto, corpo);
    } catch (erroRegistro) {
      console.error('Não foi possível guardar o e-mail enviado: ' + erroRegistro.message);
    }

    // arquivos do computador ficam também nos anexos do chamado
    ((dados.anexos && dados.anexos.arquivos) || []).forEach(function (arq) {
      if (!arq || !arq.base64) return;
      try { adicionarAnexoChamado(chamadoId, 'Outro', { nome: arq.nome, tipo: arq.tipo, base64: arq.base64 }); }
      catch (erroGuardar) { console.error('Anexo enviado não guardado: ' + erroGuardar.message); }
    });

    adicionarHistoricoSistema_(chamadoId, 'E-mail enviado para ' + para.itens.join(', ') +
      (cc.itens.length ? ' (cópia: ' + cc.itens.join(', ') + ')' : '') +
      (envio.confirmacao ? ', com confirmação de leitura solicitada' : '') + '. Assunto: ' + assunto +
      (nomesAnexos.length ? '. Anexos: ' + nomesAnexos.join(', ') : ''));

    let mensagem = 'E-mail enviado para ' + para.itens.join(', ') + (nomesAnexos.length ? ', com ' + nomesAnexos.length + ' anexo(s)' : '') + '.';
    if (envio.confirmacao) mensagem += '\nConfirmação de leitura solicitada: se o destinatário aceitar, ela chega na sua caixa de entrada.';
    if (envio.aviso) mensagem += '\n' + envio.aviso;
    return { sucesso: true, mensagem: mensagem, confirmacaoLeitura: envio.confirmacao };
  } catch (e) {
    return { sucesso: false, mensagem: 'Erro ao enviar o e-mail: ' + e.message };
  }
}
