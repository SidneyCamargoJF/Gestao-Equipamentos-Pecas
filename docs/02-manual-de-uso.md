# 02 — Manual de uso

Navegação: o menu superior troca de página sem recarregar. O botão **Voltar** retorna à página anterior. Ordem do menu: Dashboard, Chamados, Estoque, Garantias, Compras, Agenda, Relatórios, Cadastros e Configuração.

**Menu no celular** (telas até 768 px de largura): o menu fica recolhido atrás do botão **☰**, no canto esquerdo da barra. Um toque abre o menu na vertical, com os nomes; tocar num grupo (Estoque, Compras, Relatórios...) abre ou recolhe os itens dele, e o grupo da tela atual já vem aberto. Escolher uma tela, tocar fora do menu, tocar de novo no ☰ ou Esc fecha o menu.

**Sair sem salvar:** nos cadastros e edições (chamado, contrato, equipamento, fornecedor e peça), se você alterou algum dado e tenta sair sem salvar (menu, Voltar, Cancelar ou fechar a aba), o sistema avisa e pergunta: **Continuar editando** mantém você na tela com o que digitou; **Sair sem salvar** descarta as alterações. Campos de busca não contam como alteração. Depois de salvar, a saída é direta. O mesmo aviso vale ao fechar (✕ ou Cancelar) os modais de movimentação de estoque e de estoque mínimo/unidade com algo alterado.

**Caixas de seleção com busca:** nas caixas de seleção com muitas opções (fornecedor, marca, localização, item, contrato...), ao clicar na seta abre uma lista com **campo de busca** (sem diferenciar acentos e maiúsculas). Use ↑/↓ e Enter para escolher e Esc para fechar.

**Janelas (modais):** só fecham pelos botões da própria janela (✕, Fechar, Cancelar...). Clicar fora ou apertar Esc não fecha, para não perder o que foi digitado. Nas mensagens e confirmações, Enter e Esc continuam valendo como OK/Confirmar e Cancelar.

**Consultas e dados atualizados:** nas telas com o botão **Consultar**, a lista só aparece depois de clicar nele (ou de teclar Enter num campo de busca), com os filtros escolhidos. Os atalhos do Dashboard já abrem a lista filtrada. Com uma consulta na tela, clicar em **Limpar** (ou trocar um filtro que atualiza sozinho, como o tipo do chamado) refaz a lista, e ao sair e voltar a ela (pelo menu ou pelo Voltar) os dados são buscados de novo com os mesmos filtros. O **Dashboard** e as telas sem o botão Consultar buscam os dados sempre que você entra. Clicar no menu da tela em que você já está não recarrega.

Padrões das consultas:

- **Filtros e lista:** cada consulta tem filtros no topo e a lista de resultados abaixo. Os registros **excluídos** (desativados) **não aparecem**. Só **administradores** veem a opção **Mostrar excluídos** em cada consulta; com ela marcada, os excluídos aparecem por último, com fundo vermelho (e dá para reativar). O servidor confere: quem não é administrador não recebe excluídos mesmo pedindo.
- **Itens por página:** abaixo da lista, escolha quantos itens exibir (10, 20, 50 ou 100; padrão 10) e navegue com « ‹ › », vendo "1–10 de 57" e a página atual. A escolha fica guardada no navegador para cada lista. Uma nova consulta volta à página 1. Vale para chamados, contratos, equipamentos, fornecedores, marcas, localizações, peças e produtos, garantias, notas fiscais, produtos x fornecedores, estoque, movimentações, usuários e modelos de e-mail.
- **Excluir e reativar:** os registros não são apagados. Excluir grava a data de exclusão; reativar limpa essa data.
- **Detalhes:** a lupa ou o clique na linha abre um modal com os detalhes do registro.

## Equipamentos

**Campos:**
- nome, marca, capacidade e modelo;
- patrimônio e sequência;
- **lotação** (opcional, da lista de [Lotações e Setores](#lotações-e-setores)), localização, fornecedor e **estado** (Novo, Bom, Ruim, Péssimo ou Velho);
- data de entrada, nota fiscal, processo SEI, data de garantia, valor e observações.

**Regras:**
- O **patrimônio** identifica o equipamento na abertura de chamados.
- Na consulta, a **sequência** (coluna "Seq.") vem logo depois do patrimônio, e a **lotação** antes da localização. Os filtros Marca, Lotação e Localização têm lista com busca. A data de garantia aparece nos detalhes (👁️).
- O **estado** aparece numa coluna da consulta, que pode ser ordenada na sequência Novo → Velho, e nos detalhes do equipamento. Aparece também na lista de equipamentos do chamado.

## Peças e materiais

O cadastro **Cadastros → Peças e Materiais** guarda peças e materiais de consumo. O saldo de cada item fica no menu [Estoque](#estoque). O campo **Tipo** separa os dois: **Peça** (vai num equipamento) e **Material de consumo** (acaba com o uso: fita, parafuso, lâmpada, limpeza...). Itens antigos, sem tipo, contam como peça; os que eram "Produto" aparecem como Material de consumo. No material de consumo, **marca** e **fornecedor** são opcionais.

**Campos:**
- tipo, nome, marca, modelo, capacidade e número de série;
- **código de barras / QR**: o código da embalagem (EAN) ou de uma etiqueta colada no item. É o que a câmera lê na Baixa rápida e no Inventário rápido. Não pode repetir em outro item ativo;
- **lotação** (opcional, da lista de [Lotações e Setores](#lotações-e-setores)), localização e fornecedor;
- **estoque mínimo** e **quantidade ideal** (opcionais): os mesmos do ⚙️ do [Estoque](#estoque). O mínimo define o alerta; o ideal, até onde o pedido repõe;
- nota fiscal (número e data) e garantia (prazo e data final);
- modalidade, valor e processo SEI.

As peças com garantia vencendo aparecem na **Agenda**.

**Aquisições (notas fiscais):** as notas lançadas em **Compras → Notas fiscais** entram aqui sozinhas para os itens relacionados. No fim do cadastro, o grupo **Compras e fornecedores** tem duas abas. A aba **🧾 Aquisições** guarda cada compra do mesmo item, que pode ter sido adquirido em épocas e de fornecedores diferentes: **nº da nota**, **fornecedor**, **data de aquisição** e o **arquivo da nota** (PDF ou imagem, até 3 MB). Inclua e exclua na própria lista; a gravação é na hora (não precisa clicar em Salvar). Num item novo, salve primeiro.

**Fornecedores do item:** a aba **🏭 Fornecedores** mostra os fornecedores deste item e o **código** que cada um usa para ele (com a descrição como vem na nota). É a mesma relação de **Compras → Itens x fornecedores**, usada para relacionar sozinho os itens do XML da NF-e. Escolha o fornecedor (já vem sugerido o do item), informe o código e clique em **Incluir**; 🗑️ exclui. A gravação também é na hora, e num item novo é preciso salvar primeiro. As abas mostram a quantidade entre parênteses.

**Consulta:** filtros e colunas **Tipo** e **Lotação** (a lotação, com busca). A coluna **Garantia** mostra Ativa, Vencendo ou Vencida conforme a data limite; sem data, mostra só o prazo digitado no cadastro e, sem nenhuma informação, fica em branco. Em cada linha, o botão 🛡️ abre a garantia do item (veja [Garantias](#garantias)): fica ativo quando a garantia está vigente; com uma garantia em andamento, ele abre essa garantia; com a garantia vencida, sem data ou item desativado, fica apagado.

## Garantias

Item **Garantias** na barra de menu principal. Controla o acionamento da garantia de uma peça ou material que deu defeito. Na consulta, os botões **Limpar**, **+ Abrir garantia** e **Consultar** ficam à direita do título.

### Abrir uma garantia

- Pelo botão 🛡️ na consulta de peças, ou por **+ Abrir garantia** na tela de Garantias (busque o item pelo nome, modelo ou número de série).
- Só abre com a garantia do item **vigente** (data final igual ou posterior a hoje) e sem outra garantia em andamento para o mesmo item.
- Informe o **defeito** (obrigatório) e, se quiser, o **prazo de resposta** do fornecedor.
- Depois de aberta, a confirmação oferece **Enviar e-mail ao fornecedor**.

### Andamento

| Status | Como chega |
|---|---|
| Aberta | ao abrir |
| Enviada ao fornecedor | **Marcar como enviada** (com protocolo e prazo, opcionais) ou ao enviar o e-mail ao fornecedor com a garantia ainda Aberta |
| Em análise | **Em análise**, depois de enviada |
| Atendida | **Encerrar** escolhendo troca, reparo ou reembolso |
| Negada | **Encerrar** escolhendo "Negada pelo fornecedor" (motivo obrigatório) |
| Cancelada | **Cancelar garantia** (motivo obrigatório), antes de encerrar |

- **Protocolo / prazo** altera o protocolo do fornecedor e o prazo de resposta enquanto a garantia não está encerrada.
- **Reabrir** volta uma garantia Atendida ou Negada para Em análise (motivo obrigatório).
- Com o prazo de resposta vencido e a garantia em andamento, ela aparece como **Atrasada** (em vermelho, no topo da lista).
- **Anexos:** laudo, fotos, nota fiscal ou outro documento (até 3 MB por arquivo).
- **Histórico:** cada passo fica registrado com data e usuário; dá para incluir anotações.
- **E-mail ao fornecedor:** a mesma tela de e-mail do chamado, com o e-mail do fornecedor do item e os modelos de garantia. Os **Documentos anexados** funcionam como no e-mail do chamado (veja [E-mail para a empresa](#e-mail-para-a-empresa)); aqui as notas sugeridas são as 5 aquisições mais recentes do item (incluindo a nota do próprio cadastro) e os anexos são os da garantia.

**Consulta:** busca (nº, item, número de série, defeito, protocolo), situação (em andamento, prazo vencido, encerradas, todas), status, tipo e fornecedor. Canceladas só aparecem filtrando pelo status Cancelada.

## Compras

Menu **Compras** na barra principal, com **Notas fiscais** e **Itens x fornecedores**.

### Notas fiscais

**Consulta:** busca (número, chave, item, código), fornecedor, período de emissão, situação (ativas, desativadas, todas — só para administradores; os demais veem só as ativas) e "só com itens sem relação com o cadastro". A lista mostra número/série, fornecedor, emissão, valor, itens (com quantos estão sem relação), garantia e anexos, com **✏️ Editar** e **🗑️ Desativar** (♻️ reativa).

**Cadastro (+ Nova nota):**
- **📥 Importar XML da NF-e:** primeiro mostra um **resumo para confirmar** (nota, fornecedor, itens e quantos já vêm relacionados ao cadastro); nada é preenchido antes de clicar em **Importar**. Ao importar, preenche número, série, chave, emissão, valor, fornecedor (o do cadastro com o mesmo CNPJ) e os itens (código no fornecedor, descrição, NCM, quantidade e valores). O XML também fica guardado como anexo da nota.
  - **Fornecedor fora do cadastro:** o resumo avisa e traz marcada a opção **Incluir no cadastro de fornecedores**, com razão social, fantasia, CNPJ, IE, telefone e endereço do XML (como fornecedor de produtos / peças). Desmarcando, a nota fica só com o nome do XML.
- **Dados da nota:** número *, série, data de emissão *, valor total, fornecedor * (da lista de fornecedores ou digitado), CNPJ, chave de acesso (44 dígitos) e observação. Se o fornecedor digitado não estiver no cadastro, ao salvar o sistema pergunta se deve incluí-lo; sem a inclusão, a nota não é salva. O botão **+** ao lado do fornecedor abre o cadastro rápido de fornecedor (o mesmo de peças e equipamentos), já com o nome e o CNPJ digitados na nota; ao salvar, o fornecedor novo fica escolhido na nota.
- **Garantia** (Geral / Por item e os campos de meses e data final na mesma linha):
  - **Geral:** vale para todos os itens; é obrigatória (meses ou data final; ao digitar os meses, a data final é calculada pela emissão).
  - **Por item:** cada item ganha os campos de garantia (meses / até). Item sem garantia própria usa a garantia geral; se não houver nenhuma das duas, o sistema pede antes de salvar.
- **Itens:** podem vir do XML ou ser incluídos à mão (**+ Incluir item**). Na coluna **Relação com o cadastro**:
  - **🔗 relacionado** mostra a peça/material do cadastro (com "pelo código do fornecedor" quando a relação veio sozinha), com **Trocar** e **Desfazer**;
  - **Sem relação** oferece **Escolher do cadastro** (busca por nome, modelo, marca ou nº de série) e **Cadastrar novo** (cria a peça/material com o nome do item, o fornecedor e a nota).
- **Marca de cada item:** escolha da lista de marcas cadastradas. Marca digitada que não está no cadastro fica destacada; o **+** ao lado abre o cadastro rápido de marca já com o nome digitado e, ao salvar, a marca fica escolhida no item. Se ainda houver marcas fora do cadastro ao salvar a nota, o sistema pergunta se deve incluí-las (sem a inclusão, a nota não é salva). **Cadastrar novo** já leva a marca do item, e a peça/material relacionado sem marca recebe a da nota.
- **Valores:** valor total da nota, valor unitário e desconto dos itens têm máscara de moeda (digite só os números; os dois últimos são os centavos). O total de cada item é quantidade × valor unitário − desconto do item.
- **Totais (abaixo dos itens):** soma dos itens, **(−) Desconto geral**, **(+) Adicional** (frete, seguro, IPI, outras despesas) e o **total calculado**. A conferência mostra na hora se o **valor total da nota confere** com o calculado ou a diferença. Ao salvar com diferença, o sistema pergunta (**Corrigir** ou **Salvar assim mesmo**); com o valor total vazio, fica o calculado. No XML, o desconto de cada item vem para o item, o desconto da nota que não está nos itens vira o desconto geral, e frete, seguro, outras despesas, IPI, ST e II viram o adicional.
- **Nota escaneada e anexos:** escolha o tipo (Nota escaneada, XML, Outro) e clique em **📎 Incluir arquivo** (PDF, imagem ou XML, até 3 MB). Os arquivos são guardados ao salvar.

**Ao salvar:**
- não aceita nota repetida (mesma chave, ou mesmo número/série do mesmo fornecedor);
- grava a relação **item x fornecedor** de cada item relacionado: o próximo XML desse fornecedor já vem relacionado;
- cada item relacionado **entra no estoque** com a quantidade da nota (alterar a nota refaz as entradas; excluir tira);
- cada item relacionado vira uma **aquisição** da peça/material (com a nota escaneada), sugerida no e-mail de garantia;
- a peça/material sem data de garantia ou sem nota cadastradas recebe as desta compra.
- o **valor** da peça/material passa a ser o valor unitário (já com o desconto do item) da **compra mais recente** (a nota ativa de data de emissão mais nova com o item). Lançar ou editar uma nota mais antiga não muda o valor; item da nota sem valor unitário também não. Notas lançadas antes desta regra atualizam o valor quando forem abertas e salvas de novo.

Excluir a nota tira as aquisições que ela gerou; reativar devolve.

### Itens x fornecedores

Lista como cada fornecedor identifica as peças/materiais do cadastro (código e descrição na nota). As relações são gravadas ao salvar as notas; dá também para incluir à mão (peça/material, fornecedor, CNPJ, código e descrição) e excluir. Se o mesmo fornecedor e código forem relacionados a outra peça, a relação é trocada.

### Pedidos

Menu **Compras → Pedidos**: a lista do que precisa ser comprado. O pedido não mexe no estoque; a entrada acontece ao lançar a nota fiscal.

- **Consulta:** cada pedido ocupa uma linha, com a quantidade de itens. Clique em **▸ 3 itens** para mostrar os itens embaixo do pedido, e de novo para esconder. Em **Situação** dá para filtrar os em aberto, agendados e finalizados. **👁️** abre o pedido completo (e-mail, PDF e impressão).
- **Finalizado:** marque quando o pedido não for mais usado; ele vai para o fim da lista.
- **Agendar para (opcional):** o dia de fazer a compra. Até lá o pedido fica em aberto e pode receber mais itens; nesse dia ele aparece na **Agenda**. Se o dia passar com o pedido em aberto, a data fica em vermelho na consulta. Nenhum e-mail é enviado.
- **Fornecedor do item:** opcional. O campo sugere os fornecedores do cadastro.
- **Um pedido por categoria:** ao salvar um pedido novo, peças e materiais são separados pela **categoria** do cadastro, e cada categoria vira um pedido. Itens de fornecedor do tipo **Interno** ficam juntos em um pedido à parte, e os que não têm categoria, em outro. O sistema mostra a separação antes de gravar; a data, o agendamento e a observação se repetem em todos. Ao editar um pedido já salvo, nada é separado. Na consulta, a categoria aparece embaixo da data, e a busca também procura por ela.
- **Juntar ao pedido em aberto:** ao salvar um pedido novo, se já houver um pedido em aberto da mesma categoria, os itens dela entram nele, seja qual for o fornecedor; os de fornecedor Interno entram no pedido Interno em aberto. Havendo mais de um, vale o mais recente. Antes de gravar, o sistema mostra o que vai para cada pedido; **Voltar** não salva nada.
  - Pedidos antigos com categorias misturadas não recebem itens. Item repetido do mesmo fornecedor tem a quantidade somada, e o preço informado agora substitui o anterior.
  - Se todos os itens forem juntados, a observação é acrescentada ao pedido existente e a data agendada só é usada se ele ainda não tiver uma.
- **Unir pedidos já salvos:** na consulta, marque dois ou mais pedidos em aberto na coluna **Unir** e clique em **🔗 Unir selecionados**. O sistema mostra os pedidos e pergunta qual deles fica; se houver empresas ou categorias diferentes, avisa.
  - Os itens dos outros passam para o pedido que fica. Item repetido da mesma empresa tem a quantidade somada e mantém o preço do pedido que fica.
  - As observações são reunidas. Se o pedido que fica não tiver data agendada, recebe a mais próxima dos outros.
  - Os outros pedidos são excluídos, com a observação "Unido ao pedido nº X"; administradores os veem em **Mostrar excluídos**. Reativar um deles não tira os itens do pedido unido.

## Estoque

Menu **Estoque**, com **Saldo de estoque**, **Movimentações**, **Baixa rápida (celular)** e **Inventário rápido (celular)**. O saldo de cada peça/material do cadastro é a soma das movimentações.

**Saldo de estoque:**
- Cartões com os itens com saldo, abaixo do mínimo e zerados (clique para filtrar).
- Filtros: busca, tipo (peça/material) e situação (com movimentação, com saldo, abaixo do mínimo, zerados).
- A lista mostra saldo e unidade, estoque mínimo, quantidade ideal, situação (OK, Abaixo do mínimo, Zerado; "Sem movimentação" para itens que nunca entraram) e a última movimentação. Abaixo do mínimo e zerados vêm primeiro.
- Ações de cada item: **➕ Entrada**, **➖ Saída**, **⚖️ Ajuste de inventário**, **📜 Movimentações do item** e **⚙️ Estoque mínimo, quantidade ideal e unidade**.
- **Mínimo e ideal:** o **mínimo** define quando o item fica em alerta; a **quantidade ideal** (opcional, igual ou maior que o mínimo) define até onde repor ao fazer o pedido. Sem ideal, o pedido repõe até o mínimo. Os dois também podem ser informados no cadastro da peça/material (grupo **Estoque**); é o mesmo valor nos dois lugares.
- **Qtd. a pedir:** anote na lista quanto quer pedir de cada item (Enter passa para o próximo). As quantidades ficam guardadas neste navegador, mesmo mudando de página, de filtro ou de tela, e o total de itens anotados aparece acima da lista e no botão. **Limpar quantidades** apaga todas. Embaixo do campo, **Em pedido** mostra quanto do item já está nos pedidos de compra em aberto (somando todos, inclusive o que foi juntado a um pedido existente); passe o mouse para ver os números dos pedidos. Ao finalizar ou excluir o pedido, a quantidade sai daí.
- **☑️ Selecionar abaixo do ideal:** preenche a Qtd. a pedir de todos os itens da lista que estão abaixo da quantidade ideal (ou do mínimo, se não houver ideal) (todas as páginas, respeitando os filtros) com a diferença que falta, já descontando o que está em pedido aberto. O que você já tinha anotado não muda, e itens sem mínimo nem ideal ficam de fora. Depois confira e clique em **Gerar lista de pedidos**.
- **📝 Gerar lista de pedidos:** abre um pedido novo com **só os itens anotados**, nas quantidades anotadas. Sem nenhuma anotação, sugere os itens abaixo do mínimo e zerados, com o que falta para o ideal, menos o que já está em pedido aberto. O sistema mostra os itens antes de seguir, e no pedido ainda dá para ajustar quantidade e preço e incluir outros. Ao salvar o pedido, as anotações dos itens pedidos são apagadas; se você desistir, elas continuam.

**Movimentações:**
- **Entradas das notas fiscais:** automáticas, pelos itens relacionados ao cadastro em Compras → Notas fiscais. Para corrigir, altere ou exclua a nota. O botão **↻ Atualizar entradas das notas** abre um modal com filtros (**período de emissão**, **nº da nota** e **item**; vazios = todas as notas; o item já vem do filtro da lista) e refaz as entradas das notas escolhidas — com o filtro de item, cada nota que tem o item é refeita inteira. Sem filtros, refaz as entradas de todas as notas (por exemplo, das notas lançadas antes do estoque existir).
- **Entrada sem nota:** quantidade, valor unitário (opcional) e a **origem da entrada**:
  - **Compra externa:** escolha o fornecedor. Compra com nota fiscal deve ser lançada em Compras → Notas fiscais, que já dá a entrada; não lance as duas;
  - **Recebido de outra seção:** escolha a lotação de origem e, se houver, o setor. Só aumenta o saldo do item; o sistema não controla o saldo da outra seção;
  - **Outra:** descreva (devolução, doação...).
- **Saída:** quantidade e destino: **chamado** (nº), **patrimônio** do equipamento ou observação. Não pode ser maior que o saldo. Saída para um chamado fica registrada nas Movimentações do chamado.
- **Ajuste de inventário:** informe a quantidade contada e o motivo; o sistema lança a diferença.
- O botão do modal de movimentação é **Salvar**.
- A lista tem filtros por item, tipo, origem, período e busca. Entradas sem nota, saídas e ajustes têm:
  - **✏️ Editar:** abre o modal preenchido. O tipo não muda (para trocar, exclua e lance de novo). Vale a mesma validação da inclusão, com o saldo calculado sem a própria movimentação; nenhuma alteração pode deixar saldo negativo, nem no item anterior quando o item é trocado. No ajuste, a quantidade contada é o saldo que deve ficar. Saída ligada a chamado registra a alteração no histórico do chamado.
  - **🗑️ Excluir:** pede o motivo (obrigatório) num modal; é exclusão lógica (administradores veem a movimentação na lista com **Mostrar excluídas**) e não pode deixar o saldo negativo.
- Entradas de nota fiscal mostram "pela nota": altere ou exclua a nota em Compras.

**Baixa rápida e Inventário rápido (celular):** são duas telas separadas, cada uma com o seu menu: **Estoque → Baixa rápida (celular)** e **Estoque → Inventário rápido (celular)**. Telas mínimas, um item por vez:
- **Buscar:** digite parte do nome, marca, modelo, nº de série, local, categoria, código de barras ou o nº do item (`12` ou `#12`); toque no item.
- **Ler código (📷):** o botão ao lado da busca abre a câmera e lê **QR Code** ou **código de barras** (EAN-13, EAN-8, UPC, Code 128, Code 39, ITF, Codabar, Data Matrix). Se o código lido for o de um item (pelo **código de barras** do cadastro, pelo **nº de série** ou pelo **nº do item** — também num QR com `peca=12` ou `item:12`), o item já abre; se não, o código fica na busca. Se o navegador não liberar a câmera ao vivo, toque em **📸 Tirar foto do código**: abre a câmera do celular e o sistema lê a foto. **Cancelar** fecha e desliga a câmera.
  - Para ler bem: encaixe o código na moldura, sem inclinar, e aproxime devagar até ficar nítido. **🔄 Trocar câmera** aparece quando o aparelho tem mais de uma (use se a imagem não focar de perto; a escolha fica guardada) e **🔦 Luz** quando ele deixa ligar a lanterna.
- **Leitor de código de barras (USB ou Bluetooth):** com o cursor na busca, leia o código; o leitor digita e dá Enter, e o item abre sozinho. O Enter também abre o item quando a busca por texto tem um só resultado.
- **Baixa rápida:** quantidade (botões − e +), e o destino: **chamado nº**, **patrimônio** ou **observação** (pelo menos um). **Dar baixa** grava uma saída, com as mesmas regras da saída manual (não passa do saldo). O destino fica preenchido para a próxima baixa; a lista só mostra itens com saldo.
- **Inventário rápido:** informe a **quantidade contada** (− e + começam no saldo do sistema); a tela mostra o ajuste que vai ser feito. **Confirmar contagem** lança a diferença como ajuste de inventário. Se a contagem confere, fica registrado "Contagem confere" (ajuste de quantidade 0, que não muda o saldo), para saber o que já foi contado. No alto, **Contados hoje: X de Y**, e a opção **Só os não contados hoje**.
  - **+ Cadastrar material:** para o item achado na contagem que não está no cadastro. Informe tipo, nome, código de barras (digitado ou lido pela câmera), unidade e, se quiser, estoque mínimo e quantidade ideal; **Salvar e contar** cadastra e já abre o item para a quantidade contada. Se a busca não achar nada, o botão **+ Cadastrar** aparece na lista com o que foi digitado. Se já houver um item com o mesmo nome, ele é aberto em vez de criar outro. Quem tem acesso ao inventário pode cadastrar por aqui, mesmo sem o menu Peças e materiais.
- **Modo celular:** o botão ⛶ esconde o menu do sistema e deixa só esta tela; **Menu completo**, no rodapé, volta. Para abrir direto no celular, salve o endereço do sistema com `?tela=baixa` ou `?tela=inventario` no fim (por exemplo, `.../exec?tela=baixa`): depois do login, abre só aquela tela.
- Permissões: cada tela tem o seu item de menu, liberado separadamente em **Configuração → Permissões dos grupos** (um grupo pode ter só a baixa, só o inventário ou os dois). Se as permissões de um grupo já tinham sido salvas antes, as telas rápidas vêm desmarcadas para ele: marque e salve.

## Marcas e Localizações

Ficam em **Cadastros → Marcas** e **Cadastros → Localizações** (cada item abre só a sua lista). Cadastro simples (nome), usado nos cadastros de equipamentos e peças.

## Lotações e Setores

Fica em **Cadastros → Lotações e Setores** (só administradores e diretores). À esquerda, as lotações; ao clicar numa, à direita aparecem os **setores dela**. A busca acha pelo nome da lotação ou do setor.

- **+ Nova lotação** e **+ Novo setor** (da lotação escolhida) cadastram. ✏️ renomeia, e o nome novo passa também para os usuários, as peças e os equipamentos.
- 🗑️ exclui. Não dá para excluir uma lotação ou um setor com usuários ativos.
- São as listas de lotação e setor do cadastro de **Usuários**, do **Perfil** e do pedido de acesso no login, e a lotação de **Peças e materiais** e de **Equipamentos**.

## Fornecedores

**Campos:**
- tipo (um ou mais): **Prestador de Serviço**, **Fornecedor de Produtos / Peças** e **Interno** (outra seção do próprio órgão; nos pedidos, os itens dele ficam em um pedido à parte);
- razão social, nome fantasia, CNPJ e inscrições estadual e municipal (as inscrições são opcionais);
- nome do contato, e-mail, telefone, celular e WhatsApp;
- endereço completo.

O CNPJ não pode se repetir.

O campo **Empresa** do contrato é uma caixa de seleção com busca que lista os fornecedores ativos. O botão **+** ao lado cadastra um novo fornecedor, que já fica escolhido. O cadastro rápido de fornecedor (o mesmo de peças, equipamentos e notas), em duas colunas, pede CNPJ, razão social, nome fantasia, **contato**, **CEP** (opcional) seguido do endereço (**endereço, número, complemento, bairro**), cidade, **estado**, e-mail e telefone. O botão **Buscar** do CEP (Correios/ViaCEP) preenche endereço, bairro, cidade e estado e leva o cursor para o número. Ao escolher a empresa no contrato, o **Contato da Empresa** também é preenchido com o contato do fornecedor, como o telefone e o e-mail. CNPJ, CEP e telefone têm máscara. Ao sair do campo CNPJ, o sistema confere o número e avisa em modal se já existe fornecedor com esse CNPJ. Por isso o sistema reconhece o fornecedor de um chamado comparando esse campo com a razão social ou com o nome fantasia.

## Contratos

O cadastro tem os dados principais e seis abas:

**Dados principais:**
- identificação: número, nome, processo SEI, empresa (fornecedor) e objeto;
- valores e datas: valor, data inicial, data final e data de fechamento. O **Período do contrato** (quantidade em dias, meses ou anos) calcula a data final: data inicial + período − 1 dia (01/01/2026 + 12 meses = 31/12/2026). Ao abrir um contrato, o período é mostrado a partir das datas; ele não é gravado;
- contato: contato da empresa, telefone, e-mail e gestor;
- situação, data de encerramento, **data base preventiva** e **prazo de cada preventiva**.

Ao preencher a data inicial, a data base preventiva é sugerida com o mesmo valor.

O **prazo de cada preventiva** define a data prevista das preventivas do contrato:
- **Até o fim do mês** (padrão): vence no último dia do mês da competência;
- **No dia da data base**: vence no mesmo dia da data base (ex.: data base 15/01 → prevista para o dia 15 de cada mês devido). Se o mês não tiver esse dia (31 em fevereiro, por exemplo), vale o último dia do mês.

| Aba | Conteúdo |
|---|---|
| 📋 Complementares | Observações e anexos (contrato, aditivos etc.) |
| 🛠️ Serviços | Tipo de manutenção (Preventiva/Corretiva), periodicidade, **valor unitário** (R$ por equipamento, editável também no card do serviço) e a especificação do equipamento em cascata: **categoria → capacidade → tipo**, só com o que existe em equipamentos cadastrados (com um tipo só, ele já vem marcado). **Periodicidade, capacidade e tipo aceitam várias marcações** (com atalho "todas"/"todos"): ao confirmar, é lançado em lote um serviço para cada periodicidade × capacidade + tipo marcados que exista nos equipamentos; os que já estão no contrato são pulados. Na lista **Serviços do Contrato**, cada serviço tem uma caixa de marcação (e **Marcar todos**): para os marcados, **Alterar marcados** troca a periodicidade, o tipo de manutenção e/ou o valor unitário (o que ficar em "— manter —" não muda; serviços que ficarem iguais são unidos), e **Excluir marcados** remove todos de uma vez. As mudanças só são gravadas ao salvar o contrato.

**Valor do contrato pelos serviços:** cada serviço vale **valor unitário × nº de equipamentos do contrato** com a mesma especificação (mostrado no card do serviço), e a aba Serviços mostra o **Valor total dos serviços** e a quantidade de **equipamentos no contrato** (cada equipamento conta uma vez, qualquer que seja a periodicidade). A opção **"Mesmo equipamento com mais de uma periodicidade: cobrar só a de maior valor"** faz serviços do mesmo tipo de manutenção e da mesma especificação em periodicidades diferentes (ex.: trimestral e anual) contarem uma vez só, pelo de maior valor; sem ela, todos somam. O campo **Valor (R$)** acompanha o total calculado enquanto não for alterado à mão; se for alterado, abaixo dele aparece o calculado com o link **usar este valor**. Ao confirmar, aparece "Processando" enquanto os equipamentos da especificação são buscados e incluídos na aba Equipamentos; a mensagem informa quantos entraram e quantos já estavam no contrato |
| 🔧 Equipamentos | Equipamentos cobertos pelo contrato |
| 📦 Itens incluídos | Produtos, peças e materiais que fazem parte da contratação, e o campo **Artigo / cláusula** do contrato onde eles estão listados (aparece também no detalhe da consulta). A aba explica que esses itens não podem ser cobrados à parte pela empresa, pois já estão incluídos no contrato |
| ✅ Checklist | Itens do checklist preventivo, por equipamento. Um formulário só: escolha a **categoria** e marque um ou mais **tipos** do equipamento (em cascata, como no serviço; "Todos os tipos" vale para a categoria inteira), digite a **etapa** e, se quiser, uma **observação** (opcional), marque uma ou mais **periodicidades** (mensal, bimestral, trimestral, quadrimestral, semestral ou anual) e clique em **Adicionar** (ou Enter): entra uma etapa para cada tipo × periodicidade marcados (as que já estão na lista são puladas). Categoria e tipo ficam escolhidos para lançar várias etapas seguidas. Os itens aparecem na lista logo abaixo (categoria, tipo, descrição, período, observação), com editar e remover em cada linha. No alto da aba, o campo **Artigo(s) do contrato** registra a(s) cláusula(s) que tratam do checklist, um só para todos os itens. No chamado preventivo, cada equipamento recebe só os itens da sua categoria/tipo; itens antigos sem categoria valem para todos |
| ⏱️ SLA | Para cada prioridade: prazo de atendimento (h), prazo de solução (h) e se conta só horas úteis. Abaixo, os **Prazos do contrato**, como descritos no contrato: descrição, quantidade, unidade (dias úteis, dias corridos, horas úteis ou horas corridas), contado a partir de (abertura do chamado, dia útil seguinte à abertura ou realização da manutenção), tipo de chamado e **Usar no chamado como** (prazo de atendimento, prazo de solução ou só registro). Um prazo de atendimento ou de solução substitui a tabela por prioridade nos chamados daquele tipo. Em dias, o dia da abertura não conta e o prazo vence às 23:59 do último dia; feriados não são considerados |

Um contrato só gera chamados preventivos se tiver um serviço do tipo **Preventiva** e itens de checklist. Detalhes no documento [03](03-manutencao-por-contrato.md).

## Chamados

### Abrir um chamado

A tela tem o bloco **Dados do Chamado** e, abaixo, três abas: **Vínculo Contratual e Planejamento**, **Equipamentos** e **Serviço**.

- As abas ficam **desabilitadas até o Tipo ser escolhido** em Dados do Chamado.
- A tela sempre abre na aba Vínculo.
- O rótulo da aba Equipamentos mostra quantos equipamentos estão na lista.
- Se faltar equipamento ao salvar, a tela vai direto para essa aba.

**Dados do Chamado:**
- **Tipo, Assunto e Classificação (prioridade).** A prioridade pode ser baixa, média, alta ou urgente.
- **Aberto por:** preenchido automaticamente com o usuário logado, sem edição.
- **Descrição.**

**Aba Vínculo Contratual e Planejamento:**
- **Contrato:** busca por número ou SEI.
  - **Em chamado do tipo Preventiva, ao escolher um contrato, todos os equipamentos vinculados a ele entram na lista de equipamentos.** Nos outros tipos, os equipamentos são adicionados à mão.
  - Se você trocar de contrato, saem os equipamentos que o contrato anterior incluiu, e os adicionados à mão ficam.
  - Mudar o tipo para Preventiva com contrato já escolhido inclui os equipamentos dele. Mudar para outro tipo retira os que o contrato incluiu.
  - Se o contrato estiver vazio, ele é sugerido pelo primeiro equipamento adicionado pelo patrimônio. A sugestão não inclui os outros equipamentos do contrato.
- **Competência e data prevista.**
- **Prazos de SLA:** prévia calculada pelo contrato, pelo tipo e pela classificação (os prazos do contrato para o tipo do chamado valem antes da tabela por prioridade).

**Aba Equipamentos** (pelo menos um é obrigatório; aceita vários):
- **Patrimônio:** digite o patrimônio. Quando o equipamento for encontrado, clique em **Adicionar** ou tecle Enter.
- **Localização:** escolha a localização para ver os equipamentos dela. Depois clique em **Adicionar** (o selecionado) ou **Adicionar todos**.
- **Lista:** mostra patrimônio, equipamento, marca, modelo, capacidade e localização. Cada linha tem o botão de remover, e **Remover todos** limpa a lista.

**Aba Serviço:**
- **Atribuído a:** recebe a empresa assim que o contrato é escolhido ou sugerido.
  - Se trocar de contrato, troca junto. Se apagar o contrato, o campo é limpo.
  - O que for digitado à mão não é substituído.
  - Se o campo for salvo vazio, o servidor grava a empresa do contrato.
- **Anexos:** relatórios e notas fiscais, com até 3 MB por arquivo.

**Ao salvar** (botão **Salvar**, na abertura e na edição), o chamado guarda a lista de equipamentos. Sem contrato escolhido, o sistema procura o contrato vigente do primeiro equipamento da lista e calcula os prazos de SLA. Depois de salvo, aparece a confirmação com o botão **Enviar e-mail para a empresa** (veja [E-mail para a empresa](#e-mail-para-a-empresa)).

### Consultar

**Filtros:**
- ID, tipo, assunto, status e período;
- **Contrato**;
- **Origem:** manual ou automática;
- **Só atrasados**.

Nas **preventivas**, as colunas Equipamento e Localização mostram **Diversos**, porque o chamado cobre vários equipamentos. Mesmo assim, o filtro de equipamento encontra a preventiva quando o patrimônio digitado está na lista do chamado ou no checklist do chamado.

Os chamados atrasados recebem o selo **Atrasado**. Ao passar o mouse sobre ele, aparece o motivo do atraso.

**Ações em cada linha:** 👁️ ver detalhes, 📧 enviar e-mail para a empresa do contrato (abre a tela de envio, com os modelos, sem precisar abrir o detalhe), ✏️ editar e 🗑️ excluir (ou ♻️ reativar).

O botão **🗓️ Gerar preventivas** abre um modal com **contrato** (todos os vigentes ou um; já vem o do filtro da consulta) e **período** (mês/ano **de** e **até**, já no mês atual; para um mês só, deixe os dois iguais; até 24 meses por vez). Depois de confirmar, gera os chamados preventivos de cada mês do período; contratos que já têm o chamado do mês são pulados, e o resumo mostra quantos foram criados por mês e o motivo dos contratos sem chamado novo. Se a propriedade `ADMINS` estiver configurada, só os administradores podem usá-lo. Veja o documento [07](07-implantacao-e-operacao.md).

### Detalhes do chamado (modal)

- **Informações do Chamado:** dados, contrato, origem, competência, data prevista e prazos, e o botão **Enviar e-mail para a empresa**.
- **Equipamento / Equipamentos:** aba logo depois de Informações do Chamado.
  - **Preventiva:** a aba se chama "Equipamentos (N)" e traz a tabela com todos os equipamentos do chamado (lista do chamado e checklist): patrimônio, equipamento, capacidade, localização, estado e, se houver, a observação de encerramento.
  - **Demais tipos:** a aba se chama "Equipamento" e mostra só o equipamento do chamado (patrimônio, nome, marca, modelo, capacidade, localização e estado).
- **Movimentações:**
  - histórico automático, com linhas prefixadas por `[SISTEMA]`;
  - anotações livres, que podem ser editadas e excluídas.
- **Checklist:** aparece só em chamado com itens. **Tudo OK em todos os equipamentos** marca OK em todos os itens do chamado de uma vez (se houver item como Não conforme ou N/A, pergunta antes); **Marcar todos OK** faz o mesmo só num equipamento. Nos dois casos, clique em **Salvar checklist** para gravar.
  - Para cada item e equipamento: resultado (pendente, ok, não conforme ou não aplicável) e observação.
  - Ao salvar, gravam-se a data/hora e o usuário que registrou.
  - Num item **não conforme**, o botão **Abrir corretiva** cria um chamado corretivo para o equipamento, já vinculado ao mesmo contrato. Ele não deixa abrir duas corretivas para o mesmo item.

### Status

`Aberto` → `Em Andamento` (grava a data de início do andamento) → `Concluido` (grava a data de finalização).

- Para concluir é obrigatório informar o motivo.
- Ao clicar em Resolver, os botões Resolver e Adicionar anotação somem; o campo do motivo fica menor, com **Cancelar** e **Confirmar encerramento** à direita dele.
- **Preventiva:** ao clicar em Resolver, aparece também a **observação por patrimônio** (opcional).
  1. Digite o patrimônio. O sistema procura entre os equipamentos do chamado (lista e checklist) e mostra, na frente do campo, a descrição do equipamento para conferência: nome/modelo, marca, capacidade, localização e estado. Patrimônio fora do chamado não é aceito. Se o chamado tiver **um equipamento só**, o patrimônio já vem preenchido e conferido: basta digitar a observação.
  2. Digite a observação e clique em **Incluir** (ou tecle Enter).
  3. Abaixo aparece a lista dos equipamentos incluídos com a observação de cada um. Em cada linha há os botões **Alterar** (carrega a observação para editar; o botão passa a ser "Salvar alteração") e **Excluir**.
  - Um patrimônio só entra uma vez na lista; para mudar, use Alterar.
  - Se houver patrimônio ou observação digitados e não incluídos, o encerramento pede para incluir ou limpar antes de confirmar.
  - As observações ficam gravadas por equipamento e registradas no histórico. Excluir da lista uma observação já gravada apaga essa observação.
  - Se o chamado for reaberto e resolvido de novo, as observações anteriores já aparecem na lista.
- Se o chamado ainda tiver itens de checklist pendentes, o motivo informado fica no histórico como justificativa das pendências.
- **Excluir** marca o chamado como `Cancelado`. **Reativar** desfaz.

### E-mail para a empresa

Abre pelo botão **Enviar e-mail para a empresa**, na confirmação depois de salvar o chamado ou nos detalhes do chamado.

**Reenviar e-mail:** na edição do chamado, o botão **📧 Reenviar e-mail** abre a mesma tela já com o último e-mail enviado pelo sistema para esse chamado (destinatários, cópia, assunto e mensagem), com a data e quem enviou. Dá para alterar antes de enviar de novo. Se nenhum e-mail foi guardado ainda, a tela abre em branco para escrever. O e-mail usa os dados já salvos do chamado: com alterações não salvas, o sistema pergunta antes.

- **Para:** vem com o e-mail do contrato (ou do fornecedor, se o contrato não tiver). Pode ser alterado; vários e-mails são separados por `;`. **Cópia** é opcional.
- **Modelo:** escolha um modelo para preencher o assunto e a mensagem com os dados do chamado (número, assunto, equipamentos, contrato, empresa, prazos etc.). O texto continua editável antes de enviar. Sem modelo, digite o e-mail.
- **Salvar como modelo:** guarda o assunto e a mensagem digitados como um modelo novo. Os dados do chamado (número, empresa, contrato, equipamentos...) voltam a ser campos, para servir a outros chamados; confira e dê um nome antes de salvar.
- **Solicitar confirmação de leitura:** vem marcada. O e-mail pede ao destinatário a confirmação de leitura, que chega na **sua caixa de entrada** (não no sistema). Quem decide devolver é o programa de e-mail do destinatário: o Outlook costuma perguntar, e alguns programas ignoram o pedido.
- **📎 Documentos anexados** (logo abaixo de Cópia):
  - **Notas fiscais do cadastro de peças:** digite na busca (item, modelo, nº de série, nº da nota ou fornecedor) e marque as notas que vão anexadas; a busca procura nas aquisições de todas as peças/materiais (só notas com arquivo). Na garantia, as notas do item já aparecem sugeridas. As escolhidas ficam no resumo, com ✕ para tirar.
  - **Anexos do chamado / da garantia:** marque os documentos já guardados no registro.
  - **📎 Incluir do computador:** escolha um ou mais arquivos (até 3 MB cada); dá para clicar de novo para somar mais, e cada um sai pelo ✕. Os arquivos enviados também ficam guardados nos anexos do chamado (tipo Outro) ou da garantia (tipo "Enviado por e-mail").
  - O total pode ter até 20 MB. O histórico registra os nomes dos arquivos enviados.
- **Enviar:** o e-mail sai pela sua conta Google, fica registrado nas Movimentações do chamado (indicando se a confirmação foi pedida) e é guardado para o Reenviar.

## Agenda

Calendário com os eventos abaixo.

- **Período:** os botões **Dia**, **Semana**, **Mês** e **Ano** escolhem o que aparece; só o período escolhido é mostrado.
  - **Dia:** os eventos do dia, um embaixo do outro.
  - **Semana:** domingo a sábado, com os eventos escritos em cada dia.
  - **Mês:** a grade do mês, com um ponto colorido por tipo de evento (clique no dia para ver a lista).
  - **Ano:** os 12 meses com a quantidade de eventos por tipo; clicar num mês abre esse mês.
- As setas **‹ ›** andam um período (dia, semana, mês ou ano) e **Hoje** volta para a data de hoje no mesmo período.
- Os botões **Calendário** e **Lista por dia** trocam a visão. A lista mostra os eventos do período em sequência, separados por dia (data, dia da semana e quantidade); dias sem evento não aparecem.
- Clicar num evento abre o registro. O sistema lembra o último período e a última visão escolhidos.

| Evento | Data usada |
|---|---|
| Chamado | data de abertura |
| Preventiva | data prevista (fim do mês da competência ou dia da data base, conforme o prazo do contrato) |
| Contrato | data final de contratos ativos e não encerrados |
| Peça | data final da garantia |
| Garantia | prazo de resposta do fornecedor, nas garantias em andamento |
| Pedido | data agendada dos pedidos de compra em aberto |

## Dashboard

O botão **Atualizar** (ícone de setas em círculo), no canto direito do título, busca todos os dados de novo sem sair da tela. As seções têm botão de exportação em CSV.

### Manutenção do mês

- **Indicadores:** preventivas do mês (as da competência atual, mais as de outros meses ainda em aberto ou concluídas neste mês), percentual de itens de checklist executados, preventivas atrasadas (de qualquer mês, não só do atual; em cada contrato vale só o último chamado preventivo) e corretivas fora do prazo.
- **Painéis:**
  - **situação dos chamados**, de todos os tipos: **Concluídos** (neste mês), **Em andamento**, **Aberto (aguardando execução)** e **Em atraso** (de qualquer mês; cada chamado conta numa situação só, e o atraso vale mais que o status). **Clique numa situação**, no gráfico ou na legenda, para ver só os chamados dela; clique de novo, ou em **Mostrar todos**, para voltar. Abaixo do gráfico, os chamados **não concluídos** aparecem em blocos coloridos pelo **prazo**: **vermelho** = em atraso (dos mais atrasados para os menos, com os dias de atraso), **amarelo** = perto do prazo final (faltam até 7 dias), **verde** = prazo tranquilo (mais de 7 dias, ou sem data prevista). Os concluídos são listados quando você clica em **Concluídos**. Cada um mostra o status e o tipo; clicar abre o chamado. São até 8 por bloco (50 com uma situação escolhida); o CSV traz todos os da situação escolhida:
    - nas **preventivas**, conta o último chamado de cada contrato. Se ele foi aberto **depois** da data prevista (contrato lançado no sistema já em andamento), o atraso conta da abertura: vale o prazo de atendimento do contrato ou, sem ele, o dia da abertura;
    - nos **outros tipos**, vale o que vencer primeiro: data prevista, prazo de atendimento (enquanto não iniciado) ou prazo de solução;
  - lista das corretivas com SLA vencido;
  - ranking dos equipamentos com mais corretivas nos últimos 12 meses (conta todos os equipamentos de cada chamado).
- **Atalhos:** clicar num indicador abre a Consulta de Chamados já filtrada. Clicar num item da lista abre o chamado.
- **📅 Próximas manutenções** (mês atual e o seguinte), em duas colunas:
  - **Abrir chamado:** preventivas previstas (dos 6 meses anteriores até o mês seguinte) que ainda não têm chamado (mesmas regras da geração automática: contrato vigente, serviço Preventiva, itens do checklist devidos no mês e equipamentos ativos), por mês, com contrato, empresa, quantidade de equipamentos e data prevista. As de meses passados, ou com a data prevista já vencida, aparecem como **atrasada** / **sem chamado**. O atraso conta **a partir do último chamado preventivo** do contrato (menos os cancelados): os meses até a competência dele (ou até o mês em que foi aberto, se for depois) não aparecem como atrasados. Se esse chamado já estiver vencido, é ele que conta como atrasado, em **Agendar com a empresa**; chamados mais antigos do mesmo contrato não contam. Chamados de meses futuros, gerados com antecedência, só servem de referência quando o contrato não tem outro. Administradores veem uma caixa de seleção em cada contrato (todas vêm marcadas; **todos** marca ou desmarca o mês inteiro) e o botão **Gerar chamados (N)**, que gera só para os contratos marcados, após confirmar a lista. Clicar **no contrato** cria só o chamado daquela preventiva (com equipamentos e checklist), após confirmar, e abre ele; clicar no título **Abrir chamado** pede para escolher o contrato.
  - **Agendar com a empresa:** chamados preventivos ainda **Abertos** com data prevista até o fim do mês seguinte, com o último e-mail enviado à empresa (ou "sem contato com a empresa"); atrasados ficam marcados. Clicar **no chamado** (ou em **📧**) abre o e-mail já com o modelo de agendamento, e clicar no título **Agendar com a empresa** pede para escolher o chamado; **👁️** abre o chamado. Ao passar para Em andamento, o chamado sai da lista, a não ser que a data prevista já tenha passado: aí continua, marcado como **em andamento** e atrasado, até ser concluído. O título mostra quantas estão atrasadas.

### Demais seções

Chamados, Contratos, Equipamentos, Peças e Fornecedores. Os gráficos de situação mostram só o que está em vigor: em **Contratos → Situação**, **Ativo** e **Vencendo (≤30 dias)** (vencidos e encerrados não entram); em **Peças → Garantia**, **Ativa** e **Vencendo (≤7 dias)** (vencidas não entram). Em Peças, o indicador **Estoque abaixo do mínimo** leva ao Saldo de estoque filtrado, e os indicadores **Garantias em andamento** e **Garantias com prazo vencido** e a lista das garantias em andamento levam à tela de Garantias.

## Relatórios

O menu **Relatórios** abre um submenu com um item por relatório: **Checklist** e **Manutenção das preventivas**. O relatório escolhido aparece no título da página.

**Checklist:** os itens do checklist do contrato agrupados por **categoria e tipo de equipamento** e, dentro, por periodicidade. Na impressão, cada categoria/tipo começa numa página nova, com o contrato no topo.

**Manutenção das preventivas (conferência da NF):** escolha o contrato, a competência ou os dois. Sem contrato ("Todos os contratos"), saem todos os contratos daquela competência; sem competência, todas as competências do contrato.

- **Uma seção por contrato e competência**, com a empresa e os chamados considerados (com o status de cada um).
- **Tabela principal:** uma linha por serviço (categoria, tipo e capacidade), com quantidade de equipamentos atendidos, valor unitário e valor total, e uma linha de **Total** no fim. O valor usa a mesma regra do contrato: entram só as periodicidades que vencem na competência (pela data base) e, quando vencem mais de uma (ex.: trimestral e anual), elas somam ou vale só a de maior valor, conforme a opção do contrato; a linha mostra as periodicidades consideradas.
- **Equipamento atendido:** tem item do checklist marcado como OK ou Não conforme, ou está num chamado **concluído** (mesmo que o checklist não tenha sido marcado). Só fica de fora do chamado concluído o equipamento com todos os itens marcados como N/A.
- **Equipamentos sem preventiva executada:** ficam numa tabela separada, com o chamado e o motivo, e não entram no valor.
- **Observações por equipamento:** os equipamentos que receberam observação no chamado: a observação digitada para o patrimônio ao resolver (sem rótulo) e as dos itens do checklist (com a descrição do item). Quem não teve a preventiva executada aparece marcado.
- **Resolução do chamado:** logo depois, o texto informado ao concluir o chamado. Se o chamado foi reaberto e concluído de novo, vale o mais recente.
- **Total geral:** quando há mais de uma seção, um quadro no fim soma todas.
- **Avisos:** a linha mostra "sem serviço no contrato" quando a especificação do equipamento não bate com nenhum serviço Preventiva, e "sem valor unitário" quando o serviço não tem valor. Essas linhas não entram no total.

Use **Imprimir** para gerar a versão em papel ou PDF. As regras estão no documento [03](03-manutencao-por-contrato.md#7-manutenção-das-preventivas).

## Configuração

O menu **Configuração** tem os itens **Usuários**, **Modelos de e-mail** e **Migrações do Banco de Dados**.

### Configuração → Migrações do Banco de Dados

Confere se o Banco de Dados (planilha) tem todas as abas e colunas que o sistema usa.
- **Estrutura das abas:** cada aba com a situação (OK, Aba não existe, Faltam colunas), as colunas a incluir e avisos de cabeçalho com nome diferente do esperado.
- **Migrações de dados:** cada ajuste de dados com a data em que foi aplicado, ou Pendente.
- **🔍 Verificar estrutura** só confere. **▶️ Executar migrações** cria as abas que faltam, completa os cabeçalhos das colunas novas e roda as migrações de dados pendentes, mostrando o relatório. Não renomeia, não reordena e não apaga nada, e pode ser executado de novo. Rode depois de cada atualização do sistema. Só administradores (propriedade `ADMINS`) executam.

### Configuração → Modelos de e-mail

Lista os modelos usados no [e-mail para a empresa](#e-mail-para-a-empresa) e no e-mail ao fornecedor da [garantia](#garantias), com **Alterar** e **Excluir** em cada linha e o botão **+ Novo modelo**.

- Cada modelo tem nome (não pode repetir), **Usado em** (Chamado ou Garantia), assunto e mensagem. A tela de envio mostra só os modelos do seu tipo.
- Os botões de **Campos** inserem, onde está o cursor, marcadores como `{{numero_chamado}}` e `{{empresa}}` (chamado) ou `{{numero_garantia}}`, `{{item}}` e `{{numero_serie}}` (garantia). No envio, eles viram os dados do registro.
- Campos do **remetente** (quem envia), nos dois tipos: `{{usuario}}` (nome), `{{usuario_email}}` (e-mail do cadastro em Usuários ou, vazio, o da conta Google), `{{usuario_telefone}}` (telefone / ramal) e `{{usuario_setor}}`. Vêm do cadastro em **Configuração → Usuários**; se estiverem vazios lá, saem em branco.
- Na primeira vez, o sistema cria cinco modelos de chamado (solicitação de atendimento, cobrança de prazo de atendimento, cobrança de prazo de solução, agendamento e solicitação de atualização) e dois de garantia (acionamento de garantia e cobrança de resposta).

### Login e grupos de usuários

O sistema abre na **tela de login** (usuário e senha); o resto só aparece depois de entrar. O botão **Sair** fica ao lado do avatar do usuário, na barra de menu. A sessão vale por 6 horas; usuário bloqueado ou desativado sai na hora.

- **Senha incorreta:** a mensagem é sempre "Senha incorreta.", exista ou não o usuário. Depois de 5 tentativas erradas, o login daquele usuário fica bloqueado por 15 minutos.
- **Senha:** pelo menos 8 caracteres, com letras e números. Fica guardada só como código criptografado (hash), nunca a senha.
- **Esqueci minha senha:** informe o usuário; o sistema envia um código de 6 dígitos para o e-mail do cadastro (vale 30 minutos) e, em **Definir nova senha**, você informa o código e a nova senha. A resposta é a mesma exista ou não o usuário. É também o caminho para **definir a senha pela primeira vez** (usuários cadastrados antes do login ou pela tela de Usuários).
- **Não tenho conta:** pedido de acesso com usuário * (pode ser o e-mail — quando for, ele é repetido no campo e-mail), nome *, e-mail *, matrícula, lotação, setor, telefone e senha *. O cadastro fica **aguardando liberação**; administradores e diretores recebem um e-mail. Ao ser liberado, o usuário recebe um e-mail.
- **Primeiro uso:** enquanto não houver nenhum administrador ativo, a tela de login oferece o **cadastro do administrador**.

**Grupos:**

| Grupo | Acesso |
|---|---|
| Administrador | Tudo, inclusive as configurações de sistema (Migrações do Banco de Dados) e os menus do diretor |
| Diretor | Tudo menos as configurações de sistema; os menus são definidos pelo administrador. Libera usuários e define os menus do grupo Usuário |
| Usuário | Os menus definidos pelo administrador ou pelo diretor (por padrão, tudo menos Configuração) |

- Quem libera um usuário (administrador ou diretor) escolhe o grupo, **nunca acima do próprio**, e não mexe em quem está acima nem no próprio acesso.
- Gerar preventivas: administrador e diretor.
- **Perfil de trabalho (administrador):** no menu do avatar, o administrador escolhe em **Trabalhar como** com que nível vai trabalhar: **Administrador**, **Como Diretor** (gestor) ou **Como Usuário**. Valem os menus e as permissões daquele grupo (por exemplo, como Diretor não vê Migrações nem "Mostrar excluídos"), e o avatar e o seletor ficam em amarelo para lembrar. Para voltar, escolha **Administrador** no mesmo seletor; ao sair do sistema, volta sozinho. Diretores e usuários não têm o seletor.
- Usuários que já existiam: quem está na propriedade `ADMINS` é **Administrador**; os demais, **Usuário** (todos ativos). Veja o documento [07](07-implantacao-e-operacao.md).

### Configuração → Permissões dos grupos

Só administradores e diretores. Para cada grupo, os menus liberados, com caixas de marcar e **Salvar**:
- **Diretor:** só o administrador altera.
- **Usuário:** o administrador ou o diretor, só entre os menus que o diretor tem (tirar um menu do diretor tira do usuário também).
- O Dashboard é sempre liberado; Usuários e Permissões são só de administradores e diretores; Migrações, só do administrador.
- Menu não liberado some da barra (e o submenu que ficar vazio também); abrir a tela por um atalho mostra "Você não tem acesso a esta tela."

### Configuração → Usuários

Só administradores e diretores. **Campos:** matrícula, **usuário** (pode ser o e-mail), nome, lotação, setor, **e-mail** e **telefone / ramal** (os dois opcionais, para contato; aparecem nos e-mails pelos campos do remetente) e **grupo** (até o nível de quem está cadastrando). O telefone ganha a máscara ao digitar; aceita só o ramal (`1234`) ou telefone e ramal separados por barra (`(41) 3210-0000 / 1234`). **Lotação** e **setor** são listas com busca, vindas de **Lotações e Setores**: escolha a lotação, e o setor lista só os dela. O botão **+** ao lado cadastra na hora.

- A lista mostra o **grupo** e a **situação** (Aguardando liberação, que vem primeiro; Ativo, com "sem senha definida" quando for o caso; Desativado). **✅ Liberar acesso** pede o grupo numa lista e envia o e-mail de liberação; **⛔ Bloquear acesso** impede o login sem apagar o cadastro. Usuário cadastrado por aqui entra ativo e define a senha em "Esqueci minha senha".

- Na lista, o ✏️ carrega o usuário no formulário de cima; o botão passa a ser **Salvar alteração** (e **Cancelar** desfaz). Usuário desativado precisa ser reativado antes de alterar.

- O login não pode se repetir.
- O sistema identifica quem está usando pelo **login**. O **nome** cadastrado é o que aparece em "Aberto por" e no registro do checklist.
- Quem não está cadastrado aparece como "Desconhecido".
- O **avatar** (foto ou iniciais do usuário), no canto direito da barra de menu, abre um menu com o **nome**, o **setor** e a **lotação**. Nele, **Perfil** abre o formulário dos próprios dados. Clicar fora ou Esc fecha o menu. Sem cadastro, aparecem o e-mail e o aviso "Não cadastrado em Usuários".

### Perfil

Menu do avatar → **Perfil**. Qualquer usuário altera os próprios dados: **foto**, nome *, lotação, setor, e-mail (não pode ser o de outro usuário) e telefone / ramal. Usuário, matrícula e grupo aparecem só para leitura; mudam em **Configuração → Usuários**.

- **Foto:** **Escolher foto** abre o arquivo (no celular, também a câmera); a imagem é recortada no centro e reduzida. **Remover foto** volta para as iniciais. Só vale depois de **Salvar**.
