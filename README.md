# 🏥 SUSventure

<div align="center">

![SUSventure Hero](artifacts/golden-scenes/GS-16-release-1080p.png)

**Um RPG 2D brasileiro em pixel art sobre cotidiano, território, perrengues de bairro e a vida de um Agente Comunitário de Saúde.**

[![Status do Projeto](https://img.shields.io/badge/Vers%C3%A3o-1.0.0%20%E2%80%94%20Lan%C3%A7amento%20Completo-10b981?style=for-the-badge&logo=checkmarx&logoColor=white)](#status-atual)
[![Stack](https://img.shields.io/badge/Stack-Phaser%203%20%7C%20TypeScript%20%7C%20Vite%20%7C%20Zod-3b82f6?style=for-the-badge&logo=typescript&logoColor=white)](#stack-tecnol%C3%B3gica)
[![Paleta](https://img.shields.io/badge/Arte-Paleta%20Brasil%20Solar%20(16%C3%9716)-f59e0b?style=for-the-badge&logo=artstation&logoColor=white)](#dire%C3%A7%C3%A3o-art%C3%ADstica--paleta-brasil-solar)
[![Workflow](https://img.shields.io/badge/Workflow-AI--First%20%2F%20Ag%C3%AAntico-8b5cf6?style=for-the-badge&logo=probot&logoColor=white)](./AGENTS.md)

[Visão Geral](#-vis%C3%A3o-geral) • [Galeria & Gameplay](#-galeria-de-telas--gameplay) • [Sistemas & Minigames](#-sistemas-vivos--minigames) • [Como Jogar](#-como-jogar--controles) • [Instalação](#-instala%C3%A7%C3%A3o-e-execu%C3%A7%C3%A3o) • [Arquitetura](#-arquitetura-t%C3%A9cnica) • [Documentação](#-mapa-da-documenta%C3%A7%C3%A3o)

---

</div>

## 📖 Visão Geral

Em **SUSventure**, você assume o papel de **Alex**, um jovem meio esquecido e bem-intencionado que, por uma confusão inacreditável de inscrição em concurso público, acaba sendo nomeado **Agente Comunitário de Saúde (ACS)** no município de **Serra Clara**.

Precisando desesperadamente do salário para pagar a faculdade noturna, a kitnet e não deixar as contas estourarem, Alex decide encarar o desafio. Ele logo descobre que a saúde pública de verdade acontece nos portões, quintais, copas com cafezinho coado, lajes e esquinas — onde cada morador guarda seus segredos, manias, teimosias e laços comunitários profundos.

### ✨ Pilares de Design
- 🚫 **Nem cartilha, nem propaganda, nem quiz:** SUSventure é um jogo autêntico, divertido, tático e humano. Zero questionários didáticos ou diálogos moralistas.
- 🎮 **Inspirações Marcantes:** Densidade sistêmica e humor ácido de *Graveyard Keeper*, o calor comunitário e rotinas de *Stardew Valley* e a iluminação atmosférica e detalhismo de pixel art de *Travellers Rest*.
- 🇧🇷 **Brasilidade Real e Afetuosa:** Portões de ferro fundido, vira-latas caramelo, filtro de barro, calçadas de pedra portuguesa, caixas d'água sem tampa, varais cheios e a clássica hospitalidade do cafezinho fresco.
- ⏱️ **Simulação Completa de 64 Dias:** 4 Estações climáticas (Primavera, Verão, Outono, Inverno) ao longo de 4 Atos narrativos, com 3 finais ramificados por escolhas reais e modo pós-jogo livre.

---

## 📸 Galeria de Telas & Gameplay

O mundo de **Serra Clara** foi desenhado artesanalmente em grid de `16×16` (personagens `16×32`), renderizado em resolução virtual nativa de `480×270` com escala pixel-perfect, iluminação volumétrica dinâmica e sombras projetadas.

| 🌅 UBS Jardim Esperança (Manhã) | ☀️ Rua das Acácias (Verão) |
| :---: | :---: |
| ![UBS Jardim Esperança](artifacts/golden-scenes/GS-01-ubs-manha.png) | ![Rua das Acácias](artifacts/golden-scenes/GS-02-rua-acacias-sol.png) |
| *Reunião de alinhamento com a Enfermeira Lúcia, retirada de fichas e abastecimento da bolsa.* | *Vistorias domiciliares, diálogo com moradores e storytelling ambiental em cada fachada.* |

| 🌧️ Tarde de Chuva & Alagamentos | 🌙 Praça da Matriz à Noite |
| :---: | :---: |
| ![Chuva na Tarde](artifacts/golden-scenes/GS-03-chuva-tarde.png) | ![Praça à Noite](artifacts/golden-scenes/GS-04-praca-noite.png) |
| *Clima dinâmico com acúmulo de poças d'água, umidade e risco de focos de proliferação.* | *Iluminação suave de postes, feirinha noturna, descanso e socialização após o expediente.* |

| 💬 Sintonia do Papo | 🔍 Vistoria de Quintal |
| :---: | :---: |
| ![Sintonia do Papo](artifacts/golden-scenes/GS-05-sintonia-papo.png) | ![Vistoria de Quintal](artifacts/golden-scenes/GS-06-vistoria-quintal.png) |
| *Minigame social: ler reações, quebrar resistências e criar vínculos de confiança genuínos.* | *Mecânica tática de observação: tampar caixas, eliminar criadouros e limpar calhas.* |

| 📋 Detetive e-SUS | 🎒 Mochila Tática |
| :---: | :---: |
| ![Detetive e-SUS](artifacts/golden-scenes/GS-07-detetive-esus.png) | ![Mochila Tática](artifacts/golden-scenes/GS-07-mochila-tatica.png) |
| *Cruzamento de sintomas, histórico de visitas e prescrições para orientar cada família.* | *Gestão inteligente de inventário: garrafa de água, protetor solar, larvicida e petiscos.* |

---

## 🕹️ Sistemas Vivos & Minigames

### 1. Ciclo Diário e Sobrevivência Urbana
O dia a dia de Alex é uma corda bamba entre dever profissional e sobrevivência pessoal:
- **Energia (Stamina) & Hidratação:** Caminhar sob sol a pino acelera a insolação e desidratação. Use protetor solar, beba água e encontre sombras para não desmaiar em serviço.
- **Humor & Vínculo Territorial:** Conversas bem-sucedidas e metas batidas aumentam o moral; conflitos na comunidade e sobrecarga geram estresse.
- **Gestão Financeira:** Salário do mês, contas de água/luz da kitnet, boletos da faculdade noturna e compras na Padaria do Zeca ou Farmácia Central.

### 2. Os 6 Minigames Integrados
1. **Sintonia do Papo:** Minigame de conversação dialógica tática onde você equilibra escuta ativa, empatia e assertividade, descobrindo fofocas, segredos familiares e necessidades de saúde.
2. **Vistoria de Foco:** Inspeção minuciosa de quintais, ralos, lajes e plantas para eliminar criadouros do mosquito transmissor da Dengue antes que o índice de infestação exploda.
3. **Detetive e-SUS:** Investigação clínica territorial. Conecte pistas no prontuário eletrônico para identificar pacientes que abandonaram remédios de hipertensão ou crianças sem vacina.
4. **Ritmo da Microárea:** Planejamento geográfico de rotas. Percorra a microárea otimizando trajetos antes que o tempo de expediente se esgote.
5. **Mochila Tática:** Tetris de inventário onde o peso afeta a velocidade do Alex e a falta de insumos (como capas de chuva ou larvicidas) pode arruinar o dia.
6. **Plantão Turbo (Modo Arcade):** 4 submodos com rankings de pontuação, corridas contra o relógio e modificadores de partida frenéticos para jogar sessões rápidas!

### 3. Acessibilidade Total
- 🔤 **Fonte Limpa / Sans-Serif Alternativa:** Opção de alternar entre a tipografia pixel nativa e uma fonte lisa de alta legibilidade.
- 🎨 **Modo de Alto Contraste:** Destaque de interações, rotas transitáveis e contornos reforçados.
- ⚡ **Redução de Movimento:** Desativação de screenshake, relâmpagos estroboscópicos e balanço de câmera.
- 🎚️ **Mixagem de Áudio Independente:** Sliders de volume para Música, Efeitos Sonoros (SFX) e Sons de Ambiente.

---

## 🗺️ O Território de Serra Clara

Serra Clara é dividida em **6 núcleos vivos**, modelados via Tiled (`.tmj`) com mais de 30 portais e rotinas dinâmicas de NPCs:
1. **Centro & UBS Jardim Esperança:** Recepção, consultórios, sala de vacina, farmácia e o coração do serviço de saúde.
2. **Rua das Acácias:** Residências com quintais profundos, moradores idosos, oficinas de fundo de quintal e hortas comunitárias.
3. **Praça da Matriz & Comércio:** Coreto, padaria, feira de rua, mercadinho e ponto de encontro dos jovens à noite.
4. **Alto da Vista:** Encosta íngreme com residências populares, vistas deslumbrantes e desafios de acesso à água.
5. **Avenida Brasilinha:** Corredor comercial pulsante, tráfego, borracharias e oficinas mecânicas.
6. **Vila Córrego das Flores:** Área vulnerável com saneamento precário, necessitando de atenção redobrada e ação comunitária.

---

## 🎮 Como Jogar & Controles

Na tela inicial, escolha **História** para começar ou continuar o expediente, ou **Arcade** para abrir o Plantão Turbo. Durante a exploração, **Esc** abre a pausa com a faculdade, o caderno, o som e as configurações. No Tablet, use **Tab** e **Shift + Tab** para percorrer abas, moradores e ações, **Enter** para confirmar e **Esc** para voltar ao mapa.

| Ação | Teclado & Mouse | Gamepad |
| :--- | :--- | :--- |
| **Mover Alex** | `W`, `A`, `S`, `D` ou Setas | Direcional Analógico / D-Pad |
| **Interagir / Falar / Confirmar** | `E` ou `Espaço` / Clique Esquerdo | Botão Sul (`A` / `Cross`) |
| **Abrir Mochila Tática** | `I` ou `B` | Botão Oeste (`X` / `Square`) |
| **Abrir Tablet e-SUS / Prontuário** | `TAB` ou `T` | Botão Leste (`B` / `Circle`) |
| **Abrir Caderno de Conquistas** | `C` ou `N` | Botão Norte (`Y` / `Triangle`) |
| **Correr (gasta Estamina)** | `Shift` (Segurar) | Gatilho Direito (`RT` / `R2`) |
| **Menu / Opções / Pausa** | `ESC` | `Start` / `Options` |

---

## 🛠️ Instalação e Execução

### Pré-requisitos
- [Node.js](https://nodejs.org/) versão 18.x ou superior
- [npm](https://www.npmjs.com/) (geralmente instalado com o Node)
- [Python 3.10+](https://www.python.org/) *(apenas para rodar os scripts de validação de assets e paleta)*

### 1. Clonar o Repositório
```bash
git clone https://github.com/danzsx/SUSVenture.git
cd SUSVenture
```

### 2. Instalar Dependências
```bash
npm install
```

### 3. Rodar em Modo de Desenvolvimento
```bash
npm run dev
```
O jogo estará rodando imediatamente em: **`http://localhost:5173`**

### 4. Compilar para Produção
```bash
npm run build
npm run preview
```

---

## 🧪 Suíte de Testes e Validação Contínua

O SUSventure possui uma infraestrutura rígida de testes estáticos, unitários, de integridade de dados e inspeção visual:

```bash
# Executa todos os testes estáticos e validadores de dados/assets:
npm run validate

# Executa testes unitários de regras puras e simulação de Monte Carlo de 64 dias (Vitest):
npm run test:unit

# Executa testes ponta a ponta (E2E) com Playwright:
npm run test:e2e

# Executa a auditoria visual comparativa das Golden Scenes:
npm run test:visual
```

---

## 🏗️ Arquitetura Técnica

O projeto é estruturado em três camadas com **fronteiras estritas e inegociáveis** (veja [`AGENTS.md`](./AGENTS.md)):

```
SUSventure/
├── src/
│   ├── core/              # Simulação pura em TypeScript (Zero dependências de Phaser ou DOM)
│   │   ├── ClockSystem.ts # Relógio determinístico baseado em ticks
│   │   ├── SeededRNG.ts   # Semente pseudo-aleatória reproduzível
│   │   ├── GameState.ts   # Estado central do jogador, território e missões
│   │   ├── EventBus.ts    # Comunicação desacoplada por eventos tipados
│   │   └── save/          # SaveManager com versionamento e migrações (v1 -> v7)
│   ├── schemas/           # Schemas Zod que blindam todos os JSONs em tempo de compilação
│   ├── game/              # Motor Phaser 3: Cenas, Tilemaps, Shaders, Iluminação e Áudio
│   ├── ui/                # HUD pixel-styled e overlays desacoplados via contratos de eventos
│   └── dev/               # DebugBridge e ferramentas de teste automatizado
├── content/               # Dados do jogo orientados a dados (Data-Driven)
│   ├── palette.json       # Paleta Brasil Solar (109 cores aprovadas)
│   ├── maps/              # Mapas Tiled (.tmj e .tsx)
│   ├── npcs/              # Fichas de moradores, rotinas e traços
│   ├── dialogues/         # Grafos de conversa e nós do Sintonia do Papo
│   ├── quests/            # Missões de campanha e pós-jogo
│   ├── items/             # Itens e equipamentos
│   └── arcade/            # Modificadores e rankings do Modo Arcade
├── assets/                # Imagens brutas, texturas, spritesheets e áudios
└── tests/                 # Testes unitários (Vitest), Monte Carlo e E2E (Playwright)
```

---

## 🎨 Direção Artística & Paleta Brasil Solar

SUSventure utiliza a **Paleta Brasil Solar**, com 109 cores selecionadas para refletir a luz tropical, tijolos cerâmicos expostos, vegetação de cerrado e alvenaria colorida de bairros suburbanos brasileiros:
- **Zero `#000000` Puro:** Todas as sombras e contornos utilizam tons azulados, arroxeados ou café profundos para garantir saturação e calor.
- **Zero Mixels:** Proporção estrita de pixels em toda a renderização (elementos nunca são escalados de forma desproporcional à grade `16×16`).
- **Paper-Doll Modular:** Sistema de camadas modulares de sprites para compor Alex e os 18 NPCs sem distorção estética.

---

## 📚 Mapa da Documentação

Para aprofundamento nos detalhes de game design, mecânicas, narrativa e arquitetura, consulte a documentação oficial:

| Documento | Foco |
| :--- | :--- |
| 🛡️ [`AGENTS.md`](./AGENTS.md) | **Guia Normativo Obrigatório:** Regras inegociáveis, convenções de código e Definition of Done. |
| 🎯 [`docs/01-visao-e-pilares.md`](./docs/01-visao-e-pilares.md) | Visão do produto, pilares conceituais e matriz de requisitos. |
| ⚙️ [`docs/02-sistemas-e-ciclos.md`](./docs/02-sistemas-e-ciclos.md) | Ciclos diários, estações, economia, sobrevivência e rotinas. |
| 🎯 [`docs/03-minigames-e-desafios.md`](./docs/03-minigames-e-desafios.md) | Mecânica detalhada dos 6 minigames e curvas de dificuldade. |
| 🗺️ [`docs/04-mundo-e-territorio.md`](./docs/04-mundo-e-territorio.md) | Guia dos 6 bairros, contratos Tiled e storytelling de ambiente. |
| 👥 [`docs/05-narrativa-e-personagens.md`](./docs/05-narrativa-e-personagens.md) | Arco narrativo dos 4 Atos, elenco de 18 NPCs e epidemias. |
| ⚡ [`docs/06-modos-historia-e-arcade.md`](./docs/06-modos-historia-e-arcade.md) | Modo História vs. Plantão Turbo (Arcade) e rankings. |
| 🎨 [`docs/07-direcao-artistica-e-assets.md`](./docs/07-direcao-artistica-e-assets.md) | Bíblia de arte, Paleta Brasil Solar e pipeline de assets. |
| 💻 [`docs/08-arquitetura-tecnica.md`](./docs/08-arquitetura-tecnica.md) | Camadas do software, schemas Zod, persistência e performance. |
| 🤖 [`docs/09-desenvolvimento-agentico-e-qa.md`](./docs/09-desenvolvimento-agentico-e-qa.md) | Pirâmide de testes, Golden Scenes, DebugBridge e CI. |
| 🚀 [`docs/10-roadmap-backlog-e-riscos.md`](./docs/10-roadmap-backlog-e-riscos.md) | Histórico de desenvolvimento, marcos concluídos e backlog. |

---

## 📄 Licença & Reconhecimentos

Desenvolvido com carinho para celebrar a vida cotidiana, as comunidades brasileiras e o trabalho humano e incansável dos Agentes Comunitários de Saúde de todo o Brasil.

Distribuído sob a licença MIT. Consulte o arquivo `LICENSE` para mais informações.
