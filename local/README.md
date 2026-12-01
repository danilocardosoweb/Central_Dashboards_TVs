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

A quantidade de telas depende dos dados e da seleção. Nesta publicação eram 10 páginas dos indicadores e 7 do PPR. Os indicadores incluem produção diária/semanal/mensal, peças/kg, produtividade peças/h e kg/h, máquinas, turnos, paletes, qualidade, paradas e prioridades. Pesos estimados e cobertura incompleta são identificados.

## Roku V69

Na pasta `usinagem-tv`, execute `npm run package:roku`. O ZIP fica em `dist/Usinagem_TV_Roku_V_69.zip`. O empacotador compila o BrightScript e gera caminhos internos com `/`, corrigindo o ZIP anterior incompatível. Não sobrescreve um pacote existente.

Envie o ZIP ao instalador de desenvolvimento da TV. O aparelho reportou V69 em execução pelo heartbeat. Isso não representa teste prolongado de estabilidade.

## Verificação

- `npm test` nas duas pastas: testes de regras, API, permissões e persistência.
- `node tests/portal.qa.mjs` em `usinagem-tv`: serviços temporários, navegação, seleção persistida, programação Roku, PPR e rotação. Exige a Central local rodando e acesso à base configurada; não altera a programação em uso.
- `npm run verify` em `usinagem-tv`: verifica o enquadramento das imagens com dados da base.

Dados, configurações particulares, logs, backups e dependências não são versionados. A publicação não modifica banco, permissões ou RLS.

## Prioridades manuais

Na aba Usinagem, use **Definir prioridades de produção**. Busque por cliente, pedido, produto ou ferramenta, clique em **Priorizar** e ordene com as setas. Salve a programação para gerar as imagens com dois pedidos por página. O modo manual mostra somente a seleção; pedidos sem saldo ou encerrados deixam de aparecer. O modo automático restaura os seis primeiros pedidos por data. A escolha fica no serviço local; não altera a carteira no banco.

### Itens atendidos e filtros

O botão **Gerenciar pedidos e itens atendidos** abre um pop-up com filtros combináveis de cliente, produto e data. **Marcar como atendido** oculta o item da lista de atenção e das prioridades, em modo automático ou manual, mesmo se continuar com saldo na carteira. Use **Salvar e aplicar na TV** para persistir e gerar as novas imagens. A seção **Itens atendidos / sem atenção** permite restaurar. Essa classificação é local e não altera o pedido no banco.
