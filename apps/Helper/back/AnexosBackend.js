const PASTA_ANEXOS_ID = '1Ef7rs5vSw4GQR18W96tzpSsBL1dwcwg8';

function salvarArquivoAnexo_(arquivo) {
  if (!arquivo || !arquivo.base64) {
    return '';
  }

  const pasta = DriveApp.getFolderById(PASTA_ANEXOS_ID);

  let bytes;
  try {
    bytes = Utilities.base64Decode(arquivo.base64);
    const digest = Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, bytes);
    let hashArquivo = '';
    for (let i = 0; i < digest.length; i++) {
      let byte = digest[i];
      if (byte < 0) byte += 256;
      let hex = byte.toString(16);
      if (hex.length === 1) hex = '0' + hex;
      hashArquivo += hex;
    }
    arquivo.hash = hashArquivo;
  } catch (e) {
    throw new Error('Não foi possível ler o arquivo "' + arquivo.nome + '" -- geralmente é o arquivo grande demais pro sistema conseguir enviar de uma vez. Tente um arquivo menor.');
  }

  const blob = Utilities.newBlob(bytes, arquivo.tipo || 'application/octet-stream', arquivo.nome || 'anexo');
  const arquivoDrive = pasta.createFile(blob);
  restringirAnexoAoDominio_(arquivoDrive);

  return arquivoDrive.getUrl();
}

/**
 * Quem abre o anexo pelo link: só contas do domínio -- as mesmas que entram
 * no sistema (web app com acesso DOMAIN). Antes era ANYONE_WITH_LINK: qualquer
 * pessoa com o link, até de fora, abria notas, contratos e fotos.
 * Os e-mails (garantia, chamado) anexam o próprio arquivo, não o link.
 * Se a política da conta bloquear, o arquivo fica só com o compartilhamento
 * da pasta (mais restrito ainda) e o anexo é salvo do mesmo jeito.
 */
function restringirAnexoAoDominio_(arquivoDrive) {
  try {
    arquivoDrive.setSharing(DriveApp.Access.DOMAIN_WITH_LINK, DriveApp.Permission.VIEW);
    return true;
  } catch (e) {
    return false;
  }
}

/**
 * RODAR PELO EDITOR (uma vez): os anexos que já estão na pasta como
 * "qualquer pessoa com o link" passam para "só o domínio com o link".
 * Não fica nas migrações porque elas rodam com a trava de gravação ligada e
 * isto pode levar minutos. Para em ~4,5 min e guarda onde parou: se o log
 * disser "PARCIAL", é só executar de novo que continua dali.
 */
function restringirAnexosExistentesAoDominio() {
  exigirAdministrador_();   // rotina de manutenção: só administrador (sistema ou propriedade ADMINS)
  const CHAVE = 'ANEXOS_RESTRINGIR_CONTINUACAO';
  const LIMITE_MS = 4.5 * 60 * 1000;
  const inicio = Date.now();
  const props = PropertiesService.getScriptProperties();
  const token = props.getProperty(CHAVE);
  const arquivos = token ? DriveApp.continueFileIterator(token) : DriveApp.getFolderById(PASTA_ANEXOS_ID).getFiles();

  let vistos = 0, restritos = 0;
  const falhas = [];
  while (arquivos.hasNext()) {
    if (Date.now() - inicio > LIMITE_MS) {
      props.setProperty(CHAVE, arquivos.getContinuationToken());
      const parcial = 'PARCIAL: ' + vistos + ' arquivo(s) vistos nesta rodada, ' + restritos + ' restrito(s). Execute de novo para continuar.';
      Logger.log(parcial);
      return { sucesso: false, mensagem: parcial };
    }
    const arq = arquivos.next();
    vistos++;
    try {
      if (arq.getSharingAccess() === DriveApp.Access.ANYONE_WITH_LINK || arq.getSharingAccess() === DriveApp.Access.ANYONE) {
        arq.setSharing(DriveApp.Access.DOMAIN_WITH_LINK, DriveApp.Permission.VIEW);
        restritos++;
      }
    } catch (e) {
      falhas.push(arq.getName() + ' (' + e.message + ')');
    }
  }
  props.deleteProperty(CHAVE);

  let msg = 'Concluído: ' + vistos + ' arquivo(s) vistos nesta rodada, ' + restritos + ' restrito(s) ao domínio.';
  if (falhas.length) msg += '\n' + falhas.length + ' sem permissão para alterar (peça ao dono do arquivo ou ao dono da pasta):\n- ' + falhas.join('\n- ');
  Logger.log(msg);
  return { sucesso: !falhas.length, mensagem: msg };
}

/**
 * Adiciona uma linha na tabela de anexos de um módulo.
 * config: { tabelaAnexos, idRegistro, tipo, arquivo, firstLine, numColumns }
 * Retorna { sucesso, mensagem, duplicado, nomeArquivo }.
 */
function adicionarAnexoGenerico_(config) {
  try {
    const tabelaAnexos = config.tabelaAnexos;
    const idRegistro = config.idRegistro;
    const tipo = config.tipo;
    const arquivo = config.arquivo;
    const firstLine = config.firstLine;
    const numColumns = config.numColumns;

    if (arquivo == null) {
      return { sucesso: false, mensagem: 'Escolha um arquivo antes de adicionar.' };
    }

    const dataAtual = Utilities.formatDate(new Date(), 'GMT-3', "yyyy-MM-dd_HH-mm-ss");
    const nomeDoArquivo = dataAtual + '_' + arquivo.nome;
    arquivo.nome = nomeDoArquivo;

    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const abaAnexos = ss.getSheetByName(tabelaAnexos);
    if (!abaAnexos) {
      return { sucesso: false, mensagem: "Aba '" + tabelaAnexos + "' não encontrada no Banco de Dados." };
    }

    const url = salvarArquivoAnexo_(arquivo);

    const anexosAtivosDoRegistro = ReadSheet(tabelaAnexos, firstLine, numColumns).filter(linha =>
      Number(linha[1]) === Number(idRegistro) && !linha[7]
    );
    const jaExiste = anexosAtivosDoRegistro.some(linha => linha[5] === arquivo.hash);

    const ultimaLinhaPlanilha = abaAnexos.getLastRow();
    const ultimaLinha = Math.max(ultimaLinhaPlanilha, firstLine - 1);

    let idAtual = (ultimaLinha >= firstLine) ? abaAnexos.getRange(ultimaLinha, 1).getValue() : 0;
    if (idAtual === '' || isNaN(Number(idAtual))) idAtual = 0;
    const novoId = Number(idAtual) + 1;

    const dataUpload = Utilities.formatDate(new Date(), 'GMT-3', 'dd/MM/yyyy HH:mm');
    const novaLinha = [novoId, idRegistro, tipo, arquivo.nome, url, arquivo.hash, dataUpload, ''];
    abaAnexos.getRange(ultimaLinha + 1, 1, 1, numColumns).setValues([novaLinha]);

    return { sucesso: true, mensagem: 'Anexo adicionado com sucesso.', duplicado: jaExiste, nomeArquivo: arquivo.nome };
  } catch (e) {
    return { sucesso: false, mensagem: 'Erro no servidor: ' + e.message };
  }
}

/**
 * Lista os anexos ativos (não excluídos) de um registro, mais recente
 * primeiro.
 */
function buscarAnexosGenerico(tabelaAnexos, idRegistro, firstLine, numColumns) {
  const idBuscado = Number(idRegistro);
  const dados = ReadSheet(tabelaAnexos, firstLine, numColumns);

  return dados
    .filter(linha => Number(linha[1]) === idBuscado)
    .filter(linha => !linha[7])
    .map(linha => ({
      id: linha[0],
      tipo: linha[2],
      nomeArquivo: linha[3],
      url: linha[4],
      // Se a planilha converteu esse valor pra Date de verdade (acontece
      // mesmo escrevendo string via setValues, se a coluna já tiver
      // formatação de data), precisa virar texto antes de devolver pro
      // cliente -- um Date "cru" dentro de uma lista de objetos faz o
      // google.script.run falhar a serialização e devolver null, sem erro
      // nenhum visível.
      dataUpload: (linha[6] instanceof Date) ? Utilities.formatDate(linha[6], 'GMT-3', 'dd/MM/yyyy HH:mm') : linha[6]
    }))
    .reverse();
}

/**
 * Exclusão lógica (marca DATA_EXCLUSAO, não apaga a linha).
 * Retorna { sucesso, mensagem, idRegistro, tipo, nomeArquivo } pro chamador
 * decidir se registra em algum histórico próprio do módulo.
 */
function excluirAnexoGenerico_(tabelaAnexos, anexoId, firstLine, numColumns) {
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const abaAnexos = ss.getSheetByName(tabelaAnexos);
    if (!abaAnexos) {
      return { sucesso: false, mensagem: "Aba '" + tabelaAnexos + "' não encontrada no Banco de Dados." };
    }

    const idBuscado = Number(anexoId);
    if (!idBuscado) {
      return { sucesso: false, mensagem: 'ID do anexo inválido.' };
    }
    const dados = ReadSheet(tabelaAnexos, firstLine, numColumns);

    for (let i = 0; i < dados.length; i++) {
      if (Number(dados[i][0]) === idBuscado) {
        const linhaReal = i + firstLine;
        const dataAtual = Utilities.formatDate(new Date(), "GMT-3", "dd/MM/yyyy");

        abaAnexos.getRange(linhaReal, 8).setValue(dataAtual); // coluna 8 = DATA_EXCLUSAO em todas as tabelas de anexo
        abaAnexos.getRange(linhaReal, 1, 1, numColumns).setBackground("#F4CCCC");

        return {
          sucesso: true,
          mensagem: 'Anexo excluído da interface, dado permanece no banco de dados.',
          idRegistro: dados[i][1],
          tipo: dados[i][2],
          nomeArquivo: dados[i][3]
        };
      }
    }
    return { sucesso: false, mensagem: 'Anexo não encontrado.' };
  } catch (e) {
    return { sucesso: false, mensagem: 'Erro no servidor: ' + e.message };
  }
}
