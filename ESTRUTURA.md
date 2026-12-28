# Lobisomem: estrutura do jogo

Documento de projeto. "Lobisomem" é nome provisório: nomes, textos e artes serão próprios, porque os três jogos de referência são produtos comerciais. O que aproveitamos deles são as mecânicas.

**Marcação nas tabelas**
- ✔ = encontrado na pesquisa (resumos de busca das páginas citadas no fim)
- ◇ = conhecimento geral, ainda não confirmado em fonte
- "Regra nossa" = decisão deste projeto

## 1. Decisões propostas

| Tema | Proposta |
|---|---|
| Referência principal | Wolvesville: sem narrador humano, tempo contado, ações simultâneas à noite |
| Formato | App web instalável (PWA), aberto por link e fixado na tela inicial; Android e iPhone |
| 1º modo | **Solo contra bots** (protótipo pronto) |
| 2º modo | **Um celular só**, passado de mão em mão |
| 3º modo | **Online**, cada um no seu celular ou computador, por código de sala |
| Partidas | De 3 a 20 jogadores, com mesa livre. Abaixo de 3 não há votação possível |
| Custo | **Zero**, em todos os modos |
| Personagens | Os 61 do catálogo (seção 11), todos jogáveis e com gravura própria |
| Hospedagem | GitHub Pages; o online precisa também de um servidor (seção 8) |

Começar pelo solo tem um motivo: dá para jogar sem reunir 8 pessoas, e o mesmo motor de regras é reaproveitado no online.

## 2. O que cada jogo ensina

| | Miller's Hollow | Ultimate Werewolf | Wolvesville |
|---|---|---|---|
| Condução | Narrador humano ✔ | Moderador humano ✔ | Automática ✔ |
| Jogadores | 8 a 18 na caixa base ✔ | Grupos grandes ◇ | 16 na partida rápida ✔ |
| Lobos | 2 (8 a 11 jogadores), 3 (12 a 18) ✔ | Definidos por pontos ✔ | 4 em 16 ✔ |
| Noite | Papéis chamados em ordem ✔ | Papéis chamados em ordem ◇ | Todos agem juntos, cerca de 30 s ✔ |
| Dia | Debate livre e voto ✔ | Acusação e voto ◇ | Cerca de 60 s de conversa e 30 s de voto ✔ |
| Empate | Edições divergem: ninguém morre, ou desempate do xerife ✔ | – | Ninguém morre ✔ |
| **O que aproveitamos** | Papéis clássicos e proporção de lobos | **Balanceamento por pontos** | **Fluxo, auras, papéis de tiro e solo** |

## 3. Fluxo da partida

```
LOBBY → DISTRIBUIÇÃO → NOITE → AMANHECER → DISCUSSÃO → VOTAÇÃO → EXECUÇÃO ─┐
                         ↑                                                 │
                         └──────────────── ninguém venceu ─────────────────┘
          (a vitória é verificada no AMANHECER, na EXECUÇÃO e após morte de dia)
```

| Fase | Tempo | O que acontece |
|---|---|---|
| Distribuição | 10 s | Cada um vê só o próprio papel; lobos veem a alcateia |
| Noite | 30 s | Todos escolhem ao mesmo tempo; lobos têm chat e voto próprios |
| Amanhecer | 5 s | Anúncio das mortes, com papel revelado |
| Discussão | 60 s | Conversa e ações diurnas; pode ser pulada com 8 vivos ou menos |
| Votação | 30 s | Voto aberto, pode mudar até o fim |
| Execução | 5 s | Resultado |

No solo, o relógio pode ser desligado e o jogador avança quando quiser.

**Regras de voto**
- Ganha o mais votado, se tiver pelo menos 50% dos vivos em votos. Empate ou menos que isso: ninguém é executado (como no Wolvesville).
- Empate entre os lobos à noite: sorteio entre os empatados. Nenhum lobo votou: não há ataque.
- Quem não age a tempo passa a vez.

**Conversas**
- Vivos falam de dia. Lobos falam entre si à noite. Mortos falam só entre mortos.
- O Médium lê e escreve no chat dos mortos à noite.

## 4. Papéis da primeira versão (14)

Pontos positivos ajudam a vila, negativos atrapalham. Vidente (+7), Vidente de Aura (+3) e Lobisomem (−6) seguem os valores de Ultimate Werewolf publicados por um site de fãs; os demais são **estimativas nossas**, a calibrar.

A **aura** é o que o Vidente de Aura enxerga: boa, má ou desconhecida.

### Vila: vence quando não resta lobo nem Assassino

| Papel | Aura | Pontos | Quando age | Funcionamento |
|---|---|---|---|---|
| Aldeão | Boa | +1 | – | Só conversa e vota |
| Vidente | Boa | +7 | Noite | Descobre o papel exato de 1 jogador |
| Vidente de Aura | Boa | +3 | Noite | Descobre a aura de 1 jogador |
| Médico | Boa | +4 | Noite | Protege 1 jogador; não a si mesmo, nem o mesmo em noites seguidas (regra do Defensor, MH) |
| Bruxa | Desconhecida | +4 | Noite | 1 poção de proteção e 1 veneno por partida; veneno proibido na 1ª noite |
| Caçador | Boa | +3 | Ao morrer | Leva junto um alvo marcado antes; sem marca, ninguém |
| Prefeito | Boa | +2 | Dia | Revela-se uma vez e passa a valer 2 votos |
| Médium | Desconhecida | +4 | Noite | Fala com os mortos; revive 1 membro da vila, 1 vez |
| Pistoleiro | Desconhecida | +5 | Dia | 2 balas, no máximo 1 por dia; o primeiro tiro revela seu papel |

### Lobos: vencem quando são pelo menos metade dos vivos e o Assassino está morto

| Papel | Aura | Pontos | Funcionamento |
|---|---|---|---|
| Lobisomem | Má | −6 | Vota com a alcateia em quem atacar |
| Lobo Alfa | Desconhecida ◇ | −7 | O voto noturno vale 2 |
| Lobo Vidente | Má | −8 | Vê o papel de 1 jogador por noite, mas não vota no ataque; pode abrir mão do poder e virar Lobisomem |

### Solo: cada um por si

| Papel | Aura | Pontos | Funcionamento e vitória |
|---|---|---|---|
| Bobo | Desconhecida | −2 | Vence se for **executado por votação**; a partida acaba ali |
| Assassino em Série | Desconhecida | −6 | Mata 1 por noite; imune ao ataque dos lobos. Vence se restar só ele, ou ele e mais um |

### Os outros 47

As regras exatas de cada um estão em `jogo/papeis.js` e os testes, um a um, em `testes/papeis.test.js`. Adaptações nossas:

- **O que atinge a noite de outra pessoa vale na noite seguinte** (Carcereiro, Lobo Pesadelo, Lobo Xamã, armadilha, bomba). Com o celular passando de mão em mão, a pessoa pode já ter jogado naquela noite.
- **Menina:** vê dois nomes, um deles lobo; em 1 de cada 4 vezes os lobos a descobrem.
- **Ladrão:** as duas cartas que sobram são sorteadas entre os personagens da mesa.
- **Valentão:** a briga acontece uma vez.
- **Seita:** converte só a vila, até cinco pessoas, e todos caem com o Líder (confirmado na wiki).
- **Homem-Bomba, Zumbi e Bandido:** regras nossas, pois a pesquisa não confirmou as do Wolvesville.
- **Lacaio e Feiticeira** jogam pelos lobos, mas não contam como lobos.
- **Vitória com solitários:** enquanto uma ameaça solitária viver, nem a vila nem os lobos vencem. Assassino, Incendiário, Corruptor, Canibal, Homem-Bomba e Lobo Branco vencem com no máximo dois vivos.
- **Vizinhos** (Raposa, Domador, Homem-Bomba) seguem a ordem em que os nomes foram postos: ponha-os na ordem da roda.
- **Recados secretos** (casal, mordida, conversão) aparecem na próxima vez que a pessoa pega o celular.

## 5. Mesas

**Mesa surpresa** troca personagens da mesa sugerida por outros do mesmo time e de força parecida.

De 3 a 20 jogadores, o jogo sugere uma mesa e deixa trocar qualquer papel. As sugestões vieram de simulação entre bots e ficam em `mesaPadrao` (`jogo/motor.js`). `npm run simular` mostra as chances de cada uma.

Exemplo com 5 jogadores: 1 Lobisomem, 1 Vidente e 3 Aldeões.

Os pontos ficaram só como referência: na simulação, somar perto de zero não bastou para equilibrar mesas grandes. Entre pessoas o equilíbrio pode ser outro, então as mesas devem ser revistas após partidas reais.

## 6. Resolução das regras

Este é o ponto em que jogos de lobisomem costumam quebrar, então a ordem é fixa.

**Noite**
1. Fecham-se as escolhas. Mudanças posteriores são ignoradas.
2. Bloqueios escolhidos na noite anterior (Carcereiro, Lobo Pesadelo).
3. Proteções são registradas: Médico, depois Bruxa.
4. Investigações leem o estado do **início** da noite.
5. Ataques: Assassino, lobos, veneno. Proteção barra os dois primeiros; o veneno ignora proteção.
6. Conversões (Amaldiçoado, Zumbi, Bandido, Seita, Flautista).
7. Todas as mortes acontecem juntas. Quem morreu nesta noite ainda teve sua ação válida.
8. Mortes em cadeia: Caçador, Lobo Júnior, casal, Seita, até não haver novas.
9. O revivido pelo Médium volta.
10. Verifica-se a vitória.

**Vitória, nesta ordem**
1. Bobo executado por votação: Bobo vence.
2. Ninguém vivo: empate.
3. Assassino vivo e no máximo 2 vivos: Assassino vence.
4. Assassino morto e lobos ≥ demais vivos: lobos vencem.
5. Sem lobos nem Assassino: vila vence se houver alguém dela vivo; senão, empate.
6. Três dias e noites seguidos sem morte: empate.

**Casos especiais**
- A Bruxa protege sem saber quem foi atacado, pois todos agem juntos. No Miller's Hollow ela é informada antes ◇. Compensação: a poção só é gasta se o alvo for mesmo atacado.
- Médico e Bruxa no mesmo alvo: vale a proteção do Médico e a poção fica guardada.
- Mesas de 3 ou 4: ninguém ataca na 1ª noite, senão a partida acabaria antes do 1º dia.
- Lobo Vidente que fica como último lobo vira Lobisomem automaticamente.
- Caçador morto por qualquer causa leva o alvo. Se o alvo for o Bobo, ele **não** vence.
- Bobo morto por lobo, tiro ou veneno apenas perde.

## 7. Bots do modo solo

Bots não entendem texto livre com confiança. Por isso a conversa usa **falas prontas**, que também são mais rápidas no celular:

> "Eu sou [papel]" · "Vi que [nome] é [papel/aura]" · "Desconfio de [nome]" · "Defendo [nome]" · "Por que você votou em [nome]?"

- Cada bot mantém uma nota de suspeita para cada jogador. Falas, votos e papéis revelados alteram essa nota.
- O bot recebe **só o que aquele jogador poderia saber**. Ele não trapaceia lendo os papéis.
- Bots lobos mentem: escolhem um papel falso plausível e evitam votar juntos sempre.
- A personalidade (agressivo, quieto, desconfiado, seguidor) varia os pesos.
- Três dificuldades mudam memória, qualidade da mentira e erros.

## 8. Estrutura técnica

```
lobisomem/
├── jogo/
│   ├── motor.js     regras puras, sem tela nem rede
│   ├── papeis.js    os 61 personagens
│   ├── regras.js    regras da casa, combinadas antes de começar
│   ├── textos.js    perguntas, recados e notícias
│   ├── bots.js      decisões, usando apenas a visão do jogador
│   ├── index.html, app.js, estilo.css   o jogo: um celular só
│   ├── solo.html, solo.js               protótipo contra bots
│   └── arte/        gravuras
├── design/          scripts que geram as gravuras
└── testes/          testes das regras e simulador
```

O protótipo é JavaScript puro, sem etapa de compilação: o GitHub Pages serve a pasta `jogo` como está. TypeScript e React só entram se a tela final precisar.

**Quatro regras de arquitetura**
1. O motor é uma função: `estado + ação → novo estado + eventos`. O mesmo código roda no celular (solo) e no servidor (online).
2. O sorteio usa uma semente gravada; assim qualquer partida com erro pode ser repetida.
3. A tela nunca recebe o estado completo, só a visão do jogador. No online, isso impede ver papéis inspecionando o app.
4. A tela se monta a partir das ações que o motor diz estarem disponíveis para o jogador.

**GitHub: o que resolve e o que não resolve**
- Guarda o código, testa e publica. O GitHub Pages hospeda o app; no plano gratuito, o repositório precisa ser **público**.
- Pages só serve arquivos estáticos. O solo cabe inteiro nele; o online **não**, porque algo precisa sincronizar os celulares e guardar os papéis em segredo.
- Proposta para o online: Cloudflare Workers + Durable Objects, uma instância por sala. O plano gratuito anuncia 100 mil requisições por dia, o que deve bastar para jogar entre amigos. Vamos medir, e ficar sempre no plano gratuito.

**Cuidados no celular**
- Tela bloqueada derruba a conexão: o servidor controla o tempo e o app recupera a partida ao voltar.
- No solo, a partida é salva a cada fase.
- Papel escondido por padrão, com "segure para ver", para ninguém espiar.

## 9. Interface

O jogo real é só entre pessoas. Os bots ficam no protótipo, para testar regras. As falas prontas da seção 7 não existem no jogo real: a conversa é de viva voz.

**Sequência, com um celular só**
1. **Preparação:** nomes, personagens (nunca mais do que o número de jogadores), tempo da conversa.
2. **Seu papel:** "Passe para Duda", Duda toca, vê o papel, esconde e passa adiante.
3. **Noite:** o celular passa por todos os vivos. Quem não tem poder também recebe uma tela, para ninguém descobrir pelo tempo.
4. **Amanhecer:** quem morreu e qual era o papel.
5. **Discussão:** cronômetro, pausar, mais 1 minuto, encerrar e votar.
6. **Votação:** cada um vota em segredo, na sua vez. Os votos aparecem juntos depois do último.
7. **Resultado** e, no fim, a linha do tempo dos segredos.

No online as telas são as mesmas, sem a passagem: cada um vê a sua no próprio aparelho, e todos votam ao mesmo tempo.

**Abas durante o dia:** Discussão, Votação e Papéis (consulta das regras de cada personagem).

**Preparação em três abas:** Pessoas (na ordem da roda), Personagens e Regras. As regras da casa ficam em `jogo/regras.js`: o que se revela na morte, voto anunciado ou anônimo, maioria, empate, voto obrigatório, primeira noite, primeiro dia, personagens secretos e Médico em si mesmo. Voto anônimo não é gravado, nem para o fim da partida.

**Online (`jogo/online.html`):** quem abre a sala recebe um código de 5 letras e um convite. Todos agem ao mesmo tempo, com relógio em cada etapa; ela termina antes se todos confirmarem (na conversa, basta mais da metade). A tela mostra quantos confirmaram, nunca quem. Há conversa escrita da vila, dos lobos à noite e dos mortos, que o Médium ouve e responde sem nome. O servidor manda a cada um só a própria visão. Quem cai volta recarregando a página; se quem conduz cair, outra pessoa assume até ele voltar. Sala parada por 6 horas é apagada.

**Voltar e Menu:** barra fixa em todas as telas; o Voltar do celular faz o mesmo. Nenhum dos dois reabre a tela secreta de alguém: sempre passa por "Sou Fulano, estou só". A votação aberta sem querer volta à conversa enquanto ninguém votou.

**Visual:** folheto de xilogravura alemã de 1500 (opção A; as três avaliadas estão em `design/opcoes.png`). Preto sobre papel, vermelho e ocre carimbados. As 61 cartas têm o mesmo tamanho (780×560), com a figura sempre inteira dentro do sol (raio máximo 284 de 322, conferido ao gravar), e são geradas por `design/personagens.py`, `personagens2.py` e `xilo.py`; a vila, por `xilo2.py`.

**Cuidados com o segredo**
- Toda carta tem o mesmo formato e a mesma cor, para não ser reconhecida de longe.
- À noite todos escolhem um nome na tela, mesmo sem poder.
- Recarregar a página volta para "Passe o celular", nunca para uma tela secreta.
- O poder de dia fica numa entrada que qualquer um pode abrir, então dá para blefar.

## 10. Etapas

| Etapa | Entrega | Situação |
|---|---|---|
| 1. Solo com bots | 14 papéis, tela simples | **Protótipo pronto** |
| 2. Um celular só | Partida completa, com o visual definitivo | **Pronto para testar com pessoas** |
| 3. Online | Salas por código, conversa, reconexão | **Pronto; falta publicar na Cloudflare e testar com pessoas** |
| 4. Instalação | Ícone na tela inicial e uso sem internet | **Pronto; falta testar em celulares de verdade** |
| 5. Todos os personagens | Os outros 47 papéis, com gravura e regras | **Pronto** |

## 11. Catálogo de papéis pesquisados

**Leva:** ordem em que foram planejados; hoje todos estão no jogo. O catálogo reúne os principais papéis, não todos: o Wolvesville sozinho anuncia mais de 100.

### Vila

| Papel (origem) | Funcionamento | Leva |
|---|---|---|
| Vidente (os três) | Vê o papel de 1 jogador por noite ✔ | 1 |
| Vidente de Aura (WV, UW) | WV: aura boa, má ou desconhecida. UW: o time do jogador ✔ | 1 |
| Médico (WV) | Protege 1 jogador por noite ✔ | 1 |
| Bruxa (MH, WV) | Uma poção que salva e uma que mata, 1 uso cada ✔ | 1 |
| Caçador (MH) / Vingador (WV) | Ao morrer, leva alguém junto ✔ | 1 |
| Prefeito (WV) / Xerife (MH) | Voto duplo. No MH é cargo eleito, com sucessor ✔ | 1 |
| Médium (WV) | Fala com mortos, revive 1 ✔ | 1 |
| Pistoleiro (WV) | 2 balas, 1 por dia ✔ | 1 |
| Cupido (os três) | Une um casal na 1ª noite; se um morre, o outro também. Casal misto vence sozinho ✔ | 2 |
| Guarda-costas (WV) | Recebe o ataque pelo protegido; aguenta o 1º, morre no 2º ✔ | 2 |
| Carcereiro (WV) | Prende 1 jogador, conversa com ele e tem 1 bala para executá-lo ✔ | 2 |
| Detetive (WV) | Descobre se 2 jogadores são do mesmo time ✔ | 2 |
| Padre (WV) | Água benta: mata se for lobo; senão, o Padre morre ✔ | 2 |
| Caçador de Feras (WV) | Armadilha que passa a valer na noite seguinte e protege o alvo ✔ | 2 |
| Dama Vermelha (WV) | Visita alguém e escapa de ataques em casa; morre se visitar um malvado ✔ | 2 |
| Boca Grande (WV) | Ao morrer, revela o papel de um jogador escolhido ✔ | 2 |
| Amaldiçoado (WV, UW) | Vira lobo quando atacado por lobos ✔ | 2 |
| Ancião (MH) | Resiste ao 1º ataque; morto pela vila, os poderes dela acabam ✔ | 2 |
| Atirador (WV) | Marca à noite e atira depois; se acertar um aldeão, morre. 2 flechas ✔ | – |
| Valentão (WV) | Protege alguém; se atacado, ninguém morre e ele e o atacante veem os papéis um do outro ✔ | – |
| Durão (UW) | Sobrevive 1 dia a mais após ataque ✔ | – |
| Aprendiz de Vidente (UW) | Assume se a Vidente morrer ✔ | – |
| Licano (UW) | É da vila, mas aparece como lobo ✔ | – |
| Príncipe (UW) / Idiota da Vila (MH) | Não morre por votação; o Idiota perde o direito de votar ✔ | – |
| Maçons (UW) | Conhecem uns aos outros ✔ | – |
| Doente (UW) | Lobos que o matam não atacam na noite seguinte ◇ | – |
| Bode Expiatório (MH) | Morre em caso de empate na votação ✔ | – |
| Defensor (MH) | Protege, sem repetir o alvo em noites seguidas ✔ | – |
| Corvo (MH) | Soma 2 votos contra alguém no dia seguinte ✔ | – |
| Raposa (MH) | Fareja 3 vizinhos; mantém o poder se houver lobo ✔ | – |
| Domador de Ursos (MH) | O urso rosna se um vizinho for lobo ✔ | – |
| Criança Selvagem (MH) | Escolhe um modelo; se ele morre, vira lobo ✔ | – |
| Cão-Lobo (MH) | Escolhe no início entre vila e lobos ✔ | – |
| Menina (MH) | Espia os lobos à noite. Depende de olhos fechados, não funciona bem em app ✔ | – |
| Ladrão (MH) | Age na 1ª noite ✔ e pode trocar sua carta por uma que sobrou ◇ | – |

### Lobos

| Papel (origem) | Funcionamento | Leva |
|---|---|---|
| Lobisomem (os três) | Vota no ataque da alcateia ✔ | 1 |
| Lobo Alfa (WV) | Voto noturno duplo ✔ | 1 |
| Lobo Vidente (WV) | Vê papéis; não vota no ataque enquanto tiver o poder ✔ | 1 |
| Lobo Júnior (WV) | Ao morrer, leva o jogador marcado ✔ | 2 |
| Lobo Xamã (WV) | De dia, disfarça alguém para parecer lobo às investigações ✔ | 2 |
| Lobo Pesadelo (WV) | 2 vezes por partida, impede alguém de agir à noite ✔ | 2 |
| Lobo das Sombras (WV) | 1 vez, dobra os votos dos lobos no dia e esconde a votação ✔ | – |
| Lobo Berserk (WV) | 1 vez, ataque que ignora proteção e mata os protetores ✔ | – |
| Lobo Guardião (WV) | Salva alguém da execução ✔ | – |
| Filhote (UW) | Se morrer, os lobos matam 2 na noite seguinte ✔ | – |
| Feiticeira (UW) | Do time dos lobos, procura a Vidente ✔ | – |
| Lacaio (UW) | Humano que ajuda os lobos ✔ | – |

### Solo

| Papel (origem) | Funcionamento e vitória | Leva |
|---|---|---|
| Bobo (WV) / Tanner (UW) | Vence ao ser executado ✔ | 1 |
| Assassino em Série (WV) | Mata por noite; vence como último vivo ✔ | 1 |
| Caçador de Recompensas (WV) | Precisa que seu alvo seja executado; se o alvo morrer de outro modo, passa a vencer com os malvados ✔ | 2 |
| Incendiário (WV) | Encharca 2 por noite ou incendeia todos; ignora proteção ✔ | 2 |
| Corruptor (WV) | Silencia e desativa 1 jogador por noite; último vivo ✔ | 2 |
| Canibal (WV) | Acumula fome e pode devorar vários de uma vez ✔ | – |
| Líder da Seita (WV) / do Culto (UW) | Converte 1 por noite; vence quando todos os vivos são seus ✔ | – |
| Flautista (MH) | Encanta 2 por noite; vence se todos os vivos estiverem encantados ✔ | – |
| Lobo Branco (MH) | Ataca com os lobos e, em certas noites, mata um deles ✔; vence sozinho ◇ | – |
| Bomba, Zumbi, Bandido (WV) | Existem ✔; funcionamento a confirmar | – |

MH = Miller's Hollow · UW = Ultimate Werewolf · WV = Wolvesville

## 12. Limites da pesquisa

- A rede desta sessão bloqueou os sites originais. Li **resumos de busca** dessas páginas, não os manuais inteiros.
- As principais fontes do Wolvesville e dos pontos do Ultimate são mantidas por fãs, e o Wolvesville muda com frequência.
- As edições do Miller's Hollow divergem sobre empate, por isso adotamos uma regra explícita.
- Nada marcado com ◇ trava a primeira versão, pois as regras da seção 6 são nossas.

## Fontes

- **Wolvesville (wiki):** [Noite](https://wolvesville.fandom.com/wiki/Night) · [Dia](https://wolvesville.fandom.com/wiki/Day) · [Votação](https://wolvesville.fandom.com/wiki/Voting) · [Cartas e auras](https://wolvesville.fandom.com/wiki/Role_card) · [Partidas personalizadas](https://wolvesville.fandom.com/wiki/Custom_Games) · [Condições de vitória](https://wolvesville.fandom.com/wiki/Win_Conditions_in_Wolvesville) · [Bruxa](https://wolvesville.fandom.com/wiki/Witch) · [Pistoleiro](https://wolvesville.fandom.com/wiki/Gunner) · [Bobo](https://wolvesville.fandom.com/wiki/Fool) · [Headhunter](https://wolvesville.fandom.com/wiki/Headhunter) · [Lobo Vidente](https://wolvesville.fandom.com/wiki/Wolf_Seer)
- **Wolvesville (outras):** [site oficial](https://www.wolvesville.com/en/) · [guia no Steam](https://steamcommunity.com/sharedfiles/filedetails/?id=3029667893)
- **Miller's Hollow:** [regras 2023 da editora](https://cdn.svc.asmodee.net/production-zygomatic/uploads/2025/03/LG03US_RULES-2023_WEB.pdf) · [Wikipedia](https://en.wikipedia.org/wiki/The_Werewolves_of_Millers_Hollow) · [guia de regras](https://werewolfnarrator.com/blog/werewolves-of-millers-hollow) · [regras em francês](https://www.regles-du-jeu.net/regles-du-jeu-du-loup-garou/) · [personagens](https://github.com/Relex12/Loup-garou/blob/master/Personnages.md)
- **Ultimate Werewolf:** [manual](https://www.rulespal.com/ultimate-werewolf-ultimate-edition/rulebook) · [papéis e pontos, site de fãs](https://ultimatewerewolfgames.tumblr.com/roles) · [papéis](https://board-games.fandom.com/wiki/Ultimate_Werewolf/Roles)
- **Técnica:** [limites do GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits) · [preços do Durable Objects](https://developers.cloudflare.com/durable-objects/platform/pricing/)
