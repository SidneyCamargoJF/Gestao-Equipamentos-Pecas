/**
 * Função obrigatória para servir o Web App HTML via requisição GET.
 */
function doGet(e) {
  const pagina = HtmlService.createTemplateFromFile('index');
  // ?tela=baixa ou ?tela=inventario: abre direto na tela rápida de estoque
  // (celular), sem o menu do sistema -- ver EstoqueRapidoJS.
  const tela = String((e && e.parameter && e.parameter.tela) || '').trim().toLowerCase();
  pagina.telaInicial = ['baixa', 'inventario'].indexOf(tela) !== -1 ? tela : '';
  return pagina
    .evaluate()
    .setTitle('Gerenciador Web - Google Sheets')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

// Função auxiliar para renderizar HTMLs dentro do arquivo principal (Index)
function include(filename) {
  return HtmlService.createHtmlOutputFromFile(filename).getContent();
}

