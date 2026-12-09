<!-- Versão em Markdown de https://revisao-cg.karolayne.com/sombras.html (gerada por scripts/gerar-llms.mjs) -->

Capítulo 1

# Sombras em tempo real

## Sombras duras, suaves, umbra e penumbra

Uma sombra é a região que não recebe luz direta porque um *oclusor* está no caminho. Além de realismo, ela mostra ao olho onde os objetos estão: sem sombra, um cubo apoiado no chão e um cubo flutuando parecem iguais. No traçado de raios, decide-se a sombra lançando um *raio de sombra* do ponto até a luz: se ele for obstruído, o ponto está sombreado. A resposta é binária, e o resultado são *sombras duras*, típicas de uma luz pontual. Luzes reais têm área, o que cria duas regiões: a *umbra*, onde toda a fonte está oculta, e a *penumbra*, onde só parte dela está, com a transição gradual das *sombras suaves*.

[Figura: Raio de visão saindo da câmera, atingindo uma esfera e um raio de sombra indo do ponto atingido até a luz](https://revisao-cg.karolayne.com/img/sh-raytrace.webp) [Figura: Luz de área iluminando um cubo, com a umbra escura e a penumbra em degradê nas bordas da sombra](https://revisao-cg.karolayne.com/img/sh-umbra.webp)

*O raio de sombra (esquerda) e uma luz de área, com umbra e penumbra (direita).*

Em tempo real, duas famílias dominaram: os *shadow volumes*, com sombras duras exatas mas caros na rasterização, e o *shadow mapping*, rápido, compatível com sombras suaves, mas sujeito a aliasing. Hoje quase todo jogo usa a segunda.

## Sombras planares e texturas projetivas

O caso mais simples é a sombra sobre um plano, como o chão. A *sombra por projeção* (Blinn, 1988) desenha o objeto uma segunda vez, achatado sobre o plano a partir da luz, numa cor escura. Para a luz em *l* e o plano *y* = 0, a semelhança de triângulos dá a posição projetada de um vértice *v*:

*p*_x = (*l*_y*v*_x − *l*_x*v*_y) / (*l*_y − *v*_y), *p*_z = (*l*_y*v*_z − *l*_z*v*_y) / (*l*_y − *v*_y), *p*_y = 0

Como o denominador é comum, tudo cabe numa matriz 4×4: ela calcula os numeradores e põe *l*_y − *v*_y em *w*, e a divisão perspectiva completa a conta. Por exemplo, com *l* = (2, 10, 1) e *v* = (1, 4, 3), o denominador é 6 e *p* = (2/6, 0, 26/6) ≈ (0,33; 0; 4,33).

[Figura: Diagrama da projeção de um vértice v no chão a partir da luz l, com os triângulos semelhantes](https://revisao-cg.karolayne.com/img/ap-sombra-proj.webp)

*A projeção por semelhança de triângulos.*

Há três cuidados. A sombra fica exatamente sobre o chão e disputa a profundidade com ele (*z-fighting*), então desenha-se o chão, depois a sombra com o z-buffer desligado, e por fim o resto. Se o receptor for limitado, como uma mesa, usa-se o stencil para a sombra não vazar para fora dele. E a projeção só vale com o objeto entre a luz e o plano: se a luz estiver abaixo do topo do objeto, os vértices altos são projetados através dela e surge uma sombra falsa do outro lado, a *antissombra*.

[Figura: À esquerda, luz acima do cubo e sombra correta; à direita, luz abaixo do topo do cubo e sombra projetada do lado errado](https://revisao-cg.karolayne.com/img/ap-antissombra.webp)

*Sombra correta (esquerda) e antissombra, com a luz abaixo do topo do objeto (direita).*

Para sombras planares *suaves*, Heckbert e Herf amostram a luz de área com várias luzes pontuais e tiram a média das sombras. Mas *n* luzes dão só *n* + 1 tons, então uma penumbra contínua exige centenas de passadas, e o método serve mais como referência. Haines desenha as arestas da silhueta com um gradiente e faz tudo numa passada, mas a penumbra só cresce para fora, e as umbras ficam grandes demais.

[Figura: Mesma cena de blocos com sombras suaves: à esquerda Heckbert e Herf, à direita Haines com umbras maiores](https://revisao-cg.karolayne.com/img/ap-heckbert-haines.webp)

*Heckbert e Herf com 256 passadas (esquerda) e Haines em uma passada, com umbras grandes demais (direita).*

A *textura projetiva* estende a ideia a receptores curvos: o oclusor é desenhado em preto do ponto de vista da luz e essa imagem é projetada sobre a cena, como um projetor de cinema. As limitações são três: é preciso saber quem é oclusor e quem é receptor, o receptor tem de estar mais longe da luz, e o objeto não sombreia a si mesmo. A mesma projeção serve para os *gobos* (cookies): máscaras como um círculo de lanterna ou as listras de uma persiana, multiplicadas pela luz.

## Shadow volumes

Proposto por Crow (1977) e famoso em Doom 3, o shadow volume estende as arestas da silhueta do objeto, vista da luz, até o infinito. O sólido resultante é o *volume de sombra*: tudo o que está dentro dele está na sombra.

[Figura: Pirâmide de volume de sombra partindo da luz, passando pelo modelo e cobrindo a parte sombreada da cena](https://revisao-cg.karolayne.com/img/sh-volume3d.webp) [Figura: Vista 2D de um volume de sombra com o olho, a luz e o modelo](https://revisao-cg.karolayne.com/img/sh-volume2d.webp)

*O volume de sombra em 3D e em corte.*

O teste usa o *stencil buffer*. Primeiro, a cena é renderizada só no depth buffer. Depois desenham-se os volumes, sem cor e sem profundidade: cada face frontal que passa no teste de profundidade soma 1 ao stencil, e cada face traseira subtrai 1. Stencil zero significa que o raio entrou e saiu de todos os volumes antes da superfície, que está iluminada; stencil positivo significa sombra. Por fim, a cena é desenhada com a luz só onde o stencil é zero.

[Figura: Vista lateral de dois volumes de sombra com raios do olho até os pontos A, B e C e as contagens +1 e −1](https://revisao-cg.karolayne.com/img/ap-zpass-zfail.webp)

*Em vermelho, o z-pass conta as faces antes da superfície; em azul, o z-fail conta as faces depois dela. Só o z-fail funciona com o olho dentro de um volume.*

Esse método, o *z-pass*, erra quando a câmera está dentro de um volume, porque a contagem já começa deslocada. O *z-fail* (Carmack's Reverse) conta os fragmentos que *falham* no teste de profundidade (+1 na face traseira, −1 na frontal), o que independe da posição da câmera, desde que os volumes sejam fechados com tampas. O que pesa é o custo: volumes enormes cobrem a tela várias vezes. Ajudam gerá-los no geometry shader, usar malhas simplificadas e fazer culling, mas por esse custo a técnica perdeu espaço.

## Shadow mapping

O shadow mapping (Williams, 1978) parte de uma ideia: um ponto está iluminado se ele é visível a partir da luz, e visibilidade é o que o z-buffer já calcula. O algoritmo tem duas passadas. Na **primeira**, a cena é renderizada do ponto de vista da luz, como se ela fosse uma câmera, e guarda-se numa textura só a profundidade da superfície mais próxima em cada texel: é o *shadow map*. Na **segunda**, a cena é renderizada pela câmera, e cada fragmento é levado também ao espaço da luz com a mesma matriz da primeira passada. Se a profundidade do fragmento for maior que a guardada no mapa, há algo mais perto da luz, e ele está na sombra; se for igual, ele próprio é a superfície mais próxima, e está iluminado.

[Figura: Cena com esferas e sombras](https://revisao-cg.karolayne.com/img/sh-vis-cena.webp) [Figura: Cena vista do ponto de vista da luz](https://revisao-cg.karolayne.com/img/sh-vis-luz.webp) [Figura: Buffer de profundidade visto da luz, em tons de cinza](https://revisao-cg.karolayne.com/img/sh-vis-prof.webp) [Figura: Mapa de profundidade projetado sobre a vista da câmera](https://revisao-cg.karolayne.com/img/sh-vis-proj.webp) [Figura: Comparação: regiões verdes onde as profundidades coincidem](https://revisao-cg.karolayne.com/img/sh-vis-verde.webp) [Figura: Mesma cena sem sombras](https://revisao-cg.karolayne.com/img/sh-vis-semsombra.webp)

*Cena final; vista da luz; o shadow map (profundidade vista da luz); o mapa projetado na câmera; a comparação (verde = iluminado); a cena sem sombras.*

A consulta funciona assim: *p* = *P*_L*V*_L*M**v* é a posição no espaço de recorte da luz. Depois da divisão por *w*, ela fica em [−1, 1], e a *bias matrix* a leva para [0, 1]:

*s* = 0,5 · (*p*.xyz / *p*.w) + 0,5

Aqui *s*.xy é onde ler o mapa e *s*.z é a profundidade do fragmento; o ponto está iluminado se *s*.z ≤ mapa(*s*.xy). No exemplo da aula (`cubeshadow.html`), o mapa é uma textura de 1024² renderizada num framebuffer, a primeira passada escreve `gl_FragCoord.z` como cor, e a comparação usa uma tolerância de 0,005 (o bias). Como a profundidade cabe em 8 bits, só há 256 níveis, e por isso a tolerância precisa ser maior que 1/256.

[Figura: Frustum da luz envolvendo um objeto](https://revisao-cg.karolayne.com/img/sh-frustum.webp) [Figura: Shadow map em tons de cinza, com as silhuetas dos objetos](https://revisao-cg.karolayne.com/img/sh-depthmap.webp)

*O frustum da luz e o shadow map resultante.*

## Tipos de luz

A projeção da primeira passada depende da luz. A *direcional* (o sol) tem raios paralelos e usa projeção ortográfica, com um frustum em forma de caixa. O *spot* usa projeção perspectiva, como uma câmera. A *pontual* ilumina em todas as direções e precisa de seis mapas de 90°, um por face de um cube map. Como cada luz exige renderizar a cena de novo (ou seis vezes), costuma-se ter uma só luz com sombra, o sol.

## Aliasing projetivo, acne e bias

Cada texel do mapa guarda uma profundidade, mas cobre uma área da superfície. Numa superfície inclinada em relação à luz, parte dessa área fica um pouco mais longe da luz que a amostra, e a superfície sombreia a si mesma em listras: é o *shadow acne* (nos slides, *z-fighting*). O problema piora quando a superfície é quase paralela aos raios da luz, o *aliasing projetivo*.

[Figura: Cena com dois cubos e chão com sombras corretas](https://revisao-cg.karolayne.com/img/sh-acne1.webp) [Figura: Mesma cena com faixas de acne listrando o chão e os cubos](https://revisao-cg.karolayne.com/img/sh-acne2.webp)

*Sombras corretas (esquerda) e shadow acne (direita).*

[Figura: Diagrama: texels do shadow map projetados sobre uma esfera, com degraus que entram e saem da superfície](https://revisao-cg.karolayne.com/img/sh-acne-circ.webp)

*Cada texel vira um "degrau" na superfície; o que fica abaixo do degrau é declarado sombra.*

A correção é o *depth bias*: empurrar a profundidade um pouco para que a superfície vença a comparação consigo mesma. Com bias de menos, o acne continua. Com bias demais, a sombra se descola do objeto e a luz vaza por baixo (*peter panning*). O ideal é um bias proporcional à inclinação, pequeno quando a superfície encara a luz e grande quando ela é rasante, que é o que o `glPolygonOffset` faz.

[Figura: Comparação entre bias pequeno demais (acne) e bias grande demais (sombra descolada, luz vazando)](https://revisao-cg.karolayne.com/img/sh-bias-extremos.webp)

*Bias de menos: acne. Bias demais: a sombra se descola e a luz vaza.*

Também ajudam um depth buffer com mais bits (24 ou 32), near e far da luz bem justos à cena, mais resolução e profundidade linear.

## Resolução e aliasing perspectivo

Mapas pequenos dão sombras em blocos; mapas grandes gastam memória. E num mundo aberto, uma textura só não cobre tudo com detalhe.

[Figura: Sombra de árvore com mapa 2048x2048, nítida](https://revisao-cg.karolayne.com/img/sh-res2048.webp) [Figura: Sombra de árvore com mapa 1024x1024](https://revisao-cg.karolayne.com/img/sh-res1024.webp) [Figura: Sombra de árvore com mapa 512x512, em blocos](https://revisao-cg.karolayne.com/img/sh-res512.webp)

*A mesma sombra com mapas de 2048², 1024² e 512².*

No *aliasing perspectivo*, perto da câmera um texel do mapa cobre muitos pixels e a sombra fica em blocos, enquanto longe sobram texels. O que se quer é mais detalhe perto do olho. Há duas famílias de soluções. As de *deformação* (warping) mudam a projeção do mapa para concentrar texels perto do olho: o PSM aplica a perspectiva da câmera, mas lida mal com oclusores atrás do observador; o LiSPSM aplica a perspectiva no espaço da luz e é mais estável; o LogPSM é o ótimo teórico, mas exige rasterização logarítmica, que as GPUs não têm. As de *particionamento* são o *Cascaded Shadow Map* (CSM): o frustum da câmera é dividido em fatias de profundidade, cada uma com o seu mapa do mesmo tamanho, e as fatias próximas, menores, ganham mais densidade. As divisões podem ser fixas (uniformes, logarítmicas ou um meio-termo) ou dinâmicas, como no SDSM, que se ajusta às profundidades visíveis.

[Figura: Cena com cascatas coloridas por distância](https://revisao-cg.karolayne.com/img/sh-csm.webp) [Figura: Frustum da câmera dividido em partes ao longo da profundidade](https://revisao-cg.karolayne.com/img/sh-csm-split.webp)

*Cascaded shadow maps: cada cor é uma cascata com o seu mapa.*

## Suavização: filtragem linear, PCF e VSM

A *filtragem linear* do mapa interpola profundidades de 2×2 texels. É trivial, mas errada: interpolar profundidades e depois comparar não equivale a comparar e depois interpolar.

O *Percentage Closer Filtering* (PCF) faz a ordem certa: compara o fragmento com vários texels vizinhos (cada comparação dá 0 ou 1) e tira a média, que vira a intensidade da sombra. Uma grade fixa de amostras deixa um padrão visível; amostrar num disco de Poisson girado aleatoriamente por pixel troca o padrão por ruído fino. O exemplo da aula usa 4 amostras rotacionadas, cada uma valendo 0,25. O ponto fraco é que o custo cresce com o tamanho da penumbra.

[Figura: Grade 4x4 de resultados de comparação 0 e 1, com a região de amostragem destacada](https://revisao-cg.karolayne.com/img/sh-pcf-grid.webp) [Figura: Sombra com PCF de 12 amostras em disco rotacionado aleatoriamente](https://revisao-cg.karolayne.com/img/sh-pcf-rand.webp)

*No PCF, a média dos 0 e 1 vira a intensidade (esquerda); com amostras rotacionadas, o padrão vira ruído (direita).*

O *Variance Shadow Map* (VSM) guarda dois momentos por texel, *M*_1 = *z* e *M*_2 = *z*². Médias de momentos fazem sentido, então o mapa pode ser desfocado e filtrado como uma textura comum (gaussiano, mipmap). Numa única leitura, a variância é σ² = *M*_2 − *M*_1². Para um fragmento com *t* > *M*_1, a desigualdade de Chebyshev dá a fração iluminada:

*p*_max(*t*) = σ² / (σ² + (*t* − *M*_1)²)

Assim, penumbras grandes saem baratas. O problema é o *light bleeding*: quando dois oclusores a profundidades muito diferentes caem na mesma região, a variância infla e aparece luz dentro da sombra.

[Figura: Comparação entre shadow map comum, PCF bilinear e variance shadow map](https://revisao-cg.karolayne.com/img/sh-vsm-comp.webp) [Figura: Bule projetando sombra com light bleeding na borda](https://revisao-cg.karolayne.com/img/sh-bleeding.webp)

*Shadow map, PCF e VSM (esquerda); light bleeding no VSM (direita).*

> **Prova 2 de 2025 ([ver a prova resolvida](https://revisao-cg.karolayne.com/prova2-2025.html#q3))**
>
> A questão 3 pede uma sombra suave sem o custo do PCF: o VSM, com os momentos, Chebyshev, o light bleeding e as suas soluções.

## Penumbra variável (PCSS) e ESM

PCF e VSM têm penumbra de largura fixa, mas na realidade a sombra é nítida onde o objeto toca o chão e fica mais suave à medida que o oclusor se afasta. O *PCSS* resolve isso em três passos. Primeiro, busca os oclusores ao redor do ponto no mapa e tira a média das suas profundidades, *d*_o. Depois, estima a penumbra por semelhança de triângulos, com *d*_r a profundidade do receptor. Por fim, aplica um PCF com essa largura:

*w*_penumbra = *w*_light (*d*_r − *d*_o) / *d*_o

Com uma luz de 0,5 m e o receptor a 10 m, um oclusor a 9,9 m dá cerca de 0,005 m de penumbra (sombra dura), e um a 2 m dá 2 m (sombra muito suave). Os pontos fracos são o custo da busca e a falha com dois oclusores a distâncias muito diferentes. Um truque é guardar mipmaps de profundidade mínima e máxima: se o receptor estiver além do máximo, o ponto está na sombra; se estiver aquém do mínimo, está iluminado; só no meio é preciso amostrar.

[Figura: Três imagens de uma cena com bule: sombra dura com PCF, sombra suave de largura constante e PCSS](https://revisao-cg.karolayne.com/img/ap-pcss.webp)

*Sombra dura, suave de largura constante e PCSS, nítida no contato.*

Contra o light bleeding do VSM há duas saídas. Um exemplo mostra a causa: metade dos oclusores em 0,2 e metade em 0,6, com o receptor em 0,62, dão σ² = 0,04 e *p*_max ≈ 0,45, ou seja, 45% de luz onde deveria haver zero. A primeira saída é o *remapeamento com limiar*, *p*′ = clamp((*p*_max − ρ)/(1 − ρ), 0, 1), que zera os vazamentos, mas estreita as penumbras. A segunda é aproximar o degrau da comparação por uma função suave. Os *Convolution Shadow Maps* usam uma série de Fourier, que precisa de muitos termos e oscila (ringing). Os *Exponential Shadow Maps* (ESM) guardam e^*cz*, com *c* grande: vazam menos e ocupam pouco, mas podem estourar o ponto flutuante. O ESM foi o que mais pegou.

[Figura: Bule com sombra VSM; um oclusor extra faz a luz vazar dentro da sombra do bule](https://revisao-cg.karolayne.com/img/ap-bleeding.webp)

*Light bleeding: um segundo oclusor faz aparecer luz dentro da sombra do bule.*

## O que a indústria usa: problemas e soluções

Na prática: shadow mapping em vez de volumes; cascatas contra o aliasing perspectivo; PCF para bordas suaves e VSM ou ESM para sombras muito suaves. A tabela resume os artefatos. Diante de uma imagem na prova, identifique o problema, a causa e a correção.

| Problema | Causa | Soluções |
| --- | --- | --- |
| Shadow acne | Uma amostra representando a área do texel; precisão | Bias constante + por inclinação; normal offset |
| Peter panning | Bias grande demais | Reduzir o bias; objetos com espessura |
| Aliasing projetivo | Superfície quase paralela à luz | Mais resolução; PCF; bias por inclinação |
| Aliasing perspectivo | Texels grandes perto do olho | Warping (PSM, LiSPSM); cascatas |
| Precisão de profundidade | Profundidade não linear; near/far frouxos | 24/32 bits; near/far justos; profundidade linear |
| Shimmering | Amostras da luz mudando a cada quadro | Encaixar o frustum na grade de texels |
| Bordas serrilhadas | Teste binário | PCF, VSM, ESM |
| Penumbra de largura fixa | Filtro de tamanho constante | PCSS |
| Light bleeding | Vários oclusores na região filtrada (VSM) | Limiar com remapeamento; ESM |
| Antissombra | Luz abaixo do topo do objeto (projeção planar) | Recortar pelo frustum da luz; shadow map |
| Câmera dentro do volume | Contagem z-pass deslocada | z-fail com tampas |

## Questão de prova: a lanterna

> **Prova 2 de 2024 ([ver a prova resolvida](https://revisao-cg.karolayne.com/prova2-2024.html#q2)), questão 2**
>
> A região iluminada de uma cena com shadow map termina numa reta. Explique por quê e como transformá-la no contorno circular de uma lanterna.

A região iluminada é a parte da cena dentro do frustum da luz, e o shadow map é uma textura retangular. Os planos laterais do frustum cortam o chão em retas; fora delas, *s*.xy sai de [0, 1] e não há profundidade, então a borda entre claro e escuro é reta. Para a lanterna, multiplica-se a luz por uma máscara circular no espaço da luz: uma textura preta com um círculo branco de borda gaussiana (um cookie), lida nas mesmas coordenadas *s*.xy do shadow map, ou calculada pela distância de *s*.xy ao centro. A máscara afeta só a parte difusa e a especular; a ambiente continua valendo na cena toda.
