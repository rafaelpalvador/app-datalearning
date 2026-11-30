/* Europa em detalhe: dossiê de cada país (sistema de governo, instituições, história, economia, sociedade,
   forças políticas, tradições ideológicas e polêmicas), mais países europeus no mundo simulado e
   acontecimentos próprios de cada país. Situação de referência: 2025. O que vier depois é simulado pelo jogo. */
(function () {
  // ======================================================================
  // DOSSIÊS DOS PAÍSES JOGÁVEIS
  // ======================================================================
  PG.PERFIS = {
    // ------------------------------------------------------------------
    pt: {
      resumo: 'Democracia jovem, nascida da Revolução dos Cravos de 1974, que trocou uma ditadura de 48 anos e um império colonial pela integração europeia. Pequena, aberta e muito dependente do turismo, saiu da intervenção da troika (2011–2014) com contas públicas arrumadas, mas convive com salários baixos, emigração de jovens qualificados e uma crise de habitação aguda. O sistema partidário, estável por décadas entre PS e PSD, foi abalado pela ascensão do Chega.',
      numeros: [['População', '10,6 milhões'], ['PIB', '≈ € 285 bi'], ['PIB per capita (PPC)', '≈ 82% da média da UE'], ['Dívida pública', '≈ 95% do PIB (2024), contra 134% em 2020'], ['Salário mínimo', '€ 870 (2025), 14 pagamentos'], ['Estrangeiros residentes', 'mais de 1,5 milhão (2024)'], ['Moeda', 'euro desde 1999'], ['Regiões', '18 distritos no continente + Açores e Madeira autônomos']],
      sistema: {
        tipo: 'República semipresidencial',
        texto: 'O Presidente é eleito por voto direto e tem poucos poderes no dia a dia, mas três armas decisivas: veta leis (o veto é superável por maioria absoluta), envia leis ao Tribunal Constitucional e pode dissolver a Assembleia e convocar eleições antecipadas — a chamada "bomba atômica", usada por Marcelo Rebelo de Sousa em 2021, 2023 e 2025. O governo nasce da Assembleia: o Presidente nomeia o Primeiro-Ministro conforme os resultados, e o programa de governo só cai se uma moção de rejeição tiver maioria absoluta. Por isso governos minoritários são comuns.',
        pecas: [
          ['Presidente da República', 'Eleito a cada 5 anos em dois turnos, no máximo dois mandatos seguidos. Comandante supremo das Forças Armadas, nomeia o PM, promulga ou veta leis, dissolve a Assembleia (não nos 6 meses após a eleição dela nem no último semestre do próprio mandato).'],
          ['Assembleia da República', '230 deputados em 22 círculos, método de D\'Hondt. Unicameral. Aprova leis, o Orçamento do Estado e as moções de censura e de confiança.'],
          ['Governo', 'Primeiro-Ministro e ministros respondem perante a Assembleia. Cai com moção de censura aprovada por maioria absoluta, com rejeição de uma moção de confiança ou com a reprovação do Orçamento (como em 2021).'],
          ['Tribunal Constitucional', 'Fiscaliza a constitucionalidade a pedido do Presidente, inclusive antes da promulgação. Derrubou cortes salariais da troika em 2012–2014.'],
          ['Regiões autónomas', 'Açores e Madeira têm parlamento e governo próprios.']
        ],
        regras: [['Constituição de 1976', 'Nascida do pós-revolução, ainda fala em "caminho para uma sociedade socialista" no preâmbulo; foi revista sete vezes.'], ['Eleições autárquicas', 'Câmaras municipais e juntas de freguesia a cada 4 anos.'], ['Orçamento do Estado', 'Votado todos os anos no outono. Sem aprovação, o governo pode cair.']]
      },
      historia: [
        ['1143', 'Reconhecimento do Reino de Portugal; fronteiras quase iguais às de hoje desde o século XIII.'],
        ['1415–1580', 'Era dos Descobrimentos: Ceuta, Índia, Brasil (1500). Império marítimo global.'],
        ['1755', 'Terremoto de Lisboa; reconstrução pombalina.'],
        ['1910', 'Fim da monarquia; Primeira República, instável (45 governos em 16 anos).'],
        ['1926–1974', 'Ditadura Militar e Estado Novo de Salazar e Caetano: censura, PIDE, partido único, guerra colonial em Angola, Moçambique e Guiné (1961–1974).'],
        ['25 abr. 1974', 'Revolução dos Cravos: o MFA derruba o regime quase sem sangue. Descolonização e PREC, o período revolucionário, encerrado em 25 de novembro de 1975.'],
        ['1976', 'Constituição democrática; primeiras eleições livres. Mário Soares (PS) é primeiro-ministro.'],
        ['1986', 'Adesão à CEE com a Espanha. Fundos europeus constroem autoestradas, escolas e hospitais.'],
        ['1999–2002', 'Entrada no euro; década de crescimento fraco.'],
        ['2011–2014', 'Resgate de € 78 bi pela troika (FMI, BCE, Comissão). Cortes salariais, aumento de impostos, emigração em massa.'],
        ['2015', '"Geringonça": António Costa (PS) governa com apoio do BE e do PCP, revertendo cortes e mantendo as contas equilibradas.'],
        ['2023', 'Operação Influencer: Costa se demite após menção a ele num inquérito; anos depois, nenhuma acusação contra ele.'],
        ['2024–2025', 'AD de Luís Montenegro vence duas eleições seguidas; o Chega chega a 60 deputados em 2025 e ultrapassa o PS como segunda força.']
      ],
      economia: {
        texto: 'Economia de serviços, puxada por turismo, exportações e fundos europeus (o PRR, plano de recuperação, soma cerca de € 22 bi). Desde 2023 o país tem superávit orçamental, algo raro na Europa. O ponto fraco é a produtividade: o salário médio é dos mais baixos da Europa Ocidental e muitos jovens qualificados emigram.',
        pontos: [['Turismo', 'Cerca de 30 milhões de visitantes por ano; responde por mais de 15% do PIB, direta e indiretamente. Encarece a habitação em Lisboa, no Porto e no Algarve.'], ['Indústria', 'Autoeuropa (Volkswagen) em Palmela, calçado, têxtil, cortiça (líder mundial), vinho, pasta de papel, moldes.'], ['Energia', 'Mais de 70% da eletricidade é renovável (eólica, hídrica, solar). O país tem reservas de lítio, polêmicas pelo impacto ambiental.'], ['Contas públicas', 'Dívida em queda acelerada, de 134% para cerca de 95% do PIB em quatro anos.'], ['Regimes fiscais', 'Residentes não habituais, IRS Jovem e "vistos gold" atraíram estrangeiros ricos e também acusações de inflacionar o mercado imobiliário.']]
      },
      sociedade: {
        texto: 'Um dos países mais envelhecidos do mundo, com natalidade baixa e esperança de vida alta. A imigração (brasileiros, indianos, nepaleses, cabo-verdianos) sustenta a agricultura, a construção e o turismo e mudou a demografia em poucos anos.',
        pontos: [['Habitação', 'Os preços quase duplicaram numa década; rendas em Lisboa consomem a maior parte de um salário médio.'], ['SNS', 'O Serviço Nacional de Saúde é universal, mas tem urgências fechadas no verão e mais de 1,5 milhão de pessoas sem médico de família.'], ['Emigração', 'Cerca de 2 milhões de portugueses vivem fora; um em cada três jovens nascidos no país está emigrado.'], ['Imigração', 'Filas de centenas de milhares de processos na AIMA, a agência de imigração; o tema passou para o centro da política.']]
      },
      politica: {
        texto: 'Por quase 50 anos, PS e PSD alternaram no poder com governos de centro. A fragmentação começou em 2015 e acelerou com o Chega (2019), a Iniciativa Liberal e o Livre. Hoje o país tem três blocos de tamanho parecido e o PSD resiste a governar com o Chega ("não é não", disse Montenegro).',
        forcas: [['PSD', 'Centro-direita reformista, fundado por Sá Carneiro; partido de Cavaco Silva, Passos Coelho e Montenegro. Lidera a Aliança Democrática com o CDS.'], ['PS', 'Centro-esquerda de Mário Soares, Guterres e Costa. Construiu o Estado social e governou 20 dos últimos 30 anos.'], ['Chega', 'Direita radical populista de André Ventura: imigração, segurança, combate à corrupção e prisão perpétua.'], ['IL', 'Iniciativa Liberal: liberalismo econômico, menos impostos, privatizações.'], ['Livre, BE e PCP', 'A esquerda: o Livre é ecologista e pró-europeu; o Bloco nasceu da nova esquerda; o PCP, de Álvaro Cunhal, é dos partidos comunistas ortodoxos mais antigos da Europa.']]
      },
      ideologias: [['Herança de Abril', 'A memória do 25 de Abril, das conquistas sociais e do SNS é quase consensual, e as comemorações viraram campo de disputa com a nova direita.'], ['Comunismo português', 'O PCP manteve-se fiel à tradição marxista-leninista e tem força nos sindicatos (CGTP) e no Alentejo.'], ['Europeísmo', 'Mais de 80% dos portugueses apoiam a UE; nenhum partido grande defende a saída.']],
      polemicas: [['Crise da habitação', 'Alojamento local, vistos gold, rendas controladas ou mais construção? Cada governo tenta uma receita diferente.'], ['Imigração e AIMA', 'Fim da "manifestação de interesse" em 2024, reforço do controle e debate sobre regularizações.'], ['Aeroporto de Lisboa', 'Mais de 50 anos de discussão até a escolha de Alcochete em 2024.'], ['TAP', 'Companhia aérea nacionalizada, resgatada com € 3,2 bi e de novo à venda.'], ['Salários e IRS', 'Como reter jovens: IRS Jovem, aumento do salário mínimo ou descer impostos para todos?'], ['Lítio', 'Minas no norte prometem riqueza e prometem destruir paisagens protegidas.']],
      ia: 'Portugal: semipresidencialismo; o Presidente pode dissolver a Assembleia; governos minoritários comuns; o PSD rejeita aliança com o Chega. Temas quentes: habitação, imigração/AIMA, SNS, salários baixos e emigração, TAP, aeroporto, turismo.'
    },
    // ------------------------------------------------------------------
    fr: {
      resumo: 'República centralizada e orgulhosa do seu modelo social, desenhada em 1958 por Charles de Gaulle para dar ao Presidente poderes fortes. Potência nuclear, membro permanente do Conselho de Segurança, motor da integração europeia com a Alemanha. Vive uma crise política desde 2022: Macron perdeu a maioria, dissolveu a Assembleia em 2024 e o parlamento saiu dividido em três blocos (esquerda, centro e o Reagrupamento Nacional), sem maioria possível.',
      numeros: [['População', '68,6 milhões'], ['PIB', '≈ € 2,9 tri (2ª da UE)'], ['Gasto público', '≈ 57% do PIB, o maior da OCDE'], ['Dívida pública', '≈ 113% do PIB (2024)'], ['Déficit', '5,8% do PIB em 2024'], ['Eletricidade nuclear', '≈ 65–70%'], ['Moeda', 'euro'], ['Territórios', '13 regiões metropolitanas + 5 ultramarinas']],
      sistema: {
        tipo: 'República semipresidencial (V República)',
        texto: 'O Presidente é o centro do poder: eleito por voto direto, nomeia o Primeiro-Ministro, preside o Conselho de Ministros, conduz a política externa e de defesa e pode dissolver a Assembleia Nacional. O governo, porém, precisa não ser derrubado pela Assembleia. Quando o Presidente não tem maioria, surge a coabitação (1986, 1993, 1997) ou, como desde 2024, governos frágeis que caem em meses.',
        pecas: [
          ['Presidente da República', 'Mandato de 5 anos (quinquennat desde 2002), dois turnos, no máximo dois mandatos seguidos. Pode dissolver a Assembleia uma vez por ano e convocar referendos.'],
          ['Assembleia Nacional', '577 deputados eleitos em distritos de um só deputado, em dois turnos (vai ao 2º turno quem tiver 12,5% dos inscritos). Pode derrubar o governo por moção de censura.'],
          ['Senado', '348 senadores eleitos indiretamente por cerca de 160 mil grandes eleitores (vereadores e conselheiros), dominado pela direita tradicional.'],
          ['Primeiro-Ministro', 'Nomeado pelo Presidente; dirige o governo e responde à Assembleia. Em 2024–2025 houve quatro primeiros-ministros em pouco mais de um ano.'],
          ['Conselho Constitucional', 'Nove membros; julga as leis e as eleições. Cortou boa parte da lei de imigração de 2023.']
        ],
        regras: [['Artigo 49.3', 'Permite ao governo aprovar um texto sem votação. A oposição pode responder com uma moção de censura; foi usado mais de 100 vezes, inclusive na reforma da previdência de 2023.'], ['Coabitação', 'Presidente de um campo e PM de outro: Mitterrand e Chirac (1986), Chirac e Jospin (1997).'], ['Frente republicana', 'Desistências no 2º turno para barrar a extrema direita, como em 2002 e 2024.']]
      },
      historia: [
        ['1789', 'Revolução Francesa: Declaração dos Direitos do Homem; fim da monarquia absoluta.'],
        ['1804–1815', 'Império de Napoleão; Código Civil adotado em meio mundo.'],
        ['1870–1940', 'III República: escola pública laica, lei de separação entre Igreja e Estado (1905).'],
        ['1940–1944', 'Ocupação nazista e regime colaboracionista de Vichy; Resistência e França Livre de De Gaulle.'],
        ['1954–1962', 'Guerra da Argélia, que derruba a IV República.'],
        ['1958', 'V República: Constituição feita para De Gaulle.'],
        ['Maio de 1968', 'Revolta estudantil e greve geral de 10 milhões de trabalhadores.'],
        ['1981', 'Mitterrand, primeiro socialista eleito na V República; abolição da pena de morte.'],
        ['2005', 'Os franceses dizem "não" ao Tratado Constitucional europeu.'],
        ['2015', 'Atentados do Charlie Hebdo e do Bataclan.'],
        ['2017', 'Emmanuel Macron vence com um partido criado um ano antes e implode PS e Republicanos.'],
        ['2018–2019', 'Coletes amarelos ocupam rotatórias contra o imposto sobre combustíveis.'],
        ['2023', 'Reforma da previdência eleva a idade mínima de 62 para 64 anos via 49.3, após meses de greves.'],
        ['2024', 'Após a vitória do RN nas europeias, Macron dissolve a Assembleia. Nenhum bloco tem maioria; o governo Barnier cai por censura em dezembro, a primeira desde 1962.']
      ],
      economia: {
        texto: 'Economia diversificada e muito estatal, com proteção social generosa e gasto público altíssimo. A dívida e o déficit preocupam os mercados: agências rebaixaram a nota do país em 2024–2025 e o prêmio de risco francês chegou a superar o italiano em alguns dias.',
        pontos: [['Indústria', 'Aeroespacial (Airbus, Safran, Dassault), luxo (LVMH, Hermès, Kering), nuclear (EDF), farmacêutica, armamentos.'], ['Agricultura', 'Maior produtor agrícola da UE e maior beneficiário da Política Agrícola Comum; agricultores protestam com tratores em Paris.'], ['Turismo', 'O país mais visitado do mundo, com cerca de 100 milhões de turistas por ano.'], ['Previdência', 'Sistema de repartição caro: a aposentadoria pesa cerca de 14% do PIB.'], ['Desemprego', 'Estrutural em torno de 7%, mais alto entre jovens e nos subúrbios.']]
      },
      sociedade: {
        texto: 'Sociedade marcada pela laicidade, pelo ideal republicano de igualdade e por fraturas territoriais: grandes metrópoles conectadas, interior que se sente abandonado e subúrbios (banlieues) com alta concentração de imigrantes e desemprego.',
        pontos: [['Banlieues', 'Revoltas em 2005 e em 2023, depois da morte de Nahel, de 17 anos, por um policial em Nanterre.'], ['Laicidade', 'Proibição de símbolos religiosos ostensivos nas escolas (2004), do véu integral (2010) e da abaya (2023).'], ['Imigração', 'Cerca de 10% da população é imigrante; o tema domina as campanhas desde os anos 1980.'], ['França periférica', 'Pequenas cidades sem serviços públicos alimentaram os coletes amarelos e o voto no RN.']]
      },
      politica: {
        texto: 'O antigo duelo entre gaullistas e socialistas deu lugar a três blocos: a esquerda (Nova Frente Popular: LFI, PS, Ecologistas, PCF), o centro macronista (Renascimento, MoDem, Horizontes) com os Republicanos, e o Reagrupamento Nacional de Marine Le Pen e Jordan Bardella, o maior partido individual.',
        forcas: [['RN', 'Reagrupamento Nacional, herdeiro da Frente Nacional fundada por Jean-Marie Le Pen. Fez a "desdiabolização" e lidera as pesquisas. Marine Le Pen foi condenada em primeira instância em 2025 no caso dos assistentes do Parlamento Europeu, com inelegibilidade; recorre.'], ['LFI', 'A França Insubmissa de Jean-Luc Mélenchon, populismo de esquerda e principal força da esquerda.'], ['PS', 'Partido Socialista de Mitterrand e Hollande, renascido como parte da coalizão de esquerda.'], ['Renascimento', 'O partido de Macron: liberal, pró-europeu, reformista.'], ['LR', 'Os Republicanos, herdeiros do gaullismo de Chirac e Sarkozy, fortes no Senado e nas prefeituras.']]
      },
      ideologias: [['Gaullismo', 'Estado forte, soberania nacional, independência diante dos EUA e grandeza da França.'], ['Republicanismo e laicidade', 'Cidadãos iguais sem identidades comunitárias reconhecidas pelo Estado.'], ['Jacobinismo', 'Centralização em Paris; a descentralização só começou em 1982.'], ['Colbertismo', 'Tradição de Estado planejador e de campeões nacionais na indústria.']],
      polemicas: [['Previdência', 'A idade mínima de 64 anos segue contestada; suspender a reforma virou moeda de troca para evitar censuras.'], ['Orçamento e dívida', 'Como cortar o déficit sem maioria: mais impostos sobre os ricos (taxa Zucman) ou cortes de gastos?'], ['Imigração e segurança', 'Leis cada vez mais duras, pressão do RN e choques nos subúrbios.'], ['Nova Caledônia', 'Revolta de 2024 contra a reforma eleitoral no território do Pacífico.'], ['Agricultores', 'Acordo UE–Mercosul, normas ambientais e preços baixos levam tratores às ruas.'], ['Fim de vida', 'Projeto de lei sobre a morte assistida em debate desde 2024.']],
      ia: 'França: V República; Presidente forte, mas sem maioria na Assembleia desde 2024 (três blocos: esquerda NFP, centro macronista, RN); governos caem por moção de censura; artigo 49.3; coabitação. Temas: previdência aos 64, déficit de 5,8% e dívida, imigração, laicidade, banlieues, agricultores, Nova Caledônia.'
    },
    // ------------------------------------------------------------------
    de: {
      resumo: 'Maior economia da Europa e república federal construída sobre as lições de Weimar e do nazismo: instituições desenhadas para evitar governos instáveis e extremistas. Modelo exportador industrial que funcionou por décadas com gás russo barato e o mercado chinês, e que agora estagnou. A política mudou: a AfD virou a segunda força nacional e domina o leste.',
      numeros: [['População', '83,6 milhões'], ['PIB', '≈ € 4,3 tri (1ª da UE)'], ['Crescimento', '-0,3% (2023) e -0,2% (2024)'], ['Dívida pública', '≈ 63% do PIB'], ['Exportações', '≈ 40% do PIB'], ['Estados', '16 Länder, 3 deles cidades-estado'], ['Moeda', 'euro (antes, o marco alemão)'], ['Bundestag', '630 cadeiras desde 2025']],
      sistema: {
        tipo: 'República federal parlamentar',
        texto: 'O Chanceler é eleito pelo Bundestag e só pode ser derrubado por um voto de desconfiança construtivo, que já elege o sucessor; isso aconteceu uma única vez, em 1982 (Kohl no lugar de Schmidt). Os Länder participam das leis pelo Bundesrat, e um tribunal constitucional muito forte, em Karlsruhe, vigia tudo. Os governos são de coalizão, negociados em contratos de centenas de páginas.',
        pecas: [
          ['Bundestag', 'Eleito por representação proporcional personalizada: metade por distrito, metade por lista; cláusula de barreira de 5% (ou três mandatos diretos). Elege o Chanceler.'],
          ['Bundesrat', 'Representa os governos dos 16 estados; precisa aprovar leis que afetam os Länder e emendas constitucionais (2/3 nas duas casas).'],
          ['Chanceler', 'Define as diretrizes do governo. Merz, eleito em maio de 2025, foi o primeiro a precisar de segundo turno no Bundestag.'],
          ['Presidente Federal', 'Chefe de Estado eleito pela Assembleia Federal; papel cerimonial e moral.'],
          ['Tribunal Constitucional Federal', 'Pode proibir partidos inconstitucionais e derrubar orçamentos: em 2023 anulou a transferência de € 60 bi para o fundo climático.']
        ],
        regras: [['Freio da dívida (Schuldenbremse)', 'Déficit estrutural limitado a 0,35% do PIB, na Constituição desde 2009. Em 2025 foi flexibilizado para a defesa e criou-se um fundo de € 500 bi para infraestrutura.'], ['Democracia defensiva', 'O Estado pode vigiar e até banir partidos hostis à ordem democrática; o serviço de inteligência interna classifica partes da AfD como extremistas.'], ['Federalismo', 'Educação, polícia e cultura são dos Länder.']]
      },
      historia: [
        ['1871', 'Unificação alemã sob a Prússia de Bismarck; primeiros seguros sociais do mundo.'],
        ['1919–1933', 'República de Weimar: hiperinflação de 1923, crise de 1929, fragmentação e queda.'],
        ['1933–1945', 'Ditadura nazista de Hitler, a Segunda Guerra e o Holocausto.'],
        ['1949', 'Fundação da República Federal (oeste) e da RDA comunista (leste); Lei Fundamental.'],
        ['1950–1960', 'Milagre econômico de Ludwig Erhard e economia social de mercado.'],
        ['1961', 'Construção do Muro de Berlim.'],
        ['1969–1974', 'Ostpolitik de Willy Brandt, aproximação com o Leste.'],
        ['1989–1990', 'Queda do Muro e reunificação sob Helmut Kohl.'],
        ['2003–2005', 'Agenda 2010 de Gerhard Schröder reforma o mercado de trabalho (Hartz IV).'],
        ['2005–2021', 'Era Angela Merkel: crise do euro, acolhida de mais de 1 milhão de refugiados em 2015, abandono gradual do nuclear.'],
        ['2022', 'Invasão da Ucrânia: Olaf Scholz anuncia a "Zeitenwende", fundo de € 100 bi para a defesa e fim do gás russo.'],
        ['2023', 'Últimas usinas nucleares desligadas.'],
        ['2024–2025', 'A coalizão "semáforo" (SPD, Verdes, FDP) desaba; na eleição de fevereiro de 2025 a CDU/CSU vence com 28,5% e a AfD dobra para 20,8%. Friedrich Merz forma governo com o SPD.']
      ],
      economia: {
        texto: 'Potência industrial de médias empresas familiares (o Mittelstand), engenharia e exportação. O modelo sofre com energia cara, concorrência chinesa nos carros elétricos, burocracia, infraestrutura envelhecida (pontes e ferrovias) e falta de mão de obra.',
        pontos: [['Automóveis', 'Volkswagen, BMW, Mercedes e Bosch empregam centenas de milhares; a transição para o elétrico e a China ameaçam fábricas.'], ['Química e máquinas', 'BASF, Siemens, SAP; líder mundial em máquinas-ferramenta.'], ['Energia', 'Sem nuclear e sem gás russo, aposta em renováveis (mais de 50% da eletricidade) e em gás natural liquefeito.'], ['Contas públicas', 'Dívida baixa e o freio da dívida, flexibilizado em 2025 para investir em defesa e infraestrutura.'], ['Mercado de trabalho', 'Desemprego baixo, mas faltam quase 2 milhões de trabalhadores qualificados.']]
      },
      sociedade: {
        texto: 'País de imigração de fato: um em cada quatro habitantes tem origem estrangeira. A reunificação deixou feridas: o leste tem salários menores, população mais velha e menos confiança nas instituições.',
        pontos: [['Leste e oeste', 'A AfD passa de 30% em Saxônia, Turíngia e Brandemburgo.'], ['Migração', 'Turcos, ex-iugoslavos, sírios, ucranianos; controles nas fronteiras reintroduzidos em 2024–2025.'], ['Moradia', 'Aluguéis em alta nas grandes cidades; Berlim votou em 2021 a desapropriação de grandes proprietários.'], ['Memória', 'A cultura da memória (Erinnerungskultur) do Holocausto é parte da identidade nacional.']]
      },
      politica: {
        texto: 'Por décadas, dois partidos populares (CDU/CSU e SPD) somavam mais de 80% dos votos. Hoje somam menos de 50%. A CDU mantém o "muro de proteção" (Brandmauer): não governa nem vota com a AfD.',
        forcas: [['CDU/CSU', 'União democrata-cristã e sua irmã bávara. Partido de Adenauer, Kohl, Merkel e Merz.'], ['AfD', 'Alternativa para a Alemanha: nasceu eurocética em 2013 e virou direita radical anti-imigração.'], ['SPD', 'Social-democracia mais antiga do mundo (1863), de Brandt, Schmidt, Schröder e Scholz.'], ['Verdes', 'Nasceram dos movimentos antinucleares e pacifistas; governaram com o SPD duas vezes.'], ['Die Linke e BSW', 'A esquerda herdeira do partido da RDA renasceu em 2025; o BSW de Sahra Wagenknecht mistura esquerda econômica e conservadorismo migratório.'], ['FDP', 'Liberais, fiadores de várias coalizões; ficaram fora do Bundestag em 2025.']]
      },
      ideologias: [['Economia social de mercado', 'Livre mercado com sindicatos fortes, cogestão nas empresas (Mitbestimmung) e Estado de bem-estar.'], ['Ordoliberalismo', 'Escola de Friburgo: regras, estabilidade de preços e contas equilibradas; base do freio da dívida.'], ['Democracia cristã', 'Valores cristãos, família e integração europeia, sem confessionalismo.'], ['Pacifismo e Zeitenwende', 'A cultura de contenção militar do pós-guerra cedeu ao rearmamento depois de 2022.']],
      polemicas: [['Muro de proteção', 'Votar com a AfD é tabu; a CDU furou o tabu numa moção sobre migração em janeiro de 2025 e foi às ruas centenas de milhares contra.'], ['Proibir a AfD?', 'Parte dos deputados defende pedir a proibição ao Tribunal Constitucional.'], ['Freio da dívida', 'Rigor fiscal contra investimento: a reforma de 2025 dividiu os conservadores.'], ['Serviço militar', 'Volta do alistamento obrigatório em debate.'], ['Energia', 'Arrependimento pelo fim do nuclear e preços altos para a indústria.'], ['Bürgergeld', 'Reformar o auxílio-renda dos desempregados: incentivo ao trabalho ou corte de direitos?']],
      ia: 'Alemanha: federalismo, Bundesrat, voto de desconfiança construtivo, coalizões com contrato; freio da dívida (Schuldenbremse) na Constituição; muro de proteção contra a AfD. Temas: estagnação industrial, autos e China, energia cara, migração, leste x oeste, defesa e serviço militar.'
    },
    // ------------------------------------------------------------------
    es: {
      resumo: 'Monarquia parlamentar nascida da Transição pactuada depois de 36 anos de ditadura franquista. Estado das autonomias, com regiões de identidade nacional forte (Catalunha, País Basco, Galícia). A economia cresce mais que as grandes vizinhas, mas o desemprego é o maior da UE. A política é polarizada entre o bloco de Pedro Sánchez, que depende de partidos independentistas, e a direita do PP e do Vox.',
      numeros: [['População', '49 milhões'], ['PIB', '≈ € 1,6 tri (4ª da UE)'], ['Crescimento', '≈ 3% em 2024, o maior entre as grandes economias do euro'], ['Desemprego', '≈ 10,5–11%; entre jovens, cerca de 25%'], ['Turistas', '94 milhões em 2024 (recorde)'], ['Dívida pública', '≈ 102% do PIB'], ['Autonomias', '17 comunidades + Ceuta e Melilla'], ['Línguas cooficiais', 'catalão, basco (euskera), galego e aranês']],
      sistema: {
        tipo: 'Monarquia parlamentar',
        texto: 'O Rei é chefe de Estado com papel simbólico, mas propõe o candidato a Presidente do Governo, que precisa ser investido pelo Congresso: maioria absoluta na primeira votação ou simples na segunda. Se ninguém for investido em dois meses, há novas eleições, como em 2016 e 2019. O governo só cai por moção de censura construtiva, que já indica o substituto: foi assim que Sánchez derrubou Mariano Rajoy em 2018.',
        pecas: [
          ['Rei', 'Felipe VI desde 2014, após a abdicação de Juan Carlos I. Comandante das Forças Armadas; discursou contra o referendo catalão em 2017.'],
          ['Congreso de los Diputados', '350 deputados eleitos por província com D\'Hondt, o que favorece partidos grandes e regionais concentrados.'],
          ['Senado', 'Quatro senadores por província eleitos de forma majoritária, mais os indicados pelas autonomias. Pode vetar, mas o Congresso tem a palavra final.'],
          ['Presidente del Gobierno', 'Investido pelo Congresso; pode dissolver as Cortes e convocar eleições.'],
          ['Tribunal Constitucional', 'Anulou partes do Estatuto da Catalunha em 2010 e validou a Lei de Anistia em 2025.']
        ],
        regras: [['Artigo 155', 'Permite intervir numa comunidade autônoma: aplicado à Catalunha em 2017.'], ['Investidura', 'Para governar é preciso costurar apoio de partidos regionais (PNV, Junts, ERC, Bildu, Coalición Canaria).'], ['Concierto económico', 'País Basco e Navarra arrecadam os próprios impostos.']]
      },
      historia: [
        ['1492', 'Fim da reconquista com a tomada de Granada; chegada de Colombo à América.'],
        ['1898', 'Perda de Cuba, Porto Rico e Filipinas: fim do império.'],
        ['1931', 'Segunda República.'],
        ['1936–1939', 'Guerra Civil entre republicanos e nacionalistas; cerca de 500 mil mortos.'],
        ['1939–1975', 'Ditadura de Francisco Franco; repressão, isolamento e, nos anos 1960, desenvolvimento econômico.'],
        ['1975–1982', 'Transição: Juan Carlos I, Adolfo Suárez, Pactos de Moncloa, Constituição de 1978 e anistia de 1977.'],
        ['23 fev. 1981', 'Tentativa de golpe de Estado no Congresso (23-F), frustrada.'],
        ['1982–1996', 'Governos socialistas de Felipe González; entrada na CEE e na OTAN (1986).'],
        ['1959–2018', 'Terrorismo do ETA no País Basco: mais de 800 mortos; fim da violência em 2011.'],
        ['2008–2014', 'Bolha imobiliária estoura; desemprego chega a 26%; resgate dos bancos em 2012; movimento 15-M dos indignados.'],
        ['2017', 'Referendo e declaração unilateral de independência na Catalunha; intervenção pelo artigo 155 e prisão de líderes.'],
        ['2018', 'Primeira moção de censura bem-sucedida: Sánchez substitui Rajoy após o caso Gürtel.'],
        ['2023–2024', 'O PP vence a eleição mas não forma maioria; Sánchez é reinvestido com apoio do Junts em troca da Lei de Anistia aos envolvidos no processo catalão.']
      ],
      economia: {
        texto: 'Crescimento puxado por turismo, imigração, energia barata de fonte renovável e fundos europeus. Desemprego estrutural alto, produtividade baixa e moradia caríssima nas grandes cidades e no litoral.',
        pontos: [['Turismo', 'Cerca de 12% do PIB; protestos contra o turismo de massa em Barcelona, Málaga e nas ilhas.'], ['Renováveis', 'Uma das maiores capacidades solar e eólica da Europa; apagão nacional em abril de 2025 reacendeu o debate.'], ['Trabalho', 'A reforma trabalhista de 2021 reduziu os contratos temporários; o salário mínimo subiu mais de 50% desde 2018.'], ['Automóveis', 'Segundo maior fabricante de carros da Europa, com fábricas de grupos estrangeiros.'], ['Agricultura', 'Horta da Europa (Almería, Múrcia), azeite e vinho; seca crônica.']]
      },
      sociedade: {
        texto: 'Sociedade aberta e secularizada: foi o terceiro país do mundo a aprovar o casamento homoafetivo (2005). Envelhecida e dependente de imigrantes latino-americanos e marroquinos.',
        pontos: [['Moradia', 'Aluguéis dispararam; jovens saem de casa em média depois dos 30 anos.'], ['Espanha esvaziada', 'Metade do território com densidade de deserto demográfico.'], ['Memória histórica', 'Exumação de Franco do Vale dos Caídos (2019) e Lei de Memória Democrática (2022).'], ['DANA de Valência', 'Enchentes de outubro de 2024 mataram mais de 220 pessoas e geraram revolta contra as autoridades.'], ['Imigração', 'Chegadas de barcos às Canárias batem recordes.']]
      },
      politica: {
        texto: 'O bipartidarismo PSOE–PP (1982–2015) foi rompido pelo Podemos e pelo Ciudadanos, e depois pelo Vox. Hoje há dois blocos: esquerda mais nacionalistas periféricos contra PP e Vox. A questão territorial atravessa tudo.',
        forcas: [['PSOE', 'Partido Socialista Operário Espanhol, de González, Zapatero e Sánchez.'], ['PP', 'Partido Popular de Aznar, Rajoy e Alberto Núñez Feijóo, centro-direita.'], ['Vox', 'Direita radical de Santiago Abascal, nascida de dissidentes do PP; contra o "separatismo" e a imigração.'], ['Sumar e Podemos', 'A esquerda à esquerda do PSOE, dividida após 2023.'], ['Nacionalistas', 'ERC e Junts (Catalunha), PNV e EH Bildu (País Basco), BNG (Galícia), fiéis da balança no Congresso.']]
      },
      ideologias: [['Catalanismo e independentismo', 'Da autonomia ao "procés": metade dos catalães quis a independência em 2017; hoje o apoio caiu.'], ['Nacionalismo espanhol', 'Unidade da Espanha e reação ao separatismo, base do crescimento do Vox.'], ['Memória da Transição', 'Consenso de 1978 celebrado por uns e chamado de "regime de 78" por outros.'], ['Republicanismo', 'Uma minoria relevante defende o fim da monarquia.']],
      polemicas: [['Anistia', 'Perdoar os líderes do processo catalão em troca de votos: pacificação ou impunidade?'], ['Financiamento singular', 'Acordo para a Catalunha arrecadar os próprios impostos.'], ['Moradia e turismo', 'Limites a apartamentos turísticos e ao preço dos aluguéis.'], ['Corrupção', 'Investigações sobre ex-dirigentes do PSOE e sobre o entorno do governo, além de casos antigos do PP.'], ['Imigração', 'Distribuição de menores desacompanhados chegados às Canárias entre as regiões.'], ['Gestão de catástrofes', 'Quem responde pela DANA: governo regional ou central?']],
      ia: 'Espanha: monarquia parlamentar; investidura no Congresso; moção de censura construtiva; artigo 155; Estado das autonomias; Sánchez depende de Junts, ERC, PNV e Bildu. Temas: anistia catalã, moradia, turismo de massa, desemprego, imigração nas Canárias, corrupção, DANA.'
    },
    // ------------------------------------------------------------------
    it: {
      resumo: 'República parlamentar com o recorde europeu de instabilidade (68 governos desde 1946), mas com uma burocracia e um Presidente da República que garantem continuidade. Segunda indústria da Europa, com uma dívida enorme e décadas de crescimento quase nulo. Desde 2022 é governada por Giorgia Meloni, a primeira mulher no cargo, numa das coalizões mais estáveis da história recente.',
      numeros: [['População', '58,9 milhões'], ['PIB', '≈ € 2,2 tri (3ª da UE)'], ['Dívida pública', '≈ 135% do PIB'], ['Fecundidade', '1,2 filho por mulher'], ['Plano de recuperação (PNRR)', '€ 194 bi, o maior da UE'], ['Governos desde 1946', '68'], ['Moeda', 'euro'], ['Regiões', '20, cinco com estatuto especial']],
      sistema: {
        tipo: 'República parlamentar',
        texto: 'Bicameralismo perfeito: Câmara e Senado têm os mesmos poderes, e o governo precisa da confiança das duas. O Presidente da República, eleito pelo parlamento para 7 anos, é árbitro das crises: escolhe quem tenta formar governo, pode dissolver as câmaras e já impôs governos técnicos (Monti em 2011, Draghi em 2021).',
        pecas: [
          ['Presidente da República', 'Sergio Mattarella, reeleito em 2022. Promulga leis, pode devolvê-las ao parlamento e nomeia o Presidente do Conselho.'],
          ['Camera dei Deputati', '400 deputados desde o referendo de 2020, que cortou um terço do parlamento.'],
          ['Senato', '200 senadores eleitos e alguns vitalícios. Sistema eleitoral misto (Rosatellum): cerca de 37% por distrito, o resto proporcional.'],
          ['Presidente do Conselho', 'Chefe de governo que precisa da confiança das duas casas e governa muito por decretos-lei.'],
          ['Corte Constitucional', 'Derrubou partes da autonomia diferenciada em 2024 e várias leis eleitorais.']
        ],
        regras: [['Referendo ab-rogativo', '500 mil assinaturas convocam referendo para revogar uma lei; vale se votar mais da metade do eleitorado.'], ['Governo técnico', 'Quando os partidos não se entendem, o Presidente convoca um tecnocrata com apoio amplo.'], ['Premierato', 'Reforma proposta por Meloni para eleger o primeiro-ministro diretamente.']]
      },
      historia: [
        ['1861', 'Unificação (Risorgimento) com Garibaldi e Cavour; Roma vira capital em 1871.'],
        ['1922–1943', 'Fascismo de Benito Mussolini; aliança com Hitler.'],
        ['1943–1945', 'Resistência partisan e guerra civil.'],
        ['1946', 'Referendo cria a República; Constituição de 1948.'],
        ['1948–1992', 'Primeira República: Democracia Cristã sempre no governo, maior partido comunista do Ocidente na oposição.'],
        ['1950–1960', 'Milagre econômico: Fiat, Olivetti, eletrodomésticos.'],
        ['1970–1980', 'Anos de chumbo: terrorismo vermelho e negro; sequestro e morte de Aldo Moro (1978).'],
        ['1992', 'Mani Pulite (Mãos Limpas) desmonta a corrupção partidária; os juízes Falcone e Borsellino são mortos pela máfia.'],
        ['1994–2011', 'Era Silvio Berlusconi, alternando com o centro-esquerda de Romano Prodi.'],
        ['2011', 'Crise da dívida: o spread dispara e Mario Monti forma governo técnico.'],
        ['2018', 'Populistas do Movimento 5 Estrelas e da Lega governam juntos.'],
        ['2020', 'A Itália é o primeiro epicentro europeu da Covid-19.'],
        ['2022', 'Fratelli d\'Italia, partido com raízes no pós-fascismo, vence a eleição; Meloni governa com a Lega e a Forza Italia.']
      ],
      economia: {
        texto: 'Indústria forte no Norte (máquinas, moda, alimentos, farmacêutica) e um Sul (Mezzogiorno) muito mais pobre. Crescimento médio perto de zero desde os anos 2000, dívida altíssima e economia informal estimada em mais de 10% do PIB.',
        pontos: [['Made in Italy', 'Moda e luxo (Prada, Armani), alimentos (Barilla, Ferrero), automóveis (Ferrari, Stellantis), máquinas.'], ['Norte e Sul', 'A renda per capita da Lombardia é quase o dobro da da Calábria.'], ['Dívida', 'Mais de € 3 tri; o custo dos juros limita qualquer política.'], ['PNRR', 'Corrida para gastar os fundos europeus até 2026.'], ['Empresas', 'Muitas pequenas empresas familiares, com produtividade baixa e pouca inovação.']]
      },
      sociedade: {
        texto: 'Inverno demográfico: a população encolhe todo ano e os jovens qualificados emigram. Família e Igreja ainda pesam, embora a prática religiosa tenha caído.',
        pontos: [['Natalidade', 'Menos de 400 mil nascimentos por ano, o menor número desde a unificação.'], ['Migração', 'Lampedusa recebe chegadas do Mediterrâneo; acordo com a Albânia para centros de detenção.'], ['Máfias', 'Cosa Nostra, \'Ndrangheta e Camorra ainda controlam setores da economia.'], ['Fuga de cérebros', 'Dezenas de milhares de jovens formados saem por ano.']]
      },
      politica: {
        texto: 'Depois do colapso da Primeira República em 1992, a política virou um jogo de coalizões: centro-direita (FdI, Lega, Forza Italia) contra um "campo largo" de centro-esquerda (PD, M5S, Verdes/Esquerda) que tem dificuldade de se unir.',
        forcas: [['Fratelli d\'Italia', 'Partido de Giorgia Meloni, herdeiro do MSI e da Alleanza Nazionale; conservador e nacional, mas atlantista.'], ['PD', 'Partido Democrático, da fusão de ex-comunistas e democratas-cristãos de esquerda, hoje liderado por Elly Schlein.'], ['M5S', 'Movimento 5 Estrelas, fundado pelo comediante Beppe Grillo; antissistema, depois aliado da esquerda, com Giuseppe Conte.'], ['Lega', 'Nasceu separatista no Norte, virou nacionalista com Matteo Salvini.'], ['Forza Italia', 'Partido de Berlusconi, hoje liderado por Antonio Tajani; centro-direita pró-europeu.']]
      },
      ideologias: [['Democracia cristã', 'Dominou a Itália por 45 anos; hoje está dispersa por vários partidos.'], ['Eurocomunismo', 'O PCI de Berlinguer, comunismo democrático e independente de Moscou.'], ['Pós-fascismo', 'A linhagem MSI–AN–FdI e o debate sobre o antifascismo constitucional.'], ['Populismo', 'A Itália foi laboratório: Berlusconi, M5S e Lega.']],
      polemicas: [['Premierato', 'Eleger o primeiro-ministro diretamente reduziria os poderes do Presidente da República.'], ['Autonomia diferenciada', 'Regiões do Norte querem mais competências; o Sul teme ficar para trás.'], ['Migração e Albânia', 'Centros de detenção fora do país, contestados na Justiça.'], ['Ponte de Messina', 'Projeto bilionário de ligar a Sicília ao continente, aprovado em 2025.'], ['Reforma da Justiça', 'Separar as carreiras de juízes e promotores: modernização ou ataque à magistratura?'], ['Renda de cidadania', 'Benefício criado pelo M5S e extinto pelo governo Meloni.']],
      ia: 'Itália: república parlamentar, bicameralismo perfeito, Presidente da República árbitro, governos técnicos, decretos-lei, referendo ab-rogativo; coalizão de centro-direita de Meloni. Temas: dívida de 135%, Norte x Sul, migração e Lampedusa, natalidade, premierato, autonomia diferenciada, máfia.'
    },
    // ------------------------------------------------------------------
    uk: {
      resumo: 'Monarquia constitucional sem Constituição escrita, berço do parlamentarismo de Westminster. Quatro nações (Inglaterra, Escócia, País de Gales e Irlanda do Norte) com governos devolvidos. Saiu da União Europeia em 2020 após o referendo de 2016 e vive uma década de produtividade estagnada, serviços públicos sob pressão e volatilidade política: seis primeiros-ministros entre 2016 e 2024.',
      numeros: [['População', '69 milhões'], ['PIB', '≈ £ 2,8 tri'], ['Dívida pública', '≈ 95–100% do PIB'], ['Filas do NHS', '≈ 7,4 milhões de tratamentos à espera'], ['Migração líquida', 'recorde de ≈ 900 mil em 2023'], ['Moeda', 'libra esterlina'], ['Nações', '4, três com parlamentos próprios'], ['Câmara dos Comuns', '650 cadeiras']],
      sistema: {
        tipo: 'Monarquia constitucional parlamentar (Westminster)',
        texto: 'O parlamento é soberano: nenhuma corte anula leis do parlamento. A Constituição é um conjunto de leis, convenções e precedentes. Quem lidera o partido com maioria nos Comuns é primeiro-ministro; se o partido troca de líder, troca o PM sem eleição (Johnson, Truss e Sunak chegaram assim). O voto distrital majoritário (first-past-the-post) produz maiorias grandes com pouco voto: em 2024, o Labour fez 63% das cadeiras com 34% dos votos.',
        pecas: [
          ['Monarca', 'Carlos III desde 2022. Sanciona leis e nomeia o PM, sempre segundo as convenções.'],
          ['Câmara dos Comuns', '650 deputados eleitos em distritos de um só deputado; quem tem mais votos leva.'],
          ['Câmara dos Lordes', 'Mais de 800 membros nomeados, alguns hereditários e 26 bispos; revisa e atrasa leis.'],
          ['Primeiro-Ministro', 'Lidera o governo e o gabinete; convoca eleições dentro do prazo de 5 anos.'],
          ['Governos devolvidos', 'Escócia (Holyrood), País de Gales (Senedd) e Irlanda do Norte (Stormont, com divisão obrigatória de poder entre unionistas e nacionalistas).']
        ],
        regras: [['Whips', 'Disciplina partidária feroz: rebelar-se pode custar a filiação.'], ['Orçamento', 'O Chanceler do Tesouro apresenta o orçamento no outono e o OBR, órgão independente, avalia as contas.'], ['Referendos', 'Consultivos, mas politicamente decisivos: Escócia em 2014 e Brexit em 2016.']]
      },
      historia: [
        ['1215', 'Magna Carta limita o poder do rei.'],
        ['1688', 'Revolução Gloriosa e Bill of Rights: supremacia do parlamento.'],
        ['1707', 'União da Inglaterra com a Escócia.'],
        ['1760–1840', 'Revolução Industrial.'],
        ['Séc. XIX', 'Império britânico, o maior da história.'],
        ['1940–1945', 'Churchill e a resistência ao nazismo.'],
        ['1945–1951', 'Governo trabalhista de Attlee cria o NHS (1948) e nacionaliza indústrias.'],
        ['1973', 'Entrada na Comunidade Europeia.'],
        ['1979–1990', 'Margaret Thatcher: privatizações, derrota dos mineiros, desregulamentação da City.'],
        ['1997–2007', 'New Labour de Tony Blair: devolução para Escócia e Gales, Acordo da Sexta-Feira Santa (1998), guerra do Iraque.'],
        ['2010–2016', 'Austeridade de Cameron e Osborne; referendo escocês (55% pelo Não, 2014).'],
        ['2016–2020', 'Brexit: 52% votam por sair; três anos de impasse; saída em 2020.'],
        ['2022', 'Liz Truss dura 49 dias depois de um orçamento que derrubou a libra.'],
        ['2024', 'Keir Starmer leva o Labour à maior maioria desde 1997; os conservadores têm o pior resultado da história e o Reform UK ganha força.']
      ],
      economia: {
        texto: 'Economia de serviços, finanças e indústrias criativas, com a City de Londres como centro financeiro global. A produtividade quase parou desde 2008; o Brexit reduziu o comércio com a UE e o investimento. O governo trabalhista promete crescimento, mas aumentou impostos para tapar o "buraco" nas contas.',
        pontos: [['Finanças', 'A City é o maior centro financeiro da Europa.'], ['Indústrias criativas', 'Música, cinema, games, universidades de elite.'], ['Regiões', 'Londres e o sudeste são muito mais ricos que o norte da Inglaterra, Gales e a Irlanda do Norte.'], ['Energia', 'Petróleo e gás do Mar do Norte em declínio; liderança em eólica offshore.'], ['Contas públicas', 'Regras fiscais rígidas e mercados vigilantes depois do susto com Truss.']]
      },
      sociedade: {
        texto: 'Sociedade multicultural, com grandes comunidades de origem indiana, paquistanesa, caribenha e africana. Classe e região ainda determinam muito: a escola privada forma grande parte da elite.',
        pontos: [['NHS', 'Instituição mais amada do país e em crise: filas, greves de médicos residentes, falta de leitos.'], ['Moradia', 'Preços altíssimos; a meta é construir 1,5 milhão de casas em 5 anos.'], ['Imigração', 'Os pequenos barcos que atravessam o Canal da Mancha dominam o debate.'], ['Custo de vida', 'Inflação de 11% em 2022 e contas de energia altas.']]
      },
      politica: {
        texto: 'O bipartidarismo trabalhistas x conservadores é sustentado pelo voto distrital, mas está em crise: Reform UK, liberais-democratas, verdes e nacionalistas escoceses tiram votos dos dois grandes, e as pesquisas de 2025 mostram cinco partidos competitivos.',
        forcas: [['Labour', 'Partido Trabalhista, ligado aos sindicatos; de Attlee, Wilson, Blair e Starmer.'], ['Conservadores', 'Tories, o partido mais antigo do país: Churchill, Thatcher, Cameron, Johnson; hoje liderado por Kemi Badenoch.'], ['Reform UK', 'Partido de Nigel Farage, herdeiro do UKIP e do Brexit Party.'], ['Liberais-democratas', 'Centro liberal e pró-europeu; governaram em coalizão com os conservadores (2010–2015).'], ['SNP', 'Partido Nacional Escocês, pela independência; governa a Escócia desde 2007.']]
      },
      ideologias: [['Thatcherismo', 'Privatização, sindicatos fracos, Estado mínimo e mercado financeiro livre.'], ['Terceira via', 'O New Labour de Blair: mercado com investimento social.'], ['Unionismo e nacionalismos', 'Defesa do Reino Unido contra os independentistas escoceses e irlandeses.'], ['Euroceticismo', 'Desconfiança histórica de Bruxelas que levou ao Brexit.']],
      polemicas: [['Pequenos barcos', 'Como parar as travessias do Canal: acordos com a França, deportações ou o plano de Ruanda (abandonado em 2024)?'], ['Voltar à UE?', 'A maioria acha hoje que o Brexit foi um erro, mas nenhum grande partido propõe voltar.'], ['Independência escocesa', 'O SNP quer novo referendo; Londres nega.'], ['NHS e greves', 'Médicos residentes em greve por salários.'], ['Limite de dois filhos', 'Benefício social que não paga a partir do terceiro filho: manter ou abolir?'], ['Morte assistida', 'Lei aprovada pelos Comuns em 2025 por voto de consciência.'], ['Reforma dos Lordes', 'Fim dos últimos lordes hereditários.']],
      ia: 'Reino Unido: Westminster, parlamento soberano, voto distrital, troca de PM sem eleição quando o partido muda de líder, whips, devolução (Escócia, Gales, Irlanda do Norte), Lordes nomeados. Temas: Brexit e comércio, NHS, imigração pelos pequenos barcos, Reform UK, custo de vida, produtividade, independência escocesa.'
    }
  };

  // ======================================================================
  // DOSSIÊS CURTOS: OUTROS PAÍSES EUROPEUS SIMULADOS
  // ======================================================================
  var CURTOS = {
    pl: ['República parlamentar com Presidente eleito diretamente, que tem veto forte (derrubá-lo exige 3/5 do Sejm).', 'Economia que mais cresceu na UE desde 1989, nunca entrou em recessão até a Covid; defesa acima de 4% do PIB por medo da Rússia.', 'Coalizão pró-europeia de Donald Tusk (desde 2023) contra o Lei e Justiça (PiS), nacional-conservador e católico; o Presidente Karol Nawrocki, apoiado pelo PiS, eleito em 2025, veta reformas do governo.', [['Estado de direito', 'Reforma judicial do PiS rendeu congelamento de fundos europeus; desfazer a reforma divide juízes e partidos.'], ['Aborto', 'Uma das leis mais restritivas da Europa.'], ['Ucrânia', 'Solidariedade militar e tensão com os agricultores pela concorrência de grãos ucranianos.']]],
    nl: ['Monarquia parlamentar com representação proporcional quase pura (0,67% elege um deputado), o que gera dezenas de partidos e coalizões que levam meses.', 'Economia aberta e rica: porto de Roterdã, ASML (máquinas de chips), Shell, agricultura de alta tecnologia.', 'O PVV de Geert Wilders venceu em 2023 e saiu do governo em 2025; o D66 venceu a eleição antecipada de outubro de 2025.', [['Nitrogênio', 'Regras ambientais contra a pecuária deram origem ao partido dos agricultores (BBB).'], ['Asilo', 'Coalizões caem por divergências sobre migração.'], ['Moradia', 'Falta de centenas de milhares de casas.']]],
    ua: ['República semipresidencial em lei marcial desde a invasão russa de fevereiro de 2022; as eleições estão suspensas.', 'Economia devastada pela guerra, sustentada por ajuda ocidental; exportações de grãos pelo Mar Negro.', 'Volodymyr Zelensky (Servo do Povo), eleito em 2019, lidera o esforço de guerra; candidata à UE desde 2022.', [['Guerra e negociações', 'Cessar-fogo, garantias de segurança e territórios ocupados.'], ['Corrupção', 'Agências anticorrupção independentes são exigência da UE.'], ['Mobilização', 'Recrutamento de soldados divide famílias.']]],
    se: ['Monarquia parlamentar; o Riksdag de 349 cadeiras elege o primeiro-ministro. Representação proporcional com barreira de 4%.', 'Estado de bem-estar nórdico com economia de mercado e empresas globais (Volvo, Ericsson, IKEA, Spotify).', 'Governo de centro-direita de Ulf Kristersson (Moderados) apoiado pelos Democratas Suecos, nacionalistas, desde 2022.', [['Gangues', 'Violência armada de gangues em níveis recordes para a Europa.'], ['OTAN', 'Fim de 200 anos de neutralidade com a adesão em 2024.'], ['Integração', 'Segregação de bairros de imigrantes e endurecimento das regras de asilo.']]],
    gr: ['República parlamentar; o partido mais votado ganha um bônus de cadeiras no parlamento de 300 membros.', 'Saiu de três resgates (2010, 2012, 2015), perdeu um quarto do PIB e voltou a crescer com turismo e transporte marítimo; dívida perto de 150% do PIB.', 'Nova Democracia de Kyriakos Mitsotakis governa com maioria desde 2019; a esquerda (Syriza) encolheu e o PASOK voltou a ser a segunda força.', [['Tragédia de Tempi', 'Acidente ferroviário de 2023 que matou 57 pessoas gerou os maiores protestos em anos.'], ['Fronteiras', 'Migrantes no Egeu e tensão com a Turquia.'], ['Fuga de jovens', 'Meio milhão de gregos emigraram durante a crise.']]],
    hu: ['República parlamentar com sistema eleitoral misto que favorece o maior partido; a Constituição de 2011 foi escrita pelo Fidesz.', 'Indústria automotiva alemã e chinesa (baterias), inflação alta em 2023 e fundos europeus congelados por problemas de Estado de direito.', 'Viktor Orbán (Fidesz) governa desde 2010 e define o país como "democracia iliberal"; o Tisza, de Péter Magyar, desafiou o Fidesz para a eleição de 2026.', [['Estado de direito', 'Mídia controlada, judiciário e financiamento de ONGs sob disputa com Bruxelas.'], ['Rússia', 'Bloqueios a sanções e à ajuda à Ucrânia.'], ['Família', 'Isenções de impostos para mães de muitos filhos e leis contra conteúdo LGBT.']]],
    be: ['Monarquia federal com três regiões (Flandres, Valônia e Bruxelas) e três comunidades linguísticas; os partidos são separados por língua.', 'Sede da UE e da OTAN, porto de Antuérpia, química e farmacêutica; dívida acima de 100% do PIB.', 'Recorde mundial de 541 dias sem governo (2010–2011). Desde 2025, Bart De Wever, do nacionalista flamengo N-VA, é primeiro-ministro.', [['Flandres x Valônia', 'Flandres mais rica e à direita; Valônia mais pobre e à esquerda.'], ['Previdência', 'Reforma da aposentadoria leva a greves gerais.'], ['Bruxelas', 'Tiroteios ligados ao tráfico de drogas.']]],
    at: ['República federal parlamentar com Presidente eleito diretamente; neutralidade militar desde 1955.', 'Economia rica, industrial e turística, em recessão em 2023–2024.', 'O FPÖ de extrema direita venceu a eleição de 2024 pela primeira vez, mas ÖVP, SPÖ e NEOS formaram governo em 2025 depois que as negociações com o FPÖ fracassaram.', [['FPÖ', 'Governar ou não com a extrema direita mais votada.'], ['Neutralidade', 'Questionada desde a invasão da Ucrânia.'], ['Migração', 'Suspensão da reunificação familiar de refugiados.']]],
    ie: ['República parlamentar; o Dáil é eleito pelo voto único transferível em distritos de 3 a 5 deputados.', 'Sede europeia de gigantes como Apple, Google e Meta graças ao imposto corporativo baixo; superávits e um fundo soberano.', 'Fianna Fáil e Fine Gael, rivais desde a guerra civil de 1922, governam juntos; o Sinn Féin cresceu como principal oposição.', [['Moradia', 'O tema número um: aluguéis e sem-teto em recorde.'], ['Imposto corporativo', 'A UE obrigou a Apple a pagar € 13 bi em impostos atrasados (decisão final em 2024).'], ['Irlanda do Norte', 'A reunificação da ilha voltou ao debate depois do Brexit.']]],
    ch: ['Confederação com democracia direta: os cidadãos votam várias vezes por ano em referendos e iniciativas. O governo é um Conselho Federal de 7 membros dos maiores partidos (a "fórmula mágica"), e a presidência roda a cada ano.', 'Uma das economias mais ricas do mundo: bancos, farmacêutica (Roche, Novartis), relógios, franco forte.', 'O SVP/UDC, nacional-conservador, é o maior partido; fora da UE, liga-se a ela por acordos bilaterais.', [['Acordos com a UE', 'Novo pacote de tratados divide o país.'], ['Imigração', 'Iniciativas para limitar a população a 10 milhões.'], ['Neutralidade', 'Até onde aderir às sanções contra a Rússia.']]],
    no: ['Monarquia parlamentar unicameral (Storting); fora da UE, mas no Espaço Econômico Europeu.', 'Petróleo e gás financiam o maior fundo soberano do mundo, com cerca de US$ 1,8 tri.', 'O Partido Trabalhista de Jonas Gahr Støre venceu a eleição de 2025; o Partido do Progresso cresceu à direita.', [['Petróleo e clima', 'Continuar perfurando no Ártico ou acelerar a transição?'], ['Fundo soberano', 'Regras éticas de investimento e quanto gastar dele.'], ['Rússia', 'Fronteira no extremo norte e vigilância militar.']]]
  };
  for (var id in CURTOS) {
    var x = CURTOS[id];
    PG.PERFIS[id] = { curto: true, sistema: { texto: x[0] }, economia: { texto: x[1] }, politica: { texto: x[2] }, polemicas: x[3], ia: x[0] + ' ' + x[2] };
  }

  // ======================================================================
  // MAIS PAÍSES EUROPEUS NO MUNDO SIMULADO
  // ======================================================================
  function F(o) { PG.PAISES_FUNDO.push(o); }
  F({ id: 'se', nome: 'Suécia', bandeira: '🇸🇪', lang: 'sv', regiao: 'Europa', regime: 'democracia', pop: 10.6, p5: false, otan: true, ue: true,
    eco: { pib: 600, cres: 1.5, inf: 2.0, des: 8.5, divida: 33, deficit: 1.5, juros: 2.0, gini: 29, meta: 2, potencial: 1.8, uNat: 7.5, juroNeutro: 0.5, ancora: 2 },
    partidos: [{ sigla: 'S', nome: 'Social-Democratas', ideo: 'socialdemocracia', forca: 0.4, grupoUE: 'sd' }, { sigla: 'M', nome: 'Moderados', ideo: 'conservadorismo', forca: 0.3, grupoUE: 'ppe' }, { sigla: 'SD', nome: 'Democratas Suecos', ideo: 'nacionalpopulismo', forca: 0.3, grupoUE: 'ecr' }], ciclo: 48, prox: 44, cargo: 'Primeiro-Ministro' });
  F({ id: 'gr', nome: 'Grécia', bandeira: '🇬🇷', lang: 'el', regiao: 'Europa', regime: 'democracia', pop: 10.4, p5: false, otan: true, ue: true, euro: true,
    eco: { pib: 250, cres: 2.1, inf: 2.8, des: 9.0, divida: 150, deficit: 0.5, juros: 2.0, gini: 32, meta: 2, potencial: 1.5, uNat: 9, juroNeutro: 0.5, ancora: 2 },
    partidos: [{ sigla: 'ND', nome: 'Nova Democracia', ideo: 'conservadorismo', forca: 0.5, grupoUE: 'ppe' }, { sigla: 'PASOK', nome: 'Movimento Socialista Pan-Helênico', ideo: 'socialdemocracia', forca: 0.25, grupoUE: 'sd' }, { sigla: 'SYRIZA', nome: 'Coalizão da Esquerda Radical', ideo: 'socialismo', forca: 0.25, grupoUE: 'esquerda' }], ciclo: 48, prox: 5, cargo: 'Primeiro-Ministro' });
  F({ id: 'hu', nome: 'Hungria', bandeira: '🇭🇺', lang: 'hu', regiao: 'Europa', regime: 'hibrido', pop: 9.6, p5: false, otan: true, ue: true,
    eco: { pib: 220, cres: 0.8, inf: 4.5, des: 4.4, divida: 74, deficit: 5.0, juros: 6.5, gini: 30, meta: 3, potencial: 2.0, uNat: 4.0, juroNeutro: 2, ancora: 4 },
    partidos: [{ sigla: 'Fidesz', nome: 'Fidesz – União Cívica Húngara', ideo: 'nacionalpopulismo', forca: 0.5, grupoUE: 'pfe' }, { sigla: 'Tisza', nome: 'Partido Tisza', ideo: 'democraciacrista', forca: 0.5, grupoUE: 'ppe' }], ciclo: 48, prox: 39, cargo: 'Primeiro-Ministro' });
  F({ id: 'be', nome: 'Bélgica', bandeira: '🇧🇪', lang: 'nl', regiao: 'Europa', regime: 'democracia', pop: 11.8, p5: false, otan: true, ue: true, euro: true,
    eco: { pib: 640, cres: 1.0, inf: 3.0, des: 5.8, divida: 105, deficit: 4.5, juros: 2.0, gini: 26, meta: 2, potencial: 1.2, uNat: 5.6, juroNeutro: 0.5, ancora: 2 },
    partidos: [{ sigla: 'N-VA', nome: 'Nova Aliança Flamenga', ideo: 'conservadorismo', forca: 0.3, grupoUE: 'ecr' }, { sigla: 'VB', nome: 'Interesse Flamengo', ideo: 'nacionalpopulismo', forca: 0.2, grupoUE: 'pfe' }, { sigla: 'MR', nome: 'Movimento Reformador', ideo: 'neoliberalismo', forca: 0.2, grupoUE: 'renew' }, { sigla: 'PS', nome: 'Partido Socialista', ideo: 'socialdemocracia', forca: 0.15, grupoUE: 'sd' }, { sigla: 'PTB', nome: 'Partido do Trabalho', ideo: 'comunismo', forca: 0.15, grupoUE: 'esquerda' }], ciclo: 60, prox: 29, cargo: 'Primeiro-Ministro' });
  F({ id: 'at', nome: 'Áustria', bandeira: '🇦🇹', lang: 'de', regiao: 'Europa', regime: 'democracia', pop: 9.2, p5: false, otan: false, ue: true, euro: true,
    eco: { pib: 500, cres: 0.3, inf: 3.5, des: 5.5, divida: 82, deficit: 4.5, juros: 2.0, gini: 28, meta: 2, potencial: 1.0, uNat: 5.3, juroNeutro: 0.5, ancora: 2 },
    partidos: [{ sigla: 'ÖVP', nome: 'Partido Popular Austríaco', ideo: 'democraciacrista', forca: 0.35, grupoUE: 'ppe' }, { sigla: 'FPÖ', nome: 'Partido da Liberdade', ideo: 'nacionalpopulismo', forca: 0.33, grupoUE: 'pfe' }, { sigla: 'SPÖ', nome: 'Partido Social-Democrata', ideo: 'socialdemocracia', forca: 0.22, grupoUE: 'sd' }, { sigla: 'NEOS', nome: 'NEOS', ideo: 'liberalsocial', forca: 0.1, grupoUE: 'renew' }], ciclo: 60, prox: 33, cargo: 'Chanceler' });
  F({ id: 'ie', nome: 'Irlanda', bandeira: '🇮🇪', lang: 'en', regiao: 'Europa', regime: 'democracia', pop: 5.4, p5: false, otan: false, ue: true, euro: true,
    eco: { pib: 560, cres: 2.5, inf: 1.8, des: 4.4, divida: 40, deficit: 0, juros: 2.0, gini: 29, meta: 2, potencial: 3.0, uNat: 4.5, juroNeutro: 0.5, ancora: 2 },
    partidos: [{ sigla: 'FF', nome: 'Fianna Fáil', ideo: 'democraciacrista', forca: 0.35, grupoUE: 'renew' }, { sigla: 'FG', nome: 'Fine Gael', ideo: 'liberalsocial', forca: 0.3, grupoUE: 'ppe' }, { sigla: 'SF', nome: 'Sinn Féin', ideo: 'populismoesquerda', forca: 0.35, grupoUE: 'esquerda' }], ciclo: 60, prox: 34, cargo: 'Taoiseach (Primeiro-Ministro)' });
  F({ id: 'ch', nome: 'Suíça', bandeira: '🇨🇭', lang: 'de', regiao: 'Europa', regime: 'democracia', pop: 9.0, p5: false, otan: false,
    eco: { pib: 950, cres: 1.2, inf: 0.3, des: 2.8, divida: 37, deficit: 0.2, juros: 0.0, gini: 33, meta: 1, potencial: 1.5, uNat: 2.8, juroNeutro: 0, ancora: 1 },
    partidos: [{ sigla: 'SVP', nome: 'União Democrática do Centro', ideo: 'nacionalpopulismo', forca: 0.35 }, { sigla: 'SP', nome: 'Partido Socialista', ideo: 'socialdemocracia', forca: 0.25 }, { sigla: 'FDP', nome: 'Liberais', ideo: 'neoliberalismo', forca: 0.2 }, { sigla: 'Mitte', nome: 'O Centro', ideo: 'democraciacrista', forca: 0.2 }], ciclo: 48, prox: 9, cargo: 'Presidente da Confederação (rotativo)' });
  F({ id: 'no', nome: 'Noruega', bandeira: '🇳🇴', lang: 'no', regiao: 'Europa', regime: 'democracia', pop: 5.6, p5: false, otan: true, petroleo: true,
    eco: { pib: 480, cres: 1.5, inf: 3.0, des: 4.5, divida: 43, deficit: 0, juros: 4.0, gini: 27, meta: 2, potencial: 1.6, uNat: 4.2, juroNeutro: 1, ancora: 2 },
    partidos: [{ sigla: 'Ap', nome: 'Partido Trabalhista', ideo: 'socialdemocracia', forca: 0.45 }, { sigla: 'FrP', nome: 'Partido do Progresso', ideo: 'nacionalpopulismo', forca: 0.3 }, { sigla: 'H', nome: 'Partido Conservador', ideo: 'conservadorismo', forca: 0.25 }], ciclo: 48, prox: 32, cargo: 'Primeiro-Ministro' });

  // jornais dos novos países
  function J(nome, lean, tipo) { return { nome: nome, lean: lean, tipo: tipo || 'referencia' }; }
  var JN = {
    se: [J('Dagens Nyheter', -0.15), J('Svenska Dagbladet', 0.35), J('Aftonbladet', -0.4, 'popular')],
    gr: [J('Kathimerini', 0.35), J('Ta Nea', -0.2), J('Efimerida ton Syntakton', -0.55)],
    hu: [J('Magyar Nemzet', 0.8), J('Népszava', -0.5), J('Telex', -0.2)],
    be: [J('Le Soir', -0.1), J('De Standaard', 0.1), J('Het Laatste Nieuws', 0.15, 'popular')],
    at: [J('Die Presse', 0.3), J('Der Standard', -0.3), J('Kronen Zeitung', 0.45, 'popular')],
    ie: [J('The Irish Times', -0.1), J('Irish Independent', 0.2)],
    ch: [J('Neue Zürcher Zeitung', 0.35), J('Tages-Anzeiger', -0.2), J('Le Temps', 0)],
    no: [J('Aftenposten', 0), J('VG', 0, 'popular'), J('Dagens Næringsliv', 0.35, 'economico')]
  };
  for (var k in JN) if (PG.JORNAIS && !PG.JORNAIS[k]) PG.JORNAIS[k] = { nacional: JN[k] };

  // ======================================================================
  // ACONTECIMENTOS PRÓPRIOS DE CADA PAÍS EUROPEU
  // ======================================================================
  function O(txt, res) { return { txt: txt, res: res }; }
  function R(peso, mods, txt, ef, seguir) { return { peso: peso, mods: mods || {}, txt: txt, ef: ef || {}, seguir: seguir || null }; }
  function E(o) { PG.EVENTOS.push(o); }

  // ---------- Portugal ----------
  E({ id: 'pt_habitacao', tema: 'social', papeis: ['mandato'], peso: 1.6, paises: ['pt'], titulo: 'Rendas de Lisboa batem novo recorde',
    texto: 'Um T1 em Lisboa já custa mais do que o salário mínimo. Uma manifestação "Casa para Viver" junta milhares na Avenida da Liberdade e os jornais perguntam o que cada partido propõe.',
    opcoes: [
      O('Defender o fim do alojamento local nos centros históricos', [R(5, {}, 'Moradores e associações aplaudem; proprietários e o setor do turismo reagem com fúria.', { grupos: { jovens: 5, empr: -5, media: 2 }, fama: 3 }), R(2, {}, 'Juristas apontam que a medida pode ser inconstitucional e o tema esfria.', { prest: -1 })]),
      O('Defender licenciamento rápido e mais construção', [R(5, { prest: 1 }, 'Construtoras e economistas elogiam; a esquerda diz que é "mais betão para estrangeiros".', { grupos: { empr: 5, merc: 3, jovens: 1 }, prest: 2 }), R(2, {}, 'Pouca gente acredita que vá baixar a renda a curto prazo.', { pop: -1 })]),
      O('Propor teto às rendas', [R(4, {}, 'Inquilinos aplaudem; senhorios ameaçam tirar casas do mercado.', { grupos: { jovens: 4, pobres: 3, media: -2, merc: -4 }, pop: 2 }), R(3, {}, 'Economistas lembram que o congelamento de rendas destruiu o arrendamento em Lisboa no século XX.', { prest: -2 })])
    ] });
  E({ id: 'pt_aima', tema: 'social', papeis: ['mandato'], peso: 1.2, paises: ['pt'], titulo: 'Filas na AIMA viram caso nacional',
    texto: 'Centenas de imigrantes dormem à porta da agência de imigração em {cidade} à espera de uma vaga. Há 400 mil processos pendentes e o Chega pede "controle total das fronteiras".',
    opcoes: [
      O('Defender um mutirão de regularização', [R(5, {}, 'Associações de imigrantes e patrões da agricultura aplaudem; a direita fala em "efeito chamada".', { grupos: { empr: 3, trab: 2, relig: -2 }, rep: 2, fama: 2 }), R(2, {}, 'O mutirão vira caos burocrático e você é cobrado(a) pelo resultado.', { prest: -2 })]),
      O('Pedir quotas e mais rigor na entrada', [R(5, {}, 'Eleitores preocupados com a imigração aprovam; a esquerda acusa você de copiar o Chega.', { pop: 2, grupos: { relig: 3, media: 2, jovens: -2 } }), R(2, {}, 'Empresários do Algarve avisam que vão faltar braços no verão.', { grupos: { empr: -3 } })]),
      O('Ir à porta da AIMA ouvir as pessoas', [R(4, { fama: 0.5 }, 'As imagens correm o país.', { fama: 4, rep: 1 }), R(2, {}, 'É acusado(a) de fazer política com a miséria alheia.', { rep: -2 })])
    ] });
  E({ id: 'pt_dissolucao', tema: 'governo', papeis: ['leg'], peso: 0.8, paises: ['pt'], cond: function (G, p, c) { return c.gov.minoria; }, titulo: 'Belém ameaça com a "bomba atómica"',
    texto: 'O Presidente da República avisa que, se o Orçamento for chumbado, dissolve a Assembleia e convoca eleições. O seu partido precisa decidir se viabiliza o Orçamento com a abstenção.',
    opcoes: [
      O('Defender a abstenção em nome da estabilidade', [R(5, { prest: 1 }, 'Comentadores elogiam o sentido de Estado; a base do partido fica dividida.', { prest: 3, partido: -3 })]),
      O('Votar contra e arriscar eleições', [R(4, {}, 'A militância vibra; as sondagens dizem que o eleitorado está cansado de eleições.', { partido: 5, pop: -2 }), R(2, {}, 'O Presidente cumpre a ameaça e o país vai a votos.', { fama: 4, prest: -1 })]),
      O('Negociar medidas em troca da viabilização', [R(4, { prest: 1 }, 'Você arranca uma medida sua no Orçamento.', { prest: 3, fama: 2 }), R(2, {}, 'O governo não cede e você parece fraco(a).', { prest: -2 })])
    ] });

  // ---------- França ----------
  E({ id: 'fr_493', tema: 'governo', papeis: ['leg'], peso: 1.2, paises: ['fr'], titulo: 'O governo saca o 49.3',
    texto: 'Sem maioria para aprovar o orçamento, o Primeiro-Ministro anuncia o uso do artigo 49.3. A esquerda e o RN discutem uma moção de censura conjunta. O seu voto pode derrubar o governo.',
    opcoes: [
      O('Votar a censura', [R(4, {}, 'O governo cai. Você aparece nas TVs como um dos responsáveis.', { fama: 5, aprovGov: -3, mercado: -4, partido: 2 }), R(3, {}, 'Faltam votos e o governo sobrevive; você fica marcado(a) como aliado(a) de ocasião do outro extremo.', { rep: -2, fama: 2 })]),
      O('Não votar a censura e negociar concessões', [R(5, { prest: 1 }, 'Você arranca a suspensão de uma medida impopular.', { prest: 3, grupos: { apos: 3 } }), R(2, {}, 'Sua base acusa você de salvar o governo.', { partido: -4 })]),
      O('Denunciar o "abuso" do 49.3 mas se abster', [R(5, {}, 'Posição confortável que não agrada a ninguém em especial.', { fama: 1 })])
    ] });
  E({ id: 'fr_banlieue', tema: 'seguranca', papeis: ['mandato'], peso: 1.1, paises: ['fr'], titulo: 'Noites de revolta na periferia de {cidade}',
    texto: 'Depois da morte de um jovem numa abordagem policial, carros e escolas são incendiados por três noites seguidas nos subúrbios de {cidade}. O ministro do Interior fala em "ensauvagement".',
    opcoes: [
      O('Pedir ordem republicana e reforço policial', [R(5, {}, 'Boa parte do país aprova; associações de bairro te acusam de criminalizar a juventude.', { pop: 2, grupos: { media: 3, jovens: -4 } }), R(2, {}, 'Uma operação mal conduzida gera novas imagens de violência.', { rep: -2 })]),
      O('Ir ao bairro e cobrar investigação independente', [R(4, { rep: 0.5 }, 'Moradores acolhem você; sindicatos de polícia protestam.', { grupos: { jovens: 5, pobres: 3 }, fama: 3 }), R(3, {}, 'Você é vaiado(a) pelos dois lados.', { pop: -2 })]),
      O('Propor um plano para os subúrbios: escolas, transporte, emprego', [R(5, { prest: 1 }, 'Proposta elogiada, que se perde na agenda.', { prest: 2 })])
    ] });
  E({ id: 'fr_agricultores', tema: 'economia', papeis: ['mandato'], peso: 1.1, paises: ['fr'], titulo: 'Tratores bloqueiam as estradas para Paris',
    texto: 'Agricultores despejam estrume diante de prefeituras e bloqueiam autoestradas contra o acordo UE–Mercosul, as normas ambientais e os preços pagos pelos supermercados.',
    opcoes: [
      O('Exigir o veto da França ao acordo com o Mercosul', [R(6, {}, 'Os agricultores aplaudem; a indústria exportadora e Bruxelas torcem o nariz.', { grupos: { agro: 7, empr: -3 }, pop: 2 })]),
      O('Defender a pausa das normas ambientais', [R(4, {}, 'O campo apoia; ambientalistas acusam você de retrocesso.', { grupos: { agro: 5, verdes: -6 } })]),
      O('Propor preços mínimos e cobrar os supermercados', [R(5, { prest: 1 }, 'A proposta une campo e consumidores, mas a grande distribuição reage.', { grupos: { agro: 4, empr: -2, pobres: 1 }, prest: 2 })])
    ] });

  // ---------- Alemanha ----------
  E({ id: 'de_brandmauer', tema: 'partido', papeis: ['leg'], peso: 1.1, paises: ['de'], titulo: 'Um voto com a AfD?',
    texto: 'Uma moção para endurecer a política de migração só passa com os votos da AfD. Colegas dizem que "uma boa proposta não fica ruim porque os errados votam nela". Outros falam em derrubar o muro de proteção.',
    opcoes: [
      O('Votar a favor mesmo assim', [R(4, {}, 'A moção passa e centenas de milhares protestam diante do Reichstag. Seu nome vira símbolo da polêmica.', { fama: 6, rep: -4, grupos: { media: 2, jovens: -5, relig: 2 }, partido: -2, noticia: { txt: '{nome} vota com a AfD e reacende o debate sobre o muro de proteção.', valencia: -1 } }), R(2, {}, 'Eleitores conservadores agradecem a "coragem".', { pop: 2, fama: 4 })]),
      O('Votar contra e defender o muro de proteção', [R(5, { rep: 0.5 }, 'Você é elogiado(a) pela imprensa e criticado(a) por quem quer mais rigor migratório.', { rep: 3, grupos: { jovens: 3, relig: -2 } })]),
      O('Ausentar-se da votação', [R(5, {}, 'Ninguém fica satisfeito; a ausência é notada.', { prest: -2 })])
    ] });
  E({ id: 'de_schuldenbremse', tema: 'economia', papeis: ['leg', 'governo'], peso: 1.0, paises: ['de'], titulo: 'O freio da dívida contra as pontes que caem',
    texto: 'Uma ponte de autoestrada desaba em {cidade}. O ministério diz que faltam € 400 bi em investimentos em infraestrutura, mas o freio da dívida, na Constituição, limita o déficit a 0,35% do PIB.',
    opcoes: [
      O('Defender a flexibilização do freio da dívida', [R(5, {}, 'Economistas e prefeitos aplaudem; os ortodoxos do partido acusam você de irresponsabilidade fiscal.', { grupos: { empr: 3, trab: 3, merc: -3 }, prest: 1 }), R(2, {}, 'O Tribunal Constitucional é lembrado e a proposta trava.', { prest: -1 })]),
      O('Defender o freio e cortar outros gastos', [R(5, {}, 'O mercado e os poupadores aprovam; sindicatos e municípios protestam.', { grupos: { merc: 5, serv: -4, trab: -2 } })]),
      O('Propor um fundo especial fora do orçamento', [R(4, { prest: 1 }, 'A ideia pega, como o fundo de € 100 bi da defesa em 2022.', { prest: 3 }), R(2, {}, 'Críticos chamam de "contabilidade criativa".', { rep: -1 })])
    ] });
  E({ id: 'de_vw', tema: 'economia', papeis: ['mandato'], peso: 1.1, paises: ['de'], titulo: 'Montadora quer fechar fábrica pela primeira vez na história',
    texto: 'Uma grande montadora anuncia que pode fechar a fábrica de {cidade} e demitir milhares, alegando energia cara e concorrência chinesa. O sindicato IG Metall convoca greves de alerta.',
    opcoes: [
      O('Defender subsídio para a fábrica ficar', [R(4, {}, 'Trabalhadores agradecem; economistas falam em dinheiro jogado fora.', { grupos: { trab: 6, merc: -3 }, pop: 2 })]),
      O('Defender energia mais barata para a indústria', [R(5, { prest: 1 }, 'Empresários aplaudem e Verdes criticam o subsídio a combustíveis fósseis.', { grupos: { empr: 5, verdes: -3 }, prest: 2 })]),
      O('Defender tarifas contra carros chineses', [R(3, {}, 'O sindicato apoia; a própria montadora, que vende muito na China, é contra.', { grupos: { trab: 3, empr: -2 }, fama: 2 })])
    ] });

  // ---------- Espanha ----------
  E({ id: 'es_amnistia', tema: 'governo', papeis: ['leg'], peso: 1.1, paises: ['es'], titulo: 'Os votos da Catalunha têm preço',
    texto: 'Os sete deputados do Junts decidem uma votação crucial. Em troca pedem transferência de competências de imigração e o uso do catalão no Congresso e na UE.',
    opcoes: [
      O('Aceitar negociar com o Junts', [R(4, {}, 'A votação passa; a direita leva milhares à rua contra a "venda da Espanha".', { prest: 2, grupos: { relig: -3 }, fama: 3 }), R(3, {}, 'O Junts rompe na última hora e você fica com o desgaste sem o resultado.', { prest: -3 })]),
      O('Recusar e denunciar a chantagem', [R(5, {}, 'Discurso aplaudido no resto da Espanha; na Catalunha você é visto(a) como adversário(a).', { pop: 2, fama: 2 })]),
      O('Propor um pacto de Estado com o PP', [R(2, { prest: 1 }, 'Surpreendentemente, o PP aceita conversar.', { prest: 4, fama: 3 }), R(4, {}, 'Ninguém leva a ideia a sério na polarização atual.', { prest: -1 })])
    ] });
  E({ id: 'es_turismo', tema: 'social', papeis: ['mandato'], peso: 1.1, paises: ['es'], titulo: '"Tourists go home"',
    texto: 'Moradores de {cidade} atiram água em turistas durante uma manifestação contra os apartamentos turísticos. O setor que responde por 12% do PIB está em pânico com a repercussão internacional.',
    opcoes: [
      O('Defender limites rigorosos aos apartamentos turísticos', [R(5, {}, 'Moradores e jovens aplaudem; o setor hoteleiro e as plataformas reagem.', { grupos: { jovens: 5, empr: -4 }, pop: 2 })]),
      O('Defender o turismo e condenar a manifestação', [R(4, {}, 'Empresários agradecem; você é chamado(a) de insensível à crise de moradia.', { grupos: { empr: 4, jovens: -4 } })]),
      O('Propor uma taxa turística para financiar moradia', [R(5, { prest: 1 }, 'A proposta, inspirada em Barcelona, ganha força.', { prest: 2, grupos: { jovens: 2, empr: -1 } })])
    ] });
  E({ id: 'es_dana', tema: 'crise', papeis: ['mandato'], peso: 0.7, paises: ['es'], titulo: 'Enchente devastadora no litoral mediterrâneo',
    texto: 'Uma DANA despeja em horas a chuva de um ano. Há mortos em {cidade} e arredores, o alerta chegou tarde aos celulares e governo regional e central trocam acusações.',
    opcoes: [
      O('Ir ao local e ajudar com voluntários', [R(5, { pop: 0.5 }, 'Você aparece de botas na lama ao lado dos voluntários.', { pop: 4, fama: 4 }), R(2, {}, 'Moradores revoltados atiram lama nas autoridades, você incluído(a).', { pop: -2, fama: 4 })]),
      O('Cobrar a demissão de quem falhou no alerta', [R(5, {}, 'A cobrança tem eco, mas parte do público acha cedo para politizar.', { fama: 3, rep: 1, rivalRel: -10 })]),
      O('Propor um plano de reconstrução e de adaptação climática', [R(5, { prest: 1 }, 'O plano vira referência no debate.', { prest: 3, grupos: { verdes: 3 } })])
    ] });

  // ---------- Itália ----------
  E({ id: 'it_lampedusa', tema: 'social', papeis: ['mandato'], peso: 1.2, paises: ['it'], titulo: 'Mais de 5 mil chegadas em Lampedusa em dois dias',
    texto: 'O centro de acolhimento da ilha está superlotado. Navios de ONGs esperam um porto, e o governo quer mandar parte dos migrantes para os centros na Albânia.',
    opcoes: [
      O('Defender o bloqueio naval e os centros na Albânia', [R(5, {}, 'Seu eleitorado aprova; juízes e ONGs contestam.', { pop: 2, grupos: { relig: 2, media: 2, jovens: -3 } }), R(2, {}, 'Um tribunal anula as transferências e você fica com a conta política.', { prest: -2 })]),
      O('Pedir solidariedade europeia na partilha de migrantes', [R(5, { prest: 1 }, 'Proposta razoável, que esbarra nos outros países da UE.', { prest: 2 })]),
      O('Visitar o centro de acolhimento', [R(4, { fama: 0.5 }, 'As imagens comovem uma parte do país e irritam outra.', { fama: 4, rep: 1 })])
    ] });
  E({ id: 'it_premierato', tema: 'governo', papeis: ['leg'], peso: 0.9, paises: ['it'], titulo: 'Reforma do premierato chega ao plenário',
    texto: 'A proposta de eleger o primeiro-ministro diretamente promete acabar com os 68 governos em 79 anos. A oposição diz que esvazia o Presidente da República e abre caminho a um "homem forte".',
    opcoes: [
      O('Votar a favor', [R(5, {}, 'A reforma avança; se passar sem 2/3, vai a referendo popular.', { fama: 2, grupos: { media: 2 } })]),
      O('Votar contra e pedir referendo', [R(5, {}, 'Você vira uma das vozes do "não".', { fama: 3, grupos: { jovens: 2 } })]),
      O('Propor emendas para preservar o Presidente da República', [R(4, { prest: 1 }, 'Juristas elogiam a emenda.', { prest: 3 })])
    ] });
  E({ id: 'it_sul', tema: 'economia', papeis: ['mandato'], peso: 1.0, paises: ['it'], titulo: 'O Sul perde mais uma geração',
    texto: 'Estudo do Svimez mostra que {mil} mil jovens deixaram o Mezzogiorno em um ano. Em {cidade}, a escola primária fecha por falta de crianças.',
    opcoes: [
      O('Defender incentivos fiscais para empresas no Sul', [R(5, {}, 'Empresários do Sul apoiam; o Norte reclama de "assistencialismo".', { grupos: { empr: 3, jovens: 2 }, prest: 1 })]),
      O('Defender a autonomia diferenciada para o Norte', [R(4, {}, 'O Norte agradece; o Sul te acusa de rachar o país.', { grupos: { empr: 2, pobres: -3 }, fama: 2 })]),
      O('Propor usar o PNRR em trens rápidos e banda larga no Sul', [R(5, { prest: 1 }, 'A proposta ganha apoio amplo.', { prest: 2, pop: 1 })])
    ] });

  // ---------- Reino Unido ----------
  E({ id: 'uk_barcos', tema: 'social', papeis: ['mandato'], peso: 1.2, paises: ['uk'], titulo: 'Recorde de pequenos barcos no Canal',
    texto: 'Mais de mil pessoas cruzam o Canal da Mancha num único dia. O Reform UK sobe nas pesquisas e jornais populares exigem "parar os barcos".',
    opcoes: [
      O('Defender acordos de devolução com a França e a UE', [R(5, { prest: 1 }, 'A abordagem pragmática é elogiada pela imprensa séria; a popular acha pouco.', { prest: 2 })]),
      O('Defender sair da Convenção Europeia de Direitos Humanos', [R(4, {}, 'Eleitores do Leave aplaudem; advogados e liberais ficam horrorizados.', { pop: 2, rep: -2, grupos: { media: 2, jovens: -3 } })]),
      O('Defender rotas seguras e legais para refugiados', [R(4, {}, 'ONGs e a Igreja apoiam; tabloides te chamam de ingênuo(a).', { rep: 2, pop: -2 })])
    ] });
  E({ id: 'uk_nhs', tema: 'saude', papeis: ['mandato'], peso: 1.2, paises: ['uk'], titulo: 'Médicos residentes entram em greve',
    texto: 'Os médicos residentes do NHS cruzam os braços por cinco dias, pedindo recomposição salarial. Milhares de cirurgias são canceladas em {cidade}.',
    opcoes: [
      O('Apoiar os médicos', [R(5, {}, 'Os médicos agradecem; o Tesouro diz que não há dinheiro.', { grupos: { serv: 5, merc: -2 }, pop: 1 })]),
      O('Pedir o fim da greve em nome dos pacientes', [R(5, {}, 'Parte do público concorda; sindicatos te acusam.', { grupos: { apos: 3, serv: -4 } })]),
      O('Propor uma reforma do NHS com mais setor privado', [R(3, {}, 'A ideia é recebida como heresia: o NHS é quase sagrado.', { pop: -3, fama: 3 }), R(2, { prest: 1 }, 'Think tanks elogiam a coragem.', { prest: 2 })])
    ] });
  E({ id: 'uk_escocia', tema: 'governo', papeis: ['mandato'], peso: 0.8, paises: ['uk'], titulo: 'Holyrood pede novo referendo de independência',
    texto: 'O parlamento escocês aprova moção pedindo a Westminster autorização para um novo referendo. Pesquisas mostram a Escócia dividida ao meio.',
    opcoes: [
      O('Defender que a Escócia decida', [R(4, {}, 'Nacionalistas agradecem; unionistas te acusam de ameaçar o Reino Unido.', { fama: 3, rep: 1 })]),
      O('Defender que "agora não é o momento"', [R(5, {}, 'A posição tradicional de Westminster, que agrada aos unionistas.', { pop: 1 })]),
      O('Propor mais poderes para Holyrood em vez de referendo', [R(4, { prest: 1 }, 'A "devo max" volta ao debate.', { prest: 2 })])
    ] });
})();
