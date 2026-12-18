# Caô! • Duas verdades e uma mentira

Jogo em português para 2 a 50 pessoas, com cadastro antecipado, votação sincronizada e telão para compartilhar no Meet. O organizador pode disputar todos os prêmios.

## Teste em poucos minutos

Com Node.js 24 ou superior, sem instalar dependências:

```bash
git clone https://github.com/robsonfaveri/game-two-truths-and-a-lie.git
cd game-two-truths-and-a-lie
npm test
npm start
```

1. Abra http://localhost:3000 no navegador. Clique em **Criar sala**, escolha o tempo por rodada e confirme.
2. Clique em **Também quero jogar**. Informe seu nome, duas verdades e uma mentira. Para corrigir, substitua as três frases antes do início.
3. Copie o convite e cole em outro perfil de navegador ou em uma janela anônima para simular uma segunda pessoa. Uma segunda aba normal compartilha a mesma identidade.
4. Abra o **telão** na sala do organizador. Compartilhe apenas essa aba. O telão mostra as alternativas e a contagem, sem destacar seu palpite.
5. Inicie quando todos estiverem prontos. Cada rodada começa com a leitura das três frases, sem cronômetro e com os palpites bloqueados. Quando o autor terminar de ler, clique em **Iniciar votação** na aba do organizador. Só então começa o tempo escolhido. Isso também vale quando você for o autor. O primeiro voto é definitivo.
6. Quando todos os demais votarem ou o cronômetro zerar, o jogo revela a resposta e a distribuição dos votos. Converse sobre as histórias e clique em **Próxima rodada**. No fim, clique em **Ver pódio**.

## Para jogar de casa

O convite de localhost só funciona no computador que está rodando o servidor. Para o time remoto, publique o projeto em um servidor Node ou Docker com HTTPS e endereço estável, de preferência atrás do acesso corporativo. GitHub Pages não executa o servidor. Abra a URL definitiva **antes de criar a sala** e distribua o link de **Copiar convite**. Não compartilhe histórias, arquivos do banco ou chaves no repositório.

```bash
docker build -t cao .
docker run -d --name cao --restart unless-stopped -p 127.0.0.1:3000:3000 -v cao-data:/app/data cao
```

Nesse exemplo, aponte o proxy HTTPS da máquina para 127.0.0.1:3000 na raiz do domínio. Se a hospedagem gerencia containers, selecione o Dockerfile, monte um volume persistente gravável pelo usuário node em /app/data e use uma única instância. Sem Docker, configure PORT (padrão 3000) e DATA_DIR (padrão ./data) e execute npm start. Evite discos temporários e serviços que dormem durante a votação.

## Dicas para a dinâmica

- Para 14 pessoas, reserve cerca de 25 a 30 minutos com votação de 60 segundos e mais um minuto de conversa por pessoa. Dá para escolher 30, 45, 60 ou 90 segundos.
- Cada pessoa volta com o mesmo navegador, perfil, dispositivo e endereço. A chave fica no armazenamento local. Não limpe os dados nem use modo anônimo para a partida real. O organizador também precisa da chave original. Não há recuperação de acesso por nome.
- Na espera, o organizador vê apenas nomes e status. Pode remover ausentes antes de começar. Se alguém perdeu o dispositivo, remova o cadastro antigo e peça que entre novamente. Depois do início não entram novos jogadores. Se alguém cair, a rodada termina pelo tempo e a pessoa pode voltar.
- A sala expira 30 dias após a criação. O organizador pode excluir os dados antes disso. O servidor limpa salas expiradas ao iniciar e a cada hora.

## Pontos e prêmios

**Total = acertos + pessoas enganadas.**

Cada mentira que você descobrir vale 1 ponto. Na sua rodada, cada colega que errar o palpite dá 1 ponto a você. Quem não votar não pontua nem dá ponto ao autor. Não há bônus ou descontos.

Exemplo com 14 jogadores: 10 acertos e 10 pessoas enganadas somam 20 pontos. O máximo é 26 pontos (13 + 13). O placar mostra as três colunas durante a partida e atualiza os totais a cada revelação.

| Prêmio | Critério |
| --- | --- |
| Campeão da dinâmica | Maior total de pontos |
| Sherlock Holmes | Mais acertos |
| Mestre da Ilusão | Mais pessoas enganadas |
| Coração Puro | Mais palpites errados |

Abstenções não somam pontos nem contam como erros. Um prêmio pode ter vários vencedores em caso de empate. Uma pessoa pode ganhar várias categorias. Quando todos ficam com zero na categoria, ela fica sem vencedor. Partidas iniciadas antes do registro de erros não concorrem a Coração Puro.

## Funcionamento e privacidade

O cliente consulta a sala a cada segundo. Ao iniciar uma partida, o servidor sorteia a ordem dos participantes e das duas verdades. Distribui a mentira entre A, B e C com diferença máxima de uma ocorrência por letra, sem três posições iguais seguidas. Todos veem a mesma ordem da leitura até a revelação, inclusive ao reconectar. O servidor sorteia com node:crypto, valida identidade e votos, controla o prazo e calcula a pontuação. O resultado é consolidado na primeira consulta ou ação após o prazo, mesmo se os navegadores tiverem fechado. O SQLite persiste o estado entre reinícios. Os testes usam dados fictícios e incluem 14 sessões HTTP, reinício e votação concorrente.

O código da sala dá acesso ao jogo como espectador e ao cadastro enquanto aberto. Use só com grupos de confiança. Não há verificação de identidade corporativa. O servidor não envia aos jogadores nem ao organizador as frases futuras, o gabarito antes da revelação ou os votos de outras pessoas. O telão oculta os controles, mas compartilha o armazenamento do perfil se estiver no mesmo navegador. O banco contém histórias, chaves e votos em texto claro. Quem administra o servidor ou seus backups tem acesso técnico a eles. Restrinja esse acesso. Não use dados sensíveis.
