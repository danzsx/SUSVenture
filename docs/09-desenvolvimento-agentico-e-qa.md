# 09 — Estratégia de Desenvolvimento Agêntico, Testes e Inspeção Visual

> **Entregáveis cobertos:** 13 (Estratégia de desenvolvimento agêntico) e 14 (Estratégia de testes e validação visual).

---

## 1. Ciclo Fechado de Autonomia Agêntica ("Build → Validate → Play → See → Fix") `[REQUISITO FUNDAMENTAL]`

**SUSventure** foi projetado para que agentes de IA possam implementar recursos, executar o jogo real no navegador, **jogar** roteiros determinísticos, **enxergar** o resultado em screenshots e corrigir bugs sem depender de intervenção manual constante:

```mermaid
flowchart LR
  Edit["1. Edição (src/ ou content/)"] --> Static["2. Static Gate (tsc + lint + Zod + assets:validate)"]
  Static --> Unit["3. Vitest (Unitários + Simulação Headless)"]
  Unit --> Play["4. Playwright (Boot + Fluxo E2E via DebugBridge & Inputs)"]
  Play --> See["5. Captura & Diff de Golden Scenes + Auditoria Visual"]
  See -->|Falha Lógica ou Visual| Edit
  See -->|100% Aprovado| Done["6. Pronto para Merge"]
```

---

## 2. Pirâmide de Testes Automatizados

### Camada 1 — Validação Estática e Integridade de Conteúdo (`npm run validate`)
Executada antes de qualquer teste pesado (duração alvo `< 5s`):
- `tsc --noEmit` (`strict: true`, zero erros de tipo).
- **Validação Zod de 100% de `content/`:** itens, NPCs, residências, diálogos, quests, eventos, modificadores Arcade e `palette.json`.
- **Linter Referencial Cruzado (`tests/content/`):**
  - Todo `targetMap` + `targetSpawn` de todo portal `.tmj` existe no destino.
  - Todo `householdId`, `portraitKey` e `targetNpcId` referenciado em NPCs/quests existe.
  - Nenhum grafo de diálogo tem nó inalcançável, `nextNodeId` quebrado ou loop infinito sem saída.
  - Todo mapa exterior cumpre o `TiledMapContract` (camadas obrigatórias presentes e sem tiles fora de bounds).
- **`assets:validate`:** verifica grid `16×16` / `16×32`, conformidade com a **Paleta Brasil Solar** e integridade de atlases.

### Camada 2 — Testes Unitários e Simulação Headless (`Vitest`)
Como `src/core/` é 100% livre de Phaser e DOM, centenas de casos rodam em `< 3s`:
- **Testes unitários por sistema:** encaixe/rotação/peso da Mochila, cálculo térmico/hidratação sob sol vs. sombra, rotinas de NPC por horário e chuva, máquina de estados dos 6 minigames, propagação da rede de fofoca, cálculo de score/ranks Arcade e migração de versões de save.
- **Simulação Monte Carlo de Campanha (`tests/sim/`):** executa **64 dias completos em modo headless** com perfis simulados de jogador (*Iniciante Errático*, *Médio*, *Otimizador*) para comprovar matematicamente:
  1. Economia nunca gera dívida impagável ou soft-lock de faculdade/aluguel.
  2. É possível passar no estágio probatório sem precisar jogar perfeitamente.
  3. Eventos de epidemia/chuva não travam sequências obrigatórias de missões.

### Camada 3 — Playtests End-to-End no Jogo Real (`Playwright`)
O Playwright inicia o servidor Vite e joga o build real com teclado/mouse reais:
- **Smoke Test:** boot sem erros de `console.error`, `pageerror` ou falhas de carregamento de assets; entrada no Menu Principal, início de Novo Jogo e abertura do Modo Arcade.
- **Playtest de Expediente Completo Determinístico:**
  1. Fixa seed e clima via `DebugBridge`.
  2. Acorda na Kitnet → sai para a rua → entra na UBS → toma café, passa protetor e monta a Mochila na UI DOM.
  3. Caminha até 2 casas da Rua das Acácias → joga *Vistoria de Quintal* e *Sintonia do Papo* → registra ficha no Tablet.
  4. Retorna à UBS antes das 16h45 → sincroniza tablet → conversa com Lúcia → dorme na Kitnet → salva, recarrega a página e valida que o save restaurado preserva dia, dinheiro, vínculos e flags.
- **Playtest do Modo Arcade:** inicia uma run de *Expediente Relâmpago*, acumula combo, fecha o expediente e verifica gravação do recorde.

### Camada 4 — Validação e Regressão Visual por Screenshots ("Golden Scenes")
Para garantir a qualidade visual definida em [`docs/07-direcao-artistica-e-assets.md`](./07-direcao-artistica-e-assets.md), mantemos **8 Golden Scenes** determinísticas (seed, hora, clima e posição exata travados via `DebugBridge`), capturadas em `1280×720` (e amostragem em `1920×1080`):

| ID | Golden Scene | O que Valida Visualmente |
| :--- | :--- | :--- |
| `GS-01` | **UBS Jardim Esperança (08h15)** | Interior detalhado, café, mural, colegas, iluminação fluorescente suave e HUD base |
| `GS-02` | **Rua das Acácias — Sol do Meio-Dia (12h00)** | Tileset urbano brasileiro, árvores com sombras (`shade_zone`), Y-sorting de Alex/NPC/cão e contraste sob sol |
| `GS-03` | **Jardim Esperança — Chuva da Tarde (15h30)** | Partículas de chuva, poças, tint atmosférico frio e NPCs abrigados |
| `GS-04` | **Praça das Mangueiras — Noite (20h30)** | Ciclo noturno azul-profundo, halos aditivos quentes de postes/janelas sem perder legibilidade |
| `GS-05` | **Interior Residência + Diálogo (`Sintonia do Papo`)** | Composição de casa brasileira, retrato `64×64` expressivo, caixa de diálogo pt-BR sem cortes |
| `GS-06` | **Vistoria de Quintal (`Caça ao Foco`)** | Pistas visuais de água parada, props de quintal e prompts contextuais no mundo |
| `GS-07` | **Overlay Mochila Tática & Tablet e-SUS** | Grid de itens, ícones nítidos, tipografia pt-BR acentuada e zero sobreposição com HUD |
| `GS-08` | **Resumo do Dia / Tela Final Arcade** | Hierarquia visual, medalhas, ranks e legibilidade numérica |

---

## 3. Rubrica de Inspeção Visual pelos Agentes

Ao revisar screenshots de Golden Scenes ou novas features, o agente avaliador deve checar **todos os 8 itens** antes de aprovar:
1. **Zero mixels ou borrado:** bordas de pixel nítidas (`pixelArt: true`), sem escala não-inteira distorcida ou sprite fora do grid `16×16`/`16×32`.
2. **Coerência da Paleta Brasil Solar:** nenhuma cor gritante artificial ou contorno `#000000` puro quebrando a harmonia.
3. **Y-Sorting correto:** Alex e NPCs passam corretamente *atrás* de copas/muros altos e *na frente* da base de árvores/cadeiras sem recorte estranho nos pés.
4. **Colisões e Clipping:** personagens não ficam presos nem atravessam mesas, cercas ou paredes.
5. **Contraste Figura-Fundo:** Alex, NPCs, cães e focos de mosquito destacam-se imediatamente sobre o chão.
6. **Iluminação e Sombras:** sombras direcionadas de forma coerente; noite legível; luzes sem estouro branco.
7. **Tipografia & UI pt-BR:** acentos (`ã`, `ç`, `é`, `ô`) íntegros, zero texto vazando de caixas, zero HUD cobrindo prompts importantes.
8. **Densidade & Brasilidade:** nenhuma área ampla vazia/genérica; sensação de bairro brasileiro vivo.

---

## 4. Ferramentas Internas de Desenvolvimento (`src/dev/`)

### 4.1 `DebugBridge` (`window.__SUSVENTURE_DEBUG__`)
Disponível **apenas** em builds `development` e `test` (removido por tree-shaking no build de produção):
- `setTime(day, minute)` / `setWeather(type)` / `setSeed(seed)`
- `teleport(zoneId, tileX, tileY)`
- `getStateSnapshot()` (retorna JSON completo do `GameState` para asserções do Playwright sem depender de OCR na tela)
- `setPlayerStats({ stamina, hydration, mood })` / `giveItem(itemId)`
- `triggerEvent(eventId)` / `startMinigame(minigameId, config)`
- `exportReplay()` / `loadSaveJson(json)`

### 4.2 Inspector Overlay (`F3` no Navegador)
Overlay técnico opcional desenhado apenas em dev:
- Grade de tiles `16×16` e coordenadas sob o cursor.
- Caixas de colisão, polígonos de `shade_zone`, anéis de percepção de cães e destino atual de cada NPC na tela.
- Contador de FPS, draw calls WebGL e flags ativas do dia.

---

## 5. Estratégia de Versionamento e Gates de Qualidade

- **Branching:** modelo *trunk-based* leve (`main` sempre verde e jogável; PRs curtos por item do backlog `SV-*`).
- **Gate Obrigatório de CI / Local antes de Merge:**
  1. `npm run validate` (typecheck + lint + Zod + referências `.tmj` + `assets:validate`)
  2. `npm run test:unit` (Vitest)
  3. `npm run test:e2e` (Playwright smoke + fluxo principal)
  4. `npm run test:visual` (comparação das Golden Scenes; qualquer alteração visual intencional exige atualização explícita da baseline acompanhada de justificativa no PR).
