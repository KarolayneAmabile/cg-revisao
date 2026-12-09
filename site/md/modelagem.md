<!-- Versão em Markdown de https://revisao-cg.karolayne.com/modelagem.html (gerada por scripts/gerar-llms.mjs) -->

Capítulo 2

# Modelagem geométrica

## Modelagem e visualização

A computação gráfica parte de *modelos* e produz *imagens*; a visão computacional faz o caminho inverso. A *modelagem geométrica* trata da descrição da cena (um arquivo, ou uma estrutura de dados na memória), e a visualização, de exibi-la a partir de uma câmera. As duas são independentes. O *paradigma dos universos* de Requicha separa quatro níveis: o *físico* (o objeto real), o *matemático* (um conjunto de pontos), o de *representação* (uma descrição finita, que cabe num arquivo) e o de *implementação* (as estruturas de dados do programa).

## O que é um sólido

Um sólido é um conjunto de pontos 3D descrito pela sua *fronteira* (a superfície) ou por um *campo escalar* que diz se cada ponto pertence a ele. O modelador precisa excluir superfícies não orientáveis, como a faixa de Möbius e a garrafa de Klein. Um modelo sólido deve ter *rigidez* (a forma não muda ao mover), *finitude*, *solidez* (nada de faces ou arestas penduradas), *fechamento sob operações booleanas*, *descrição finita* e *determinismo de fronteira* (a fronteira define o sólido sem ambiguidade). Das representações, espera-se poder expressivo, validade, não ambiguidade, unicidade, concisão e facilidade de cálculo.

[Figura: Um nó e uma garrafa de Klein em malha](https://revisao-cg.karolayne.com/img/md-klein.webp)

*Um nó e uma garrafa de Klein (não orientável).*

Historicamente, vieram primeiro os modelos de arame (ambíguos), depois os de superfície (anos 1960, com poucos testes de integridade), os de sólido (anos 1970, base do CAD/CAM: BUILD, Parasolid, ACIS) e, nos anos 1980, os *non-manifold*. As representações de sólidos se dividem em três tipos: por *fronteira* (B-rep), *construtiva* (CSG) e por *enumeração do espaço em células* (voxels, octrees, BSP).

## Modelos de decomposição: voxels, células, quadtrees, octrees e BSP

Um modelo de decomposição descreve o objeto como uma coleção de peças simples "coladas". Na *enumeração exaustiva*, o espaço é dividido em cubos iguais, os *voxels*, e uma matriz 3D diz se cada um tem material. É o equivalente 3D de uma imagem, muito usado em medicina (tomografia). As consultas são rápidas, mas a memória cresce com o cubo da resolução e a precisão é limitada. Na *decomposição celular*, as células são irregulares e parametrizadas, como nas malhas de elementos finitos (FEM).

[Figura: Toro representado por voxels](https://revisao-cg.karolayne.com/img/md-voxel.webp) [Figura: Cabeça humana reconstruída a partir de voxels de tomografia](https://revisao-cg.karolayne.com/img/md-voxel-cabeca.webp)

*Um toro em voxels e uma cabeça extraída de fatias de tomografia.*

A *subdivisão do espaço* economiza memória subdividindo só onde é preciso. Numa *quadtree* (2D), cada nó é um quadrado com quatro filhos; numa *octree* (3D), um cubo com oito. Cada célula é classificada como *cheia*, *vazia* ou *parcial*, e só as parciais são subdivididas, até uma resolução mínima. Elas servem para frustum culling, colisão e operações booleanas, porque descartar um nó descarta a subárvore inteira. A *BSP-tree* generaliza a ideia: cada nó divide o espaço em dois por um plano qualquer, e as folhas são regiões convexas.

[Figura: Quadtree: quadrado subdividido e a árvore correspondente com nós cheios, vazios e parciais](https://revisao-cg.karolayne.com/img/md-quadtree.webp) [Figura: Octree: cubo subdividido em oito e árvore com oito filhos por nó](https://revisao-cg.karolayne.com/img/md-octree.webp)

*Quadtree e octree.*

[Figura: BSP-tree: polígono original, particionamento espacial por retas e a árvore binária](https://revisao-cg.karolayne.com/img/md-bsp.webp)

*BSP-tree: o objeto, os planos de corte e a árvore binária.*

## Malhas de polígonos e nível de detalhe

Em tempo real, usa-se a *malha de polígonos*, quase sempre de triângulos: o triângulo é sempre plano e as adjacências são calculadas em tempo constante. Superfícies curvas exigem muitos polígonos. Para enviar menos vértices, há o *strip*, em que cada triângulo novo usa um vértice novo e os dois anteriores, e o *fan*, em que todos os triângulos compartilham um vértice central.

[Figura: Triangle strip e triangle fan](https://revisao-cg.karolayne.com/img/md-stripfan.webp)

*Triangle strip e triangle fan.*

Mais polígonos dão mais qualidade e mais custo. O *nível de detalhe* (LOD) troca a malha conforme o objeto ocupa menos espaço na tela, em geral pela distância à câmera. No LOD *discreto*, as versões são pré-calculadas e escolhidas por faixa de distância. No *contínuo*, o detalhe é gerado em tempo de execução. O LOD *dependente da vista* varia o detalhe dentro de um mesmo modelo, como num terreno, com muitos triângulos perto do observador e poucos no horizonte. A troca brusca entre níveis aparece como um "pulo" (popping), suavizado com geomorphing.

[Figura: Veículo com 8000, 1200, 250 e 50 polígonos conforme a distância](https://revisao-cg.karolayne.com/img/md-lod.webp)

*LOD discreto: 8000, 1200, 250 e 50 polígonos.*

> **Prova 2 de 2025 ([ver a prova resolvida](https://revisao-cg.karolayne.com/prova2-2025.html#q4))**
>
> A questão 4 mostra uma cidade no Cesium que aparece em blocos e, 0,3 segundo depois, detalhada: LOD hierárquico com carregamento progressivo. Para suavizar a troca: mais níveis, níveis grosseiros fiéis e geomorphing.

## Modelos de arame e de superfície

O *modelo de arame* guarda só vértices e arestas. É simples e rápido de desenhar, mas não calcula volume, não diz se um ponto está dentro do objeto e, sobretudo, é *ambíguo*: o mesmo desenho admite sólidos diferentes, o que inviabiliza a usinagem por controle numérico (NC). O *modelo de superfície* descreve matematicamente as faces, o que é bom para visualizar e para trajetórias de NC, mas não guarda a conectividade, e o volume e a massa ficam ambíguos.

[Figura: Um cubo em wireframe e dois sólidos diferentes que correspondem a ele](https://revisao-cg.karolayne.com/img/md-wireframe.webp)

*Ambiguidade: o mesmo arame admite mais de um sólido.*

## Geometria construtiva de sólidos (CSG)

O CSG combina primitivas (esfera, cilindro, caixa, cone, toro) com união, interseção e diferença. Por baixo, ele trabalha com *semiespaços* *f*(*x*, *y*, *z*) < 0: um cilindro finito é o cilindro infinito ∩ (*z* > *a*) ∩ (*z* < *b*). As operações são *regularizadas* (fechamento do interior), para eliminar restos de dimensão menor, como a face solta que surge de dois cubos que só se tocam. O modelo é uma *árvore*, com operações e transformações nos nós e primitivas nas folhas. Ele ocupa pouca memória, mas exibir o resultado é caro, e a representação não é única: a mesma peça admite várias árvores.

[Figura: Árvore CSG com nós de união, interseção e subtração e primitivas nas folhas](https://revisao-cg.karolayne.com/img/md-arvore-csg.webp)

*Árvore CSG: operações nos nós, primitivas nas folhas.*

## Representação por fronteira (B-rep)

A B-rep descreve o sólido pela fronteira: superfícies formadas por faces, faces limitadas por arestas, arestas limitadas por vértices. Ela separa a *topologia* (quem se liga a quem) da *geometria* (coordenadas e equações). É a representação da maioria dos sistemas CAD. Uma malha poliedral pode ser guardada com uma lista (cada face com as coordenadas dos seus vértices), duas listas (vértices e faces com índices) ou três listas (com arestas também).

[Figura: Grafo B-rep de uma pirâmide: sólido, faces, arestas, vértices, com topologia em cima e geometria embaixo](https://revisao-cg.karolayne.com/img/md-grafo-brep.webp)

*Grafo B-rep: topologia em cima, geometria embaixo.*

## Estruturas de dados para malhas: da codificação explícita à winged-edge

Na *codificação explícita*, cada face repete as coordenadas dos seus vértices: há redundância, achar vizinhos exige comparar coordenadas, e cada aresta é desenhada duas vezes. Com uma *lista de vértices* referenciada por índices, economiza-se memória, mas as adjacências continuam difíceis. Com uma *lista de arestas* que conhecem as duas faces vizinhas, cada aresta é desenhada uma vez e as faces de uma aresta saem direto.

A *winged-edge* (Baumgart, 1974) concentra tudo na aresta: os seus dois vértices, as duas faces e as quatro arestas vizinhas (as "asas"). Com ela, os nove tipos de adjacência entre vértices, arestas e faces saem em tempo constante. A *radial-edge* (Weiler, 1986) guarda a lista de todas as faces em torno de uma aresta e permite objetos non-manifold, mas é bem mais complicada.

[Figura: Aresta alada: aresta E entre vértices, faces F1 e F2 e quatro arestas vizinhas](https://revisao-cg.karolayne.com/img/md-winged.webp)

*Winged-edge: a aresta, as duas faces e as quatro asas.*

## Half-edge, fórmula de Euler e classificação de pontos

A *half-edge* (DCEL), a estrutura mais usada hoje, divide cada aresta em duas semiarestas opostas, uma por face. Cada semiaresta guarda a origem, a *gêmea*, a *próxima* e a *anterior* no laço da face, e a face. Isso elimina a ambiguidade de sentido da winged-edge. Para listar os vizinhos de um vértice, basta repetir *próxima(gêmea(h))* até voltar ao início.

[Figura: Quadrado dividido em dois triângulos T0 e T1 com semiarestas h0 a h9 desenhadas como setas](https://revisao-cg.karolayne.com/img/ap-halfedge.webp)

*Semiarestas num quadrado dividido em dois triângulos.*

Todo poliedro sem furos obedece à *fórmula de Euler*:

*V* − *A* + *F* = 2

Para o cubo, 8 − 12 + 6 = 2. A fórmula serve de teste: uma malha fechada com *V* = 100, *A* = 290 e *F* = 196 dá 6, então tem defeito. Em malhas de triângulos fechadas, vale também 3*F* = 2*A*. Com furos passantes (*H*), várias cascas (*S*) e anéis internos nas faces (*R*), vale *V* − *A* + *F* − *R* = 2(*S* − *H*), a fórmula de Euler–Poincaré. Os *operadores de Euler* (mvsf, mev, mef, kemr…, com "m" de *make* e "k" de *kill*) editam a B-rep sem quebrar a fórmula, o que mantém o modelo consistente.

Numa B-rep, desenhar é fácil, mas saber se um ponto está dentro é difícil. Usa-se o *teste de paridade*: lança-se um raio a partir do ponto e contam-se as interseções com a fronteira; um número ímpar significa dentro, e par, fora. Com milhares de faces, o teste é caro.

## Híbridos, features, paramétricos e non-manifold

Os modeladores comerciais são *híbridos*: do lado B-rep vêm extrusão, revolução e varredura de perfis 2D, e do lado CSG, as primitivas e as booleanas. Na *modelagem por features*, trabalha-se com elementos de engenharia, como furos, rasgos e chanfros. Na *paramétrica*, as cotas e restrições regeneram o modelo quando uma dimensão muda. Os modelos *non-manifold* representam o que um sólido comum não consegue: faces que se tocam, elementos 1D ou 2D dentro do sólido, materiais compostos.

## Comparação e conversões entre representações

|   | CSG | B-rep | Decomposição |
| --- | --- | --- | --- |
| Garantir sólido válido | Fácil | Exige checagens | Fácil |
| Ponto dentro/fora | Fácil (pela árvore) | Difícil (paridade) | Imediato |
| Ponto na superfície / exibir | Caro | Fácil | Requer resolver equação |
| Booleanas | Base do método | Complicadas | Fáceis, célula a célula |

Converter CSG em B-rep (a *avaliação da fronteira*) é viável; o inverso é muito difícil. De B-rep ou CSG para células é simples, e de células para B-rep usa-se o *marching cubes*.

## Da escultura à malha final: retopologia, UV e baking

A *escultura digital* (ZBrush) gera malhas densas e caóticas, difíceis de animar e de deformar nas articulações. A *retopologia* redesenha uma malha limpa por cima da escultura, com *edge loops* que seguem a musculatura, contínuos ao longo dos membros e concêntricos em torno dos olhos e da boca. A modelagem usa quadriláteros, mas a engine usa triângulos, porque três pontos são sempre coplanares e quatro podem não ser; cada quadrilátero vira dois triângulos.

[Figura: Duas cabeças em wireframe: uma com malha de quadriláteros organizada em loops e outra triangulada](https://revisao-cg.karolayne.com/img/ap-tri-quad.webp)

*Malha de quadriláteros em loops e a mesma malha triangulada.*

O detalhe da escultura passa para a malha leve por texturas. Primeiro vem o *unwrapping*: marcam-se as costuras (seams) e a malha é aberta em ilhas num mapa UV. Os vértices das costuras são duplicados, porque ganham duas coordenadas UV. Depois vem o *baking*: para cada texel, lança-se um raio da malha baixa até a malha alta e grava-se a normal, a altura ou a oclusão encontrada. O resultado são o normal map (ver [capítulo 5](https://revisao-cg.karolayne.com/ambiente.html#normal)) e o mapa de oclusão ambiente, que fazem a malha leve parecer a pesada.
