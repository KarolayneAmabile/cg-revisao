<!-- Versão em Markdown de https://revisao-cg.karolayne.com/animacao.html (gerada por scripts/gerar-llms.mjs) -->

Capítulo 4

# Animação: keyframes, esqueletos e quatérnios

## Por que animar e quem anima

Seres vivos e veículos têm partes que se movem separadamente sem deixar de pertencer ao todo. Cada *estado* do jogo (correr, pular, morrer) precisa de uma animação. O artista cria a malha e as animações; o programador as reproduz no motor, escolhendo e misturando os clipes conforme o estado.

## Animação por keyframes e interpolação

Como no desenho animado, só as poses importantes, os *keyframes*, são guardadas, e o computador calcula os quadros intermediários por interpolação. A mais simples é a linear:

*v* = (1 − *t*) *v*_1 + *t* *v*_2, *t* = (*tempo* − *t*_k) / (*t*_k+1 − *t*_k)

Ela serve para posições e escalas, mas não para rotações, como se verá adiante. Interpolar linearmente dá velocidade constante, um movimento mecânico. O *slow in / slow out* passa *t* por uma curva como 3*t*² − 2*t*³, que começa e termina devagar.

[Figura: Cinco quadros de um objeto girando e se deslocando entre o keyframe 0 e o keyframe 1](https://revisao-cg.karolayne.com/img/an-keyframe.webp)

*Posição e orientação interpoladas entre dois keyframes.*

## Animação por vértice: morph targets e MD2

Na *animação por vértice*, cada keyframe guarda a posição de todos os vértices. Os *morph targets* (blend shapes) são poses pré-definidas misturadas em tempo de execução, ótimas para expressões faciais. O *MD2* (Quake 2) é o exemplo clássico. Cada keyframe tem uma escala, uma translação e todos os vértices comprimidos em bytes, e a pose entre dois quadros é uma interpolação linear com *t* de 0 a 1. É simples e tem muitos modelos disponíveis, mas gasta muita memória, não é realista e dá muito trabalho aos artistas.

[Figura: Seis expressões faciais de um mesmo rosto usadas como morph targets](https://revisao-cg.karolayne.com/img/an-morph.webp)

*Morph targets de um rosto.*

> **Prova 2 de 2025 ([ver a prova resolvida](https://revisao-cg.karolayne.com/prova2-2025.html#q1))**
>
> A questão 1 pede a interpolação num clipe MD2, a transição suave de correr para andar (as duas animações tocando, misturadas por um peso de 0 a 1) e o que muda com skinning.

## Hierarquias de frames: o tanque

Uma *hierarquia de frames* divide a malha em partes com pai e filhos. No tanque, o casco é a raiz, as rodas e a torre são filhas dele, e o canhão é filho da torre. A matriz final de cada parte é a do pai vezes a local:

*M*_canhão, mundo = *M*_casco · *M*_torre · *M*_canhão

Girar a torre leva o canhão junto, mas elevar o canhão não mexe na torre.

[Figura: Tanque com torre e canhão](https://revisao-cg.karolayne.com/img/an-tanque.webp)

*O tanque: torre, canhão e rodas.*

## Rigging: ossos, FK e IK, weight painting

O *rig* é o esqueleto de ossos e controles que o animador manipula. Cada osso tem uma raiz, que é o pivô, e uma ponta. Os ossos formam uma hierarquia em que o pai move o filho, mas não o contrário (ombro > braço > antebraço > mão). Na *cinemática direta* (FK), o animador gira as juntas e a posição da mão é consequência. Na *inversa* (IK), ele posiciona a mão e o sistema calcula os ângulos, o que é útil para pés presos ao chão e mãos que seguram objetos.

Ligando cada grupo de vértices a um osso de forma rígida, a malha vinca nas articulações. O *weight painting* pinta o peso de cada osso em cada vértice, de 0% (azul) a 100% (vermelho), e perto da junta os vértices ficam divididos entre os dois ossos, o que suaviza a dobra.

[Figura: Tubo dobrado sem weight painting e com weight painting, e o mapa de pesos em cores de azul a vermelho](https://revisao-cg.karolayne.com/img/ap-weightpaint.webp)

*Sem weight painting a dobra vinca (A); com ele, a deformação fica suave (B).*

## Skinning: esqueleto e pele

Peças rígidas abrem fendas no cotovelo. No *skinning*, o modelo tem uma *pele* (a malha) e um *esqueleto*, e *cada vértice é influenciado por vários ossos*, com pesos que somam 1. Os vértices estão na *bind pose* (a pose em T). A *matriz de bind inversa* *B*_j^−1 leva o vértice para o espaço do osso, a matriz animada *M*_j (já composta com os pais) o traz de volta na pose nova, e os resultados são somados com os pesos:

*v*′ = Σ_j *w*_j · *M*_j · *B*_j^−1 · *v*

Na bind pose, *M*_j = *B*_j, e o vértice fica onde está. No glTF, os vértices trazem JOINTS_0 e WEIGHTS_0 (até 4 juntas), e a skin traz as juntas e as matrizes inversas.

[Figura: Personagem em pose T: malha, e a malha colorida pelas juntas que influenciam cada região](https://revisao-cg.karolayne.com/img/an-juntas.webp) [Figura: Esqueleto humano com nomes das juntas e a árvore da hierarquia](https://revisao-cg.karolayne.com/img/an-hierarquia.webp)

*Juntas associadas aos vértices e a hierarquia do esqueleto.*

Essa soma de matrizes é o *linear blend skinning* (LBS). O seu defeito é que a média de duas rotações não é uma rotação: ela encolhe. Numa torção de 180° entre dois ossos com o mesmo peso, o pulso colapsa num ponto, o efeito *candy wrapper*. O *dual quaternion skinning* (DQS) mistura transformações rígidas como quatérnios duais e não perde volume. O skinning também não reproduz músculos, como um bíceps flexionado; para isso, usam-se controladores musculares.

## Ângulos de Euler e gimbal lock

Os ângulos de Euler (pitch, yaw, roll) são intuitivos, mas interpolar cada ângulo separadamente dá caminhos tortos. Além disso, há o *gimbal lock*: quando a rotação do meio chega a 90°, dois eixos se alinham e perde-se um grau de liberdade.

[Figura: Cardã com três anéis: eixos independentes e, depois de girar o anel do meio 90 graus, dois anéis coplanares](https://revisao-cg.karolayne.com/img/ap-gimbal.webp)

*Gimbal lock: com o anel do meio a 90°, dois anéis giram em torno do mesmo eixo.*

## Quatérnios, LERP e SLERP

Um quatérnio unitário *q* = [cos(θ/2), sen(θ/2)·**u**] representa a rotação de θ em torno do eixo **u**. Ele não sofre gimbal lock, ocupa 4 números (contra 9 de uma matriz), interpola bem e vira matriz na hora de renderizar. A multiplicação compõe rotações e não é comutativa.

A **LERP** anda pela corda entre os dois quatérnios: o resultado sai da esfera e precisa ser normalizado (NLERP), e a velocidade não é constante. A **SLERP** anda pelo arco, com velocidade angular constante:

SLERP(*q*_0, *q*_1, *t*) = [sen((1 − *t*)θ) *q*_0 + sen(*t*θ) *q*_1] / sen θ, cos θ = *q*_0·*q*_1

Há dois cuidados. Se *q*_0·*q*_1 < 0, troca-se *q*_1 por −*q*_1 (que é a mesma rotação), senão o objeto gira pelo caminho longo. Se θ for muito pequeno, usa-se NLERP. Matrizes não podem ser interpoladas diretamente, porque a média de duas rotações encolhe ou achata o objeto. Então, a cada quadro e para cada junta, o motor faz LERP na translação e na escala e SLERP na rotação, converte o resultado em matriz e compõe a hierarquia. A mesma SLERP mistura dois clipes (andar e correr) com um peso que vai de 0 a 1, porque os dois animam o mesmo esqueleto.

## Animação independente da taxa de quadros

Se a animação avança um quadro a cada quadro renderizado, a sua duração depende do hardware. A solução é animar pelo *tempo*: a cada quadro, *tempo* += Δ*t*, o quadro de animação é *tempo* × taxa (fracionário) e a pose é interpolada entre os keyframes vizinhos. No hardware rápido aparecem poses intermediárias; no lento, quadros de animação são pulados (*frame skipping*). Nos dois casos, a duração é a mesma. No Three.js, isso é `mixer.update(clock.getDelta())`. Na variante de *passo fixo*, acumula-se o tempo e avança-se em passos de 1/taxa.

## Questão de prova: o emote de 3 segundos

> **Prova 2 de 2024 ([ver a prova resolvida](https://revisao-cg.karolayne.com/prova2-2024.html#q3)), questão 3**
>
> Um emote de 3 s tem 60 quadros e keyframes em 0, 15, 30, 45 e 60. a) Como a variação de fps afeta a animação, e como garantir os 3 s? b) A 15 fps, como se obtém a pose após 1 s?

São 20 quadros por segundo, com keyframes a cada 0,75 s. a) A solução é animar pelo tempo, com Δ*t*, como descrito acima. b) A 15 fps, cada quadro renderizado avança cerca de 1,33 quadro de animação. Em 1 s, o relógio marca 1,0 s, ou seja, o quadro 20, entre os keyframes 15 e 30, com *t* = (20 − 15)/(30 − 15) = 1/3. Para cada osso, faz-se LERP na translação e SLERP na rotação com *t* = 1/3, compõe-se a hierarquia e aplica-se o skinning.

## Animação no Three.js: mixer, clip, action e crossfade

No Three.js, um **AnimationClip** é um conjunto de trilhas de keyframes (por exemplo, "Walk" e "Run" do Soldier.glb). O **AnimationMixer** reproduz as animações de um objeto e é atualizado com o Δ*t*. A **AnimationAction** controla um clipe: tocar, parar, peso e velocidade. O `crossFadeTo(outra, duração, warp)` faz o peso de uma ação cair de 1 a 0 enquanto o da outra sobe, com as duas tocando; com `warp`, as velocidades se ajustam para os passos ficarem sincronizados. Para clonar um personagem com skin, usa-se `SkeletonUtils.clone`, que recria o esqueleto; o clone comum continuaria preso aos ossos do original.
