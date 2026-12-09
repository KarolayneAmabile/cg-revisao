<!-- Versão em Markdown de https://revisao-cg.karolayne.com/revisao.html (gerada por scripts/gerar-llms.mjs) -->

Revisão rápida

# Revisão básica

Só o que caiu nas Provas 2 de 2024 e 2025, em pergunta e resposta curta. Tente responder antes de abrir.

**Siglas desta página:**

- **PCF**, Percentage-Closer Filtering: suaviza a borda da sombra testando várias amostras vizinhas do shadow map e tirando a média.
- **VSM**, Variance Shadow Map: guarda média e variância da profundidade para estimar a fração de luz; dá sombras bem suaves com custo fixo.
- **ESM**, Exponential Shadow Map: guarda uma exponencial da profundidade; alternativa ao VSM com menos vazamento de luz.
- **fps**, frames per second: quantos quadros a máquina desenha por segundo.
- **Δt**, delta time: o tempo real passado desde o quadro anterior; é o que faz a animação andar no ritmo do relógio.
- **LERP**, Linear Interpolation: mistura dois valores em linha reta; usada para posição e escala.
- **SLERP**, Spherical Linear Interpolation: interpola rotações (quatérnios) pelo arco da esfera, com velocidade constante.
- **glTF**, GL Transmission Format: formato aberto de modelos 3D feito para ir direto para a GPU (o "JPEG do 3D").
- **MD2**: formato de modelo do jogo Quake 2; guarda a animação como posições de todos os vértices em cada keyframe.
- **LOD**, Level of Detail: versões mais simples do modelo, usadas quando ele está longe ou pequeno na tela.
- **FOV**, Field of View: o ângulo de abertura da câmera.
- **CPU** / **GPU**: o processador principal / a placa de vídeo, que desenha.

## Shadow map e a lanterna

Como funciona o shadow mapping?

**Resposta:**

1. **Passada da luz**: renderiza-se a cena do ponto de vista da luz e guarda-se só a profundidade (o shadow map).
2. **Passada da câmera**: cada fragmento é levado ao espaço da luz (pela matriz da câmera da luz, e convertido para as coordenadas de textura do shadow map) e a sua profundidade é comparada com a guardada. Se for maior, há algo mais perto da luz: **sombra**.

Por que a região iluminada termina numa reta (fica "quadrada")?

**Resposta:**

O shadow map é uma **textura retangular**, renderizada com o **frustum da luz**. Só há profundidade dentro desse frustum. Fora dele, a coordenada cai fora da textura e o resultado é escuro. A borda é a reta onde um plano lateral do frustum corta o chão.

Como transformar em uma lanterna (contorno circular)?

**Resposta:**

Com uma **máscara** (textura projetiva, "cookie"): uma textura preta com um círculo branco de borda gaussiana, feita na CPU (o processador) ou na GPU (a placa de vídeo, num shader). Na passada da câmera, lê-se a máscara nas mesmas coordenadas usadas para o shadow map, e a luz que chega ao ponto é multiplicada por ela: fora do círculo, a máscara é preta e só sobra a luz ambiente. A reta continua lá, mas fica fora do círculo. Outra opção é um spot light (luz em cone, que só ilumina dentro de um ângulo de corte).

Acne e bias, em uma linha cada.

**Resposta:**

**Acne**: listras de autossombreamento, porque cada texel guarda uma única profundidade. **Bias**: empurra a profundidade um pouco; pouco bias deixa acne, muito bias descola a sombra do objeto, que parece flutuar (Peter Panning, como o Peter Pan). O ideal é o bias pela inclinação (slope-scale): pequeno onde a superfície encara a luz, maior onde ela está inclinada.

## Sombras suaves: PCF e VSM

O que é PCF (Percentage-Closer Filtering) e qual o seu problema?

**Resposta:**

O **Percentage-Closer Filtering** faz o teste de sombra em várias amostras vizinhas e tira a média dos resultados (0 ou 1), o que dá uma borda suave. O problema é o custo: uma penumbra larga precisa de muitas amostras por pixel.

Descreva o algoritmo do VSM (Variance Shadow Map).

**Resposta:**

1. **Ideia**: em vez de uma profundidade só, guardar a média e a variância das profundidades de cada região, o que permite desfocar o mapa e obter penumbras largas e baratas.
2. **Passada da luz**: grava a profundidade e o quadrado dela e desfoca o mapa (gaussiano ou mipmap), porque esses momentos podem ser filtrados.
3. **Passada da câmera**: uma única leitura (já filtrada) dá a média das profundidades daquela região e a média dos seus quadrados; com as duas, sai a **variância**, que diz o quanto as profundidades variam ali. Se o ponto está mais perto da luz do que a média, está iluminado. Se está mais longe, a desigualdade de Chebyshev usa a média e a variância para estimar a chance de ele estar iluminado: quanto mais longe da média e menor a variância, mais escuro. Como o resultado é uma fração, e não um sim ou não, a borda da sombra sai suave.
4. O custo é constante, não importa o tamanho da penumbra. Use textura em ponto flutuante.

Qual o problema do VSM e as soluções?

**Resposta:**

**Light bleeding**: oclusores a profundidades muito diferentes dão uma variância grande, e a luz vaza dentro da sombra. As soluções são cortar os valores baixos (tudo abaixo de um limite vira sombra total e o resto é reescalado), o que deixa a sombra mais dura, ou trocar por **ESM** (Exponential Shadow Map, que guarda uma exponencial da profundidade que também pode ser filtrada e vaza menos) ou por Convolution Shadow Map (aproxima o teste de sombra por uma série de Fourier).

## Animação pelo tempo

Um emote de 3 s tem 60 quadros e keyframes em 0, 15, 30, 45 e 60. Como a variação de fps (frames per second, quadros desenhados por segundo) afeta a animação, e como garantir os 3 s?

**Resposta:**

São 20 quadros de animação por segundo (keyframe a cada 0,75 s). Se a animação avança um quadro a cada quadro renderizado, a sua duração depende do hardware (a 60 fps dura 1 s; a 15 fps, 4 s). A solução é animar pelo **tempo**: a cada quadro, soma-se ao relógio da animação o tempo real passado desde o quadro anterior (o delta time); o quadro de animação é o relógio vezes 20 (com fração), e a pose é interpolada entre os keyframes vizinhos. No Three.js: `mixer.update(delta)` (o AnimationMixer avança as animações do objeto pelo delta).

A 15 fps, como se obtém a pose depois de 1 s?

**Resposta:**

Cada quadro renderizado avança cerca de 1,33 quadro de animação (**frame skipping**: alguns quadros nunca são exibidos). Em 1 s, o relógio marca 1,0 s, que é o quadro 20, entre os keyframes 15 e 30 (K15 e K30): andou 5 dos 15 quadros entre eles, ou seja, está a **um terço** do caminho. O quadro 20 não está guardado. Para cada osso, faz-se LERP (Linear Interpolation, em linha reta) da translação e SLERP (Spherical Linear Interpolation, pelo arco da esfera, própria para rotações em quatérnio) da rotação, a um terço do caminho. Depois compõe-se a hierarquia de ossos (pai × filho) e aplica-se o skinning, que deforma a malha conforme os ossos.

## Animação no glTF

O mesmo emote num avatar glTF (GL Transmission Format, o formato de modelos 3D feito para ir direto para a GPU): como se calcula a pose em 1,0 s?

**Resposta:**

1. No glTF, a animação é feita de **canais** (qual nó e qual propriedade animar: translation, rotation ou scale) e **samplers** (os instantes dos keyframes no `input`, os valores no `output` e o modo de interpolação). Para cada canal, procura-se no `input` o par de keyframes em volta de 1,0 s: 0,75 s e 1,5 s. 1,0 s está a um terço do caminho entre eles.
2. Interpola-se conforme o modo: **LINEAR** (LERP em translação e escala, SLERP no quatérnio) ou **STEP** (fica o valor de 0,75 s).
3. Monta-se a matriz local, compõe-se a hierarquia (a matriz global de cada osso é a do pai vezes a sua local) e multiplica-se pela **inverse bind matrix** da skin, que leva o vértice da pose de referência (pose em T) para o espaço do osso.
4. No vertex shader, cada vértice soma as matrizes das juntas de `JOINTS_0`, ponderadas por `WEIGHTS_0`: atributos do vértice que dizem quais juntas o influenciam (até 4) e com que peso.

## MD2, transição e skinning

Como o MD2 (formato de modelo do Quake 2, com animação vértice a vértice) anima entre dois keyframes?

**Resposta:**

Cada keyframe guarda a posição de **todos os vértices**. Pelo tempo, calcula-se em que fração do caminho se está entre o keyframe atual e o próximo (de 0 a 1), e cada vértice (e normal) é colocado entre a sua posição no keyframe atual e no próximo, nessa proporção: com metade do caminho, fica no meio do caminho. Quando a fração chega a 1, passa-se ao keyframe seguinte.

Como fazer a transição suave de correr para andar?

**Resposta:**

As duas animações continuam tocando, cada uma com o seu tempo, e o resultado é a mistura das duas, com o peso da nova subindo de 0 a 1 durante a transição (**crossfade**: uma animação vai sumindo enquanto a outra vai entrando). Os ciclos precisam estar na mesma fase (o mesmo pé à frente).

O que muda com skinning?

**Resposta:**

Os keyframes guardam a transformação de cada **osso**, e não vértices. A interpolação é por osso (LERP na posição, SLERP no quatérnio), compõe-se a hierarquia e o vertex shader deforma a malha: cada vértice é movido por cada osso que o influencia (a inversa da pose de referência o leva para o espaço do osso, e a matriz animada do osso o traz de volta já movido), e os resultados são somados de acordo com os pesos. A mistura também é feita por osso. O resultado ocupa muito menos memória, gira os membros sem encolher e permite misturar partes do corpo, ao custo de mais cálculo por quadro.

## Reflexo em superfície curva

Qual técnica usar para o reflexo na lataria de um carro, e qual a matemática?

**Resposta:**

A lataria é curva, então usa-se **mapeamento de ambiente com cube map**: o ambiente é guardado em 6 imagens, nas faces de um cubo em volta do objeto, e cada pixel lê a imagem na direção para onde a luz reflete. O espelho com stencil serve só para superfícies planas. No fragment shader, o vetor que vai do olho ao ponto é refletido em torno da normal, e lê-se o cube map nessa direção (a face lida é a do eixo em que a direção é maior). Com o efeito Fresnel, a superfície reflete mais quando vista de raspão e menos de frente, como um carro real: a cor final mistura a pintura e o reflexo, com mais reflexo nas bordas.

Versão de performance × versão de realismo.

**Resposta:**

**Performance**: cube map **estático**, gerado uma vez. São 1 passada e 1 leitura de textura por pixel, mas o reflexo não mostra objetos que se movem.

**Realismo**: cube map **dinâmico**, com 6 passadas por quadro (uma por face, FOV, o campo de visão da câmera, de 90°, a partir do centro do carro e sem o carro), mais a passada da câmera. São 7× mais draw calls (pedidos de desenho da CPU para a GPU); dá para baratear atualizando poucas faces por quadro. O máximo de realismo é o **ray tracing** (traçado de raios: segue o raio refletido pela cena de verdade), com paralaxe e autorreflexo, mas é o mais caro.

## LOD e streaming

A cidade aparece grosseira e, 0,3 s depois, detalhada. Que técnica é essa?

**Resposta:**

É **LOD** (Level of Detail: versões mais simples do modelo para quando ele está longe) **hierárquico com streaming** (carregar os dados aos poucos, com a cena já na tela). É o que fazem os 3D Tiles do Cesium, um motor de mapas e globos 3D. A cidade é uma árvore de blocos (quadtree/octree: árvores que dividem o espaço em 4 ou 8 partes), com a raiz grosseira e os filhos detalhados. O erro geométrico de cada bloco é projetado na tela; se passar do limite, os filhos são pedidos. Para não travar o fps, desenha-se o nível grosseiro que já está na memória e o detalhe é carregado de forma **assíncrona**. A troca brusca, em que o detalhe "pula" na tela, é o **popping**.

Como suavizar a troca só com modelagem?

**Resposta:**

- Mais níveis de detalhe, com pouca diferença entre vizinhos.
- Níveis grosseiros fiéis: a mesma silhueta, texturas cozidas (**baking**: o detalhe do modelo fino é gravado numa textura aplicada ao grosseiro) e impostores nas árvores (imagens planas que substituem o objeto 3D de longe).
- **Geomorphing**: cada vértice do nível fino começa na posição do grosseiro e desliza até a final em alguns décimos de segundo.
