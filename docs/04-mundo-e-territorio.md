# 04 — Design do Mundo, Território e Rotinas Vivas

> **Entregável coberto:** 5 (Design do mundo).

---

## 1. Identidade de Serra Clara `[SUGESTÃO CRIATIVA]`

O jogo se passa em **Serra Clara**, um município brasileiro de porte médio onde convivem a arquitetura de bairros periféricos antigos, conjuntos habitacionais, comércio de esquina, ladeiras de paralelepípedo e áreas arborizadas. O visual evita estereótipos empobrecidos ou cenários genéricos: há muros rebocados e de tijolinho à vista, telhados de barro e fibrocimento, calçadas com pedra portuguesa ou caco de cerâmica, ipês amarelos/roxos, mangueiras, fios de poste desenhados com leveza e fachadas coloridas cheias de vida.

---

## 2. Arquitetura Espacial Modular (Por que Zonas Interligadas)

Em vez de um único mapa gigante difícil de manter, versionar e preencher com densidade, o mundo segue o modelo de **Zonas Externas Modulares + Interiores/Quintais Instanciados** via Tiled (`.tmj`):

```mermaid
flowchart LR
  Kitnet["Kitnet do Alex (Interior)"] <--> JE["Jardim Esperança (Microárea 04)"]
  UBS["UBS Jardim Esperança (Hub)"] <--> JE
  Padaria["Padaria do Seu Zeca"] <--> JE
  Casas["Residências & Quintais"] <--> JE
  JE <--> Alto["Alto da Vista (Ladeiras & Vielas)"]
  JE <--> Av["Av. Brasilinha (Comércios & Faculdade)"]
  Av <--> Merc["Mercadinho / Farmácia / Lanchonete"]
  Av <--> Facul["Faculdade Noturna"]
  JE <--> Corrego["Vila do Córrego & Horta Comunitária"]
  Av <--> Flores["Conjunto Parque das Flores"]
```

**Vantagens técnicas e de design:**
- **Densidade sem vazio:** cada tela de exterior tem entre `48×36` e `80×56` tiles (`16×16`), permitindo detalhar cada muro, banco e árvore.
- **Autonomia para agentes de IA:** adicionar uma nova casa ou quarteirão cria novos `.tmj` sem gerar conflitos de merge em um mapa único.
- **Desempenho constante:** apenas a zona atual (mais preload leve das adjacentes) fica ativa em memória.

---

## 3. Os 6 Núcleos do Mundo `[REQUISITO FUNDAMENTAL + EXPANSÃO]`

### 3.1 Hub Central — UBS Jardim Esperança
- **Ambientes internos jogáveis:**
  - *Recepção e Sala de Espera:* cadeiras azuis/bege, mural de avisos que muda a cada evento/campanha, TV antiga exibindo senhas, Carla no balcão.
  - *Sala dos ACS:* mesa compartilhada de planejamento, mural magnético da Microárea 04, armário de insumos (protetor, larvicida, folhetos), tomada para carregar o tablet.
  - *Consultório da Enfermeira Lúcia:* mesa organizada, balança, quadros de acompanhamento onde ocorrem os repasses de fim de tarde.
  - *Sala de Vacina & Farmácia Básica:* geladeira térmica com termômetro digital visível, fila de retirada de receitas (onde o jogador vê na prática quando falta algum medicamento!).
  - *Copa & Quintal dos Fundos:* garrafa térmica de café sempre quente, mesa de almoço para fofocas saudáveis da equipe e estacionamento das bicicletas.

### 3.2 Jardim Esperança — Miolo da Microárea 04 (Ato I / Vertical Slice)
- **Layout:** 3 quadras arborizadas e altamente detalhadas (*Rua das Acácias*, *Travessa do Ipê* e *Rua São Bento*), ligadas à UBS e à **Praça das Mangueiras**.
- **Locais inclusos:**
  - **Kitnet do Alex:** apartamento pequeno no segundo andar de uma vila, com cama, fogão de duas bocas, escrivaninha da faculdade, janela para a rua e mochila pendurada na porta.
  - **Padaria do Seu Zeca:** esquina cheirando a pão francês de manhã, balcão de vidro, café coado e mural de recados do bairro.
  - **Praça das Mangueiras:** coreto, mesas de concreto com tabuleiro de dominó, bebedouro, bancos sob sombra densa e espaço central onde acontecem as ações coletivas (*Ritmo da Praça*).
  - **12+ Residências com Interiores e Quintais próprios:** arquitetura variada (casa de esquina com varanda, sobradinho, casa de fundos, quintal cimentado, quintal de terra batida com pé de acerola).

### 3.3 Alto da Vista / Ladeira da Pedreira (Ato II)
- **Identidade:** ruas inclinadas, escadarias de concreto pintadas pelos moradores, lajes com caixas d'água expostas, oficinas de garagem e vistas abertas da cidade.
- **Gameplay único:** subir escadarias e ladeiras gasta mais *Fôlego*; vielas estreitas criam atalhos táticos entre quadras, mas algumas perdem sinal 4G do tablet (valorizando a *Prancheta de Papel*).

### 3.4 Avenida Brasilinha & Corredor Comercial (Ato II / III)
- **Identidade:** avenida movimentada com faixas de pedestre, ponto de ônibus, comércio popular e iluminação noturna vibrante.
- **Locais inclusos:**
  - **Mercadinho São Jorge:** compra de alimentos/marmita rápida e petiscos para cães; dona do mercado conhece todas as mudanças de aluguel da região.
  - **Farmácia Popular / Drogaria:** compra de protetor solar extra, curativos, chá/remédio para resfriado leve e conversa técnica sobre falta de insumos.
  - **Lanchonete & Pastelaria do Bigode:** ponto noturno onde Bruno e colegas da UBS vão após turnos difíceis; recupera bastante *Ânimo*.
  - **Faculdade Noturna (Campus Serra Clara):** entrada, pátio e sala de aula onde Alex assiste aulas à noite, interage com Marina e realiza mini-desafios de estudo que dão bônus nos 4 pilares de competência.

### 3.5 Vila do Córrego & Horta Comunitária (Ato III)
- **Identidade:** parte baixa próxima a um córrego canalizado com pontes de madeira/concreto e áreas suscetíveis a alagamentos durante tempestades de verão/outono.
- **Transformação ambiental:** começa com um **terreno baldio cheio de entulho e focos de dengue**; conforme Alex articula moradores e participa de mutirões no Ato III/IV, o terreno evolui visualmente em 3 estágios até se tornar a **Horta Comunitária**, fornecendo verduras frescas, espaço de convivência e recuperação de Ânimo.

### 3.6 Conjunto Parque das Flores (Ato IV)
- **Identidade:** blocos residenciais populares de 3 a 4 andares com pátio interno, interfones, caixas de correio agrupadas e dinâmica de moradores que trabalham fora o dia inteiro.
- **Gameplay único:** exige aprender uso de interfone, leitura de correspondências/horários noturnos e articulação com síndica/lideranças comunitárias.

---

## 4. Mundo Vivo: Rotinas e Storytelling Ambiental

### 4.1 Grade de Circulação Diária dos Moradores
Cada NPC segue uma agenda declarada em JSON sensível a **Dia da Semana**, **Clima** e **Eventos Ativos**:
- **07h00–08h30:** fluxo na Padaria, ponto de ônibus, crianças saindo para escola, idosos varrendo calçada.
- **08h30–11h30:** comércio aberto, donas de casa/aposentados em casa ou na praça, trabalhadores fora.
- **11h30–13h30:** pico de movimento de almoço em casa e lanchonete; sol forte esvazia bancos descobertos da praça.
- **13h30–17h00:** idosos no dominó da sombra (quando não está chovendo), crianças voltando da escola, fluxo vespertino na UBS.
- **17h00–22h30:** retorno do trabalho, acendimento de luzes nas varandas, faculdade noturna, pastelaria cheia, famílias em casa (janela de visita noturna/emergencial quando aplicável).
- **Reação ao Clima:** ao iniciar chuva, NPCs em praças/calçadas caminham rapidamente para casa ou marquises, roupas somem dos varais e janelas fecham.

### 4.2 Regra Anti-Vazio & Densidade Ambiental
Nenhuma rua ou corredor pode ter grandes trechos mortos. Convenção para mapas no Tiled:
- **Regra dos 6 Tiles:** o jogador nunca deve caminhar mais de **6 tiles (96 px)** em uma rua sem encontrar pelo menos um elemento visual narrativo ou interativo (árvore com sombra, vaso, banco, placa, caixa de correio, gato no muro, pôster, poça ou prop brasileiro reconhecível).
- **Pistas visuais de estado:** casa com luz acesa e fumaça leve da panela = morador em casa; portão com cadeado externo = casa vazia; placa improvisada *"Vendo geladinho"* ou *"Conserto máquina"* = microeconomia local.

---

## 5. Contrato Padrão de Zonas no Tiled (`.tmj`)

*(Detalhes técnicos de schema em [`docs/08-arquitetura-tecnica.md`](./08-arquitetura-tecnica.md))*

1. **Tamanho padrão de camada:** tiles `16×16`; largura/altura de zonas entre `30×20` (interiores grandes) e `80×56` (bairros).
2. **Camadas obrigatórias (ordem inferior → superior):**
   - `ground_base` (asfalto, terra, calçada, piso)
   - `ground_detail` (meio-fio, rachaduras, faixas, tapetes, ralos)
   - `shadows_static` (sombras projetadas de muros/árvores estáticas)
   - `collisions` (camada lógica invisível ou propriedade `collides: true`)
   - `props_low` (bancos, vasos, lixeiras, pneus, caixas)
   - `entities_y_sort` (referência de profundidade onde Alex, NPCs, cães e árvores/muros médios fazem Y-sorting)
   - `overhead` (copas de árvores, telhados altos, toldos, fiação leve — sempre acima do jogador)
   - `lighting` (camada de objetos `light_source` e `shade_zone`)
   - `objects` (objetos lógicos: `spawn`, `portal`, `interactable`, `breeding_spot`, `dog_zone`, `npc_anchor`).
3. **Validação automatizada:** todo `portal` precisa declarar `targetMap` e `targetSpawn`; o linter de mapas em Vitest falha o build se algum portal apontar para destino inexistente.
