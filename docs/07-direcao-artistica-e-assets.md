# 07 — Direção Artística, Bíblia de Arte, Áudio e Pipeline de Assets por IA

> **Entregável coberto:** 11 (Direção artística e estratégia de produção de assets).

---

## 1. Análise das Referências Visuais e Tradução para o Brasil `[REQUISITO FUNDAMENTAL]`

A partir da análise das **3 imagens de referência enviadas (*Travellers Rest*)**, extraímos os pilares técnicos que produzem aquele visual vivo, aconchegante e profissional — e definimos exatamente como adaptá-los ao Brasil urbano sem cair em estética medieval:

### 1.1 O Que Absorver Tecnicamente das Referências
1. **Projeção 3/4 Oblíqua Consistente:** fachadas e objetos mostram topo + face frontal (~2:1 de altura aparente na parede), criando sensação de volume sem perder leitura top-down de movimento.
2. **Contorno Colorido (*Sel-Out*) Sem Preto Puro:** os objetos e personagens têm linhas externas em marrom-escuro, azul-profundo ou verde-musgo escuro, nunca `#000000` chapado, integrando figuras ao cenário.
3. **Densidade de *Clutter* Narrativo:** mesas têm papéis, carimbos e canecas; calçadas têm pedras variadas, tufos de grama e beiradas irregulares (nunca retângulos lisos de cor única).
4. **Transições Orgânicas de Terreno:** terra batida se mistura com grama em bordas serrilhadas suaves (autotile com 16+ variações).
5. **Iluminação Quente vs. Sombra Rica:** em interiores (como a terceira imagem de referência), áreas fora das luminárias caem em penumbra quente/roxa enquanto mesas, balcões e janelas ganham halos suaves — criando foco imediato no que é interativo.
6. **HUD Compacta e Prompts no Mundo:** relógio/clima compacto no canto superior esquerdo, barra rápida fixa embaixo e prompts diretos sobre o objeto (`[E] Conversar`, `[F] Vistoriar`) sem poluir a tela.

### 1.2 Tradução para a Identidade Brasileira ("Brasil Solar")
| Elemento da Referência | Tradução Brasileira em **SUSventure** |
| :--- | :--- |
| Telhado de madeira/tábua medieval | **Telhas de barro alaranjadas, fibrocimento cinza-quente e lajes com caixa d'água azul** |
| Caminho de pedras rústicas | **Calçadas de pedra portuguesa, caco de cerâmica vermelha, meio-fio pintado de cal e asfalto remendado** |
| Árvores temperadas genéricas | **Ipês amarelos/roxos, mangueiras densas (que dão sombra ampla!), bananeiras e coqueiros** |
| Balcão/taverna com velas e livros | **Copa da UBS com garrafa térmica de café, mural de cortiça, geladeira com ímãs, filtro de barro e cadeiras plásticas brancas** |
| Iluminação de tochas | **Luz fluorescente fria na recepção da UBS × luz quente amarelada nas casas/padaria × poste alaranjado à noite** |

---

## 2. Especificações Técnicas (Art Bible)

### 2.1 Grid, Resolução e Escala
- **Tile base:** `16×16 px`.
- **Resolução virtual base (DDR-03):** **`480×270`** (`30 × 16,875` tiles visíveis na câmera).
  - *Alternativas avaliadas:* `320×180` (muito fechado para quarteirões/cães), `640×360` (exige muito mais arte para preencher tela e deixa personagens `16×32` pequenos demais) vs. **`480×270`** (escala inteira perfeita: `×2` em 540p, `×3` em 810p, `×4` em 1080p, `×8` em 4K; mantém exatamente a proporção de tela das referências!).
  - **Configuração Phaser obrigatória:** `pixelArt: true`, `roundPixels: true`, `antialias: false`, `Scale.FIT` ou `Scale.ENVELOP` com snap inteiro opcional.
- **Proporções de Entidades:**
  - **Personagens (Alex e NPCs adultos):** canvas de frame `16×32 px` (ou `24×32` quando houver chapéu/mochila estendida/ferramenta); caixa de colisão aos pés `12×10 px`.
  - **Crianças / Cães:** `16×24 px` (crianças), `20×16 px` (cães).
  - **Retratos de Diálogo:** **`64×64 px`** em busto expressivo, com **4 a 6 expressões** por personagem principal (`neutro`, `sorrindo`, `cansado`, `desconfiado/bravo`, `surpreso`, `emocionado`).
  - **Prédios e Móveis:** múltiplos exatos de `16 px` (ex.: fachada casa térrea `80×64 px`, UBS frente `160×96 px`).

### 2.2 Paleta Mestre — *"Paleta Brasil Solar"* (56 Cores em `content/palette.json`) `[SUGESTÃO CRIATIVA]`
Todo sprite e tileset deve usar **exclusivamente** cores desta paleta (com *hue-shifting*: sombras puxam para azul/roxo frio; luzes puxam para amarelo/pêssego quente; **proibido `#000000` e `#FFFFFF` puros**):

| Rampa | Finalidade | Hexadecimais (Escuro → Claro) |
| :--- | :--- | :--- |
| **Contorno / Sombra Profunda** | Linhas externas, oclusão, noite | `#1b1624`, `#261f33`, `#382e47`, `#4d415c` |
| **Terra & Telha Barro** | Terra batida, telhas, cerâmica | `#4a251d`, `#703828`, `#9e5236`, `#c97449`, `#e69c6c` |
| **Asfalto & Concreto** | Ruas, lajes, muros, calçadas | `#353845`, `#4d5263`, `#6b7285`, `#8f97ab`, `#b8bfd1` |
| **Grama & Folhagem Tropical** | Grama, mangueiras, horta | `#1e402c`, `#2d5e39`, `#458546`, `#6aab52`, `#9cd169` |
| **Ipê & Sol Brasileiro** | Flores de ipê, alertas solares, calor | `#9e471c`, `#d47524`, `#f2a638`, `#ffd15c`, `#fff0a6` |
| **Reboco & Paredes** | Casas coloridas, creme, salmão | `#8c6d5e`, `#b89580`, `#d9bca3`, `#f0dcc5`, `#f7efe1` |
| **Azul SUS & Uniforme** | Colete ACS, UBS, água, placas | `#17385c`, `#235a8c`, `#3684bd`, `#5cb2e0`, `#9ee0f7` |
| **Verde Saúde / Horta** | Detalhes UBS, plantas, positivo | `#194d44`, `#267361`, `#3fa382`, `#72cf9f` |
| **Peles Brasileiras (3 rampas)** | Diversidade real de tons | Clara (`#965c4a → #f2c2a7`), Parda (`#6e3e2c → #cf8e69`), Negra (`#3b1e17 → #854f3c`) |
| **Acentos & UI** | Urgência, coração, botões, erro | `#731d2b`, `#b83242`, `#eb5e65`, `#6b3b75`, `#a85cb3` |

---

## 3. Iluminação, Sombras, Clima e Ciclo Dia/Noite

1. **Ciclo Solar Contínuo (LUT / Multiply Overlay):**
   - `07h00–08h30` (*Manhã Fresca*): tom levemente rosado/dourado suave (`#ffe8d6` sutil).
   - `09h30–15h30` (*Sol Alto Brasileiro*): saturação nítida e contraste forte entre luz e sombra de árvore.
   - `16h00–17h45` (*Fim de Tarde Dourado*): tint âmbar aconchegante (`#ffbe7b` suave).
   - `18h00–19h15` (*Crepúsculo*): transição roxo-azulada (`#6d598f`).
   - `19h30–23h30` (*Noite de Bairro*): ambiente azul-violeta profundo (`#26284d` em multiply controlado para manter 100% de leitura!) com **halos aditivos quentes** em postes, janelas de casas acesas, letreiro da padaria e lanchonete.
2. **Sombras Dinâmicas e Funcionais:**
   - Sombras de árvores e marquises (`shade_zone`) usam elipses/polígonos escuros com alfa ~30% que **têm função de gameplay** (refrescam Alex sob calor!).
3. **Efeitos Climáticos:**
   - **Chuva:** linhas diagonais em 2 profundidades + pequenos anéis de respingo animados no chão + escurecimento leve do asfalto + nuvens passando.
   - **Calor Extremo:** ondas de ar sutil na borda superior e contraste quente.
   - **Focos de Mosquito:** micropartículas escuras orbitando discretamente acima de água parada quando Alex está próximo.

---

## 4. Interfaces e Tipografia

- **HUD Diegética Compacta (inspirada diretamente nas referências):**
  - *Canto superior esquerdo:* relógio circular/digital limpo + ícone de clima + Dia/Estação + 3 barras finas coloridas (*Fôlego*, *Hidratação*, *Ânimo*) + medalhão do **Ritmo da Microárea** (`x1.5`) quando ativo.
  - *Inferior central:* barra de acesso rápido (`slots 1–6` dos itens equipáveis da mochila + atalho `[Tab]` do Tablet e `[M]` da Mochila).
  - *Prompts no mundo:* etiqueta compacta com fundo escuro arredondado e borda creme (`[E] Conversar`, `[F] Vistoriar`).
- **Tipografia pt-BR:** fonte pixel legível com suporte nativo garantido para todos os acentos e cedilha (`áàâãéêíóôõúç`), testada em 12px/16px com opção de fonte limpa de alto contraste nas configurações de acessibilidade.

---

## 5. Identidade Sonora & Trilha Musical `[REQUISITO FUNDAMENTAL]`

- **Trilha Dinâmica em Camadas (OGG/WebAudio):**
  - *Base Urbana Diurna:* violão de nylon + cavaquinho leve e baixo elétrico suave em compasso brasileiro discreto (não cansa após horas de jogo!).
  - *Camada de Ritmo:* quando o **Ritmo da Microárea** passa de `x1.75`, entra pandeiro/ganzá sutil dando impulso sem virar música frenética.
  - *UBS / Manhã:* piano elétrico quente e ambiente calmo.
  - *Noite / Faculdade / Chuva:* violão solo intimista com som ambiente de grilos ou chuva em telhado.
  - *Crises / Surtos:* tema mais tenso com cordas graves e percussão contida.
- **Paisagem Sonora & SFX Táteis:** canto de bem-te-vi pela manhã, latido distante, sineta da padaria, zumbido de mosquito perto de foco, clique satisfatório do tablet, carimbo de ficha sincronizada e *ding* suave ao fechar um vínculo.

---

## 6. Estratégia Viável de Produção, Integração e QA de Assets por IA Agêntica `[REQUISITO FUNDAMENTAL]`

Geradores de imagem puros falham em jogos 2D porque produzem *mixels* (pixels de tamanhos diferentes), desalinhamento de frames de animação e cores fora da paleta. Para resolver isso com autonomia agêntica real, adotamos um **Pipeline Híbrido em 4 Camadas**:

```mermaid
flowchart LR
  Geracao["1. Geração / Paper-Doll Modular"] --> Norm["2. Normalização Python/Node (Grid + Paleta)"]
  Norm --> Val["3. Linter assets:validate + Contact Sheet"]
  Val --> Golden["4. Render no Jogo (Golden Scene) + Inspeção Multimodal"]
  Golden -->|Aprovado| Atlas["Texture Atlas Final"]
  Golden -->|Defeito| Geracao
```

1. **Separação por Tipo de Asset:**
   - **Personagens (Alex + 40+ NPCs):** construídos por **sistema modular *Paper-Doll*** (`corpo_base` + `tom_pele` + `cabelo` + `roupa` + `acessório`), mantendo exatamente os mesmos ciclos de animação de 4 direções (`idle`, `walk`, `interact`, `sit`). Isso garante **100% de consistência de frame e escala** com custo mínimo por novo morador!
   - **Tilesets, Prédios & Props:** gerados/editados em camadas base modulares (`16×16` autotiles + kits de fachada) ou refinados por pixel-art programática/assistida por imagem sobre templates de grade exata.
   - **Retratos `64×64` e Arte de UI:** gerados com referência visual fixa + máscara de proporção e reduzidos por algoritmo *pixel-aware* para a **Paleta Brasil Solar**.
2. **Normalizador Automatizado (`scripts/assets/normalize.py`):**
   - Força redimensionamento *nearest-neighbor* ao múltiplo exato de `16 px`.
   - Quantiza cada pixel para a cor mais próxima em `content/palette.json` (eliminando anti-aliasing borrado e transparências parciais acidentais, exceto em camadas de sombra/luz).
3. **Validador Estático (`npm run assets:validate`):**
   - Rejeita imagens com dimensões fora do grid, cores fora da paleta, frames faltando na spritesheet ou *seams* (costuras) visíveis em tiles repetíveis; gera automaticamente **Contact Sheets** com fundo quadriculado para inspeção rápida.
4. **Inspeção Visual Multimodal no Jogo Real:**
   - Nenhum asset é dado como pronto olhando o `.png` solto: o agente coloca o asset numa **Golden Scene**, executa o Playwright, captura o screenshot em `1280×720` e verifica a rubrica visual completa descrita em [`docs/09-desenvolvimento-agentico-e-qa.md`](./09-desenvolvimento-agentico-e-qa.md).

### Residência piloto da Rua das Acácias, 14

A fachada de Dona Nair combina duas águas de telha cerâmica, varanda recuada e portão aberto no eixo da porta. A cozinha acompanha a janela dos fundos. O ladrilho termina na passagem para o taco de madeira da sala. O quintal liga a área de serviço coberta ao jardim por um pátio de cimento com caimento para o ralo.

**Direção das imagens originais no ImageGen**

| Peça | Instrução artística |
| --- | --- |
| Fachada | Desenhar uma casa urbana brasileira voltada para a rua, com empena à direita, varanda mais baixa à esquerda, reboco ocre, venezianas verdes, ferragem e primavera. Projetar a sombra do beiral sobre a fachada. |
| Cozinha e sala | Abrir a janela de madeira sobre a pia, emoldurar o azulejo com cortinas claras e agrupar louças, chaleira, mesa com frutas e filtro de barro em torno dos usos da casa. Criar um nicho com sofá, manta de crochê e retratos de família. |
| Quarto e pisos | Encaixar a cama numa alcova com colcha floral, luminária e cabeceira. Usar ladrilho hidráulico sob a janela e tacos de madeira na sala. Manter a luz da janela em faixas curtas. |
| Quintal | Compor a parede dos fundos com telheiro, cobogós, varal e calha. Abrir o centro do pátio para a vistoria. Usar sombra de folhas, bordas curvas de tijolo, cacos cerâmicos, cesto de roupa e plantas nos cantos. |

As matrizes na resolução do jogo ficam em `assets/raw/acacias-14/`. O comando `npm run assets:build` recompõe os pisos e o atlas a partir delas. A montagem dos três mapas usa `python scripts/assets/build_maps.py`. O teste `tests/visual/acacias-14.spec.ts` percorre os dois portais nos dois sentidos e captura os três ambientes em `artifacts/acacias-14/`.

### Casas 18, 20 e 22 da Rua das Acácias

| Residência | Direção das peças originais no ImageGen | Montagem na escala do jogo |
| --- | --- | --- |
| Seu Antônio, 18 | Casa térrea de quatro águas, veneziana, varanda de telha, marcenaria de leitura e pérgola com maracujá. | O alpendre avança sobre a janela. A estante e a poltrona delimitam os cantos de leitura. O piso de tijolo dá lugar à terra nos canteiros das garrafas e do regador. |
| Camila, 20 | Sobrado azul de telhado assimétrico, varanda com floreira, ala baixa com cobogó, mobiliário infantil e área de serviço. | A entrada fica recuada sob a laje. A cama se encaixa no nicho com bandeirinhas. No pátio, a amarelinha de giz liga o espaço de brincar ao piso coberto da lavanderia. |
| Seu Valdir, 22 | Casa de tijolo com empena frontal, oficina aberta, cobertura de metal, caixa-d’água elevada, ferramentas e casinha de cachorro. | A cobertura da oficina se projeta à frente da casa. A cortina separa a cama da bancada. No quintal, a canaleta e as marcas de pneu conduzem ao espaço de trabalho. |

As matrizes em resolução nativa e as posições das peças ficam em `assets/raw/acacias-houses/`. O gerador `scripts/assets/acacias_houses.py` separa as paredes dos beirais, projeta sombras no piso e na parede de trás e monta cada trecho de muro no eixo do portão. Os objetos Tiled guardam a linha de apoio de cada volume. O topo de um telhado pode terminar vários pixels acima dessa linha.

O teste `tests/visual/acacias-houses.spec.ts` usa o mesmo horário, clima e enquadramento nas comparações. Também contorna a escrivaninha com o teclado e conclui os pontos de vistoria de cada quintal. As capturas ficam em `artifacts/acacias/`, por número da casa.
