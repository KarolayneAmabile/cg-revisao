<!-- Versão em Markdown de https://revisao-cg.karolayne.com/prova1.html (gerada por scripts/gerar-llms.mjs) -->

Capítulo 0 · Prova 1

# Pipeline, transformações, câmera, texturas e iluminação

A matéria da Prova 1, em resumo, para a prova substitutiva. As provas da Prova 1 cobram quatro coisas: o pipeline de renderização, a conta das matrizes (modelo, câmera e projeção), coordenadas de textura e filtragem, e o modelo de iluminação de Phong.

## O pipeline de renderização

O pipeline é a sequência de etapas que transforma uma lista de vértices numa imagem. No pipeline **programável** (OpenGL 3+, WebGL 2, DirectX 10+), algumas etapas são shaders escritos pelo programador; no de **função fixa** (OpenGL 1.x), as mesmas etapas existiam, mas eram configuradas por chamadas da API (`glTranslate`, `glLight`), sem código próprio.

1. **Aplicação (CPU).** Prepara a cena: cria os *buffers* de vértices (VBO) com posição, cor, normal e UV (`gl.createBuffer`, `gl.bufferData`), descreve o formato de cada atributo (`gl.vertexAttribPointer`, guardado num VAO), compila e liga os shaders, passa as matrizes como *uniforms* e manda desenhar (`gl.drawArrays` ou `gl.drawElements`). Cada pedido de desenho é um *draw call*.
2. **Vertex shader.** Roda uma vez por vértice. Multiplica a posição pelas matrizes de modelo, câmera e projeção e grava o resultado em `gl_Position` (espaço de recorte). Também repassa dados para a frente (cor, normal, UV), que serão interpolados.
3. **Montagem de primitivas.** Agrupa os vértices em pontos, linhas ou triângulos, conforme o modo do draw call (`TRIANGLES`, `TRIANGLE_STRIP`…). Opcionalmente entram os shaders de tesselação e de geometria.
4. **Recorte (clipping).** Descarta o que está fora do volume de visão e corta os triângulos que cruzam a borda. Também pode descartar faces de costas (*back-face culling*).
5. **Divisão perspectiva e viewport.** Divide x, y, z por w (coordenadas normalizadas, NDC, de −1 a 1) e mapeia o resultado para pixels da janela.
6. **Rasterização.** Descobre quais pixels cada triângulo cobre e gera um *fragmento* para cada um, interpolando os dados dos vértices (cor, UV, normal, profundidade).
7. **Fragment shader.** Roda uma vez por fragmento e calcula a sua cor: lê texturas, calcula iluminação.
8. **Operações por fragmento.** Testes de recorte (scissor), stencil e **profundidade** (z-buffer: só fica o fragmento mais próximo), depois mistura (*blending*, para transparência).
9. **Framebuffer.** O resultado vai para o color buffer (o back buffer, que é trocado com o da tela), junto com o depth e o stencil buffer.

## Transformações e coordenadas homogêneas

Em 3D, escala e rotação cabem numa matriz 3×3, mas a translação não, porque é uma soma. Com **coordenadas homogêneas**, todo ponto ganha uma quarta coordenada, (*x*, *y*, *z*, 1), e as três transformações viram matrizes 4×4 que podem ser multiplicadas entre si. Vetores (direções) usam *w* = 0, e por isso não são afetados por translação.

*T*(*t*) = [1 0 0 *t*_x; 0 1 0 *t*_y; 0 0 1 *t*_z; 0 0 0 1] *S*(*s*) = diag(*s*_x, *s*_y, *s*_z, 1)

*R*_z(θ) = [cos θ −sen θ 0 0; sen θ cos θ 0 0; 0 0 1 0; 0 0 0 1]

Com vetores-coluna (a convenção do OpenGL e da planilha corrigida do professor), a matriz mais à direita é aplicada primeiro. Escala e rotação acontecem em torno da origem; para girar ou escalar um objeto **em torno do seu próprio centro** *c*, leva-se o centro à origem, transforma-se e volta-se:

*M* = *T*(*c*) · *S* · *R* · *T*(−*c*)

A ordem importa (multiplicação de matrizes não é comutativa): a ordem padrão de uma matriz de mundo é escala, depois rotação, depois translação (*W* = *T*·*R*·*S*). O centro de um triângulo é a média dos vértices, *c* = (*A* + *B* + *C*)/3.

## Do objeto à tela: os espaços

1. **Local (objeto).** O modelo é feito centrado na sua própria origem, para ser reaproveitado.
2. **Mundo.** A matriz de mundo (modelo) *M* posiciona o objeto na cena.
3. **Câmera (visão).** A matriz de visualização *V* coloca a câmera na origem, olhando para −*z*.
4. **Recorte (clip).** A matriz de projeção *P* leva o volume de visão a um cubo, com *w* = −*z*_câmera.
5. **NDC.** Dividindo por *w*, tudo que é visível fica entre −1 e 1 nos três eixos.
6. **Tela.** A viewport converte para pixels: *x*_tela = (*x*_ndc + 1)/2 · largura, *y*_tela = (*y*_ndc + 1)/2 · altura.

*p*_clip = *P* · *V* · *M* · *p*_local

## A matriz da câmera (view)

A câmera é definida pelo olho *e*, pelo ponto para onde olha (*target*) *t* e por um vetor "para cima" *up*. Monta-se uma base ortonormal da câmera:

*w* = (*e* − *t*)/|*e* − *t*|, *u* = (*up* × *w*)/|*up* × *w*|, *v* = *w* × *u*

O *w* aponta da cena para o olho (a câmera olha para −*w*), *u* é a direita e *v* o "para cima" real. A matriz de visualização é uma mudança de coordenadas: as linhas são *u*, *v*, *w*, e a última coluna desfaz a posição do olho:

*V* = [*u*_x *u*_y *u*_z −*u*·*e*; *v*_x *v*_y *v*_z −*v*·*e*; *w*_x *w*_y *w*_z −*w*·*e*; 0 0 0 1]

Depois de aplicar *V*, o olho está na origem e a distância de um ponto à frente da câmera (a sua profundidade) é −*z*_câmera. Cuidado: se *up* for quase paralelo à direção de visão, *up* × *w* fica quase nulo e a câmera fica instável.

## A matriz de projeção e a visibilidade

O volume de visão (frustum) é dado por quatro números: o campo de visão vertical *fov*, a proporção da janela *r* = largura/altura, o plano próximo *n* (near) e o distante *f* (far). A janela de projeção fica à distância *d* = 1/tan(*fov*/2). Se a prova der o campo de visão **horizontal**, converte-se: tan(*fov*_v/2) = tan(*fov*_h/2)/*r*.

*P* = [*d*/*r* 0 0 0; 0 *d* 0 0; 0 0 −(*f*+*n*)/(*f*−*n*) −2*fn*/(*f*−*n*); 0 0 −1 0]

A projeção perspectiva não é linear (divide por *z*), então a matriz só prepara a conta: ela copia −*z* para *w*, e o hardware faz a **divisão perspectiva** depois. O *z* não é descartado: vai para o z-buffer. No DirectX, a faixa de profundidade é [0, 1] em vez de [−1, 1], e a matriz muda um pouco.

**O triângulo é visível?** Um vértice está dentro do volume de visão se, em NDC, −1 ≤ *x*, *y*, *z* ≤ 1. Na prática, verifica-se: a profundidade (−*z*_câmera) está entre *n* e *f*? E o ponto cabe dentro do ângulo de visão? Um teste rápido é a distância do olho ao ponto para onde a câmera olha: se ela for maior que o far, o centro da cena está além do plano distante e é cortado. Se só alguns vértices estão dentro, o triângulo é recortado e aparece parcialmente.

## Roteiro da questão de matrizes

> **Passo a passo**
>
> 1. Substitua X e Y pelos dígitos da matrícula e calcule o centro *c* = (*A* + *B* + *C*)/3.
> 2. Monte e nomeie: *T*(−*c*), *R*_z(θ), *S*(2), *T*(*c*). Modelo: *M* = *T*(*c*)·*S*·*R*·*T*(−*c*).
> 3. Câmera: *w*, *u*, *v* a partir do olho, do target (o centro) e do up; monte *V*.
> 4. Projeção: *r* = largura/altura, *d* = 1/tan(*fov*_v/2); monte *P* com near e far.
> 5. Matriz final *P*·*V*·*M*. Aplique em cada vértice, divida por *w* (NDC) e converta para pixels.
> 6. Visibilidade: confira se a profundidade de cada vértice está entre near e far e se |*x*_ndc|, |*y*_ndc| ≤ 1.

Exemplos resolvidos: [Prova 1 de 2024, questão 3](https://revisao-cg.karolayne.com/prova1-2024.html#q3) e [Prova G1, questão 3](https://revisao-cg.karolayne.com/prova1-g1.html#q3).

## Rasterização, visibilidade e blending

**Rasterização.** Depois da projeção e do viewport, cada triângulo está em coordenadas de tela. O rasterizador descobre que pixels ele cobre (o centro do pixel está dentro do triângulo?) e, para cada um, mistura os atributos dos três vértices com pesos que dependem da distância a cada vértice: profundidade, cor, normal, coordenada de textura. Cada pixel coberto vira um **fragmento**. O livro mostra o preenchimento por **varredura** (scanline): percorre a imagem linha a linha, acha onde cada linha cruza as arestas do polígono (com uma tabela de arestas ordenada) e pinta os trechos entre os cruzamentos. Para linhas, o **DDA** anda pixel a pixel somando a inclinação, e o **Bresenham** faz o mesmo só com somas de inteiros, decidindo a cada passo se sobe ou não um pixel. As coordenadas de textura precisam de **correção perspectiva**: interpolá-las direto na tela distorce a textura, porque em perspectiva passos iguais na tela não são passos iguais no objeto.

**Recorte e culling.** O **recorte** (clipping) corta os triângulos que cruzam a borda do volume de visão, criando vértices novos na borda, para que só a parte visível seja rasterizada. O **culling** descarta coisas inteiras: o **back-face culling** elimina as faces de costas para a câmera (detectadas pela ordem dos vértices na tela, horária ou anti-horária), e o **frustum culling** elimina, ainda na CPU, objetos totalmente fora do campo de visão.

**Z-buffer.** Junto da imagem, guarda-se a profundidade do que está desenhado em cada pixel, começando com o valor mais distante. Um fragmento novo só é escrito se estiver mais perto que o guardado. Para objetos opacos, a ordem de desenho deixa de importar, e até triângulos que se cruzam saem certos. O algoritmo do pintor, a alternativa antiga, ordena tudo de trás para a frente e falha com polígonos que se cruzam. A precisão do z-buffer é limitada e, na perspectiva, fica concentrada perto do plano near: com near muito pequeno, superfícies próximas uma da outra lá longe disputam o mesmo valor e piscam (**z-fighting**).

**Blending.** Com transparência, a cor do fragmento é **misturada** com a que já está no framebuffer, na proporção dada pelo canal alfa (a opacidade). Como a mistura depende do que já foi desenhado, a ordem volta a importar: primeiro os opacos, depois os transparentes de trás para a frente, com o teste de profundidade ligado mas sem gravar profundidade. Se um vidro for desenhado antes do que está atrás dele e gravar a profundidade, o que está atrás é descartado e some.

## Aliasing e antialiasing

A imagem é uma grade de pixels, e decidir a cor de cada pixel por um único ponto é **amostrar** a cena. Quando a cena tem detalhes menores que o pixel (bordas, linhas finas, texturas distantes), a amostragem não consegue representá-los e eles aparecem disfarçados de outra coisa: bordas em escada (serrilhado), linhas que somem e reaparecem, padrões de moiré, e cintilação quando a câmera se move. É o **aliasing**. O limite é o de Nyquist: só se representa bem o que varia no máximo a cada dois pixels.

O livro divide as soluções em duas famílias. Na **pré-filtragem**, calcula-se a área do pixel coberta pela primitiva e pinta-se o pixel na proporção dessa área (uma linha que cobre 30% do pixel o deixa 30% escuro). Na **pós-filtragem**, amostra-se mais fino que o pixel e depois tira-se a média: é o **supersampling** (SSAA), simples e caro, porque calcula a cor em cada amostra. As GPUs usam o **MSAA**, que testa cobertura e profundidade em várias amostras mas calcula a cor uma vez por pixel, agindo só nas bordas dos triângulos, e filtros de pós-processamento (FXAA, SMAA, TAA), que suavizam a imagem pronta. Para texturas, a pré-filtragem é o **mipmap**, e o aliasing de textura se resolve na filtragem, vista mais abaixo.

## Cor e dispositivos

Monitores e projetores são dispositivos **raster**: a imagem é uma matriz de pixels guardada no **framebuffer**, e a quantidade de bits por pixel define quantas cores cabem (24 bits dão 8 bits para cada canal, cerca de 16 milhões de cores). A cor é descrita por **modelos de cor**. O **RGB** é aditivo (vermelho, verde e azul de luz somados; tudo no máximo dá branco) e é o das telas. O **CMY** (e o CMYK, com preto) é subtrativo, o das tintas e impressoras: cada tinta tira uma cor da luz branca. O **HSV** e o **HSL** descrevem a cor por matiz, saturação e brilho, que é como as pessoas pensam a cor (seletores de cor usam esses modelos). O **YCbCr** separa o brilho da cor, e é usado em vídeo e JPEG, porque o olho é mais sensível ao brilho e a cor pode ser guardada com menos resolução. O **CIE** descreve todas as cores visíveis e serve de referência para converter entre os outros.

## Coordenadas de textura e modos de repetição

Uma textura é uma imagem cujos pixels se chamam **texels**. Cada vértice recebe uma coordenada de textura (*u*, *v*), normalizada de 0 a 1 em cada eixo, com a origem (0, 0) no canto inferior esquerdo no OpenGL. O rasterizador interpola o (*u*, *v*) para cada fragmento, e o texel lido é o da posição (*u*·largura, *v*·altura).

Coordenadas fora de [0, 1] são resolvidas pelo **modo de repetição** (wrap):

- **Repeat**: usa só a parte fracionária; *u* de 0 a 4 repete a textura 4 vezes (*tiling*). É o jeito de cobrir uma parede longa com um tijolo pequeno.
- **Mirrored repeat**: repete espelhando a cada inteiro. De 1 a 2, a textura aparece invertida (*u*′ = 2 − *u*); de −1 a 0, também (*u*′ = −*u*). Assim, as emendas sempre casam.
- **Clamp to edge**: repete o texel da borda.

Para objetos que não são planos, as coordenadas podem ser geradas por projeções: **planar** (projeta ao longo de um eixo), **cilíndrica** (*u* = ângulo, *v* = altura), **esférica** (*u* = longitude, *v* = latitude) ou **cúbica**. Num **atlas**, várias imagens (as faces de um dado, os materiais de um personagem) ficam numa textura só: um único bind e menos draw calls, mas com espaço desperdiçado, vértices duplicados (um vértice compartilhado por duas faces precisa de duas UVs) e **costuras**, onde a filtragem mistura texels da região vizinha (corrige-se com margem, o *padding*). Repetição (repeat) não funciona dentro de uma região do atlas.

## Filtragem: magnificação, minificação, mipmap e anisotrópico

Quase nunca um pixel corresponde a exatamente um texel. Há dois casos:

- **Magnificação** (perto da câmera): um texel cobre vários pixels. Com **amostragem pontual** (nearest), aparecem blocos (pixelização); com **filtragem bilinear**, mistura-se os 4 texels vizinhos pela posição fracionária, e o resultado fica suave, mas borrado.
- **Minificação** (longe ou de raspão): vários texels caem num pixel. Ler um único texel pula os outros (**subamostragem**), o que causa **aliasing**: moiré, ruído e cintilação quando a câmera se move.

A solução da minificação seria tirar a média de todos os texels sob o pixel, mas o número de texels varia e pode ser enorme. O **mipmapping** pré-filtra: guarda a textura em versões com metade da resolução a cada nível (do latim *multum in parvo*), gastando só +1/3 de memória. Em tempo de execução, escolhe-se o nível em que um texel tem o tamanho de um pixel (pelas derivadas das UVs), e o custo por pixel é constante. A **filtragem trilinear** faz a bilinear em dois níveis vizinhos e mistura, o que esconde a troca de nível.

O mipmap é **isotrópico**: aproxima a área do pixel na textura por um quadrado. Num chão visto de raspão, essa área é uma elipse comprida; o nível é escolhido pelo eixo maior e a textura fica **borrada** ao longe. A **filtragem anisotrópica** resolve isso: escolhe o nível pelo eixo menor e tira várias amostras ao longo do eixo maior (2×, 4×, 16×). O ideal teórico é o filtro gaussiano elíptico (EWA).

## Iluminação de Phong

O modelo de reflexão de Phong é *local*: calcula a cor de um ponto só a partir da luz direta, sem reflexos entre objetos. Ele soma três parcelas:

*I* = *k*_a*I*_a + *k*_d*I*_l max(*N*·*L*, 0) + *k*_s*I*_l max(*R*·*V*, 0)^*n*

- **Ambiente** (*k*_a*I*_a): uma constante que imita a luz indireta que vem de todo lado, para as partes não iluminadas não ficarem pretas. Não usa nenhum vetor.
- **Difusa** (lei de Lambert): superfícies foscas espalham a luz igualmente em todas as direções, então o brilho depende só do ângulo entre a **normal** *N* e a direção da **luz** *L*, e não de onde se olha.
- **Especular**: o brilho de superfícies polidas, concentrado em volta da direção de reflexão. Usa o vetor **refletido** *R* = 2(*N*·*L*)*N* − *L* e o vetor de **visão** *V* (do ponto ao olho). O expoente de brilho *n* controla o tamanho do brilho: quanto maior, menor e mais intenso.

Todos os vetores são unitários. O **Blinn-Phong** troca *R*·*V* por *N*·*H*, com o vetor meio-caminho *H* = (*L* + *V*)/|*L* + *V*|, que é mais barato. A atenuação com a distância divide a parte da luz por *a* + *b*·*d* + *c*·*d*².

## Flat, Gouraud e Phong shading

O *modelo de iluminação* diz como calcular a cor de um ponto; o *shading* diz em quais pontos ela é calculada:

- **Flat**: uma cor por face, com a normal da face. Barato, mas os polígonos ficam visíveis.
- **Gouraud**: calcula a iluminação só nos **vértices** (no vertex shader) e interpola as **cores** no triângulo. Barato e suave, mas perde brilhos especulares que caem no meio de um polígono grande (se nenhum vértice "vê" o brilho, ele some) e pode mostrar faixas de Mach.
- **Phong shading**: interpola as **normais** e calcula a iluminação em cada **fragmento** (no fragment shader). Brilhos corretos em qualquer lugar, independentemente da malha, ao custo de calcular a iluminação por pixel.

[Questão de prova: os dois planos iluminados →](https://revisao-cg.karolayne.com/prova1-g1.html#q1b)
