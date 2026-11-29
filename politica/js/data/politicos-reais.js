/* Elenco real no início do jogo (cargos conhecidos até 2025; o que mudou em 2026 é simulado).
   Pessoas reais: o jogo nunca lhes atribui crimes, escândalos, propinas, delações ou impeachment inventados.
   Elas envelhecem, se aposentam e são substituídas por sucessores fictícios com o passar dos anos.
   [nome, partido (id do jogo), ano de nascimento, papel, cargo, área do ministério ou casa]
   papel: chefe · vice · chefe_estado · pres_camara · pres_senado · lider_partido · lider_bancada · ministro · governador · figura */
PG.POLITICOS_REAIS = {
  br: [
    ['Luiz Inácio Lula da Silva', 'pt', 1945, 'chefe', 'Presidente da República', null, 'cenarioPT'],
    ['Geraldo Alckmin', 'psb', 1952, 'vice', 'Vice-presidente e ministro do Desenvolvimento, Indústria e Comércio', 'comercio', 'cenarioPT'],
    ['Fernando Haddad', 'pt', 1963, 'ministro', 'Ministro da Fazenda', 'fazenda', 'cenarioPT'],
    ['Gleisi Hoffmann', 'pt', 1965, 'ministro', 'Ministra das Relações Institucionais', 'governo', 'cenarioPT'],
    ['Rui Costa', 'pt', 1963, 'ministro', 'Ministro da Casa Civil', 'infra', 'cenarioPT'],
    ['Simone Tebet', 'mdb', 1970, 'ministro', 'Ministra do Planejamento', 'social', 'cenarioPT'],
    ['Marina Silva', 'rede', 1958, 'ministro', 'Ministra do Meio Ambiente', 'ambiente', 'cenarioPT'],
    ['Tarcísio de Freitas', 'rep', 1975, 'chefe', 'Presidente da República', null, 'cenarioDireita'],
    ['Tarcísio de Freitas', 'rep', 1975, 'governador', 'Governador de São Paulo', null, 'cenarioPT'],
    ['Hugo Motta', 'rep', 1989, 'pres_camara', 'Presidente da Câmara dos Deputados', 'camara'],
    ['Davi Alcolumbre', 'uniao', 1977, 'pres_senado', 'Presidente do Senado Federal', 'senado'],
    ['Arthur Lira', 'pp', 1969, 'figura', 'Deputado federal, ex-presidente da Câmara', 'camara'],
    ['Rodrigo Pacheco', 'psd', 1976, 'figura', 'Senador, ex-presidente do Senado', 'senado'],
    ['Ciro Nogueira', 'pp', 1968, 'lider_partido', 'Senador e presidente nacional do PP', 'senado'],
    ['Gilberto Kassab', 'psd', 1960, 'lider_partido', 'Presidente nacional do PSD', null],
    ['Valdemar Costa Neto', 'pl', 1949, 'lider_partido', 'Presidente nacional do PL', null],
    ['Edinho Silva', 'pt', 1965, 'lider_partido', 'Presidente nacional do PT', null],
    ['Baleia Rossi', 'mdb', 1972, 'lider_partido', 'Deputado federal e presidente nacional do MDB', 'camara'],
    ['Antonio Rueda', 'uniao', 1970, 'lider_partido', 'Presidente nacional do União Brasil', null],
    ['Marcos Pereira', 'rep', 1972, 'lider_partido', 'Deputado federal e presidente nacional do Republicanos', 'camara'],
    ['Sóstenes Cavalcante', 'pl', 1975, 'lider_bancada', 'Líder do PL na Câmara', 'camara'],
    ['Lindbergh Farias', 'pt', 1969, 'lider_bancada', 'Líder do PT na Câmara', 'camara'],
    ['Nikolas Ferreira', 'pl', 1996, 'figura', 'Deputado federal', 'camara'],
    ['Guilherme Boulos', 'psol', 1982, 'figura', 'Deputado federal licenciado, ministro da Secretaria-Geral da Presidência', 'camara'],
    ['Romeu Zema', 'novo', 1964, 'governador', 'Governador de Minas Gerais', null],
    ['Ratinho Júnior', 'psd', 1981, 'governador', 'Governador do Paraná', null],
    ['Ronaldo Caiado', 'uniao', 1949, 'governador', 'Governador de Goiás', null],
    ['Eduardo Leite', 'psd', 1985, 'governador', 'Governador do Rio Grande do Sul', null],
    ['Michelle Bolsonaro', 'pl', 1982, 'figura', 'Presidente do PL Mulher', null]
  ],
  us: [
    ['Donald Trump', 'rep', 1946, 'chefe', 'Presidente dos Estados Unidos', null],
    ['JD Vance', 'rep', 1984, 'vice', 'Vice-presidente e presidente do Senado', 'senado'],
    ['Mike Johnson', 'rep', 1972, 'pres_camara', 'Speaker of the House', 'camara'],
    ['John Thune', 'rep', 1961, 'lider_bancada', 'Líder da maioria no Senado', 'senado'],
    ['Steve Scalise', 'rep', 1965, 'lider_bancada', 'Líder da maioria na Câmara', 'camara'],
    ['Hakeem Jeffries', 'dem', 1970, 'lider_bancada', 'Líder democrata na Câmara', 'camara'],
    ['Chuck Schumer', 'dem', 1950, 'lider_bancada', 'Líder democrata no Senado', 'senado'],
    ['Marco Rubio', 'rep', 1971, 'ministro', 'Secretário de Estado', 'exterior'],
    ['Scott Bessent', 'rep', 1962, 'ministro', 'Secretário do Tesouro', 'fazenda'],
    ['Pete Hegseth', 'rep', 1980, 'ministro', 'Secretário de Defesa (Guerra)', 'defesa'],
    ['Alexandria Ocasio-Cortez', 'dem', 1989, 'figura', 'Deputada por Nova York', 'camara'],
    ['Bernie Sanders', 'dem', 1941, 'figura', 'Senador por Vermont (independente)', 'senado'],
    ['Gavin Newsom', 'dem', 1967, 'governador', 'Governador da Califórnia', null],
    ['Ron DeSantis', 'rep', 1978, 'governador', 'Governador da Flórida', null],
    ['Josh Shapiro', 'dem', 1973, 'governador', 'Governador da Pensilvânia', null],
    ['Jim Jordan', 'rep', 1964, 'figura', 'Deputado por Ohio, presidente da Comissão de Justiça', 'camara']
  ],
  pt: [
    ['Luís Montenegro', 'psd', 1973, 'chefe', 'Primeiro-Ministro', null],
    ['José Pedro Aguiar-Branco', 'psd', 1957, 'pres_camara', 'Presidente da Assembleia da República', 'camara'],
    ['Joaquim Miranda Sarmento', 'psd', 1978, 'ministro', 'Ministro de Estado e das Finanças', 'fazenda'],
    ['Paulo Rangel', 'psd', 1968, 'ministro', 'Ministro de Estado e dos Negócios Estrangeiros', 'exterior'],
    ['Nuno Melo', 'cds', 1966, 'ministro', 'Ministro de Estado e da Defesa Nacional', 'defesa'],
    ['Hugo Soares', 'psd', 1983, 'lider_bancada', 'Líder parlamentar do PSD', 'camara'],
    ['André Ventura', 'chega', 1983, 'lider_partido', 'Presidente do Chega', 'camara'],
    ['José Luís Carneiro', 'ps', 1971, 'lider_partido', 'Secretário-geral do PS', 'camara'],
    ['Rui Tavares', 'livre', 1972, 'lider_partido', 'Deputado e porta-voz do Livre', 'camara'],
    ['Paulo Raimundo', 'pcp', 1976, 'lider_partido', 'Secretário-geral do PCP', 'camara'],
    ['Mariana Mortágua', 'be', 1986, 'figura', 'Dirigente do Bloco de Esquerda', null],
    ['Pedro Nuno Santos', 'ps', 1977, 'figura', 'Ex-secretário-geral do PS', null],
    ['Carlos Moedas', 'psd', 1970, 'governador', 'Presidente da Câmara Municipal de Lisboa', null]
  ],
  fr: [
    ['Emmanuel Macron', 'ren', 1977, 'chefe_estado', 'Presidente da República', null],
    ['Sébastien Lecornu', 'ren', 1986, 'chefe', 'Primeiro-ministro', null],
    ['Yaël Braun-Pivet', 'ren', 1970, 'pres_camara', 'Presidente da Assembleia Nacional', 'camara'],
    ['Gérard Larcher', 'lr', 1949, 'pres_senado', 'Presidente do Senado', 'senado'],
    ['Gabriel Attal', 'ren', 1989, 'lider_partido', 'Secretário-geral do Renaissance', 'camara'],
    ['Jordan Bardella', 'rn', 1995, 'lider_partido', 'Presidente do Rassemblement National', null],
    ['Marine Le Pen', 'rn', 1968, 'lider_bancada', 'Líder do RN na Assembleia', 'camara'],
    ['Jean-Luc Mélenchon', 'lfi', 1951, 'lider_partido', 'Fundador da La France Insoumise', null],
    ['Olivier Faure', 'ps', 1968, 'lider_partido', 'Primeiro-secretário do PS', 'camara'],
    ['Bruno Retailleau', 'lr', 1960, 'lider_partido', 'Presidente de Les Républicains', 'senado'],
    ['Édouard Philippe', 'hor', 1970, 'lider_partido', 'Presidente do Horizons e prefeito do Havre', null],
    ['François Bayrou', 'modem', 1951, 'lider_partido', 'Presidente do MoDem', null],
    ['Marine Tondelier', 'eco', 1986, 'lider_partido', 'Secretária nacional dos Écologistes', null],
    ['Fabien Roussel', 'pcf', 1969, 'lider_partido', 'Secretário nacional do PCF', null]
  ],
  de: [
    ['Friedrich Merz', 'cdu', 1955, 'chefe', 'Chanceler Federal', null],
    ['Frank-Walter Steinmeier', 'spd', 1956, 'chefe_estado', 'Presidente Federal', null],
    ['Lars Klingbeil', 'spd', 1978, 'vice', 'Vice-chanceler e ministro das Finanças', 'fazenda'],
    ['Julia Klöckner', 'cdu', 1972, 'pres_camara', 'Presidente do Bundestag', 'camara'],
    ['Jens Spahn', 'cdu', 1980, 'lider_bancada', 'Líder da bancada CDU/CSU', 'camara'],
    ['Markus Söder', 'cdu', 1967, 'governador', 'Ministro-presidente da Baviera e líder da CSU', null],
    ['Boris Pistorius', 'spd', 1960, 'ministro', 'Ministro da Defesa', 'defesa'],
    ['Johann Wadephul', 'cdu', 1963, 'ministro', 'Ministro das Relações Exteriores', 'exterior'],
    ['Bärbel Bas', 'spd', 1968, 'ministro', 'Ministra do Trabalho', 'trabalho'],
    ['Alice Weidel', 'afd', 1979, 'lider_partido', 'Copresidente da AfD e líder da bancada', 'camara'],
    ['Tino Chrupalla', 'afd', 1975, 'lider_partido', 'Copresidente da AfD', 'camara'],
    ['Heidi Reichinnek', 'linke', 1988, 'lider_bancada', 'Líder da bancada de Die Linke', 'camara'],
    ['Katharina Dröge', 'gruene', 1984, 'lider_bancada', 'Colíder da bancada dos Verdes', 'camara'],
    ['Hendrik Wüst', 'cdu', 1975, 'governador', 'Ministro-presidente da Renânia do Norte-Vestfália', null]
  ],
  es: [
    ['Pedro Sánchez', 'psoe', 1972, 'chefe', 'Presidente do Governo', null],
    ['Felipe VI', null, 1968, 'chefe_estado', 'Rei da Espanha', null],
    ['Yolanda Díaz', 'sumar', 1971, 'vice', 'Vice-presidente e ministra do Trabalho', 'trabalho'],
    ['María Jesús Montero', 'psoe', 1966, 'ministro', 'Vice-presidente e ministra da Fazenda', 'fazenda'],
    ['Francina Armengol', 'psoe', 1971, 'pres_camara', 'Presidente do Congresso dos Deputados', 'camara'],
    ['Alberto Núñez Feijóo', 'pp', 1961, 'lider_partido', 'Presidente do Partido Popular', 'camara'],
    ['Santiago Abascal', 'vox', 1976, 'lider_partido', 'Presidente do Vox', 'camara'],
    ['Isabel Díaz Ayuso', 'pp', 1978, 'governador', 'Presidente da Comunidade de Madri', null],
    ['Carles Puigdemont', 'junts', 1962, 'lider_partido', 'Presidente do Junts', null],
    ['Gabriel Rufián', 'erc', 1982, 'lider_bancada', 'Porta-voz da ERC no Congresso', 'camara'],
    ['Ione Belarra', 'podemos', 1987, 'lider_partido', 'Secretária-geral do Podemos', 'camara']
  ],
  it: [
    ['Giorgia Meloni', 'fdi', 1977, 'chefe', 'Presidente do Conselho de Ministros', null],
    ['Sergio Mattarella', null, 1941, 'chefe_estado', 'Presidente da República', null],
    ['Matteo Salvini', 'lega', 1973, 'vice', 'Vice-premiê, ministro da Infraestrutura e líder da Lega', 'infra'],
    ['Antonio Tajani', 'fi', 1953, 'vice', 'Vice-premiê, chanceler e líder da Forza Italia', 'exterior'],
    ['Giancarlo Giorgetti', 'lega', 1966, 'ministro', 'Ministro da Economia', 'fazenda'],
    ['Guido Crosetto', 'fdi', 1963, 'ministro', 'Ministro da Defesa', 'defesa'],
    ['Lorenzo Fontana', 'lega', 1980, 'pres_camara', 'Presidente da Câmara dos Deputados', 'camara'],
    ['Ignazio La Russa', 'fdi', 1947, 'pres_senado', 'Presidente do Senado', 'senado'],
    ['Elly Schlein', 'pd', 1985, 'lider_partido', 'Secretária do Partido Democrático', 'camara'],
    ['Giuseppe Conte', 'm5s', 1964, 'lider_partido', 'Presidente do Movimento 5 Estrelas', 'camara'],
    ['Carlo Calenda', 'az', 1973, 'lider_partido', 'Líder da Azione', 'senado'],
    ['Matteo Renzi', 'az', 1975, 'figura', 'Líder da Italia Viva, senador', 'senado']
  ],
  uk: [
    ['Keir Starmer', 'lab', 1962, 'chefe', 'Primeiro-ministro', null],
    ['Charles III', null, 1948, 'chefe_estado', 'Rei do Reino Unido', null],
    ['Rachel Reeves', 'lab', 1979, 'ministro', 'Chancellor of the Exchequer', 'fazenda'],
    ['David Lammy', 'lab', 1972, 'vice', 'Vice-primeiro-ministro e secretário de Justiça', 'seguranca'],
    ['Yvette Cooper', 'lab', 1969, 'ministro', 'Secretária de Relações Exteriores', 'exterior'],
    ['Shabana Mahmood', 'lab', 1980, 'ministro', 'Secretária do Interior', 'seguranca'],
    ['Lindsay Hoyle', null, 1957, 'pres_camara', 'Speaker da Câmara dos Comuns', 'camara'],
    ['Kemi Badenoch', 'con', 1980, 'lider_partido', 'Líder do Partido Conservador e da oposição', 'camara'],
    ['Nigel Farage', 'ref', 1964, 'lider_partido', 'Líder do Reform UK', 'camara'],
    ['Ed Davey', 'ld', 1965, 'lider_partido', 'Líder dos Liberal Democrats', 'camara'],
    ['Stephen Flynn', 'snp', 1988, 'lider_bancada', 'Líder do SNP em Westminster', 'camara'],
    ['Andy Burnham', 'lab', 1970, 'governador', 'Prefeito da Grande Manchester', null],
    ['Sadiq Khan', 'lab', 1970, 'governador', 'Prefeito de Londres', null]
  ],
  ar: [
    ['Javier Milei', 'lla', 1970, 'chefe', 'Presidente da Nação', null],
    ['Victoria Villarruel', 'lla', 1975, 'vice', 'Vice-presidente e presidente do Senado', 'senado'],
    ['Karina Milei', 'lla', 1972, 'ministro', 'Secretária-geral da Presidência', 'governo'],
    ['Luis Caputo', 'lla', 1965, 'ministro', 'Ministro da Economia', 'fazenda'],
    ['Patricia Bullrich', 'lla', 1956, 'lider_bancada', 'Senadora e líder do bloco governista', 'senado'],
    ['Martín Menem', 'lla', 1984, 'pres_camara', 'Presidente da Câmara dos Deputados', 'camara'],
    ['Axel Kicillof', 'fp', 1971, 'governador', 'Governador da Província de Buenos Aires', null],
    ['Mauricio Macri', 'pro', 1959, 'lider_partido', 'Presidente do PRO, ex-presidente', null],
    ['Maximiliano Pullaro', 'pu', 1977, 'governador', 'Governador de Santa Fe', null],
    ['Martín Llaryora', 'pu', 1972, 'governador', 'Governador de Córdoba', null],
    ['Myriam Bregman', 'fit', 1972, 'lider_bancada', 'Deputada da Frente de Izquierda', 'camara'],
    ['Sergio Massa', 'fp', 1972, 'figura', 'Ex-ministro da Economia', null]
  ],
  mx: [
    ['Claudia Sheinbaum', 'morena', 1962, 'chefe', 'Presidenta da República', null],
    ['Rosa Icela Rodríguez', 'morena', 1966, 'ministro', 'Secretária de Governo', 'governo'],
    ['Marcelo Ebrard', 'morena', 1959, 'ministro', 'Secretário de Economia', 'comercio'],
    ['Ricardo Monreal', 'morena', 1960, 'lider_bancada', 'Coordenador de Morena na Câmara', 'camara'],
    ['Adán Augusto López', 'morena', 1963, 'lider_bancada', 'Coordenador de Morena no Senado', 'senado'],
    ['Luisa María Alcalde', 'morena', 1987, 'lider_partido', 'Presidenta nacional de Morena', null],
    ['Clara Brugada', 'morena', 1963, 'governador', 'Chefe de Governo da Cidade do México', null],
    ['Jorge Romero', 'pan', 1974, 'lider_partido', 'Presidente nacional do PAN', null],
    ['Alejandro Moreno', 'pri', 1975, 'lider_partido', 'Presidente nacional do PRI, senador', 'senado'],
    ['Samuel García', 'mc', 1987, 'governador', 'Governador de Nuevo León', null],
    ['Xóchitl Gálvez', 'pan', 1963, 'figura', 'Ex-candidata presidencial', null],
    ['Gerardo Fernández Noroña', 'pt', 1960, 'figura', 'Senador do PT', 'senado']
  ]
};

// Titulares reais de cargos internacionais em 2025 (os que seguem em 2027). [nome, país, nascimento, fim do mandato em t]
PG.ORGS_REAIS = {
  otan: ['Mark Rutte', 'nl', 1967, 31], fmi: ['Kristalina Georgieva', 'ue', 1953, 33], bm: ['Ajay Banga', 'us', 1959, 17],
  omc: ['Ngozi Okonjo-Iweala', 'mundo', 1954, 31], oms: ['Tedros Adhanom Ghebreyesus', 'mundo', 1965, 7]
};
PG.UE_REAIS = { comissao: ['Ursula von der Leyen', 1958], conselho: ['António Costa', 1961], pe: ['Roberta Metsola', 1979] };

/* O que cada função pode fazer (aparece no perfil de cada político). */
PG.FUNCOES = {
  chefe: 'Chefia o governo: envia projetos de qualquer tema, monta o ministério, distribui cargos, envia o orçamento e, no presidencialismo, sanciona ou veta leis.',
  vice: 'Substitui o titular em viagens, doenças, renúncia ou impeachment. Costuma acumular um ministério e articular com o Congresso.',
  chefe_estado: 'Chefe de Estado: promulga leis, representa o país e, conforme o sistema, nomeia o primeiro-ministro, veta leis ou dissolve o Parlamento.',
  pres_camara: 'Decide a pauta: o que vai a voto e o que fica na gaveta. No Brasil, decide sozinho se um pedido de impeachment começa a tramitar.',
  pres_senado: 'Comanda a pauta do Senado e as sessões do Congresso. No impeachment, o julgamento é presidido pelo presidente do Supremo.',
  lider_partido: 'Comanda o partido: escolhe candidatos, decide alianças e se o partido entra ou sai do governo.',
  lider_bancada: 'Orienta o voto da bancada em plenário e negocia cargos e emendas em nome dela.',
  ministro: 'Comanda uma pasta: só propõe e executa dentro da sua área e responde ao chefe de governo, que pode demiti-lo.',
  governador: 'Governa um estado, província ou cidade. Pesa nas eleições nacionais e controla votos de deputados da sua região.',
  figura: 'Parlamentar ou liderança com peso próprio na opinião pública e nos bastidores.'
};

// Outras autoridades reais (bancos centrais e cortes supremas) em 2025. [nome, nascimento, fim do mandato em t (meses desde jan/2027)]
PG.BC_REAIS = { br: ['Gabriel Galípolo', 1982, 23], euro: ['Christine Lagarde', 1956, 9], uk: ['Andrew Bailey', 1959, 6] };
PG.CORTES_REAIS = { br: ['Edson Fachin', 1958, 20], us: ['John Roberts', 1955, 999] };
