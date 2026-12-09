<!-- Versão em Markdown de https://revisao-cg.karolayne.com/cartoes.html (gerada por scripts/gerar-llms.mjs) -->

# Cartões de revisão (flash cards)

No site, os cartões são estudados com repetição espaçada (o progresso fica salvo pelo e-mail). Aqui estão todos, com a pergunta e a resposta, separados por baralho.

## Sombras (64 cartões)

Teoria: https://revisao-cg.karolayne.com/sombras.html

### O que são umbra e penumbra, e que tipo de fonte de luz produz cada uma?

**Resposta:**

Umbra é a parte da sombra em que a fonte de luz está totalmente oculta (sombra completa); penumbra é a região em que só parte da fonte está oculta (sombra parcial, transição gradual).

Uma luz pontual, sem tamanho, só produz umbra: sombras duras. Uma luz com área (tratada como objeto físico) produz umbra e penumbra: sombras suaves.

### Como o traçado de raios decide se um ponto está na sombra?

**Resposta:**

Do ponto atingido pelo raio de visão, lança-se um *raio de sombra* em direção à luz. Se ele for obstruído antes de alcançar a fonte, o ponto está na sombra; senão, está iluminado. A resposta binária gera sombras duras.

### Compare shadow volumes e shadow maps: como cada um representa a sombra, vantagens e desvantagens.

**Resposta:**

**Shadow volumes**: a sombra é um volume poligonal no espaço. Sombras duras exatas, mas lento e pesado na rasterização.

**Shadow maps**: a sombra é decidida por comparação de profundidade com uma textura renderizada da luz. Rápido e admite sombras suaves, mas usa muita memória e sofre de aliasing.

### Como se constrói um shadow volume?

**Resposta:**

Para cada triângulo (na prática, as arestas da silhueta vista da luz), projetam-se suas arestas até o infinito na direção oposta à luz. A pirâmide truncada resultante é o volume de sombra; tudo o que está dentro dele está sombreado. (Crow, 1977; popularizado por Doom 3.)

### Descreva a implementação de shadow volumes com stencil buffer (z-pass).

**Resposta:**

1) Passada de profundidade: renderiza a cena só no depth buffer. 2) Desenha os volumes sem escrever cor: se o fragmento do volume *passa* no teste de profundidade, incrementa o stencil nas faces frontais e decrementa nas traseiras. 3) Renderiza a cena com cor usando o stencil como máscara: stencil > 0 → sombra (descarta difusa/especular); stencil = 0 → iluminação normal.

### Qual problema o z-fail (Carmack's Reverse) resolve e como?

**Resposta:**

No z-pass, se a câmera está dentro de um volume de sombra, a contagem do stencil fica errada. No z-fail contam-se os fragmentos do volume que *falham* no teste de profundidade: incrementa nas faces traseiras e decrementa nas frontais. Contar o que fica atrás da superfície torna o resultado independente da posição da câmera (exige volumes fechados, com tampas).

### Cite melhorias de desempenho para shadow volumes.

**Resposta:**

Gerar os volumes na GPU com o geometry shader (tampa frontal, laterais e tampa traseira); criar volumes a partir de malhas simplificadas; usar occlusion culling para reduzir o número de volumes criados.

### Explique as duas passadas do shadow mapping.

**Resposta:**

**1ª passada**: renderiza a cena do ponto de vista da luz (a luz como câmera) numa textura de profundidade: o shadow map guarda, por texel, a profundidade da superfície mais próxima da luz.

**2ª passada**: renderiza da câmera. No vertex shader, cada vértice é levado também ao espaço da luz (mesma matriz da 1ª passada); no fragment shader, compara-se a profundidade do fragmento em relação à luz com a do mapa. Se for maior, há algo mais perto da luz: sombra.

### Como se obtém, no fragment shader, a coordenada de consulta ao shadow map e a profundidade a comparar?

**Resposta:**

p = P_luz·V_luz·M·v (espaço de recorte da luz). Divisão perspectiva e mudança de escala de [−1,1] para [0,1] (bias matrix):

`s = 0.5 * p.xyz / p.w + 0.5`

s.xy é a coordenada de textura no mapa; s.z é a profundidade do fragmento segundo a luz. Iluminado se `s.z − bias ≤ texture(shadowMap, s.xy).r`.

### Qual é a observação que fundamenta o shadow mapping?

**Resposta:**

Um ponto está iluminado exatamente quando é visível a partir da luz. Decidir visibilidade é o que o z-buffer já faz; basta pôr uma câmera na luz, guardar seu buffer de profundidade e consultá-lo. (Lance Williams, 1978.)

### No cubeshadow.html da aula, como a 1ª passada é feita (onde a profundidade é escrita)?

**Resposta:**

Um framebuffer object com uma textura RGBA 1024×1024 como COLOR_ATTACHMENT0 (o shadow map, CLAMP_TO_EDGE, LINEAR, sem mipmap) e um renderbuffer DEPTH_COMPONENT16 como anexo de profundidade. O fragment shader escreve `gl_FragCoord.z` nos canais de cor.

### Por que o exemplo da aula usa bias de 0,005, e que limitação de precisão ele tem?

**Resposta:**

A profundidade é guardada num canal UNSIGNED_BYTE: só 256 níveis entre near e far (degrau ≈ 0,0039). Uma tolerância menor que um degrau faria a quantização do próprio mapa gerar shadow acne; 0,005 é um pouco maior que o degrau.

### Que projeção usar no shadow map de luz direcional, spot e pontual?

**Resposta:**

**Direcional** (sol): ortográfica, raios paralelos. **Spot**: perspectiva. **Pontual**: shadow map omnidirecional, seis frustums (cube map), que podem ser renderizados com o geometry shader. Por ser caro, normalmente só uma luz projeta sombra num jogo.

### Quais são os três problemas básicos do shadow mapping?

**Resposta:**

Aliasing projetivo (acne, z-fighting), aliasing perspectivo (texels do mapa não casam com os pixels da tela) e limites de resolução da textura.

### O que é shadow acne (aliasing projetivo) e por que acontece?

**Resposta:**

A superfície sombreia a si mesma em listras. Cada texel do mapa guarda uma única profundidade, mas cobre uma área da superfície; com a superfície inclinada em relação à luz, parte dos pontos dessa área fica um pouco mais longe que a amostra e "perde" a comparação. Precisão do depth buffer, resolução e comparações em float agravam. Pior caso: superfície paralela à direção da luz (luz de cima sobre paredes verticais).

### O que é depth bias e qual o compromisso na escolha do seu valor?

**Resposta:**

Empurrar a profundidade um pouco para dentro (na passada da luz ou na comparação) para a superfície vencer a comparação consigo mesma. Bias de menos: continua o acne (z-fighting). Bias demais: a sombra se descola do objeto e a luz vaza (light leaking / peter panning).

### Por que o bias deve depender da inclinação, e como calculá-la?

**Resposta:**

Superfícies rasantes à luz precisam de bias maior; as que encaram a luz, de menor. Usam-se derivadas em espaço de tela, calculadas pelo hardware: `glPolygonOffset` (parâmetro constante + fator de inclinação) ou, no shader, `dFdx`/`dFdy` convertidos em inclinação no espaço da luz (mais preciso e mais caro).

### Além do bias, que medidas melhoram a precisão do shadow map?

**Resposta:**

Depth buffer com mais bits (DEPTH_COMPONENT16/24/32F); ajustar near e far do frustum da luz à cena; aumentar a resolução do mapa; linearizar a profundidade (a câmera pode olhar partes longe da luz que merecem o mesmo detalhe).

### Como a resolução do shadow map afeta a sombra, e qual o problema em cenas grandes?

**Resposta:**

Mapas pequenos geram sombras em blocos (cada texel cobre muita área); mapas grandes ficam melhores mas gastam muita memória. Numa cena muito extensa, uma única textura não cobre o mundo todo com detalhe suficiente.

### O que é aliasing perspectivo no shadow mapping?

**Resposta:**

O tamanho dos pixels da tela no espaço da cena (que cresce com a distância à câmera) não corresponde ao tamanho dos texels do mapa (ditado pela luz). Perto do olho, um texel cobre muitos pixels: sombra serrilhada. Quer-se mais detalhe perto do olho e menos longe, com resolução constante e mapa centrado no que a câmera vê.

### Compare PSM, LiSPSM e LogPSM.

**Resposta:**

**PSM**: aplica a perspectiva da câmera à cena antes de gerar o mapa (troca a matriz view-projection), concentrando texels perto do olho; falha com oclusores atrás do observador e pode transformar luz direcional em pontual.

**LiSPSM**: aplica a perspectiva no espaço da luz; trata oclusores atrás do observador, não muda o tipo da luz, erro mais estável.

**LogPSM**: perspectiva + transformação logarítmica, erro constante ótimo, mas exige rasterização logarítmica que as GPUs não têm.

### Como funcionam os Cascaded Shadow Maps?

**Resposta:**

O frustum da câmera é dividido ao longo da profundidade em sub-frustums; cada um tem seu próprio shadow map, todos do mesmo tamanho. Como os de perto são menores, a densidade de texels é maior perto do olho. O fragment shader escolhe o mapa conforme a profundidade. Partições: definidas pelo artista, uniformes, logarítmicas ou meio-termo; dinâmicas com SDSM.

### O que é o Sample Distribution Shadow Maps (SDSM)?

**Resposta:**

Uma forma dinâmica de escolher as partições das cascatas: usa a geometria visível e testes de oclusão para criar frustums justos e aproximar divisões logarítmicas; a versão completa analisa num compute shader a distribuição das profundidades vistas pela câmera.

### Por que ligar filtragem linear no shadow map suaviza a sombra, mas "não é exatamente correto"?

**Resposta:**

Ela interpola as profundidades de uma vizinhança 2×2 antes da comparação. Interpolar profundidades e depois comparar não é o mesmo que comparar e depois interpolar: numa borda, a média das profundidades não pertence a nenhuma superfície.

### Como funciona o Percentage Closer Filtering (PCF) e no que difere da filtragem linear?

**Resposta:**

Compara a profundidade do fragmento com vários texels vizinhos (ex.: 4 com `textureGather`, ou 16 com quatro chamadas), cada comparação dá 0 ou 1, e interpola/faz a média dos *resultados*. O valor (0 a 1) é a fração de amostras que iluminam o ponto, criando penumbra. A filtragem linear interpola profundidades; o PCF interpola resultados de comparações.

### Por que amostrar o PCF num disco rotacionado aleatoriamente? Como o exemplo da aula faz isso?

**Resposta:**

Uma grade fixa deixa um padrão regular visível; vizinhos aleatórios num disco não uniforme (Poisson), girado por pixel, trocam o padrão por ruído fino. Na aula: 4 deslocamentos fixos multiplicados por uma matriz de rotação cujo ângulo é um hash pseudoaleatório de `gl_FragCoord.xy`, escalados por 4 texels; cada amostra aprovada soma 0,25 à visibilidade.

### O que um Variance Shadow Map guarda e como calcula a sombra?

**Resposta:**

Guarda a profundidade M_1 e o quadrado M_2, que podem ser filtrados (mipmap, blur gaussiano, summed area tables). σ² = M_2 − M_1²; para profundidade t > M_1, a fração máxima iluminada é p_max = σ² / (σ² + (t − M_1)²) (Chebyshev). Penumbras grandes a custo bem menor que o PCF.

### O que é light bleeding no VSM, por que ocorre e como mitigar?

**Resposta:**

Luz aparece onde deveria haver sombra quando dois oclusores distantes sombreiam a mesma região: o mapa guarda só um par de momentos por texel e não "sabe" do segundo oclusor. Mitigações: limiar de variância (mas a transição fica forte demais); aproximar o degrau da comparação por funções suaves: Convolution Shadow Maps (Fourier) e Exponential Shadow Maps (exponencial).

### Segundo os slides, que técnicas a indústria escolhe para sombras?

**Resposta:**

Shadow mapping (e não volumes); cascaded shadow maps contra aliasing perspectivo; PCF para sombras duras com bordas suaves, VSM para sombras muito suaves; exponential shadow maps contra light bleeding; e oclusão ambiente e efeitos de tela (profundidade de campo, motion blur) para disfarçar artefatos.

### Num shadow map, por que a região iluminada é delimitada por retas (e não por um círculo)?

**Resposta:**

A região iluminada é a parte da cena dentro do frustum da luz, uma pirâmide de base retangular, e o shadow map é uma textura retangular (s.xy ∈ [0,1]²). A interseção do frustum com o chão é um quadrilátero de bordas retas; fora dele não há informação de profundidade (ou o CLAMP_TO_EDGE repete a borda), gerando um limite reto.

### Como transformar a região iluminada de um shadow map numa lanterna (contorno circular)?

**Resposta:**

Aplicar uma máscara circular no espaço da luz: criar uma textura preta com um círculo branco de intensidade gaussiana (cookie / textura projetiva), consultá-la nas mesmas coordenadas s.xy do shadow map e multiplicar a visibilidade por ela (só recebe difusa/especular onde o mapa diz "luz" e a máscara é clara). Alternativa: calcular a máscara no shader pela distância de s.xy a (0,5; 0,5) com smoothstep, ou pelo ângulo do spot. Pode ser feito na CPU (textura) ou na GPU.

### As duas sombras foram feitas com a matriz de projeção planar. Por que a da direita está errada e como evitar?[Figura: Duas cenas de um cubo com a luz e a sombra projetada no chão](https://revisao-cg.karolayne.com/img/ap-antissombra.webp)

**Resposta:**

**Problema**: antissombra. A luz está abaixo do vértice mais alto do cubo, então os vértices são projetados *através* da luz e caem do lado oposto, gerando uma sombra espúria.

**Causa**: a projeção planar só é correta se todos os oclusores estiverem entre a luz e o plano (e acima do plano).

**Solução**: recortar os triângulos problemáticos ou deixar o pipeline da GPU fazer a projeção com recorte (o frustum da luz), o que leva aos shadow maps.

### Duas sombras planares suaves da mesma cena. Que método gerou cada uma e qual é o defeito da direita?[Figura: Blocos com sombras suaves em duas versões](https://revisao-cg.karolayne.com/img/ap-heckbert-haines.webp)

**Resposta:**

**Esquerda**: Heckbert e Herf, 256 passadas, cada uma com uma luz pontual amostrada na luz de área; a média das texturas de sombra dá a penumbra. Correto, mas caro (n passadas → n + 1 tons), usado como referência.

**Direita**: Haines, uma passada: parte da sombra dura e desenha as silhuetas com gradiente do escuro ao claro. A penumbra só cresce para *fora* da silhueta, quando deveria avançar também para dentro, por isso as **umbras ficam grandes demais** (porta e janela).

### Explique as contagens em vermelho e em azul nos raios do olho até A, B e C. Quando a vermelha falha e por que a azul não?[Figura: Vista lateral de dois volumes de sombra com contagens +1 e −1](https://revisao-cg.karolayne.com/img/ap-zpass-zfail.webp)

**Resposta:**

**Vermelho (z-pass)**: conta as faces do volume *antes* da superfície visível (frontal +1, traseira −1). Soma > 0 → sombra.

**Azul (z-fail)**: conta as faces *depois* da superfície, até as tampas traseiras (traseira +1, frontal −1).

**Falha do z-pass**: com o olho dentro de um volume, a face de entrada nunca é cruzada e a contagem fica deslocada. O z-fail conta o que está atrás da superfície, independentemente de onde está a câmera, mas exige volumes fechados com tampas.

### Por que vale a pena ajustar o frustum da luz direcional como em (b) e (c)?[Figura: Três versões do frustum de uma luz direcional envolvendo o frustum do olho](https://revisao-cg.karolayne.com/img/ap-frustum-luz.webp)

**Resposta:**

**Problema**: em (a), a vista da luz engloba todo o frustum do olho e mais; os texels do shadow map se espalham por regiões inúteis e cada um cobre uma área grande (pouca resolução onde importa).

**Solução**: (b) aproximar o plano próximo para incluir só o que pode sombrear receptores visíveis (descarta o triângulo laranja); (c) apertar as laterais para envolver só os receptores visíveis (descarta a caixa roxa). Mesma textura, mais resolução efetiva.

### Na superfície inclinada, os × azuis são as profundidades gravadas nos texels. Por que surgem pontos vermelhos em (a) e o que (b) muda?[Figura: Superfície inclinada com degraus azuis dos texels, pontos vermelhos e verdes](https://revisao-cg.karolayne.com/img/ap-acne-vies.webp)

**Resposta:**

**Problema**: shadow acne. Cada texel guarda uma única profundidade (do seu centro), usada como um "degrau" em todo o texel. Numa superfície inclinada, metade dos pontos do texel fica abaixo do degrau (mais longe da luz) e é julgada em sombra, embora seja a própria superfície.

**Solução**: subtrair um viés (bias) proporcional à inclinação: todos os pontos passam a ser julgados iluminados (verde). Na prática, viés constante + por inclinação, por exemplo com `glPolygonOffset`.

### O que acontece com os texels na lateral do círculo, e que artefato aparece nas cenas embaixo?[Figura: Raios da luz sobre um círculo e cenas com listras de sombra](https://revisao-cg.karolayne.com/img/ap-aliasing-proj.webp)

**Resposta:**

**Aliasing projetivo**: onde a superfície é quase paralela aos raios da luz, um texel do shadow map se estica sobre uma área grande; a comparação de profundidade fica imprecisa e surgem listras de autossombreamento (z-fighting) mesmo com a luz de cima.

**Soluções**: viés por inclinação, mais resolução e filtragem (PCF). Não depende da câmera, e sim do ângulo entre a superfície e a luz.

### Nos dois pares, o que deu errado à esquerda e à direita?[Figura: Elefante e personagem com sombras em duas configurações de viés](https://revisao-cg.karolayne.com/img/ap-vies-extremos.webp)

**Resposta:**

**Esquerda: viés de menos** → shadow acne (z-fighting): listras e manchas de autossombreamento na própria superfície.

**Direita: viés demais** → a sombra se descola do objeto e a luz vaza (*Peter Panning*): os sapatos não projetam sombra de contato.

**Correção**: viés por inclinação ajustado (não um valor fixo grande), normal offset, objetos com espessura; embaixo, a resolução baixa também deixa a sombra em blocos.

### As três sombras da árvore só diferem numa configuração. Qual, e qual o compromisso envolvido?[Figura: Sombra de árvore em três qualidades](https://revisao-cg.karolayne.com/img/ap-resolucao.webp)

**Resposta:**

A **resolução do shadow map**: 2048², 1024² e 512². Com menos texels, cada texel cobre mais área e a borda da sombra fica em blocos.

Aumentar a resolução melhora, mas custa memória (quadruplica a cada dobro do lado) e tempo de renderização da passada da luz. Alternativas: ajustar o frustum da luz, cascatas, filtragem (PCF).

### Por que a sombra sai boa longe da câmera ("okay") e em blocos perto dela ("aliased")?[Figura: Diagrama com luz de cima, árvores, câmera e faixas de texels](https://revisao-cg.karolayne.com/img/ap-persp.webp)

**Resposta:**

**Aliasing perspectivo**: o shadow map amostra o chão de forma uniforme (luz de cima), mas a câmera em perspectiva precisa de mais amostras perto dela. Perto do olho, um texel cobre muitos pixels e a sombra fica em blocos; longe, cobre poucos.

**Soluções**: redistribuir a densidade de texels (PSM, LiSPSM, LogPSM) ou usar Cascaded Shadow Maps, a escolha da indústria.

### Mesma rocha, mesmo shadow map. Por que a borda da sombra à direita é muito mais serrilhada?[Figura: Sombra de rocha com borda pouco e muito serrilhada](https://revisao-cg.karolayne.com/img/ap-horizonte.webp)

**Resposta:**

À esquerda a luz está quase acima; à direita está perto do horizonte. Com a luz rasante, cada texel do mapa cobre uma área horizontal muito maior no chão (**aliasing projetivo**), e a borda fica bem mais serrilhada.

Atenuam: mais resolução, filtragem (PCF) e ajuste do frustum da luz.

### Compare a distribuição de amostras em (a) e (b). Que problema (b) resolve e que família de técnicas faz isso?[Figura: Raios da luz sobre o chão em espaçamento uniforme e distorcido](https://revisao-cg.karolayne.com/img/ap-amostragem.webp)

**Resposta:**

(a) Amostragem uniforme no chão: não corresponde à do olho, que precisa de mais amostras perto dele (aliasing perspectivo).

(b) Mudando a direção de visão e a janela de projeção da luz, a densidade de texels fica maior perto do olho.

São as técnicas de **distorção (warping)**: PSM (Perspective Shadow Maps), LiSPSM (Light Space PSM) e LogPSM. Um único mapa, redistribuído.

### Três resultados com a grade de texels projetada na cena. O que muda da esquerda para a direita?[Figura: Cena com prédios e a grade de texels sobreposta, em três versões](https://revisao-cg.karolayne.com/img/ap-warping.webp)

**Resposta:**

Shadow map padrão (grade uniforme), **LiSPSM** (distorção perspectiva no espaço da luz) e **LogPSM** (distorção logarítmica). A distorção concentra os texels perto do observador, reduzindo o aliasing perspectivo com a mesma resolução.

Problemas do warping: casos patológicos (dueling frusta, luz atrás da câmera); por isso a indústria prefere cascatas.

### Mesma resolução de shadow map, com a projeção dos texels sobreposta. Que técnica gerou a direita e como ela funciona?[Figura: Cena com torre e árvores com texels grandes e pequenos no chão](https://revisao-cg.karolayne.com/img/ap-lispsm.webp)

**Resposta:**

**LiSPSM** (Light Space Perspective Shadow Maps): reformula as matrizes de visão e projeção da luz montando um frustum perspectivo no espaço da luz, o que dá maior taxa de amostragem perto do observador. À esquerda, o mapa padrão tem texels enormes no primeiro plano.

### Em cima: um mapa de 2048² contra quatro de 1024². Que técnica é a da direita e o que mostram as faixas coloridas embaixo?[Figura: Cena com carro e cerca; visualização colorida das cascatas](https://revisao-cg.karolayne.com/img/ap-csm.webp)

**Resposta:**

**Cascaded Shadow Maps**: o frustum da câmera é fatiado ao longo da profundidade e cada fatia recebe o seu shadow map, com frustum de luz justo. As fatias perto do olho são pequenas e recebem muitos texels; as distantes, poucos. As cores (roxo, verde, amarelo, vermelho) mostram qual cascata atende cada região.

Resolve o aliasing perspectivo de forma robusta. Cuidados: escolha das partições (logarítmica ou prática), transição entre cascatas (mistura) e shimmering (encaixar na grade de texels).

### Mapa de 512² com GL_NEAREST e com GL_LINEAR. A direita melhorou, mas por que essa filtragem não é correta?[Figura: Sombra de árvore com dois filtros de textura](https://revisao-cg.karolayne.com/img/ap-linear.webp)

**Resposta:**

A filtragem linear interpola as *profundidades* de 2×2 texels e depois compara. Na borda entre oclusor e chão, a profundidade média não pertence a nenhum dos dois; o resultado continua binário, só com a borda deslocada e menos serrilhada.

O correto é comparar primeiro e filtrar os resultados: **PCF**.

### Três PCFs da mesma sombra (em cima) e dois embaixo. O que muda entre eles e por que o último é preferido?[Figura: Sombras com bordas em grade regular, em disco e com ruído](https://revisao-cg.karolayne.com/img/ap-pcf-padroes.webp)

**Resposta:**

Em cima: PCF em grade 4×4, padrão de Poisson de 12 amostras num disco, e o mesmo disco **rotacionado aleatoriamente por pixel**. Embaixo: 16 amostras em grade contra 12 com deslocamentos aleatórios.

Amostrar sempre no mesmo padrão deixa artefatos estruturados (faixas regulares). A rotação aleatória troca esses padrões por ruído fino, que o olho tolera muito melhor, com menos amostras.

### Três tipos de sombra suave. Qual o defeito da do meio e que técnica produz a da direita?[Figura: Bule e objetos com sombra dura, suave constante e suave variável](https://revisao-cg.karolayne.com/img/ap-pcss.webp)

**Resposta:**

Esquerda: sombra dura com um pouco de PCF. **Meio**: penumbra de largura *constante* (núcleo fixo de PCF/VSM): fica suave até onde o objeto toca o chão, o que é fisicamente errado.

**Direita: PCSS**. Busca os oclusores ao redor, calcula a distância média d_o, estima w = w_luz(d_r − d_o)/d_r e aplica PCF com essa largura: nítida no contato, suave longe dele.

### Sombras de VSM: o que aparece de errado na sombra do bule quando outro oclusor é adicionado, e por quê?[Figura: Bule com sombra suave e artefatos claros dentro da sombra](https://revisao-cg.karolayne.com/img/ap-bleeding.webp)

**Resposta:**

**Light bleeding**: aparece luz dentro de regiões que deveriam estar totalmente na sombra.

**Causa**: o VSM guarda só a média e a variância das profundidades. Dois oclusores a profundidades muito diferentes inflam a variância, e a desigualdade de Chebyshev devolve um p_max alto (ex.: 45% de luz onde deveria haver 0).

**Soluções**: limiar com remapeamento (escurece o vazamento, mas estreita as penumbras), ESM, convolution ou moment shadow maps.

### Os gráficos aproximam a função degrau do teste de sombra. Que técnica usa cada aproximação, e qual o defeito da direita?[Figura: Curvas exponenciais e séries de Fourier aproximando um degrau](https://revisao-cg.karolayne.com/img/ap-esm-fourier.webp)

**Resposta:**

**Esquerda: ESM** (Exponential Shadow Maps), e^−c(t−z): quanto maior c, mais perto do degrau (com c pequeno sobra luz vazando; c grande pode estourar o ponto flutuante).

**Direita: Convolution Shadow Maps**, série de Fourier: converge ao degrau, mas exige muitos termos e oscila perto da descontinuidade (**ringing**), criando pequenos vazamentos logo além do oclusor.

Ambas tornam o teste filtrável e reduzem o light bleeding do VSM.

### Luz em l = (2, 10, 1) e vértice v = (1, 4, 3). Onde fica a sombra do vértice no chão y = 0? Como isso vira uma matriz?

**Resposta:**

Por semelhança de triângulos, p_x = (l_yv_x − l_xv_y)/(l_y − v_y) = (10 − 8)/6 ≈ 0,333 e p_z = (l_yv_z − l_zv_y)/(l_y − v_y) = 26/6 ≈ 4,333.

Como o denominador é comum, uma matriz 4×4 calcula os numeradores e põe l_y − v_y em w; a divisão perspectiva completa: Mv = (2, 0, 26, 6) → (0,333; 0; 4,333).

### Que cuidados exige desenhar a sombra projetada num plano?

**Resposta:**

**z-fighting** com o chão: viés no plano de projeção, ou desenhar o chão, depois a sombra com o z-buffer desligado, depois o resto. **Receptor limitado**: usar o stencil para não vazar fora dele. **Antissombra**: oclusores devem estar entre a luz e o plano. Pode-se também renderizar a sombra numa textura (light map) reaproveitável enquanto nada se move.

### No método de Heckbert e Herf, quantos tons de penumbra 4 passadas produzem, e por que o método é pouco usado em tempo real?

**Resposta:**

Com n luzes pontuais, um ponto pode ser iluminado por 0 a n delas: n + 1 tons. Com 4: 0; 0,25; 0,5; 0,75; 1 (5 tons). Para uma penumbra contínua em 8 bits são necessárias centenas de passadas (a figura usa 256), caro demais: serve de imagem de referência (ground truth).

### O que são sombras por textura projetiva e quais as suas limitações?

**Resposta:**

Renderiza-se o oclusor em preto sobre branco do ponto de vista da luz e projeta-se essa imagem nos receptores, como um projetor de cinema (mesma matemática do shadow map).

Limitações: é preciso identificar oclusores e receptores; o receptor deve estar mais longe da luz que o oclusor (senão a sombra é projetada para trás); o oclusor não sombreia a si mesmo. Shadow volumes e shadow maps não têm essas restrições.

### O que é um gobo (cookie texture) e como se combina com uma sombra?

**Resposta:**

Uma textura projetiva pré-construída que modula a luz: um círculo para um spot, listras para uma persiana. Combina-se multiplicando pela textura de sombra: gobo 0,2 × sombra 1,0 = 0,2; gobo 1,0 × sombra 0 = 0. "A luz passa se passar pela máscara e não for bloqueada."

### Quais são os três passos do PCSS e de onde vem a fórmula da largura?

**Resposta:**

1) **Busca de oclusores**: média d_o das profundidades mais próximas da luz que o receptor numa região do mapa (nenhuma → iluminado). 2) **Estimativa**: w_sample = w_luz(d_r − d_o)/d_r. 3) **PCF** com essa largura.

A fórmula é semelhança de triângulos: o cone do receptor às bordas da luz tem largura w_luz a distância d_r, logo w_luz(d_r − d_o)/d_r na altura do oclusor.

### Luz de 0,5 m, receptor a 10 m. Qual a largura da penumbra (w_luz(d_r − d_o)/d_o) com o oclusor a 9,9 m, 5 m e 2 m da luz?

**Resposta:**

d_o = 9,9: 0,5·0,1/9,9 ≈ 0,005 m (praticamente dura, no contato). d_o = 5: 0,5·5/5 = 0,5 m. d_o = 2: 0,5·8/2 = 2 m (muito suave). Quanto mais o oclusor se aproxima da luz, mais larga a penumbra.

### Quais as limitações do PCSS e como o mapa mínimo/máximo acelera o teste?

**Resposta:**

A busca de oclusores é cara (área grande do mapa), e a hipótese de que o oclusor *médio* estima a penumbra quebra com oclusores a distâncias muito diferentes no mesmo pixel (poste e montanha).

Com mipmaps da profundidade mínima e máxima da região: receptor além do máximo → sombra total; aquém do mínimo → iluminado; só no meio é preciso amostrar.

### Após a filtragem, o VSM dá M₁ = 0,40 e M₂ = 0,17. Qual a visibilidade para receptores em t = 0,38, 0,45 e 0,50?

**Resposta:**

σ² = M_2 − M_1² = 0,17 − 0,16 = 0,01. t = 0,38 ≤ M_1 → iluminado (1). t = 0,45: p_max = 0,01/(0,01 + 0,05²) = 0,8. t = 0,50: 0,01/(0,01 + 0,01) = 0,5.

### Como funciona o Exponential Shadow Map e por que c precisa ser grande?

**Resposta:**

Aproxima o degrau do teste por s ≈ e^−c(t−z) = e^−ct·e^cz. O fator e^cz só depende do oclusor: é o que se guarda e se filtra (filtragem linear vale). Visibilidade ≈ min(1, e^−ct·filtro(e^cz)).

Com c pequeno sobra luz vazando (c = 40 e oclusor 0,05 à frente: e^−2 ≈ 13,5%); com c = 80, e^−4 ≈ 1,8%. Mas c grande pode estourar o ponto flutuante: usam-se profundidades lineares.

### Como o remapeamento com limiar atenua o light bleeding do VSM, e qual o efeito colateral?

**Resposta:**

p′ = clamp((p_max − ρ)/(1 − ρ), 0, 1): porcentagens baixas viram sombra total e o resto é esticado para 0–100%. Com p_max = 0,45 e ρ = 0,5, o vazamento vira 0.

Efeito colateral: penumbras legítimas ficam mais estreitas, a transição fica abrupta (p_max = 0,6 vira 0,2).

### O que é o shimmering das sombras e como se corrige?

**Resposta:**

A borda da sombra "treme" quando a câmera se move, porque o frustum da luz (que acompanha a câmera) muda a cada quadro e as amostras do shadow map caem em posições diferentes da cena.

Correção: encaixar o frustum da luz na grade de texels (snapping), deslocando-o só em múltiplos do tamanho de um texel, e manter o tamanho das cascatas estável.

### Resuma o fluxo típico das sombras do sol num jogo de mundo aberto moderno.

**Resposta:**

1) Reduzir o buffer de profundidade do quadro anterior para achar z_min e z_max (SDSM). 2) Dividir em 3–4 cascatas. 3) Para cada cascata, frustum ortográfico justo no espaço da luz, encaixado na grade de texels, renderizando os oclusores com `glPolygonOffset`. 4) No fragment shader: escolher a cascata, ir ao espaço da luz, aplicar viés, filtrar com PCF (ou PCSS/EVSM). 5) Misturar as transições, modular a luz direta e somar oclusão de ambiente.

### Prova 2025: que algoritmo dá sombras suaves sem as muitas amostras do PCF? Como funciona, qual o problema e as soluções?

**Resposta:**

**VSM**: guarda z e z², que podem ser desfocados como textura; uma leitura dá M_1, M_2, σ² = M_2 − M_1². Se t ≤ M_1, iluminado; senão p_max = σ²/(σ² + (t − M_1)²) (Chebyshev).

**Problema**: light bleeding com oclusores a profundidades distantes. **Soluções**: limiar em p_max (remapeamento; estreita as penumbras), Convolution SM (Fourier) e Exponential SM (guarda e^cz).

## Modelagem (51 cartões)

Teoria: https://revisao-cg.karolayne.com/modelagem.html

### Diferencie modelagem e visualização.

**Resposta:**

**Modelagem**: descrição da cena; externamente um arquivo com a geometria e outras informações, internamente uma estrutura de dados em memória. **Visualização**: exibir a cena a partir de uma câmera (posição do observador). Em princípio são independentes.

### Quais são os quatro universos do paradigma de Requicha?

**Resposta:**

Físico (F, objetos reais), Matemático (M, descrições abstratas, ex.: conjuntos de pontos), Representação (R, descrições finitas e simbólicas) e Implementação (I, estruturas de dados no programa).

### De que duas formas um sólido (conjunto de pontos) pode ser descrito, e que três tipos de representação surgem daí?

**Resposta:**

Pela fronteira ou por campos escalares (definidos por equações ou amostrados). Daí: representação por bordo (B-rep), implícita/construtiva (CSG) e por enumeração do espaço em células (voxels, octrees, BSP).

### Quais propriedades matemáticas um modelo sólido deve ter?

**Resposta:**

Rigidez (forma não muda com movimento), finitude (extensão finita), solidez (sem faces ou arestas penduradas), fechamento sob operações booleanas, descrição finita e determinismo de fronteira (a fronteira define o sólido sem ambiguidade).

### Resuma a evolução histórica da modelagem: arame, superfícies, sólidos e non-manifold.

**Resposta:**

Arame: pontos e arestas, ambíguo. Superfícies (anos 60): descrição matemática das superfícies, poucos testes de integridade. Sólidos (anos 70): informação de fechamento e conectividade, garante realização física (CAD/CAM). Non-manifold (anos 80): estruturas internas e elementos pendentes de dimensão inferior (ex.: ACIS).

### Vantagens e problemas do modelo de arame (wireframe)?

**Resposta:**

Vantagem: simplicidade e velocidade de visualização (só linhas). Problemas: difícil calcular massa, volume, inclusão de ponto, caminho de ferramenta NC; e, principalmente, é *ambíguo*: o mesmo arame pode corresponder a sólidos diferentes, o que inviabiliza máquinas de controle numérico.

### O que significa uma representação ser única e ser ambígua?

**Resposta:**

**Única**: o modelo tem uma só representação possível. **Ambígua**: a representação pode corresponder a mais de um modelo. A ambiguidade é catastrófica (caso do wireframe). O CSG, por exemplo, não é único (várias árvores geram a mesma peça), mas não é ambíguo.

### Quais as forças e fraquezas dos modelos de superfície?

**Resposta:**

Guardam equações das superfícies, superfícies abertas ou fechadas; bons para visualizar superfícies complexas e gerar caminhos NC sobre elas. Mas não guardam conectividade, as superfícies podem não estar conectadas, volume é ambíguo e difícil de calcular, e propriedades de massa não fazem sentido.

### O que é um modelo de decomposição e quais seus três tipos?

**Resposta:**

Representa o conjunto de pontos como coleção de objetos simples, de tipos primitivos fixos, combinados por uma única operação de "colagem". Tipos: enumeração exaustiva (voxels), decomposição celular (células irregulares, ex.: FEM) e subdivisão de espaço (quadtree, octree, BSP).

### O que é a enumeração exaustiva (voxels)? Vantagens e desvantagens.

**Resposta:**

O espaço é dividido igualmente em cubos de mesmo tamanho (voxels) e uma matriz 3D guarda a presença de material em cada um. Eficiente e muito usada em medicina (fatias de tomografia), mas gasta muita memória e tem acurácia limitada, a menos que os voxels sejam minúsculos.

### O que caracteriza a decomposição celular?

**Resposta:**

Vários tipos de células básicas, instâncias parametrizadas, e um único operador de "colar". As células podem ser qualquer objeto topologicamente equivalente a uma esfera (sem buracos). Exemplo: malhas de elementos finitos (FEM) para análise estrutural (FEA).

### Por que surgiu a subdivisão de espaço e como o sólido é definido nas representações por células?

**Resposta:**

Para superar o consumo de memória da enumeração exaustiva, com subdivisão adaptativa. Às células se atribuem valores de um campo escalar F(x,y,z), constante em cada célula; o sólido é o conjunto de pontos com A < F(x,y,z) < B.

### Descreva a quadtree e o critério de parada cheio/vazio/cheio-vazio.

**Resposta:**

Cada nó é um quadrado; cada nó interno tem 4 filhos (NO, NE, SO, SE). Começa-se com um quadrado envolvendo o objeto, divide-se em 4 e classifica-se cada um: cheio (todo dentro), vazio (todo fora) ou cheio-vazio (parcial). Só os cheio-vazios são subdivididos de novo, até restarem apenas cheios e vazios (ou atingir a resolução mínima). A octree é o análogo 3D, com 8 filhos.

### Para que se usam quadtrees e octrees, e que propriedade as torna eficientes?

**Resposta:**

Frustum culling, detecção de colisão, operações de união e interseção, guardar pontos e malhas. Se o pai é (ou não é) relevante, todos os filhos também são (ou não são): subárvores inteiras são aceitas ou descartadas de uma vez. Desvantagem: trabalhosas de manipular.

### O que é uma BSP-tree e como difere da octree?

**Resposta:**

Binary Space Partitioning: cada nó divide o espaço em dois por um plano qualquer (não necessariamente alinhado aos eixos); as folhas são poliedros convexos. A octree divide sempre em 8 cubos alinhados, com lados em potências de 2.

### Por que se usam triângulos nas malhas de polígonos?

**Resposta:**

Têm exatamente 3 vértices por face e são sempre planares; um vértice pode pertencer a qualquer número de faces; a adjacência é calculada em tempo constante.

### O que são triangle strip e triangle fan, e qual a vantagem?

**Resposta:**

Strip: o primeiro triângulo usa 3 vértices e cada seguinte só 1 novo (com os 2 anteriores). Fan: todos os triângulos compartilham um vértice central. Vértices comuns são enviados e processados uma única vez.

### O que é LOD e qual o critério mais usado?

**Resposta:**

Level of Detail: representações alternativas do mesmo objeto, de resoluções diferentes, ativadas por um critério; o mais comum é a distância à câmera (longe, o objeto ocupa poucos pixels e o detalhe não é percebido). Resolve o compromisso "mais polígonos = menos facetado, mas mais processamento".

### Diferencie LOD discreto, contínuo e view-dependent.

**Resposta:**

**Discreto**: níveis gerados em pré-processamento, cada um com um intervalo de distância; em execução escolhe-se o nível (ex.: nó LOD do VRML/X3D). **Contínuo**: níveis gerados em tempo de execução. **View-dependent**: extensão do contínuo que usa a posição do observador para variar o detalhe dentro do próprio modelo (ex.: terrenos).

### Como funciona o modelo construtivo (CSG) e qual seu custo?

**Resposta:**

O sólido é uma combinação de primitivas (instâncias de sólidos primitivos) por união, interseção e diferença, codificada numa árvore: operações e transformações nos nós internos, primitivas (tipicamente quádricas) nas folhas. Muito eficiente em armazenamento, mas visualizar exige avaliar e combinar as superfícies: caro.

### O que é o modelo half-space e como se relaciona ao CSG?

**Resposta:**

Funções f(x,y,z) dividem o espaço em f < 0 e f > 0, metades limitadas (esfera) ou não (cilindro infinito). Ex.: cilindro finito = (x²+y² < r²) ∩ (z > a) ∩ (z < b). No CSG o usuário só manipula sólidos limitados, e o computador os modela internamente como combinações de semiespaços.

### O que são operações booleanas regularizadas e por que o CSG as usa?

**Resposta:**

Um objeto é regular se o fechamento do seu interior é igual ao próprio conjunto. As operações regularizadas (interior, depois fechamento) eliminam partes de dimensão inferior, como a face solta da interseção de dois cubos que só se tocam, garantindo que o resultado seja sólido (fechamento sob operações booleanas).

### Como a B-rep representa um sólido?

**Resposta:**

Pela fronteira: sólido → superfícies → faces → arestas → vértices. As faces têm representação matemática compacta (plano, cilindro, toro, Bézier); no caso poliedral, polígonos que delimitam uma região fechada. Separa topologia (conectividade) e geometria (coordenadas). É o que a maioria dos modeladores de sólidos usa.

### O que diz a fórmula de Euler para poliedros e para que servem os operadores de Euler?

**Resposta:**

V − A + F = 2 (vértices − arestas + faces), para poliedros sem buracos; cubo: 8 − 12 + 6 = 2. Os operadores de Euler modificam a B-rep acrescentando/removendo elementos em conjunto sem violar a relação, ajudando a manter o sólido válido.

### Compare codificação explícita, ponteiros para lista de vértices e ponteiros para lista de arestas.

**Resposta:**

**Explícita**: cada face guarda as coordenadas dos vértices; muita redundância, adjacências exigem algoritmos geométricos, cada aresta desenhada duas vezes. **Lista de vértices**: faces apontam vértices; economiza memória, mas adjacência ainda é difícil e arestas são desenhadas duas vezes. **Lista de arestas**: faces apontam arestas, arestas desenhadas uma vez, e cada aresta pode apontar suas duas faces.

### O que é a estrutura winged-edge e qual sua principal vantagem?

**Resposta:**

(Baumgart, 1974) A informação fica nas arestas, com número fixo de campos: os dois vértices, as duas faces e as quatro arestas vizinhas (as "asas"). Os 9 tipos de adjacência entre vértices, arestas e faces são obtidos em tempo constante. Atualizada por operadores de Euler (V − A + F = 2).

### Para que serve a radial-edge?

**Resposta:**

(Weiler, 1986) Representa objetos non-manifold, armazenando a lista ordenada de faces incidentes em cada aresta (pode haver mais de duas). Muito mais complicada que a winged-edge.

### Por que modeladores comerciais são híbridos (CSG + B-rep)?

**Resposta:**

Cada método tem limitações; peças difíceis num são fáceis no outro. Do lado B-rep: extrusão, revolução, varredura e mesclagem de perfis 2D. Do lado CSG: primitivas sólidas e operações booleanas.

### O que significa um sólido ser completo e ser válido?

**Resposta:**

**Completo**: permite classificar qualquer ponto como dentro, fora ou sobre o objeto (endereçabilidade espacial / pertinência a conjunto). **Válido**: sem arestas ou faces penduradas, o que permite análise de interferência, propriedades de massa, elementos finitos, CAPP, visão de máquina e NC.

### O que é modelagem baseada em features?

**Resposta:**

Modelagem com "primitivas de engenharia" (furos, rasgos, chanfros, ressaltos) em vez de formas analíticas. Uma feature é constituinte físico da peça, mapeável para uma forma genérica, tecnicamente significante e de propriedades previsíveis. A biblioteca de features deve ser extensível.

### O que é modelagem paramétrica?

**Resposta:**

Modelos com dimensões variáveis: ligações bidirecionais entre modelo e cotas regeneram a geometria quando uma dimensão muda. Parâmetros vêm de cotas de esboços, dimensões 3D, parâmetros de operações e equações do usuário. Divide-se em dirigida por dimensões e baseada em restrições (paralelismo, concentricidade).

### Quando se precisa de modelos non-manifold? Dê exemplos.

**Resposta:**

Quando há elementos que um sólido comum não representa: faces de peças que se tocam (transferência de calor), elementos 1D/2D dentro de um sólido (propagação de rachadura), materiais híbridos (painel sanduíche). Codificados, por exemplo, com a radial-edge.

### Compare CSG, B-rep e células quanto a: classificar um ponto, exibir a superfície e operações booleanas.

**Resposta:**

**CSG**: classificar ponto é fácil; booleanas são a base; garante solidez se as primitivas forem sólidas; exibir a superfície exige avaliação cara. **B-rep**: exibir pontos da superfície é fácil (interseções explícitas); classificar ponto e booleanas são difíceis; precisa de checagem de validade; mais flexível, preferida no CAD. **Células**: classificar é imediato (sinal do campo); booleanas fáceis; exibir a superfície requer resolver equação.

### Quais conversões entre representações são simples e quais são complicadas?

**Resposta:**

CSG → B-rep: "avaliação da fronteira". B-rep → CSG: muito complicada. B-rep → células: simples. Células → B-rep: relativamente simples (marching cubes). CSG → células: simples. Células → CSG: complicada.

### O mesmo wireframe à esquerda é compatível com os sólidos à direita. Que problema isso mostra e qual a solução?[Figura: Modelo em arame e interpretações sombreadas](https://revisao-cg.karolayne.com/img/ap-wireframe.webp)

**Resposta:**

**Ambiguidade** do modelo de arame: ele guarda só vértices e arestas, sem faces, então não diz o que é dentro e o que é fora; o mesmo conjunto de linhas pode ser uma moldura com furo, um bloco maciço ou dois sólidos encaixados. Também impede remover linhas ocultas, calcular volume ou sombrear.

**Solução**: modelos de sólido (B-rep, CSG, decomposição), que representam a fronteira com faces e/ou o volume.

### Que operação a esquerda ilustra, e por que a interseção de A e B (que se tocam numa face) deve dar vazio?[Figura: Quadrado com aresta pendurada passando por interior e fecho; dois sólidos encostados](https://revisao-cg.karolayne.com/img/ap-regular.webp)

**Resposta:**

**Regularização**: fecho do interior. O interior elimina a aresta pendurada e o fecho recupera a fronteira; o resultado é um sólido regular, sem partes de dimensão menor.

A e B só se tocam numa face: a interseção comum é uma face sem volume (não é um sólido). A interseção **regularizada** (∩*) tira o interior (vazio) e o fecho continua vazio. As booleanas do CSG são regularizadas para que o resultado de operar sólidos seja sempre um sólido.

### Ao desenhar esta malha codificada por faces (cada face com sua lista de vértices), que desperdício acontece e como evitá-lo?[Figura: Malha triangular de uma placa com furos](https://revisao-cg.karolayne.com/img/ap-faces-arestas.webp)

**Resposta:**

Cada **aresta interna é desenhada duas vezes**, uma por face vizinha (além de os vértices serem repetidos e a adjacência exigir comparação geométrica).

**Solução**: lista de arestas (cada aresta com seus 2 vértices e 2 faces, desenhada uma vez) ou estruturas como winged-edge e half-edge, que também respondem às adjacências diretamente.

### O mesmo personagem com quantidades diferentes de polígonos. Qual o compromisso e que técnica o resolve em tempo real?[Figura: Personagem com mais e menos detalhe na malha](https://revisao-cg.karolayne.com/img/ap-poligonos.webp)

**Resposta:**

Mais polígonos: superfícies menos facetadas, mas mais processamento (vértices, memória, draw). Menos polígonos: leve, mas facetado.

**LOD (nível de detalhe)**: várias versões do modelo, escolhidas pela distância (ou tamanho na tela): longe, a versão simples, que ninguém distingue da detalhada. Pode ser discreto, contínuo ou dependente da vista (terrenos).

### A mesma cabeça com quadriláteros (esquerda) e triângulos (direita). Por que as engines usam triângulos e por que a modelagem prefere quadriláteros?[Figura: Duas cabeças em wireframe azul](https://revisao-cg.karolayne.com/img/ap-tri-quad.webp)

**Resposta:**

**Triângulos**: três pontos estão sempre num plano, então a face é sempre plana; um quadrilátero pode ser não planar e, conforme a diagonal escolhida, dobra de um jeito ou de outro, mudando o sombreamento e deformando texturas. A GPU rasteriza triângulos.

**Quadriláteros**: mais fáceis de modelar, subdividir e organizar em edge loops (boa deformação). A conversão é automática: (a,b,c,d) → (a,b,c) + (a,c,d).

### Nesta estrutura, como listar os vizinhos de v0 sem nenhuma busca? Que ambiguidade da winged-edge ela elimina?[Figura: Quadrado com dois triângulos e semiarestas h0 a h9](https://revisao-cg.karolayne.com/img/ap-halfedge.webp)

**Resposta:**

**Half-edge**: cada aresta vira duas semiarestas opostas (origem, gêmea, próxima, anterior, face). Para o anel de v0, parta de uma semiaresta que sai dele (h0 → v1) e repita `próxima(gêmea(h))`: h6 → h9 (v3), h5 → h3 (v2), h2 → h0 (fim).

Cada semiaresta pertence a uma só face, então não há a dúvida de "qual lado" da winged-edge, onde o mesmo registro é percorrido em sentidos opostos pelas duas faces.

### O que cada semiaresta guarda na estrutura half-edge?

**Resposta:**

O vértice de origem, a **gêmea** (semiaresta oposta), a **próxima** e a **anterior** no laço da sua face, e a face à esquerda. Cada vértice guarda uma semiaresta que sai dele; cada face, uma do seu laço. É a estrutura mais usada em processamento de malhas.

### Enuncie a fórmula de Euler e use-a para testar uma malha triangular fechada com V = 100, A = 290, F = 196.

**Resposta:**

Para poliedros simples (equivalentes a uma esfera): V − A + F = 2. Aqui, 100 − 290 + 196 = 6 ≠ 2: a malha tem defeito (faces duplicadas, buracos, componentes soltos). Em malhas triangulares fechadas vale também 3F = 2A: com F = 196 deveria haver A = 294.

### Qual a fórmula de Euler–Poincaré? Verifique numa moldura (cubo com furo quadrado passante).

**Resposta:**

V − A + F − R = 2(S − H), com R anéis internos, S cascas e H furos passantes (gênero). Moldura: V = 16, A = 24, F = 10, R = 2, S = 1, H = 1: 16 − 24 + 10 − 2 = 0 = 2(1 − 1).

### O que são os operadores de Euler? Construa um tetraedro com eles.

**Resposta:**

Operações elementares de edição de B-rep que preservam Euler–Poincaré; um modelo feito só com eles é topologicamente consistente. m = make, k = kill: mvsf, mev, mef, kemr, kfmrh e inversos.

Tetraedro: mvsf (V=1, F=1) → 3× mev (V=4, A=3) → 3× mef (A=6, F=4); 4 − 6 + 4 = 2 a cada passo.

### Como se classifica um ponto (dentro/fora) numa B-rep e por que é mais caro que no CSG?

**Resposta:**

**Teste de paridade**: lança-se um raio do ponto e contam-se as interseções com a fronteira: ímpar → dentro, par → fora (cuidado com raios que passam por vértices ou arestas). Num quadrado [0,4]² com furo [1,3]², (0,5; 2) cruza 3 vezes: dentro.

Exige intersectar o raio com muitas faces; no CSG basta testar as primitivas e combinar pela árvore.

### Por que a escultura digital facilita a criação mas atrapalha a animação?

**Resposta:**

Pincéis alteram regiões inteiras, de forma intuitiva, mas multiplicam a geometria de modo desorganizado. A malha densa e caótica pesa no processamento, é difícil de posar, complica o rigging (áreas de influência dos ossos) e dobra errado nas articulações; e a resolução fica fora do controle do escultor.

### O que é retopologia e o que são edge loops?

**Resposta:**

**Retopologia**: redesenhar a malha por cima da escultura com topologia limpa e resolução adequada (mais densa onde há expressão e flexão), pronta para receber os detalhes por texturas e deformar bem com o rig.

**Edge loops**: sequências de arestas que contornam o volume, imitando músculos: contínuos ao longo dos membros e concêntricos ao redor dos olhos e da boca.

### O que é o unwrapping (mapa UV) e por que vértices nas costuras são duplicados na exportação?

**Resposta:**

Planificar a malha 3D num mapa 2D (U, V), como desmontar uma caixa: o artista marca as costuras (seams), as partes viram ilhas, e algoritmos como o LSCM minimizam a distorção.

Um vértice numa costura pertence a duas ilhas e precisa de duas coordenadas UV; como cada vértice da GPU tem um só conjunto de atributos, ele é duplicado (como na desindexação).

### Como funciona o baking de um normal map da malha alta para a baixa?

**Resposta:**

Para cada texel do mapa UV da malha baixa: achar o ponto e o referencial tangente na superfície baixa; lançar um raio ao longo da normal (dentro de uma distância máxima, a "gaiola") até a malha alta; ler a normal no ponto atingido, convertê-la ao espaço tangente da baixa e codificar em RGB. O resultado faz a malha leve parecer a esculpida. O mesmo vale para oclusão de ambiente e alturas.

### O que um mapa de oclusão de ambiente guarda? Exemplo: 48 de 64 direções bloqueadas.

**Resposta:**

Quanto da luz ambiente chega a cada ponto: frestas e cavidades ficam mais escuras. Acessibilidade = (64 − 48)/64 = 0,25 → texel 0,25·255 ≈ 64 (cinza escuro). Num ponto plano e aberto: 255 (branco).

### Prova 2025: ao mover a câmera, a cidade aparece em blocos e sem árvores e, 0,3 s depois, detalhada, sem cair a taxa de quadros. Que técnica é essa e como suavizar a troca só com modelagem?[Figura: Cidade com prédios em blocos e sem detalhes](https://revisao-cg.karolayne.com/img/p2-2025-cesium1.webp)

**Resposta:**

**LOD hierárquico com carregamento progressivo** (3D Tiles do Cesium): árvore de blocos, cada nível mais detalhado; refina-se quando o erro geométrico projetado na tela passa de um limite. O nível grosseiro é desenhado enquanto os blocos finos carregam de forma assíncrona, por isso a taxa de quadros não cai; quando chegam, substituem (popping).

**Suavizar**: mais níveis com diferenças menores; níveis grosseiros fiéis (silhueta, texturas cozidas, árvores como impostores); geomorphing, interpolando os vértices do nível fino a partir da superfície do grosseiro.

## glTF (25 cartões)

Teoria: https://revisao-cg.karolayne.com/gltf.html

### Diferencie formatos nativos, de intercâmbio e de runtime.

**Resposta:**

**Nativos** (.blend, .ma/.mb, .lxo): salvar o trabalho na ferramenta sem perder nada. **Intercâmbio** (COLLADA, FBX, OBJ): levar modelos entre ferramentas; miram ferramentas, não a GPU; verbosos e lentos. **Runtime** (glTF): otimizado para carregar e desenhar no motor. Analogia: .bmp vs .jpg.

### Por que formatos de intercâmbio como o COLLADA são ruins para usar em runtime?

**Resposta:**

São XML + imagens, com um índice por atributo (e não por vértice), pilha de transformações por nó, polígonos e splines, materiais de "perfil comum" sem shader, formato de imagem não especificado e muita indireção em animações e skins. Exigem muitas conversões antes de chegar à API gráfica: isso pertence ao content pipeline, não ao jogo.

### Características de OBJ, FBX e COLLADA?

**Resposta:**

**COLLADA**: padrão aberto do Khronos (XML). **FBX**: proprietário da Autodesk, com SDK, binário ou ASCII. **OBJ**: da Wavefront, só geometria: sem animação, skins ou física.

### O que é o content pipeline e por que não vai junto com o jogo?

**Resposta:**

Ferramentas que rodam offline (às vezes no build) e transformam o conteúdo dos artistas no formato de runtime, otimizando e empacotando geometria, animações, texturas e shaders. O runtime é o que é distribuído; editor e pipeline são usados por desenvolvedores e artistas. Filosofia: runtime simples, trabalho empurrado para o pipeline.

### Quais são os objetivos de projeto do glTF?

**Resposta:**

Fácil e eficiente de renderizar (JSON para a estrutura, binários prontos para virar buffers da GPU); conjunto equilibrado de recursos (mais que uma API gráfica, menos que um formato de intercâmbio); extensível; código e não só especificação (pipeline, Three.js); comunidade aberta; foco inicial em WebGL, OpenGL ES e OpenGL.

### Por que o glTF usa JSON para a estrutura e binário para geometria e animação?

**Resposta:**

JSON: multiplataforma, compacto, legível, validável, minifica e comprime bem. Binário (little endian): geometria, animações e skins podem ser enviadas direto para buffers e texturas da GPU sem parsing, no máximo com descompressão (ao contrário do XML do COLLADA).

### O que significa o glTF ter um "conjunto equilibrado de recursos"?

**Resposta:**

Tem mais que uma API gráfica (hierarquia de nós, animações, skins) e menos que um formato de intercâmbio (sem física, sem várias representações de splines).

### Explique a cadeia buffer → bufferView → accessor do glTF e a correspondência com o OpenGL.

**Resposta:**

**buffer**: bloco binário (.bin). **bufferView**: trecho do buffer com destino (vértices, índices, animação), ~ `glBufferData`. **accessor**: trecho da bufferView com tipo (ex.: vec3 float), deslocamento e stride, ~ `glVertexAttribPointer`. Uma bufferView pode ter todos os vértices; cada accessor é um atributo.

### No glTF, o que são mesh, node e scene?

**Resposta:**

**mesh**: conjunto de primitivas, cada uma ~ um `glDrawElements`, com atributos apontando accessors e um material. **node**: uma ou mais meshes + transformação + filhos (hierarquia); pode ter câmera, luz ou skin. **scene**: lista dos nós raiz.

### Como o glTF descreve a aparência (image, sampler, texture, material)?

**Resposta:**

**image**: arquivo de imagem. **sampler**: filtragem e repetição (~ `glTexParameter`). **texture**: imagem + sampler (~ `glTexImage2D`). **material**: na 1.0, instância de uma technique (programa GLSL + parâmetros + estado); na 2.0, modelo PBR metallic-roughness.

### Como animações e skins aparecem no esquema do glTF?

**Resposta:**

**animation**: lê keyframes de accessors (instantes de entrada, valores de saída, interpolação LINEAR/STEP/CUBICSPLINE) e tem como alvo transformações de nós (translação, rotação em quatérnio, escala), além de parâmetros. **skin**: lista de juntas (nós) e accessor com as matrizes de bind inversas; vértices trazem JOINTS_0 e WEIGHTS_0.

### Que limpezas o content pipeline faz no conteúdo exportado?

**Resposta:**

Remove nós, malhas, materiais e techniques não usados; remove vértices não usados e duplicados; remove materiais duplicados; combina primitivas com o mesmo material e formato de vértice (evita, p. ex., uma chamada de desenho por triângulo).

### O que é desindexar uma malha e qual o efeito no tamanho dos dados?

**Resposta:**

Passar de "um índice por atributo" (COLLADA) para "um índice por vértice", exigido pelo `glDrawElements`. Atributos compartilhados são duplicados (ex.: a normal única de uma face de caixa vira 4 cópias). Reduz os dados de índice e pode aumentar os de vértice; se a maioria dos atributos não é compartilhada, o total pode até cair.

### Por que achatar a hierarquia de nós no pipeline, e qual a restrição?

**Resposta:**

Juntar meshes de nós com o mesmo material num só buffer, já transformadas para o mesmo sistema de coordenadas, aumenta o tamanho dos lotes e reduz as chamadas de desenho. Restrição: um nó animado pode ter a subárvore combinada, mas não pode ser combinado com o pai. Atlas de textura ajudam nós a compartilhar material.

### Por que o pipeline divide meshes grandes?

**Resposta:**

Para os índices caberem em `unsigned short` (até 64K vértices), exigência do WebGL 1 / OpenGL ES 2 sem extensão; alguns vértices são duplicados. Para skins, também para as matrizes de juntas caberem num array de uniforms.

### Cite técnicas de compressão de geometria/animação do pipeline.

**Resposta:**

Compressão dedicada (Open3DGC), gzip para a web, minificar JSON, omitir valores padrão (matriz identidade), escala uniforme em vez de não uniforme, matrizes 4×3 em vez de 4×4, guardar só 3 componentes de quatérnios normalizados. Considerar o tempo de descompressão.

### O que o pipeline faz com animações e skins?

**Resposta:**

Animações: reamostrar keyframes (15 fps podem bastar), amostras não uniformes (remover trechos lineares), não guardar canais constantes, comprimir. Skins: limitar juntas por vértice (2 num cotovelo, 3 num quadril, raramente mais de 4) e dividir malhas para as matrizes caberem nos uniforms.

### O que o pipeline faz com texturas?

**Resposta:**

Cria atlas (lotes maiores, menos arquivos; empacotar é NP-difícil; cuidado com mipmaps); gera mipmaps offline com mais qualidade (+1/3 de tamanho, melhora o cache da GPU); converte formatos (sem perdas na modelagem, com perdas no runtime) e comprime (DXT/S3TC, ETC2).

### No exemplo do Porsche, como o modelo é carregado e como as rodas são animadas?

**Resposta:**

`GLTFLoader.load` entrega `gltf`; `gltf.scene` é adicionada à cena. `traverse` troca o material de cada malha por `MeshPhongMaterial`. `gltf.parser.getDependencies('mesh')` devolve as malhas; as de índice 62 e 63 (roda e pneu) são giradas em X a cada quadro por um ângulo que cresce com o `clock.getDelta()`.

### À esquerda, um formato liga várias ferramentas. Que problema a direita aponta e qual é a solução?[Figura: COLLADA ligando ferramentas e formatos chegando a uma engine com interrogação](https://revisao-cg.karolayne.com/img/ap-intercambio.webp)

**Resposta:**

Formatos de **intercâmbio** (COLLADA, FBX, OBJ) resolvem a troca entre ferramentas de modelagem, mas não são feitos para a engine: são verbosos, genéricos, precisam de parsing e conversão em tempo de execução.

**Solução**: um **content pipeline** converte offline para um **formato de runtime** pronto para a GPU (glTF): buffers binários que vão direto para o WebGL/OpenGL, mínimo processamento ao carregar.

### O que o content pipeline fez com esta hierarquia de nós, e por que isso ajuda o runtime?[Figura: Árvore de nós azuis e amarelos antes e depois](https://revisao-cg.karolayne.com/img/ap-achatar.webp)

**Resposta:**

**Achatou a hierarquia**: os nós estáticos (azuis) foram fundidos, pré-multiplicando suas transformações nos vértices (ex.: nó T(2,0,0) com vértice (1,1,0) → grava (3,1,0)); só ficam os nós que precisam de transformação própria (amarelos, por exemplo animados).

Menos nós, menos multiplicações de matrizes por quadro e menos draw calls. Normais transformadas pela inversa transposta.

### Duas otimizações de textura do content pipeline. Qual problema cada uma resolve?[Figura: Dragões com várias texturas num arquivo e uma pirâmide de imagens](https://revisao-cg.karolayne.com/img/ap-atlas-mip.webp)

**Resposta:**

**Atlas de texturas** (esquerda): várias texturas num único arquivo; menos trocas de textura e menos draw calls (as coordenadas UV são remapeadas).

**Mipmaps** (direita): versões pré-reduzidas da textura; evitam aliasing (cintilação) em objetos distantes e melhoram o cache. Custam só 1/3 a mais de memória (1/4 + 1/16 + … = 1/3), e podem ser gerados no pipeline.

### Quais as principais mudanças do glTF 2.0 (2017) em relação ao 1.0?

**Resposta:**

Saíram technique/program/shader (GLSL não servia a D3D, Metal, Vulkan): materiais **PBR metallic-roughness**, neutros quanto à API. Objetos de topo viraram **arrays com índices** (não nomes). **.glb** no núcleo. Morph targets e sparse accessors. Skins com juntas como índices de nós; interpolações LINEAR, STEP, CUBICSPLINE; luzes e Draco em extensões. Norma ISO/IEC 12113:2022.

### Como é a estrutura de um arquivo .glb? Qual o tamanho com JSON de 1002 bytes e binário de 5000?

**Resposta:**

Cabeçalho de 12 bytes (magic "glTF" = 0x46546C67, versão 2, tamanho total) e blocos com 4 bytes de tamanho, 4 de tipo e os dados: primeiro o JSON (obrigatório, completado com espaços), depois o BIN (opcional, completado com zeros), alinhados a 4 bytes.

JSON 1002 → 1004. Total = 12 + (8 + 1004) + (8 + 5000) = 6032 bytes.

### Como o glTF 2.0 define a matriz de skinning de um vértice e a posição com morph targets?

**Resposta:**

Junta j: J_j = G_j·IBM_j (transformação global atual × inverse-bind). Vértice com juntas (j0..j3) e pesos (w0..w3), somando 1: K = Σw_iJ_ji (linear blend skinning). Morph: p = p_base + Σw_iΔp_i, com pesos animáveis.

## Animação (44 cartões)

Teoria: https://revisao-cg.karolayne.com/animacao.html

### O que é animação por keyframes?

**Resposta:**

Como na animação tradicional (o sênior desenha as poses-chave, o júnior os intermediários): os dados-chave são atribuídos a alguns quadros (keyframes) e os quadros intermediários são calculados por interpolação. Numa animação de 30 fps, menos de 30 quadros por segundo são definidos.

### Escreva a interpolação linear entre dois keyframes e como obter o parâmetro t a partir do tempo.

**Resposta:**

v = v_1 + t·(v_2 − v_1) = (1−t)·v_1 + t·v_2, com t = (tempo − t_k) / (t_k+1 − t_k) ∈ [0,1].

### O que são morph targets e para que servem bem?

**Resposta:**

Animação por vértice: poses pré-definidas dos vértices interpoladas/combinadas em tempo de execução. Ótimas para animação facial, mas exigem um número enorme de alvos.

### Como o MD2 guarda e reproduz a animação? Prós e contras.

**Resposta:**

Cada keyframe guarda escala, translação, nome e a posição de todos os vértices (comprimida em unsigned char); posições intermediárias por interpolação linear (parâmetro 0 a 1 entre quadros). Prós: simples, muitas ferramentas e modelos. Contras: antigo, armazena keyframes de forma ineficiente, ruim para animação realista, trabalhoso para artistas.

### Monte a hierarquia do tanque (casco, torre, canhão, rodas).

**Resposta:**

Casco: raiz. Rodas: filhas do casco e irmãs entre si. Torre: filha do casco. Canhão: filho da torre. Aonde o casco vai, rodas e torre vão; girar a torre gira o canhão; elevar o canhão não mexe na torre.

### O que é a matriz combinada numa hierarquia de frames?

**Resposta:**

A matriz final de um nó = matriz do pai (já combinada) × matriz local. Ex.: M_canhão,mundo = M_casco·M_torre·M_canhão: move/gira a parte junto com o objeto e, além disso, em relação ao pai.

### O que é skinning e qual problema ele resolve?

**Resposta:**

Animação esquelética: o modelo tem pele (malha) e esqueleto (hierarquia de ossos separada, ligada à malha). Vários ossos afetam cada vértice, com pesos que somam 1. Reduz o dobramento e vincamento dos polígonos nas articulações que ocorre com partes rígidas.

### Escreva a fórmula do skinning (linear blend) para a posição final de um vértice.

**Resposta:**

v′ = Σ_j w_j · M_j · B_j^−1 · v, com Σ w_j = 1. B_j^−1: matriz de bind inversa do osso j; M_j: matriz animada do osso (combinada com os ancestrais); w_j: peso. Na bind pose, M_j = B_j e o vértice não se move.

### Para que servem as Inverse Bind (Bone) Matrices?

**Resposta:**

Transformam o vértice do espaço da pele (objeto, na bind pose) para o espaço de cada osso. Correspondem à inversa da transformação, na bind pose, da raiz até aquele osso. Depois, a matriz animada do osso leva o vértice de volta ao espaço da pele já na pose animada.

### Quais os passos do algoritmo típico de skinning e que dados ele precisa?

**Resposta:**

1) Levar os vértices do espaço da pele ao espaço do osso com as IBMs. 2) Aplicar a animação por keyframes do quadro, que leva de volta ao espaço da pele na pose animada (ponderando pelos pesos). 3) Renderizar. Dados: nº de vértices, nº de juntas, pesos, índices das juntas por vértice e matrizes inversas.

### Qual a desvantagem do skinning citada nos slides e a solução usada em jogos?

**Resposta:**

Não reproduz movimento muscular realista (ex.: flexionar o bíceps). Mais crítico no cinema; jogos passaram a usar controladores musculares presos aos ossos que imitam os músculos.

### Por que ângulos de Euler são problemáticos para interpolar rotações? O que é gimbal lock?

**Resposta:**

Interpolar pitch, yaw e roll separadamente gera resultados incorretos (caminhos tortos, velocidade irregular). Gimbal lock: quando a rotação do meio chega a 90°, o primeiro e o terceiro eixos se alinham e perde-se um grau de liberdade.

### O que é um quatérnio e como ele representa uma rotação?

**Resposta:**

Extensão dos complexos: Q = q_xi + q_yj + q_zk + q_w, com i² = j² = k² = −1; notação [s, v] (escalar + vetor). Rotações são quatérnios unitários: rotação θ em torno do eixo unitário u é [cos(θ/2), sen(θ/2)·u]. Ex.: Q_x = [cos(pitch/2), sen(pitch/2), 0, 0].

### Como se multiplicam dois quatérnios e o que a multiplicação representa?

**Resposta:**

p·q = [s_1s_2 − v_1·v_2, s_1v_2 + s_2v_1 + v_1×v_2]. Equivale a multiplicar matrizes de rotação: compõe as rotações. Não é comutativa. A soma é componente a componente.

### Quais as vantagens dos quatérnios e como são usados na prática com OpenGL?

**Resposta:**

Interpolação fácil, sem gimbal lock, animação mais suave, menos espaço que matrizes, conversão simples para matriz. Como artistas pensam em Euler e o OpenGL usa matrizes: interpola-se tudo com quatérnios e converte-se o resultado em matriz para renderizar.

### Compare LERP e SLERP de quatérnios (fórmulas e comportamento).

**Resposta:**

**LERP**: (1−t)q_0 + t q_1. Anda pela corda; resultado não unitário (precisa normalizar: NLERP) e velocidade angular não constante.

**SLERP**: θ = arccos(q_0·q_1); [sen((1−t)θ)/sen θ]q_0 + [sen(tθ)/sen θ]q_1. Anda pelo arco, unitário, velocidade angular constante. (Se q_0·q_1 < 0, usa −q_1; se θ ≈ 0, usa LERP.)

### O que acontece se a animação avançar um quadro de animação por quadro renderizado?

**Resposta:**

A duração passa a depender do hardware: rápida demais em máquinas potentes, lenta em fracas, irregular quando a taxa oscila. Ex.: clipe de 60 quadros duraria 1 s a 60 fps, 2 s a 30 fps e 4 s a 15 fps.

### Como garantir que uma animação dure o tempo certo independentemente da taxa de quadros?

**Resposta:**

Animação baseada em tempo: medir o delta de tempo Δt entre quadros, acumular (tempo += Δt), calcular o quadro de animação = tempo × taxa da animação (fracionário) e interpolar os keyframes vizinhos. No Three.js: `mixer.update(clock.getDelta())`.

### O que é frame skipping e quando ocorre?

**Resposta:**

Quando a taxa de renderização é menor que a da animação, cada quadro renderizado avança mais de um quadro de animação, e alguns quadros nunca são exibidos (são "pulados"). A animação mantém a duração correta, mas fica menos suave. Com renderização mais rápida que a animação, há poses intermediárias interpoladas.

### Como funciona a atualização com passo fixo (acumulador)?

**Resposta:**

Acumula-se o tempo real decorrido; enquanto o acumulador ≥ 1/taxa, avança-se um passo e subtrai-se 1/taxa. Se o tempo for menor que um passo, nada muda; se for maior, avançam-se ⌊acumulado × taxa⌋ passos de uma vez (frame skipping explícito).

### Clipe de 3 s com 60 quadros e keyframes em 0, 15, 30, 45, 60: qual a taxa da animação e em que instantes estão os keyframes?

**Resposta:**

60/3 = 20 quadros por segundo (0,05 s por quadro). Keyframes a cada 15/20 = 0,75 s: 0; 0,75; 1,5; 2,25; 3,0 s.

### Esse clipe (20 fps, keyframes a cada 15 quadros) roda num sistema a 15 fps. Como se determina a pose após 1 s?

**Resposta:**

Cada quadro renderizado dura 1/15 s ≈ 1,33 quadro de animação (5 dos 20 quadros por segundo são pulados). Após 15 quadros, tempo = 1,0 s → quadro 20, que não é keyframe: fica entre K15 (0,75 s) e K30 (1,5 s), com t = (20−15)/(30−15) = 1/3. Pose: translações/escalas por LERP e rotações por SLERP(q_15, q_30, 1/3), osso a osso, e depois o skinning.

### No Three.js, qual o papel de AnimationClip, AnimationMixer e AnimationAction?

**Resposta:**

**AnimationClip**: animação reutilizável, conjunto de KeyframeTracks (tempos + valores de uma propriedade de um nó). **AnimationMixer**: reprodutor de animações de um objeto; atualizado a cada quadro com o delta. **AnimationAction**: `mixer.clipAction(clip)`, controla a execução de um clipe (play, stop, peso, velocidade, loop).

### O que faz action.crossFadeTo(outra, 3, true) e por que as duas ações precisam estar tocando?

**Resposta:**

Transição suave em 3 s: o peso da primeira vai de 1 a 0 e o da segunda de 0 a 1, e a pose é a mistura ponderada. Com warp = true, as velocidades são ajustadas para sincronizar os ciclos (passo de andar e de correr). As duas tocam porque a pose é a combinação de ambas durante a transição.

### Por que usar SkeletonUtils.clone em vez de clone() para copiar um personagem com skin?

**Resposta:**

A malha com skin referencia os ossos do esqueleto; o clone comum faria a cópia continuar presa aos ossos do original. O SkeletonUtils.clone recria o esqueleto e religa a pele aos ossos novos, permitindo animar cópias de forma independente.

### Como um sampler de animação do glTF calcula o valor num instante?

**Resposta:**

O accessor de entrada traz os instantes dos keyframes; o de saída, os valores (translação, rotação em quatérnio, escala ou pesos de morph). O canal aponta o nó e a propriedade. A interpolação (LINEAR, com SLERP para rotações; STEP; CUBICSPLINE) diz como calcular o valor entre os keyframes que cercam o instante.

### Duas curvas de interpolação entre dois keyframes. Que problema a linear tem e como a curva vermelha o resolve?[Figura: Gráfico com reta azul e curva vermelha em S](https://revisao-cg.karolayne.com/img/ap-slowinout.webp)

**Resposta:**

A **linear** dá velocidade constante: movimento mecânico, que começa e para bruscamente.

A **slow in / slow out** (ex.: smoothstep s(t) = 3t² − 2t³) começa e termina com velocidade zero: acelera no início, desacelera no fim. Indo de 0 a 10 em 4 passos: linear 0; 2,5; 5; 7,5; 10 e suavizado 0; 1,56; 5; 8,44; 10.

### O tubo dobrado em A e em B usa o mesmo rig. O que muda, e o que significam as cores à direita?[Figura: Tubo dobrado com vinco e suave, e mapas coloridos](https://revisao-cg.karolayne.com/img/ap-weightpaint.webp)

**Resposta:**

Em A, cada grupo de vértices segue o seu osso de forma "mecânica" e a malha vinca na junta. Em B, com **weight painting**, os vértices perto da junta são influenciados parcialmente pelos dois ossos e a dobra fica suave.

As cores são os pesos de um osso em cada vértice: azul = 0%, vermelho = 100%. São os w_j do skinning; permitem um rig simples, com poucos ossos.

### O vértice v = (2,5; 0,2) tem pesos 0,3 (braço) e 0,7 (antebraço). O antebraço dobrou 90° no cotovelo (2, 0). De onde vêm K₁v = (1,8; 0,5) e o ponto verde?[Figura: Gráfico do braço 2D com ombro, cotovelo e posições do vértice](https://revisao-cg.karolayne.com/img/ap-lbs.webp)

**Resposta:**

K_1 = T(2,0)·R(90°)·T(−2,0): a IBM leva v ao espaço do cotovelo, (0,5; 0,2); a rotação dá (−0,2; 0,5); a translação, (1,8; 0,5). Pelo braço (K_0 = I), v fica em (2,5; 0,2).

**LBS**: 0,3·(2,5; 0,2) + 0,7·(1,8; 0,5) = (2,01; 0,41), 70% do caminho até a posição presa ao antebraço, suavizando a dobra.

### O gráfico mostra o raio de um anel do pulso conforme a torção entre dois ossos de peso 0,5. Por que a curva vermelha cai a zero e o que é a azul?[Figura: Gráfico do raio relativo pela torção, curva vermelha e reta azul](https://revisao-cg.karolayne.com/img/ap-lbs-dqs.webp)

**Resposta:**

**Vermelha: linear blend skinning**. A média de duas rotações não é uma rotação, ela encolhe: o raio vira r·cos(θ/2). Em 180°, o anel colapsa num ponto: efeito **candy wrapper** (embrulho de bala). Nas flexões fortes, a dobra perde volume.

**Azul: dual quaternion skinning**. Mistura quatérnios duais e normaliza: o resultado é sempre rotação + translação, sem perda de volume (pode inchar levemente na flexão; não suporta escala diretamente).

### Um cardã de três anéis antes e depois de girar o anel do meio 90°. Qual problema aparece em (b) e qual a solução para animação?[Figura: Três anéis independentes e depois dois anéis coplanares](https://revisao-cg.karolayne.com/img/ap-gimbal.webp)

**Resposta:**

**Gimbal lock**: com a rotação do meio a 90°, os anéis externo e interno passam a girar em torno do mesmo eixo; perde-se um grau de liberdade, e algumas orientações vizinhas só se alcançam com saltos nos ângulos de Euler. Interpolar Euler também dá caminhos tortos.

**Solução**: representar e interpolar rotações com **quatérnios** (SLERP), convertendo para matriz na hora de renderizar.

### Os pontos para t = 0; 0,25; 0,5; 0,75; 1 entre q₀ e q₁ por três métodos. Identifique LERP, NLERP e SLERP e o defeito de cada um.[Figura: Arco e corda entre q0 e q1 com pontos](https://revisao-cg.karolayne.com/img/ap-slerp.webp)

**Resposta:**

**LERP**: pontos igualmente espaçados na *corda*; ficam dentro da esfera, não unitários (não são rotações sem normalizar).

**NLERP**: LERP normalizado, projetado no arco; unitário, mas os pontos se concentram no meio: velocidade angular variável.

**SLERP**: passos iguais no *arco*, velocidade angular constante. Mais cara (arccos e senos). Com keyframes próximos, NLERP é quase igual e mais barata.

### Ângulo de rotação em função de t, para uma rotação total de 160°. Por que uma curva é reta e a outra não, e quando isso importa?[Figura: Gráfico com reta azul e curva tracejada vermelha](https://revisao-cg.karolayne.com/img/ap-nlerp-vel.webp)

**Resposta:**

A **SLERP** (azul) tem velocidade angular constante: ângulo linear em t. A **NLERP** (vermelha) normaliza pontos da corda, que se projetam mais concentrados no meio do arco: a derivada varia (mais lenta nas pontas, mais rápida no meio).

A diferença só aparece em rotações grandes entre duas chaves (câmeras, por exemplo); com keyframes próximos, como nas juntas de um personagem, NLERP basta e é mais barata.

### Como é um osso num rig e como funciona a hierarquia de parenting?

**Resposta:**

Raiz (head, o pivô), corpo (só direção e comprimento) e ponta (tail). Não tem superfície nem aparece no render.

O pai influencia o filho, nunca o contrário, e a ponta do pai é o eixo do filho: girar o ombro move até a mão; girar a mão não move o resto. Ossos irmãos (dedos) não se influenciam.

### Diferencie cinemática direta (FK) e inversa (IK). Para dois ossos de comprimento 1 com θ₁ = 30° e θ₂ = 45°, onde fica a mão?

**Resposta:**

**FK**: giram-se as juntas na ordem da hierarquia e a posição da mão resulta. **IK**: posiciona-se a mão (alvo) e o sistema calcula os ângulos (pés presos ao chão, mãos segurando objetos).

x = cos 30° + cos 75° = 1,125; y = sen 30° + sen 75° = 1,466. A IK desse alvo dá cos θ_2 = (x² + y² − 2)/2 → θ_2 = 45° (ou −45°, cotovelo para baixo); alvo além de L_1 + L_2 é inalcançável.

### Como se associa o esqueleto à malha num programa 3D?

**Resposta:**

A malha vira filha do rig (parenting); a superfície é separada em grupos de vértices (vertex groups) conforme as articulações; cada grupo é ligado ao osso de mesmo nome (nomenclatura clara, ex.: "L arm", "R hand"); e o weight painting gradua a influência de cada osso.

### Por que o linear blend skinning perde volume? Calcule o raio para torção de 90° e 180° com pesos 0,5/0,5.

**Resposta:**

A média de duas matrizes de rotação não é uma rotação: encolhe. Com torção θ, o raio vira r·cos(θ/2). θ = 90°: 0,707r (vértice (5; 1; 0) vai a (5; 0,5; 0,5)). θ = 180°: 0, o anel colapsa no eixo: **candy wrapper**. Correção: dual quaternion skinning.

### Como funciona o dual quaternion skinning e quais seus cuidados e limites?

**Resposta:**

Cada transformação rígida vira um quatérnio dual unitário q_r + εq_d (q_d = ½tq_r); mistura-se Σw_iq̂_i e normaliza-se, voltando a rotação + translação: sem colapso.

Cuidados: trocar o sinal dos que estão no hemisfério oposto (q e −q são a mesma rotação). Limites: não suporta escala diretamente, leve inchaço em flexões; custo um pouco maior que o LBS.

### O que acontece se a SLERP receber −q₁ (mesma rotação de q₁) sem correção?

**Resposta:**

O produto escalar fica negativo e o caminho vai pelo lado longo. Ex.: identidade → 90° em z, mas com −q_1: θ = 135° e, em t = 0,5, o resultado é 135° em torno de −z, metade de um giro de 270° no sentido oposto. Correção: se q_0·q_1 < 0, usar −q_1 (caminho mais curto).

### Escreva o algoritmo de SLERP robusto.

**Resposta:**

1) d = q_0·q_1. 2) Se d < 0: q_1 = −q_1, d = −d. 3) Se d > 0,9995: retornar normalizar((1−t)q_0 + tq_1) (NLERP, evita dividir por sen θ ≈ 0). 4) θ = arccos d; a = sen((1−t)θ)/sen θ; b = sen(tθ)/sen θ. 5) Retornar aq_0 + bq_1.

### Por que não interpolar matrizes de rotação elemento a elemento? Dê um exemplo.

**Resposta:**

O resultado não é uma rotação. ½(I + R_z(90°)) = rotação de 45° com escala 0,707 (encolhe); ½(I + R_z(180°)) = diag(0, 0, 1), singular, achata tudo no eixo z. A SLERP dos quatérnios dá as rotações puras de 45° e 90°.

### O que o motor faz, a cada quadro e para cada junta, para animar um personagem com skinning?

**Resposta:**

1) Acha os keyframes k e k+1 que cercam o instante τ e u = (τ − t_k)/(t_k+1 − t_k). 2) LERP na translação e na escala, SLERP (ou NLERP) na rotação. 3) Converte o quatérnio em matriz e monta a local L_j. 4) Matrizes combinadas M_j = M_paiL_j, paleta K_j = M_jB_j^−1 para a GPU. 5) No vertex shader, v′ = Σw_iK_jiv.

### Como se misturam dois clipes (andar e correr) e por que isso é fácil na animação esquelética?

**Resposta:**

Junta a junta: q = SLERP(q_andar, q_correr, β) e t = (1−β)t_andar + βt_correr, com β indo de 0 a 1 durante a transição (ex.: 0,2 s). Funciona porque os dois clipes animam o mesmo esqueleto; com animação por vértice (morph/MD2) cada clipe teria suas próprias posições.

### Prova 2025: um personagem MD2 desacelera de correr para andar. Como interpolar dentro de cada clipe e como fazer a transição suave?[Figura: Quadros de correr e de andar com t_r e t_w](https://revisao-cg.karolayne.com/img/p2-2025-md2.webp)

**Resposta:**

**Dentro do clipe**: t = tempo decorrido / duração de um quadro (via delta time); cada vértice v = v_k + t(v_k+1 − v_k); em t ≥ 1 avança o quadro (e volta ao início do ciclo).

**Transição**: os dois clipes continuam tocando com seus relógios t_r e t_w; mistura-se v = (1 − α)v_correr(t_r) + α v_andar(t_w), com α de 0 a 1 (pelo tempo ou pela velocidade), sincronizando a fase dos passos. Com skinning, interpola-se e mistura-se por junta (SLERP nas rotações).

## Reflexos e relevo (39 cartões)

Teoria: https://revisao-cg.karolayne.com/ambiente.html

### Este é um mapa de ambiente em latitude-longitude. Que problema a imagem deixa visível e que consequências ele tem?[Figura: Mapa-múndi com latitude e longitude igualmente espaçadas](https://revisao-cg.karolayne.com/img/am-latlong.webp)

**Resposta:**

O **estiramento nos polos**: perto deles uma linha inteira da textura representa quase um único ponto, então os polos recebem muito mais texels que o equador. Consequências: memória desperdiçada, artefatos de filtragem nas duas singularidades (o núcleo do filtro não acompanha o estiramento) e o custo de arccos/atan2 na GPU.

O cube map tem amostragem muito mais uniforme.

### Dois pontos do mesmo sphere map ligados de duas formas. Qual é a correta, por que a outra aparece na prática, e como evitar?[Figura: Dois sphere maps em anéis com um arco e um segmento reto](https://revisao-cg.karolayne.com/img/am-sphere-interp.webp)

**Resposta:**

O caminho correto entre as coordenadas é o **arco** (esquerda). O rasterizador interpola linearmente as coordenadas de textura entre os vértices e percorre a **corda** (direita), atravessando os anéis errados: o mapeamento do sphere map é altamente não linear.

**Solução**: calcular as coordenadas por pixel, no fragment shader, ou usar polígonos pequenos (malha refinada).

### Duas planificações da esfera de direções. Quais são, e que vantagem a da direita tem sobre o paraboloide dual?[Figura: Duas esferas com padrões quadrados e em losango](https://revisao-cg.karolayne.com/img/am-octaedrico.webp)

**Resposta:**

Cube map (esquerda) e **mapeamento octaédrico** (direita): a direção é normalizada pela norma L1 (fica sobre o octaedro |x|+|y|+|z| = 1) e as oito faces são desdobradas num quadrado.

As costuras coincidem com as bordas da textura, então o modo de amostragem com volta (wrap) resolve a filtragem sozinho, ao contrário da costura cara do paraboloide dual. Distorção parecida com a do cube map; também serve para comprimir vetores unitários em 2 números.

### À esquerda, a textura; à direita, o resultado. Que textura é essa, por que ela é azulada, e onde a ilusão falha?[Figura: Textura azul e rosa com círculos e o cubo de madeira com relevo](https://revisao-cg.karolayne.com/img/am-normalmap.webp)

**Resposta:**

Um **normal map**: cada canal guarda uma componente da normal, (n + 1)/2·255. A normal sem perturbação (0, 0, 1) vira (128, 128, 255), azul claro, por isso o mapa é azulado.

A ilusão falha porque a geometria não muda: o topo do cubo parece achatado em ângulo rasante, a silhueta continua reta e os relevos não projetam sombra entre si (para isso: displacement, parallax ou horizon mapping).

### A mesma fachada sem e com uma técnica, e as duas texturas embaixo. Qual técnica, e por que ela usa espaço tangente?[Figura: Fachada de templo sem e com relevo e duas texturas azuladas](https://revisao-cg.karolayne.com/img/am-normalmap-jogo.webp)

**Resposta:**

**Normal mapping**: as texturas trocam a normal usada na iluminação pixel a pixel, simulando relevo de mesoescala sem adicionar triângulos.

No **espaço tangente** (relativo a t, b, n de cada vértice), o mapa funciona mesmo se a malha for animada ou deformada e pode ser reutilizado em várias superfícies; ainda comprime melhor (z se reconstrói de x e y). Em espaço do mundo ou do objeto, ficaria preso àquela geometria.

### Reflexo do dinossauro num piso espelhado. O que está errado à esquerda e como a direita foi obtida?[Figura: Dinossauro verde sobre piso vermelho com dois tipos de reflexo](https://revisao-cg.karolayne.com/img/am-espelho-vaza.webp)

**Resposta:**

**Problema**: o mundo refletido aparece fora da região do espelho. Desenhar a cena refletida sem limitar a área só funciona se algo real cobrir o excesso; onde não há nada (fundo), o reflexo vaza.

**Solução**: o **stencil buffer**. Desenha-se o espelho gravando 1 no stencil onde ele é visível e desenha-se o mundo refletido só onde stencil = 1.

### As três imagens da direita são passadas para desenhar o espelho da parede. Descreva cada uma.[Figura: Quarto com espelho e três imagens das passadas](https://revisao-cg.karolayne.com/img/am-espelho-stencil.webp)

**Resposta:**

1) A cena sem o espelho (cor e profundidade). 2) O stencil depois de desenhar o polígono do espelho sem escrever cor: 1 (branco) onde o espelho passou no teste de profundidade, isto é, onde está visível. 3) Limpa-se a profundidade dentro da região e desenha-se o mundo refletido (matriz do espelho, culling invertido, plano de recorte) só onde stencil = 1. Por fim, opcionalmente, o vidro com transparência.

### Dois espelhos paralelos produzem esta imagem. Como se renderizam espelhos que veem espelhos e por que é preciso um limite?[Figura: Corredor com esfera e cone repetidos entre espelhos](https://revisao-cg.karolayne.com/img/am-recursivo.webp)

**Resposta:**

Formulação recursiva: depois de desenhar o reflexo dentro de um espelho, desenham-se os espelhos visíveis dentro dele, compondo as matrizes de reflexão (B visto por A usa M_AM_B) e incrementando o valor do stencil a cada nível.

Dois espelhos paralelos gerariam infinitas imagens (com espelhos a 4 unidades, as imagens se afastam de 8 em 8), e cada nível custa mais uma passada: limita-se a profundidade da recursão.

### Os objetos foram sombreados só com as duas texturas da direita. Que técnica é essa e qual a sua limitação?[Figura: Bule e objetos metálicos e duas texturas esféricas](https://revisao-cg.karolayne.com/img/am-matcap.webp)

**Resposta:**

**MatCap**: dois sphere maps, um indexado pela normal em espaço de visão (difuso) e outro pelo vetor refletido (especular), somados. Barato e convincente, popularizado pelo ZBrush.

**Limitação**: o sphere map vale para uma direção de visão fixa, então a iluminação acompanha a câmera; ao girar a vista, a luz "gira junto". Não depende da cena real.

### No mapeamento de ambiente refrativo, que vetor indexa o mapa e que simplificação a figura mostra?[Figura: Câmera, vetor I, objeto transparente e vetor T até o mapa](https://revisao-cg.karolayne.com/img/am-refracao.webp)

**Resposta:**

O vetor refratado **T**, calculado pela lei de Snell na primeira interseção (T = ηI + (w − k)n, com η = n_1/n_2), consulta o mapa de ambiente.

**Simplificação**: a segunda refração, na saída do objeto, é ignorada, porque exigiria saber onde o raio sai (espessura e face traseira). Costuma-se misturar com o reflexo pelo Fresnel e usar η diferente por canal para dispersão.

### Qual a hipótese fundamental do mapeamento de ambiente e quando ela falha?

**Resposta:**

A radiância incidente depende **só da direção**, não da posição: o ambiente está "no infinito". Exige que objetos e luzes refletidos estejam longe e que o objeto não reflita a si mesmo.

Falha com objetos próximos (paralaxe errada), autorreflexos (o bico do bule não aparece no corpo) e superfícies planas grandes, onde poucos graus de variação do reflexo esticam uma pequena parte do mapa.

### Com n = (0; 0,6; 0,8) e v = (0, 0, 1) (para o olho), calcule o vetor refletido. Qual a fórmula e de onde vem?

**Resposta:**

r = 2(n·v)n − v. n·v = 0,8, então r = (0; 0,96; 0,28), unitário.

Decompõe-se v em parte paralela à normal, (n·v)n, e tangente, v − (n·v)n; a reflexão mantém a paralela e inverte a tangente. (O `reflect(I, N)` do GLSL usa I saindo do olho: I − 2(N·I)N, mesmo resultado.)

### Quais os passos do mapeamento de reflexão?

**Resposta:**

1) Gerar ou carregar a textura do ambiente. 2) Em cada pixel de um objeto reflexivo, obter a normal. 3) Calcular o vetor de visão refletido. 4) Converter o vetor em (u, v) com a função projetora (lat-long, sphere, cube…). 5) Usar o texel como radiância incidente, multiplicada pelo Fresnel.

### Como se indexa um mapa lat-long com r = (0,6; 0; 0,8) (z para cima)?

**Resposta:**

ρ = arccos(r_z) = arccos 0,8 = 0,6435 rad; φ = atan2(r_y, r_x) = 0. u = φ/2π = 0 e v = ρ/π = 0,2048 (somar 2π a φ se negativo).

### Como se calculam as coordenadas de um sphere map a partir do vetor refletido r, e por quê?

**Resposta:**

No espaço do mapa o olho olha ao longo de v = (0, 0, 1). A normal da esfera é o bissetor entre r e v: n ∝ r + v = (r_x, r_y, r_z + 1). Numa esfera unitária, a normal é a posição do ponto, e x, y levados a [0, 1] são as coordenadas:

m = √(r_x² + r_y² + (r_z+1)²); u = r_x/2m + 0,5; v = r_y/2m + 0,5. Singularidade em r = (0, 0, −1) (m = 0): toda a borda.

### Quais as vantagens e os problemas do sphere mapping?

**Resposta:**

**Vantagens**: simples, uma única singularidade (a borda), obtido fotografando uma esfera espelhada (light probe); o primeiro em hardware.

**Problemas**: amostragem desigual, pouca resolução na borda; vale para uma só direção de visão (mudar a vista exige recalcular; na prática acompanha a câmera); mapeamento não linear, e a interpolação linear das coordenadas pega texels errados.

### R = (0,3; 0,2; 0,8). Que face do cube map é consultada e quais as coordenadas (versão simplificada)?

**Resposta:**

A face é a da componente de maior módulo, com seu sinal: r_z = 0,8 → **+Z**. Divide-se as outras pela dominante: 0,3/0,8 = 0,375 e 0,2/0,8 = 0,25, e leva-se de [−1, 1] a [0, 1]: (0,6875; 0,625). (No OpenGL, t usa −r_y: 0,375.) Não é preciso normalizar R.

### Por que o cube map é o mapa de ambiente mais usado, e como se cria um?

**Resposta:**

É **independente da vista** (serve para qualquer câmera), tem amostragem razoavelmente uniforme (melhor que o lat-long), é suportado em hardware e indexado diretamente pelo vetor R. O defeito antigo, costuras por falta de filtragem entre faces, foi resolvido nas GPUs modernas.

Criação: renderizar a cena 6 vezes do centro do cubo com FOV de 90° (pode ser a cada quadro), 6 fotos de um ambiente real, ou converter um panorama.

### Compare lat-long, sphere map, cube map, paraboloide dual e octaédrico em uma frase cada.

**Resposta:**

**Lat-long**: 1 textura, intuitivo, polos superamostrados e singulares, trigonometria cara. **Sphere**: 1 círculo, simples, depende da vista e é não linear. **Cube**: 6 quadrados, independente da vista, nativo. **Paraboloide dual**: 2 círculos, amostragem uniforme, costura cara. **Octaédrico**: 1 quadrado, costuras nas bordas da textura, bom desempenho.

### Luz do ar (1,0) para o vidro (1,5) a 45° sobre y = 0. Calcule o vetor refratado.

**Resposta:**

I = (0,7071; −0,7071; 0), n = (0, 1, 0), η = 1/1,5 = 0,6667. w = −(I·n)η = 0,4714; k = √(1 + (w − η)(w + η)) = √0,7778 = 0,8819. T = ηI + (w − k)n = (0,4714; −0,8819; 0).

θ_2 ≈ 28,13°: o raio se aproxima da normal ao entrar no meio mais denso (Snell: 1·sen 45° = 1,5·sen 28,13°).

### Quando ocorre reflexão interna total e como ela aparece na fórmula do vetor refratado?

**Resposta:**

Quando o radicando 1 + (w − η)(w + η) fica negativo: não existe raio refratado. Só ocorre indo do meio mais denso para o menos denso (η > 1), acima do ângulo crítico arcsen(n_2/n_1), ≈ 41,8° do vidro para o ar. Ex.: vidro→ar a 60°: radicando −0,6875.

### Quais as três escalas de detalhe e qual delas o bump mapping trata?

**Resposta:**

**Macro**: cobre muitos pixels, modelada com triângulos (membros, cabeça). **Micro**: menor que um pixel, fica no modelo de sombreamento (rugosidade, brilho). **Meso**: entre as duas, complexa demais para triângulos mas visível em alguns pixels (rugas, costuras, ranhuras): é a do **bump mapping**.

### Qual a ideia de Blinn (1978) no bump mapping, e qual a limitação que decorre dela?

**Resposta:**

Usar a textura para **perturbar a normal** usada na iluminação, e não para mudar a cor. A geometria continua plana; muda só a percepção, como as normais por vértice fazem uma malha facetada parecer lisa.

Limitação: como a geometria não muda, a silhueta continua lisa, o relevo não se autossombreia e, em ângulo rasante, a superfície revela que é plana.

### O que é o referencial TBN e para que serve no normal mapping?

**Resposta:**

Em cada vértice: **t** (tangente, eixo u da textura), **b** (bitangente, eixo v) e **n** (normal). A matriz TBN leva direções do mundo ao espaço tangente: l′ = (t·l, b·l, n·l). Se ortonormal, a inversa é a transposta: n_mundo = n′_xt + n′_yb + n′_zn.

Serve para comparar a luz com as normais lidas do mapa, que estão relativas à superfície.

### Como t e b de um triângulo saem das coordenadas de textura?

**Resposta:**

Exige-se e_1 = Δu_1t + Δv_1b e e_2 = Δu_2t + Δv_2b, com e_i = p_i − p_0. Resolvendo: r = 1/(Δu_1Δv_2 − Δu_2Δv_1), t = r(Δv_2e_1 − Δv_1e_2), b = r(Δu_1e_2 − Δu_2e_1). Depois normaliza-se (e, se quiser, ortogonaliza-se).

### Por que guardar só t e b e calcular n = t × b pode dar errado, e como se contorna?

**Resposta:**

Só funciona se a orientação (handedness) for sempre a mesma. Em modelos simétricos com textura espelhada (só um lado é pintado e mapeado nos dois), a orientação se inverte de um lado para o outro. Contorna-se guardando um bit (sinal) por vértice que, se ligado, nega o produto vetorial.

### Diferencie offset map (offset vector bump map) e campo de alturas.

**Resposta:**

**Offset map**: cada texel guarda (b_u, b_v) com sinal; n′ = n + b_ut + b_vb, renormalizada.

**Campo de alturas**: textura em tons de cinza, cada valor uma altura; as inclinações saem das diferenças entre vizinhos (ou Sobel). É o formato comum de criação e escaneamento.

### Como um normal map codifica a normal em 8 bits e por que ele é azulado?

**Resposta:**

c = round((n + 1)/2 · 255) e n = c/255 · 2 − 1, com R = x, G = y, B = z. A normal sem perturbação no espaço tangente é (0, 0, 1), que vira (128, 128, 255): azul claro. Como z > 0 sempre, pode-se guardar só x, y e reconstruir z = √(1 − x² − y²).

### Decodifique o texel (200, 128, 230) de um normal map tangente e ilumine um chão (t = (1,0,0), b = (0,0,−1), n = (0,1,0)) com luz de cima.

**Resposta:**

x = 200/255·2 − 1 = 0,5686; y = 0,0039; z = 0,8039 → normalizado (0,5775; 0,0040; 0,8164). No mundo: 0,5775t + 0,0040b + 0,8164n = (0,5775; 0,8164; −0,0040). Lambert com l = (0, 1, 0): 0,8164, contra 1,0 sem o mapa.

### Normal map em espaço do mundo, do objeto ou tangente: qual a diferença e qual se usa?

**Resposta:**

**Mundo**: normal usada direto, mas presa à posição e orientação da geometria. **Objeto**: o modelo pode girar, mas a textura continua presa àquela geometria. **Tangente**: relativa à superfície; permite deformação (animação), reúso da textura e melhor compressão. É o usual.

### Por que filtrar normal maps é difícil, e por que o caso lambertiano quase funciona?

**Resposta:**

A cor final não é linear na normal: a normal média de uma escada de mármore aponta para uma direção que pega brilhos que nenhum degrau pega, e os brilhos especulares "piscam" (sparkle).

No lambertiano, a média dos produtos escalares é o produto escalar com a normal média (não normalizada), então o mipmap quase acerta; só o max(0, ·) erra sob luz rasante, escurecendo demais.

### Como gerar um normal map a partir de um mapa de alturas? Exemplo: h(x−1) = 0,2, h(x+1) = 0,6, h(y−1) = 0,5, h(y+1) = 0,3.

**Resposta:**

Diferenças centradas: h_x = (0,6 − 0,2)/2 = 0,2 e h_y = (0,3 − 0,5)/2 = −0,1. Normal n = (−h_x, −h_y, 1) = (−0,2; 0,1; 1), normalizada (−0,195; 0,098; 0,976) → RGB (103, 140, 252). Inclina para −x porque a altura sobe para +x.

### Como se monta a matriz de um espelho plano em posição qualquer (ponto p, normal n)? E a forma fechada?

**Resposta:**

Leva ao referencial do espelho, reflete o z local e volta: M = T(p)·R(n)·S(1, 1, −1)·R(n)^−1·T(−p).

Forma fechada, com o plano n·x + d = 0 (n unitário, d = −n·p): x′ = x − 2(n·x + d)n. Ex.: espelho z = 2, ponto (1, 1, 5): s = 3 → (1, 1, −1).

### Por que é preciso inverter o backface culling ao desenhar o mundo refletido?

**Resposta:**

A matriz de reflexão tem determinante −1: inverte a orientação. Triângulos anti-horários ficam horários, e o culling descartaria as faces erradas. Troca-se `glFrontFace(GL_CCW)` por `GL_CW` durante a passada refletida.

### Para que serve o plano de recorte coincidente com o espelho?

**Resposta:**

Um objeto que está *atrás* do espelho, ao ser refletido, aparece *na frente* dele, "saindo" do espelho. O plano de recorte (o próprio plano do espelho) descarta a geometria refletida do lado do observador. Em OpenGL: `gl_ClipDistance` (antes, `glClipPlane`) ou recorte oblíquo do plano próximo.

### Compare as duas estratégias para desenhar espelhos: reflexo primeiro (só z-buffer) e mundo real primeiro com stencil.

**Resposta:**

**Reflexo primeiro**: desenha o mundo refletido, depois o espelho só na profundidade, depois a cena real. 3 passadas, mas o reflexo vaza onde nada real o cobre; não permite vários espelhos nem recursão.

**Real primeiro + stencil**: o stencil marca a área visível do espelho e o reflexo só é desenhado ali. Nunca vaza, permite vários espelhos e recursão (1 + 2 passadas por espelho).

### P1 fora do espelho, P2 dentro e visível, P3 dentro do contorno mas atrás de um vaso. Que valor de stencil cada um recebe e o que aparece nele?

**Resposta:**

Ao desenhar o espelho (stencil ← 1 onde a profundidade passa): P1 = 0 (não coberto), P2 = 1, P3 = 0 (o espelho falha na profundidade atrás do vaso). Na passada refletida (stencil == 1), só P2 recebe o reflexo; P1 fica com o mundo real e P3 com o vaso.

### O que se configura no stencil buffer com glStencilFunc e glStencilOp?

**Resposta:**

`glStencilFunc(func, ref, mask)`: o teste que decide quais fragmentos passam (ex.: passa se stencil == 1). `glStencilOp(sfail, dpfail, dppass)`: o que fazer no buffer quando o stencil falha, quando o teste de profundidade falha e quando ambos passam (manter, zerar, substituir por ref, incrementar, decrementar, inverter).

### Prova 2025: reflexo na lataria de um carro num showroom. Dê uma solução de performance e uma de realismo, com shaders e custo.[Figura: Lataria de carro refletindo árvores e céu](https://revisao-cg.karolayne.com/img/p2-2025-carro.webp)

**Resposta:**

Superfície curva → mapeamento de ambiente (não espelho plano com stencil). Fragment: r = 2(n·v)n − v, leitura do cube map em r, Fresnel F = F_0 + (1 − F_0)(1 − n·v)^5, mistura com a pintura.

**Performance**: cube map estático; 1 passada, vertex + fragment shader, uma leitura de textura por pixel. Sem reflexo de objetos que se movem nem paralaxe.

**Realismo**: cube map dinâmico do centro do carro, 6 passadas (FOV 90°) + a final: ~7× geometria e draw calls. Máximo: ray tracing dos reflexos.
