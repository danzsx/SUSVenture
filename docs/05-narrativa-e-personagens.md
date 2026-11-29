# 05 — Estrutura Narrativa, Personagens, Relacionamentos e Grandes Eventos

> **Entregáveis cobertos:** 6 (Estrutura narrativa) e 7 (Sistema de personagens e relacionamentos).

---

## 1. Tom Narrativo e Regras de Escrita `[REQUISITO FUNDAMENTAL]`

**SUSventure** equilibra humor brasileiro, comédia de cotidiano, situações absurdas, drama humano, crítica social contextualizada e calor afetivo.

### Guia Rápido para Agentes Roteiristas
- **FAÇA:**
  - Diálogos curtos, rítmicos e com oralidade natural brasileira (*"Ô meu filho, entra aí mas não repara a bagunça"*, *"O médico passou esse comprimidinho branco, mas o vizinho disse que chá de picão resolve melhor"*).
  - Personagens com **contradições reais**: um morador ranzinza que cuida de quatro gatos resgatados; uma influenciadora de zap que espalha boato mas organiza marmita pra família em aperto.
  - Retratar o **SUS com suas qualidades e gargalos reais**: filas de exame de meses, falta pontual de medicamento na farmácia básica, metas pressionando a equipe — ao lado de profissionais que salvam vidas com vínculo e atenção primária.
- **NUNCA FAÇA:**
  - Discurso educativo em tom de palestra (*"Lembre-se, Alex, a prevenção começa no quintal!"*).
  - Propaganda institucional ou vilões unidimensionais caricatos.
  - Moradores existindo apenas para "entregar quest ao protagonista": eles brigam entre si, trocam receitas, ficam doentes e seguem a vida mesmo quando Alex não está olhando.

---

## 2. Arco de Alex & Campanha Principal (Meta >= 24h) `[REQUISITO FUNDAMENTAL]`

A campanha é estruturada em **Prólogo + 4 Atos de 16 dias cada (64 dias / 4 Estações Brasileiras)**, projetada para **24 a 28 horas** de jogo ativo sem preenchimento artificial (`~5–7 horas por ato`, incluindo exploração, minigames, eventos comunitários e vida pessoal).

```mermaid
flowchart LR
  Prologo["Prólogo: O Concurso Errado (1h)"] --> Ato1["Ato I: Verão das Chuvas - Dias 1–16 (6h)"]
  Ato1 --> Ato2["Ato II: Outono Seco - Dias 17–32 (6h)"]
  Ato2 --> Ato3["Ato III: Inverno de Alerta - Crise Sanitária - Dias 33–48 (7h)"]
  Ato3 --> Ato4["Ato IV: Primavera dos Mutirões - Dias 49–64 (6h+)"]
  Ato4 --> PosJogo["Pós-Jogo Livre + Finais Ramificados"]
```

### Prólogo — *"O Concurso Errado"* (~1h)
- Alex, tentando se inscrever num concurso de auxiliar administrativo municipal para pagar a faculdade, confunde o código do edital na madrugada e passa para **ACS — Microárea 04**. Sem grana para desistir e pressionado pelo boleto do aluguel, aceita o cargo achando que "é só entregar panfleto e andar no bairro". Logo no primeiro dia perde o ônibus, derruba café no prontuário da Enfermeira Lúcia e conhece a rua na marra.

### Ato I — Verão das Chuvas (Dias 1–16) | *"Descobrindo Onde Pisa"* (~6h)
- **Foco de gameplay:** aprender rotas, montar mochila sob sol e pancadas de chuva de verão, conquistar entrada nas casas do **Jardim Esperança**, enfrentar cachorros e tagarelas.
- **Conflito dramático:** Alex tenta cumprir a meta numérica rápido e ignora um sinal sutil na casa da Dona Nair; na semana seguinte, ela vai parar na UPA por descompensação evitável. Alex toma bronca firme de Lúcia e percebe que cada ficha tem uma pessoa dentro.
- **Fechamento do Ato (Dia 16):** 1ª Avaliação do Estágio Probatório + tempestade forte que alaga parte da Vila do Córrego.

### Ato II — Outono Seco (Dias 17–32) | *"Entre a Meta e a Gente"* (~6h)
- **Foco de gameplay:** abertura do **Alto da Vista** e **Av. Brasilinha**; minigame *Detetive do e-SUS* ganha peso; circulação de **fake news** no grupo do bairro derruba adesão à vacinação infantil.
- **Conflito dramático:** falta medicamento de uso contínuo na farmácia básica por atraso de licitação, gerando revolta dos moradores direto no peito da equipe. Alex conhece seu primeiro **limite estrutural**: acompanha um caso crônico grave cuja cirurgia na rede especializada demora meses, enfrentando impotência real e desgaste de Ânimo — superado com apoio da veterana Dona Tereza e da amiga Marina na faculdade.

### Ato III — Inverno de Alerta / Crise Sanitária (Dias 33–48) | *"Linha de Frente"* (~7h)
- **Foco de gameplay:** **Grandes Eventos e Epidemias** em escala real de gameplay! Um surto severo de **Dengue** na Vila do Córrego coincide com uma **onda de síndrome respiratória aguda inspirada na experiência da COVID-19**.
- **Impactos no jogo:** estoque limitado de EPIs/máscaras/testes na UBS; equipe sobrecarregada; moradores com medo, luto ou negação; regras especiais de distanciamento em visitas a idosos; provas pesadas na faculdade noturna testando o equilíbrio pessoal de Alex.
- **Momento emocional-chave:** em vez de discurso heroico, a virada nasce quando moradores que Alex ajudou nos Atos I e II (incluindo Seu Valdir e Jéssica) organizam rede solidária de compras para idosos isolados e limpam o terreno da Vila do Córrego.

### Ato IV — Primavera dos Mutirões (Dias 49–64) | *"Colhendo Bairro"* (~6h+)
- **Foco de gameplay:** desbloqueio do **Conjunto Parque das Flores**; transformação final do terreno baldio na **Horta Comunitária**; grandes mutirões com *Ritmo da Praça* em nível avançado; encerramento dos arcos de todas as famílias principais.
- **Clímax & Finais Ramificados:** no Dia 64 acontece a **Avaliação Final do Estágio Probatório** e a **Feira de Saúde da Primavera**. O jogo avalia não apenas pontuação de produtividade, mas **Vínculo Comunitário, Saúde da Microárea, Coesão da Equipe UBS e Equilíbrio Pessoal de Alex**, gerando variações reais no epílogo e liberando o modo livre pós-campanha.

---

## 3. Grandes Eventos e Epidemias como Sistemas de Gameplay `[REQUISITO FUNDAMENTAL]`

| Evento | Quando Ocorre | Alteração de Regras / Gameplay | Impacto em NPCs, UBS e Atmosfera |
| :--- | :--- | :--- | :--- |
| **Surto / Epidemia de Dengue** | Picos no Ato I (local) e Ato III (geral) | Criadouros dobram após chuva; vistorias valem prioridade máxima; febre reduz disponibilidade de moradores no comércio | Faixas de alerta na rua, carros de som eventuais, fila maior na recepção da UBS |
| **Crise Respiratória (Inspiração COVID-19)** | Núcleo do Ato III | Máscara/álcool ocupam slots na Mochila Tática; visitas a idosos usam conversa no portão/distância; entregas de receitas em domicílio | Menos gente na Praça, aulas da faculdade com formato híbrido/tenso, exaustão e solidariedade realista da equipe |
| **Campanha Nacional de Vacinação** | Ato II e Ato IV | Convites em campo geram fila no evento *Ritmo da Praça*; metas de cobertura por faixa etária | Cartazes coloridos na UBS, presença de Zé Gotinha estilizado/mascote comunitário, resistência pontual por boatos |
| **Onda de Calor Extremo (39°C+)** | Dias aleatórios no Verão/Primavera | Dano solar 2× maior; sombra vira recurso vital; cães ficam letárgicos à tarde mas irritadiços ao meio-dia | Filtro visual quente vibrante, moradores na porta à noite, aumento de demanda de hidratação |
| **Enchente na Vila do Córrego** | Pós-tempestade severa (Ato I/III) | Ruas baixas interditadas ou com lama profunda; missão emergencial de mapeamento de famílias afetadas e água contaminada | Trilha melancólica, mobilização solidária na UBS e doações no Mercadinho |
| **Auditoria / Cobrança de Metas** | Fim de cada Ato | Silvio exige meta numérica alta; gera conflito direto entre atender rápido vs. escutar quem precisa | Tensão audível na copa da UBS; escolhas sobre como dividir o tempo do turno |

---

## 4. Elenco Principal e Rede Comunitária (`[SUGESTÃO CRIATIVA]` alinhada ao `[REQUISITO FUNDAMENTAL]`)

### 4.1 Equipe da UBS Jardim Esperança
1. **Enfermeira Lúcia (38):** supervisora técnica da equipe. Direta, exigente, organizada e exausta por tapar buracos da gestão. Cede rápido quando vê cuidado genuíno; detesta descaso maquiado de "produtividade".
2. **Dona Tereza (56):** ACS há 18 anos. Sabe o nome dos cachorros, das avós e das tretas de cada quarteirão. Humor ácido, generosidade enorme; sua saúde começa a cobrar o ritmo no Ato III, criando um arco comovente sobre passagem de bastão.
3. **Bruno (27):** técnico de enfermagem da sala de vacina. Brincalhão, viciado em pastel e futebol de quarta, é o primeiro amigo de Alex na UBS e ajuda a segurar o Ânimo nos dias pesados.
4. **Carla (31):** recepcionista que segura a porta de entrada da UBS sob pressão diária do público. Termômetro de tudo o que chega antes de virar ficha.
5. **Dr. Rafael (29):** médico de família recém-chegado, cheio de boa vontade teórica que bate de frente com a realidade da falta de exames — aprende com os ACS tanto quanto ensina.
6. **Silvio (44):** gerente administrativo da unidade. Não é vilão caricato: responde à cobrança de planilhas da Secretaria de Saúde e vive no fogo cruzado entre orçamento curto e equipe esgotada.

### 4.2 Famílias e Moradores da Microárea (Amostra Inicial de 10 Núcleos)
Cada núcleo tem **virtudes, defeitos, segredos e vida própria independente de Alex**:

| Núcleo / Morador | Perfil Humano & Contradições | Papel de Gameplay | Arco Independente |
| :--- | :--- | :--- | :--- |
| **Dona Nair (71)** | Quituteira generosa e teimosíssima; esconde pressão alta para não preocupar a filha que mora longe | Visita difícil de adesão médica; oferece bolo/receitas; teste de *Detetive do e-SUS* | Aprende a aceitar cuidado sem sentir que perdeu autonomia |
| **Seu Antônio (68)** | Viúvo solitário e contador de causos sem fim; adora conversar só para ter companhia | Chefe cômico do minigame *Sintonia do Papo* (mestre da tagarelice) | Descobre um grupo de dominó/horta na praça e sai do isolamento |
| **Camila & Enzo (28 / 6)** | Mãe solo em dois empregos; ama o filho mas vive correndo e cheia de culpa por atrasar vacinas | Quase nunca está em casa em horário comercial -> ensina gestão de janelas de rotina | Conquista apoio da rede do bairro e regulariza o acompanhamento do filho |
| **Seu Valdir (62)** | Mecânico aposentado ranzinza que acumula pneus/sucata no quintal por apego às coisas da antiga oficina | Portão trancado + cachorro **Brutus** + foco crônico de dengue | Revela luto antigo e vira voluntário de consertos na Horta Comunitária |
| **Jéssica (24)** | Vendedora de cosméticos e admin do grupo *"Fofocas Jardim Esperança"*; espalha fake news por impulso | Espalha boatos que dificultam visitas na rua; só muda diante de impacto real | Ao viver susto real com a família, usa sua rede para mobilizar o bairro certo |
| **Dona Neide & Lucas (49 / 17)** | Costureira cansada e filho adolescente isolado que só sai à noite | Caso sensível de saúde mental sem receita mágica (testa limites do ACS) | Evolui lentamente via escuta, encaminhamento e conexão com oficina comunitária |
| **Seu Geraldo (74)** | Campeão invicto de dominó na Praça das Mangueiras; sabe fofocas úteis antes do sistema oficial | Fonte de dicas de horário de vizinhos e memória histórica do bairro | Ajuda a articular moradores idosos nas campanhas da praça |
| **Seu Zeca (55)** | Dono da Padaria; coração gigante, mas serve salgado demais para quem tem diabetes (inclusive ele mesmo!) | Ponto diário de energia, boatos positivos e arco irônico de autocuidado | Faz pacto de caminhada matinal com outros moradores |
| **Marina (22)** *(Vida Pessoal)* | Colega da faculdade noturna; pragmática, pé no chão, lembra Alex de que ele tem vida além da UBS | Âncora emocional fora do trabalho, sessões de estudo e amadurecimento pessoal | Cresce academicamente junto de Alex ao longo dos 4 Atos |
| **Caramelo & Brutus** | Vira-lata comunitário amigável × vira-lata guardião territorial do Seu Valdir | Dinâmica viva de rua (*Percurso de Rua*) e pistas ambientais | Brutus pode se tornar amigo de Alex com paciência e petiscos |

---

## 5. Sistema de Relacionamentos, Adesão e Rede Comunitária ("Rádio Peão")

Para evitar o clichê de "dar 5 presentes = melhor amigo = obedece tudo", **SUSventure** separa **dois eixos independentes** por morador:

1. **Vínculo Afetivo (`0` a `5` corações/laços):** *Desconfiado → Cordial → Parceiro → Confidente → Laço de Bairro*. Determina se a pessoa abre a porta, oferece café/água, conta a verdade e defende Alex na rua.
2. **Adesão ao Cuidado (`0` a `100%`):** representa o quanto aquela família mudou hábitos ou seguiu encaminhamentos práticos. **Um morador pode ter Vínculo 4 com Alex e ainda assim ter Adesão 30%** (caso típico da Dona Nair!) — exigindo tática, paciência e apoio da equipe, não só simpatia.

### Propagação Social ("Rádio Peão") `[SUGESTÃO CRIATIVA]`
Cada NPC possui um pequeno grafo de conexões (`vizinho_de`, `parente_de`, `amigo_praca`, `rival_de`) definido em JSON:
- Ajudar ou frustrar fortemente um morador propaga **+15% / -15%** de impressão inicial aos vizinhos ligados a ele no dia seguinte.
- Desmentir com respeito uma fake news da Jéssica reduz resistência em 3 casas da Rua das Acácias simultaneamente.
- Conflitos entre moradores também acontecem sem Alex: resolver uma briga de muro ou água parada entre vizinhos libera melhorias comunitárias exclusivas.
