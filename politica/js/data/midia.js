/* Imprensa real de cada país: jornais nacionais, estaduais/regionais (pela base eleitoral) e internacionais.
   lean: −1 (esquerda) .. +1 (direita) · tipo: referencia | popular | economico | agencia | estatal */
(function () {
  function J(nome, lean, tipo) { return { nome: nome, lean: lean, tipo: tipo || 'referencia' }; }
  PG.JORNAIS = {
    br: {
      nacional: [J('Folha de S.Paulo', -0.15), J('O Globo', 0.05), J('O Estado de S. Paulo', 0.3), J('Valor Econômico', 0.25, 'economico'), J('Correio Braziliense', 0), J('Metrópoles', 0.05, 'popular'), J('CartaCapital', -0.7), J('Revista Oeste', 0.8)],
      regional: {
        'São Paulo': [J('Folha de S.Paulo', -0.15), J('Agora São Paulo', 0, 'popular')], 'Minas Gerais': [J('Estado de Minas', 0.1), J('O Tempo', 0.15)],
        'Rio de Janeiro': [J('Extra', -0.05, 'popular'), J('O Dia', 0, 'popular')], 'Bahia': [J('A Tarde', 0), J('Correio', 0, 'popular')],
        'Pernambuco': [J('Jornal do Commercio', 0), J('Diario de Pernambuco', 0.05)], 'Rio Grande do Sul': [J('Zero Hora', 0.15), J('Correio do Povo', 0.2)],
        'Paraná': [J('Gazeta do Povo', 0.55), J('Tribuna do Paraná', 0.1, 'popular')], 'Ceará': [J('O Povo', -0.05), J('Diário do Nordeste', 0.05)],
        'Pará': [J('O Liberal', 0.1), J('Diário do Pará', -0.1)], 'Goiás': [J('O Popular', 0.2), J('Diário da Manhã', 0.15)]
      }
    },
    pt: {
      nacional: [J('Público', -0.25), J('Expresso', 0.05), J('Diário de Notícias', -0.05), J('Observador', 0.5), J('Correio da Manhã', 0.15, 'popular'), J('Jornal de Negócios', 0.25, 'economico')],
      regional: {
        'Lisboa': [J('Diário de Notícias', -0.05)], 'Porto': [J('Jornal de Notícias', -0.05), J('O Comércio do Porto', 0.05)], 'Braga': [J('Correio do Minho', 0.1), J('Diário do Minho', 0.3)],
        'Setúbal': [J('O Setubalense', -0.1)], 'Aveiro': [J('Diário de Aveiro', 0.05)], 'Coimbra': [J('Diário de Coimbra', 0.05), J('Diário As Beiras', 0)],
        'Faro': [J('Barlavento', 0), J('Jornal do Algarve', 0)], 'Leiria': [J('Diário de Leiria', 0.05), J('Região de Leiria', 0)]
      }
    },
    us: {
      nacional: [J('The New York Times', -0.45), J('The Washington Post', -0.35), J('The Wall Street Journal', 0.35, 'economico'), J('USA Today', -0.05), J('Fox News', 0.75, 'popular'), J('Politico', -0.05), J('Associated Press', 0, 'agencia')],
      regional: {
        'Califórnia': [J('Los Angeles Times', -0.45), J('San Francisco Chronicle', -0.5)], 'Texas': [J('Houston Chronicle', -0.1), J('The Dallas Morning News', 0.1)],
        'Flórida': [J('Miami Herald', -0.15), J('Tampa Bay Times', -0.2)], 'Nova York': [J('New York Post', 0.6, 'popular'), J('Newsday', -0.1)],
        'Pensilvânia': [J('The Philadelphia Inquirer', -0.3), J('Pittsburgh Post-Gazette', 0.2)], 'Ohio': [J('The Plain Dealer', -0.1), J('The Columbus Dispatch', 0.1)],
        'Geórgia': [J('The Atlanta Journal-Constitution', -0.2)], 'Michigan': [J('Detroit Free Press', -0.2), J('The Detroit News', 0.2)],
        'Arizona': [J('The Arizona Republic', 0)], 'Wisconsin': [J('Milwaukee Journal Sentinel', -0.1)]
      }
    },
    fr: {
      nacional: [J('Le Monde', -0.2), J('Le Figaro', 0.5), J('Libération', -0.6), J('Les Échos', 0.3, 'economico'), J('Le Parisien', 0, 'popular'), J("L'Humanité", -0.9), J('CNews', 0.75, 'popular')],
      regional: {
        'Île-de-France': [J('Le Parisien', 0, 'popular')], 'Auvergne-Rhône-Alpes': [J('Le Progrès', 0), J('Le Dauphiné libéré', 0.05)], 'Occitanie': [J('La Dépêche du Midi', -0.2), J('Midi Libre', 0)],
        'Hauts-de-France': [J('La Voix du Nord', 0)], 'Nouvelle-Aquitaine': [J('Sud Ouest', -0.05)], 'Grand Est': [J("L'Est Républicain", 0), J('Dernières Nouvelles d\'Alsace', 0.05)],
        'Bretagne': [J('Ouest-France', -0.05), J('Le Télégramme', 0)], "Provence-Alpes-Côte d'Azur": [J('Nice-Matin', 0.2), J('La Provence', 0)]
      }
    },
    de: {
      nacional: [J('Frankfurter Allgemeine Zeitung', 0.3), J('Süddeutsche Zeitung', -0.25), J('Die Welt', 0.45), J('Der Spiegel', -0.25), J('Bild', 0.4, 'popular'), J('Die Zeit', -0.2), J('Handelsblatt', 0.25, 'economico'), J('taz', -0.7)],
      regional: {
        'Renânia do Norte-Vestfália': [J('Rheinische Post', 0.2), J('WAZ', -0.05)], 'Baviera': [J('Münchner Merkur', 0.35), J('Süddeutsche Zeitung', -0.25)],
        'Baden-Württemberg': [J('Stuttgarter Zeitung', 0)], 'Baixa Saxônia': [J('Hannoversche Allgemeine', 0)], 'Hesse': [J('Frankfurter Rundschau', -0.4)],
        'Saxônia': [J('Sächsische Zeitung', 0), J('Leipziger Volkszeitung', -0.05)], 'Berlim': [J('Der Tagesspiegel', -0.1), J('B.Z.', 0.35, 'popular')], 'Hamburgo': [J('Hamburger Abendblatt', 0.15)]
      }
    },
    es: {
      nacional: [J('El País', -0.3), J('El Mundo', 0.4), J('ABC', 0.6), J('La Vanguardia', 0), J('elDiario.es', -0.6), J('Expansión', 0.35, 'economico'), J('El Confidencial', 0.2)],
      regional: {
        'Madri': [J('ABC', 0.6), J('Telemadrid', 0.2)], 'Catalunha': [J('La Vanguardia', 0), J('El Periódico', -0.2), J('Ara', -0.35)], 'Andaluzia': [J('Diario de Sevilla', 0.05), J('Diario Sur', 0.1)],
        'Comunidade Valenciana': [J('Levante-EMV', -0.1), J('Las Provincias', 0.35)], 'Galiza': [J('La Voz de Galicia', 0.15), J('Faro de Vigo', 0.05)],
        'País Basco': [J('El Correo', 0.1), J('Deia', -0.1), J('Gara', -0.7)], 'Castela e Leão': [J('El Norte de Castilla', 0.2)]
      }
    },
    it: {
      nacional: [J('Corriere della Sera', 0.1), J('la Repubblica', -0.35), J('La Stampa', -0.1), J('Il Sole 24 Ore', 0.25, 'economico'), J('Il Fatto Quotidiano', -0.3), J('Il Giornale', 0.6), J('Libero', 0.75, 'popular')],
      regional: {
        'Lombardia': [J('Il Giorno', 0.15)], 'Lazio': [J('Il Messaggero', 0.05)], 'Campânia': [J('Il Mattino', 0)], 'Sicília': [J('Giornale di Sicilia', 0.05), J('La Sicilia', 0.1)],
        'Vêneto': [J('Il Gazzettino', 0.15)], 'Emília-Romanha': [J('il Resto del Carlino', 0.15)], 'Piemonte': [J('La Stampa', -0.1)], 'Toscana': [J('La Nazione', 0.1), J('Il Tirreno', -0.1)]
      }
    },
    uk: {
      nacional: [J('The Times', 0.3), J('The Guardian', -0.55), J('The Daily Telegraph', 0.6), J('Financial Times', 0.15, 'economico'), J('Daily Mail', 0.65, 'popular'), J('The Sun', 0.55, 'popular'), J('Daily Mirror', -0.5, 'popular'), J('BBC News', 0, 'estatal')],
      regional: {
        'Londres': [J('Evening Standard', 0.1)], 'Midlands': [J('Birmingham Mail', 0, 'popular'), J('Express & Star', 0.1)], 'Norte da Inglaterra': [J('Manchester Evening News', -0.1), J('The Northern Echo', 0)],
        'Escócia': [J('The Herald', -0.15), J('The Scotsman', 0.1), J('Daily Record', -0.2, 'popular')], 'País de Gales': [J('Western Mail', -0.05)], 'Sudeste': [J('The Argus', 0), J('Kent Messenger', 0.1)],
        'Irlanda do Norte': [J('Belfast Telegraph', 0.05), J('The Irish News', -0.2)]
      }
    },
    ar: {
      nacional: [J('Clarín', 0.25), J('La Nación', 0.45), J('Página/12', -0.75), J('Infobae', 0.2), J('Ámbito', 0.15, 'economico'), J('Perfil', 0.05)],
      regional: {
        'Buenos Aires (província)': [J('El Día', 0.1)], 'CABA': [J('La Nación', 0.45)], 'Córdoba': [J('La Voz del Interior', 0.05)], 'Santa Fe': [J('La Capital', 0), J('El Litoral', 0.1)],
        'Mendoza': [J('Los Andes', 0.15)], 'Tucumán': [J('La Gaceta', 0.05)], 'Salta': [J('El Tribuno', -0.1)]
      }
    },
    mx: {
      nacional: [J('El Universal', 0.1), J('Reforma', 0.4), J('Milenio', 0.05), J('La Jornada', -0.7), J('El Financiero', 0.25, 'economico'), J('Excélsior', 0.15), J('Proceso', -0.3)],
      regional: {
        'Cidade do México': [J('El Universal', 0.1)], 'Estado de México': [J('El Sol de Toluca', 0.05)], 'Jalisco': [J('El Informador', 0.15)], 'Nuevo León': [J('El Norte', 0.4)],
        'Veracruz': [J('Diario de Xalapa', 0.05)], 'Puebla': [J('El Sol de Puebla', 0.05)], 'Guanajuato': [J('Periódico AM', 0.25)]
      }
    },
    // segundo plano: imprensa nacional, aparece quando você escolhe o país
    cn: { nacional: [J('Xinhua', 0, 'estatal'), J('Diário do Povo', 0, 'estatal'), J('Caixin', 0.2, 'economico')] },
    ru: { nacional: [J('TASS', 0, 'estatal'), J('Kommersant', 0.2, 'economico'), J('Novaya Gazeta (no exílio)', -0.4)] },
    in: { nacional: [J('The Times of India', 0.15), J('The Hindu', -0.3), J('Hindustan Times', 0)] },
    jp: { nacional: [J('Yomiuri Shimbun', 0.35), J('Asahi Shimbun', -0.3), J('Nikkei', 0.25, 'economico')] },
    ca: { nacional: [J('The Globe and Mail', 0.1), J('Toronto Star', -0.3), J('National Post', 0.45)] },
    kr: { nacional: [J('Chosun Ilbo', 0.5), J('Hankyoreh', -0.5), J('JoongAng Ilbo', 0.25)] },
    tr: { nacional: [J('Hürriyet', 0.2), J('Sabah', 0.6), J('Cumhuriyet', -0.4)] },
    sa: { nacional: [J('Arab News', 0.3, 'estatal'), J('Al Riyadh', 0.3, 'estatal')] },
    za: { nacional: [J('News24', -0.05), J('Mail & Guardian', -0.3), J('Business Day', 0.2, 'economico')] },
    pl: { nacional: [J('Gazeta Wyborcza', -0.4), J('Rzeczpospolita', 0.25), J('Gazeta Polska', 0.75)] },
    nl: { nacional: [J('De Telegraaf', 0.35, 'popular'), J('NRC', -0.1), J('de Volkskrant', -0.3)] },
    ua: { nacional: [J('Ukrainska Pravda', -0.05), J('Kyiv Independent', 0)] },
    cl: { nacional: [J('El Mercurio', 0.5), J('La Tercera', 0.3), J('El Mostrador', -0.2)] },
    co: { nacional: [J('El Tiempo', 0.25), J('El Espectador', -0.15), J('Semana', 0.6)] },
    au: { nacional: [J('The Australian', 0.5), J('The Sydney Morning Herald', -0.15), J('ABC News', 0, 'estatal')] },
    intl: [J('Reuters', 0, 'agencia'), J('The New York Times', -0.45), J('The Guardian', -0.55), J('Financial Times', 0.15, 'economico'), J('The Economist', 0.2, 'economico'), J('Le Monde', -0.2), J('El País', -0.3), J('BBC News', 0, 'estatal'), J('Al Jazeera', -0.1), J('Bloomberg', 0.15, 'economico')]
  };

  /* Bancadas e facções reais. tamanho: cadeiras na câmara baixa (aprox.). gosta/odeia: ids de políticas.
     estilo: 'ideologica' vota por convicção · 'fisiologica' vota por cargos e emendas */
  function F(id, nome, partidos, tamanho, pos, gosta, odeia, estilo, desc) { return { id: id, nome: nome, partidos: partidos, tamanho: tamanho, pos: pos, gosta: gosta, odeia: odeia, estilo: estilo || 'ideologica', desc: desc }; }
  PG.FACCOES = {
    br: [
      F('fpa', 'Frente Parlamentar da Agropecuária (bancada ruralista)', ['pl', 'pp', 'uniao', 'psd', 'rep', 'mdb', 'pode', 'novo', 'prd', 'avante'], 300, { e: 45, s: 40 }, ['petroleo', 'armas', 'abertura', 'reforma_trabalhista'], ['desmatamento', 'carbono', 'tarifas', 'controle_armas'], 'ideologica', 'A maior bancada do Congresso. Defende o agronegócio, o Código Florestal flexível e o marco temporal.'),
      F('fpe', 'Frente Parlamentar Evangélica', ['rep', 'pl', 'pp', 'uniao', 'psd', 'pode', 'mdb', 'avante'], 200, { e: 15, s: 85 }, ['escola_civica', 'penal'], ['aborto', 'casamento', 'drogas', 'eutanasia'], 'ideologica', 'Pauta de costumes: contra aborto, drogas e "ideologia de gênero". Vota em bloco em temas morais.'),
      F('bala', 'Frente Parlamentar da Segurança Pública (bancada da bala)', ['pl', 'uniao', 'pp', 'rep', 'novo', 'pode'], 150, { e: 20, s: 70 }, ['penal', 'armas'], ['drogas', 'cameras', 'controle_armas'], 'ideologica', 'Policiais e militares eleitos. Pauta de endurecimento penal e acesso a armas.'),
      F('centrao', 'Centrão', ['pp', 'uniao', 'psd', 'rep', 'mdb', 'pode', 'avante', 'prd', 'solid'], 250, { e: 15, s: 25 }, ['fundo_eleitoral'], ['anticorrupcao', 'transparencia'], 'fisiologica', 'Bloco sem programa: apoia quem distribui ministérios, cargos e emendas. Decide a maioria desde 1988.'),
      F('sindical', 'Bancada sindical e trabalhista', ['pt', 'pdt', 'psb', 'pcdob', 'psol', 'solid'], 70, { e: -55, s: 0 }, ['salario_minimo', 'jornada', 'sindical'], ['reforma_trabalhista', 'previdencia', 'privatizacao', 'reforma_adm'], 'ideologica', 'Ligada às centrais sindicais (CUT, Força Sindical).'),
      F('ambiental', 'Frente Parlamentar Ambientalista', ['pt', 'psol', 'rede', 'pv', 'psb', 'pdt'], 80, { e: -30, s: -50 }, ['desmatamento', 'renovaveis', 'carbono'], ['petroleo', 'armas'], 'ideologica', 'Defende a Amazônia, o clima e a transição energética.')
    ],
    us: [
      F('freedom', 'House Freedom Caucus', ['rep'], 32, { e: 80, s: 75, g: -70 }, ['corte_ir', 'imigracao_restr', 'armas', 'austeridade'], ['infra', 'renovaveis', 'saude_universal', 'regularizacao'], 'ideologica', 'Ala mais dura dos republicanos. Já derrubou um Speaker (2023) e trava orçamentos.'),
      F('mainstreet', 'Republican Main Street Caucus', ['rep'], 80, { e: 50, s: 35 }, ['corte_ir', 'defesa'], ['fortunas', 'renda_basica'], 'ideologica', 'Republicanos pragmáticos, focados em governar.'),
      F('progressive', 'Congressional Progressive Caucus', ['dem'], 95, { e: -60, s: -60 }, ['saude_universal', 'salario_minimo', 'fortunas', 'renovaveis', 'sindical'], ['austeridade', 'corte_ir', 'defesa'], 'ideologica', 'Ala esquerda dos democratas (Medicare for All, Green New Deal).'),
      F('newdem', 'New Democrat Coalition', ['dem'], 110, { e: 0, s: -35 }, ['abertura', 'infra', 'renovaveis'], ['tarifas', 'nacionalizacao'], 'ideologica', 'Democratas centristas e pró-mercado, a maior bancada interna do partido.'),
      F('bluedog', 'Blue Dog Coalition', ['dem'], 10, { e: 25, s: 15 }, ['lrf', 'defesa', 'teto'], ['renda_basica', 'fortunas'], 'ideologica', 'Democratas conservadores fiscais de distritos disputados.'),
      F('solvers', 'Problem Solvers Caucus', ['dem', 'rep'], 60, { e: 10, s: 0 }, ['infra', 'transparencia', 'anticorrupcao'], [], 'ideologica', 'Grupo bipartidário que busca acordos.')
    ],
    uk: [
      F('scg', 'Socialist Campaign Group', ['lab'], 25, { e: -75, s: -40 }, ['nacionalizacao', 'fortunas', 'sindical'], ['austeridade', 'privatizacao', 'defesa'], 'ideologica', 'Esquerda do Labour, herdeira de Tony Benn e Jeremy Corbyn.'),
      F('labgrowth', 'Labour Growth Group', ['lab'], 50, { e: 15, s: -10 }, ['infra', 'abertura', 'renovaveis'], ['tarifas'], 'ideologica', 'Trabalhistas focados em crescimento e planejamento urbano.'),
      F('onenation', 'One Nation Conservatives', ['con'], 60, { e: 25, s: 10, g: 30 }, ['infra', 'anticorrupcao'], ['austeridade'], 'ideologica', 'Conservadores moderados, tradição de Disraeli.'),
      F('erg', 'European Research Group', ['con', 'ref'], 30, { e: 70, s: 50, g: -85 }, ['corte_ir', 'imigracao_restr'], ['carbono', 'regularizacao'], 'ideologica', 'Eurocéticos duros que empurraram o Brexit.')
    ],
    de: [
      F('csu', 'CSU-Landesgruppe (bávaros)', ['cdu'], 44, { e: 25, s: 55, g: 20 }, ['penal', 'defesa', 'imigracao_restr'], ['drogas', 'carbono'], 'ideologica', 'Deputados da CSU bávara: votam juntos e negociam como bloco.'),
      F('mittelstand', 'Parlamentskreis Mittelstand', ['cdu'], 100, { e: 50, s: 20 }, ['corte_ir', 'reforma_trabalhista', 'teto'], ['fortunas', 'salario_minimo', 'sindical'], 'ideologica', 'Ala empresarial da CDU/CSU.'),
      F('seeheimer', 'Seeheimer Kreis', ['spd'], 40, { e: 0, s: 0 }, ['defesa', 'infra'], ['nacionalizacao'], 'ideologica', 'Ala pragmática e conservadora do SPD.'),
      F('pl_spd', 'Parlamentarische Linke', ['spd'], 50, { e: -50, s: -40 }, ['salario_minimo', 'fortunas', 'renovaveis'], ['austeridade', 'teto'], 'ideologica', 'Ala esquerda do SPD.')
    ],
    ar: [
      F('gobernadores', 'Deputados que respondem a governadores', ['pu', 'otros', 'ucr', 'fp'], 45, { e: 10, s: 10 }, ['infra'], ['austeridade'], 'fisiologica', 'Votam conforme o acordo de cada governador com a Casa Rosada: obras e repasses em troca de votos.'),
      F('kirchnerismo', 'Kirchnerismo (La Cámpora)', ['fp'], 50, { e: -70, s: -30, g: -40 }, ['nacionalizacao', 'controle_precos', 'transferencia'], ['privatizacao', 'abertura', 'austeridade'], 'ideologica', 'Ala dura do peronismo.'),
      F('dialoguistas', 'Bloco dialoguista', ['pro', 'ucr', 'pu'], 40, { e: 40, s: 0 }, ['reforma_trabalhista', 'privatizacao'], ['controle_precos'], 'ideologica', 'Oposição moderada que negocia lei a lei.')
    ],
    pt: [
      F('autarcas', 'Autarcas e baronatos regionais', ['psd', 'ps'], 40, { e: 0, s: 10 }, ['infra', 'habitacao'], ['austeridade'], 'fisiologica', 'Deputados ligados a presidentes de câmara: pedem obras para os seus concelhos.')
    ],
    es: [
      F('barones', 'Barões territoriais do PSOE', ['psoe'], 35, { e: -10, s: 0, g: -10 }, ['infra'], [], 'fisiologica', 'Presidentes autonômicos socialistas com peso nas votações.')
    ],
    it: [
      F('riformisti', 'Corrente riformista do PD', ['pd', 'az'], 30, { e: 10, s: -20 }, ['abertura', 'infra'], ['nacionalizacao'], 'ideologica', 'Ala centrista do PD.')
    ],
    fr: [], mx: [
      F('morenaduro', 'Ala dura de Morena', ['morena', 'pt'], 80, { e: -60, s: 10, g: -40 }, ['nacionalizacao', 'transferencia'], ['privatizacao', 'bc_autonomo'], 'ideologica', 'Defende a "Quarta Transformação" e o controle estatal da energia.')
    ]
  };

  PG.LOBBIES = [
    { id: 'empreiteira', nome: 'Grande construtora', quer: 'infra', grupo: 'empr', valor: [150, 500] },
    { id: 'banco', nome: 'Banco de investimento', quer: 'bc_autonomo', grupo: 'merc', valor: [100, 400] },
    { id: 'agro', nome: 'Associação de produtores rurais', quer: 'petroleo', contra: 'desmatamento', grupo: 'agro', valor: [80, 300] },
    { id: 'bigtech', nome: 'Plataforma digital estrangeira', contra: 'redes', grupo: 'empr', valor: [150, 600] },
    { id: 'armas', nome: 'Fabricante de armas', quer: 'armas', contra: 'controle_armas', grupo: 'empr', valor: [80, 250] },
    { id: 'petroleira', nome: 'Petroleira', quer: 'petroleo', contra: 'carbono', grupo: 'empr', valor: [150, 500] },
    { id: 'saude', nome: 'Operadora de planos de saúde', contra: 'saude_universal', grupo: 'empr', valor: [100, 350] }
  ];

  PG.NOMES_OPERACAO = ['Ponto Cego', 'Mão Dupla', 'Fiel da Balança', 'Lastro', 'Maré Baixa', 'Vaso Comunicante', 'Último Andar', 'Porta Giratória', 'Areia Movediça', 'Jogo Duplo', 'Mesa Posta', 'Livro Caixa', 'Sombra Longa', 'Ferro Velho', 'Pedra Angular'];
})();
