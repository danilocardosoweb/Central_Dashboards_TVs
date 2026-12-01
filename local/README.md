# Central local e TV exclusiva da Usinagem

Fontes dos aplicativos locais em uso, publicados em 01/12/2026. A aplicação online na raiz continua separada.

## Estrutura

- `central-tvs-local`: portal de administração, porta 8787, avisos, PPR e controles da TV.
- `usinagem-tv`: consulta da produção, renderização das imagens e programação exclusiva da TV 192.168.0.148, porta 8788.

Mantenha as duas pastas lado a lado. O portal inicia o serviço dedicado e usa sua API local. Não é necessário alterar a aplicação online para executar estes serviços.

## Preparação

Requisitos: Windows, Node.js 22 ou superior e Chrome/Edge instalado.

Em cada pasta:

1. Copie `config.example.json` para `config.json`.
2. Ajuste os endereços do computador. Na Usinagem, informe a chave **publicável** do Supabase. Não use chave secreta no navegador ou no pacote Roku.
3. Execute `npm ci --ignore-scripts` e `npm test`.

Inicie `central-tvs-local/Iniciar_Central_Local.cmd`. O iniciador mantém os serviços em segundo plano; o PC deve continuar ligado. Não foi configurado início automático do Windows.

Portal: http://localhost:8787/ — aba **Usinagem**.

Exibição automática: http://localhost:8788/ — sem controles nem rolagem.

## Programação da TV

Na aba Usinagem, marque individualmente os indicadores e telas do PPR. Ajuste os tempos e a transição e clique em **Salvar programação e enviar à TV**. A seleção é persistida e o Roku sincroniza em até 15 segundos. Avisos também respeitam início, fim e destino; um aviso encerrado não entra na rotação.

A quantidade de telas depende dos dados e da seleção. Os indicadores incluem produção diária/semanal/mensal, peças/kg, produtividade peças/h e kg/h, máquinas, turnos, paletes, qualidade, paradas e prioridades. Pesos estimados e cobertura incompleta são identificados.

## Roku V70

Na pasta `usinagem-tv`, execute `npm run package:roku`. O ZIP fica em `dist/Usinagem_TV_Roku_V_70.zip`. O empacotador compila o BrightScript e gera caminhos internos com `/`, corrigindo o ZIP anterior incompatível. Não sobrescreve um pacote existente.

Envie o ZIP ao instalador de desenvolvimento da TV. O V70 foi compilado, mas a instalação e execução física deste pacote ainda precisam ser confirmadas. O heartbeat anterior confirmou V69, não V70.

## Verificação

- `npm test` nas duas pastas: testes de regras, API, permissões e persistência.
- `node tests/portal.qa.mjs` em `usinagem-tv`: serviços temporários, navegação, seleção persistida, programação Roku, PPR e rotação. Exige a Central local rodando e acesso à base configurada; não altera a programação em uso.
- `npm run verify` em `usinagem-tv`: verifica o enquadramento das imagens com dados da base.

Dados, configurações particulares, logs, backups e dependências não são versionados. A publicação não modifica banco, permissões ou RLS.

## Prioridades manuais

Na aba Usinagem, use **Definir prioridades de produção**. Busque por cliente, pedido, produto ou ferramenta, clique em **Priorizar** e ordene com as setas. Salve a programação para gerar as imagens com até cinco pedidos por página. O modo manual mostra somente a seleção; pedidos sem saldo ou encerrados deixam de aparecer. O modo automático restaura os seis primeiros pedidos por data. A escolha fica no serviço local; não altera a carteira no banco.

### Itens atendidos e filtros

O botão **Gerenciar pedidos e itens atendidos** abre um pop-up com filtros combináveis de cliente, produto e data. **Marcar como atendido** oculta o item da lista de atenção e das prioridades, em modo automático ou manual, mesmo se continuar com saldo na carteira. Use **Salvar e aplicar na TV** para persistir e gerar as novas imagens. A seção **Itens atendidos / sem atenção** permite restaurar. Essa classificação é local e não altera o pedido no banco.

### Contribuição dos turnos e atendimento automático

Os cards diário, semanal e mensal mostram peças/kg e participação de TB e TC no mesmo recorte de calendário do total. TB: 06:30–16:10; TC: 16:11–01:20, com a madrugada vinculada ao dia operacional anterior no comparativo de turnos. Registros fora dessas faixas são mostrados separadamente, sem serem descartados. A atribuição é pelo início do apontamento; não reparte quantidades sem dados de produção por minuto.

Um pedido sai automaticamente das prioridades quando o apontado atinge/supera a quantidade pedida, na mesma unidade e com cobertura completa sem estimativa. A decisão é recalculada em cada atualização, sem alterar o pedido no banco. Dados parciais ou convertidos por peso estimado não dão baixa automática.

OEE configurado conforme calendário confirmado: segunda a sexta; TB 06:30–16:10, pausa 12:30–13:30; TC 16:11–01:20, pausa 20:00–21:00. A tela começa desmarcada para não inserir um indicador pendente na rotação existente.

### OEE e visual claro com profundidade

A tela OEE exibe dia, semana e mês operacionais, disponibilidade, desempenho, qualidade ponderada pelo ciclo e cobertura dos padrões. A madrugada do TC pertence ao dia operacional anterior, inclusive a madrugada de sábado do TC de sexta. O calendário é recortado até a consulta. A contribuição dos turnos nos cards de produção usa o mesmo calendário civil do total e não muda os totais existentes.

OEE inclui máquinas com registros no período, não todas as máquinas cadastradas: cadastros legados podem duplicar equipamentos físicos. Paradas sobrepostas são unidas por máquina e refeições são excluídas. O desempenho usa produtividade padrão em peças/h do item exato na IT ativa, ou cadastro da ferramenta/produto e comprimento acabado compatível, sem escolher entre padrões conflitantes. Corrigir o cadastro recalcula os períodos na próxima atualização (cinco minutos ou botão de atualização). Nenhum tempo de ciclo é inferido de campos com unidade incerta.

Quantidades em kg ou intervalos/sucata inconsistentes deixam o OEE pendente. Qualidade é ponderada pelo tempo ideal de cada produto, preservando a equivalência OEE = tempo ideal de peças boas / tempo planejado. OEE ou desempenho acima de 100% pede revisão; não é limitado artificialmente a 100%. A tabela de sucata posterior é lida separadamente do refugo inicial. Na auditoria desta versão havia refugo nos apontamentos e nenhum registro na tabela `apontamentos_sucata`.

O tema claro mantém a resolução 1920×1080 e usa superfícies brancas, sombras suaves e detalhes em azul/turquesa. Sem bibliotecas de design ou fontes remotas adicionais. Inspiração: [Fluent 2 — elevação](https://fluent2.microsoft.design/elevation). Referência do cálculo: [Vorne — OEE](https://www.oee.com/calculating-oee/).


## Grupos de exibição

Na aba Usinagem, ative **Usar grupos de exibição**. O exemplo inicial reserva dez minutos para a produção diária e todas as páginas de prioridades, depois cinco minutos para os demais indicadores. Os grupos começam desligados para preservar a seleção em uso. Escolha telas individuais, todas as páginas de um indicador, PPR ou avisos; configure nome, minutos e sequência. Salve a programação para aplicar. A seleção geral continua sendo o limite: grupos não reativam telas desmarcadas. Não são alterados os segundos de cada tela.

A âncora do ciclo fica persistida. Alterar os grupos inicia um ciclo; alterar só os segundos ou prioridades não reinicia o relógio dos grupos. Grupos sem telas disponíveis são pulados. Se nenhum grupo tiver telas, a seleção geral permanece como contingência. Faixas de aviso acompanham os grupos; o aviso de falha da fonte permanece disponível. O catálogo de grupos lista somente o conteúdo global atualmente habilitado; habilite e salve uma tela antes de adicioná-la a um grupo.

A prévia web e o Roku V70 aguardam o fim da tela atual para aplicar uma mudança de grupo. Há também o intervalo de consulta (cinco segundos na web, até quinze no Roku). Por isso o bloco em minutos é uma janela de programação, com ajuste até terminar o item em andamento; vídeos completos podem alongá-la. V69 recebe a seleção pelo servidor, mas não contém o novo adiamento até o fim do item. Sem servidor, o Roku conserva a última programação válida; não calcula a alternância dos grupos offline.

## Leitura em TV de 42 polegadas

O novo padrão **TV 42″ · leitura a 5 metros** usa números principais de até 132 px, métricas de 72 px e rótulos principais próximos de 40–48 px em Full HD. Mantém peças/kg e contribuições de TB/TC juntos. Cada período tem resumo e evolução; os gráficos de peças e kg ficam na mesma página de evolução. Prioridades mostram até cinco pedidos por página; máquinas, três por página; turnos e operadores ficam separados. OEE é paginado por período e continua desabilitado inicialmente. A visão detalhada anterior continua disponível no portal.

Essa escolha prioriza cinco metros com aumento contido de páginas, conforme preferência do usuário. Não foi validada fisicamente a dez metros; tamanho nominal da fonte não equivale à altura real das letras. Referência de proporcionalidade entre distância e altura: [Queensland Health — wayfinding](https://www.health.qld.gov.au/__data/assets/pdf_file/0024/1501593/Wayfinding-design-principles.pdf). Confirme a leitura no local com a TV em tela cheia, incluindo iluminação e ângulo reais.

Validação adicional: `node tests/groups.qa.mjs` testa a troca sintética de grupo no player em execução sem alterar a programação real. `npm run verify` verifica os dois modos com dados atuais e dados sintéticos. Os relatórios e imagens ficam em `dados/revisao` e não são versionados.


## Portal da Usinagem: navegação e seleção

A aba abre um espaço mais largo no desktop, com cinco tarefas: **Telas e conteúdos**, **Grupos de exibição**, **Prioridades**, **Exibição** e **Dados e OEE**. A mudança é exclusiva do portal; não exige outro pacote Roku nem altera a programação salva.

Em Telas e conteúdos, indicadores e suas páginas ficam agrupados. Expanda um indicador para escolher páginas individuais, definir segundos e abrir uma prévia grande; a caixa do conjunto permite selecionar ou ocultar todas as páginas e mostra seleção parcial. Prioridades usam cliente e pedido no nome da página. Busca e filtros de selecionadas/ocultas reduzem a lista. PPR e avisos possuem suas próprias seções de conteúdo. A seleção não é mais repetida em outra grade de miniaturas.

Os grupos mostram uma sequência resumida em minutos e cartões expansíveis. A escolha de telas de cada grupo possui busca. O rodapé permanece acessível para **Salvar e aplicar na TV**, mostra alterações pendentes e mantém o rascunho ao alternar tarefas. Navegação por teclado nas abas, Escape para fechar prévias e layout responsivo estão incluídos. A atualização automática evita substituir campos em edição ou prévias abertas.

`node tests/usinagem-ux.qa.mjs` em central-tvs-local verifica navegação, prévia, busca, seleção por indicador, seleção parcial, preservação do rascunho entre abas e ausência de excesso horizontal em larguras de 650 e 390 pixels. O teste utiliza os serviços locais, mas não salva a programação real. O QA integrado da Usinagem verifica o salvamento em serviços temporários.


### Média nos gráficos de evolução

Os gráficos de peças e kg exibem uma linha tracejada com o valor da média, nos recortes diário, semanal e mensal, nos dois modos de leitura. A média usa todos os períodos do gráfico, incluindo zeros e o período atual em andamento. Valores desconhecidos não viram zero: são excluídos do divisor e a legenda informa a cobertura parcial. Se não houver valor conhecido, a média fica indisponível. A linha usa a mesma escala vertical das barras e as novas imagens chegam ao Roku pela programação existente; não exige atualizar o canal.


### Cinco prioridades por tela

As prioridades agora usam uma tabela de até cinco pedidos por página nos dois formatos de leitura, com cliente, pedido/item, ferramenta, comprimentos longo/acabado, quantidades pedida/apontada e data prevista. Não são adicionados pedidos para completar a última página: a seleção manual e as exclusões de atendidos continuam respeitadas.

O padrão **Data prevista mais antiga, depois pedido/item** ordena os pedidos escolhidos pela data da base e desempata pelo número do pedido e item com comparação numérica (10 antes de 100). Itens sem data, quando escolhidos manualmente, ficam ao final. A Central mantém a opção **Minha sequência manual** para usar as setas. A ordem de escolha permanece guardada e o critério de exibição fica em `prioritySort`; mudar o critério regenera as imagens. A referência continua sendo faturamento previsto, não uma data de entrega independente. Essa alteração chega ao Roku nas imagens, sem reinstalar o canal.
