// =====================================================
// LEITOR DE QR CODE / CÓDIGO DE BARRAS (câmera)
// A biblioteca ZXing fica no próprio projeto (apps/Helper/LeitorCodigoLib.html)
// para não depender de CDN externo (que a rede pode bloquear). Não entra no
// index: a tela pede o código só quando alguém toca em "Ler código"
// (apps/Helper/LeitorCodigoJS.html).
// =====================================================

/** Conteúdo da biblioteca ZXing (com as tags <script>), para carregar sob demanda. */
function bibliotecaLeitorCodigo() {
  return HtmlService.createHtmlOutputFromFile('apps/Helper/LeitorCodigoLib').getContent();
}
