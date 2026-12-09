<!-- Versão em Markdown de https://revisao-cg.karolayne.com/ambiente.html (gerada por scripts/gerar-llms.mjs) -->

Capítulo 5

# Reflexos, relevo e espelhos

Este capítulo reúne três truques que enganam o olho. O mapeamento de ambiente faz reflexos com uma consulta de textura, o bump mapping cria relevo mudando a normal, e os espelhos planos renderizam a cena de novo, refletida, recortada pelo stencil. A pergunta típica de prova é qual hipótese a técnica faz e o que aparece na imagem quando essa hipótese falha.

## Mapeamento de ambiente: a ideia e a hipótese

Em vez de traçar o raio refletido, o *mapeamento de ambiente* (Blinn e Newell, 1976) guarda numa textura a cor que chega de cada direção e a consulta com o vetor refletido. A **hipótese** é que a luz incidente depende só da direção, e não da posição, ou seja, que o ambiente está no infinito. Quando ela falha, o objeto não reflete a si mesmo (o bico do bule não aparece no corpo) e objetos próximos aparecem sem a paralaxe correta.

[Figura: Bule metálico e coelho de vidro refletindo e refratando o ambiente ao redor](https://revisao-cg.karolayne.com/img/am-bules.webp)

*Reflexo e refração do ambiente sem traçar nenhum raio.*

Com *n* a normal e *v* o vetor do ponto ao olho, ambos unitários:

*r* = 2(*n*·*v*)*n* − *v*, *F* ≈ *F*_0 + (1 − *F*_0)(1 − *n*·*v*)^5

O termo de Fresnel *F* (aproximação de Schlick) dá um reflexo fraco quando se olha a superfície de frente e forte em ângulo rasante. Em GLSL, isso é `reflect(-v, n)`. O algoritmo tem quatro passos: carregar o mapa, obter a normal em cada pixel, calcular *r* e converter *r* em coordenadas (*u*, *v*) com uma *função projetora*. Os tipos de mapa diferem só nessa função. Superfícies *planas* funcionam mal com mapa de ambiente, porque o reflexo quase não varia e um pedaço pequeno do mapa estica pela tela inteira; para elas, usam-se espelhos planos. Quando o mapa vem de fotos HDR de um lugar real, a técnica se chama *IBL* (iluminação baseada em imagem).

[Figura: Diagrama: observador, vetor v, normal n e vetor refletido r apontando para o mapa de ambiente](https://revisao-cg.karolayne.com/img/am-reflexao.webp)

*O vetor refletido *r* indexa o mapa de ambiente.*

## Latitude-longitude

O lat-long é o mapa de Blinn e Newell: *r* vira coordenadas esféricas, *u* = atan2(*r*_y, *r*_x)/2π e *v* = arccos(*r*_z)/π. A amostragem é muito desigual, porque perto dos polos uma linha inteira da textura é um único ponto. Isso desperdiça memória, cria artefatos de filtragem nas duas singularidades, e as funções arccos e atan2 são caras.

[Figura: Mapa da Terra em projeção latitude-longitude, com as regiões polares esticadas](https://revisao-cg.karolayne.com/img/am-latlong.webp)

*Em lat-long, os polos ficam esticados.*

## Sphere mapping

O *sphere map*, o primeiro mapa em hardware, é a foto de uma esfera espelhada (uma *light probe*). Uma única imagem circular contém o ambiente todo. Para indexá-lo, usa-se a normal da esfera, que é a bissetriz entre *v* = (0, 0, 1) e *r*: *m* = √(*r*_x² + *r*_y² + (*r*_z + 1)²), *u* = *r*_x/2*m* + 0,5 e *v* = *r*_y/2*m* + 0,5. Ele tem uma única singularidade, a borda, mas três problemas: pouca resolução na borda, validade para *uma única direção de vista* (acompanha a câmera) e mapeamento não linear. Por causa disso, interpolar as coordenadas entre os vértices pega os texels errados (a corda em vez do arco); a solução é calcular as coordenadas por pixel. O *MatCap* do ZBrush usa sphere maps para sombrear objetos de forma barata.

[Figura: Dois sphere maps em anéis: à esquerda o arco correto, à direita o segmento reto da interpolação linear](https://revisao-cg.karolayne.com/img/am-sphere-interp.webp)

*O arco correto (esquerda) e a corda obtida pela interpolação linear (direita).*

## Cube mapping

O *cube map* (Greene, 1986) é o mais usado hoje, com suporte direto do hardware. São seis texturas quadradas, as faces de um cubo em volta do objeto. A face consultada é a da componente de *r* de maior módulo, com o seu sinal, e as coordenadas na face são as outras duas componentes divididas por ela. Por exemplo, para *r* = (0,3; 0,2; 0,8), a face é +*Z* e as coordenadas são (0,375; 0,25), levadas a [0, 1]. Não é preciso normalizar *r*.

[Figura: Cube map aberto em cruz com as faces +X, −X, +Y, −Y, +Z, −Z e um vetor R nos eixos](https://revisao-cg.karolayne.com/img/am-cubo.webp)

*O cube map aberto em cruz.*

O cube map pode ser feito com seis fotos ou renderizando a cena seis vezes com FOV de 90°. Isso pode ser feito a cada quadro, como nos jogos de corrida, para o reflexo acompanhar a pista. As vantagens: é independente da vista, a amostragem é razoavelmente uniforme e o acesso é direto pelo vetor. O defeito antigo eram as costuras entre as faces na filtragem, que as GPUs modernas resolvem.

> **Prova 2 de 2025 ([ver a prova resolvida](https://revisao-cg.karolayne.com/prova2-2025.html#q2))**
>
> A questão 2 pede o reflexo na lataria curva de um carro, com uma solução de performance e outra de realismo: cube map estático e cube map dinâmico (ou ray tracing), com o vetor refletido e o Fresnel. O espelho com stencil não serve, porque a lataria é curva.

## Outras projeções e comparação

O *paraboloide dual* usa duas texturas, uma por hemisfério; a amostragem é mais uniforme, mas a costura encarece o acesso. O *octaédrico* planifica a esfera num octaedro e desdobra o octaedro num quadrado; as costuras ficam na borda da textura.

| Projeção | Texturas | Vantagens | Desvantagens |
| --- | --- | --- | --- |
| Lat-long | 1 | Intuitiva; panorama | Polos esticados; singularidades; arccos/atan2 caros |
| Sphere map | 1 circular | Simples; foto de esfera; 1 singularidade | Depende da vista; borda pobre; interpolação errada |
| Cube map | 6 | Independente da vista; uniforme; hardware | Seis imagens; costuras (antigamente) |
| Paraboloide dual | 2 | Mais uniforme | Costura cara |
| Octaédrico | 1 | Costuras na borda; rápido | Matemática mais elaborada |

## Mapeamento de ambiente refrativo

Para vidro e água, consulta-se o mapa com o vetor *refratado*, dado pela lei de Snell, *n*_1 sen θ_1 = *n*_2 sen θ_2 (índices: ar 1,0, água 1,33, vidro 1,5). Com η = *n*_1/*n*_2, em GLSL isso é `refract(I, n, η)`. Se não houver solução, é a *reflexão interna total*, que só acontece saindo do meio mais denso, acima de cerca de 41,8° do vidro para o ar. Usa-se só a primeira refração, porque a da saída exigiria saber a espessura do objeto. Costuma-se misturar reflexão e refração pelo Fresnel, e um η levemente diferente para R, G e B simula a dispersão.

[Figura: Diagrama: câmera, vetor incidente I, objeto transparente e vetor refratado T indo até o mapa de ambiente](https://revisao-cg.karolayne.com/img/am-refracao.webp)

*O vetor refratado *T* indexa o mapa; a refração da saída é ignorada.*

## Bump mapping: as escalas de detalhe e a ideia de Blinn

O detalhe tem três escalas. A *macro* é a geometria. A *micro*, menor que um pixel, fica no modelo de sombreamento. A *meso* (rugas, poros, ranhuras) é pequena demais para triângulos e grande demais para o sombreamento; é para ela que existe o *bump mapping*. A ideia de Blinn (1978) é usar uma textura para perturbar a *normal* usada na iluminação, e não a cor. A geometria não muda, e isso dá a **limitação**: a silhueta continua lisa, o relevo não faz sombra em si mesmo e, visto de lado, a superfície se revela plana.

## O referencial tangente (TBN)

A perturbação é relativa a um *referencial tangente* em cada vértice: a tangente *t* e a bitangente *b* (as direções de *u* e *v* da textura) e a normal *n*. A matriz TBN leva vetores do mundo para o espaço tangente (*l*′ = (*t*·*l*, *b*·*l*, *n*·*l*)), e a transposta faz o caminho inverso. A tangente sai das coordenadas UV dos vértices do triângulo. Em modelos espelhados, guarda-se um bit de orientação para inverter *b*.

## Offset map e campo de alturas

Blinn propôs duas formas de guardar a perturbação. No *offset map*, cada texel guarda (*b*_u, *b*_v), e a normal nova é *n*′ = *n* + *b*_u*t* + *b*_v*b*, normalizada. No *campo de alturas*, a textura guarda alturas em tons de cinza, e as inclinações saem das diferenças entre texels vizinhos.

[Figura: Diagrama: normal n inclinada pelos valores bu e bv; campo de alturas com as normais resultantes](https://revisao-cg.karolayne.com/img/am-bump.webp)

*A normal inclinada pelo offset map (esquerda) e um campo de alturas com as suas normais (direita).*

## Normal mapping

Hoje se guarda a normal pronta numa imagem RGB, o *normal map*: *c* = (*n* + 1)/2 · 255 e *n* = *c*/255 · 2 − 1. A normal "reta" (0, 0, 1) vira (128, 128, 255), daí a cor azulada. No *espaço tangente*, o mapa funciona com malhas animadas e pode ser reutilizado, e por isso é o padrão. No espaço do objeto, fica preso àquela geometria. Como *z* > 0, dá para guardar só *x* e *y* e reconstruir *z*. A filtragem é delicada, porque a média das normais não dá a média da iluminação, e brilhos especulares podem "piscar" à distância.

[Figura: Normal map azulado com formas circulares e triangulares e o cubo de madeira renderizado com ele](https://revisao-cg.karolayne.com/img/am-normalmap.webp)

*Normal map e o resultado: o relevo convence de frente, mas a silhueta continua plana.*

[Figura: Fachada de templo num jogo sem e com normal maps, e os dois normal maps usados](https://revisao-cg.karolayne.com/img/am-normalmap-jogo.webp)

*Uma cena de jogo sem e com normal maps.*

## Espelhos planos: a matriz de reflexão

Um espelho plano é exato, com paralaxe correta, se a cena for renderizada duas vezes: normal e refletida. Para o plano *n*·*x* + *d* = 0, a reflexão é *x*′ = *x* − 2(*n*·*x* + *d*)*n*; para o chão *y* = 0, é só a escala *S*(1, −1, 1). Em geral, leva-se ao referencial do espelho, reflete-se e volta-se: *M* = *T*(*p*) *R*(*n*) *S*(1, 1, −1) *R*^−1 *T*(−*p*). Para desenhar o mundo refletido, multiplica-se a model-view por *M*.

[Figura: Slide com a composição da matriz do espelho: x levado às coordenadas do espelho, refletido e trazido de volta](https://revisao-cg.karolayne.com/img/am-espelho-matriz.webp)

*A matriz do espelho: ir ao referencial do espelho, refletir e voltar.*

Há dois cuidados. A reflexão tem determinante −1 e inverte a ordem dos vértices, então é preciso **inverter o culling** (CCW ↔ CW). E objetos atrás do espelho, depois de refletidos, aparecem na frente dele, então é preciso um **plano de recorte** no plano do espelho.

## Desenhando o mundo espelhado

O reflexo não pode aparecer fora do espelho. Na estratégia *só com z-buffer*, desenha-se o mundo refletido, depois a profundidade do espelho e por fim a cena real. O reflexo vaza onde nada real o cobre, e a estratégia não permite vários espelhos.

[Figura: Dinossauro verde sobre piso espelhado: à esquerda o reflexo aparece fora do piso, à direita só dentro dele](https://revisao-cg.karolayne.com/img/am-espelho-vaza.webp)

*Sem limitar a região, o reflexo vaza para fora do piso (esquerda); com o stencil, fica só dentro dele (direita).*

Com o *stencil*, a ordem é esta:

1. Desenha-se a cena sem o espelho.
2. Desenha-se o espelho sem cor, gravando 1 no stencil onde ele é visível, ou seja, onde passa no teste de profundidade.
3. Limpa-se a profundidade nessa região.
4. Desenha-se o mundo refletido (matriz do espelho, culling invertido, plano de recorte) só onde o stencil vale 1.
5. Opcionalmente, desenha-se o vidro transparente por cima.

Um vaso na frente do espelho falha no teste de profundidade, deixa o stencil em 0 e continua aparecendo. O stencil permite vários espelhos e espelhos que refletem espelhos, compondo as matrizes e incrementando o valor do stencil a cada nível, até um limite de recursão.

[Figura: Cena de quarto com espelho; à direita, a cena sem espelho, o stencil com a região do espelho em branco e a cena espelhada dentro do stencil](https://revisao-cg.karolayne.com/img/am-espelho-stencil.webp)

*A cena sem espelho, o stencil (em branco, o espelho visível) e o mundo refletido dentro do stencil.*
