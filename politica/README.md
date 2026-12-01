# Mandato — simulador de carreira política

Jogo de navegador, sem instalação e sem dependências. Você começa como vereador ou deputado e disputa cada eleição até a chefia do governo, a Comissão Europeia ou a Secretaria-Geral da ONU.

**Como jogar:** abra `index.html` no navegador (funciona direto do arquivo, offline, exceto as fontes). Para gerar um HTML único: `node scripts/empacotar.cjs mandato.html`. No Android, instale o APK gerado pelo GitHub Actions (artifact `Mandato-Android`).

**IA no APK e no navegador:** toque em "IA" na ficha lateral, escolha o provedor, cole a sua chave e toque em Testar. A chave fica só no aparelho. Funcionam Claude (Anthropic), Gemini (tem cota gratuita), ChatGPT, OpenRouter e Groq (cota gratuita). O "Claude desta página" só existe dentro do claude.ai. Ollama e servidores sem HTTPS não funcionam no APK (o Android bloqueia conexões sem criptografia).

## Novidades da v1.0 — Próxima Geração

O jogo continua 100% funcional sem IA. Quando ligada, a IA devolve um pacote estruturado (narração, tom detectado, promessas feitas e efeitos pretendidos) e o motor aplica limites rígidos a todos os números.

- **Políticos reais humanizados:** ambição, lealdade, competência, ideologia, ego/teimosia e tom retórico. Cometem gafes, dão declarações explosivas que mexem com o mercado e a diplomacia, mudam de posição por oportunismo, traem a coalizão e insistem em medidas impopulares. Crimes (propina, dossiê ilegal, condenação) continuam restritos a personagens fictícios.
- **Loop mensal em 4 fases** (briefing, agenda, arena, fechamento) com capital político, credibilidade, notoriedade e estresse; agenda de 3 a 5 espaços e revelação progressiva por degrau da carreira (Tier 0 a 5).
- **12 grupos sociais** com pesos calibrados por país (apoio, mobilização e radicalização) e quatro respostas à rua: negociar, ignorar, judicializar ou reprimir.
- **Economia em duas velocidades:** o mercado reage na hora; emprego, PIB e desigualdade respondem meses depois. Câmbio contamina a inflação, a população envelhece e eventos climáticos extremos cobram a conta.
- **Plenário com neblina:** placar em faixa, risco de traição de quem fechou acordo, táticas de desidratar, jabuti, emendas, pressão da rua e dossiê (só contra fictícios).
- **Promessas registradas** em debates, comícios e entrevistas; quebrá-las custa credibilidade com a frase exata citada pela imprensa.
- **Termômetro Digital:** três assuntos virais por mês; o peso das redes cresce de 2025 a 2050.
- **Banco central:** ao fim do mandato do presidente do BC, o chefe de governo escolhe entre técnico, aliado, heterodoxo ou recondução, com efeitos em juros, inflação e expectativas.
- **CPIs em turnos:** quem está na comissão escolhe a jogada do mês (depoente explosivo, quebra de sigilo, vazamento, negociar o relatório); o governo responde trocando membros, levando contradepoentes ou recorrendo à Justiça.
- **Gabinete de 4 assessores** (articulador, comunicação, economista, jurídico/inteligência) com o dilema de sempre: técnicos brilhantes vazam, os leais enxergam menos.
- **Partidos por dentro:** correntes pragmática, ideológica e fisiológica; punição por infidelidade; partido novo com ideologia escolhida, assinaturas regionais e cláusula de barreira.
- **Vazamentos por formato:** tabloide, jornal econômico, jornal de referência, telejornal na véspera da votação ou perfis anônimos nas redes.
- **Rivais autônomos** que conspiram pela sua vaga e exploram seus erros.
- **Contágio geopolítico:** petróleo e commodities, crise da dívida do euro com intervenção do BCE, procedimento por déficit excessivo da UE e resgates do FMI com condições.
- **Tier 5 ativo:** decisões como chefe da ONU, FMI, OMC, OMS, OTAN, Banco Mundial e instituições europeias.
- **Apadrinhamento** de até dois jovens políticos (herdeiros possíveis que podem romper), vida fora do cargo (cabo eleitoral, palestras) e o **Veredito da História**: leis que sobrevivem 20 anos, projeção da economia, classificação (Estadista, Reformista, Populista, Sobrevivente ou Pária) e obituário.

## Novidades da v0.9 — o jogo vira simulador
- **Mesa do mês**: o mês começa com capas, mercado e alertas dos assessores (votações, promessas em risco, parecer pendente, greves, CPIs); você gasta a agenda, enfrenta a arena e fecha o mês. Cada fase da carreira (baixo clero, oposição, base, ministro, chefe de governo, poder internacional) tem foco e mecânicas próprias, e telas como Economia e Mundo destravam com o cargo.
- **Capital político e credibilidade**: moeda para pautar, liberar emendas, abrir CPI e indicar juízes. Promessas públicas rendem votos e ficam registradas: fazer o contrário vira manchete ("estelionato eleitoral").
- **Termômetro social**: cada grupo tem apoio, mobilização e radicalização; grupo hostil, mobilizado e radical vai para a rua.
- **Mercado em tempo real**: câmbio, bolsa e risco-país reagem na hora a leis, liminares, boatos e nomeações; a economia real responde meses depois.
- **Tramitação de verdade**: comissão, relator, parecer (favorável, contrário ou substitutivo), painel de contagem com margem de erro e indecisos, e táticas: desidratar o texto, aceitar jabuti, liberar emendas, pedir urgência, adiar ou retirar.
- **Judiciário**: cortes constitucionais com juízes reais (STF e Suprema Corte dos EUA) e fictícios, ações de inconstitucionalidade, liminares, julgamentos voto a voto, aposentadorias e indicações com sabatina.
- **CPIs, greves e crises longas**: coleta de assinaturas, depoimentos, convocações e relatório final; greves setoriais que custam PIB até negociar, ceder ou reprimir; pandemia, enchente, crise bancária e apagão com decisões encadeadas.
- **Bastidores ativos**: levantar a ficha de um rival, pressionar com o dossiê, vazar para tabloide, jornal econômico ou de referência, e soltar balão de ensaio.
- **Ministérios**: leis só funcionam inteiras depois de regulamentadas; ministros têm competência; ministro que ofusca o chefe é fritado.
- **Partido, coalizão e diplomacia**: fundo partidário, disputa pelo comando do partido e fundação de partido novo; contrato de coalizão com linhas vermelhas; cúpulas do G20, ONU, COP, OTAN, Conselho Europeu e Mercosul.
- **Equipe, vida e legado**: chefe de gabinete, marqueteiro, tesoureiro, assessor de imprensa e advogado; família e saúde; legado calculado; a carreira continua com um herdeiro político.
- **Sociedade civil e redes**: sindicatos, confederações, igrejas e movimentos de cada país; desinformação contra você e a tentação das "agências digitais".
- **Cenários e dificuldade**: crise da dívida, governo à beira do impeachment, pandemia, país rachado, bonança e hiperinflação; níveis Aprendiz, Realista e Raposa velha.
- **Conquistas, dicas e retrospectiva anual**; a IA passa a lembrar dos momentos marcantes da sua carreira (traições, promessas quebradas, leis, eleições) e usa isso nas conversas e nos acontecimentos.

## Novidades da v0.8
- Dossiê de cada país europeu (Enciclopédia → Países, pelo nome do país na aba Mundo ou pelo Gabinete): sistema de governo e instituições, regras que fazem diferença (49.3, freio da dívida, voto de desconfiança construtivo, investidura, artigo 155, governo técnico, devolução), linha do tempo da história, economia, sociedade, forças políticas, tradições ideológicas e polêmicas do momento. Portugal, França, Alemanha, Espanha, Itália e Reino Unido em profundidade; Polônia, Países Baixos, Ucrânia, Suécia, Grécia, Hungria, Bélgica, Áustria, Irlanda, Suíça e Noruega em resumo.
- Mais 8 países europeus no mundo simulado (Suécia, Grécia, Hungria, Bélgica, Áustria, Irlanda, Suíça e Noruega), com economia, partidos, eleições e jornais próprios; os da UE entram no Conselho Europeu.
- 18 acontecimentos próprios dos países europeus: crise da habitação e filas da AIMA em Portugal, 49.3, banlieues e tratores na França, muro de proteção contra a AfD, freio da dívida e fábricas de automóveis na Alemanha, votos do Junts, turismo de massa e DANA na Espanha, Lampedusa, premierato e Mezzogiorno na Itália, pequenos barcos, greve no NHS e referendo escocês no Reino Unido.
- A IA recebe a realidade de cada país no contexto, então acontecimentos, conversas e jornais gerados por ela levam em conta o sistema e as polêmicas locais.
- Imprensa redesenhada: briefing do mês com as capas em cartões (deslize para a direita para ler, para a esquerda para pular), identidade própria de cada veículo (tabloides com faixa colorida, jornais de referência com serifa ou cabeçalho gótico, papel salmão dos econômicos, capas de revista), sites com cara de página da internet e TVs com cara de telejornal, ilustrações por assunto, legenda, assinatura do repórter e a opinião do jornal.

## Novidades da v0.7
- Eleições com andamento: 8 meses antes de cada eleição abre a corrida, com pré-candidatos, pesquisas mensais de institutos reais de cada país (Datafolha, Quaest, AtlasIntel, Gallup, Ifop, YouGov…), margem de erro, indecisos e simulações de 2º turno.
- Calendário de campanha: convenções e escolha do vice, início da propaganda (tempo de TV pelo tamanho das bancadas no Brasil), debates na TV, voto útil na reta final. Quando você é candidato(a), o debate e a escolha do vice viram decisões com vários desfechos.
- O 2º turno acontece no mês seguinte, com apoios dos derrotados (inclusive o seu, se ficar de fora), novo debate e novas pesquisas.
- Noite da apuração: contagem região por região ou zona por zona, boca de urna, viradas, estados chamados no mapa, Colégio Eleitoral nos EUA, maiorias possíveis nas eleições parlamentares e, para listas proporcionais, sua votação e a linha de corte do partido. Depois, discurso de vitória ou de derrota.
- Nova aba Eleições: calendário, corridas em andamento com gráfico das pesquisas, mapa de hoje, sua campanha, apurações para rever e resultados anteriores.
- Redesenho completo, pensado primeiro para o celular: cabeçalho compacto com seus números numa faixa rolável, navegação por ícones e menu "Mais"; no computador, ficha e navegação na barra lateral. Imprensa virou uma banca de jornais com cabeçalho de jornal, chapéu, manchete, linha fina e corpo da matéria.

## Novidades da v0.6.1
- Imprensa com matéria completa: além da manchete e da linha fina, cada notícia tem um corpo de 3 a 4 frases com o fato, o contexto (placar da votação, apoio nas pesquisas, exemplo real, fase da investigação, economia), a reação de fontes conforme a linha editorial do jornal e o ângulo regional, econômico ou internacional.
- Com a IA ligada (Jornais), a redação de cada jornal reescreve todo mês as matérias principais do seu país com o estilo dele; repercussão e entrevistas também trazem o corpo da matéria.

## Novidades da v0.6

- **Versão Linux:** o GitHub Actions gera `Mandato-<versão>-linux-x86_64.AppImage`, `.deb` e o pacote do Arch (artifact `Mandato-Linux`).
- **Acontecimentos não determinísticos:** cerca de 40 situações em 14 temas (economia, desastres, saúde, segurança, social, corrupção de terceiros, imprensa e redes, partido, legislativo, governo, relações internacionais, campanha, gestão local, vida pessoal), conforme o cargo. Cada texto sorteia cidades, empresas, valores e pessoas; cada opção tem de 2 a 3 desfechos possíveis, com probabilidade que muda com reputação, prestígio, notoriedade, popularidade e relação com o partido, mais a sorte. Alguns desfechos agendam desdobramentos meses depois (CPI que você criou, delação de ex-assessor, vídeo do envelope, doador que volta a cobrar, conta de água após a privatização).

## Novidades da v0.5

- **Mestre do jogo (IA):** a cada mês a IA cria 1 ou 2 acontecimentos novos ligados ao seu momento (projetos, rivais, crises, base, imprensa) e de 1 a 3 recados de bastidores. Você escolhe uma opção ou responde em texto livre.
- **Agir:** escreva qualquer ação ("chamar o líder do PL para um café e oferecer apoio em troca da relatoria") e a IA narra o resultado, dentro do que o cargo permite, consumindo de 1 a 3 pontos de agenda.
- **Entrevista:** escolha um jornal real; o repórter faz 3 perguntas sobre o momento, você responde e a matéria sai conforme as respostas.
- **Discurso:** escolha a plateia, escreva o discurso, veja a reação.
- **Recados sem IA:** cerca de 15 tipos novos (prefeitos, sindicatos, empresários, igrejas, embaixadas, estudantes, rivais do partido, pedidos de assinatura, governadores, alertas da assessoria), montados com os nomes, lugares e projetos do seu jogo.

## Novidades da v0.4

- **Políticos reais no início:** Lula, Haddad, Hugo Motta, Alcolumbre, Tarcísio, Trump, Vance, Mike Johnson, Macron, Merz, Sánchez, Meloni, Starmer, Milei, Sheinbaum, Montenegro e outros, com seus cargos de 2025, idade, partido e funções; no Brasil, a eleição de 2026 é sorteada entre a reeleição de Lula e a vitória de Tarcísio. Titulares reais na OTAN, FMI, Banco Mundial, OMC, OMS e UE. Envelhecem e se aposentam (chance crescente depois dos 70) e são substituídos por sucessores fictícios. Por respeito a pessoas reais, o jogo nunca lhes atribui crimes, propina, delação, escândalo ou impeachment inventados.
- **Regras de cargo:** limite de reeleição (Trump e Lula não concorrem de novo; sexenio no México), vice assume em impeachment, partidos lançam seus nomes mais fortes (governadores, vices, ministros), perfil de cada político com todas as funções e o que o cargo permite.
- **Ministério:** como chefe de governo você nomeia e troca cada ministro (político de partido aliado, de partido de fora que pode recusar, ou técnico), com sabatina no Senado americano; o demitido guarda rancor.
- **Impeachment e moção de censura** podem ser propostos por você como parlamentar de oposição, com as regras de cada país.
- **Aba Ajustes:** toda a configuração da IA (provedor, chave, modelo com sugestões, o que a IA faz, limite de chamadas por mês, teste e último erro) e as opções do jogo. A IA também pode ser configurada na tela inicial.

## Novidades da v0.3

- **Mapa eleitoral:** a eleição presidencial é apurada região por região. EUA com os 50 estados e DC, os delegados reais do Colégio Eleitoral e a inclinação de 2024 (dá para vencer perdendo no voto popular). Brasil com as 27 UFs, o peso no eleitorado e o 2º turno de 2022. Demais países por região. Na campanha, você escolhe onde fazer comício; estados-pêndulo aparecem tracejados. Há também o mapa da eleição legislativa.
- **Mesa de orçamento:** o chefe de governo define o gasto de 10 áreas (Previdência, Saúde, Educação, funcionalismo, infraestrutura...) e o peso de 3 tributos, vê o efeito no déficit, no crescimento, na inflação e em cada grupo social, e o Parlamento vota.
- **APK próprio:** o GitHub Actions gera `Mandato-<versão>-android.apk` (id `app.mandato.politica`, ícone próprio), separado do Datum. Baixe em Actions → execução mais recente → Artifacts → Mandato-Android.

## Novidades da v0.2

- **Bastidores:** cerca de 30 a 60 políticos com nome por país (líderes de bancada, presidentes das casas, articulador do governo, coordenadores de frentes), cada um com ganância, lealdade, ambição, memória do que você fez, favores e rancor.
- **Bancadas e facções reais:** Frente Parlamentar da Agropecuária, Evangélica, da Segurança Pública, Centrão, sindical e ambientalista (Brasil); Freedom Caucus, Progressive Caucus, New Democrats, Blue Dogs e Problem Solvers (EUA); ERG, One Nation e Socialist Campaign Group (Reino Unido); CSU, Mittelstand, Seeheimer Kreis (Alemanha); kirchnerismo e deputados dos governadores (Argentina), entre outras. Elas votam pela própria pauta, mesmo contra o partido.
- **Negociação:** cargos, emendas, voto em projeto alheio, palanque, desidratar o texto, dinheiro por fora ou ameaça. Quem aceita move votos de verdade; quem tem pouca lealdade pode trair na hora H.
- **Corrupção e retaliação:** caixa dois de lobistas, mesada, loteamento de cargos deixam rastro. Promessas quebradas viram vazamentos, obstrução e representação no Conselho de Ética. Investigação em fases (reportagem, inquérito com nome de operação, denúncia, julgamento com foro privilegiado), delação de quem recebeu de você, e defesas (advogados, negar em público, trocar o comando da polícia, delação premiada).
- **Recados:** pedidos de cargo, ofertas do governo, lobistas, convites de bancadas, chantagens e cobranças chegam ao gabinete.
- **Imprensa real:** jornais nacionais, estaduais e regionais de cada país e imprensa internacional, com linha editorial. Desconhecido só sai no jornal da sua região; figura nacional, nos nacionais; chefe de governo, na imprensa internacional.
- **Leis próprias:** você escreve a lei (texto, instrumento, intensidade, custo, quem ganha e quem perde) e ela entra no jogo como qualquer outra.
- **IA:** jornais reescrevem manchetes com sua linha editorial, políticos conversam em texto livre e fecham acordos que valem no plenário, a consultoria legislativa analisa suas leis, e governos NPC criam leis novas. No claude.ai usa o "Claude desta página" (sem chave); fora dele, Claude (SDK oficial), Gemini, ChatGPT, OpenRouter, Groq, Ollama ou outra API, com a chave do jogador. Sem IA, tudo continua funcionando pelo motor procedural.

## O que já existe (v0.1)

**10 países jogáveis com Parlamento completo**, composição de bancadas de 2025 e sistema real:

| País | Sistema | Particularidades modeladas |
|---|---|---|
| Brasil | Presidencialismo | PEC (3/5), medida provisória (120 dias), sanção tácita, iniciativa privativa, janela partidária, perda de mandato por faltas, impeachment (342/54), emendas parlamentares, presidencialismo de coalizão |
| Portugal | Semipresidencialismo | Veto do PR superável por maioria absoluta, dissolução, "não é não" ao Chega, governos minoritários |
| Estados Unidos | Presidencialismo | Filibuster (60 votos), reconciliação orçamentária, veto 2/3, ordens executivas, primárias, Colégio Eleitoral, shutdown |
| França | Semipresidencialismo | Artigo 49.3 com moção de censura, coabitação, Senado eleito indiretamente, PM nomeado pelo Presidente |
| Alemanha | Parlamentarismo | Cláusula de barreira de 5%, Brandmauer (AfD), moção de censura construtiva, Bundesrat |
| Espanha | Parlamentarismo | Senado revisor, D'Hondt com 3% |
| Itália | Parlamentarismo | Bicameralismo perfeito, Presidente eleito pelo Parlamento |
| Reino Unido | Parlamentarismo | Voto distrital, Lords que só atrasam, Speaker neutro, ministros precisam ser MPs |
| Argentina | Presidencialismo | Ballotage (45% ou 40% + 10), DNU, renovação parcial do Congresso |
| México | Presidencialismo | Sexenio sem reeleição |

**15 países em segundo plano** (China, Rússia, Índia, Japão, Canadá, Coreia do Sul, Turquia, Arábia Saudita, África do Sul, Polônia, Países Baixos, Ucrânia, Chile, Colômbia, Austrália) com economia, eleições, regimes autoritários e governos que reagem.

**Carreira:** cargos locais, regionais e nacionais de cada país, ministérios por pasta, presidências de casas legislativas, chefia de governo e de Estado, cargos da UE (eurodeputado, comissário, presidências da Comissão, do Conselho e do Parlamento Europeu) e de 6 organizações internacionais (ONU, OTAN, FMI, Banco Mundial, OMC, OMS), com requisitos e convenções reais (por exemplo: ninguém de um membro permanente do Conselho de Segurança vira Secretário-Geral da ONU; o FMI vai a um europeu).

**Cada cargo só faz o que a função permite:** 65 ações. Vereador fiscaliza e propõe projeto local; deputado propõe, negocia, relata, obstrui e vota; ministro só propõe na sua pasta e cai se votar contra o governo; presidente da casa pauta ou engaveta; chefe de governo envia orçamento (obrigatório), monta coalizão e edita decretos onde a lei permite; eurodeputado não propõe lei, pede à Comissão.

**Leis:** 49 políticas públicas nacionais, 12 europeias e 10 projetos locais, cada uma com exemplo real (Bolsa Família, Plano Real, NHS, New Deal, reforma trabalhista de 2017, Lei Veil, Inflation Reduction Act, AI Act...), posição ideológica, efeito econômico e reação de 11 grupos sociais.

**Economia:** crescimento, inflação, desemprego, juros, dívida, déficit, Gini, confiança do mercado e aprovação. Bancos centrais seguem a regra de Taylor (BCE único para a zona do euro), lei de Okun, curva de Phillips, crises de dívida, choques globais (petróleo, pandemia, crise financeira, guerra comercial, commodities, IA).

**Mundo vivo:** eleições acontecem em todos os países no calendário real, governos caem por moção de censura, partidos trocam de líder, políticos NPC sobem e caem em escândalos, o Parlamento Europeu e o Conselho votam legislação, organizações trocam de titular.

**Enciclopédia:** 15 ideologias (do comunismo ao libertarianismo, com fascismo e anarquismo só como conceito) e 40 conceitos (presidencialismo de coalizão, D'Hondt, filibuster, codecisão, regra de Taylor...).

## Testes

`node scripts/simular.cjs <país> <meses> <semente>` roda o motor sem interface com um jogador automático e imprime o estado do mundo.

## Ideias para as próximas versões (para podar e priorizar)

- Gabinete do chefe de governo: escolher cada ministro e lidar com crises ministeriais
- Tribunais: indicar ministros do STF / Suprema Corte, ADIs propostas pelo jogador
- Referendos e plebiscitos (Brexit, Portugal 2007)
- Mapa interativo e relações diplomáticas mais ricas (cúpulas do G20, BRICS, Mercosul)
- Campanha mais detalhada: debates com escolhas, pesquisas semanais, alianças e vice
- Mais países jogáveis (Índia, Japão, Canadá, Chile, Colômbia) e mais cargos (vice-presidente, líder de bancada, governador eleito por Assembleia)
- Eventos históricos opcionais (cenários começando em 1985, 1994, 2008)
