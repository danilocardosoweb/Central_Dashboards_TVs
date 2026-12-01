# Central de Dashboards para TVs

Aplicação web para exibir dashboards do Power BI, avisos internos, imagens e
programações por área em TVs conectadas a Raspberry Pi.

## Funcionalidades

- Rotação automática de dashboards com transições configuráveis.
- Áreas separadas para Comercial, PCP, Produção, Embalagem, Usinagem,
  Expedição e outros setores.
- Perfis de estação para identificar cada TV ou Raspberry Pi.
- Dashboard compartilhado com uma área específica ou com toda a empresa.
- Central de avisos com prioridade, agendamento, imagens e layout livre.
- Publicação direta de artes prontas como avisos de imagem em tela cheia.
- Avisos direcionados por área.
- Importação por planilha e exportação das configurações.
- Links específicos para cada estação usando a mesma página hospedada.
- Persistência compartilhada no Supabase.
- Cópia local para manter as TVs funcionando quando a internet cair.
- Atualização automática entre dispositivos a cada 10 segundos.
- Player nativo experimental para TVs com sistema Roku.

## Executar

Abra o arquivo `index.html` em um navegador baseado em Chromium.

Para uma TV, cadastre uma estação no painel, escolha a área e use a opção
**Copiar link desta estação**.

Exemplo após a hospedagem:

```text
https://seu-dominio.com/?station=station-123
```

## Formato da planilha

| Coluna | Conteúdo |
| --- | --- |
| A | Nome do dashboard |
| B | Link público do Power BI |
| C | Link de serviço do Power BI |
| D | Área, opcional |

## Hospedagem

O arquivo `index.html` pode ser publicado diretamente no GitHub Pages ou em
outro serviço de hospedagem estática.

## Configurar a base compartilhada

1. Abra o projeto no painel do Supabase.
2. Entre em **SQL Editor**.
3. Copie e execute o conteúdo de [`supabase/setup.sql`](supabase/setup.sql).
4. Abra ou recarregue o `index.html`.

Na primeira conexão, a configuração existente no navegador é enviada para a
base central. Depois disso, qualquer dispositivo que abrir o mesmo endereço
recebe os dashboards, áreas, estações e avisos salvos.

O perfil selecionado em cada TV continua sendo uma preferência local. Assim,
alterar a estação de um Raspberry não troca a estação dos demais.

## Central de Indicadores da Usinagem

A aba **🏭 Usinagem** usa uma conexão Supabase independente da base das TVs.
Configure `VITE_USINAGEM_SUPABASE_URL` e `VITE_USINAGEM_SUPABASE_ANON_KEY` no
ambiente de publicação (ou em `window.__USINAGEM_CONFIG__` no runtime). A área
permanece em estado “Fonte de dados ainda não configurada” quando essas
variáveis não existem. O cliente usa somente a chave pública de leitura e não
altera o estado da Central das TVs.

Os dados são lidos de `apontamentos`, `paradas`, `pedidos` e `maquinas`, com
filtros de período e dimensões combináveis. Produção líquida usa `quantidade`,
refugo usa `qtd_refugo`, e produtividade e paradas descartam intervalos sem
início, fim ou com duração não positiva. A camada de integração está em
`services/usinagem-service.mjs`; o SQL de views futuras deve ser executado
separadamente no projeto Supabase da Usinagem.

## Avisos somente por imagem

Na seção **Avisos**, use **Postar imagem** para publicar uma arte pronta sem
preencher título, mensagem ou ação. A Central aceita PNG, JPEG e WebP de até
50 MB, reduz automaticamente para até 1920×1080 e permite escolher entre
mostrar a imagem inteira ou preencher a tela.

Para que a mesma imagem funcione no navegador e no aplicativo Roku, execute
uma vez [`supabase/alert_assets.sql`](supabase/alert_assets.sql) no SQL Editor
do Supabase. O arquivo cria o bucket público `alert-assets` e libera o envio
pela Central sem login, de acordo com o modelo interno atual do aplicativo.

Depois disso:

1. abra **Avisos** e escolha **Postar imagem**;
2. selecione o setor, período e duração;
3. escolha a imagem e aguarde a confirmação de envio;
4. salve o aviso.

Se o bucket ainda não estiver configurado, a Central mantém uma cópia local
para teste no navegador, mas o Roku precisa da URL HTTPS criada no Storage.

Vídeos curtos em **MP4** também podem ser enviados pelo mesmo campo de arquivo.
Eles são reproduzidos em tela cheia no Roku por meio do componente `Video`.
Use URL HTTPS e, para melhor compatibilidade, MP4 com vídeo H.264 e áudio AAC.
O limite do bucket é 50 MB; PDF, WebM e QuickTime não entram no carrossel do
Roku.

## Acompanhamento do PPR

A seção **PPR** da Central Web administra resultados manuais de 0% a 150%.
Ela começa desativada e já oferece seis modelos baseados no comunicado oficial:
produtividade de ligas normais, produtividade de ligas especiais, eficiência
líquida, índice de devoluções, lucratividade e auditorias de qualidade.

O administrador pode:

- ativar o módulo inteiro ou indicadores individualmente;
- editar nome, descrição, resultado decimal, referência, observação e ordem;
- registrar o valor realizado e a unidade exibida no gráfico;
- configurar faixas esperadas para 0%, 50%, 75%, 100%, 125% e 150%;
- calcular automaticamente o percentual ao informar somente o valor realizado;
- escolher tema claro ou escuro para as telas do PPR;
- configurar mensagens e cores das faixas de desempenho;
- identificar resultados pendentes ou desatualizados;
- escolher resumo, indicadores individuais ou painel geral;
- direcionar o conteúdo para setores e TVs específicas;
- definir posição e duração dentro da rotação;
- conferir a tela 16:9 antes de colocá-la no ar.

Os dados são salvos no campo `ppr` do mesmo `payload` central já existente.
Portanto, esta evolução não exige uma nova tabela nem altera os registros de
dashboards, avisos, setores ou estações.

O player Roku usa prioritariamente imagens 1920x1080 geradas a partir da mesma
configuração. A publicação cria uma pasta de geração exclusiva em
`roku-snapshots/ppr`, confirma todos os arquivos e somente então troca os links
no estado central. A geração anterior permanece como contingência e não é
apagada antes da troca. URLs novas a cada geração evitam que a TV reutilize uma
imagem antiga do cache.

### Publicação e validação

1. Publique o `index.html` atualizado no repositório ligado à Vercel.
2. Aguarde o deploy de produção e abra a Central Web.
3. Entre em **PPR**, preencha os resultados e use **Visualizar em 16:9**.
4. Ative o módulo apenas depois de revisar os setores e TVs selecionados.
5. Clique em **Gerar imagens do PPR** ou abra
   `Capturar_e_Enviar_para_TV.cmd`; confirme que o diagnóstico informa PPR
   `ready` e que a origem renderizada coincide com a última atualização.
6. Para Roku, gere e reinstale o ZIP numerado apenas quando houver mudança no
   aplicativo da TV, por exemplo
   `dist/Central_Dashboard_Tvs_Roku_V_17.zip`.

Antes de publicar, execute:

```powershell
npm.cmd run capture:test
npm.cmd run ppr:test
npm.cmd run roku:check
npm.cmd run roku:package
```

## Aplicativo Roku

O protótipo do player nativo está na pasta [`roku`](roku). Ele usa o mesmo
Supabase da Central Web, mas funciona somente como visualizador:

- a Central Web continua sendo usada para cadastrar e atualizar o conteúdo;
- a TV escolhe uma estação usando o controle remoto;
- o Roku recebe a programação e filtra dashboards e avisos por área;
- a estação escolhida fica salva localmente na TV;
- alterações da Central são consultadas automaticamente a cada 60 segundos.

Como o Roku não possui o navegador usado pelo player web, cada dashboard pode
receber uma **Imagem para o aplicativo Roku**. O campo fica no formulário de
cadastro e também pode ser alterado pelo botão de TV na lista de dashboards.
A imagem deve estar publicada em HTTPS nos formatos PNG, JPEG ou WebP.

Para validar e gerar o arquivo instalável:

```powershell
npm.cmd install
npm.cmd run roku:check
npm.cmd run roku:package
```

O pacote recebe automaticamente o `build_version` do manifesto no nome, por
exemplo `dist/Central_Dashboard_Tvs_Roku_V_17.zip`. Os ZIPs anteriores são
preservados na pasta `dist`, permitindo reinstalar rapidamente a última versão
estável. As instruções de instalação por modo desenvolvedor estão em
[`roku/README.md`](roku/README.md).

## Capturas manuais para o Roku

O serviço em [`renderer`](renderer) abre os dashboards públicos do Power BI
em um Chromium automatizado, gera imagens 1920×1080 e atualiza o
`rokuImageUrl` usado pelo player Roku.

### Operação final, totalmente em nuvem

A função [`api/capture.mjs`](api/capture.mjs) executa o Chromium dentro da
Vercel somente quando a Central cria uma solicitação. Na tela **Visão geral**,
o botão **Atualizar agora** monta a fila de dashboards, mostra o progresso e
aciona a primeira captura imediatamente. Nenhum PC ou Raspberry precisa
permanecer ligado.

Fluxo:

```text
Power BI -> Chromium na Vercel -> Supabase Storage -> aplicativo Roku
```

Configuração:

1. Execute [`supabase/roku_snapshots.sql`](supabase/roku_snapshots.sql),
   [`supabase/roku_snapshots_secure.sql`](supabase/roku_snapshots_secure.sql) e
   [`supabase/central_state_storage.sql`](supabase/central_state_storage.sql).
2. Na Vercel, adicione as variáveis descritas em
   [`.env.vercel.example`](.env.vercel.example). A chave
   `SUPABASE_RENDERER_KEY` deve ser uma chave secreta do Supabase e nunca uma
   chave pública.
3. Faça o deploy de produção e confirme que `/api/state` e `/api/capture`
   existem.
4. Abra a Central, sincronize a configuração e confirme que o arquivo
   `central-state/state/central.json` foi criado.
5. Execute [`supabase/manual_capture_only.sql`](supabase/manual_capture_only.sql)
   uma vez. Ele remove o Cron e o gatilho antigos. Depois disso, somente o botão
   **Atualizar agora** inicia ou retoma a captura.

Cada chamada captura somente um dashboard e o navegador avança a fila enquanto
a Central permanece aberta. Uma concessão temporária impede execuções
simultâneas. Se uma chamada for interrompida, clique novamente em
**Atualizar agora** para retomar a fila.

O endpoint aceita somente `POST` autenticado por
`Authorization: Bearer CAPTURE_API_SECRET`. A chave secreta do Supabase fica
somente nas variáveis protegidas da Vercel. O ZIP do Roku não contém essas
credenciais.

### Teste local opcional

O teste local abaixo é útil apenas durante o desenvolvimento; não faz parte da
operação final:

1. Execute [`supabase/roku_snapshots.sql`](supabase/roku_snapshots.sql) no SQL
   Editor do projeto.
2. Instale o Chromium do capturador:

```powershell
npm.cmd install
npm.cmd run capture:install-browser
```

3. Valide localmente:

```powershell
npm.cmd run capture:once -- --local-only
```

4. Se quiser testar repetição local temporariamente:

```powershell
npm.cmd run capture:watch
```

Consulte [`renderer/README.md`](renderer/README.md) para intervalos, recorte,
diagnóstico e endurecimento de segurança para produção.

## Estado resiliente e captura local

A configuração central usa `central-state/state/central.json` como fonte
principal. A Central Web, a API de captura e o Roku leem o mesmo arquivo. Isso
mantém a programação disponível quando o Postgres ou a Data API estiverem
sobrecarregados, desde que o Supabase Storage esteja operacional.

O endpoint `/api/state` acessa o Storage no servidor. A chave secreta permanece
na Vercel e não faz parte do navegador nem do ZIP do Roku. A tabela antiga pode
ser mantida somente como espelho opcional com
`SUPABASE_MIRROR_DATABASE=true`.

O Cron antigo não é necessário para **Atualizar agora**. A Central processa a
fila sob demanda, um dashboard por chamada. O script
[`supabase/manual_capture_only.sql`](supabase/manual_capture_only.sql) remove o
job e o gatilho antigos para evitar capturas automáticas e consumo desnecessário.

Para gerar as imagens pelo PC e enviá-las diretamente ao Storage:

1. execute `npm.cmd install` e `npm.cmd run capture:install-browser` uma vez;
2. abra `Capturar_e_Enviar_para_TV.cmd`;
3. preencha `SUPABASE_RENDERER_KEY` no `.env` criado na primeira abertura;
4. abra o atalho novamente e use a janela **Central de Captura para TVs**.

A janela permite iniciar e cancelar a captura, acompanhar o painel atual,
abrir as imagens geradas e editar a configuração de acesso. Por padrão, o
Chromium trabalha oculto. Marque **Mostrar o Chromium durante a captura** apenas
quando precisar acompanhar ou diagnosticar o carregamento do Power BI. O
computador precisa permanecer ligado somente enquanto a captura estiver em
andamento; cada imagem concluída é enviada imediatamente ao Supabase.

Não existe quantidade fixa: novos dashboards entram na próxima captura. As
cópias locais ficam em `renderer/output` e os links publicados são gravados no
mesmo estado consumido pelo Roku.

### Recuperação de captura interrompida

Uma atualização continua sendo iniciada somente pelo botão **Atualizar agora**.
Depois de iniciada, a Central acompanha a fila e recupera automaticamente uma
execução cuja concessão tenha vencido. Se a imagem já tiver sido publicada no
Storage, o painel é reconciliado como concluído sem uma segunda captura. Caso
contrário, ele recebe mais uma tentativa. Após duas interrupções, o painel é
registrado como falha e a fila segue para o próximo, evitando que toda a
apresentação permaneça presa em um único item.

### Interface de captura pelo PC

O navegador da Central não recebe a chave secreta. A interface local mantém a
chave somente no `.env` deste computador, executa `renderer/capture.mjs`, envia
os arquivos para `roku-snapshots` e atualiza o estado central consumido pelas
TVs. Assim, a captura pode rodar em segundo plano sem expor credenciais no site.

## Segurança

Evite usar a opção **Publicar na Web** do Power BI para dados confidenciais.
Utilize somente links e métodos de acesso compatíveis com as políticas da
empresa.

O modelo atual permite leitura e alteração sem login, conforme o uso interno
previsto. Por esse motivo, restrinja o endereço do app à rede interna. Se o
site ficar público na internet, qualquer pessoa que descobrir o endereço poderá
alterar a programação.


## Versão local e Usinagem Roku V69

Os aplicativos locais em uso estão em [`local/`](local/README.md): portal na porta 8787 e serviço exclusivo da Usinagem na porta 8788, com seleção individual de indicadores/PPR, avisos, tempos e transições. Consulte o guia para configurar e gerar o pacote Roku V69.
