<!-- Versão em Markdown de https://revisao-cg.karolayne.com/gltf.html (gerada por scripts/gerar-llms.mjs) -->

Capítulo 3

# Formatos de modelos e glTF

## Formatos nativos, de intercâmbio e de runtime

Existem três tipos de formato de modelo. Os *nativos* (.blend, .ma/.mb, .lxo) salvam o trabalho de uma ferramenta sem perder nada. Os *de intercâmbio* (COLLADA, aberto e em XML; FBX, proprietário da Autodesk; OBJ, só geometria) levam o modelo de uma ferramenta para outra. Eles miram as ferramentas, e não a GPU: o COLLADA, por exemplo, usa um índice por atributo, admite polígonos e splines e tem materiais que não são shaders, então é verboso e lento de carregar. O que o motor quer é um formato *de runtime*, pronto para desenhar. Na comparação dos slides, o nativo está para o runtime assim como um .bmp está para um .jpg.

## Motor, runtime e content pipeline

O *runtime* é o que vai junto com o jogo. O *editor* e o *content pipeline* são ferramentas internas, e cerca de metade do código de um motor está nelas. O pipeline roda offline, muitas vezes no build, e converte o conteúdo dos artistas para o formato de runtime.

## glTF: objetivos

O glTF (Khronos) é o formato de runtime para WebGL e OpenGL: a ideia é ser, para cenas 3D, o que o JPEG é para imagens. Os seus objetivos são:

- **Fácil e eficiente de renderizar.** A estrutura da cena fica em JSON, e a geometria, as animações e as skins em binários (.bin, little endian), organizados para virar buffers da GPU sem processamento.
- **Recursos equilibrados.** Tem mais que uma API gráfica (hierarquia, animação, skins) e menos que um formato de intercâmbio (sem física nem splines).
- **Extensível.**
- **Código, e não só especificação.** O conversor e o suporte no Three.js ajudaram na adoção.
- **Comunidade aberta.**
- **Foco inicial no WebGL.**

## O esquema do glTF

O esquema se entende de baixo para cima. Um **buffer** é um bloco binário (.bin). Uma **bufferView** é um trecho dele, com destino (vértices ou índices), mais ou menos como um `glBufferData`. Um **accessor** é uma janela tipada sobre a bufferView ("vetores de 3 floats", com deslocamento e stride), como um `glVertexAttribPointer`. Uma **mesh** tem primitivas, cada uma um draw call, com atributos (posição, normal, UV) que apontam para accessors. Um **node** tem uma transformação, uma mesh, câmera ou skin, e filhos. Uma **scene** lista os nós raiz.

Na aparência, uma **texture** junta uma **image** com um **sampler** (filtragem e repetição), e o **material** usa texturas. Na versão 1.0, os materiais eram technique, program e shader GLSL. Uma **animation** tem canais (nó + propriedade) e samplers (instantes, valores e interpolação), lidos de accessors. Uma **skin** lista os nós que são juntas e as matrizes de bind inversas.

A cadeia accessor → bufferView → buffer é o coração do formato: um único binário vai para a GPU, e cada atributo é só uma janela sobre ele. Por isso o glTF é "feito para a GPU", enquanto os formatos de intercâmbio são feitos para as ferramentas.

## O content pipeline em detalhe

O pipeline prepara o conteúdo para o runtime:

- **Limpeza.** Remove nós, materiais e vértices não usados ou duplicados e junta primitivas com o mesmo material. Um modelo do SketchUp com uma primitiva por triângulo vira um draw call por triângulo.
- **Triangulação** de polígonos (ear clipping), strips e fans.
- **Desindexação.** O `glDrawElements` aceita um só índice por vértice, então vértices com normais ou UVs diferentes são duplicados.
- **Achatar a hierarquia.** Junta malhas com o mesmo material num buffer, para ter menos draw calls, exceto nós animados.
- **Dividir malhas** para os índices caberem em 16 bits (64K vértices).
- **Comprimir.** Open3DGC ou Draco, gzip, JSON minificado, valores padrão omitidos e quatérnios com 3 componentes.
- **Gerar LOD** (QEM).

Nas animações, o pipeline reamostra os keyframes, remove canais constantes e limita as juntas por vértice (até 4). Nas texturas, monta *atlas* (menos trocas de material), gera os *mipmaps* offline (mais qualidade, +1/3 de memória e melhor uso do cache) e comprime em formatos de GPU (DXT/S3TC, ETC2). A filosofia é manter o runtime simples e empurrar o trabalho para o pipeline.

[Figura: Modelo de dragão e seu atlas de textura](https://revisao-cg.karolayne.com/img/gl-atlas.webp) [Figura: Pirâmide de mipmaps de uma textura de pedras](https://revisao-cg.karolayne.com/img/gl-mip.webp)

*Atlas de textura e pirâmide de mipmaps.*

## De 2013 ao glTF 2.0 e o .glb

O glTF 1.0 (2015) usava shaders GLSL nos materiais e identificava os objetos por nome. O **glTF 2.0** (2017) trocou os shaders por materiais *PBR metallic-roughness* (cor base, metalicidade, rugosidade, normal map, oclusão, emissão), neutros em relação à API. Os objetos passaram a ser arrays referenciados por índice. As animações ganharam as interpolações STEP e CUBICSPLINE e o alvo `weights`, para os morph targets. Luzes e compressão Draco ficaram em extensões. Na skin, a matriz de cada junta é a global vezes a inverse-bind, *J*_j = *G*_j · IBM_j, e cada vértice usa até 4 juntas (JOINTS_0, WEIGHTS_0).

O **.glb** empacota tudo num arquivo binário: um cabeçalho de 12 bytes ("glTF", a versão e o tamanho), um chunk JSON e um chunk binário opcional, alinhados a 4 bytes. O soldado do exemplo de animação da aula é um .glb.

## glTF no Three.js: o exemplo do Porsche

No exemplo da aula, o `GLTFLoader` carrega o Porsche de forma assíncrona, e `gltf.scene` já é a hierarquia pronta para entrar na cena. O exemplo percorre os nós trocando os materiais, pega as malhas da roda e do pneu pelo parser e as gira a cada quadro por um ângulo proporcional ao tempo decorrido. O reflexo vem de um mapa HDR equiretangular usado como `scene.environment`.
