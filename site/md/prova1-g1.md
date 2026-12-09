<!-- Versão em Markdown de https://revisao-cg.karolayne.com/prova1-g1.html (gerada por scripts/gerar-llms.mjs) -->

[Provas](https://revisao-cg.karolayne.com/provas.html)

# Prova 1 · G1, resolvida

Este é o arquivo de prova G1 do professor (o `.doc` da pasta da Prova 1, salvo em dezembro de 2025). Ele parece juntar duas versões: tem duas "Questão 1" (uma de textura e uma de iluminação). Os temas são os mesmos de sempre: coordenadas de textura, filtragem, iluminação e a questão das matrizes. Na questão 3, o exemplo usa X = 3 e Y = 5.

## Questão 1: coordenadas de textura da rua

> **Enunciado**
>
> Observe a textura abaixo. Dada a cena 3D abaixo, indique a coordenada de textura de cada um dos vértices. Repare que a textura é replicada várias vezes, em sua altura, em todas as partes da cena, e replicada duas vezes na largura, na rua e no muro.

[Figura: Quatro texturas lado a lado: pedras marrons, lajotas de concreto, pedras cinza-esverdeadas e tijolos](https://revisao-cg.karolayne.com/img/p1-g1-texturas.webp)

*As quatro texturas: pedras (rua), lajotas (meio-fio), pedras cinza (calçada) e tijolos (muro).*

[Figura: Cena em perspectiva com rua de pedras, meio-fio, calçada e muro de tijolos](https://revisao-cg.karolayne.com/img/p1-g1-rua.webp)

*A cena: cada superfície é um retângulo comprido que se afasta da câmera.*

A cena tem quatro retângulos compridos: a **rua**, o **meio-fio** (a face vertical), a **calçada** e o **muro**. A "altura" da textura (*v*) corre ao longo do comprimento da rua, e a "largura" (*u*), atravessando. Para repetir uma textura, basta dar coordenadas maiores que 1 com o modo **repeat**: *v* vai de 0 a *N* (o número de repetições ao longo do comprimento, por exemplo o comprimento dividido pela largura, para os tijolos não ficarem esticados), e *u* vai de 0 a 2 na rua e no muro (duas vezes na largura) e de 0 a 1 no meio-fio e na calçada.

O cuidado é com o formato da textura. Se as quatro imagens forem **arquivos separados**, o repeat funciona direto. Se forem um único **atlas** (as quatro lado a lado, como na figura, cada uma com 0,25 de largura), o repeat repetiria a imagem inteira, invadindo as vizinhas. Aí é preciso repetir no shader: *u*_final = *u*_0 + 0,25 · fract(*u*) e *v*_final = fract(*v*), com *u*_0 = 0; 0,25; 0,5; 0,75 para cada material.

> **Resposta para a prova**
>
> Com cada textura em um arquivo e modo **GL_REPEAT**, nomeando os cantos de cada retângulo como perto-esquerda (PE), perto-direita (PD), longe-direita (LD) e longe-esquerda (LE), e *N* = número de repetições ao longo do comprimento:
>
> | Superfície | PE | PD | LD | LE |
> | --- | --- | --- | --- | --- |
> | Rua (pedras) | (0, 0) | (2, 0) | (2, *N*) | (0, *N*) |
> | Meio-fio (lajotas) | (0, 0) | (1, 0) | (1, *N*) | (0, *N*) |
> | Calçada (pedras cinza) | (0, 0) | (1, 0) | (1, *N*) | (0, *N*) |
> | Muro (tijolos) | (0, 0) | (2, 0) | (2, *N*) | (0, *N*) |
>
> No muro, a largura (*u* de 0 a 2) é a altura da parede, e *v* corre ao longo dela. Se as quatro texturas estiverem num atlas só, o repeat não serve (repetiria o atlas inteiro): repete-se no shader com *u* = *u*_0 + 0,25·fract(*u*), *v* = fract(*v*).

[Teoria: coordenadas de textura e repetição →](https://revisao-cg.karolayne.com/prova1.html#uv)

## Questão 2: a textura borrada ao longe

> **Enunciado**
>
> Responda por que, à medida que a cena se distancia da câmera, a textura fica com a aparência borrada. Indique uma solução para sanar este problema.

Na figura da questão 1, a rua e o muro ficam nítidos perto da câmera e cada vez mais borrados ao longe. Ao longe, a superfície está em **minificação**: muitos texels caem num pixel. Sem filtragem, isso daria aliasing (moiré e cintilação), e não borrão. O borrão é o sinal de que o **mipmapping** está ligado. Ele escolhe um nível de menor resolução, já filtrado, de acordo com o tamanho da área que o pixel cobre na textura. Só que o mipmap é **isotrópico**: aproxima essa área por um quadrado. Num chão ou num muro vistos de raspão, a área é uma faixa comprida e estreita; o nível é escolhido pelo lado maior, e o lado menor fica com muito menos detalhe que o necessário. O resultado é o borrão.

> **Resposta para a prova**
>
> Longe da câmera, e principalmente de raspão, cada pixel cobre muitos texels (minificação). O mipmapping resolve o aliasing usando níveis pré-filtrados de menor resolução, mas é **isotrópico**: escolhe o nível como se a área do pixel na textura fosse um quadrado. Em superfícies inclinadas, essa área é alongada; o nível é escolhido pelo eixo maior e a textura fica **borrada** na outra direção.
>
> **Solução**: **filtragem anisotrópica**, que escolhe o nível pelo eixo menor e faz várias amostras (2×, 4×, 16×) ao longo do eixo maior, aproximando a área real (o ideal é o filtro elíptico EWA). Junto, a filtragem trilinear evita saltos entre níveis.

[Teoria: filtragem →](https://revisao-cg.karolayne.com/prova1.html#filtragem)

## Questão 1 (iluminação): os dois planos

> **Enunciado**
>
> Considere a seguinte cena 3D representada por uma esfera em um ambiente virtual. A cena é renderizada usando dois diferentes modelos de iluminação. Em cada plano da figura acima, foi aplicado o mesmo modelo de iluminação. Explique o porquê dos resultados diferentes, bem como a vantagem e desvantagem de cada uma das abordagens.

[Figura: Dois planos sob uma luz pontual: o da esquerda uniforme e apagado, o da direita com um brilho claro no centro](https://revisao-cg.karolayne.com/img/p1-g1-planos.webp)

*Mesma luz (a esfera branca) sobre dois planos. À esquerda, o plano fica uniforme e apagado; à direita, aparece o brilho embaixo da luz.*

O enunciado é um pouco confuso: o *modelo de iluminação* (Phong: ambiente + difusa + especular) é o mesmo nos dois planos. O que muda é **onde** ele é calculado, o *sombreamento* (shading). Um plano é só um quadrado com 4 vértices, todos longe da luz, que está acima do centro.

À **esquerda**, a iluminação foi calculada só nos **4 vértices** e as cores foram interpoladas no interior: **Gouraud**. Nos cantos, a luz chega muito inclinada e o brilho especular, que fica embaixo da luz, não aparece em nenhum vértice; a interpolação não tem como criá-lo, e o plano sai uniforme e apagado. À **direita**, a iluminação foi calculada em **cada pixel**, com a normal interpolada: **Phong shading**. Os pixels do centro "veem" a luz de frente e o brilho aparece onde deveria. Se o plano fosse subdividido em muitos triângulos, o Gouraud se aproximaria do Phong.

> **Resposta para a prova**
>
> O modelo de iluminação (Phong) é o mesmo; muda o **sombreamento**, isto é, onde ele é avaliado. **Esquerda: Gouraud**, iluminação calculada nos 4 vértices e cores interpoladas; como o brilho especular cai no meio do plano, longe dos vértices, ele se perde e o plano fica uniforme. **Direita: Phong shading**, normais interpoladas e iluminação calculada por fragmento, e o brilho aparece embaixo da luz.
>
> **Gouraud**: vantagem, barato (cálculo por vértice, no vertex shader); desvantagens, perde ou distorce brilhos especulares no interior dos polígonos, depende da subdivisão da malha e pode mostrar faixas de Mach. **Phong**: vantagem, brilhos e iluminação corretos em qualquer ponto, independentes da malha; desvantagem, mais caro (cálculo por pixel, no fragment shader). (O flat shading, uma cor por face, é ainda mais barato e mostra as faces.)

[Teoria: flat, Gouraud e Phong shading →](https://revisao-cg.karolayne.com/prova1.html#shading)

## Questão 3: as matrizes do triângulo

> **Enunciado**
>
> Forneça a matriz final que realize todas as transformações abaixo. Forneça também todas as matrizes intermediárias e dê nomes a elas. Obviamente, forneça a posição final neste triângulo. Considere o X como sendo o último dígito de sua matrícula e Y como sendo o penúltimo dígito. Dado um triângulo com os pontos *A* = (−2,5; −2,5; 2), *B* = (X; Y; 2), *C* = (−2,5; 2,5; 2):
>
> - Rotação em torno do eixo Z central por 60°. Aumento do objeto em dobro.
> - O target da câmera é o ponto central do triângulo. O up vector é (0, 1, 0). A posição do olho da câmera é (3, 32, 1).
> - A largura da janela é 800 e a altura 600. O field of view é 60°. Far plane = 25, near plane = 1.

Exemplo com X = 3 e Y = 5. Como o FOV não diz se é horizontal ou vertical, usa-se o vertical (o padrão do OpenGL e da planilha do professor); vale escrever essa hipótese na prova.

### 1. Matriz de modelo

*c* = (*A* + *B* + *C*)/3 = (−0,667; 1,667; 2). "Rotação em torno do eixo Z central" significa girar em torno do eixo paralelo a Z que passa pelo centro: *M* = *T*(*c*)·*S*(2)·*R*_z(60°)·*T*(−*c*).

*T(−c)* =  [ 1  0  0  0,667 ; 0  1  0  −1,667 ; 0  0  1  −2 ; 0  0  0  1 ]  *R_z(60°)* =  [ 0,5  −0,866  0  0 ; 0,866  0,5  0  0 ; 0  0  1  0 ; 0  0  0  1 ]  *S(2)* =  [ 2  0  0  0 ; 0  2  0  0 ; 0  0  2  0 ; 0  0  0  1 ]  *T(c)* =  [ 1  0  0  −0,667 ; 0  1  0  1,667 ; 0  0  1  2 ; 0  0  0  1 ]

*M* =  [ 1  −1,732  0  2,887 ; 1,732  1  0  1,155 ; 0  0  2  −2 ; 0  0  0  1 ]

### 2. Matriz da câmera

Olho *e* = (3; 32; 1). *w* = (0,12; 0,992; −0,033); *u* = (−0,263; 0; −0,965); *v* = (−0,957; 0,124; 0,261). Repare que a câmera está bem acima (*y* = 32) olhando quase reto para baixo, quase na direção do up (0, 1, 0). O *up* × *w* fica pequeno (é preciso normalizar com cuidado) e a câmera fica quase "deitada".

*V* =  [ −0,263  0  −0,965  1,754 ; −0,957  0,124  0,261  −1,368 ; 0,12  0,992  −0,033  −32,079 ; 0  0  0  1 ]

### 3. Matriz de projeção

*r* = 800/600 = 1,333; *d* = 1/tan(30°) = 1,732; *n* = 1, *f* = 25: −(*f*+*n*)/(*f*−*n*) = −26/24 e −2*fn*/(*f*−*n*) = −50/24.

*P* =  [ 1,299  0  0  0 ; 0  1,732  0  0 ; 0  0  −1,083  −2,083 ; 0  0  −1  0 ]

### 4. Matriz final e posição dos vértices

*P·V·M* =  [ −0,342  0,592  −2,507  3,799 ; −1,285  3,087  0,904  −7,811 ; −1,992  −0,85  0,071  30,982 ; −1,839  −0,784  0,065  30,521 ]

| Vértice | Original | Depois de *M* | Profundidade | NDC | Dentro? | Pixel |
| --- | --- | --- | --- | --- | --- | --- |
| A | (−2,5; −2,5; 2) | (4,717; −5,675; 2) | 37,21 | (−0,049; −0,282; 1,027) | não | (380; 215) |
| B | (3; 5; 2) | (−2,774; 11,351; 2) | 21,21 | (0,034; 0,263; 0,985) | sim | (414; 379) |
| C | (−2,5; 2,5; 2) | (−3,943; −0,675; 2) | 33,29 | (0,034; 0,148; 1,021) | não | (413; 344) |

Pixel = ((*x* + 1)/2 · 800; (*y* + 1)/2 · 600).

### 5. É visível?

Quase nada, por causa do **far plane**. O olho está a |*e* − *c*| = 30,57 unidades do centro do triângulo, mais que o far (25), então o centro é cortado. Os vértices ficam de 21 a 37 unidades à frente da câmera; só o vértice B, que após a rotação e a escala fica mais perto do olho, passa para dentro do far. Aparece só uma ponta do triângulo perto de B, recortada. Isso vale para quase todas as matrículas: o centro fica sempre a cerca de 30 unidades, porque o olho está 30 unidades acima do plano. Para ver o triângulo inteiro, seria preciso aproximar a câmera ou aumentar o far para cerca de 40.

> **Resposta para a prova (roteiro)**
>
> 1. *c* = média dos vértices; *T*(−*c*), *R*_z(60°), *S*(2), *T*(*c*); *M* = *T*(*c*)*S**R**T*(−*c*).
> 2. *w* = normalizar(olho − *c*), *u* = normalizar(up × *w*), *v* = *w* × *u*; montar *V*.
> 3. *r* = 4/3, *d* = 1/tan 30° = 1,732; *P* com −26/24 e −50/24.
> 4. Final = *P*·*V*·*M*; aplicar nos vértices, dividir por *w*, converter para pixels.
> 5. Visibilidade: o centro está a cerca de 30 unidades do olho, além do far = 25; o triângulo é cortado pelo far plane e aparece, no máximo, a ponta mais próxima.

[Teoria: roteiro da questão de matrizes →](https://revisao-cg.karolayne.com/prova1.html#roteiro)
