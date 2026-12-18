# Caô! • Duas verdades e uma mentira

Jogo em português para 2 a 50 pessoas, com cadastro antecipado, votação sincronizada e telão para compartilhar no Meet. O organizador pode disputar todos os prêmios.

## Jogar online

[Jogar no GitHub Pages](https://robsonfaveri.github.io/game-two-truths-and-a-lie/)

Crie uma sala, use **Copiar convite** e envie o link ao grupo. Para voltar à partida, abra o mesmo convite no navegador e no dispositivo usados no cadastro.

## Como jogar

1. Clique em **Criar sala**, escolha o tempo por rodada e confirme.
2. Clique em **Também quero jogar**. Informe seu nome, duas verdades e uma mentira. Para corrigir, substitua as três frases antes do início.
3. Envie o convite ao grupo. O botão **Iniciar partida** fica disponível quando há pelo menos dois jogadores e todos enviaram as três frases. O organizador conta como jogador se também participar.
4. Abra o **telão** na sala do organizador. Compartilhe apenas essa aba. O telão mostra as alternativas e a contagem, sem destacar seu palpite.
5. Clique em **Iniciar partida**. Cada rodada começa com a leitura das três frases, sem cronômetro e com os palpites bloqueados. Quando o autor terminar de ler, clique em **Iniciar votação** na aba do organizador. Só então começa o tempo escolhido. Isso também vale quando você for o autor. O primeiro voto é definitivo.
6. Quando todos os demais votarem ou o cronômetro zerar, o jogo revela a resposta e a distribuição dos votos. Converse sobre as histórias e clique em **Próxima rodada**. No fim, clique em **Ver pódio**.

## Pontos e prêmios

**Total = acertos + pessoas enganadas.**

Cada mentira que você descobrir vale 1 ponto. Na sua rodada, cada colega que errar o palpite dá 1 ponto a você. Quem não votar não pontua nem dá ponto ao autor. Não há bônus ou descontos.

Em uma partida com 14 jogadores, 10 acertos e 10 pessoas enganadas somam 20 pontos. O máximo é 26 pontos (13 + 13). O placar mostra as três colunas durante a partida e atualiza os totais a cada revelação.

| Prêmio | Critério |
| --- | --- |
| Campeão da dinâmica | Maior total de pontos |
| Sherlock Holmes | Mais acertos |
| Mestre da Ilusão | Mais pessoas enganadas |
| Coração Puro | Mais palpites errados |

Abstenções não somam pontos nem contam como erros. Um prêmio pode ter vários vencedores em caso de empate. Uma pessoa pode ganhar várias categorias. Quando todos ficam com zero na categoria, ela fica sem vencedor. Partidas iniciadas antes do registro de erros não concorrem a Coração Puro.

## Dicas para a dinâmica

- Para 14 pessoas, reserve cerca de 25 a 30 minutos com votação de 60 segundos e mais um minuto de conversa por pessoa. Dá para escolher 30, 45, 60 ou 90 segundos.
- Cada pessoa volta com o mesmo navegador, perfil, dispositivo e endereço. A chave fica no armazenamento local. Não limpe os dados nem use modo anônimo para a partida real. O organizador também precisa da chave original. Não há recuperação de acesso por nome.
- Na espera, o organizador vê apenas nomes e status. Pode remover ausentes antes de começar. Se alguém perdeu o dispositivo, remova o cadastro antigo e peça que entre novamente. Depois do início não entram novos jogadores. Se alguém cair, a rodada termina pelo tempo e a pessoa pode voltar.
- A sala expira 30 dias após a criação. O organizador pode excluir os dados antes disso. Na versão Node.js, a limpeza ocorre ao iniciar o servidor e a cada hora. Nos dois sites públicos, o servidor remove registros expirados ao criar uma nova sala.

## Funcionamento e privacidade

O cliente consulta a sala a cada segundo. Ao iniciar uma partida, o servidor sorteia a ordem dos participantes e das duas verdades. Distribui a mentira entre A, B e C com diferença máxima de uma ocorrência por letra, sem três posições iguais seguidas. Todos veem a mesma ordem da leitura até a revelação, inclusive ao reconectar. O servidor valida identidade e votos, controla o prazo e calcula a pontuação. O resultado é consolidado na primeira consulta ou ação após o prazo, mesmo se os navegadores tiverem fechado. Na versão Node.js, o SQLite mantém o estado entre reinícios. Os testes usam dados fictícios e incluem 14 sessões HTTP, reinício e votação concorrente.

O código da sala dá acesso ao jogo como espectador e ao cadastro enquanto aberto. Use só com grupos de confiança. Não há verificação de identidade corporativa. O servidor não envia aos jogadores nem ao organizador as frases futuras, o gabarito antes da revelação ou os votos de outras pessoas. O telão oculta os controles, mas compartilha o armazenamento do perfil se estiver no mesmo navegador. O banco contém histórias, chaves e votos em texto claro. Quem administra o servidor ou seus backups tem acesso técnico a eles. Restrinja esse acesso. Não use dados sensíveis.

## Executar localmente

Use Node.js 24 ou superior. O projeto dispensa a instalação de dependências externas.

```bash
git clone https://github.com/robsonfaveri/game-two-truths-and-a-lie.git
cd game-two-truths-and-a-lie
npm test
npm start
```

Abra [localhost:3000](http://localhost:3000). Para simular um segundo jogador, use outro perfil de navegador ou uma janela anônima. Duas abas comuns compartilham a mesma identidade.

## Manter as versões publicadas

- **Branch `main`** — contém o servidor Node.js, os testes e a interface em `public/`. Os comandos de execução local e Docker usam essa versão.
- **Branch [`gh-pages`](https://github.com/robsonfaveri/game-two-truths-and-a-lie/tree/gh-pages)** — contém a interface publicada pelo GitHub Pages. Ao levar mudanças de `public/` para a raiz dessa branch, preserve os caminhos relativos, o prefixo `/game-two-truths-and-a-lie/` nos convites e o endereço da API de produção (em `api.js` nesta versão).
- **Servidores** — o site original e a API do GitHub Pages são projetos independentes. Cada um usa seu próprio banco D1. Para atualizar a lógica de votação ou pontuação nos dois ambientes, publique a alteração em cada projeto separadamente.

Um commit na `main` não atualiza automaticamente os dois sites. Após publicar, teste a criação de sala, o convite e o telão em cada endereço. Um convite do GitHub Pages deve abrir no GitHub Pages.

## Hospedar uma instância própria

Para jogar remotamente em uma instalação própria, use um servidor com HTTPS e endereço estável. O convite de localhost só funciona no computador que executa o servidor. Mantenha histórias, arquivos do banco e chaves fora do repositório.

```bash
docker build -t cao .
docker run -d --name cao --restart unless-stopped -p 127.0.0.1:3000:3000 -v cao-data:/app/data cao
```

Nesse exemplo, aponte o proxy HTTPS da máquina para 127.0.0.1:3000 na raiz do domínio. Se a hospedagem gerencia containers, selecione o Dockerfile, monte um volume persistente gravável pelo usuário node em /app/data e use uma única instância. Sem Docker, configure PORT (padrão 3000) e DATA_DIR (padrão ./data) e execute npm start. Evite discos temporários e serviços que dormem durante a votação.

## Organização do código

- `server.js` conecta o servidor HTTP, o serviço de salas e o SQLite.
- `src/http.js` valida a requisição e envia a resposta. `src/assets.js` lista os arquivos públicos permitidos. Registre ali cada módulo novo da interface.
- `src/rooms.js` coordena criação, expiração, ações e salvamento das salas. `src/sqlite.js` concentra as consultas ao banco.
- `game.js` contém as regras da partida e define o que cada pessoa pode ver.
- `public/app.js` controla eventos, sessão e atualização da tela. `public/api.js` envia as ações. `public/views/` gera o HTML por fase da partida.

Para testar, execute `npm test` com Node.js 24 ou superior. A interface usa módulos ES nativos. Ao preparar uma publicação futura no GitHub Pages, inclua também os módulos de `views/` e ajuste a URL da API em `api.js`.
