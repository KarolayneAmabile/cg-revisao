<!-- Versão em Markdown de https://revisao-cg.karolayne.com/imagens.html (gerada por scripts/gerar-llms.mjs) -->

Revisão rápida

# Imagem × problema

As figuras dos slides que mostram um problema e a sua solução, ou que comparam técnicas. Olhe a imagem, responda de cabeça e abra a resposta.

## Sombras

[Figura: Cubo iluminado por uma luz de área, com umbra e penumbra marcadas](https://revisao-cg.karolayne.com/img/sh-umbra.webp)

Sombra dura × sombra suave: de onde vem a penumbra?

**Resposta:**

Luz pontual gera só **umbra**, a sombra dura. Uma luz de área gera, além dela, a **penumbra**, a região onde só parte da luz fica escondida. A penumbra cresce com o tamanho da luz e com a distância entre o oclusor e o receptor.

[Figura: Vista lateral de um volume de sombra com raios do olho](https://revisao-cg.karolayne.com/img/sh-volume2d.webp)

Shadow volume: como a contagem decide a sombra? E se o olho estiver dentro do volume?

**Resposta:**

No **z-pass**, conta-se, no stencil, +1 para cada face frontal do volume e −1 para cada face traseira entre o olho e o ponto. Se o resultado for diferente de 0, o ponto está na sombra. Com o olho dentro do volume, a contagem já começa errada. A solução é o **z-fail** (Carmack's reverse), que conta as faces *atrás* do ponto (as que falham no teste de profundidade), com os volumes fechados por tampas. O custo do método varia com a cena (muito fill rate).

[Figura: Cena de esferas em que as áreas verdes coincidem com o shadow map](https://revisao-cg.karolayne.com/img/sh-vis-verde.webp)

O que significam as áreas verdes e as não verdes?

**Resposta:**

Verde é onde a distância do ponto até a luz é igual à profundidade guardada no shadow map, ou seja, o ponto é o mais próximo da luz e está **iluminado**. Onde não é verde, há algo mais perto da luz, e o ponto está **na sombra**.

[Figura: Cubos com listras de autossombreamento](https://revisao-cg.karolayne.com/img/sh-acne1.webp) [Figura: Chão e cubos com listras finas por toda parte](https://revisao-cg.karolayne.com/img/sh-acne2.webp)

De onde vêm essas listras e como tirar?

**Resposta:**

É **shadow acne** (autossombreamento, aliasing projetivo). Cada texel guarda uma única profundidade, então, numa superfície inclinada em relação à luz, parte dos pixels fica "atrás" da sua própria profundidade e se sombreia. O pior caso é a superfície quase paralela aos raios da luz. A solução é o **depth bias** (constante + proporcional à inclinação, o slope-scale), e também ajudam mais precisão de profundidade, near/far justos e renderizar só as faces traseiras.

[Figura: Elefante com sombra em duas configurações de bias](https://revisao-cg.karolayne.com/img/sh-bias-extremos.webp)

À esquerda e à direita, o bias está errado de formas opostas. Quais?

**Resposta:**

**Pouco bias**: acne (z-fighting) sobre a superfície. **Muito bias**: a sombra se descola do objeto e a luz vaza na base (light leaking, "Peter Panning"). A solução é o bias pela inclinação (slope-scale, `glPolygonOffset`), que dá pouco bias onde a superfície encara a luz e mais onde ela está inclinada.

[Figura: Sombra de árvore em blocos](https://revisao-cg.karolayne.com/img/sh-res512.webp) [Figura: Sombra de árvore média](https://revisao-cg.karolayne.com/img/sh-res1024.webp) [Figura: Sombra de árvore nítida](https://revisao-cg.karolayne.com/img/sh-res2048.webp)

O que muda entre as três, e qual o preço?

**Resposta:**

A **resolução do shadow map** (512, 1024, 2048). Mais resolução tira os blocos, mas custa memória e fill rate, e ainda assim não resolve o aliasing perspectivo perto da câmera.

[Figura: Luz de cima, árvores e câmera: sombra okay longe e aliased perto](https://revisao-cg.karolayne.com/img/sh-persp.webp)

Por que a sombra fica boa longe da câmera e em blocos perto dela?

**Resposta:**

É o **aliasing perspectivo**. Os texels do shadow map têm o mesmo tamanho no mundo todo, mas, perto da câmera, um texel cobre muitos pixels da tela. A solução é pôr mais texels perto do olho: **warping** (PSM, LiSPSM, LogPSM) ou **cascatas** (CSM).

[Figura: Mesma cena com sombra em blocos, sombra melhor e sombra lisa](https://revisao-cg.karolayne.com/img/sh-logpsm.webp)

Mesma cena com shadow map padrão, LiSPSM e LogPSM. O que cada uma faz?

**Resposta:**

**Padrão**: blocos grandes perto da câmera. **LiSPSM**: aplica uma perspectiva no espaço da luz antes de renderizar o shadow map, dando mais resolução perto do olho; melhora, mas ainda serrilha. **LogPSM**: perspectiva + transformação logarítmica, com erro quase constante em toda a distância. É o melhor resultado, mas exige rasterização logarítmica, que o hardware não tem.

[Figura: Frustum dividido em partes com amostragem colorida](https://revisao-cg.karolayne.com/img/sh-csm-split.webp) [Figura: Cena colorida por cascata](https://revisao-cg.karolayne.com/img/sh-csm.webp)

Cascaded Shadow Maps: o que as cores mostram?

**Resposta:**

O frustum da câmera é dividido em fatias pela profundidade, e cada fatia (cor) tem o seu próprio shadow map. As fatias perto do olho são pequenas e as distantes são grandes, então a densidade de texels é alta perto e baixa longe. É a técnica mais usada em jogos para luz direcional (sol). O custo é renderizar vários mapas, e a transição entre cascatas pode aparecer.

[Figura: Rua colorida por cascata com partições fixas e com partições ajustadas](https://revisao-cg.karolayne.com/img/sh-sdsm.webp)

CSM padrão × Sample Distribution Shadow Maps: qual a diferença?

**Resposta:**

No CSM padrão, as partições são fixas (escolhidas para vistas típicas). No **SDSM**, elas são calculadas a cada quadro a partir das profundidades realmente visíveis, então nenhuma cascata é gasta com espaço vazio e a resolução fica onde há geometria.

[Figura: Sombra de árvore sem filtragem](https://revisao-cg.karolayne.com/img/sh-res1024.webp) [Figura: Sombra de árvore com filtragem linear](https://revisao-cg.karolayne.com/img/sh-linear.webp)

Sem e com filtragem linear no shadow map: o que melhora?

**Resposta:**

Com filtragem linear, o hardware compara as 4 amostras vizinhas e interpola os resultados, o que suaviza os degraus da borda. Não é uma penumbra de verdade, só uma borda menos serrilhada. Para sombras suaves, usa-se PCF.

[Figura: Sombra com PCF 4x4](https://revisao-cg.karolayne.com/img/sh-pcf16.webp) [Figura: Sombra com PCF de 12 amostras aleatórias](https://revisao-cg.karolayne.com/img/sh-pcf-rand.webp)

PCF 4×4 em grade × 12 amostras aleatórias: qual a diferença?

**Resposta:**

O **PCF** faz o teste de profundidade em várias amostras vizinhas e tira a média dos resultados (0 ou 1), obtendo uma fração de luz. Em grade regular, aparecem faixas (padrão repetido). Com deslocamentos aleatórios (disco de Poisson), o padrão vira ruído, que o olho aceita melhor, com menos amostras. O custo cresce com o número de amostras e com o tamanho da penumbra.

[Figura: Mesma cena com shadow map, PCF bilinear e VSM](https://revisao-cg.karolayne.com/img/sh-vsm-comp.webp)

Shadow map × PCF bilinear × VSM: qual a diferença?

**Resposta:**

O **shadow map** puro é duro e serrilhado. O **PCF** suaviza, mas precisa de muitas amostras por pixel para uma penumbra larga. O **VSM** guarda a profundidade e o quadrado dela, que podem ser desfocados como qualquer textura, e usa a desigualdade de Chebyshev para estimar, pela média e pela variância, quanta luz chega ao ponto. A penumbra é larga e o custo é constante, independente do tamanho do filtro.

[Figura: Bule com luz vazando dentro da sombra](https://revisao-cg.karolayne.com/img/sh-bleeding.webp)

Que defeito do VSM aparece aqui, e como corrigir?

**Resposta:**

**Light bleeding**: com dois oclusores a profundidades muito diferentes, a variância fica grande e a desigualdade de Chebyshev deixa a luz vazar dentro da sombra. As correções são cortar os valores baixos (tudo abaixo de um limite vira sombra total), o que endurece a sombra, ou trocar por ESM ou Convolution Shadow Maps.

## Reflexos, relevo e espelhos

[Figura: Bule refletindo e bule refratando o ambiente](https://revisao-cg.karolayne.com/img/am-bules.webp)

Os dois bules usam o mapa de ambiente. Qual vetor cada um usa para ler o mapa?

**Resposta:**

O **refletor** usa a direção do olho refletida na normal, como uma bola batendo na tabela do bilhar. O **transparente** usa a direção desviada ao entrar no material, pela lei de Snell (o desvio depende da razão entre os índices de refração do ar e do material). Em geral, só a primeira refração é calculada, porque a segunda é cara. O mapa de ambiente supõe que o ambiente está muito longe, então não há paralaxe nem autorreflexo.

[Figura: Sphere map interpolado corretamente e linearmente](https://revisao-cg.karolayne.com/img/am-sphere-interp.webp)

Por que o "Linear" saiu errado no sphere map?

**Resposta:**

O sphere map é um mapeamento **não linear**, mas o rasterizador interpola as coordenadas de textura linearmente entre os vértices, e os texels lidos ficam errados. As soluções são calcular a coordenada por pixel, subdividir os polígonos ou usar cube map.

[Figura: Sphere map: foto de uma esfera espelhada](https://revisao-cg.karolayne.com/img/am-sphere.webp) [Figura: Cube map desdobrado em seis faces](https://revisao-cg.karolayne.com/img/am-cubo.webp)

Sphere map × cube map: prós e contras.

**Resposta:**

**Sphere map**: uma única imagem (a foto de uma esfera espelhada), mas vale para um só ponto de vista, tem amostragem muito desigual (pouca resolução na borda) e é não linear. **Cube map**: 6 faces, independente do ponto de vista, amostragem quase uniforme, suporte em hardware e fácil de gerar (6 fotos ou 6 renderizações com FOV de 90°). A face do cubo lida é a do eixo para onde essa direção mais aponta.

[Figura: Parede de jogo sem e com normal map](https://revisao-cg.karolayne.com/img/am-normalmap-jogo.webp)

Sem e com normal map: o que muda, e o que continua igual?

**Resposta:**

O normal map troca a normal por pixel (guardada no espaço tangente, TBN), então a iluminação mostra relevo sem adicionar geometria. A **silhueta** e as sombras do relevo continuam planas, porque a geometria não mudou. Para isso, é preciso displacement mapping.

[Figura: Dinossauro refletido aparecendo fora do espelho](https://revisao-cg.karolayne.com/img/am-espelho-vaza.webp)

O reflexo aparece fora do espelho. Por quê, e qual a solução?

**Resposta:**

A cena refletida (desenhada com a matriz de reflexão) foi renderizada na tela inteira, sem nada que a limitasse à área do espelho. A solução é o **stencil buffer**: desenha-se o espelho marcando 1 no stencil e depois desenha-se a cena refletida só onde o stencil vale 1. Também é preciso um plano de recorte no espelho, para não refletir o que está atrás dele.

[Figura: Quarto com espelho e as máscaras do stencil](https://revisao-cg.karolayne.com/img/am-espelho-stencil.webp)

Quais são as passadas do espelho com stencil?

**Resposta:**

1. Desenhar a cena sem o espelho.
2. Desenhar o espelho só no stencil (cor desligada), marcando 1 onde ele passa no teste de profundidade.
3. Limpar o Z na área do espelho e desenhar a cena refletida (a matriz do espelho leva o plano do espelho à origem, inverte o eixo perpendicular a ele e traz de volta) só onde o stencil vale 1.

[Figura: Dois espelhos frente a frente com reflexos recursivos](https://revisao-cg.karolayne.com/img/am-recursivo.webp)

Como desenhar espelhos que se refletem?

**Resposta:**

De forma recursiva: depois de desenhar o reflexo dentro de um espelho, desenham-se os espelhos que aparecem nesse reflexo, e assim por diante, com um limite de profundidade (cada nível é mais uma passada da cena). Desenhando a cena refletida primeiro, só com o Z-buffer, isso não é possível, então usa-se stencil.

## Animação

[Figura: Seis expressões de um rosto](https://revisao-cg.karolayne.com/img/an-morph.webp)

Morph targets (animação por vértice): quando usar e qual o problema?

**Resposta:**

São poses guardadas com a posição de todos os vértices e misturadas em tempo real. São bons para **rostos**, onde não há ossos. O problema é a **memória** (todos os vértices por pose) e o trabalho dos artistas. Para o corpo, usa-se esqueleto com skinning, como no caso do MD2.

[Figura: Tanque com torre e canhão](https://revisao-cg.karolayne.com/img/an-tanque.webp)

Como organizar o tanque para a torre girar levando o canhão?

**Resposta:**

Com uma **hierarquia de frames**: o casco é a raiz, as rodas e a torre são filhas dele, e o canhão é filho da torre. A matriz de cada parte no mundo é a do pai vezes a local: a do canhão no mundo é a do casco, vezes a da torre, vezes a sua própria. Girar a torre leva o canhão junto; elevar o canhão não mexe na torre.

[Figura: Personagem em pose T colorido pelas juntas](https://revisao-cg.karolayne.com/img/an-juntas.webp)

Por que skinning, e não peças rígidas presas aos ossos?

**Resposta:**

Com peças rígidas, a malha vinca ou abre nas articulações. No **skinning**, cada vértice é influenciado por vários ossos com pesos que somam 1: o vértice é movido por cada osso, e as posições resultantes são misturadas de acordo com os pesos. A dobra fica suave e a memória é muito menor que a de guardar vértices por quadro. O defeito é que não há músculos (o bíceps não incha), e o LBS perde volume em torções (candy wrapper).

[Figura: Círculo com a corda (LERP) e o arco (SLERP) entre dois pontos](https://revisao-cg.karolayne.com/img/an-lerp-slerp.webp)

LERP × SLERP de quatérnios.

**Resposta:**

O **LERP** anda pela corda: o resultado sai da esfera (precisa normalizar, o NLERP) e a velocidade angular não é constante. O **SLERP** anda pelo arco, com velocidade angular constante: é a mesma fração do ângulo a cada passo. Quatérnios evitam o gimbal lock dos ângulos de Euler.

## Modelagem

[Figura: Mesmo arame interpretado como sólidos diferentes](https://revisao-cg.karolayne.com/img/md-wireframe.webp)

Qual o problema do modelo de arame?

**Resposta:**

É **ambíguo**: o mesmo conjunto de arestas pode representar sólidos diferentes, e não há como calcular massa, volume ou se um ponto está dentro. A vantagem é ser simples e rápido de desenhar.

[Figura: Mesmo personagem com 10 mil e com mil polígonos](https://revisao-cg.karolayne.com/img/md-malha.webp)

10 mil × mil polígonos: qual o compromisso?

**Resposta:**

Mais polígonos dão uma superfície curva menos facetada, mas custam mais tempo de processamento. A solução é o **LOD**: usar a malha detalhada só quando o objeto ocupa muito da tela.

[Figura: Humvee com 50, 250, 1200 e 8000 polígonos](https://revisao-cg.karolayne.com/img/md-lod.webp)

LOD discreto × contínuo.

**Resposta:**

**Discreto**: versões prontas (50, 250, 1200, 8000 polígonos) feitas no pré-processamento, escolhidas pela distância à câmera; a troca causa *popping*. **Contínuo**: o detalhe é gerado em tempo de execução, e o *view-dependent* usa a posição do observador (por exemplo, em terrenos), sem saltos.

[Figura: Toro feito de voxels](https://revisao-cg.karolayne.com/img/md-voxel.webp) [Figura: Octree e a sua árvore](https://revisao-cg.karolayne.com/img/md-octree.webp)

Voxels × octree.

**Resposta:**

Os **voxels** (enumeração exaustiva) dividem o espaço em cubos iguais: simples, mas gastam muita memória, e a precisão depende do tamanho do voxel. A **octree** só subdivide onde há borda (cheio, vazio ou parcial), economizando memória. A desvantagem é ser trabalhosa de manipular (transformações exigem refazer a árvore).

[Figura: Cubo e esfera: união, interseção e diferença](https://revisao-cg.karolayne.com/img/md-booleanas.webp)

Que modelo usa estas operações, e por que elas são "regularizadas"?

**Resposta:**

O **CSG**: primitivas combinadas por união, interseção e diferença numa árvore. As operações são **regularizadas** (fechamento do interior), para que o resultado seja sempre um sólido válido, sem faces ou arestas soltas de espessura zero.

[Figura: Sólido descrito por B-rep e por CSG](https://revisao-cg.karolayne.com/img/md-hibrido.webp)

CSG × B-rep: quando cada um é melhor?

**Resposta:**

**CSG**: compacto, sempre válido, operações booleanas fáceis e bom para dizer se um ponto está dentro; mas exibir a superfície exige avaliar a árvore. **B-rep**: a superfície está explícita (fácil de desenhar) e é flexível; mas as booleanas são complicadas e é preciso checar a validade (Euler: vértices menos arestas mais faces dá 2 num sólido sem buracos). Os sistemas comerciais são **híbridos**. Converter CSG → B-rep é fácil; B-rep → CSG é difícil.

[Figura: Aresta winged-edge com faces e arestas vizinhas](https://revisao-cg.karolayne.com/img/md-winged.webp)

Que problema a winged-edge resolve em relação às listas de vértices e faces?

**Resposta:**

Nas listas explícitas ou de ponteiros, achar vizinhos (que faces tocam uma aresta, que arestas saem de um vértice) é caro, e as arestas são desenhadas duas vezes. A **winged-edge** guarda em cada aresta os dois vértices, as duas faces e as quatro arestas vizinhas, e responde às 9 relações de adjacência em tempo constante.

[Figura: Dois sólidos unidos por uma aresta e por um vértice](https://revisao-cg.karolayne.com/img/md-nonmanifold.webp)

O que essas figuras têm de especial?

**Resposta:**

São **não-manifold**: sólidos que se tocam só por uma aresta ou por um vértice, ou faces soltas. A winged-edge não as representa; precisa-se de estruturas como a radial-edge.

## glTF e content pipeline

[Figura: Dragão e o seu atlas de textura](https://revisao-cg.karolayne.com/img/gl-atlas.webp)

Por que o pipeline monta um atlas de textura?

**Resposta:**

Juntando várias texturas numa só, malhas que usavam materiais diferentes passam a compartilhar um material: há menos trocas de estado e **menos draw calls** (batches maiores). O cuidado é com as costuras entre as regiões.

[Figura: Pirâmide de mipmaps](https://revisao-cg.karolayne.com/img/gl-mip.webp)

Por que gerar mipmaps no pipeline, e não no runtime?

**Resposta:**

Offline, dá para usar filtros melhores (mais qualidade) e o carregamento fica mais rápido. Os mipmaps evitam aliasing quando a textura é reduzida e melhoram o uso do cache. Custam +1/3 de memória.

[Figura: Coelho com 3 mil, 52 mil e 69 mil triângulos](https://revisao-cg.karolayne.com/img/gl-lod.webp)

Por que o pipeline gera LODs?

**Resposta:**

Para o motor trocar por versões com menos triângulos quando o objeto está longe. É gerado offline (simplificação, por exemplo QEM), porque é caro; o runtime só escolhe o nível. A filosofia é manter o runtime simples e empurrar o trabalho para o pipeline.

As figuras da apostila com problema e solução (antissombra, z-pass × z-fail, gimbal lock, candy wrapper e outras) estão nos [cartões](https://revisao-cg.karolayne.com/cartoes.html).
