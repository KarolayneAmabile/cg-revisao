<!-- Versão em Markdown de https://revisao-cg.karolayne.com/revisao-completa.html (gerada por scripts/gerar-llms.mjs) -->

Revisão

# Revisão completa

Para a prova substitutiva, que cobre as duas partes da matéria. As provas de 2026 tiveram duas caras: perguntas diretas sobre uma técnica ("explique como funciona…") e a análise de uma imagem com defeito ("identifique o artefato, a causa e a correção"). Cada assunto abaixo tem três blocos: **como cai na prova** (questões nesse formato), **conteúdo vizinho** (o que está ao redor do que já caiu e pode virar pergunta) e **figuras dos slides**. Tente responder antes de abrir a resposta.

As imagens de defeito sem fonte indicada foram geradas para esta página (renderizações simples com o problema e a correção lado a lado); as outras são dos slides da disciplina.

## 1. Pipeline, visibilidade e aliasing

### Como cai na prova

[Figura: Chão quadriculado com uma faixa azul pintada sobre ele; à esquerda a faixa se desfaz em chuvisco ao longe, à direita fica inteira](https://revisao-cg.karolayne.com/img/sim-zfight.webp)

Um chão cinza tem uma faixa azul desenhada 2 cm acima dele, e o depth buffer tem 16 bits. Em A, com o plano near em 0,01, a faixa se desfaz em chuvisco ao longe; em B, com o near em 1, ela fica inteira. a) Qual é o artefato e a sua causa? b) Por que ele só aparece longe, e por que mudar o near resolveu? c) Que outras soluções existem?

**Resposta:**

**a)** É o **z-fighting**. O depth buffer guarda a profundidade com precisão limitada. Quando duas superfícies estão quase na mesma profundidade, as duas caem no mesmo valor guardado, e o teste de profundidade decide pixel a pixel quase por sorte (pelos pequenos erros de arredondamento de cada triângulo). Uma hora ganha a faixa, outra hora o chão: o resultado é o chuvisco, que ainda tremula quando a câmera se move.

**b)** Na projeção perspectiva, a precisão do depth buffer **não é distribuída por igual**: há muita precisão perto do plano near e muito pouca longe. Perto, os 2 cm de diferença valem vários "degraus" do buffer; longe, um degrau só já é maior que os 2 cm. E quanto menor o near em relação ao far, mais precisão é gasta logo na frente da câmera. Com o near em 0,01, quase toda a precisão ficou nos primeiros centímetros; com o near em 1, ela se espalha pela cena e sobra precisão lá longe.

**c)** Usar o near o maior possível e o far o menor possível; um depth buffer com mais bits (24 ou 32, em ponto flutuante); um deslocamento de profundidade para decalques e superfícies coplanares (`glPolygonOffset`); afastar de verdade a geometria; não modelar faces sobrepostas.

[Figura: Esfera vermelha atrás de um vidro azul; em A a parte da esfera atrás do vidro some, em B aparece tingida de azul](https://revisao-cg.karolayne.com/img/sim-blend.webp)

Um vidro azul semitransparente está na frente de uma esfera vermelha opaca. Em A, a parte da esfera que está atrás do vidro desapareceu. a) O que o programa fez de errado? b) Como obter B?

**Resposta:**

**a)** O vidro foi desenhado **antes** da esfera, com a escrita no z-buffer ligada. O blending mistura a cor nova com o que *já está* no framebuffer; como na hora só havia o fundo, o vidro misturou-se com o fundo. E, como o vidro gravou a sua profundidade, quando a esfera chegou ela estava atrás e foi descartada pelo teste de profundidade. Ela "sumiu" atrás de um objeto que deveria deixá-la aparecer.

**b)** Desenhar primeiro **todos os objetos opacos**, com o z-buffer normal. Depois, os **transparentes, ordenados de trás para a frente** (do mais longe ao mais perto da câmera), com o teste de profundidade ligado (para que sejam escondidos por opacos à sua frente), mas sem escrever no z-buffer (`glDepthMask(GL_FALSE)`), para que um transparente não apague o que está atrás dele. Assim, cada vidro se mistura com o que já foi desenhado atrás. Ordenar por objeto falha quando os transparentes se cruzam; há técnicas de transparência independente da ordem, mais caras.

[Figura: Roda de raios finos: à esquerda os raios ficam tracejados e serrilhados, à direita ficam lisos](https://revisao-cg.karolayne.com/img/sim-aa.webp)

A mesma roda de raios finos, desenhada sem (A) e com (B) antialiasing. a) Que defeitos aparecem em A e qual é a causa? b) Como B foi obtida e que alternativas existem?

**Resposta:**

**a)** **Aliasing**: bordas em escada (serrilhado), raios que viram tracejados porque ficam mais finos que um pixel, e um padrão de moiré perto do centro, onde os raios se juntam. Em movimento, tudo isso cintila. A causa é que cada pixel é decidido por **uma única amostra** no seu centro: ou a linha passa por ali, ou não. A cena tem detalhes menores que um pixel, e uma grade de amostras não consegue representar o que varia mais rápido que ela (é o limite de Nyquist: é preciso amostrar pelo menos duas vezes mais fino que o menor detalhe).

**b)** B usou **supersampling**: 16 amostras por pixel e a média delas. Um pixel meio coberto pela linha fica cinza, e a borda fica suave. Alternativas: **MSAA**, que testa várias amostras de cobertura e profundidade mas calcula a cor uma vez por pixel (mais barato, age só nas bordas dos triângulos); **pós-processamento** (FXAA, SMAA), que acha as bordas na imagem pronta e as suaviza, barato mas borra um pouco; **TAA**, que acumula amostras entre quadros. Em teoria, há duas famílias: **pré-filtragem** (calcular a área do pixel coberta pela primitiva antes de amostrar) e **pós-filtragem** (amostrar mais fino e filtrar depois, como em B).

### Conteúdo vizinho

Quais são as etapas do pipeline e o que roda no vertex shader e no fragment shader?

**Resposta:**

A aplicação envia os vértices. O **vertex shader** roda uma vez por vértice: transforma a posição pelas matrizes de modelo, câmera e projeção e prepara o que será interpolado (normal, coordenada de textura, cor). Depois vêm a montagem dos triângulos, o recorte (clipping), a divisão perspectiva e o mapeamento para a tela (viewport). O **rasterizador** descobre que pixels cada triângulo cobre e interpola os atributos dos vértices, gerando os fragmentos. O **fragment shader** roda uma vez por fragmento: lê texturas e calcula a iluminação (no Phong shading). No fim, os testes (profundidade, stencil) e o blending decidem o que vai para o framebuffer. O vertex e o fragment shader são programáveis; o resto é fixo e configurável.

Clipping e culling: qual a diferença?

**Resposta:**

**Clipping** (recorte) corta os triângulos que estão parcialmente fora do volume de visão, gerando novos vértices na borda; só o pedaço visível segue no pipeline. **Culling** descarta objetos ou faces inteiros que não vão aparecer: o **back-face culling** joga fora as faces de costas para a câmera (num objeto fechado elas nunca aparecem, então metade dos triângulos sai de graça); o **frustum culling** (culling de volume) descarta, ainda na CPU, objetos inteiramente fora do campo de visão, antes de enviá-los à GPU.

Como a GPU sabe que uma face está de costas?

**Resposta:**

Pela **ordem dos vértices na tela**. Os modelos são feitos com todos os triângulos na mesma ordem (por convenção, anti-horária vista de fora). Depois da projeção, se a ordem na tela for a contrária (horária), o triângulo está sendo visto por trás e é descartado. Por isso um modelo com faces viradas do avesso aparece com "buracos".

Como funciona o z-buffer e por que ele venceu o algoritmo do pintor?

**Resposta:**

Ao lado do framebuffer, há um buffer com a profundidade do que está desenhado em cada pixel, começando com o valor "mais longe possível". Para cada fragmento novo, compara-se a sua profundidade com a guardada: se for mais perto, ele substitui a cor e a profundidade; se não, é descartado. A ordem de desenho deixa de importar para objetos opacos, e a decisão é por pixel, então resolve até triângulos que se cruzam. O **pintor** ordena os polígonos de trás para a frente e desenha por cima; precisa ordenar a cada quadro e falha com polígonos que se cruzam ou se sobrepõem em ciclo. As desvantagens do z-buffer são a memória extra, a precisão limitada (z-fighting) e não resolver a transparência.

O que o rasterizador faz com um triângulo?

**Resposta:**

Recebe os três vértices já na tela e descobre quais pixels têm o centro dentro do triângulo (por varredura de linhas, a scanline, ou testando os pixels de um retângulo envolvente). Para cada um, calcula o peso de cada vértice naquele ponto e mistura os atributos: profundidade, cor, normal, coordenada de textura. Cada pixel coberto vira um **fragmento**, que vai para o fragment shader. Para linhas, algoritmos como o DDA e o de Bresenham escolhem, coluna a coluna, o pixel mais próximo da reta ideal (Bresenham usa só somas de inteiros).

Imagem raster × imagem vetorial?

**Resposta:**

**Raster** é uma matriz de pixels, cada um com uma cor; tem resolução fixa, então ampliar exige inventar pixels (interpolação) e aparece serrilhado ou borrado. É o que o monitor mostra e o que o framebuffer guarda. **Vetorial** descreve a imagem por formas (linhas, curvas, preenchimentos); pode ser ampliada sem perda, porque é rasterizada de novo na resolução desejada.

### Figuras dos slides

[Figura: Plano quadriculado em perspectiva: em A com ondas e ruído perto do horizonte, em B liso e acinzentado](https://revisao-cg.karolayne.com/img/rc-moire.webp)

O mesmo plano quadriculado. O que aconteceu em A e o que foi feito em B?

**Resposta:**

A tem **aliasing**: perto do horizonte, as casas do xadrez ficam menores que um pixel, e uma amostra por pixel produz ondas (moiré) e ruído. B usou **antialiasing** (no caso de textura, mipmap ou supersampling): cada pixel recebe a média do que ele cobre, e o xadrez distante vira o cinza médio, que é o certo.

[Figura: A mesma pixel art ampliada: em A borrada, em B com os pixels nítidos](https://revisao-cg.karolayne.com/img/rc-pixelart.webp)

Uma pixel art de 64 × 64 ampliada para 320 × 320 com dois filtros diferentes. Qual foi usado em cada uma, e qual é o certo aqui?

**Resposta:**

A usou interpolação **bicúbica**, que mistura os pixels vizinhos e deixa tudo borrado. B usou o filtro **caixa** (vizinho mais próximo), em que cada pixel original vira um bloco. Para pixel art, o certo é B, porque os pixels nítidos fazem parte do estilo (e de preferência ampliando por um fator inteiro). Para fotos, a interpolação suave fica melhor.

[Figura: Cubo com letras nas faces, desenhado com e sem as faces de trás](https://revisao-cg.karolayne.com/img/rc-backface.webp)

O que mudou entre o primeiro cubo e os outros?

**Resposta:**

**Back-face culling**. No primeiro, todas as faces foram processadas, inclusive as de trás (as letras invertidas aparecem por transparência). Depois, as faces viradas para longe da câmera foram descartadas antes da rasterização: o resultado visível de um objeto opaco é o mesmo, com cerca de metade do trabalho.

[Teoria: pipeline →](https://revisao-cg.karolayne.com/prova1.html#pipeline) · [Teoria: visibilidade e blending →](https://revisao-cg.karolayne.com/prova1.html#visibilidade) · [Teoria: aliasing →](https://revisao-cg.karolayne.com/prova1.html#aliasing)

## 2. Transformações, câmera e projeção

### Como cai na prova

[Figura: Plano cartesiano com uma casinha cinza perto de (4, 2) e a casinha vermelha girada, do outro lado do eixo y](https://revisao-cg.karolayne.com/img/sim-ordem.webp)

Um aluno queria girar a casinha cinza 90° em torno do seu próprio centro c = (4, 2). Aplicou só a matriz de rotação e obteve a casinha vermelha. a) Explique o resultado. b) Que transformações, e em que ordem, dão o resultado desejado?

**Resposta:**

**a)** A matriz de rotação gira tudo **em torno da origem**. A casinha girou 90°, mas o seu centro também foi girado em torno de (0, 0), indo parar em (−2, 4): ela "deu a volta" no eixo em vez de girar no lugar.

**b)** Três passos: transladar a casinha de forma que o centro fique na origem; girar 90°; transladar de volta para o centro original. Como as matrizes são aplicadas ao vetor coluna pela direita, a primeira a agir é a que fica mais à direita no produto: a ordem escrita é translação de volta, rotação, translação para a origem. É a mesma ideia do modelo da questão de matrizes da Prova 1 (translada ao centroide, gira e escala, volta). Isso mostra que a **ordem importa**: multiplicação de matrizes não é comutativa.

[Figura: A mesma esfera achatada e girada; em A o topo fica escuro e o brilho está deslocado, em B a iluminação está correta](https://revisao-cg.karolayne.com/img/sim-normais.webp)

Uma esfera foi achatada (escala não uniforme) e girada. Em A, as normais foram transformadas pela mesma matriz de modelo dos vértices; em B, pela inversa transposta dela. a) Por que A está errada? b) Por que B resolve? c) Quando dá para usar a própria matriz de modelo?

**Resposta:**

**a)** A normal tem que continuar **perpendicular à superfície**. Ao achatar a esfera, a superfície do topo fica quase plana, e a normal deveria apontar mais para cima. Multiplicando a normal pela mesma matriz, ela também é achatada e passa a apontar mais para o lado: deixa de ser perpendicular. A luz vem de cima, então o topo fica escuro e o brilho aparece no lugar errado.

**b)** A **inversa transposta** faz o contrário da escala na normal: onde a superfície foi esticada, a normal é encolhida, e vice-versa. É exatamente o que mantém o ângulo reto. Depois, normaliza-se o vetor. Essa matriz é a "normal matrix" que se passa ao shader.

**c)** Quando a matriz tem só rotações, translações e escala **uniforme**: aí ela não muda ângulos, e a inversa transposta tem a mesma direção que ela (basta normalizar).

[Figura: Três imagens de uma grade de esferas: normal; com as esferas da borda esticadas em ovais; e com tudo esticado para os lados](https://revisao-cg.karolayne.com/img/sim-fov.webp)

A mesma grade de esferas. A está correta. Em B, a câmera foi aproximada e um parâmetro da projeção foi mudado para enquadrar a mesma cena. Em C, só um valor da matriz de projeção está errado. Explique B e C.

**Resposta:**

**B**: o **campo de visão (FOV)** foi muito aumentado (de 50° para cerca de 120°). A projeção perspectiva projeta numa tela plana; perto das bordas, os raios chegam muito inclinados, e um objeto redondo vira uma mancha esticada na direção da borda (distorção de perspectiva, como numa lente grande-angular). Também exagera a profundidade. Jogos costumam usar entre 60° e 90°.

**C**: a **razão de aspecto** (largura ÷ altura) está errada. A janela é mais larga que alta, mas a projeção foi montada como se fosse quadrada, então tudo sai esticado para os lados (as esferas viram elipses deitadas, todas iguais). Na matriz da disciplina, o primeiro elemento da diagonal usa essa razão; ela deve ser a da janela e ser recalculada quando a janela muda de tamanho.

### Conteúdo vizinho

Por que coordenadas homogêneas (4 coordenadas em 3D)?

**Resposta:**

Com 3 coordenadas, a translação é uma soma e não cabe numa multiplicação de matriz 3 × 3. Com uma quarta coordenada, **todas** as transformações (translação, rotação, escala, projeção) viram matrizes 4 × 4, que podem ser multiplicadas e **compostas numa só**, aplicada a milhões de vértices pela GPU. Pontos têm a quarta coordenada 1 (são afetados pela translação); vetores, como direções e normais, têm 0 (não são). A quarta coordenada também é usada pela perspectiva: a projeção coloca a profundidade nela, e a divisão por ela faz o que está longe ficar menor.

Quais são os espaços por que um vértice passa, e que matriz faz cada passagem?

**Resposta:**

1. **Objeto** (local) → **mundo**: matriz de modelo (posiciona, gira e escala o objeto na cena).
2. **Mundo** → **câmera**: matriz de visão (põe a câmera na origem, olhando para o eixo z negativo).
3. **Câmera** → **recorte**: matriz de projeção (define o volume de visão).
4. **Recorte** → **NDC**: divisão perspectiva pela quarta coordenada; tudo o que é visível fica no cubo de −1 a 1.
5. **NDC** → **tela**: viewport (converte para pixels).

Como se monta a câmera (look-at)?

**Resposta:**

Com a posição do olho, o ponto para onde ela olha e o vetor "para cima". O eixo **w** aponta do alvo para o olho (a câmera olha para −w); o eixo **u** (direita) é perpendicular ao "para cima" e a w; o eixo **v** (cima de verdade) é perpendicular aos dois. A matriz de visão tem esses três eixos nas linhas (a rotação que alinha o mundo com a câmera) e uma translação que leva o olho para a origem. É a inversa da matriz que posicionaria a câmera como um objeto.

Projeção perspectiva × ortográfica?

**Resposta:**

Na **perspectiva**, os raios convergem no olho: objetos longe ficam menores e linhas paralelas se encontram no horizonte; o volume de visão é um tronco de pirâmide (frustum), definido pelo FOV, pela razão de aspecto, pelo near e pelo far. É a visão natural, usada em jogos em primeira e terceira pessoa. Na **ortográfica**, os raios são paralelos: o tamanho não muda com a distância e paralelas continuam paralelas; o volume é uma caixa. Serve para CAD, plantas, jogos isométricos e 2D e para o shadow map de luzes direcionais.

O que é modelagem hierárquica (grafo de cena)?

**Resposta:**

Os objetos são organizados numa árvore em que cada filho é posicionado em relação ao pai. A matriz do filho no mundo é a do pai multiplicada pela local do filho. Girando o ombro de um braço robótico, o antebraço e a mão vão junto, sem recalcular nada à mão. É a mesma estrutura dos ossos de um esqueleto e dos nós do glTF.

Por que as rotações por ângulos de Euler dão problema?

**Resposta:**

Três rotações em sequência (por exemplo, em x, depois y, depois z) dependem da ordem. Quando a rotação do meio chega a 90°, dois eixos se alinham e perde-se um grau de liberdade: é o **gimbal lock**. Interpolar ângulos de Euler também dá caminhos tortos. Por isso a animação usa quatérnios (assunto da Prova 2).

[Teoria: transformações →](https://revisao-cg.karolayne.com/prova1.html#transformacoes) · [Teoria: câmera →](https://revisao-cg.karolayne.com/prova1.html#camera) · [Teoria: projeção →](https://revisao-cg.karolayne.com/prova1.html#projecao)

## 3. Texturas

### Como cai na prova

[Figura: Chão quadriculado até o horizonte de três formas: com ondas perto do horizonte, borrado e marrom, e nítido sem ondas](https://revisao-cg.karolayne.com/img/sim-minif.webp)

Um chão quadriculado que vai até o horizonte, renderizado de três formas. a) Qual é o problema de A e a sua causa? b) B resolve o problema, mas cria outro defeito: qual e por quê? c) Que técnica gerou C?

**Resposta:**

**a)** **Aliasing por minificação**. Longe, um pixel cobre vários texels, mas com amostragem pontual só um é lido, quase ao acaso. O resultado é moiré e ruído perto do horizonte, que cintila quando a câmera se move.

**b)** B usou **mipmap** (trilinear): versões da textura cada vez menores e já filtradas, escolhidas pelo tamanho que o pixel ocupa na textura. O moiré some, mas o chão longe fica **borrado**. O mipmap trata a área do pixel como um quadrado (é isotrópico) e escolhe o nível pelo lado maior. No chão visto de raspão, a área do pixel na textura é comprida e estreita, então o quadrado fica grande demais e borra também a direção em que havia detalhe.

**c)** **Filtragem anisotrópica**: escolhe o nível de mipmap pelo lado *menor* da área do pixel e tira várias amostras ao longo do lado maior. Fica nítido e sem moiré, ao custo de mais leituras de textura (2×, 4×, até 16×).

[Figura: Quadrado com textura de xadrez em perspectiva; em A as casas entortam e as linhas vermelhas quebram na diagonal, em B tudo fica reto](https://revisao-cg.karolayne.com/img/sim-afim.webp)

Um quadrado com textura de xadrez, formado por dois triângulos e visto em perspectiva. As linhas vermelhas são o meio da textura. a) O que há de errado em A? b) Por que acontece e como B corrige?

**Resposta:**

**a)** A textura está distorcida: as casas não diminuem com a distância como deveriam, e as linhas retas da textura **quebram na diagonal** que separa os dois triângulos, porque cada triângulo distorce de um jeito.

**b)** Em A, as coordenadas de textura foram interpoladas **linearmente na tela** (interpolação afim). Só que, em perspectiva, andar um pixel na tela perto da câmera é andar pouco no objeto, e longe é andar muito: a relação não é linear. B usa a **interpolação com correção perspectiva**: interpola as coordenadas de textura divididas pela profundidade, interpola também o inverso da profundidade, e divide uma pela outra em cada pixel. As GPUs fazem isso automaticamente; o PlayStation 1 não fazia, e as texturas dos jogos dele "dançavam".

[Figura: A mesma textura com a letra F em três modos: repetida, espelhada e com as bordas esticadas](https://revisao-cg.karolayne.com/img/sim-wrap.webp)

Um quadrado com coordenadas de textura de 0 a 3 nas duas direções, com a mesma textura em três modos de repetição. Identifique os modos e explique o aspecto de C.

**Resposta:**

**A**: **repeat**. Só a parte fracionária da coordenada é usada, então a textura se repete igual, 3 × 3 vezes. **B**: **mirrored repeat**. As repetições alternadas são espelhadas (o F aparece invertido), então as bordas sempre casam e não há costura. **C**: **clamp to edge**. Coordenadas acima de 1 ficam presas em 1, então, fora do primeiro quadrado, repete-se para sempre o último texel da borda: a coluna da direita vira listras horizontais esticadas, a linha de cima vira listras verticais, e o canto inteiro tem a cor do texel do canto. Clamp é usado em decalques, skyboxes e para a filtragem não puxar cor da borda oposta.

### Conteúdo vizinho

Como um modelo ganha as suas coordenadas de textura?

**Resposta:**

Cada vértice recebe um par (u, v) que diz qual ponto da imagem fica nele; o rasterizador interpola esses valores no triângulo. Em modelos complexos, o artista **desdobra a malha** (UV unwrapping) no plano da imagem, como abrir uma caixa de papelão, escolhendo onde ficam as costuras. Em formas simples, usa-se um projetor: planar, cilíndrico, esférico ou de caixa (cúbico).

Atlas de textura: para que serve e que problemas traz?

**Resposta:**

Junta várias texturas numa imagem só (como as faces do dado da Prova 1 de 2024). Vantagem: o objeto inteiro (ou vários) é desenhado sem trocar de textura, com menos chamadas de desenho, e há um único arquivo. Problemas: a filtragem e o mipmap misturam regiões vizinhas na borda de cada pedaço (**bleeding**), o que exige margens entre eles; o repeat não funciona para um pedaço só; e espaço sobra entre as ilhas.

Bilinear × trilinear, e quanto de memória custa o mipmap?

**Resposta:**

O **bilinear** mistura os 4 texels mais próximos dentro de um nível. O **trilinear** faz o bilinear nos dois níveis de mipmap mais adequados e mistura os dois, o que evita as faixas visíveis onde o nível muda. O mipmap ocupa só **um terço a mais** de memória, porque cada nível tem um quarto dos texels do anterior.

Magnificação e minificação: o que são e o que se usa em cada uma?

**Resposta:**

**Magnificação**: a textura aparece maior que a sua resolução, e um texel cobre vários pixels (chegar perto de uma parede). Usa-se o vizinho mais próximo (blocos, bom para pixel art) ou o bilinear (suave, mas borrado). **Minificação**: a textura aparece menor, e vários texels caem num pixel (o chão ao longe). Sem filtragem há aliasing; usa-se mipmap e, de raspão, filtragem anisotrópica.

### Figuras dos slides

[Figura: Olho ampliado: em A com blocos de pixels, em B suave](https://revisao-cg.karolayne.com/img/rc-magnif.webp)

A mesma textura pequena ampliada de duas formas. Qual filtro foi usado em cada?

**Resposta:**

A: **vizinho mais próximo** (cada pixel pega o texel mais perto; aparecem blocos). B: **interpolação bilinear** (mistura os 4 texels vizinhos; fica suave, mas borrada). É magnificação: nenhum filtro cria o detalhe que a textura não tem.

[Figura: Chão de pedras de um jogo em cinco faixas, de sem mipmap a anisotrópico 16x](https://revisao-cg.karolayne.com/img/rc-filtros.webp)

Cinco formas de filtrar o mesmo chão. O que muda de uma para a outra?

**Resposta:**

**Sem mipmap, amostragem pontual**: ruído e cintilação ao longe. **Sem mipmap, linear**: um pouco mais suave, mas ainda com aliasing longe. **Mipmap bilinear**: sem ruído, mas há faixas onde o nível muda. **Mipmap trilinear**: as faixas somem (mistura dos dois níveis), mas o chão longe borra. **Anisotrópico 16×**: nítido até longe, sem ruído.

[Figura: Ponte vista de raspão: à esquerda borrada, à direita nítida](https://revisao-cg.karolayne.com/img/rc-aniso.webp)

Bilinear × anisotrópico 16× na ponte: o que melhorou e por quê?

**Resposta:**

As tábuas da ponte, vistas de raspão, ficam nítidas à direita. A área de cada pixel na textura é alongada; o filtro isotrópico a trata como um quadrado grande e borra, e o anisotrópico tira várias amostras ao longo da direção alongada.

[Figura: Bule, cilindro, cubo, esfera e banana com textura colorida aplicada de três formas](https://revisao-cg.karolayne.com/img/rc-projetores.webp)

Os mesmos objetos receberam a textura por três projetores diferentes. Qual em cada imagem?

**Resposta:**

**A**: **planar**. A textura é projetada numa direção, como um projetor de slides; as faces paralelas a essa direção ficam com listras esticadas (veja os lados do cubo). **B**: **cilíndrico**. O ângulo em volta do eixo vira u e a altura vira v; o cilindro fica perfeito e o topo fica com fatias de pizza. **C**: **esférico**. Longitude e latitude viram u e v; a esfera fica bem e os polos ficam espremidos.

[Teoria: coordenadas de textura →](https://revisao-cg.karolayne.com/prova1.html#uv) · [Teoria: filtragem →](https://revisao-cg.karolayne.com/prova1.html#filtragem)

## 4. Iluminação e sombreamento

### Como cai na prova

[Figura: Esfera azul de poucos polígonos de três formas: facetada, lisa com brilho em forma de polígono, e lisa com brilho redondo](https://revisao-cg.karolayne.com/img/sim-shading.webp)

A mesma esfera de poucos polígonos, com a mesma luz e o mesmo material, em três modelos de sombreamento. a) Identifique cada um. b) Por que o brilho de B tem forma de polígono? c) Que ilusão aparece nas arestas de A e B?

**Resposta:**

**a)** **A: flat**. Uma cor por face, calculada com a normal da face; aparecem as facetas. **B: Gouraud**. A iluminação é calculada nos **vértices** (com as normais dos vértices) e as cores são interpoladas no triângulo. **C: Phong shading**. As **normais** são interpoladas e a iluminação é calculada em cada pixel.

**b)** O brilho especular é pequeno e muda rápido. No Gouraud, ele só existe onde algum vértice o captou, e depois a cor é espalhada em linha reta pelos triângulos: o brilho assume a forma dos triângulos em volta do vértice. Se o brilho cair no meio de um triângulo grande, nenhum vértice o vê e ele **some** (é a situação dos dois planos da Prova G1). No Phong, cada pixel tem a sua normal, e o brilho fica redondo e no lugar certo.

**c)** As **bandas de Mach**: o olho exagera a mudança de brilho onde a taxa de variação muda de repente, vendo faixas mais claras e mais escuras ao longo das arestas. Aparecem no flat (degraus de cor) e no Gouraud (a variação é contínua, mas a sua inclinação muda de um triângulo para o outro).

[Figura: A mesma sala em três etapas: escura e chapada, com sombreamento difuso, e com brilhos](https://revisao-cg.karolayne.com/img/rc-luz.webp)

A mesma sala em três etapas. Que termo do modelo de iluminação foi acrescentado em cada uma, e o que cada um representa?

**Resposta:**

**A: só ambiente**. Uma luz constante, igual em todo lugar, que imita a luz que chega rebatida de todo lado. Cada objeto fica de uma cor chapada e não se percebe a forma. **B: ambiente + difusa**. A luz que bate e se espalha igualmente para todos os lados; depende só do ângulo entre a superfície e a luz (mais forte de frente, nula de raspão), não de onde se olha. Os objetos ganham volume. **C: + especular**. O reflexo da luz, que depende do observador: aparece onde a direção de reflexão aponta para o olho (veja o espelho, o bule e o vaso). O expoente de brilho controla o tamanho: alto dá um brilho pequeno e intenso (metal, plástico polido); baixo, um brilho largo e fosco.

### Conteúdo vizinho

Phong × Blinn-Phong?

**Resposta:**

No **Phong**, a especular compara a direção de reflexão da luz com a direção do olho. No **Blinn-Phong**, usa-se o vetor do meio (*halfway*) entre a direção da luz e a do olho e compara-se com a normal. É mais barato (não calcula a reflexão), se comporta melhor de raspão e é o modelo do OpenGL antigo; o brilho fica um pouco maior para o mesmo expoente.

Que tipos de luz existem e o que é atenuação?

**Resposta:**

**Direcional**: muito distante, como o Sol; todos os raios são paralelos e não há atenuação. **Pontual**: num ponto, emite para todos os lados, como uma lâmpada. **Spot**: pontual limitada a um cone, como uma lanterna, com a borda suavizada. **Atenuação**: luzes pontuais e spots ficam mais fracas com a distância. Fisicamente, a intensidade cai com o quadrado da distância, mas na prática usa-se uma combinação de termos constante, linear e quadrático, ajustável. Com várias luzes, somam-se as contribuições de cada uma.

Onde se calcula o Gouraud e o Phong shading, e quanto custa cada um?

**Resposta:**

O Gouraud ilumina no **vertex shader** (uma vez por vértice) e interpola cores: é barato, mas perde ou deforma brilhos especulares e depende de malhas finas. O Phong interpola normais e ilumina no **fragment shader** (uma vez por pixel): é mais caro e muito melhor, e é o padrão hoje. O flat é o mais barato e só serve para visual facetado de propósito.

Iluminação local × global?

**Resposta:**

O modelo de Phong é **local**: cada ponto é iluminado olhando só a luz, a normal e o olho, sem saber dos outros objetos. Por isso não há sombras, reflexos nem luz rebatida (o termo ambiente é um remendo para isso). A iluminação **global** (ray tracing, radiosidade, path tracing) considera a luz que vem de outras superfícies; em tempo real, os efeitos globais são imitados por técnicas separadas: shadow maps, mapas de ambiente, oclusão de ambiente.

[Teoria: Phong →](https://revisao-cg.karolayne.com/prova1.html#phong) · [Teoria: flat, Gouraud e Phong →](https://revisao-cg.karolayne.com/prova1.html#shading)

## 5. Sombras

### Como cai na prova

[Figura: Perna de personagem com sombra no chão: à esquerda a sombra tem bordas em degraus, à direita degraus menores](https://revisao-cg.karolayne.com/img/rc-sm-res.webp)

A mesma sombra com um shadow map de 800 × 600 e de 1600 × 1200. a) Que defeito se vê na borda da sombra e qual é a causa? b) Aumentar a resolução resolve sempre? c) Que outras soluções existem?

**Resposta:**

**a)** A borda sai em **degraus** (serrilhado da sombra). O shadow map é uma imagem: cada texel guarda a profundidade de uma área da cena vista pela luz, e todos os pixels da tela que caem nessa área recebem a mesma resposta de "sombra ou luz". Quando um texel cobre vários pixels da tela, o contorno vira blocos.

**b)** Não. Dobrar a resolução diminui os degraus pela metade e custa quatro vezes a memória, e o problema volta quando a câmera chega perto da sombra ou quando a luz cobre uma área grande.

**c)** Filtrar a borda (PCF, VSM), ajustar o frustum da luz só ao que a câmera vê, e distribuir melhor a resolução: shadow maps em cascata (CSM) ou a deformação perspectiva (PSM, LiSPSM), que dão mais texels perto da câmera.

[Figura: A mesma sombra com amostragem pontual, PCF de uma amostra e PCF de 16 amostras, cada vez mais suave](https://revisao-cg.karolayne.com/img/rc-pcf.webp)

A mesma sombra com amostragem pontual, PCF de 1 amostra e PCF de 16 amostras. Explique como o PCF funciona e por que não se pode simplesmente borrar o shadow map.

**Resposta:**

O **PCF** (Percentage-Closer Filtering) faz o teste de sombra em várias amostras vizinhas do shadow map e tira a **média dos resultados** (cada um é 0 ou 1). Na borda, parte das amostras dá sombra e parte dá luz, e o pixel fica com um valor intermediário: a borda fica suave. Com 1 amostra, o hardware já mistura os 4 texels vizinhos (por isso melhora um pouco); com 16, fica bem suave, mas custa 16 leituras por pixel.

Não se pode borrar (ou filtrar com bilinear) as **profundidades** do shadow map porque a média de profundidades não é uma profundidade de verdade: na borda de um objeto, mistura o objeto com o chão e dá um valor no meio do ar, e o teste continua sendo um sim ou não. É preciso filtrar o *resultado* do teste, não a profundidade. O VSM contorna isso guardando valores que podem ser filtrados.

[Figura: Cena com uma espiral azul e a sua sombra em degraus grandes no chão, perto da câmera](https://revisao-cg.karolayne.com/img/sim-sombra-perto.webp)

A sombra da espiral fica em blocos grandes, embora o shadow map tenha boa resolução e as sombras distantes estejam boas. Por que isso acontece perto da câmera e como resolver?

**Resposta:**

É o **aliasing perspectivo**. O shadow map distribui os texels por igual na área que a luz enxerga, mas a câmera, por causa da perspectiva, dá muitos pixels ao que está perto e poucos ao que está longe. Perto da câmera, um único texel cobre muitos pixels e vira um bloco visível. As soluções põem mais resolução perto do olho: as **cascatas** (CSM), que dividem o frustum da câmera em fatias, cada uma com o seu shadow map, e a deformação do espaço da luz (PSM, LiSPSM, LogPSM).

### Conteúdo vizinho

Shadow map × shadow volume?

**Resposta:**

O **shadow map** é uma imagem de profundidade feita da luz: serve para qualquer geometria, tem custo previsível e permite sombras suaves por filtragem, mas sofre com resolução, acne e aliasing. O **shadow volume** estende a silhueta dos objetos para longe da luz, formando volumes, e conta no stencil quantas vezes se entra e sai deles: a sombra sai perfeita, com bordas nítidas, mas exige malhas fechadas e calcular silhuetas, e o custo de preenchimento é alto e varia com a cena.

Como fazer sombra suave cujo tamanho da penumbra depende da distância (PCSS)?

**Resposta:**

O **PCSS** (Percentage-Closer Soft Shadows) faz três passos: procura no shadow map os oclusores em volta do ponto e calcula a profundidade média deles; estima a largura da penumbra pelo tamanho da luz e pela distância entre oclusor e receptor (semelhança de triângulos); e aplica um PCF com esse tamanho. Perto do ponto de contato, a sombra é dura; longe, fica suave, como na realidade.

Como uma sombra é projetada num plano (sombra planar), e quais os limites?

**Resposta:**

Uma matriz de projeção achata o objeto sobre o plano do chão, a partir da posição da luz, e ele é desenhado de novo em cor escura. É simples, mas só funciona sobre planos, não faz um objeto sombrear a si mesmo nem outros objetos, precisa do stencil para não sair do chão nem escurecer duas vezes o mesmo pixel, e dá sombra "ao contrário" se a luz estiver abaixo do objeto.

### Figuras dos slides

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

[Figura: Elefante com sombra em duas configurações de bias](https://revisao-cg.karolayne.com/img/sh-bias-extremos.webp)

À esquerda e à direita, o bias está errado de formas opostas. Quais?

**Resposta:**

**Pouco bias**: acne (z-fighting) sobre a superfície. **Muito bias**: a sombra se descola do objeto e a luz vaza na base (light leaking, "Peter Panning"). A solução é o bias pela inclinação (slope-scale, `glPolygonOffset`), que dá pouco bias onde a superfície encara a luz e mais onde ela está inclinada.

[Figura: Sombra de árvore em blocos](https://revisao-cg.karolayne.com/img/sh-res512.webp) [Figura: Sombra de árvore média](https://revisao-cg.karolayne.com/img/sh-res1024.webp) [Figura: Sombra de árvore nítida](https://revisao-cg.karolayne.com/img/sh-res2048.webp)

[Figura: Luz de cima, árvores e câmera: sombra okay longe e aliased perto](https://revisao-cg.karolayne.com/img/sh-persp.webp)

Por que a sombra fica boa longe da câmera e em blocos perto dela?

**Resposta:**

É o **aliasing perspectivo**. Os texels do shadow map têm o mesmo tamanho no mundo todo, mas, perto da câmera, um texel cobre muitos pixels da tela. A solução é pôr mais texels perto do olho: **warping** (PSM, LiSPSM, LogPSM) ou **cascatas** (CSM).

[Figura: Mesma cena com sombra em blocos, sombra melhor e sombra lisa](https://revisao-cg.karolayne.com/img/sh-logpsm.webp)

Mesma cena com shadow map padrão, LiSPSM e LogPSM. O que cada uma faz?

**Resposta:**

**Padrão**: blocos grandes perto da câmera. **LiSPSM**: aplica uma perspectiva no espaço da luz antes de renderizar o shadow map, dando mais resolução perto do olho; melhora, mas ainda serrilha. **LogPSM**: perspectiva + transformação logarítmica, com erro quase constante em toda a distância. É o melhor resultado, mas exige rasterização logarítmica, que o hardware não tem.

[Figura: Frustum dividido em partes com amostragem colorida](https://revisao-cg.karolayne.com/img/sh-csm-split.webp) [Figura: Cena colorida por cascata](https://revisao-cg.karolayne.com/img/sh-csm.webp)

[Figura: Rua colorida por cascata com partições fixas e com partições ajustadas](https://revisao-cg.karolayne.com/img/sh-sdsm.webp)

CSM padrão × Sample Distribution Shadow Maps: qual a diferença?

**Resposta:**

No CSM padrão, as partições são fixas (escolhidas para vistas típicas). No **SDSM**, elas são calculadas a cada quadro a partir das profundidades realmente visíveis, então nenhuma cascata é gasta com espaço vazio e a resolução fica onde há geometria.

[Figura: Sombra de árvore sem filtragem](https://revisao-cg.karolayne.com/img/sh-res1024.webp) [Figura: Sombra de árvore com filtragem linear](https://revisao-cg.karolayne.com/img/sh-linear.webp)

[Figura: Sombra com PCF 4x4](https://revisao-cg.karolayne.com/img/sh-pcf16.webp) [Figura: Sombra com PCF de 12 amostras aleatórias](https://revisao-cg.karolayne.com/img/sh-pcf-rand.webp)

[Figura: Mesma cena com shadow map, PCF bilinear e VSM](https://revisao-cg.karolayne.com/img/sh-vsm-comp.webp)

Shadow map × PCF bilinear × VSM: qual a diferença?

**Resposta:**

O **shadow map** puro é duro e serrilhado. O **PCF** suaviza, mas precisa de muitas amostras por pixel para uma penumbra larga. O **VSM** guarda a profundidade e o quadrado dela, que podem ser desfocados como qualquer textura, e usa a desigualdade de Chebyshev para estimar, pela média e pela variância, quanta luz chega ao ponto. A penumbra é larga e o custo é constante, independente do tamanho do filtro.

[Figura: Bule com luz vazando dentro da sombra](https://revisao-cg.karolayne.com/img/sh-bleeding.webp)

Que defeito do VSM aparece aqui, e como corrigir?

**Resposta:**

**Light bleeding**: com dois oclusores a profundidades muito diferentes, a variância fica grande e a desigualdade de Chebyshev deixa a luz vazar dentro da sombra. As correções são cortar os valores baixos (tudo abaixo de um limite vira sombra total), o que endurece a sombra, ou trocar por ESM ou Convolution Shadow Maps.

[Teoria: sombras →](https://revisao-cg.karolayne.com/sombras.html)

## 6. Reflexos, relevo e espelhos

### Como cai na prova

[Figura: Parede de tijolos com normal mapping e com parallax mapping; na segunda os tijolos parecem mais fundos](https://revisao-cg.karolayne.com/img/rc-parallax.webp)

A mesma parede de tijolos com normal mapping e com parallax mapping. Explique a diferença entre as técnicas e o que cada uma consegue mostrar.

**Resposta:**

O **normal mapping** só troca a normal em cada pixel: a luz desenha o relevo, mas a textura fica "colada" na superfície plana e, olhando de lado, percebe-se que é chato. O **parallax mapping** usa também um mapa de alturas e **desloca a coordenada de textura** conforme a direção de visão: as partes altas parecem se mover mais que as fundas, e o rejunte parece afundado de verdade. Os dois são ilusões: a silhueta continua plana e o parallax falha em ângulos muito rasantes. Para mudar a geometria de fato, usa-se displacement mapping.

[Figura: Dinossauro verde sobre piso espelhado: à esquerda o reflexo aparece fora do piso, à direita só dentro dele](https://revisao-cg.karolayne.com/img/am-espelho-vaza.webp)

Um espelho plano no chão foi feito redesenhando a cena refletida. a) Que erro aparece à esquerda? b) Que técnica dá o resultado da direita e como ela funciona?

**Resposta:**

**a)** O reflexo foi desenhado na tela inteira, então "vaza" para fora do piso espelhado e aparece no fundo.

**b)** O **stencil buffer**. Primeiro desenha-se só o espelho, marcando no stencil os pixels que ele ocupa. Depois desenha-se a cena refletida (multiplicada pela matriz de reflexão no plano do espelho) com o teste de stencil: só passa onde está marcado. Por fim, desenha-se o espelho semitransparente por cima e a cena normal. Também é preciso inverter a ordem dos vértices (a reflexão troca o lado das faces) e cortar o que está atrás do espelho.

### Conteúdo vizinho

Cube map × sphere map × latitude-longitude?

**Resposta:**

**Sphere map**: uma foto de uma esfera espelhada; uma imagem só, mas depende do ponto de vista, tem o fundo espremido na borda e interpola mal. **Lat-long** (equirretangular): o ambiente num retângulo, como um mapa-múndi; fácil de obter de fotos panorâmicas, mas estica os polos e exige funções trigonométricas. **Cube map**: 6 imagens nas faces de um cubo; distorção pequena, leitura direta pela direção, suporte nativo no hardware e serve para qualquer ponto de vista. É o padrão.

Como se faz a refração com mapa de ambiente, e o que é o efeito Fresnel?

**Resposta:**

Em vez de refletir a direção do olho na normal, ela é **desviada** ao entrar no material, de acordo com a razão entre os índices de refração (lei de Snell), e lê-se o mapa de ambiente nessa direção. Com uma refração só, é uma aproximação (ignora a saída pelo outro lado). O **Fresnel** diz quanto é refletido e quanto é refratado: de frente, quase tudo passa; de raspão, quase tudo reflete (como a água de um lago). Mistura-se o reflexo e a refração com esse peso.

Bump mapping de Blinn × normal mapping × displacement mapping?

**Resposta:**

**Bump de Blinn**: um mapa de alturas em tons de cinza; a variação da altura entre texels vizinhos inclina a normal. **Normal map**: guarda a normal pronta em RGB, no espaço tangente; uma leitura por pixel e mais precisão. Os dois só mudam a luz. **Displacement**: move os vértices de verdade pelo mapa de alturas (precisa de malha densa ou tesselação); muda a silhueta e projeta sombra, mas é bem mais caro.

### Figuras dos slides

[Figura: Bule refletindo e bule refratando o ambiente](https://revisao-cg.karolayne.com/img/am-bules.webp)

Os dois bules usam o mapa de ambiente. Qual vetor cada um usa para ler o mapa?

**Resposta:**

O **refletor** usa a direção do olho refletida na normal, como uma bola batendo na tabela do bilhar. O **transparente** usa a direção desviada ao entrar no material, pela lei de Snell (o desvio depende da razão entre os índices de refração do ar e do material). Em geral, só a primeira refração é calculada, porque a segunda é cara. O mapa de ambiente supõe que o ambiente está muito longe, então não há paralaxe nem autorreflexo.

[Figura: Sphere map interpolado corretamente e linearmente](https://revisao-cg.karolayne.com/img/am-sphere-interp.webp)

Por que o "Linear" saiu errado no sphere map?

**Resposta:**

O sphere map é um mapeamento **não linear**, mas o rasterizador interpola as coordenadas de textura linearmente entre os vértices, e os texels lidos ficam errados. As soluções são calcular a coordenada por pixel, subdividir os polígonos ou usar cube map.

[Figura: Sphere map: foto de uma esfera espelhada](https://revisao-cg.karolayne.com/img/am-sphere.webp) [Figura: Cube map desdobrado em seis faces](https://revisao-cg.karolayne.com/img/am-cubo.webp)

[Figura: Parede de jogo sem e com normal map](https://revisao-cg.karolayne.com/img/am-normalmap-jogo.webp)

Sem e com normal map: o que muda, e o que continua igual?

**Resposta:**

O normal map troca a normal por pixel (guardada no espaço tangente, TBN), então a iluminação mostra relevo sem adicionar geometria. A **silhueta** e as sombras do relevo continuam planas, porque a geometria não mudou. Para isso, é preciso displacement mapping.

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

[Teoria: mapeamento de ambiente →](https://revisao-cg.karolayne.com/ambiente.html)

## 7. Animação

### Como cai na prova

[Figura: Tubo listrado torcido quase meia volta: em A o meio do tubo se estrangula até quase sumir, em B o tubo torce mantendo a grossura](https://revisao-cg.karolayne.com/img/sim-lbs.webp)

Um tubo com dois ossos: a metade da direita foi torcida quase meia volta em torno do seu eixo, e os vértices do meio têm pesos divididos entre os dois ossos. a) Que defeito aparece em A, e qual técnica de skinning o causa? b) Por que acontece? c) Que técnica gerou B?

**Resposta:**

**a)** O efeito **candy wrapper** (papel de bala): o meio do tubo se estrangula, como a ponta torcida de uma bala, até quase virar um ponto. É causado pelo **linear blend skinning** (LBS), o skinning comum.

**b)** No LBS, cada vértice é transformado pelos dois ossos e as duas **posições** resultantes são misturadas em linha reta pelos pesos. Com uma torção grande, as duas posições ficam em lados opostos do tubo, e a média delas cai perto do eixo: o vértice entra para dentro e o volume se perde. O mesmo acontece, em menor grau, nos cotovelos dobrados (o cotovelo "murcha").

**c)** **Dual quaternion skinning** (DQS). Em vez de misturar posições, mistura as **transformações** dos ossos (rotação e translação, guardadas como quatérnios duais) e aplica ao vértice a transformação resultante, que ainda é uma rotação de verdade. O vértice gira pelo caminho certo e a grossura se mantém. O custo é um pouco maior, e em algumas dobras o DQS faz o volume "inchar".

### Conteúdo vizinho

Por que usar quatérnios para rotações?

**Resposta:**

Um quatérnio de tamanho 1 representa uma rotação por um eixo e um ângulo, com 4 números. Não sofre gimbal lock, é compacto, compor rotações é barato, e é fácil de corrigir (basta normalizar, enquanto uma matriz acumula erros e deixa de ser rotação). E permite o **SLERP**: interpolar pelo arco, com velocidade angular constante. Interpolar matrizes elemento a elemento encolhe o objeto no meio do caminho.

LERP normalizado (NLERP) × SLERP?

**Resposta:**

O NLERP mistura os quatérnios em linha reta e normaliza o resultado: chega à rotação certa no fim, mas a velocidade não é constante (mais rápida no meio). O SLERP anda pelo arco com velocidade constante, mas é mais caro (usa senos). Para ângulos pequenos entre keyframes, a diferença é mínima, e muitos motores usam o NLERP. Em ambos, se os quatérnios estiverem em lados opostos, troca-se o sinal de um para ir pelo caminho curto.

Animação por keyframes de vértices (morph, MD2) × esqueleto?

**Resposta:**

Guardar todos os vértices em cada pose é simples e capta qualquer deformação (bom para rostos), mas ocupa muita memória e a interpolação linear encolhe as partes que giram. O **esqueleto** guarda só as transformações de dezenas de ossos por keyframe; a malha é deformada pelo skinning. Gasta muito menos memória, gira os membros sem encolher, permite misturar animações por parte do corpo e reaproveitar a animação em outros personagens com o mesmo esqueleto, ao custo de mais cálculo por quadro e do trabalho de rigging.

### Figuras dos slides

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

[Teoria: animação →](https://revisao-cg.karolayne.com/animacao.html)

## 8. Modelagem

### Como cai na prova

Explique a diferença entre representar um sólido por fronteira (B-rep), por CSG e por enumeração do espaço (voxels, octree), com uma vantagem de cada.

**Resposta:**

**B-rep** (fronteira): descreve só a casca, por vértices, arestas e faces (as malhas). Vantagem: é o que a GPU desenha, e é eficiente para exibir e editar a superfície. **CSG**: o sólido é uma árvore de operações booleanas (união, interseção, diferença) sobre primitivas (cubo, esfera, cilindro). Vantagem: é compacto, exato e fácil de editar em CAD (furar uma peça é subtrair um cilindro); para exibir, precisa ser convertido. **Enumeração do espaço**: o espaço é dividido em células (voxels), marcadas como cheias ou vazias, e a **octree** agrupa as regiões homogêneas para economizar. Vantagem: dá o interior (tomografias, simulação, terrenos destrutíveis) e operações booleanas fáceis; a desvantagem é a memória e o aspecto em blocos.

O que torna uma malha "manifold" e por que isso importa?

**Resposta:**

Numa malha **manifold**, cada aresta é compartilhada por exatamente duas faces (uma, se for borda) e a vizinhança de cada vértice é um disco: a superfície é bem comportada em todo lugar. Arestas com três faces ou vértices que só encostam por um ponto são **non-manifold**. Isso importa porque estruturas como a half-edge, operações booleanas, impressão 3D, cálculo de volume e a fórmula de Euler (vértices menos arestas mais faces igual a 2, para um sólido sem buracos) só funcionam em malhas manifold e fechadas.

### Conteúdo vizinho

Por que triângulos em tempo real, e quads na modelagem?

**Resposta:**

O triângulo é sempre plano e convexo, a interpolação nele é única, e o hardware é feito para ele. O artista modela em **quads** organizados em loops (anéis de faces), que seguem a forma e os músculos, deformam bem na animação e funcionam com subdivisão. Na exportação, tudo vira triângulos.

Para que serve a retopologia?

**Resposta:**

Esculturas digitais e escaneamentos têm milhões de polígonos desorganizados. A **retopologia** refaz por cima uma malha leve, de quads limpos, com loops nos lugares de deformação. Os detalhes da malha pesada são transferidos para texturas (normal map) por baking.

### Figuras dos slides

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

[Teoria: modelagem →](https://revisao-cg.karolayne.com/modelagem.html)

## 9. glTF e content pipeline

### Como cai na prova

O que é o glTF, como ele organiza um modelo e por que é chamado de "JPEG do 3D"?

**Resposta:**

É um formato aberto (do Khronos, o mesmo grupo do OpenGL) feito para **entregar** modelos 3D prontos para a GPU, e não para editá-los. Um arquivo JSON descreve a cena: os **nós** (a hierarquia, com as transformações), as **malhas** (cada uma com primitivas, que apontam para os atributos: posição, normal, UV, pesos), os **materiais** (PBR: cor base, metálico, rugosidade, normal map), as **texturas**, as **skins** (os ossos e as matrizes de bind) e as **animações** (keyframes por nó). Os dados pesados ficam em buffers binários, lidos por *bufferViews* e *accessors* que dizem o tipo e o formato, prontos para ir direto à GPU sem conversão. A versão `.glb` junta tudo num arquivo binário. É o "JPEG do 3D" porque é compacto, rápido de carregar e lido por todo mundo.

### Conteúdo vizinho

O que é o content pipeline de um jogo?

**Resposta:**

O caminho de um modelo desde a ferramenta de criação (Blender, Maya) até o motor: exportação, conversão para o formato do motor, compressão de texturas, geração de mipmaps e LODs, otimização da malha (ordem dos vértices, triangulação) e empacotamento. Formatos de edição (como .blend e .fbx) guardam tudo o que a ferramenta precisa; formatos de entrega (como o glTF) guardam só o que o motor precisa para desenhar.

Como o LOD é escolhido e o que é o popping?

**Resposta:**

Guardam-se versões do modelo com cada vez menos polígonos, e escolhe-se a versão pela distância ou pelo tamanho na tela. O **popping** é o salto visível quando o modelo troca de versão. Para escondê-lo, troca-se longe o bastante, mistura-se as duas versões por um instante (crossfade) ou usa-se LOD contínuo. Bem longe, pode-se trocar o modelo por um impostor (uma imagem plana).

### Figuras dos slides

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

[Teoria: glTF →](https://revisao-cg.karolayne.com/gltf.html)
