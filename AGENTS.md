# AGENTS.md — Guia Normativo para Agentes de Desenvolvimento do SUSventure

Este documento define as regras obrigatórias, a divisão de responsabilidades, os fluxos de validação e os antipadrões proibidos para qualquer agente de IA ou desenvolvedor humano trabalhando no repositório **SUSventure**.

---

## 1. Regras Inegociáveis do Projeto

1. **Diversão e Jogo Ativo Acima de Tudo**
   - SUSventure é um RPG 2D independente de exploração, gestão tática, observação e relações humanas — **não** um simulador burocrático, cartilha educativa ou propaganda institucional.
   - Nenhuma mecânica pode ser reduzida a "clicar próximo em texto" ou "questionário de múltipla escolha".
2. **Qualidade Visual Desde o Dia 1**
   - Protótipos de funcionalidade com blocos geométricos temporários são proibidos em branches integradas. Toda cena jogável deve seguir a escala (`16×16` base, personagens `16×32`, resolução virtual `480×270`), a **Paleta Brasil Solar** e as regras de composição de [`docs/07-direcao-artistica-e-assets.md`](./docs/07-direcao-artistica-e-assets.md).
3. **Separação Estrita de Camadas**
   - `src/core/` contém toda a simulação, regras de negócio, máquina de estados e lógica de progressão. **É estritamente proibido importar `phaser`, `window`, `document` ou qualquer API de DOM dentro de `src/core/`**.
   - `src/game/` adapta estado e eventos do `core` para renderização, áudio, física/colisão leve e input no Phaser 3.
   - `src/ui/` gerencia overlays em DOM pixel-styled (Tablet, Mochila, Diálogo, Menus) comunicando-se via contratos tipados com o `core`.
4. **Arquitetura Orientada a Dados (Data-Driven)**
   - Novos moradores, residências, bairros, diálogos, missões, itens, eventos e modificadores do Modo Arcade devem ser adicionados como arquivos JSON ou mapas Tiled (`.tmj`) em `content/`, validados por schemas Zod em `src/schemas/`.
   - Adicionar um novo morador com casa, rotina e diálogo não deve exigir alteração de código em `src/core/` ou `src/game/`.
5. **Determinismo na Simulação**
   - É proibido usar `Math.random()` ou `Date.now()` diretamente na lógica de `src/core/`. Todo sorteio usa `SeededRNG` e toda passagem temporal usa ticks simulados do `ClockSystem`. Isso garante testes reproduzíveis e replays exatos no Playwright.
6. **Idioma e Nomenclatura**
   - Todo texto voltado ao jogador (diálogos, HUD, menus, nomes de bairros, itens, conquistas) e toda documentação do projeto são escritos em **Português do Brasil (pt-BR)** natural, com acentuação correta.
   - Identificadores de código, tipos TypeScript, nomes de pastas, schemas, flags de eventos e IDs técnicos são escritos em **inglês ASCII** (`camelCase` para variáveis/funções, `PascalCase` para tipos/classes, `kebab-case` para nomes de arquivos e IDs de conteúdo como `npc-dona-nair`, `zone-jardim-esperanca`).
7. **Respeito aos Gates de Fase**
   - Nunca escale a produção massiva de bairros, NPCs ou capítulos antes que todos os critérios de conclusão da etapa anterior estejam verificados (ver [`docs/10-roadmap-backlog-e-riscos.md`](./docs/10-roadmap-backlog-e-riscos.md)).

---

## 2. Mapa de Consulta Obrigatória por Tipo de Tarefa

Antes de editar arquivos, leia os documentos correspondentes à sua frente de trabalho:

| Se você vai trabalhar em... | Leia obrigatoriamente |
| :--- | :--- |
| Qualquer tarefa inicial ou decisão de escopo | [`README.md`](./README.md), [`docs/01-visao-e-pilares.md`](./docs/01-visao-e-pilares.md), [`docs/10-roadmap-backlog-e-riscos.md`](./docs/10-roadmap-backlog-e-riscos.md) |
| Simulação diária, clima, mochila, atributos ou economia | [`docs/02-sistemas-e-ciclos.md`](./docs/02-sistemas-e-ciclos.md), [`docs/08-arquitetura-tecnica.md`](./docs/08-arquitetura-tecnica.md) |
| Minigames ou eventos interativos | [`docs/03-minigames-e-desafios.md`](./docs/03-minigames-e-desafios.md), [`docs/02-sistemas-e-ciclos.md`](./docs/02-sistemas-e-ciclos.md) |
| Mapas Tiled (`.tmj`), portais, rotinas ou novos bairros | [`docs/04-mundo-e-territorio.md`](./docs/04-mundo-e-territorio.md), [`docs/08-arquitetura-tecnica.md`](./docs/08-arquitetura-tecnica.md) |
| NPCs, diálogos, arcos narrativos, epidemias ou fofoca | [`docs/05-narrativa-e-personagens.md`](./docs/05-narrativa-e-personagens.md), [`docs/08-arquitetura-tecnica.md`](./docs/08-arquitetura-tecnica.md) |
| Modo Arcade, rankings ou modificadores de partida | [`docs/06-modos-historia-e-arcade.md`](./docs/06-modos-historia-e-arcade.md), [`docs/02-sistemas-e-ciclos.md`](./docs/02-sistemas-e-ciclos.md) |
| Sprites, tilesets, retratos, iluminação, shaders, HUD ou áudio | [`docs/07-direcao-artistica-e-assets.md`](./docs/07-direcao-artistica-e-assets.md), [`docs/09-desenvolvimento-agentico-e-qa.md`](./docs/09-desenvolvimento-agentico-e-qa.md) |
| Testes Vitest/Playwright, DebugBridge ou Golden Scenes | [`docs/09-desenvolvimento-agentico-e-qa.md`](./docs/09-desenvolvimento-agentico-e-qa.md), [`docs/08-arquitetura-tecnica.md`](./docs/08-arquitetura-tecnica.md) |

---

## 3. Papéis de Agentes e Responsabilidades

Em execuções multiagente ou especializadas, cada papel possui fronteiras claras de atuação:

### 3.1 Agente Arquiteto / Engine
- **Escopo principal:** `src/core/`, `src/schemas/`, `src/game/`, `src/ui/`, `src/dev/`.
- **Responsabilidades:** manter a pureza de `src/core/`, implementar sistemas genéricos orientados a dados, manter `SaveManager` com migrações compatíveis, garantir 60 FPS e expor comandos determinísticos no `DebugBridge`.
- **Não deve:** hardcodar textos narrativos em TypeScript ou embutir regras de um único NPC dentro do motor.

### 3.2 Agente de Conteúdo & Narrativa
- **Escopo principal:** `content/npcs/`, `content/households/`, `content/dialogues/`, `content/quests/`, `content/events/`, `content/items/`.
- **Responsabilidades:** criar moradores com contradições humanas reais, escrever diálogos curtos e expressivos em pt-BR, construir grafos de conversa compatíveis com o minigame *Sintonia do Papo*, configurar rotinas coerentes e validar 100% do conteúdo com Zod e linters referenciais.
- **Não deve:** escrever blocos longos de texto expositivo, moralizar ou criar personagens sem rotina/vínculo no território.

### 3.3 Agente de Arte Técnica & Mapas
- **Escopo principal:** `assets/raw/`, `assets/processed/`, `assets/atlases/`, `content/maps/`, `content/palette.json`, `scripts/assets/`.
- **Responsabilidades:** manter rigorosamente a **Paleta Brasil Solar**, o grid `16×16` e personagens `16×32`, compor NPCs via sistema *paper-doll* modular, montar mapas Tiled seguindo o `TiledMapContract` (densidade, camadas, luzes, sombras, portais) e rodar `assets:validate` após cada adição.
- **Não deve:** misturar densidades de pixel (*mixels*), usar `#000000` puro em contornos ou entregar mapas com corredores longos vazios.

### 3.4 Agente de QA, Playtest & Inspeção Visual
- **Escopo principal:** `tests/unit/`, `tests/content/`, `tests/e2e/`, `tests/visual/`.
- **Responsabilidades:** escrever e manter testes determinísticos de simulação, validar integridade cruzada entre JSONs e `.tmj`, rodar playtests autônomos no Playwright, capturar screenshots das **Golden Scenes** e realizar auditoria visual real apontando bugs com evidências.
- **Não deve:** aprovar mudanças com base apenas em "a página abriu sem crash" ou mascarar falhas afrouxando thresholds visuais sem registro.

### 3.5 Agente de Balanceamento & Design
- **Escopo principal:** `content/balance/`, simulações headless de 64 dias (`tests/sim/`).
- **Responsabilidades:** calibrar economia (salário × aluguel × faculdade), ritmo de stamina/insolação, curvas de recompensa do *Ritmo da Microárea*, dificuldade dos minigames e progressão do Modo Arcade usando execuções Monte Carlo em Vitest.

---

## 4. Convenções de Engenharia

### 4.1 Estrutura de Diretórios Planejada
*(Referência completa em [`docs/08-arquitetura-tecnica.md`](./docs/08-arquitetura-tecnica.md))*
- `src/core/` — Simulação pura TypeScript (zero Phaser/DOM).
- `src/schemas/` — Contratos Zod compartilhados entre build, runtime e testes.
- `src/game/` — Cenas Phaser, renderers, tilemap loader, iluminação, partículas e áudio.
- `src/ui/` — Interface DOM pixel-styled e HUD.
- `src/dev/` — `DebugBridge`, overlay de inspeção e replay de estado.
- `content/` — Dados do jogo (`palette.json`, `balance/`, `items/`, `npcs/`, `households/`, `dialogues/`, `quests/`, `events/`, `arcade/`, `maps/`).
- `assets/` — Fontes brutas, sprites normalizados, texture atlases, fontes pixel e áudios.
- `scripts/` — Automação de pipeline de assets, validação de conteúdo e geração de contact sheets.
- `tests/` — `unit/`, `content/`, `sim/`, `e2e/`, `visual/`.

### 4.2 Padrão de Commits
Use Conventional Commits com escopo explícito:
- `feat(core): ...`, `feat(game): ...`, `feat(ui): ...`, `feat(arcade): ...`
- `content(npc): ...`, `content(dialogue): ...`, `content(map): ...`, `content(event): ...`
- `art(tileset): ...`, `art(sprite): ...`, `art(lighting): ...`, `audio(sfx): ...`
- `test(unit): ...`, `test(e2e): ...`, `test(visual): ...`
- `fix(...): ...`, `refactor(...): ...`, `docs: ...`, `chore(...): ...`

### 4.3 Versionamento de Saves
- Todo arquivo de save possui `schemaVersion: number` inteiro no topo.
- Qualquer alteração em campos persistidos exige incremento de `schemaVersion`, criação de função pura de migração em `src/core/save/migrations/` e teste unitário garantindo que saves da versão anterior carregam sem perda de dados.

---

## 5. Fluxo Padrão de Execução & Definition of Done (DoD)

Toda tarefa executada por um agente só é considerada concluída quando cumprir todos os passos aplicáveis abaixo:

1. **Planejar e Consultar:** Ler os docs da tabela da Seção 2 e verificar se a tarefa pertence à fase ativa no backlog (`docs/10-roadmap-backlog-e-riscos.md`).
2. **Implementar de Forma Modular:** Manter funções coesas, tipagem estrita (`strict: true`, sem `any` injustificado) e dados externalizados em `content/`.
3. **Pipeline Estático & Simulação:**
   - `npm run typecheck` (TypeScript sem erros)
   - `npm run lint` (ESLint/Prettier limpos)
   - `npm run schemas:validate` (100% dos JSONs e referências Tiled válidos)
   - `npm run assets:validate` (quando houver mudança visual/áudio)
   - `npm run test:unit` (Vitest 100% verde)
4. **Execução Real & Playtest (Playwright):**
   - Rodar o fluxo E2E correspondente no navegador headless/real, verificando zero erros de console, zero exceções de página e alteração esperada de estado via `DebugBridge` + seletores `data-testid`.
5. **Auditoria Visual (quando houver impacto visual/UI/mapa):**
   - Capturar screenshot(s) da cena ou **Golden Scene** afetada.
   - Inspecionar visualmente a imagem contra o **Checklist Visual** de [`docs/07-direcao-artistica-e-assets.md`](./docs/07-direcao-artistica-e-assets.md) e [`docs/09-desenvolvimento-agentico-e-qa.md`](./docs/09-desenvolvimento-agentico-e-qa.md) (mixels, paleta, Y-sort, colisões/clipping, legibilidade pt-BR, iluminação e sobreposição de HUD).
6. **Sincronizar Documentação:** Se uma regra de schema, decisão arquitetural (ADR/DDR) ou passo do roadmap mudou, atualizar o documento correspondente no mesmo PR/commit.

---

## 6. Antipadrões Proibidos

- **God-Scene no Phaser:** colocar lógica de quests, cálculos de saúde ou diálogos dentro de `WorldScene.ts`.
- **Hardcoding de Conteúdo:** strings de diálogo, horários de NPCs ou tabelas de itens soltas dentro de `src/`.
- **Mixels e Placeholders Permanentes:** escalar sprites de resoluções diferentes ou usar retângulos coloridos fora de testes isolados em memória.
- **Quiz Disfarçado de Minigame:** criar minigames baseados apenas em ler parágrafo e clicar na alternativa correta.
- **Testes Vazios:** testes E2E que apenas verificam `expect(canvas).toBeVisible()` sem testar movimento, interação real, persistência e resultado visual.
- **Bypass de Validação:** desabilitar `strict`, usar `@ts-ignore`, pular schema Zod ou ignorar falhas de regressão visual.
- **Moralismo ou Propaganda:** escrever falas panfletárias, idealizar o serviço público sem suas falhas reais ou punir o jogador como "cartilha".
