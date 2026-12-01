# Player Roku — Central local

Este aplicativo consulta a Central local deste PC (`/api/state`) e envia o sinal de vida (`/api/tv-status`).

Os endereços ficam em `components/MainScene.brs` como `__CENTRAL_URL__` e `__CENTRAL_URL_RESERVA__`.
Não edite à mão: rode `npm run roku:package` na pasta principal do projeto, que troca os marcadores
pelo IP deste PC e cria o ZIP em `dist\`. Instale o ZIP pela página de desenvolvedor da TV (`http://IP-DA-TV`).
