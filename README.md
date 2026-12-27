# IG Newtab

Extensão de navegador que abre os posts curtidos do Instagram em outra aba, sem perder o lugar na lista, e coloca uma barra de progresso nos vídeos. Gratuita e de código aberto. Desenvolvida por **La.BUILD**.

![Vídeo com a barra de progresso e o tempo 0:31 de 1:15](docs/screenshots/01-barra-de-progresso.png)

*Imagens feitas em páginas de demonstração, com conteúdo fictício.*

## Por que existe

Veio da vontade de abrir vídeos em outras janelas sem ter que ficar atualizando a página original e perdendo o fio da meada.

## O que ela faz

**Na lista de curtidas** (Sua atividade → Curtidas):

| Ação | Resultado |
| --- | --- |
| Clique do meio (botão de rolagem) | abre o post em outra aba, em segundo plano |
| Ctrl + clique | igual ao clique do meio |
| Ctrl + Shift + clique | abre o post em outra aba e vai para ela |

**Em todo o Instagram:** barra de progresso nos vídeos. Passe o mouse para ver o tempo; clique ou arraste para avançar e voltar.

![Lista de curtidas em miniaturas](docs/screenshots/02-curtidas.png)

## Instalação

Funciona no Chrome, Edge, Brave e Opera atualizados. Não está nas lojas de extensões: a instalação é manual.

1. Nesta página, clique em **Code → Download ZIP** e extraia em uma pasta que você não vá apagar.
2. Abra `chrome://extensions` (no Edge, `edge://extensions`) e ligue o **Modo do desenvolvedor**.
3. Clique em **Carregar sem compactação** (no Edge, **Carregar sem pacote**) e escolha a pasta `extensao`.
4. Recarregue as abas que já estavam abertas.

**Atualizar:** substitua os arquivos da pasta e clique em recarregar na página de extensões.

Na página de extensões, ela aparece como **Instagram: curtidos em nova aba + barra de progresso**.

## Ajuste opcional

Para pausar os vídeos das abas em segundo plano, troque `PAUSE_IN_BACKGROUND` para `true` em `extensao/main.js` e recarregue a extensão.

## Privacidade

Não coleta, não guarda e não envia nada. Para descobrir o link de cada miniatura, lê no próprio navegador a resposta que o Instagram já mandou para a lista de curtidas. Só roda em `www.instagram.com`.

## Limitações

- A abertura em outra aba só vale na área "Sua atividade".
- Depende do formato interno do Instagram: se ele mudar, a extensão pode parar de achar os links.

## In English

IG Newtab is a browser extension that opens your liked Instagram posts in a new tab (middle click or Ctrl + click), so you keep your place in the list. It also adds a seekable progress bar to videos.

## Contribuir

Problemas e ideias são bem-vindos nas issues. Não inclua dados pessoais nem conteúdo de outras pessoas em textos e capturas. Contribuições são aceitas sob a mesma licença.

## Licença

Copyright © 2026 La.BUILD. Software livre sob a [GNU GPL v3.0 apenas](LICENSE) (`GPL-3.0-only`), sem qualquer garantia. Projeto independente, sem vínculo com o Instagram nem com a Meta.
