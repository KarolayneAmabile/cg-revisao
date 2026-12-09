<!-- Versão em Markdown de https://revisao-cg.karolayne.com/simulado.html (gerada por scripts/gerar-llms.mjs) -->

[Provas](https://revisao-cg.karolayne.com/provas.html)

# Simulado da substitutiva

Um palpite do que pode cair na prova substitutiva, que cobre as duas partes da matéria. As questões seguem o formato das provas de 2026, que foram mais teóricas: perguntas curtas sobre uma técnica e análise de imagens com defeito. Priorizei o que está ao lado do que já caiu e ainda não foi cobrado.

Como usar: separe **1h40**, responda no papel sem consultar nada e só depois abra os gabaritos. Cada gabarito traz a resposta do tamanho que dá para escrever na prova, o que não pode faltar nela e o motivo de a questão estar aqui. No fim da página, há o quadro do que já caiu em cada prova.

## Questão 1

> **Enunciado**
>
> No pipeline gráfico, cada vértice de um modelo passa pelas matrizes de Modelo (*Model*), de Visão (*View*) e de Projeção (*Projection*) antes de chegar à tela.
>
> a) Explique o papel de cada uma das três matrizes, dizendo em que espaço o vértice está antes e depois de cada uma.  
>  b) Por que essas transformações são representadas por matrizes 4 × 4 (coordenadas homogêneas), e não 3 × 3?  
>  c) Por que a ordem em que as matrizes são multiplicadas importa? Dê um exemplo.

**Gabarito:**

> **Resposta esperada**
>
> **a)** A **Model** leva o vértice do espaço do **objeto** (local, em que o modelo foi feito) para o espaço do **mundo**: posiciona, gira e escala cada objeto na cena, e cada objeto tem a sua. A **View** leva do **mundo** para o espaço da **câmera**: coloca a câmera na origem, olhando para o eixo z negativo. É montada com a posição do olho, o ponto observado e o vetor "para cima", e é a inversa da transformação que posicionaria a câmera no mundo. A **Projection** leva da **câmera** para o espaço de **recorte**: define o volume de visão (na perspectiva, o campo de visão, a razão de aspecto, o near e o far). Depois dela, a divisão pela quarta coordenada deixa tudo o que é visível no cubo de −1 a 1 (NDC), e o viewport converte para pixels da tela.
>
> **b)** Em 3D, a translação é uma soma e não pode ser escrita como multiplicação por uma matriz 3 × 3. Com a quarta coordenada, translação, rotação, escala e projeção viram todas multiplicações de matrizes 4 × 4, que podem ser **compostas numa só** e aplicadas a todos os vértices de uma vez. Pontos têm a quarta coordenada 1 e são transladados; direções têm 0 e não são. A projeção perspectiva também usa a quarta coordenada: guarda nela a profundidade, e a divisão por ela faz o que está longe ficar menor.
>
> **c)** Multiplicação de matrizes **não é comutativa**. Girar e depois transladar põe o objeto num lugar; transladar e depois girar faz o objeto girar em torno da origem e ir parar em outro lugar. Para girar um objeto em torno do seu próprio centro, é preciso levar o centro à origem, girar e trazer de volta. Com vetores coluna, a matriz mais à direita é a primeira a agir: projeção, vezes visão, vezes modelo, vezes o vértice.

**Não pode faltar:** os espaços de cada passagem (objeto, mundo, câmera, recorte); a translação como motivo das coordenadas homogêneas; um exemplo concreto de ordem trocada.

Por que pode cair: as matrizes caíram como conta nas Provas 1 de 2024 e G1. Em 2026, a prova trocou contas por conceito (a questão do pipeline). A versão conceitual das matrizes é o passo seguinte.

[Teoria: os espaços →](https://revisao-cg.karolayne.com/prova1.html#espacos) · [Teoria: coordenadas homogêneas →](https://revisao-cg.karolayne.com/prova1.html#transformacoes)

## Questão 2

> **Enunciado**
>
> Um dado foi texturizado com um **atlas**: as seis faces estão desenhadas lado a lado numa única imagem, sem espaço entre elas, e a textura usa mipmapping. Perto da câmera (A), o dado aparece correto. Visto de longe (B, ampliado para mostrar os pixels), surgem linhas de outras cores nas arestas. Em C, o atlas foi refeito e o problema sumiu.
>
> a) Explique a causa do defeito em B.  
>  b) O que provavelmente foi mudado no atlas para obter C?  
>  c) Cite uma vantagem de usar um atlas.

[Figura: Dado vermelho, azul e verde: perto, correto; de longe e ampliado, com linhas amarelas, roxas e cinza nas arestas; de longe com o atlas refeito, sem as linhas](https://revisao-cg.karolayne.com/img/simu-atlas.webp)

**Gabarito:**

> **Resposta esperada**
>
> **a)** É o **sangramento** (*bleeding*) entre as regiões do atlas. Cada nível do mipmap é a média de blocos de texels do nível anterior; nos níveis menores, os texels da borda de uma face já misturam texels da face **vizinha no atlas**, que não é a vizinha no dado. Além disso, a filtragem bilinear e a trilinear leem os texels em volta da coordenada, e na borda da região leem também o vizinho. Perto da câmera, usa-se o nível 0 e a mistura ocupa menos de um pixel. De longe, os níveis pequenos espalham a cor vizinha até as arestas.
>
> **b)** Foi colocada uma **margem** (*padding*, *gutter*) em volta de cada face, preenchida com a cor da própria borda, e as coordenadas de textura passaram a usar só a parte interna. A mistura passa a acontecer com a própria cor. A margem precisa crescer com o número de níveis de mipmap usados; outras opções são limitar o nível máximo do mipmap ou usar um *array* de texturas.
>
> **c)** O objeto inteiro (ou vários objetos) usa uma textura só: menos trocas de textura e menos chamadas de desenho, e um único arquivo para carregar.

**Não pode faltar:** o nome do defeito; que a mistura vem dos níveis do mipmap e da filtragem nas bordas das regiões; margem como correção.

Por que pode cair: o atlas do dado caiu em 2024 (vantagens e desvantagens), e o mipmap caiu na G1 e em 2026. Juntar os dois com uma imagem de defeito é exatamente o formato de 2026.

[Prova 1 de 2024: o dado →](https://revisao-cg.karolayne.com/prova1-2024.html#q1) · [Teoria: mipmap →](https://revisao-cg.karolayne.com/prova1.html#filtragem)

## Questão 3

> **Enunciado**
>
> As quatro esferas usam o modelo de iluminação de Phong, com a mesma luz direcional, a mesma câmera e a iluminação calculada por pixel. A esfera A é a referência; em B, C e D, **um único parâmetro** do material ou da iluminação foi alterado em relação a A. Identifique o parâmetro alterado em cada uma e explique o papel de cada termo do modelo.

[Figura: Quatro esferas laranja: A com brilho médio; B com brilho pequeno e intenso; C sem brilho; D com brilho e o lado escuro totalmente preto](https://revisao-cg.karolayne.com/img/simu-phong.webp)

**Gabarito:**

> **Resposta esperada**
>
> **B**: o **expoente de brilho** (*shininess*) aumentou. O brilho ficou menor e mais concentrado, como numa superfície mais polida (plástico liso, metal).
>
> **C**: o **coeficiente especular** foi zerado. Sem brilho, o material fica fosco, só com ambiente e difusa; a cor e o sombreamento difuso não mudam.
>
> **D**: a **luz ambiente** foi zerada. O lado oposto à luz fica totalmente preto, porque, no modelo local, o que não recebe luz direta não recebe nada.
>
> **Os termos**: a **ambiente** é uma luz constante, igual em toda a superfície, que imita a luz rebatida pelo ambiente. A **difusa** depende só do ângulo entre a normal e a direção da luz (mais forte de frente, nula de raspão) e é igual para qualquer observador: é a cor "fosca" do objeto. A **especular** depende do ângulo entre a direção em que a luz é refletida e a direção do olho: o brilho aparece onde o reflexo aponta para o observador e se move quando ele se move; o expoente controla o tamanho do brilho e o coeficiente, a intensidade.

**Não pode faltar:** os três parâmetros (expoente, coeficiente especular, ambiente); que a especular depende do observador e a difusa não.

Por que pode cair: o modelo de Phong caiu em 2026 só em texto, e Gouraud × Phong caiu na G1 com imagem. Uma comparação de imagens sobre os termos do modelo é a cara do formato novo.

[Teoria: Phong →](https://revisao-cg.karolayne.com/prova1.html#phong)

## Questão 4

> **Enunciado**
>
> Explique o que é *aliasing* em computação gráfica, por que ele acontece e como ele se manifesta nas bordas dos polígonos e nas texturas. Descreva duas técnicas de *antialiasing*, com uma vantagem e uma desvantagem de cada.

**Gabarito:**

> **Resposta esperada**
>
> **O que é e por que acontece**: a imagem é uma grade de pixels, e a cor de cada pixel é decidida por uma amostra da cena. Quando a cena tem detalhes menores que um pixel, a amostragem é insuficiente (o limite de Nyquist: só se representa bem o que varia no máximo a cada dois pixels), e esses detalhes aparecem como padrões falsos.
>
> **Como aparece**: nas **bordas**, como serrilhado (degraus de escada), linhas finas que viram tracejados e objetos pequenos que piscam quando a câmera se move. Nas **texturas**, na minificação: muitos texels caem num pixel e só um é lido, o que produz moiré e cintilação ao longe.
>
> **Técnicas** (duas, entre):
>
> - **Supersampling (SSAA)**: várias amostras por pixel, cada uma com a cor calculada, e a média. Vantagem: corrige tudo (bordas, texturas, brilhos). Desvantagem: o custo é multiplicado pelo número de amostras.
> - **MSAA**: várias amostras de cobertura e profundidade, mas a cor é calculada uma vez por pixel. Vantagem: bem mais barato, suaviza as bordas dos triângulos. Desvantagem: não resolve o aliasing dentro do triângulo (texturas, brilhos).
> - **Pós-processamento (FXAA, SMAA)**: detecta as bordas na imagem pronta e as suaviza. Vantagem: muito barato e independente da cena. Desvantagem: borra a imagem e falha em detalhes finos.
> - **Mipmap**, para texturas: pré-filtra a textura em versões menores. Vantagem: barato, só um terço a mais de memória. Desvantagem: borra superfícies vistas de raspão (pede o anisotrópico).

**Não pode faltar:** amostragem insuficiente como causa; um exemplo em borda e um em textura; duas técnicas com prós e contras.

Por que pode cair: todas as Provas 1 tiveram filtragem (o filtro do João em 2024, a textura borrada na G1, magnificação e minificação em 2026). O aliasing é o conceito por trás de tudo isso e está nos slides e no livro.

[Teoria: aliasing →](https://revisao-cg.karolayne.com/prova1.html#aliasing)

## Questão 5

> **Enunciado**
>
> Na animação 3D, as rotações das juntas de um personagem costumam ser armazenadas como **quatérnios**, e não como ângulos de Euler.
>
> a) Explique o problema de *gimbal lock* que ocorre com ângulos de Euler.  
>  b) Por que interpolar rotações componente a componente (com ângulos de Euler ou com matrizes) produz resultados ruins entre dois keyframes?  
>  c) Explique como o SLERP resolve a interpolação de rotações e compare-o com o LERP normalizado (NLERP).

**Gabarito:**

> **Resposta esperada**
>
> **a)** Com ângulos de Euler, a orientação é uma sequência de três rotações em torno de eixos, numa ordem fixa (como os anéis de um cardã). Quando a rotação do meio chega a 90°, os eixos da primeira e da terceira ficam **alinhados**: girar um ou o outro produz o mesmo movimento, e perde-se um grau de liberdade. Para girar na direção perdida, os três ângulos precisam mudar bruscamente.
>
> **b)** Interpolando **ângulos**, o caminho entre duas orientações não é o mais curto, sai torto, tem velocidade irregular e pode dar voltas desnecessárias (de 350° para 10°, passa por 180°). Interpolando **matrizes** elemento a elemento, a média de duas rotações não é uma rotação: o objeto encolhe e se deforma no meio do caminho.
>
> **c)** Um quatérnio de tamanho 1 representa uma rotação (um eixo e um ângulo) com 4 números, como um ponto sobre uma esfera em 4 dimensões. O **SLERP** interpola pelo **arco** dessa esfera: todo resultado intermediário é uma rotação válida, o caminho é o mais curto (trocando o sinal de um dos quatérnios, se necessário) e a **velocidade angular é constante**. O **NLERP** interpola em linha reta e normaliza: percorre o mesmo caminho e é mais barato, mas a velocidade não é constante (mais rápida no meio). Com keyframes próximos, a diferença é pequena, e muitos motores usam o NLERP.

**Não pode faltar:** eixos alinhados e perda de um grau de liberdade; deformação ao interpolar matrizes; arco e velocidade constante no SLERP.

Por que pode cair: animação caiu em todas as Provas 2 (tempo e glTF em 2024; MD2 e skinning em 2025; morph targets, keyframes e rigging em 2026). A interpolação de rotações apareceu dentro da resposta de keyframes de 2026, mas nunca como questão própria, e os slides dedicam várias figuras a ela.

[Teoria: Euler →](https://revisao-cg.karolayne.com/animacao.html#euler) · [Teoria: quatérnios →](https://revisao-cg.karolayne.com/animacao.html#quaternios)

## Questão 6

> **Enunciado**
>
> Uma **sombra planar** foi feita projetando a geometria da mesa sobre o plano do chão, a partir da posição da luz, e desenhando o resultado em preto semitransparente. A imagem A tem dois defeitos que não aparecem em B.
>
> a) Identifique os dois defeitos de A e explique a causa de cada um.  
>  b) Que recurso do pipeline foi usado para obter B, e como?  
>  c) Cite duas limitações da sombra planar em relação ao shadow mapping.

[Figura: Mesa azul sobre um chão claro: em A a sombra passa da borda do chão e fica no ar, e é mais escura onde as partes se sobrepõem; em B a sombra fica só no chão e uniforme](https://revisao-cg.karolayne.com/img/simu-planar.webp)

**Gabarito:**

> **Resposta esperada**
>
> **a)** **A sombra passa da borda do chão** e fica "flutuando" sobre o fundo: a projeção achata a geometria sobre o plano infinito do chão, e nada a limita ao polígono do chão. **A sombra é mais escura em algumas regiões** (mistura dupla): cada triângulo projetado é misturado sobre o que já foi desenhado. Num sólido, cada ponto da sombra é coberto por pelo menos duas faces (a de cima e a de baixo do tampo), e onde o pé e o tampo se sobrepõem, por mais ainda. O mesmo pixel é escurecido várias vezes.
>
> **b)** O **stencil buffer**. Primeiro desenha-se o chão, gravando 1 no stencil nos pixels dele. Depois desenha-se a sombra com o teste "só onde o stencil vale 1", e cada pixel de sombra desenhado troca o stencil para 0 (ou o incrementa). Assim, a sombra fica só dentro do chão e cada pixel é escurecido uma vez. Também se usa um deslocamento de profundidade (`glPolygonOffset`) para a sombra, que está no mesmo plano do chão, não piscar com ele (z-fighting).
>
> **c)** Duas entre: só funciona sobre **planos** (não projeta em superfícies curvas nem em outros objetos); o objeto **não sombreia a si mesmo**; a geometria precisa ser redesenhada para cada plano e cada luz; a sombra é dura; com a luz abaixo do topo do objeto, aparece uma sombra falsa (antissombra).

**Não pode faltar:** os dois defeitos com as causas; o stencil limitando ao chão e evitando a mistura repetida.

Por que pode cair: sombras caíram em todas as Provas 2, sempre com shadow mapping (lanterna em 2024, PCF e VSM em 2025, acne e bias em 2026). A sombra planar e o stencil estão nos slides e são a parte das sombras ainda não cobrada; o formato "defeito, causa e correção" repete o do acne de 2026.

[Teoria: sombras planares →](https://revisao-cg.karolayne.com/sombras.html#planares)

## Questão 7

> **Enunciado**
>
> As três esferas foram renderizadas com o mesmo mapa de ambiente (um céu e um chão xadrez ao infinito), lido em cada pixel numa direção calculada no fragment shader.
>
> a) Que direção é usada em A e em B, e que tipo de material cada uma simula?  
>  b) C combina as duas: explique o efeito Fresnel e por que ele deixa C mais realista.  
>  c) Que limitação do mapeamento de ambiente impede que a esfera reflita corretamente um objeto que estivesse logo ao lado dela?

[Figura: Três esferas sobre um fundo de céu e chão xadrez: A espelhada, B transparente com o chão distorcido dentro, C transparente no centro e espelhada nas bordas](https://revisao-cg.karolayne.com/img/simu-env.webp)

**Gabarito:**

> **Resposta esperada**
>
> **a)** A usa a **reflexão**: a direção do olho é refletida em torno da normal, e lê-se o ambiente nessa direção. Simula um espelho ou metal cromado (o céu aparece em cima e o chão embaixo, comprimidos nas bordas). B usa a **refração**: a direção do olho é desviada ao entrar no material, de acordo com a razão entre os índices de refração (lei de Snell; vidro, cerca de 1,5). Simula vidro ou água; em geral, só a primeira refração é calculada, o que é uma aproximação.
>
> **b)** Pelo **efeito Fresnel**, a fração da luz que é refletida depende do ângulo de visão: olhando de frente, quase tudo atravessa e a reflexão é fraca; de raspão, quase tudo é refletido. C mistura reflexão e refração com esse peso: o centro é transparente e as bordas são espelhadas, como um copo d'água ou a superfície de um lago.
>
> **c)** O mapa de ambiente supõe que o ambiente está **infinitamente longe**: só a direção importa, e a posição do ponto é ignorada. Objetos próximos aparecem no lugar errado (ou nem aparecem, se não estiverem no mapa), e o objeto não reflete a si mesmo. Para objetos que se movem, renderiza-se o cube map a partir da posição do objeto a cada quadro (cube map dinâmico, como no carro da Prova 2 de 2025); para exatidão, ray tracing.

**Não pode faltar:** reflexão × refração e o material de cada uma; Fresnel dependendo do ângulo; ambiente infinitamente distante como limitação.

Por que pode cair: mapeamento de ambiente caiu em 2025 (reflexo no carro, com cube map) e em 2026 (sphere mapping). Refração e Fresnel estão nos mesmos slides e são a próxima peça do assunto.

[Teoria: refração →](https://revisao-cg.karolayne.com/ambiente.html#refracao) · [Teoria: cube map →](https://revisao-cg.karolayne.com/ambiente.html#cubo)

## Questão 8

> **Enunciado**
>
> Uma peça mecânica com um furo pode ser representada por fronteira (*B-rep*), por geometria sólida construtiva (*CSG*) ou por enumeração espacial (*voxels* ou *octree*).
>
> a) Explique como cada representação descreve o objeto.  
>  b) Para cada uma, cite uma vantagem e uma desvantagem.  
>  c) Qual delas a GPU desenha diretamente, e o que é preciso fazer com as outras para exibi-las?

**Gabarito:**

> **Resposta esperada**
>
> **a)** **B-rep**: descreve só a superfície, por vértices, arestas e faces e por quem se liga a quem (a malha poligonal). **CSG**: uma árvore com primitivas nas folhas (cubo, cilindro, esfera) e operações booleanas e transformações nos nós; a peça é "um bloco menos um cilindro". **Enumeração espacial**: o espaço é dividido em células (voxels), marcadas como cheias ou vazias; a **octree** divide o cubo em 8 e só continua subdividindo as células parcialmente cheias, economizando memória.
>
> **b)**
>
> - **B-rep**: + é o que se desenha, eficiente, permite texturas e edição local da superfície; − operações booleanas são difíceis, é preciso garantir que a malha seja válida (fechada, manifold) e o interior não é representado.
> - **CSG**: + compacto, exato, sempre válido e fácil de editar (mudar o raio do furo); testar se um ponto está dentro é fácil; − para exibir, é preciso avaliar a árvore, e formas orgânicas são difíceis de descrever.
> - **Voxels e octree**: + representam o interior (tomografias, simulação), booleanas triviais, bons para terrenos destrutíveis; − a memória cresce muito com a resolução, e superfícies inclinadas ficam em degraus.
>
> **c)** A GPU desenha **triângulos**, ou seja, a B-rep triangulada. A CSG precisa ser convertida em malha (avaliando a árvore) ou desenhada por ray casting. Os voxels precisam ter a superfície extraída como malha (por exemplo, com o marching cubes) ou ser desenhados por ray marching ou como cubos.

**Não pode faltar:** superfície × árvore de booleanas × células; uma vantagem e uma desvantagem de cada; triângulos como o que a GPU desenha.

Por que pode cair: em 2026 caiu a malha poligonal, que é a B-rep. O capítulo de modelagem dos slides compara as representações, com figuras de CSG, octree e voxels, que ainda não caíram.

[Teoria: comparação das representações →](https://revisao-cg.karolayne.com/modelagem.html#comparacao)

## Como o simulado foi montado

As seis provas anteriores, por assunto, e a aposta para cada um. É um palpite: as provas de 2026 já mostraram que o formato pode mudar.

| Assunto | Já caiu | Aposta |
| --- | --- | --- |
| Matrizes e câmera | Conta das matrizes (P1 2024, P1 G1) | Versão conceitual (Q1) |
| Texturas | Dado e atlas (P1 2024), rua (P1 G1), mirrored repeat (P1 2026) | Defeito do atlas com mipmap (Q2) |
| Iluminação | Gouraud × Phong (P1 G1), Phong (P1 2026) | Efeito de cada parâmetro (Q3) |
| Filtragem | Filtro do João (P1 2024), textura borrada (P1 G1), magnificação e minificação (P1 2026) | Aliasing em geral (Q4) |
| Animação | Tempo e glTF (P2 2024), MD2 e skinning (P2 2025), morph, keyframes e rigging (P2 2026) | Quatérnios e gimbal lock (Q5) |
| Sombras | Lanterna (P2 2024), PCF e VSM (P2 2025), acne e bias (P2 2026) | Sombra planar e stencil (Q6) |
| Ambiente | Cube map no carro (P2 2025), normal map e sphere map (P2 2026) | Refração e Fresnel (Q7) |
| Modelagem e glTF | LOD e streaming (P2 2025), malha poligonal (P2 2026) | Representações de sólidos (Q8) |

**Também vale revisar**, porque são vizinhos diretos do que já caiu: shadow volumes e cascatas (CSM); o candy wrapper do skinning linear e o dual quaternion; z-buffer e z-fighting; normais com escala não uniforme; interpolação com correção perspectiva; estrutura do glTF. Todos estão na [Revisão completa](https://revisao-cg.karolayne.com/revisao-completa.html).
