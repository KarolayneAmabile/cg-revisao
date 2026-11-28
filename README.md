# Revisão de Computação Gráfica (Prova 2)

Site de estudo para a segunda prova de Computação Gráfica: **teoria** em texto corrido, com as figuras dos slides, e **flash cards** com repetição espaçada no modelo do Anki. Feito para o celular (Android e iPhone), com tema claro e escuro. Também pode ser adicionado à tela inicial.

Endereço: <https://revisao-cg.karolayne.com>

## O que tem

- **Teoria**, em quatro capítulos: sombras em tempo real (shadow volumes, shadow mapping, bias, cascatas, PCF, VSM), modelagem geométrica (voxels, octrees, BSP, malhas, LOD, CSG, B-rep, winged-edge), formatos e glTF (esquema e content pipeline), e animação (keyframes, hierarquias, skinning, quatérnios, SLERP, animação baseada em tempo). As questões da Prova 2 de 2024 aparecem nos capítulos e numa seção própria de **provas**, com a resolução comentada de cada questão (`site/prova2-2024.html`; para acrescentar outra prova, crie uma página no mesmo formato e um cartão em `site/provas.html`).
- **Cartões**: 110 perguntas conceituais (31 de sombras, 34 de modelagem, 19 de glTF, 26 de animação), que podem ser filtradas por assunto. O agendamento é o SM-2 do Anki, com os valores padrão dele: etapas de 1 e 10 min, intervalo de formatura de 1 dia, 4 dias no Fácil, facilidade inicial de 250% (mínimo de 130%), Difícil multiplica o intervalo por 1,2, bônus de 1,3 no Fácil, e Errei tira 20 pontos de facilidade e manda o cartão reaprender. O dia de estudo vira às 4h.
- **Conta só por e-mail**, sem senha. O servidor guarda apenas o progresso dos cartões, num arquivo JSON cujo nome é o SHA-256 do e-mail. Nem o e-mail fica gravado. O progresso fica também no aparelho (localStorage), então dá para estudar sem internet: ele é enviado quando a conexão voltar. Entre aparelhos, vale para cada cartão a resposta mais recente.

> Como não há senha, quem souber o seu e-mail consegue ver e alterar o seu progresso. Foi uma escolha: o site guarda só o progresso nos cartões, nada mais.

## Rodar localmente

Requer Node 22 (sem dependências):

```bash
npm start          # http://localhost:8137, progresso em ./data
npm test           # agendador, mescla do progresso e API
```

## Estrutura

```
site/              páginas estáticas (HTML, CSS e JS puro, sem build)
  *.html           início, teoria (4 capítulos), cartões e provas resolvidas
  js/cards.js      o baralho (ids estáveis: renomear um id perde o progresso dele)
  js/srs.js        agendador (SM-2 do Anki) e montagem da fila
  js/progress.js   formato do progresso e regra de mescla (também usado pelo servidor)
  js/store.js      e-mail, cópia local e sincronização
  img/             figuras extraídas dos slides (webp)
server/server.js   serve site/ e a API /api/progress (GET e PUT) e /api/health
deploy/            compose e update.sh da VPS, bloco do Caddyfile do calico
```

## Deploy

É o mesmo caminho do cubing (cg-webxr-cubing-picking). A cada push na `main`, o GitHub Actions gera a imagem, publica no GHCR e, via AWS SSM, roda `deploy/update.sh` na VPS do calico, em `/home/ubuntu/revisao-cg`. O contêiner não abre porta nenhuma: ele entra só na rede `calico_web`, com o apelido `revisao`, e o Caddy do calico cuida do HTTPS. O progresso fica no volume `revisao-data`.

Antes do primeiro deploy:

1. **DNS**: criar `revisao-cg.karolayne.com` apontando para a VPS, como os outros subdomínios.
2. **Caddy do calico**: acrescentar ao `deploy/Caddyfile` do calico o bloco de [`deploy/Caddyfile.calico`](deploy/Caddyfile.calico) e recarregar o Caddy.
3. **AWS**: criar o papel `revisao-cg-github-deploy`, com a mesma política do `cubing-github-deploy` (só `AWS-RunShellScript` na instância da VPS) e confiança OIDC restrita a este repositório. Se o nome ou a conta forem outros, ajustar `AWS_DEPLOY_ROLE` em [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml).

O material da disciplina (`material-teorico/`, `prova-1/`, `prova-2/`, `cg/`) foi usado para escrever o conteúdo, mas fica fora do Git e da imagem (`.gitignore` e `.dockerignore`).
