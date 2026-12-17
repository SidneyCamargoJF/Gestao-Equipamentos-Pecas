// =====================================================
// BACKEND (Apps Script) - CADASTRO DE FORNECEDOR
// Chamado pelo cliente (CadastroFornecedorFormJS) via google.script.run
// =====================================================

// Linha 1 = cabeçalho, linha 2 = (reservada/em branco no seu layout atual),
// os dados de fato começam na linha 3.
const PRIMEIRA_LINHA_DADOS_FORNECEDOR = 3;

/** CNPJ só com letras/dígitos, maiúsculo: "12.345.678/0001-90" e "12345678000190" são o mesmo. */
function chaveCnpjFornecedor_(cnpj) {
  return String(cnpj === undefined || cnpj === null ? '' : cnpj).replace(/[^A-Za-z0-9]/g, '').toUpperCase();
}

/**
 * Índice (em dadosTabela, de getDataRange) do fornecedor com esse CNPJ, ou -1.
 * idIgnorar: o próprio fornecedor em edição não conta como repetido.
 */
function indiceFornecedorPorCnpj_(dadosTabela, cnpj, idIgnorar) {
  const chave = chaveCnpjFornecedor_(cnpj);
  if (!chave) return -1;
  for (let i = PRIMEIRA_LINHA_DADOS_FORNECEDOR - 1; i < dadosTabela.length; i++) {
    if (idIgnorar && Number(dadosTabela[i][0]) === Number(idIgnorar)) continue;
    if (chaveCnpjFornecedor_(dadosTabela[i][5]) === chave) return i;
  }
  return -1;
}

/**
 * Salva ou atualiza um fornecedor na aba "tbl_fornecedor".
 * Recebe um objeto com os campos do formulário HTML (ver coletarDadosFornecedor()
 * no cliente). Com dados.id, atualiza ESSE fornecedor (o CNPJ pode mudar);
 * sem id, cria um novo. Nos dois casos o CNPJ não pode ser de outro fornecedor.
 *
 * Retorna { sucesso: boolean, mensagem: string, modo?: 'criacao'|'edicao', id?: number }
 */
function salvarFornecedorBackend(dados) {
  const semAcesso = semPermissao_('nav-fornecedores'); if (semAcesso) return semAcesso;
  // trava: dois salvamentos ao mesmo tempo não geram o mesmo ID
  return executarComLock(function () { return salvarFornecedorBackend_(dados); });
}

function salvarFornecedorBackend_(dados) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const abaTabelaFornecedor = ss.getSheetByName('tbl_fornecedor');

  const razaoSocial = dados.razaoSocial;
  const nomeFantasia = dados.nomeFantasia;
  let cnpj = dados.cnpj;
  const inscricaoEstadual = dados.inscricaoEstadual;
  const inscricaoMunicipal = dados.inscricaoMunicipal;
  const email = dados.email;
  const telefoneFixo = dados.telefoneFixo;
  const telefoneCelular = dados.telefoneCelular;
  const whatsapp = dados.whatsapp;
  let cep = dados.cep;
  const ruaAvenida = dados.ruaAvenida;
  const numero = dados.numero;
  const bairro = dados.bairro;
  const cidade = dados.cidade;
  const estado = dados.estado;
  const complemento = dados.complemento;
  const contato = String(dados.contato || '').trim();
  const prestadorServico = dados.prestadorServico ? "Sim" : "";
  const distribuidorProdutos = dados.distribuidorProdutos ? "Sim" : "";
  const interno = dados.interno ? "Sim" : "";

  const dataAtual = Utilities.formatDate(new Date(), "GMT-3", "dd/MM/yyyy");
  const status = "Ativo";

  if (!dados.prestadorServico && !dados.distribuidorProdutos && !dados.interno) {
    return { sucesso: false, mensagem: 'ERRO: Selecione ao menos um: Prestador de Serviço, Fornecedor de Produtos / Peças ou Interno.' };
  }

  // Validação de campos obrigatórios (repetida no servidor por segurança,
  // mesmo já validando no cliente antes de chamar essa função)
  if (!razaoSocial || !nomeFantasia || !cnpj ||
    !cep || !ruaAvenida || !numero || !bairro || !cidade || !estado) {
    return { sucesso: false, mensagem: 'ERRO: Faltam dados obrigatórios.' };
  }

  // Limpeza de formatação
  cep = cep.toString().replace(/\D/g, '');
  cnpj = cnpj.toString().trim();

  garantirColunasFornecedor_(abaTabelaFornecedor);
  const dadosTabela = abaTabelaFornecedor.getDataRange().getValues();
  const idEdicao = Number(dados.id) || 0;

  // CNPJ de OUTRO fornecedor (comparado só pelos dígitos/letras)
  const idxRepetido = indiceFornecedorPorCnpj_(dadosTabela, cnpj, idEdicao);
  if (idxRepetido !== -1) {
    const outro = String(dadosTabela[idxRepetido][4] || dadosTabela[idxRepetido][3] || '').trim();
    return { sucesso: false, mensagem: 'Já existe ' + (idEdicao ? 'outro' : 'um') + ' fornecedor com este CNPJ' + (outro ? ' (' + outro + ')' : '') + '.' };
  }

  // Edição: acha a linha pelo ID (dadosTabela[0] = linha 1 da planilha)
  let linhaDestino = -1;
  if (idEdicao) {
    for (let i = PRIMEIRA_LINHA_DADOS_FORNECEDOR - 1; i < dadosTabela.length; i++) {
      if (Number(dadosTabela[i][0]) === idEdicao) { linhaDestino = i + 1; break; }
    }
    if (linhaDestino === -1) return { sucesso: false, mensagem: 'Fornecedor em edição não encontrado (ID ' + idEdicao + ').' };
  }

  if (linhaDestino !== -1) {
    // === MODO EDIÇÃO ===
    const idExistente = dadosTabela[linhaDestino - 1][0];
    const dataCadastroOriginal = dadosTabela[linhaDestino - 1][19];
    // mantém a situação (editar um inativo não reativa -- isso é no botão Reativar)
    const statusAtual = String(dadosTabela[linhaDestino - 1][21] || '').trim() || status;

    // Ordem real da planilha: id, prestador, distribuidor, razaoSocial,
    // nomeFantasia, cnpj, inscEstadual, inscMunicipal, email, telefoneFixo,
    // telefoneCelular, whatsapp, cep, ruaAvenida, numero, bairro, cidade,
    // estado, complemento, dtCadastro, dtAlteracao, status, contato, interno.
    const dadosAtualizados = [
      idExistente, prestadorServico, distribuidorProdutos, razaoSocial, nomeFantasia,
      cnpj, inscricaoEstadual, inscricaoMunicipal, email, telefoneFixo, telefoneCelular,
      whatsapp, cep, ruaAvenida, numero, bairro, cidade, estado, complemento,
      dataCadastroOriginal, dataAtual, statusAtual, contato, interno
    ];

    abaTabelaFornecedor.getRange(linhaDestino, 1, 1, numColumnsupplier).setValues([dadosAtualizados]);
    return { sucesso: true, mensagem: 'Fornecedor ATUALIZADO com sucesso!', modo: 'edicao', id: idExistente };

  } else {
    // === MODO CRIAÇÃO ===
    // Se a planilha ainda não tem nenhuma linha de dados (só cabeçalho/linha
    // reservada), a "última linha" pra fins de cálculo é a linha anterior à
    // primeira linha de dados — assim o novo registro cai certinho na linha 3.
    const ultimaLinhaPlanilha = abaTabelaFornecedor.getLastRow();
    const ultimaLinha = Math.max(ultimaLinhaPlanilha, PRIMEIRA_LINHA_DADOS_FORNECEDOR - 1);

    // maior ID + 1 (não o da última linha, que muda se a aba for ordenada)
    const novoId = proximoIdColuna(abaTabelaFornecedor, PRIMEIRA_LINHA_DADOS_FORNECEDOR, 1);

    const novosDados = [
      novoId, prestadorServico, distribuidorProdutos, razaoSocial, nomeFantasia,
      cnpj, inscricaoEstadual, inscricaoMunicipal, email, telefoneFixo, telefoneCelular,
      whatsapp, cep, ruaAvenida, numero, bairro, cidade, estado, complemento,
      dataAtual, "", status, contato, interno
    ];

    abaTabelaFornecedor.getRange(ultimaLinha + 1, 1, 1, numColumnsupplier).setValues([novosDados]);
    return { sucesso: true, mensagem: 'Fornecedor CADASTRADO com sucesso!', modo: 'criacao', id: novoId };
  }
}

/**
 * Cadastro rápido de fornecedor com apenas os campos essenciais (CNPJ, Razão
 * Social, Nome Fantasia, Cidade). Os demais campos ficam em branco e podem
 * ser completados depois pela tela completa de Cadastro de Fornecedor.
 * Chamado pelo botão "+" ao lado do campo Fornecedor no Cadastro de Peças.
 */
function cadastrarFornecedorRapido(dados) {
  const semAcesso = semPermissao_(['nav-fornecedores', 'nav-pecas', 'nav-equipamentos', 'nav-contratos-form', 'nav-notas-view']); if (semAcesso) return semAcesso;
  return executarComLock(function () { return cadastrarFornecedorRapido_(dados); });
}

function cadastrarFornecedorRapido_(dados) {
  try {
    const razaoSocial = ((dados && dados.razaoSocial) || '').toString().trim();
    const nomeFantasia = ((dados && dados.nomeFantasia) || '').toString().trim();
    const cnpj = ((dados && dados.cnpj) || '').toString().trim();
    const cidade = ((dados && dados.cidade) || '').toString().trim();
    const estado = ((dados && dados.estado) || '').toString().trim().toUpperCase();
    const cep = ((dados && dados.cep) || '').toString().replace(/\D/g, '');
    const t = function (v) { return String(v === undefined || v === null ? '' : v).trim(); };
    const contato = t(dados && dados.contato);
    const logradouro = t(dados && dados.logradouro);
    const numero = t(dados && dados.numero);
    const complemento = t(dados && dados.complemento);
    const bairro = t(dados && dados.bairro);
    const email = (dados && dados.email) ? dados.email.toString().trim() : '';
    const telefoneFixo = (dados && dados.telefoneFixo) ? dados.telefoneFixo.toString().trim() : '';

    if (!razaoSocial || !nomeFantasia || !cnpj || !cidade || !estado || !email || !telefoneFixo) {
      return { sucesso: false, mensagem: 'Preencha todos os campos obrigatórios.' };
    }

    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const abaTabelaFornecedor = ss.getSheetByName('tbl_fornecedor');

    if (!abaTabelaFornecedor) {
      return { sucesso: false, mensagem: "Aba 'tbl_fornecedor' não foi encontrada no Banco de Dados." };
    }

    garantirColunasFornecedor_(abaTabelaFornecedor);
    const dadosTabela = abaTabelaFornecedor.getDataRange().getValues();

    if (indiceFornecedorPorCnpj_(dadosTabela, cnpj) !== -1) {
      return { sucesso: false, mensagem: 'Já existe um fornecedor cadastrado com este CNPJ.' };
    }

    const dataAtual = Utilities.formatDate(new Date(), "GMT-3", "dd/MM/yyyy");
    const ultimaLinhaPlanilha = abaTabelaFornecedor.getLastRow();
    const ultimaLinha = Math.max(ultimaLinhaPlanilha, PRIMEIRA_LINHA_DADOS_FORNECEDOR - 1);

    const novoId = proximoIdColuna(abaTabelaFornecedor, PRIMEIRA_LINHA_DADOS_FORNECEDOR, 1);

    // [id, prestadorServico, distribuidorProdutos, razaoSocial, nomeFantasia,
    //  cnpj, inscEstadual, inscMunicipal, email, telefoneFixo, celular,
    //  whatsapp, cep, logradouro, numero, bairro, cidade, estado, complemento,
    //  dataCadastro, dataAlteracao, status, contato, interno]
    const novosDados = [
      novoId,
      "",
      "",
      razaoSocial,
      nomeFantasia,
      cnpj,
      "",
      "",
      email,
      telefoneFixo,
      "",
      "",
      cep,
      logradouro,
      numero,
      bairro,
      cidade,
      estado,
      complemento,
      dataAtual,
      "",
      "Ativo",
      contato,
      ""
    ];

    abaTabelaFornecedor.getRange(ultimaLinha + 1, 1, 1, numColumnsupplier).setValues([novosDados]);
    return { sucesso: true, mensagem: 'Fornecedor cadastrado com sucesso!', id: novoId };

  } catch (e) {
    return { sucesso: false, mensagem: 'Erro no servidor: ' + e.message };
  }
}

/**
 * Verifica se já existe um fornecedor cadastrado com o CNPJ informado.
 * Chamado quando o usuário sai do campo CNPJ (evento blur) no formulário.
 * idIgnorar: fornecedor em edição (o próprio CNPJ dele não é "repetido").
 * Retorna { existe: boolean, id?, nome? }
 */
function verificarCnpjExistente(cnpj, idIgnorar) {
  if (!cnpj) return { existe: false };

  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const abaTabelaFornecedor = ss.getSheetByName('tbl_fornecedor');
  const dadosTabela = abaTabelaFornecedor.getDataRange().getValues();

  const i = indiceFornecedorPorCnpj_(dadosTabela, cnpj, idIgnorar);
  if (i === -1) return { existe: false };
  return { existe: true, id: dadosTabela[i][0], nome: String(dadosTabela[i][4] || dadosTabela[i][3] || '').trim() };
}

/**
 * Busca os dados completos de um fornecedor pelo CNPJ, para carregar no
 * formulário em modo de edição (fluxo de CNPJ duplicado no Cadastro).
 * Retorna um objeto já no formato dos campos do HTML (mesmos nomes usados em
 * coletarDadosFornecedor no cliente) ou null se não encontrar.
 */
function buscarFornecedorPorCnpjBackend(cnpj) {
  if (!cnpj) return null;

  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const abaTabelaFornecedor = ss.getSheetByName('tbl_fornecedor');
  const dadosTabela = abaTabelaFornecedor.getDataRange().getValues();

  const i = indiceFornecedorPorCnpj_(dadosTabela, cnpj);
  return i === -1 ? null : mapLinhaParaFornecedorCompleto(dadosTabela[i]);
}

/**
 * Monta o objeto completo de um fornecedor a partir de uma linha crua da
 * planilha (mesma ordem de colunas usada em salvarFornecedorBackend).
 * Usado por buscarFornecedorPorIdBackend.
 */
function mapLinhaParaFornecedorCompleto(linha) {
  const dataCadastroValor = linha[19];
  const dataAtualizacaoValor = linha[20];
  return {
    id: linha[0],
    prestadorServico: String(linha[1] || '').trim().toLowerCase() === 'sim',
    distribuidorProdutos: String(linha[2] || '').trim().toLowerCase() === 'sim',
    razaoSocial: linha[3],
    nomeFantasia: linha[4],
    cnpj: linha[5],
    inscricaoEstadual: linha[6],
    inscricaoMunicipal: linha[7],
    email: linha[8],
    telefoneFixo: linha[9],
    telefoneCelular: linha[10],
    whatsapp: linha[11],
    cep: linha[12],
    ruaAvenida: linha[13],
    numero: linha[14],
    bairro: linha[15],
    cidade: linha[16],
    estado: linha[17],
    complemento: linha[18],
    contato: linha[22] || '',
    interno: String(linha[23] || '').trim().toLowerCase() === 'sim',
    dataCadastro: (dataCadastroValor instanceof Date) ? dateToString(dataCadastroValor) : dataCadastroValor,
    dataAtualizacao: (dataAtualizacaoValor instanceof Date) ? dateToString(dataAtualizacaoValor) : dataAtualizacaoValor,
    status: linha[21]
  };
}

function buscarFornecedorPorIdBackend(id) {
  if (id === null || id === undefined || id === '') return null;

  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const abaTabelaFornecedor = ss.getSheetByName('tbl_fornecedor');
  const idBuscado = Number(id);

  const dadosTabela = abaTabelaFornecedor.getDataRange().getValues();

  for (let i = PRIMEIRA_LINHA_DADOS_FORNECEDOR - 1; i < dadosTabela.length; i++) {
    const linha = dadosTabela[i];
    if (Number(linha[0]) === idBuscado) {
      return mapLinhaParaFornecedorCompleto(linha);
    }
  }
  return null;
}

// =====================================================
// CONSULTA DO CNPJ NA RECEITA FEDERAL (pelo servidor)
// Antes o navegador chamava a BrasilAPI direto: quando ela respondia com
// erro ou limite de requisições, a resposta vinha sem o cabeçalho de CORS e
// o navegador bloqueava -- aparecia "Não foi possível consultar a Receita".
// Pelo servidor (UrlFetchApp) não existe CORS, e há fontes de reserva:
// BrasilAPI -> CNPJ.ws -> ReceitaWS. Todas devolvem no formato da BrasilAPI.
// Resultado: { sucesso, encontrado, dados?, fonte?, mensagem? }
//   encontrado: true (dados preenchidos) | false (alguma fonte disse que
//   o CNPJ não existe) | null (nenhuma fonte respondeu agora)
// =====================================================
function buscarDadosCnpjReceita(cnpjInput) {
  const cnpj = String(cnpjInput || '').replace(/\D/g, '');
  if (cnpj.length !== 14) return { sucesso: false, encontrado: null, mensagem: 'CNPJ precisa ter 14 dígitos.' };

  const cache = CacheService.getScriptCache();
  const chave = 'cnpj_receita_' + cnpj;
  try {
    const guardado = cache.get(chave);
    if (guardado) return JSON.parse(guardado);
  } catch (e) { /* cache é só atalho */ }

  const fontes = [cnpjBrasilApi_, cnpjCnpjWs_, cnpjReceitaWs_];
  let naoExiste = false;
  for (let i = 0; i < fontes.length; i++) {
    let r = null;
    try { r = fontes[i](cnpj); } catch (e) { r = null; }
    if (r && r.dados) {
      const cep = String(r.dados.cep || '').replace(/\D/g, '');
      r.dados.cep = cep.length === 8 ? cep.slice(0, 5) + '-' + cep.slice(5) : (r.dados.cep || '');
      const res = { sucesso: true, encontrado: true, dados: r.dados, fonte: r.fonte };
      try { cache.put(chave, JSON.stringify(res), 6 * 60 * 60); } catch (e) {}
      return res;
    }
    if (r && r.naoExiste) { naoExiste = true; break; }
    // sem resposta útil (limite, fora do ar): tenta a próxima fonte
  }
  if (naoExiste) return { sucesso: true, encontrado: false };
  return { sucesso: true, encontrado: null, mensagem: 'Os serviços de consulta de CNPJ não responderam agora.' };
}

// GET com uma nova tentativa rápida se a fonte estiver ocupada (429/5xx)
function getJsonCnpj_(url) {
  for (let tentativa = 0; tentativa < 2; tentativa++) {
    const resp = UrlFetchApp.fetch(url, { muteHttpExceptions: true, followRedirects: true, headers: { Accept: 'application/json' } });
    const codigo = resp.getResponseCode();
    if (codigo === 429 || codigo >= 500) { if (tentativa === 0) { Utilities.sleep(800); continue; } return { codigo: codigo }; }
    let json = null;
    try { json = JSON.parse(resp.getContentText()); } catch (e) {}
    return { codigo: codigo, json: json };
  }
  return { codigo: 0 };
}

function cnpjBrasilApi_(cnpj) {
  const r = getJsonCnpj_('https://brasilapi.com.br/api/cnpj/v1/' + cnpj);
  if (r.codigo === 404) return { naoExiste: true };
  if (r.codigo !== 200 || !r.json || !r.json.razao_social) return null;
  const d = r.json;
  return { fonte: 'BrasilAPI', dados: {
    razao_social: d.razao_social || '', nome_fantasia: d.nome_fantasia || '', email: d.email || '',
    cep: d.cep || '', logradouro: [d.descricao_tipo_de_logradouro, d.logradouro].filter(Boolean).join(' ') || d.logradouro || '',
    numero: d.numero || '', bairro: d.bairro || '', municipio: d.municipio || '', uf: d.uf || '',
    ddd_telefone_1: d.ddd_telefone_1 || ''
  } };
}

function cnpjCnpjWs_(cnpj) {
  const r = getJsonCnpj_('https://publica.cnpj.ws/cnpj/' + cnpj);
  if (r.codigo === 404) return { naoExiste: true };
  if (r.codigo !== 200 || !r.json || !r.json.razao_social) return null;
  const d = r.json, e = d.estabelecimento || {};
  return { fonte: 'CNPJ.ws', dados: {
    razao_social: d.razao_social || '', nome_fantasia: e.nome_fantasia || '', email: e.email || '',
    cep: e.cep || '', logradouro: [e.tipo_logradouro, e.logradouro].filter(Boolean).join(' '),
    numero: e.numero || '', bairro: e.bairro || '',
    municipio: (e.cidade && e.cidade.nome) || '', uf: (e.estado && e.estado.sigla) || '',
    ddd_telefone_1: (e.ddd1 || '') + (e.telefone1 || '')
  } };
}

function cnpjReceitaWs_(cnpj) {
  const r = getJsonCnpj_('https://receitaws.com.br/v1/cnpj/' + cnpj);
  if (r.codigo !== 200 || !r.json) return null;
  const d = r.json;
  if (String(d.status || '').toUpperCase() === 'ERROR') {
    // "CNPJ inválido"/"não encontrado" é resposta definitiva; limite de consultas, não
    return /inv[aá]lido|n[aã]o encontrad|rejeitad/i.test(String(d.message || '')) ? { naoExiste: true } : null;
  }
  if (!d.nome) return null;
  return { fonte: 'ReceitaWS', dados: {
    razao_social: d.nome || '', nome_fantasia: d.fantasia || '', email: d.email || '',
    cep: d.cep || '', logradouro: d.logradouro || '', numero: d.numero || '', bairro: d.bairro || '',
    municipio: d.municipio || '', uf: d.uf || '',
    ddd_telefone_1: String(d.telefone || '').split('/')[0]
  } };
}
