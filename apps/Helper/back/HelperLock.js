// =====================================================
// LOCK DE ESCRITA
// Toda escrita que gera ID (último ID + 1) roda dentro de executarComLock
// pra dois usuários salvando ao mesmo tempo não pegarem o mesmo ID.
// Reentrante: se uma função com lock chama outra que também pede lock
// (ex.: salvarChamadoBackend -> adicionarHistoricoSistema_), a de dentro
// só executa, sem tentar travar de novo.
// =====================================================
let lockScriptAtivo_ = false;

function executarComLock(fn, timeoutMs) {
  if (lockScriptAtivo_) return fn();
  const lock = LockService.getScriptLock();
  lock.waitLock(timeoutMs || 30000);
  lockScriptAtivo_ = true;
  try {
    return fn();
  } finally {
    lockScriptAtivo_ = false;
    SpreadsheetApp.flush(); // grava pendências antes de liberar pro próximo
    lock.releaseLock();
  }
}

// Próximo ID de uma aba: maior ID numérico da coluna + 1. Não usa o ID da
// última linha, que se repete quando a aba é ordenada/filtrada na planilha
// (a última linha deixa de ter o maior ID). Chamar dentro de executarComLock.
// colunaPlanilha: 1 = coluna A.
function proximoIdColuna(aba, primeiraLinha, colunaPlanilha) {
  const ultima = aba.getLastRow();
  if (ultima < primeiraLinha) return 1;
  const valores = aba.getRange(primeiraLinha, colunaPlanilha || 1, ultima - primeiraLinha + 1, 1).getValues();
  let maior = 0;
  valores.forEach(function (v) {
    const n = Number(v[0]);
    if (isFinite(n) && n > maior) maior = n;
  });
  return Math.floor(maior) + 1;
}
