# 10 — Roadmap Incremental, Backlog Priorizado, Critérios de Conclusão e Riscos

> **Entregáveis cobertos:** 15 (Roadmap de desenvolvimento), 16 (Backlog priorizado), 17 (Escopo da primeira experiência jogável), 18 (Critérios de conclusão) e 19 (Riscos técnicos, artísticos e de game design).

---

## 1. Estratégia de Desenvolvimento Incremental `[REQUISITO FUNDAMENTAL]`

A ordem de construção obedece a uma regra simples: **validar primeiro se o loop central é divertido e se a estética pixel art funciona na tela**, antes de produzir dezenas de horas de conteúdo e mapas extensos. Visual, áudio e usabilidade são construídos desde a Fase 1 — nunca deixados para "polir no final".

```mermaid
flowchart LR
  F0["Fase 0: Planejamento"] --> F1["Fase 1: Fundação Técnica & Artística"]
  F1 --> F2["Fase 2: Primeira Experiência Jogável"]
  F2 --> F3["Fase 3: Vertical Slice"]
  F3 --> F4["Fase 4: Sistemas & Arcade v1"]
  F4 --> F5["Fase 5: Alpha (Feature-Complete)"]
  F5 --> F6["Fase 6: Beta (Content-Complete 24h+)"]
  F6 --> F7["Fase 7: Polimento & Versão 1.0"]
```

---

## 2. Roadmap Detalhado em 8 Fases (Fases 0 a 7)

| Fase | Objetivo Principal | Dependências | Entregáveis-Chave | Critério de Saída (Gate) |
| :--- | :--- | :--- | :--- | :--- |
| **Fase 0 — Planejamento** | Alinhar visão, arquitetura, arte e roadmap | — | `README.md`, `AGENTS.md`, `docs/01` a `10` | Documentação completa sem conflitos e revisada |
| **Fase 1 — Fundação Técnica & Artística** | Subir esqueleto Vite+Phaser+TS+Zod+Vitest+Playwright e Art Bible viva | Fase 0 | `src/core/` base (`Clock`, `RNG`, `SaveManager`, `EventBus`), `palette.json`, compositor *paper-doll* v1, `assets:validate`, Recepção/Sala ACS da UBS + trecho da Rua das Acácias com Alex animado | `npm run validate`, `test:unit`, Playwright abre tela jogável com Alex andando, Y-sort e `GS-01` aprovada |
| **Fase 2 — Primeira Experiência Jogável** | Provar o loop diário completo e sua diversão antes de escalar | Fase 1 | Escopo fechado da Seção 3 abaixo: ciclo completo Manhã-UBS-Campo-UBS-Noite, Mochila `4×3`, Clima Sol/Chuva, 2 minigames (*Caça ao Foco* e *Sintonia do Papo* v1), 4 casas + 6 NPCs, Save/Load v1 | Um expediente completo jogável do despertar ao sono; E2E determinístico verde no Playwright; diversão validada antes de expandir mapas |
| **Fase 3 — Vertical Slice** | Atingir qualidade visual, sonora e de gameplay padrão 1.0 em recorte compacto | Fase 2 | 3 dias completos polidos, UBS inteira, Jardim Esperança completo + Padaria + Praça das Mangueiras, 10–12 moradores, 4 minigames polidos (*+ Detetive e-SUS* e *Mochila & Rota*), luz dia/noite, áudio/trilha base, retratos `64×64` | 100% das 8 Golden Scenes (`GS-01` a `GS-08`) aprovadas, zero placeholder visual, 60 FPS estáveis |
| **Fase 4 — Expansão de Sistemas & Arcade v1** | Completar os 6 minigames e validar o Modo Arcade como produto próprio | Fase 3 | *Percurso de Rua* completo + *Ritmo da Praça*, economia mensal (salário/aluguel/faculdade), rede *Rádio Peão*, **Modo Arcade v1** (*Expediente Relâmpago* + *Seed Diária* + Ranks `C→S+`) | Simulação headless de 16 dias sem quebra econômica; Modo Arcade jogável de ponta a ponta em E2E |
| **Fase 5 — Versão Alpha** | Alcançar estado **feature-complete** com os 2 primeiros Atos | Fase 4 | **Atos I e II** (~10–12h), Alto da Vista + Av. Brasilinha + Faculdade + Comércios, sistema de Grandes Eventos/Epidemias ativo, **Semana de Crise** e **Maratona de Mutirão** no Arcade | Todas as mecânicas centrais implementadas; 0 bugs bloqueantes; simulação de 32 dias aprovada |
| **Fase 6 — Versão Beta** | Alcançar estado **content-complete** (campanha 24h+ completa) | Fase 5 | **Atos III e IV** (Crise Sanitária Dengue/COVID-like, Vila do Córrego + Horta Comunitária evolutiva, Conjunto Parque das Flores), finais ramificados, *Caderno de Campo*, conquistas e balanceamento final | Meta de >= 24h de história validada; Monte Carlo 64 dias 100% livre de soft-lock; todo conteúdo validado |
| **Fase 7 — Polimento & Versão 1.0** | Otimização, acessibilidade total, refinamento sonoro/visual e lançamento | Fase 6 | Ajustes de acessibilidade completos, build de produção leve, remoção de debug flags em prod, auditoria visual final e QA completo | 0 bugs P0/P1 abertos, FPS >= 60, suíte completa (`validate + unit + e2e + visual`) 100% verde |

---

## 3. Escopo Fechado da Primeira Experiência Jogável (Fase 2 — Entregável 17)

Para validar o núcleo do jogo rapidamente **sem sacrificar estética**, a Fase 2 entrega um recorte fechado e completo de 1 dia jogável repetível:
- **Locais:** Kitnet do Alex, Sala dos ACS + Recepção da UBS Jardim Esperança, **Rua das Acácias** (1 quadra densa com sombra de mangueiras) e **4 Residências com interior e quintal próprio** (Dona Nair, Seu Antônio, Camila & Enzo, Seu Valdir).
- **Elenco ativo:** Alex + 6 NPCs com rotinas reais (Enfermeira Lúcia, Dona Tereza, Dona Nair, Seu Antônio, Seu Valdir + cachorro Brutus, Seu Zeca na esquina/frente da padaria).
- **Sistemas funcionais:** relógio diário (07h–23h30), Sol e Chuva com impacto em Hidratação/rotina, Mochila Tática `4×3`, Tablet e-SUS (sync na UBS), Protetor Solar, Fôlego e Ânimo, Save/Load v1.
- **Minigames funcionais:** *Vistoria de Quintal (Caça ao Foco)* v1 + *Sintonia do Papo* v1 + obstáculos básicos de *Percurso de Rua* (sombra + cachorro Brutus).
- **Pergunta que esta fase responde:** *"Acordar, arrumar a mochila na UBS, enfrentar o sol/cachorro na rua, fazer uma vistoria e sair no timing certo da conversa de um morador tagarela já é genuinamente divertido?"* — Só avançamos para o Vertical Slice quando a resposta for **sim**.

---

## 4. Critérios Objetivos de Conclusão por Marco (Entregável 18)

### 4.1 Critérios da Primeira Experiência Jogável (Fase 2)
- [ ] Loop completo jogável sem travamentos: Kitnet → UBS → Campo (2+ visitas) → UBS (Sync) → Kitnet (Dormir + Save/Load).
- [ ] Todos os sprites seguem a **Paleta Brasil Solar** (`assets:validate` 100% verde) e escala `16×16` / `16×32`.
- [ ] Pelo menos 1 playtest Playwright de expediente completo rodando de forma determinística.
- [ ] Zero erro de console e zero import de Phaser/DOM dentro de `src/core/`.

### 4.2 Critérios do Vertical Slice (Fase 3)
- [ ] 3 dias consecutivos com variação real de clima, eventos e evolução de estado das casas/vínculos.
- [ ] 100% das **8 Golden Scenes (`GS-01` a `GS-08`)** aprovadas na rubrica visual.
- [ ] Ciclo completo de iluminação (manhã, sol, pôr do sol, noite com halos de luz) + trilha sonora base + SFX essenciais ativos.
- [ ] 4 minigames polidos (*Caça ao Foco*, *Sintonia do Papo*, *Detetive do e-SUS*, *Mochila & Rota*) com curva clara de novato vs. mestre.
- [ ] Desempenho >= 60 FPS e `< 150 MB` RAM em navegador desktop.

### 4.3 Critérios da Versão Alpha (Fase 5 — Feature-Complete)
- [ ] 100% dos sistemas e dos **6 minigames** implementados e integrados.
- [ ] Atos I e II completos com economia mensal, faculdade noturna, rede *Rádio Peão* e grandes eventos funcionando.
- [ ] Modo Arcade com 3 submodos jogáveis (*Expediente Relâmpago*, *Semana de Crise*, *Plantão Caótico*), sistema de Ranks `C→S+` e recordes locais.
- [ ] Simulação Monte Carlo (`Vitest`) de 32 dias executada sem soft-locks nem falência inevitável.

### 4.4 Critérios da Versão Beta (Fase 6 — Content-Complete)
- [ ] Campanha completa (Prólogo + Atos I–IV = 64 dias) alcançando **>= 24 horas** estimadas de jogo ativo sem repetições vazias.
- [ ] Todos os 6 núcleos de Serra Clara implementados no Tiled e validados pelo linter referencial cruzado.
- [ ] Crise Sanitária do Ato III (Dengue + Síndrome Respiratória) e transformação completa da Horta Comunitária integradas e testadas.
- [ ] Todos os colecionáveis (*Caderno de Campo*), conquistas e finais ramificados implementados e verificados.

### 4.5 Critérios da Versão Completa (1.0 — Fase 7)
- [ ] Suíte completa (`validate` + `test:unit` + `test:sim` + `test:e2e` + `test:visual`) 100% verde em execução limpa.
- [ ] Zero bugs de severidade Crítica ou Alta conhecidos; migração de saves testada entre versões.
- [ ] Todos os perfis de dificuldade e opções de acessibilidade validados em gameplay real.
- [ ] Build de produção otimizada (sem `DebugBridge` no bundle final) validada em desktop e resoluções `1280×720` e `1920×1080`.

---

## 5. Backlog Priorizado (IDs Estáveis `SV-*`)

### P0 — Fundação & Primeira Experiência Jogável (Fases 1–2)
| ID | Categoria | Item | Dependência | Critério de Aceite Resumido |
| :--- | :--- | :--- | :--- | :--- |
| `SV-001` | `Core/Infra` | Setup Vite + TS strict + Phaser 3 + Zod + Vitest + Playwright + scripts CI | — | Build, typecheck e smoke test E2E rodando do zero |
| `SV-002` | `Core` | `SeededRNG`, `TypedEventBus`, `ClockSystem` (07h–23h30) e `WeatherSystem` | `SV-001` | 100% coberto em Vitest determinístico sem imports de Phaser |
| `SV-003` | `Core` | `GameState` + `SaveManager` com `schemaVersion` e migrations | `SV-002` | Salvar/carregar preserva estado completo em recarregamento de página |
| `SV-004` | `Art/Pipeline` | `content/palette.json` (56 cores), normalizador e `assets:validate` | `SV-001` | Rejeita mixels, dimensões erradas e cores fora da paleta |
| `SV-005` | `Art` | Compositor *Paper-Doll* `16×32` + animações de Alex (4 direções) | `SV-004` | Gera sprite sheet válida e aprovada em contact sheet |
| `SV-006` | `Art/Map` | Tilesets iniciais brasileiros + Kitnet + UBS parcial + Rua das Acácias (`.tmj`) | `SV-004` | Linter Tiled verde e regra anti-vazio respeitada |
| `SV-007` | `Game` | `MapScene`, `TilemapLoader`, `YSortSystem`, portais e câmera `480×270` | `SV-005`, `SV-006` | Transições suaves, Y-sort exato e `GS-01` aprovada |
| `SV-008` | `Dev/QA` | `DebugBridge` + Inspector Overlay (`F3`) + pipeline Playwright screenshots | `SV-007` | Playwright captura screenshot determinístico via seed/hora |
| `SV-009` | `Core/UI` | Mochila Tática `4×3` (DOM pixel-styled), Protetor, Fôlego, Hidratação e Ânimo | `SV-003` | Encaixe/rotação de itens e impacto real de peso no deslocamento |
| `SV-010` | `Core/Content` | Sistema de Rotinas + 4 Casas + 6 NPCs iniciais + Tablet sync UBS | `SV-007`, `SV-009` | NPCs mudam de lugar por hora/clima; ficha sincroniza na UBS |
| `SV-011` | `Minigame` | *Caça ao Foco* v1 + *Sintonia do Papo* v1 + Brutus/Sombra na rua | `SV-010` | Ambos minigames jogáveis de ponta a ponta com fail-forward |
| `SV-012` | `QA` | Playtest E2E completo de 1 expediente jogável (Fase 2 Gate) | `SV-011` | Fluxo manhã→campo→UBS→noite→save verde no Playwright |

### P1 — Vertical Slice (Fase 3)
| ID | Categoria | Item | Dependência | Critério de Aceite Resumido |
| :--- | :--- | :--- | :--- | :--- |
| `SV-013` | `Art/Game` | Ciclo dia/noite com LUT solar + halos aditivos + partículas chuva/calor | `SV-007` | `GS-02`, `GS-03` e `GS-04` aprovadas na rubrica visual |
| `SV-014` | `Art/UI` | Retratos `64×64` (4–6 expressões) para elenco inicial + UI *Sintonia do Papo* | `SV-011` | `GS-05` aprovada sem quebra de fonte pt-BR |
| `SV-015` | `Map/Content` | UBS completa + Jardim Esperança (3 quadras, 12 casas, Padaria, Praça) | `SV-010` | 10–12 moradores ativos com rotinas e portais validados |
| `SV-016` | `Minigame` | *Detetive do e-SUS* + *Planejamento Matinal (Mochila & Rota)* | `SV-009`, `SV-015` | Contradições em prontuário e bônus de rota funcionando |
| `SV-017` | `Audio` | `AudioManager` com trilha em camadas (base + percussão Ritmo) e SFX táteis | `SV-013` | Música reage ao combo *Ritmo da Microárea* e ao horário |
| `SV-018` | `QA` | Suíte completa das 8 Golden Scenes + verificação 60 FPS | `SV-013`–`SV-017` | Todas as 8 baselines aprovadas e monitoradas em CI |

### P2 — Sistemas Completos, Arcade & Alpha (Fases 4–5)
| ID | Categoria | Item | Dependência | Critério de Aceite Resumido |
| :--- | :--- | :--- | :--- | :--- |
| `SV-019` | `Core` | Economia mensal (salário/aluguel/faculdade), 4 Pilares de Atributo e equipamentos | `SV-016` | Simulação headless de 16 dias balanceada em Vitest |
| `SV-020` | `Core/Social` | Rede *Rádio Peão* (propagação de vínculo/boato) + eixo separado de Adesão | `SV-015` | Ações em uma casa afetam vizinhos conectados conforme peso |
| `SV-021` | `Minigame` | *Ritmo da Praça* (Ações Coletivas) + *Percurso de Rua* completo (ladeira/poça/4G) | `SV-015` | Campanha na Praça jogável com fila, prioridades e tumulto |
| `SV-022` | `Arcade` | *Plantão Turbo* v1 (`Expediente Relâmpago`, `Seed Diária`, `Semana de Crise`, Ranks) | `SV-019`, `SV-021` | Draft entre dias, multiplicador e ranking local testados em E2E |
| `SV-023` | `Map/Content` | Alto da Vista + Av. Brasilinha (Mercadinho, Farmácia, Lanchonete, Faculdade) | `SV-015` | Portais, aulas noturnas e lojas funcionais |
| `SV-024` | `Core/Content` | `OutbreakSystem` (Grandes Eventos, Dengue, Fake News, Escassez) + Atos I e II | `SV-020`, `SV-023` | Alpha Gate: 10–12h de conteúdo e simulação 32 dias verde |

### P3 — Beta, Polimento & 1.0 (Fases 6–7)
| ID | Categoria | Item | Dependência | Critério de Aceite Resumido |
| :--- | :--- | :--- | :--- | :--- |
| `SV-025` | `Map/Content` | Vila do Córrego + Horta Comunitária (3 estágios visuais) + Parque das Flores | `SV-024` | Evolução visual da horta ligada ao progresso de mutirões |
| `SV-026` | `Content` | Atos III e IV (Crise Respiratória/Dengue combinada, finais ramificados, pós-jogo) | `SV-024`, `SV-025` | Campanha total >= 24h sem filler validada |
| `SV-027` | `Arcade/Content` | Submodo *Maratona de Mutirão* + desbloqueios cruzados + cosméticos | `SV-022`, `SV-026` | Todos os 4 submodos Arcade completos e salvos |
| `SV-028` | `Core/UI` | *Caderno de Campo* (receitas, causos, polaroids), conquistas e acessibilidade | `SV-026` | 3 modos de dificuldade + toggles testados em Playwright |
| `SV-029` | `QA/Perf` | Monte Carlo 64 dias, profiling WebGL/memória, polish final e build 1.0 | `SV-025`–`SV-028` | Todos os critérios da Versão 1.0 cumpridos |

---

## 6. Matriz de Riscos Técnicos, Artísticos e de Game Design (Entregável 19)

| ID | Categoria | Risco | Prob. | Impacto | Sinal Precoce de Alerta | Mitigação Concreta |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `R-01` | **Game Design** | Loop diário virar "trabalho repetitivo" após 5–8 horas | Alta | Crítico | Playtesters pularem vistorias ou sentirem dias iguais | Matriz combinatória de 5 camadas, evolução estrutural dos Atos, regra "Nenhum Dia Igual" e automação de atritos antigos (Seção 6 de `01`) |
| `R-02` | **Narrativa** | Tom escorregar para cartilha educativa ou propaganda institucional | Média | Alto | Diálogos com explicações didáticas artificiais ou personagens sem defeitos | Guia "Faça/Nunca Faça", revisão narrativa em cada Ato, problemas estruturais sem solução mágica |
| `R-03` | **Arte / IA** | Inconsistência visual (*mixels*, estilos diferentes entre casas/NPCs gerados por IA) | Alta | Crítico | Sprites com pixels de tamanhos distintos ou cores fora da harmonia | Sistema *paper-doll* para NPCs, **Paleta Brasil Solar** fixa, normalizador automático + `assets:validate` + auditoria das Golden Scenes |
| `R-04` | **Escopo** | Meta de 24h+ gerar inflação de mapas vazios ou burnout de produção | Média | Crítico | Corredores extensos sem props ou missões genéricas de "fale com X" | Zonas modulares densas (regra dos 6 tiles), 64 dias condensados e expansão orientada a dados somente após aprovação do Vertical Slice |
| `R-05` | **Arquitetura** | Lógica de gameplay vazar para cenas do Phaser (`WorldScene` gigante) | Média | Alto | Dificuldade de testar regras no Vitest sem mockar canvas | Regra estrita zero-Phaser/DOM em `src/core/` verificada por regra de lint de imports |
| `R-06` | **Performance** | Queda de FPS em bairros densos com partículas, luzes e muitos NPCs | Média | Médio | Frame time > 16,6ms em `GS-03` (chuva) ou `GS-04` (noite) | Texture atlases agrupados, object pooling, culling nativo e simulação de NPCs fora da zona apenas em nível lógico |
| `R-07` | **QA / Visual** | Testes visuais quebrarem por micro-mudanças irrelevantes ou deixarem passar bugs reais | Média | Médio | Falsos positivos constantes em diffs de pixel ou aprovação com texto cortado | Golden Scenes determinísticas (seed/clima/hora travados) + rubrica multimodal de 8 pontos obrigatória |
| `R-08` | **Balanceamento** | Economia apertada causar soft-lock na faculdade/aluguel ou ficar trivial cedo | Média | Alto | Jogadores zerarem dinheiro no Dia 16 ou comprarem tudo no Dia 20 | Simulação Monte Carlo de 64 dias no Vitest antes de cada milestone + parcelamento sem derrota irreversível |
| `R-09` | **UI / Idioma** | Fonte pixel cortar ou quebrar acentuação pt-BR (`ã`, `ç`, `ô`) | Média | Alto | Caracteres faltantes em telas de diálogo ou Tablet | Verificação automática de glifos pt-BR no asset de fonte + UI DOM pixel-styled com opção de fonte limpa |
| `R-10` | **Gameplay** | Punições excessivas (sol, cães, broncas) tornarem o início frustrante | Média | Alto | Barra de Ânimo/Fôlego zerando antes do almoço no Ato I | Fail-forward em todos os minigames, avisos claros no mural/previsão e 3 perfis de dificuldade ajustáveis a qualquer hora |
| `R-11` | **Persistência** | Evolução rápida dos sistemas entre fases quebrar saves antigos | Alta | Médio | Erro de parsing Zod ao carregar save da versão anterior | Envelope com `schemaVersion` + testes obrigatórios de migração encadeada em `src/core/save/migrations/` |
| `R-12` | **Áudio/Escopo** | Trilha sonora repetitiva cansar durante jornadas longas de 24h | Média | Médio | Jogador mutar o áudio após 30 min | Arranjos leves de violão/cavaquinho, pausas naturais de paisagem sonora urbana e volume independente de música/ambiente/SFX |
