> Cópia da versão local em uso. Antes de iniciar, copie `config.example.json` para `config.json`. Na Usinagem, preencha a chave publicável da sua base.

# Usinagem TV — V69

TV exclusiva: **192.168.0.148**. Projeto em `C:\Users\Danilo\Desktop\Agentes\usinagem-tv`.

## Abrir e instalar

- Exibição: http://localhost:8788/ ou http://192.168.0.122:8788/
- Execute **Iniciar_Usinagem_TV.cmd** para iniciar o serviço escondido e abrir a exibição. Não há botões, menus ou barras de rolagem no painel. A rotação inicia automaticamente.
- Intervalo: 25 segundos por tela. Transição horizontal da direita para a esquerda em 600 ms. Contador regressivo no canto inferior esquerdo.
- Serviço: http://localhost:8788/api/health
- Estado Roku: http://192.168.0.122:8788/api/state
- Reserva pela outra placa do mesmo PC: http://192.168.0.159:8788/api/state
- Pacote atualizado: **dist\Usinagem_TV_Roku_V_69.zip**. V67 preservada.

O PC deve permanecer ligado com este serviço rodando. A internet é necessária para consultar a base; as imagens vão para a TV pela rede local. Após reiniciar o computador, execute o iniciador novamente. Não foi instalada tarefa de início automático do Windows.

Para instalar o app, abra http://192.168.0.148/ e envie o ZIP V69 pelo instalador de desenvolvedor, com o usuário `rokudev` e a senha definida na TV. O Roku permite somente um aplicativo de desenvolvimento; instalar a V69 substitui esse aplicativo na TV. A instalação física não foi feita nesta atualização.

Referência oficial: https://developer.roku.com/dev/docs/developer-setup

## Telas

1. Produção diária.
2. Produção semanal.
3. Produção mensal.
4. Produção e produtividade por máquina.
5. Comparativo dos turnos e destaques por operador.
6. Qualidade, refugo e sucata.
7. Paradas, setup, motivos e classificação.
8. Programação e prioridades.

Máquinas são divididas em páginas de cinco; prioridades mostram dois pedidos por página, até seis pedidos com saldo e data prevista, ordenados pela data. Assim todos os campos solicitados ficam legíveis. Na consulta inicial desta versão há **10 páginas**: oito tipos de tela, com três páginas de prioridades. A contagem cresce se houver mais páginas de máquinas.

Todas usam tema claro e formato 1920×1080. A exibição do navegador se ajusta proporcionalmente à janela; em formato retrato sobram margens, preservando a proporção 16:9 da TV.

## Produção e produtividade em peças e kg

- São apresentados simultaneamente **peças, kg, peças/h e kg/h**, por período e por máquina.
- Unidade gravada no apontamento prevalece. Ausente, tenta o pedido/item exato e depois produto com unidade única na carteira. Ambiguidades ficam pendentes, sem adivinhar a unidade.
- Para apontamento em PC: peças = quantidade; kg estimados = quantidade × peso linear em kg/m × comprimento acabado em mm ÷ 1.000.
- Para apontamento em KG: kg = quantidade; peças equivalentes = kg ÷ peso por peça, quando o cadastro permite. O painel identifica equivalentes e peso estimado.
- Peso vem de `ferramentas_cfg.peso_linear`. Prioriza ferramenta/produto e comprimento compatíveis. Um peso único da mesma ferramenta pode ser usado para outro comprimento explicitamente conhecido. Pesos conflitantes, ausentes ou não positivos impedem a conversão; não se escolhe arbitrariamente o primeiro cadastro.
- Comprimento acabado: primeiro o gravado no apontamento; depois texto numérico em mm; depois a estrutura conhecida do código de produto. Não se usa comprimento de matéria-prima no cálculo da peça acabada.
- O kg calculado é uma estimativa cadastral, não pesagem em balança. Sem cadastro completo, os resultados conhecidos aparecem com `*` e cobertura parcial; ausências aparecem como `—`, não como zero.
- A produtividade usa somente quantidades com tempo válido e a união dos intervalos desses mesmos registros, por máquina. Não duplica horas de produtos apontados simultaneamente. Máquinas diferentes somam horas-máquina.
- Tempos inválidos não são usados no denominador. A cobertura dos apontamentos é exibida.

Produção continua atribuída ao início do apontamento, no calendário de Brasília. Hoje começa às 00h, semana na segunda-feira e mês no dia 1. Valores futuros não entram. Intervalos de tempo são recortados ao período; a produtividade dos registros usa seus intervalos completos. Períodos atuais são parciais.

Regra inicial de qualidade mantida da Central: `quantidade` é tratada como produção boa e `qtd_refugo` como adicional. Refugo % = refugo ÷ (boa + refugo). Sucata posterior ativa é separada, com estornos excluídos. Esta regra depende do significado operacional do formulário; não alterar `quantityMeaning` sem revisar os rótulos e validar a interpretação com a equipe.

## Turnos e comparação

Horários obtidos do sistema de Usinagem em `frontend/src/utils/formularioIdentificacao.js`:

- TB: 06:30 até antes de 16:10.
- TC: 16:10 até o minuto 01:20 do dia seguinte, inclusive.
- Madrugada do TC pertence ao dia operacional anterior. Horários fora das janelas não entram no ranking.

A tela compara os **últimos sete dias operacionais encerrados**, excluindo o dia operacional corrente. Exibe produção em peças/kg, produtividade nas duas medidas, horas produtivas, paradas e paletes, além de até três operadores ordenados por peças/h.

A liderança por medida só é indicada quando ambos os turnos têm apontamentos e cobertura quantitativa completa da medida. A produtividade é observada nos tempos válidos; não é avaliação de desempenho pessoal controlada por mix. Produtos e máquinas podem diferir entre os turnos. Não se usa produção absoluta como sinônimo de produtividade.

## Paletes

- Contagem de saída por `rack_acabado`, distinto; não conta `rack_ou_pallet` de matéria-prima.
- Histórico completo identifica a primeira aparição do palete, evitando contá-lo como novo em vários apontamentos ou em outro mês.
- **Gerados**: primeira aparição no início de um apontamento válido para a data.
- **Finalizados**: primeira conclusão com `rack_finalizado=true` e horário de fim válido, no período.
- **Em aberto**: gerados no período sem finalização até seu limite.
- A equipe/operador que gera o palete é identificado pelo primeiro apontamento; finalização pode ocorrer depois. Etiquetas, amarrados e número de apontamentos não são contados como paletes.

## Prioridades

Cada pedido apresenta cliente, pedido/item, ferramenta, comprimento longo e acabado, quantidade do pedido, quantidade apontada e data prevista. Também mostra produto e pedido do cliente como referências.

- Cliente, quantidade e unidade vêm da carteira `pedidos`.
- Ferramenta e comprimentos seguem a estrutura conhecida dos códigos de produto acabado e `item_perfil` longo; ausências são sinalizadas.
- Quantidade apontada soma o histórico completo identificado por ID/pedido/item e produto. Não soma outro pedido apenas por ter o mesmo produto. Conversões seguem as regras de peças/kg e resultados parciais são marcados.
- **Não existe data de entrega independente na carteira fornecida.** A tela mostra `Entrega prevista*`, com a nota explícita de que o campo disponível é **faturamento previsto (`dt_fatura`)**. Isso não confirma entrega.
- Pedidos com saldo positivo e status não encerrado/cancelado entram na lista; status `pendente` com saldo zero não é tratado como produção faltante. O saldo importado não é recalculado usando o histórico local. A data da carteira fica visível.

## Atualização e confiabilidade

O serviço consulta a base e gera as imagens a cada cinco minutos, sem precisar deixar o navegador aberto. Somente publica a nova geração depois de renderizar todas as páginas sem conteúdo excedendo o quadro. Mantém três gerações. A URL de imagem muda a cada geração para evitar cache antigo.

Falha de consulta ou renderização preserva a publicação anterior e gera aviso de atualização pendente. O navegador mostra o último conjunto válido e o Roku mantém seu mecanismo de reserva. A placa Wi-Fi é uma segunda interface deste mesmo PC, não outro servidor.

V69: o contador nativo Roku é ativado e posicionado à esquerda embaixo, sobre espaço reservado na imagem. As imagens não contêm um contador estático. A API determina `slide-left`, 600 ms; o player já usa dois Posters para mover a imagem antiga para a esquerda e trazer a nova pela direita. Seleção de estação, registro e cache são exclusivos da Usinagem.

## Manutenção

- Configuração: `config.json`; ajustes particulares: `config.local.json` (ignorado pelo Git).
- Node.js 22+ e Chrome/Edge/Chromium instalados. Dependências fixadas no lockfile.
- Consultas somente GET com chave pública. Nenhuma alteração de banco ou RLS foi realizada.
- Tabelas utilizadas: `apontamentos`, `paradas`, `maquinas`, `pedidos`, `apontamentos_sucata`, `ferramentas_cfg`. Não acessa usuários/senhas.
- Paginação com contagem exata e limite explícito; erro não publica totais incompletos. Produção completa é lida para vincular prioridades e paletes históricos; gráficos usam o recorte de calendário.

```powershell
npm ci --ignore-scripts
npm test
npm run verify
node tests/player.qa.mjs
npm run package:roku
```

`verify` verifica cortes e gera imagens em `dados/revisao`. `player.qa.mjs` verifica ausência de controles/rolagem em Full HD e HD, contador real e troca automática após 25 segundos, com movimento da direita para a esquerda. O pacote é compilado por BrighterScript e não sobrescreve um ZIP existente. Os fontes base ficam em `../central-tvs-local/roku`.

Logs em `logs/`; publicação agregada em `dados/publicado.json`. Nenhuma chave secreta ou senha PostgreSQL deve ser colocada no projeto ou no pacote. A chave pública fica apenas na configuração do serviço, não no ZIP.

### Limites

- OEE usa o calendário e as refeições confirmados; fica pendente quando faltam padrões ou há dados inconsistentes. Consulte `../README.md` para cobertura e método. Metas não são inventadas.
- Cadastro ativo não indica máquina rodando agora: a base é de apontamentos, não telemetria.
- `public.apontamentos` está sem RLS. A revisão das permissões da origem deve ser coordenada para preservar o funcionamento do sistema existente. Nenhuma política foi modificada automaticamente.
- Compilação, testes e navegador não substituem validação física e execução prolongada na TV. O ZIP V69 foi preparado; instalação no aparelho ainda pendente.

Referências: https://developer.roku.com/dev/docs/poster e https://supabase.com/docs/guides/database/postgres/row-level-security
