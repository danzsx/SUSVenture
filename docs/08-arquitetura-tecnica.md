# 08 — Arquitetura Técnica, Dados, Schemas e Performance

> **Entregável coberto:** 12 (Arquitetura técnica).

---

## 1. Princípios Arquiteturais

1. **Simulação Pura Separada da Renderização:** toda regra do jogo vive em TypeScript puro (`src/core/`), testável em milissegundos no Vitest sem abrir navegador.
2. **Orientação a Dados com Validação Estrita:** todo conteúdo (moradores, casas, diálogos, missões, itens, eventos, modificadores Arcade e mapas `.tmj`) é validado por schemas **Zod** no build e nos testes.
3. **Simplicidade Pragmática:** sem frameworks pesados desnecessários nem over-engineering de ECS acadêmico; módulos de domínio claros e um `EventBus` tipado bastam e escalam com facilidade para agentes de IA.
4. **Determinismo Total:** `SeededRNG` + `ClockSystem` garantem reprodutibilidade exata de bugs, simulações Monte Carlo e playtests E2E.

---

## 2. Diagrama de Camadas e Fluxo de Dados

```mermaid
flowchart TD
  Content["content/ (JSONs + Tiled .tmj + palette.json)"] --> Schemas["src/schemas/ (Validação Zod)"]
  Schemas --> Core["src/core/ (Simulação Pura TS - Zero Phaser/DOM)"]
  Core <-->|Comandos & Eventos Tipados| Game["src/game/ (Phaser 3: Cenas, Tilemaps, Luz, Áudio)"]
  Core <-->|ViewModels & Ações| UI["src/ui/ (DOM Pixel-Styled: HUD, Tablet, Mochila, Diálogo)"]
  Core <-->|Inspeção & Seed/Time Control| Dev["src/dev/ (DebugBridge - Somente Dev/Test)"]
```

---

## 3. Estrutura de Pastas Planejada

```text
SUSventure/
├── AGENTS.md
├── README.md
├── docs/                       # Documentação de planejamento e arquitetura (01 a 10)
├── content/
│   ├── palette.json            # Paleta Brasil Solar (56 cores)
│   ├── balance/                # Parâmetros de economia, clima, stamina, ranks Arcade
│   ├── items/                  # Itens de mochila, equipamentos e insumos
│   ├── npcs/                   # Fichas de personagens, traços, rotinas e rede social
│   ├── households/             # Residências, perfis clínicos e slots de quintal
│   ├── dialogues/              # Grafos de conversa compatíveis com Sintonia do Papo
│   ├── quests/                 # Arcos principais, secundários e eventos da UBS
│   ├── events/                 # Epidemias, ondas de calor, campanhas e imprevistos
│   ├── arcade/                 # Mapas, modificadores e cartas de draft do Plantão Turbo
│   └── maps/                   # Arquivos Tiled (.tmj) e tilesets (.tsx)
├── assets/
│   ├── raw/                    # Fontes brutas, layers do paper-doll e áudios originais
│   ├── processed/              # Sprites e tiles normalizados na paleta e grid 16x16
│   ├── atlases/                # Texture atlases empacotados por região/tema
│   ├── fonts/                  # Fontes pixel com suporte pt-BR
│   └── audio/                  # Músicas em camadas e SFX
├── scripts/
│   ├── assets/                 # normalize.py/ts, paper-doll composer, validate-assets.ts
│   └── content/                # validate-content.ts (Zod + referências cruzadas Tiled)
├── src/
│   ├── schemas/                # Schemas Zod compartilhados
│   ├── core/                   # Núcleo headless (ZERO imports de phaser/DOM)
│   │   ├── state/              # GameState, SaveManager, migrations/
│   │   ├── time/               # ClockSystem, WeatherSystem
│   │   ├── player/             # BackpackSystem, StatsSystem, EconomySystem
│   │   ├── world/              # ScheduleSystem, HouseholdSystem, OutbreakSystem
│   │   ├── social/             # DialogueEngine, RelationshipSystem, GossipNetwork
│   │   ├── quests/             # QuestSystem, EventDirector
│   │   ├── minigames/          # Lógica pura dos 6 minigames
│   │   ├── arcade/             # ArcadeModeSystem, ScoreCalculator, DailySeed
│   │   └── utils/              # SeededRNG, TypedEventBus
│   ├── game/                   # Phaser 3
│   │   ├── scenes/             # BootScene, MapScene, MinigameOverlayScene
│   │   ├── map/                # TilemapLoader, PortalSystem, YSortSystem
│   │   ├── render/             # EntityRenderer, LightingWeatherPipeline, Particles
│   │   └── audio/              # AudioManager (trilha em camadas + SFX)
│   ├── ui/                     # Interfaces DOM pixel-styled (HUD, Tablet, Mochila, Diálogo)
│   ├── dev/                    # DebugBridge, InspectorOverlay, StateReplay
│   └── main.ts                 # Bootstrap da aplicação Vite
└── tests/
    ├── unit/                   # Testes unitários Vitest de src/core/ e migrations
    ├── content/                # Integridade de JSONs, grafos de diálogo e mapas .tmj
    ├── sim/                    # Simulações Monte Carlo de 64 dias (economia e soft-locks)
    ├── e2e/                    # Playtests completos via Playwright
    └── visual/                 # Golden Scenes e regressão por screenshots
```

---

## 4. Decisões Arquiteturais Registradas (ADRs)

### ADR-01 — Modelagem da Simulação (`src/core/`)
- **Alternativas:** *A) ECS completo (`bitECS`)* vs. ***B) Domínio Modular com Estado Imutável/Tipado + EventBus***.
- **Impactos:** ECS brilha com milhares de entidades homogêneas, mas gera alto boilerplate para 30–60 NPCs ricos com rotinas, diálogos e históricos familiares.
- **Recomendação:** **B (Domínio Modular + EventBus)** — mais legível para agentes de IA, debug trivial e serialização direta para saves.

### ADR-02 — Camada de UI Complexa (Tablet e-SUS, Mochila em Grade, Diálogos)
- **Alternativas:** *A) 100% Canvas no Phaser* vs. *B) React/Tailwind completo* vs. ***C) Híbrido: Phaser para mundo/prompts/HUD leve + Vanilla TS/CSS Pixel-Styled DOM para telas densas***.
- **Impactos:** Fazer drag-and-drop de mochila `6×4`, rolagem de prontuário e texto pt-BR acessível dentro do Canvas Phaser é lento e frágil; React completo adiciona peso e camada extra de estado sem necessidade.
- **Recomendação:** **C (Híbrido Phaser + Vanilla TS DOM Pixel-Styled)** — garante acentuação nítida, navegação por teclado/acessibilidade, zero dependência pesada e atributos `data-testid` estáveis para Playwright.

### ADR-03 — Sistema de Diálogos
- **Alternativas:** *A) Ink / Yarn Spinner* vs. ***B) Grafo JSON Tipado + Zod integrado a Sintonia do Papo***.
- **Impactos:** Ferramentas externas exigem compilador extra e dificultam validação cruzada direta com IDs de itens/quests/NPCs no TypeScript.
- **Recomendação:** **B (Grafo JSON + Zod)** — permite que um único comando `schemas:validate` garanta zero nós órfãos, zero flags inexistentes e suporte nativo às tags sociais de *Sintonia do Papo*.

### ADR-04 — Streaming de Mapas no Mundo
- **Alternativas:** *A) Mapa único gigante* vs. ***B) Zonas Modulares + Interiores Separados em Tiled (`.tmj`)***.
- **Impactos:** Mapa único degrada memória/carregamento e trava trabalho paralelo entre agentes.
- **Recomendação:** **B (Zonas Modulares)** — carregamento instantâneo, culling nativo e edição isolada por bairro.

### ADR-05 — Persistência e Evolução de Saves
- **Alternativas:** *A) JSON livre em `localStorage`* vs. ***B) Envelope Versionado (`schemaVersion`) + Migrações Puras Encadeadas + Export/Import JSON***.
- **Recomendação:** **B** — nenhum update de fase quebrará saves antigos; facilita também exportar o estado exato de um bug report durante testes do Playwright.

---

## 5. Contratos de Dados Conceituais (JSON + Zod)

### 5.1 Contrato de NPC (`content/npcs/*.json`)
```json
{
  "id": "npc-dona-nair",
  "name": "Dona Nair",
  "role": "resident",
  "householdId": "house-acacias-14",
  "appearance": {
    "body": "elder_f",
    "skinTone": "parda_02",
    "hair": "bun_gray",
    "outfit": "floral_dress_blue",
    "portraitKey": "portrait-dona-nair"
  },
  "personalityTraits": ["stubborn", "generous", "proud"],
  "initialTrust": 1,
  "initialAdherence": 25,
  "socialLinks": [
    { "targetNpcId": "npc-seu-antonio", "relation": "neighbor_friend", "weight": 0.2 },
    { "targetNpcId": "npc-seu-zeca", "relation": "customer", "weight": 0.15 }
  ],
  "schedule": [
    { "startMin": 420, "endMin": 510, "zoneId": "zone-jardim-esperanca", "anchor": "padaria_balcao", "weatherExclude": ["heavy_rain"] },
    { "startMin": 510, "endMin": 960, "zoneId": "int-house-acacias-14", "anchor": "cozinha" },
    { "startMin": 960, "endMin": 1140, "zoneId": "zone-praca-mangueiras", "anchor": "banco_sombra", "weatherExclude": ["rain", "heavy_rain"] }
  ]
}
```

### 5.2 Contrato de Residência (`content/households/*.json`)
```json
{
  "id": "house-acacias-14",
  "address": "Rua das Acácias, 14",
  "zoneId": "zone-jardim-esperanca",
  "interiorMapId": "int-house-acacias-14",
  "yardMapId": "yard-acacias-14",
  "residentIds": ["npc-dona-nair"],
  "clinicalFlags": ["hypertension_followup"],
  "hasDog": false,
  "yardBreedingSlots": [
    { "slotId": "vaso_samambaia", "defaultRisk": "low", "rainRisk": "high", "actionType": "flip" },
    { "slotId": "calha_fundos", "defaultRisk": "medium", "rainRisk": "critical", "actionType": "larvicide" }
  ]
}
```

### 5.3 Contrato de Nó de Diálogo (`content/dialogues/*.json`)
Suporta tanto falas narrativas quanto rodadas de *Sintonia do Papo*:
- Campos por nó: `id`, `speakerNpcId`, `emotion` (mapeia para expressão do retrato), `text` (pt-BR), `socialCue` (`neutral | vent | rambling | fake_news | resistance | clinical_hint`), `conditions[]` (flags, vínculo mínimo, clima, item na mochila), `choices[]` (cada escolha declara `requiredSocialMove`, `effects[]`, `nextNodeId`).

### 5.4 Contrato de Mapa Tiled (`.tmj`)
- Na UBS, a propriedade opcional `restoreFallbackSpawn` indica a entrada usada quando uma reforma do mapa deixa a posição salva dentro de uma colisão. Nas áreas livres, a carga preserva a posição dos pés de Alex.
- Camadas obrigatórias verificadas no boot/linter: `ground_base`, `ground_detail`, `collisions`, `props_low`, `entities_y_sort`, `overhead`, `objects`.
- Objetos tipados em `objects`:
  - `spawn`: `{ spawnId }`
  - `portal`: `{ targetMap, targetSpawn, transitionType: "door" | "edge" }`
  - `interactable`: `{ actionId, labelPtBr }`
  - `breeding_spot`: `{ slotId }`
  - `shade_zone`: polígono/retângulo com `coolingFactor`
  - `prop_ysort` usa a propriedade textual `frame` para selecionar uma peça do atlas `scenery`. O canto superior esquerdo do retângulo posiciona a imagem em pixels nativos. A borda inferior determina a ordem de desenho com Alex e os NPCs. A camada `collisions` continua definindo a passagem. Um mapa pode declarar tilesets adicionais para seus pisos.
  - `light_source`: `{ colorHex, radiusPx, activeFromMin, activeToMin }`

---

## 6. Desempenho em Mapas Extensos (Budgets Técnicos)

- **Alvo de Frame Rate:** **60 FPS estáveis** (`<= 16,6 ms/frame`) em navegador desktop padrão.
- **Memória:** `< 150 MB` de heap JS + texturas WebGL na zona ativa.
- **Estratégias:**
  - Culling automático de tiles fora da câmera `480×270`.
  - **Texture Atlases** agrupados (UI, Personagens Base, Jardim Esperança, Comércio/UBS) para minimizar *draw calls* no WebGL (`<= 30 draw calls` em cena típica).
  - **Object Pooling** para gotas de chuva, folhas de ipê, mosquitos e números flutuantes de feedback.
  - Carregamento sob demanda de mapas distantes ao trocar de núcleo regional, mantendo apenas a zona atual e buffers compartilhados em cache.

### Prioridade no Tablet de campo

O campo opcional `urgent` dos domicílios em `content/households/households.json` sinaliza uma pendência urgente na lista até a visita ser registrada. O texto de `priorityLabelPtBr` descreve o motivo da visita.
