> Cópia da versão local em uso. Antes de iniciar, copie `config.example.json` para `config.json`. Na Usinagem, preencha a chave publicável da sua base.

# Central de TVs — versão local

Substitui a Central online (Vercel + Supabase). Tudo roda neste PC: a tela de administração, a geração das imagens dos dashboards e o endereço que as TVs Roku consultam. A Central online original **não foi alterada**.

## Como ligar

1. Dê dois cliques em **`Iniciar_Central_Local.cmd`** e deixe a janela aberta.
2. Uma vez só, dê dois cliques em **`Liberar_Rede_Firewall.cmd`** (pede permissão de administrador). Sem isso as TVs não conseguem acessar este PC.
3. (Opcional) Para a Central ligar sozinha quando você entrar no Windows:
   `powershell -ExecutionPolicy Bypass -File scripts\instalar-inicio-automatico.ps1`

## Endereços

| Para quê | Endereço |
|---|---|
| Administração (neste PC) | http://localhost:8787/ |
| Administração (outros PCs da rede) | http://192.168.0.122:8787/ |
| Endereço que as TVs consultam | http://192.168.0.122:8787/api/state |
| Imagem de cada dashboard | http://192.168.0.122:8787/imagens/dashboards/**ID**/slot-N.png |
| Importar a configuração antiga | http://localhost:8787/migrar.html |
| Situação das TVs | http://localhost:8787/api/tv-status |

O IP **192.168.0.122** é o cabo de rede (Ethernet) deste PC; **192.168.0.159** é o Wi‑Fi (usado como reserva). Se o IP do PC mudar, gere o pacote da TV de novo (veja abaixo). Dica: peça ao TI para reservar o IP no roteador.

## Trazer a configuração antiga (uma vez)

Como o Supabase está bloqueado, a configuração (dashboards, TVs, setores, avisos, PPR) é copiada do navegador onde você usava a Central online:

1. Abra http://localhost:8787/migrar.html
2. Siga o Passo 1 (colar um comando no Console do navegador antigo — só lê o que já está guardado nele) e o Passo 2 (colar o resultado e clicar em Importar).
3. Abra a Central e clique em **Atualizar agora** para gerar as imagens de novo.

Imagens de avisos antigas ficavam na nuvem: envie-as outra vez.

## Gerar as imagens dos dashboards

- Na Central, clique em **Atualizar agora**. O PC abre o Power BI escondido, tira a foto de cada dashboard (1920×1080) e grava em `dados\imagens\dashboards\`.
- Para atualizar sozinho, edite `config.json` e coloque `"intervaloAutomaticoMinutos": 30` (por exemplo).
- Pela linha de comando: `node server\cli.mjs capturar` (dashboards) e `node server\cli.mjs ppr` (slides do PPR).

## Onde ficam os dados

Na pasta `dados\` (estado, imagens, avisos e cópias de segurança automáticas). Para guardar em uma pasta de rede, edite `config.json`:

```json
"pastaDados": "\\\\servidor\\tvs\\central"
```

(no JSON cada barra invertida é escrita duas vezes). O PC continua sendo o servidor; a pasta de rede é só o lugar onde os arquivos ficam. A Roku **não** lê pastas de rede diretamente — ela sempre busca pelo endereço http deste PC.

## Colocar o aplicativo nas TVs

1. Gere os pacotes: `npm run roku:package` (cria tudo em `dist\`, já com o IP deste PC dentro).
   - `Central_Local_TVs_Roku_V_61.zip` — geral: a TV pergunta qual estação ela é.
   - `Central_Local_V_61_TV_Prensas.zip`, `..._TV_Usinagem.zip`, `..._TV_Sala_de_reuniao.zip` — um por TV: já abre sozinho na estação com o mesmo nome (a estação precisa existir em **TVs e setores**).
2. Em cada TV (modo desenvolvedor ativo): abra `http://IP-DA-TV` no navegador, escolha **Upload** e envie o ZIP.
3. Se a TV abrir como "TV sem vínculo", aperte OK no controle e escolha a estação.

Se uma TV não alcançar o endereço principal, ela tenta o reserva (Wi‑Fi do PC).

## Limites e cuidados

- O PC precisa ficar **ligado e na rede** para as TVs atualizarem. Se ele cair, as TVs continuam mostrando a última imagem que já baixaram.
- Não há senha: use só dentro da rede da empresa e não abra a porta 8787 para a internet.
- A aba **Usinagem** controla o serviço dedicado em `../usinagem-tv`, com indicadores da base configurada. Consulte `../README.md`.
- Testes automáticos: `npm test`.

## Monitor das TVs

`Monitor_das_TVs.cmd` abre a janela que confere se cada TV está com o aplicativo aberto e o reabre se cair (IPs das TVs em `scripts\roku-tv-monitor.config.json`). Os botões de "emergência" dessa janela são da versão antiga e não funcionam aqui — a própria Central local já faz esse papel.
