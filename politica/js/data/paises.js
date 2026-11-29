/* Países jogáveis (com Parlamento completo) e países simulados em segundo plano.
   Dados econômicos aproximados de 2025 (FMI/World Economic Outlook, bancos centrais).
   Cadeiras aproximadas da composição de 2025. Eleições de 2026 são simuladas no início do jogo.
   t = meses desde janeiro de 2027. */
(function () {
  var I = {}; PG.IDEOLOGIAS.forEach(function (x) { I[x.id] = x; });
  function P(id, sigla, nome, ideo, cor, cad, sen, extra) {
    var base = I[ideo].pos, d = (extra && extra.d) || {};
    var p = { id: id, sigla: sigla, nome: nome, ideo: ideo, cor: cor, cad: cad, sen: sen || 0,
      pos: { e: base.e + (d.e || 0), s: base.s + (d.s || 0), a: base.a + (d.a || 0), g: base.g + (d.g || 0) } };
    if (extra) for (var k in extra) if (k !== 'd') p[k] = extra[k];
    return p;
  }
  // cargo: [id, título, nível, tipo, acesso, calendário, mandato(meses), prestígio mínimo, extra]
  function C(arr) {
    return arr.map(function (c) {
      var o = { id: c[0], titulo: c[1], nivel: c[2], tipo: c[3], acesso: c[4], cal: c[5], mandato: c[6], prest: c[7] };
      if (c[8]) for (var k in c[8]) o[k] = c[8][k];
      return o;
    });
  }
  var UE_CARGOS = C([
    ['eurodeputado', 'Eurodeputado(a) — Parlamento Europeu', 3, 'eu_mep', 'eleicao', 'europeia', 60, 30],
    ['comissario', 'Comissário(a) Europeu(eia)', 5, 'eu_comissario', 'nomeacao', null, 60, 65, { req: ['ministro', 'chefe_gov', 'eurodeputado', 'pres_casa'] }],
    ['pres_pe', 'Presidente do Parlamento Europeu', 5, 'eu_pres_pe', 'interna', null, 30, 65, { req: ['eurodeputado'], exigeAtual: 'eurodeputado' }],
    ['pres_comissao', 'Presidente da Comissão Europeia', 6, 'eu_pres_com', 'indicacao', null, 60, 80, { req: ['chefe_gov', 'comissario', 'ministro'] }],
    ['pres_conselho', 'Presidente do Conselho Europeu', 6, 'eu_pres_cons', 'indicacao', null, 30, 80, { req: ['chefe_gov'] }]
  ]);
  PG.UE_CARGOS = UE_CARGOS;

  PG.PAISES = [
    // ================= BRASIL =================
    { id: 'br', nome: 'Brasil', bandeira: '🇧🇷', lang: 'pt', regiao: 'América do Sul', sistema: 'presidencial', federal: true, moeda: 'real',
      pop: 213, otan: false, ue: false, euro: false, p5: false, idh: 0.786,
      eco: { pib: 2170, cres: 2.3, inf: 5.0, des: 6.0, divida: 78, deficit: 8.0, juros: 15.0, juroImplicito: 10.3, gini: 51.6, meta: 3.0, potencial: 2.0, uNat: 7.0, juroNeutro: 5.0, ancora: 4.3, emergente: true },
      camara: { nome: 'Câmara dos Deputados', total: 513 }, senado: { nome: 'Senado Federal', total: 81 },
      chefeGov: 'Presidente da República', chefeEstado: 'Presidente da República', bc: 'Banco Central do Brasil', corte: 'Supremo Tribunal Federal',
      leg: { etapas: [{ casa: 'camara' }, { casa: 'senado' }], sancao: 'presidente', derrubada: 'absoluta', pec: '3/5', mp: true, prazoSancao: '15 dias úteis (sanção tácita se não houver manifestação)' },
      cal: { municipal: { t: 21, cada: 48 }, geral: { t: 45, cada: 48 } },
      cenario2026: 'geral',
      partidos: [
        P('pl', 'PL', 'Partido Liberal', 'conservadorismo', '#1e40af', 88, 14, { d: { s: 15, a: 10, g: -25 } }),
        P('pt', 'PT', 'Partido dos Trabalhadores', 'trabalhismo', '#c81e1e', 67, 9, { d: { s: -30 } }),
        P('uniao', 'UNIÃO', 'União Brasil', 'centrao', '#0f6cbd', 59, 7, { d: { e: 15 } }),
        P('pp', 'PP', 'Progressistas', 'centrao', '#3b82f6', 50, 7, { d: { e: 15, s: 15 } }),
        P('psd', 'PSD', 'Partido Social Democrático', 'centrao', '#eab308', 45, 14),
        P('rep', 'REPUBLICANOS', 'Republicanos', 'conservadorismo', '#0e7490', 44, 4, { d: { e: -10, s: 10 } }),
        P('mdb', 'MDB', 'Movimento Democrático Brasileiro', 'centrao', '#16a34a', 44, 11, { d: { s: -5 } }),
        P('pdt', 'PDT', 'Partido Democrático Trabalhista', 'trabalhismo', '#dc2626', 17, 3),
        P('psb', 'PSB', 'Partido Socialista Brasileiro', 'socialdemocracia', '#f59e0b', 15, 4, { d: { g: -25 } }),
        P('pode', 'PODE', 'Podemos', 'centrao', '#0891b2', 15, 4),
        P('psol', 'PSOL', 'Partido Socialismo e Liberdade', 'socialismo', '#facc15', 13, 0),
        P('psdb', 'PSDB', 'Partido da Social Democracia Brasileira', 'liberalsocial', '#2563eb', 13, 3, { d: { g: -30 } }),
        P('pcdob', 'PCdoB', 'Partido Comunista do Brasil', 'comunismo', '#991b1b', 8, 0, { d: { a: -50 } }),
        P('avante', 'AVANTE', 'Avante', 'centrao', '#f97316', 8, 0),
        P('prd', 'PRD', 'Partido Renovação Democrática', 'centrao', '#1d4ed8', 6, 0, { d: { s: 15 } }),
        P('novo', 'NOVO', 'Partido Novo', 'neoliberalismo', '#f97316', 5, 1, { d: { s: 25, g: -20 } }),
        P('solid', 'SD', 'Solidariedade', 'centrao', '#ea580c', 5, 0, { d: { e: -20 } }),
        P('cid', 'CID', 'Cidadania', 'liberalsocial', '#ec4899', 5, 0, { d: { g: -30 } }),
        P('pv', 'PV', 'Partido Verde', 'verde', '#22c55e', 4, 0, { d: { g: -30 } }),
        P('rede', 'REDE', 'Rede Sustentabilidade', 'verde', '#14b8a6', 2, 0, { d: { g: -30 } })
      ],
      cargos: C([
        ['vereador', 'Vereador(a)', 1, 'leg_local', 'eleicao', 'municipal', 48, 0, { casaLocal: 'Câmara Municipal' }],
        ['prefeito', 'Prefeito(a)', 2, 'exec_local', 'eleicao', 'municipal', 48, 20],
        ['dep_estadual', 'Deputado(a) Estadual', 2, 'leg_reg', 'eleicao', 'geral', 48, 15, { casaLocal: 'Assembleia Legislativa' }],
        ['dep_federal', 'Deputado(a) Federal', 3, 'leg_nac', 'eleicao', 'geral', 48, 30],
        ['senador', 'Senador(a) da República', 4, 'leg_sup', 'eleicao', 'geral', 96, 50],
        ['governador', 'Governador(a) de Estado', 4, 'exec_reg', 'eleicao', 'geral', 48, 45],
        ['ministro', 'Ministro(a) de Estado', 4, 'ministro', 'nomeacao', null, 0, 45],
        ['pres_camara', 'Presidente da Câmara dos Deputados', 5, 'pres_casa', 'interna', null, 24, 60, { exigeAtual: 'dep_federal', casa: 'camara' }],
        ['pres_senado', 'Presidente do Senado Federal', 5, 'pres_casa', 'interna', null, 24, 60, { exigeAtual: 'senador', casa: 'senado' }],
        ['presidente', 'Presidente da República', 6, 'chefe_ambos', 'eleicao', 'geral', 48, 65, { turnos: 2, limite: 2 }]
      ]),
      leis: ['iva', 'isencao_ir', 'lrf', 'bc_autonomo', 'transferencia', 'saude_universal', 'previdencia', 'salario_minimo', 'reforma_trabalhista', 'habitacao', 'controle_armas', 'anticorrupcao', 'casamento', 'transparencia', 'fundo_eleitoral', 'saneamento', 'educacao', 'desmatamento'],
      bases: ['São Paulo', 'Minas Gerais', 'Rio de Janeiro', 'Bahia', 'Pernambuco', 'Rio Grande do Sul', 'Paraná', 'Ceará', 'Pará', 'Goiás'] },

    // ================= PORTUGAL =================
    { id: 'pt', nome: 'Portugal', bandeira: '🇵🇹', lang: 'ptpt', regiao: 'Europa', sistema: 'semipresidencial', federal: false, moeda: 'euro',
      pop: 10.6, otan: true, ue: true, euro: true, p5: false, idh: 0.874,
      eco: { pib: 310, cres: 1.9, inf: 2.3, des: 6.4, divida: 94, deficit: -0.3, juros: 2.0, gini: 33.0, meta: 2.0, potencial: 1.8, uNat: 6.3, juroNeutro: 0.5, ancora: 2.0 },
      camara: { nome: 'Assembleia da República', total: 230 }, senado: null,
      chefeGov: 'Primeiro-Ministro', chefeEstado: 'Presidente da República', bc: 'Banco Central Europeu', corte: 'Tribunal Constitucional',
      leg: { etapas: [{ casa: 'camara' }], sancao: 'veto_fraco', derrubada: 'absoluta', prazoSancao: '20 dias para promulgar ou vetar' },
      cal: { municipal: { t: 33, cada: 48 }, legislativa: { t: 28, cada: 48 }, presidencial: { t: 48, cada: 60 }, europeia: { t: 29, cada: 60 } },
      cenario2026: 'presidencial',
      partidos: [
        P('psd', 'PSD', 'Partido Social Democrata', 'democraciacrista', '#f97316', 89, 0, { d: { e: 10 }, grupoUE: 'ppe' }),
        P('chega', 'CH', 'Chega', 'nacionalpopulismo', '#1e3a8a', 60, 0, { grupoUE: 'pfe' }),
        P('ps', 'PS', 'Partido Socialista', 'socialdemocracia', '#ec4899', 58, 0, { grupoUE: 'sd' }),
        P('il', 'IL', 'Iniciativa Liberal', 'neoliberalismo', '#06b6d4', 9, 0, { d: { s: -25 }, grupoUE: 'renew' }),
        P('livre', 'L', 'Livre', 'verde', '#84cc16', 6, 0, { grupoUE: 'verdes' }),
        P('pcp', 'PCP', 'Partido Comunista Português (CDU)', 'comunismo', '#b91c1c', 3, 0, { d: { a: -40 }, grupoUE: 'esquerda' }),
        P('cds', 'CDS', 'CDS – Partido Popular', 'democraciacrista', '#0ea5e9', 2, 0, { d: { s: 15 }, grupoUE: 'ppe' }),
        P('be', 'BE', 'Bloco de Esquerda', 'socialismo', '#dc2626', 1, 0, { grupoUE: 'esquerda' }),
        P('pan', 'PAN', 'Pessoas–Animais–Natureza', 'verde', '#10b981', 1, 0, { grupoUE: 'verdes' }),
        P('jpp', 'JPP', 'Juntos pelo Povo', 'centrao', '#a3a3a3', 1, 0, { grupoUE: 'ni' })
      ],
      cargos: C([
        ['vereador', 'Vereador(a) municipal', 1, 'leg_local', 'eleicao', 'municipal', 48, 0, { casaLocal: 'Assembleia Municipal' }],
        ['pres_camara_mun', 'Presidente de Câmara Municipal', 2, 'exec_local', 'eleicao', 'municipal', 48, 20],
        ['deputado', 'Deputado(a) à Assembleia da República', 3, 'leg_nac', 'eleicao', 'legislativa', 48, 25],
        ['sec_estado', 'Secretário(a) de Estado', 3, 'min_junior', 'nomeacao', null, 0, 35],
        ['ministro', 'Ministro(a)', 4, 'ministro', 'nomeacao', null, 0, 45],
        ['pres_ar', 'Presidente da Assembleia da República', 5, 'pres_casa', 'interna', null, 48, 60, { exigeAtual: 'deputado', casa: 'camara' }],
        ['pm', 'Primeiro(a)-Ministro(a)', 6, 'chefe_gov', 'governo', 'legislativa', 48, 60],
        ['pr', 'Presidente da República', 6, 'chefe_estado', 'eleicao', 'presidencial', 60, 75, { turnos: 2, limite: 2, poderes: 'moderador' }]
      ]).concat(UE_CARGOS),
      leis: ['saude_universal', 'casamento', 'aborto', 'drogas', 'eutanasia', 'bc_autonomo', 'transparencia', 'anticorrupcao', 'controle_armas', 'salario_minimo', 'renovaveis', 'regularizacao', 'redes'],
      bases: ['Lisboa', 'Porto', 'Braga', 'Setúbal', 'Aveiro', 'Coimbra', 'Faro', 'Leiria'] },

    // ================= ESTADOS UNIDOS =================
    { id: 'us', nome: 'Estados Unidos', bandeira: '🇺🇸', lang: 'en', regiao: 'América do Norte', sistema: 'presidencial', federal: true, moeda: 'dólar',
      pop: 340, otan: true, ue: false, euro: false, p5: true, idh: 0.927,
      eco: { pib: 30300, cres: 2.0, inf: 2.8, des: 4.3, divida: 121, deficit: 6.2, juros: 3.9, juroImplicito: 3.3, gini: 41.3, meta: 2.0, potencial: 1.9, uNat: 4.2, juroNeutro: 0.9, ancora: 2.4, reserva: true },
      camara: { nome: 'Câmara dos Representantes', total: 435 }, senado: { nome: 'Senado', total: 100, cloture: 60 },
      chefeGov: 'Presidente', chefeEstado: 'Presidente', bc: 'Federal Reserve', corte: 'Suprema Corte',
      leg: { etapas: [{ casa: 'camara' }, { casa: 'senado' }], sancao: 'presidente', derrubada: '2/3', decreto: 'ordem executiva', prazoSancao: '10 dias' },
      cal: { municipal: { t: 10, cada: 48 }, geral: { t: 22, cada: 24 }, presidencial: { t: 22, cada: 48 } },
      cenario2026: 'midterm',
      partidos: [
        P('rep', 'GOP', 'Partido Republicano', 'conservadorismo', '#dc2626', 220, 53, { d: { g: -45, a: 10, s: 10 } }),
        P('dem', 'DEM', 'Partido Democrata', 'liberalsocial', '#2563eb', 215, 47, { d: { e: -25, s: -10, g: -15 } })
      ],
      cargos: C([
        ['vereador', 'Membro do City Council', 1, 'leg_local', 'eleicao', 'municipal', 48, 0, { casaLocal: 'City Council' }],
        ['prefeito', 'Prefeito(a) (Mayor)', 2, 'exec_local', 'eleicao', 'municipal', 48, 20],
        ['dep_estadual', 'Deputado(a) estadual (State Representative)', 2, 'leg_reg', 'eleicao', 'geral', 24, 15, { casaLocal: 'State House' }],
        ['dep_federal', 'Deputado(a) federal (U.S. Representative)', 3, 'leg_nac', 'eleicao', 'geral', 24, 30],
        ['senador', 'Senador(a) dos EUA', 4, 'leg_sup', 'eleicao', 'geral', 72, 50],
        ['governador', 'Governador(a)', 4, 'exec_reg', 'eleicao', 'geral', 48, 45],
        ['ministro', 'Secretário(a) do Gabinete (confirmação do Senado)', 4, 'ministro', 'nomeacao', null, 0, 45, { sabatina: true }],
        ['pres_camara', 'Speaker of the House', 5, 'pres_casa', 'interna', null, 24, 60, { exigeAtual: 'dep_federal', casa: 'camara' }],
        ['presidente', 'Presidente dos Estados Unidos', 6, 'chefe_ambos', 'eleicao', 'presidencial', 48, 65, { turnos: 1, limite: 2, primarias: true, colegio: true }]
      ]),
      leis: ['corte_ir', 'bc_autonomo', 'defesa', 'armas', 'anticorrupcao', 'transparencia', 'tarifas', 'petroleo', 'imigracao_restr'],
      bases: ['Califórnia', 'Texas', 'Flórida', 'Nova York', 'Pensilvânia', 'Ohio', 'Geórgia', 'Michigan', 'Arizona', 'Wisconsin'] },

    // ================= FRANÇA =================
    { id: 'fr', nome: 'França', bandeira: '🇫🇷', lang: 'fr', regiao: 'Europa', sistema: 'semipresidencial', federal: false, moeda: 'euro',
      pop: 68.6, otan: true, ue: true, euro: true, p5: true, idh: 0.910,
      eco: { pib: 3200, cres: 0.8, inf: 1.0, des: 7.6, divida: 116, deficit: 5.4, juros: 2.0, gini: 31.5, meta: 2.0, potencial: 1.1, uNat: 7.3, juroNeutro: 0.5, ancora: 1.6 },
      camara: { nome: 'Assembleia Nacional', total: 577 }, senado: { nome: 'Senado', total: 348, revisora: true },
      chefeGov: 'Primeiro-Ministro', chefeEstado: 'Presidente da República', bc: 'Banco Central Europeu', corte: 'Conselho Constitucional',
      leg: { etapas: [{ casa: 'camara' }, { casa: 'senado', revisora: true }], sancao: 'cerimonial', art493: true, prazoSancao: '15 dias para promulgar' },
      cal: { municipal: { t: 62, cada: 72 }, regional: { t: 15, cada: 72 }, legislativa: { t: 29, cada: 60 }, presidencial: { t: 3, cada: 60 }, europeia: { t: 29, cada: 60 } },
      partidos: [
        P('rn', 'RN', 'Rassemblement National', 'nacionalpopulismo', '#1e3a8a', 139, 4, { d: { e: -20 }, grupoUE: 'pfe' }),
        P('ren', 'EPR', 'Renaissance', 'liberalsocial', '#f59e0b', 91, 20, { grupoUE: 'renew' }),
        P('lfi', 'LFI', 'La France Insoumise', 'populismoesquerda', '#be123c', 71, 0, { d: { s: -40 }, grupoUE: 'esquerda' }),
        P('ps', 'PS', 'Parti Socialiste', 'socialdemocracia', '#ec4899', 66, 64, { grupoUE: 'sd' }),
        P('lr', 'LR', 'Les Républicains', 'conservadorismo', '#1d4ed8', 49, 130, { d: { g: 25 }, grupoUE: 'ppe' }),
        P('eco', 'ÉCO', 'Les Écologistes', 'verde', '#16a34a', 38, 16, { grupoUE: 'verdes' }),
        P('modem', 'MoDem', 'Mouvement Démocrate', 'liberalsocial', '#f97316', 36, 59, { d: { s: 15 }, grupoUE: 'renew' }),
        P('hor', 'HOR', 'Horizons', 'liberalsocial', '#0ea5e9', 34, 19, { d: { e: 15, s: 15 }, grupoUE: 'renew' }),
        P('liot', 'LIOT', 'Libertés, Indépendants, Outre-mer et Territoires', 'centrao', '#a3a3a3', 23, 16, { grupoUE: 'ni' }),
        P('pcf', 'PCF', 'Parti Communiste Français', 'comunismo', '#b91c1c', 17, 18, { d: { a: -50 }, grupoUE: 'esquerda' }),
        P('div', 'DIV', 'Diversos e não inscritos', 'centrao', '#737373', 13, 2, { grupoUE: 'ni' })
      ],
      cargos: C([
        ['vereador', 'Conseiller municipal', 1, 'leg_local', 'eleicao', 'municipal', 72, 0, { casaLocal: 'Conseil municipal' }],
        ['prefeito', 'Maire', 2, 'exec_local', 'eleicao', 'municipal', 72, 20],
        ['dep_regional', 'Conseiller régional', 2, 'leg_reg', 'eleicao', 'regional', 72, 15, { casaLocal: 'Conseil régional' }],
        ['depute', 'Député(e) — Assembleia Nacional', 3, 'leg_nac', 'eleicao', 'legislativa', 60, 25],
        ['senador', 'Sénateur (eleito pelos grandes eleitores)', 4, 'leg_sup', 'indireta', 'legislativa', 72, 45],
        ['ministro', 'Ministre', 4, 'ministro', 'nomeacao', null, 0, 45],
        ['pres_an', 'Président(e) de l\'Assemblée nationale', 5, 'pres_casa', 'interna', null, 60, 60, { exigeAtual: 'depute', casa: 'camara' }],
        ['pm', 'Premier ministre (nomeado pelo Presidente)', 5, 'chefe_gov', 'nomeacao_pm', null, 0, 60],
        ['presidente', 'Président(e) de la République', 6, 'chefe_estado', 'eleicao', 'presidencial', 60, 70, { turnos: 2, limite: 2, poderes: 'forte' }]
      ]).concat(UE_CARGOS),
      leis: ['saude_universal', 'casamento', 'aborto', 'jornada', 'previdencia', 'nuclear', 'bc_autonomo', 'transparencia', 'anticorrupcao', 'controle_armas', 'redes', 'salario_minimo', 'renovaveis'],
      bases: ['Île-de-France', 'Auvergne-Rhône-Alpes', 'Occitanie', 'Hauts-de-France', 'Nouvelle-Aquitaine', 'Grand Est', 'Bretagne', 'Provence-Alpes-Côte d\'Azur'] },

    // ================= ALEMANHA =================
    { id: 'de', nome: 'Alemanha', bandeira: '🇩🇪', lang: 'de', regiao: 'Europa', sistema: 'parlamentar', federal: true, moeda: 'euro',
      pop: 83.5, otan: true, ue: true, euro: true, p5: false, idh: 0.950,
      eco: { pib: 4700, cres: 0.2, inf: 2.1, des: 3.6, divida: 63, deficit: 2.5, juros: 2.0, gini: 31.0, meta: 2.0, potencial: 0.6, uNat: 3.4, juroNeutro: 0.5, ancora: 2.0 },
      camara: { nome: 'Bundestag', total: 630 }, senado: { nome: 'Bundesrat', total: 69, revisora: true },
      chefeGov: 'Chanceler Federal', chefeEstado: 'Presidente Federal', bc: 'Banco Central Europeu', corte: 'Tribunal Constitucional Federal',
      leg: { etapas: [{ casa: 'camara' }, { casa: 'senado', revisora: true }], sancao: 'cerimonial', pec: '2/3', censuraConstrutiva: true, prazoSancao: 'promulgação pelo Presidente Federal' },
      cal: { municipal: { t: 20, cada: 60 }, regional: { t: 14, cada: 60 }, legislativa: { t: 25, cada: 48 }, europeia: { t: 29, cada: 60 }, presidencial: { t: 1, cada: 60 } },
      partidos: [
        P('cdu', 'CDU/CSU', 'União Democrata-Cristã / União Social-Cristã', 'democraciacrista', '#171717', 208, 30, { d: { e: 15 }, grupoUE: 'ppe' }),
        P('afd', 'AfD', 'Alternative für Deutschland', 'nacionalpopulismo', '#0ea5e9', 152, 0, { d: { e: 15 }, grupoUE: 'esn' }),
        P('spd', 'SPD', 'Partido Social-Democrata', 'socialdemocracia', '#e11d48', 120, 22, { grupoUE: 'sd' }),
        P('gruene', 'Grüne', 'Bündnis 90/Die Grünen', 'verde', '#16a34a', 85, 8, { grupoUE: 'verdes' }),
        P('linke', 'Linke', 'Die Linke', 'socialismo', '#be185d', 64, 4, { grupoUE: 'esquerda' }),
        P('ssw', 'SSW', 'Südschleswigscher Wählerverband', 'socialdemocracia', '#2563eb', 1, 5, { grupoUE: 'ni' })
      ],
      cargos: C([
        ['vereador', 'Gemeinderat (vereador)', 1, 'leg_local', 'eleicao', 'municipal', 60, 0, { casaLocal: 'Gemeinderat' }],
        ['prefeito', 'Bürgermeister(in)', 2, 'exec_local', 'eleicao', 'municipal', 60, 20],
        ['dep_estadual', 'Deputado(a) do Landtag', 2, 'leg_reg', 'eleicao', 'regional', 60, 15, { casaLocal: 'Landtag' }],
        ['mdb', 'Deputado(a) do Bundestag', 3, 'leg_nac', 'eleicao', 'legislativa', 48, 25],
        ['governador', 'Ministerpräsident(in) de um Land', 4, 'exec_reg', 'eleicao', 'regional', 60, 45],
        ['ministro', 'Bundesminister(in)', 4, 'ministro', 'nomeacao', null, 0, 45],
        ['pres_bt', 'Presidente do Bundestag', 5, 'pres_casa', 'interna', null, 48, 60, { exigeAtual: 'mdb', casa: 'camara' }],
        ['bp', 'Presidente Federal (eleito pela Assembleia Federal)', 5, 'chefe_estado', 'indireta', 'presidencial', 60, 75, { poderes: 'cerimonial', limite: 2 }],
        ['kanzler', 'Bundeskanzler(in)', 6, 'chefe_gov', 'governo', 'legislativa', 48, 60]
      ]).concat(UE_CARGOS),
      leis: ['saude_universal', 'casamento', 'salario_minimo', 'reforma_trabalhista', 'teto', 'bc_autonomo', 'renovaveis', 'defesa', 'redes', 'transparencia', 'anticorrupcao', 'controle_armas', 'sindical', 'drogas'],
      bases: ['Renânia do Norte-Vestfália', 'Baviera', 'Baden-Württemberg', 'Baixa Saxônia', 'Hesse', 'Saxônia', 'Berlim', 'Hamburgo'] },

    // ================= ESPANHA =================
    { id: 'es', nome: 'Espanha', bandeira: '🇪🇸', lang: 'es', regiao: 'Europa', sistema: 'parlamentar', federal: false, moeda: 'euro', monarquia: true,
      pop: 48.6, otan: true, ue: true, euro: true, p5: false, idh: 0.911,
      eco: { pib: 1800, cres: 2.8, inf: 2.7, des: 10.5, divida: 101, deficit: 2.8, juros: 2.0, gini: 32.0, meta: 2.0, potencial: 1.9, uNat: 10.5, juroNeutro: 0.5, ancora: 2.2 },
      camara: { nome: 'Congreso de los Diputados', total: 350 }, senado: { nome: 'Senado', total: 266, revisora: true },
      chefeGov: 'Presidente do Governo', chefeEstado: 'Monarca (Coroa)', bc: 'Banco Central Europeu', corte: 'Tribunal Constitucional',
      leg: { etapas: [{ casa: 'camara' }, { casa: 'senado', revisora: true }], sancao: 'cerimonial', prazoSancao: 'sanção do Rei em 15 dias' },
      cal: { municipal: { t: 4, cada: 48 }, legislativa: { t: 6, cada: 48 }, europeia: { t: 29, cada: 60 } },
      partidos: [
        P('pp', 'PP', 'Partido Popular', 'democraciacrista', '#2563eb', 137, 144, { d: { e: 15, s: 10 }, grupoUE: 'ppe' }),
        P('psoe', 'PSOE', 'Partido Socialista Obrero Español', 'socialdemocracia', '#dc2626', 121, 88, { grupoUE: 'sd' }),
        P('vox', 'VOX', 'Vox', 'nacionalpopulismo', '#65a30d', 33, 3, { d: { e: 25 }, grupoUE: 'pfe' }),
        P('sumar', 'SUMAR', 'Sumar', 'socialismo', '#e11d48', 27, 0, { grupoUE: 'esquerda' }),
        P('erc', 'ERC', 'Esquerra Republicana de Catalunya', 'socialdemocracia', '#f59e0b', 7, 3, { d: { g: -20, a: -30 }, grupoUE: 'verdes' }),
        P('junts', 'JUNTS', 'Junts per Catalunya', 'liberalsocial', '#14b8a6', 7, 1, { d: { g: -40, s: 20 }, grupoUE: 'ni' }),
        P('bildu', 'BILDU', 'EH Bildu', 'socialismo', '#84cc16', 6, 3, { d: { g: -30 }, grupoUE: 'esquerda' }),
        P('pnv', 'PNV', 'Partido Nacionalista Vasco', 'democraciacrista', '#16a34a', 5, 4, { d: { g: -20 }, grupoUE: 'renew' }),
        P('podemos', 'PODEMOS', 'Podemos', 'populismoesquerda', '#7c3aed', 4, 0, { grupoUE: 'esquerda' }),
        P('outros', 'OUT', 'BNG, Coalición Canaria e UPN', 'centrao', '#a3a3a3', 3, 20, { grupoUE: 'ni' })
      ],
      cargos: C([
        ['vereador', 'Concejal(a)', 1, 'leg_local', 'eleicao', 'municipal', 48, 0, { casaLocal: 'Pleno municipal' }],
        ['prefeito', 'Alcalde / Alcaldesa', 2, 'exec_local', 'eleicao', 'municipal', 48, 20],
        ['dep_estadual', 'Diputado(a) autonómico(a)', 2, 'leg_reg', 'eleicao', 'municipal', 48, 15, { casaLocal: 'Parlamento autonómico' }],
        ['diputado', 'Diputado(a) — Congreso', 3, 'leg_nac', 'eleicao', 'legislativa', 48, 25],
        ['senador', 'Senador(a)', 4, 'leg_sup', 'eleicao', 'legislativa', 48, 40],
        ['governador', 'Presidente de Comunidad Autónoma', 4, 'exec_reg', 'eleicao', 'municipal', 48, 45],
        ['ministro', 'Ministro(a)', 4, 'ministro', 'nomeacao', null, 0, 45],
        ['pres_congreso', 'Presidente(a) del Congreso', 5, 'pres_casa', 'interna', null, 48, 60, { exigeAtual: 'diputado', casa: 'camara' }],
        ['presidente_gob', 'Presidente(a) del Gobierno', 6, 'chefe_gov', 'governo', 'legislativa', 48, 60]
      ]).concat(UE_CARGOS),
      leis: ['saude_universal', 'casamento', 'aborto', 'eutanasia', 'regularizacao', 'salario_minimo', 'reforma_trabalhista', 'bc_autonomo', 'redes', 'transparencia', 'controle_armas', 'renovaveis', 'anticorrupcao', 'fortunas'],
      bases: ['Madri', 'Catalunha', 'Andaluzia', 'Comunidade Valenciana', 'Galiza', 'País Basco', 'Castela e Leão'] },

    // ================= ITÁLIA =================
    { id: 'it', nome: 'Itália', bandeira: '🇮🇹', lang: 'it', regiao: 'Europa', sistema: 'parlamentar', federal: false, moeda: 'euro',
      pop: 59, otan: true, ue: true, euro: true, p5: false, idh: 0.915,
      eco: { pib: 2400, cres: 0.6, inf: 1.6, des: 6.0, divida: 135, deficit: 3.3, juros: 2.0, gini: 33.0, meta: 2.0, potencial: 0.7, uNat: 7.0, juroNeutro: 0.5, ancora: 1.8 },
      camara: { nome: 'Camera dei Deputati', total: 400 }, senado: { nome: 'Senato della Repubblica', total: 200 },
      chefeGov: 'Presidente do Conselho de Ministros', chefeEstado: 'Presidente da República', bc: 'Banco Central Europeu', corte: 'Corte Costituzionale',
      leg: { etapas: [{ casa: 'camara' }, { casa: 'senado' }], sancao: 'cerimonial', prazoSancao: 'promulgação em um mês' },
      cal: { municipal: { t: 16, cada: 60 }, regional: { t: 26, cada: 60 }, legislativa: { t: 8, cada: 60 }, europeia: { t: 29, cada: 60 }, presidencial: { t: 24, cada: 84 } },
      partidos: [
        P('fdi', 'FdI', 'Fratelli d\'Italia', 'nacionalpopulismo', '#1e3a8a', 118, 63, { d: { s: -5, g: 30 }, grupoUE: 'ecr' }),
        P('pd', 'PD', 'Partito Democratico', 'socialdemocracia', '#dc2626', 70, 37, { grupoUE: 'sd' }),
        P('lega', 'LEGA', 'Lega', 'nacionalpopulismo', '#16a34a', 66, 29, { grupoUE: 'pfe' }),
        P('m5s', 'M5S', 'Movimento 5 Stelle', 'populismoesquerda', '#eab308', 52, 28, { d: { a: -30, s: -20 }, grupoUE: 'esquerda' }),
        P('fi', 'FI', 'Forza Italia', 'democraciacrista', '#0ea5e9', 45, 20, { d: { e: 15 }, grupoUE: 'ppe' }),
        P('az', 'AZ-IV', 'Azione e Italia Viva', 'liberalsocial', '#7c3aed', 21, 10, { grupoUE: 'renew' }),
        P('avs', 'AVS', 'Alleanza Verdi e Sinistra', 'verde', '#22c55e', 12, 4, { grupoUE: 'verdes' }),
        P('altri', 'ALT', 'Noi Moderati e outros', 'centrao', '#a3a3a3', 16, 9, { grupoUE: 'ni' })
      ],
      cargos: C([
        ['vereador', 'Consigliere comunale', 1, 'leg_local', 'eleicao', 'municipal', 60, 0, { casaLocal: 'Consiglio comunale' }],
        ['prefeito', 'Sindaco / Sindaca', 2, 'exec_local', 'eleicao', 'municipal', 60, 20],
        ['dep_estadual', 'Consigliere regionale', 2, 'leg_reg', 'eleicao', 'regional', 60, 15, { casaLocal: 'Consiglio regionale' }],
        ['deputato', 'Deputato(a) — Camera', 3, 'leg_nac', 'eleicao', 'legislativa', 60, 25],
        ['senatore', 'Senatore / Senatrice', 4, 'leg_sup', 'eleicao', 'legislativa', 60, 40],
        ['governador', 'Presidente della Regione', 4, 'exec_reg', 'eleicao', 'regional', 60, 45],
        ['ministro', 'Ministro(a)', 4, 'ministro', 'nomeacao', null, 0, 45],
        ['pres_camera', 'Presidente della Camera', 5, 'pres_casa', 'interna', null, 60, 60, { exigeAtual: 'deputato', casa: 'camara' }],
        ['pdr', 'Presidente della Repubblica (eleito pelo Parlamento)', 6, 'chefe_estado', 'indireta', 'presidencial', 84, 80, { poderes: 'moderador' }],
        ['pdc', 'Presidente del Consiglio', 6, 'chefe_gov', 'governo', 'legislativa', 60, 60]
      ]).concat(UE_CARGOS),
      leis: ['saude_universal', 'bc_autonomo', 'previdencia', 'redes', 'controle_armas', 'transparencia', 'anticorrupcao', 'imigracao_restr'],
      bases: ['Lombardia', 'Lazio', 'Campânia', 'Sicília', 'Vêneto', 'Emília-Romanha', 'Piemonte', 'Toscana'] },

    // ================= REINO UNIDO =================
    { id: 'uk', nome: 'Reino Unido', bandeira: '🇬🇧', lang: 'en', regiao: 'Europa', sistema: 'parlamentar', federal: false, moeda: 'libra', monarquia: true,
      pop: 69, otan: true, ue: false, euro: false, p5: true, idh: 0.946,
      eco: { pib: 3800, cres: 1.2, inf: 3.6, des: 4.8, divida: 101, deficit: 4.8, juros: 4.0, gini: 35.0, meta: 2.0, potencial: 1.3, uNat: 4.5, juroNeutro: 0.9, ancora: 2.6 },
      camara: { nome: 'House of Commons', total: 650 }, senado: { nome: 'House of Lords', total: 800, revisora: true, naoEleita: true },
      chefeGov: 'Primeiro-Ministro', chefeEstado: 'Monarca (Coroa)', bc: 'Bank of England', corte: 'Supreme Court',
      leg: { etapas: [{ casa: 'camara' }, { casa: 'senado', revisora: true }], sancao: 'cerimonial', prazoSancao: 'Royal Assent' },
      cal: { municipal: { t: 4, cada: 48 }, legislativa: { t: 28, cada: 60 } },
      partidos: [
        P('lab', 'LAB', 'Labour Party', 'socialdemocracia', '#dc2626', 403, 0, { d: { e: 10 } }),
        P('con', 'CON', 'Conservative Party', 'conservadorismo', '#1d4ed8', 121, 0, { d: { g: -15 } }),
        P('ld', 'LD', 'Liberal Democrats', 'liberalsocial', '#f59e0b', 72, 0),
        P('snp', 'SNP', 'Scottish National Party', 'socialdemocracia', '#facc15', 9, 0, { d: { g: 10 } }),
        P('ref', 'REF', 'Reform UK', 'nacionalpopulismo', '#06b6d4', 5, 0, { d: { e: 30 } }),
        P('grn', 'GRN', 'Green Party', 'verde', '#16a34a', 4, 0),
        P('oth', 'OUT', 'Independentes, DUP, Sinn Féin e outros', 'centrao', '#a3a3a3', 36, 0)
      ],
      sistemaEleitoral: 'distrital',
      cargos: C([
        ['vereador', 'Councillor', 1, 'leg_local', 'eleicao', 'municipal', 48, 0, { casaLocal: 'Council' }],
        ['prefeito', 'Mayor (prefeito metropolitano)', 2, 'exec_local', 'eleicao', 'municipal', 48, 20],
        ['mp', 'Member of Parliament (MP)', 3, 'leg_nac', 'eleicao', 'legislativa', 60, 25],
        ['junior', 'Parliamentary Under-Secretary (ministro júnior)', 3, 'min_junior', 'nomeacao', null, 0, 35],
        ['ministro', 'Secretary of State', 4, 'ministro', 'nomeacao', null, 0, 45],
        ['speaker', 'Speaker of the House of Commons (deixa o partido)', 5, 'pres_casa', 'interna', null, 60, 60, { exigeAtual: 'mp', casa: 'camara', neutro: true }],
        ['pm', 'Prime Minister', 6, 'chefe_gov', 'governo', 'legislativa', 60, 60]
      ]),
      leis: ['saude_universal', 'casamento', 'aborto', 'salario_minimo', 'bc_autonomo', 'imigracao_restr', 'controle_armas', 'redes', 'transparencia', 'anticorrupcao', 'renovaveis', 'defesa'],
      bases: ['Londres', 'Midlands', 'Norte da Inglaterra', 'Escócia', 'País de Gales', 'Sudeste', 'Irlanda do Norte'] },

    // ================= ARGENTINA =================
    { id: 'ar', nome: 'Argentina', bandeira: '🇦🇷', lang: 'esla', regiao: 'América do Sul', sistema: 'presidencial', federal: true, moeda: 'peso',
      pop: 46, otan: false, ue: false, euro: false, p5: false, idh: 0.849,
      eco: { pib: 640, cres: 4.0, inf: 30, des: 7.6, divida: 85, deficit: 0.2, juros: 32, gini: 42.0, meta: 5.0, potencial: 2.4, uNat: 7.5, juroNeutro: 3.0, ancora: 22, emergente: true, inercia: 0.97 },
      camara: { nome: 'Cámara de Diputados', total: 257 }, senado: { nome: 'Senado de la Nación', total: 72 },
      chefeGov: 'Presidente de la Nación', chefeEstado: 'Presidente de la Nación', bc: 'Banco Central de la República Argentina', corte: 'Corte Suprema',
      leg: { etapas: [{ casa: 'camara' }, { casa: 'senado' }], sancao: 'presidente', derrubada: '2/3', decreto: 'DNU (Decreto de Necesidad y Urgencia)', prazoSancao: '10 dias úteis' },
      cal: { municipal: { t: 9, cada: 48 }, legislativa: { t: 9, cada: 24 }, presidencial: { t: 9, cada: 48 } },
      partidos: [
        P('lla', 'LLA', 'La Libertad Avanza', 'libertarianismo', '#7c3aed', 95, 20, { d: { s: 50, a: 40 } }),
        P('fp', 'FP', 'Fuerza Patria (peronismo)', 'trabalhismo', '#0ea5e9', 96, 28),
        P('pro', 'PRO', 'Propuesta Republicana', 'neoliberalismo', '#eab308', 22, 4, { d: { s: 20 } }),
        P('pu', 'PU', 'Provincias Unidas', 'centrao', '#10b981', 18, 10),
        P('ucr', 'UCR', 'Unión Cívica Radical', 'liberalsocial', '#dc2626', 6, 10, { d: { e: -10, g: -30 } }),
        P('fit', 'FIT-U', 'Frente de Izquierda y de Trabajadores', 'comunismo', '#b91c1c', 4, 0, { d: { a: -50 } }),
        P('otros', 'OTR', 'Bloques provinciales', 'centrao', '#a3a3a3', 16, 0)
      ],
      cargos: C([
        ['vereador', 'Concejal(a)', 1, 'leg_local', 'eleicao', 'municipal', 48, 0, { casaLocal: 'Concejo Deliberante' }],
        ['prefeito', 'Intendente', 2, 'exec_local', 'eleicao', 'municipal', 48, 20],
        ['dep_estadual', 'Diputado(a) provincial', 2, 'leg_reg', 'eleicao', 'municipal', 48, 15, { casaLocal: 'Legislatura provincial' }],
        ['dep_federal', 'Diputado(a) nacional', 3, 'leg_nac', 'eleicao', 'legislativa', 48, 30],
        ['senador', 'Senador(a) nacional', 4, 'leg_sup', 'eleicao', 'legislativa', 72, 50],
        ['governador', 'Gobernador(a)', 4, 'exec_reg', 'eleicao', 'presidencial', 48, 45],
        ['ministro', 'Ministro(a) de la Nación', 4, 'ministro', 'nomeacao', null, 0, 45],
        ['pres_camara', 'Presidente(a) de la Cámara de Diputados', 5, 'pres_casa', 'interna', null, 12, 60, { exigeAtual: 'dep_federal', casa: 'camara' }],
        ['presidente', 'Presidente de la Nación', 6, 'chefe_ambos', 'eleicao', 'presidencial', 48, 65, { turnos: 2, limite: 2, ballotageAR: true }]
      ]),
      leis: ['aborto', 'casamento', 'privatizacao', 'austeridade', 'abertura', 'reforma_trabalhista', 'transferencia', 'saude_universal'],
      bases: ['Buenos Aires (província)', 'CABA', 'Córdoba', 'Santa Fe', 'Mendoza', 'Tucumán', 'Salta'] },

    // ================= MÉXICO =================
    { id: 'mx', nome: 'México', bandeira: '🇲🇽', lang: 'esla', regiao: 'América do Norte', sistema: 'presidencial', federal: true, moeda: 'peso',
      pop: 131, otan: false, ue: false, euro: false, p5: false, idh: 0.781,
      eco: { pib: 1850, cres: 0.5, inf: 3.8, des: 2.7, divida: 52, deficit: 4.0, juros: 7.5, gini: 43.5, meta: 3.0, potencial: 2.0, uNat: 3.0, juroNeutro: 2.5, ancora: 3.6, emergente: true },
      camara: { nome: 'Cámara de Diputados', total: 500 }, senado: { nome: 'Senado de la República', total: 128 },
      chefeGov: 'Presidente(a) de la República', chefeEstado: 'Presidente(a) de la República', bc: 'Banco de México', corte: 'Suprema Corte de Justicia',
      leg: { etapas: [{ casa: 'camara' }, { casa: 'senado' }], sancao: 'presidente', derrubada: '2/3', pec: '2/3', prazoSancao: '30 dias' },
      cal: { municipal: { t: 5, cada: 36 }, legislativa: { t: 5, cada: 36 }, presidencial: { t: 41, cada: 72 } },
      partidos: [
        P('morena', 'MORENA', 'Movimiento Regeneración Nacional', 'trabalhismo', '#9f1239', 253, 67, { d: { s: 10 } }),
        P('pan', 'PAN', 'Partido Acción Nacional', 'democraciacrista', '#1d4ed8', 71, 22, { d: { s: 15 } }),
        P('pvem', 'PVEM', 'Partido Verde Ecologista de México', 'centrao', '#16a34a', 62, 14),
        P('pt', 'PT', 'Partido del Trabajo', 'socialismo', '#dc2626', 49, 6, { d: { s: 30 } }),
        P('pri', 'PRI', 'Partido Revolucionario Institucional', 'centrao', '#15803d', 37, 14, { d: { e: -10 } }),
        P('mc', 'MC', 'Movimiento Ciudadano', 'liberalsocial', '#f97316', 28, 5)
      ],
      cargos: C([
        ['vereador', 'Regidor(a)', 1, 'leg_local', 'eleicao', 'municipal', 36, 0, { casaLocal: 'Cabildo' }],
        ['prefeito', 'Presidente(a) municipal', 2, 'exec_local', 'eleicao', 'municipal', 36, 20],
        ['dep_estadual', 'Diputado(a) local', 2, 'leg_reg', 'eleicao', 'legislativa', 36, 15, { casaLocal: 'Congreso estatal' }],
        ['dep_federal', 'Diputado(a) federal', 3, 'leg_nac', 'eleicao', 'legislativa', 36, 30],
        ['senador', 'Senador(a) de la República', 4, 'leg_sup', 'eleicao', 'presidencial', 72, 50],
        ['governador', 'Gobernador(a)', 4, 'exec_reg', 'eleicao', 'presidencial', 72, 45],
        ['ministro', 'Secretario(a) de Estado', 4, 'ministro', 'nomeacao', null, 0, 45],
        ['pres_camara', 'Presidente(a) de la Mesa Directiva', 5, 'pres_casa', 'interna', null, 12, 60, { exigeAtual: 'dep_federal', casa: 'camara' }],
        ['presidente', 'Presidente(a) de la República', 6, 'chefe_ambos', 'eleicao', 'presidencial', 72, 65, { turnos: 1, limite: 1 }]
      ]),
      leis: ['transferencia', 'salario_minimo', 'nacionalizacao', 'saude_universal', 'bc_autonomo', 'casamento', 'controle_armas'],
      bases: ['Cidade do México', 'Estado do México', 'Jalisco', 'Nuevo León', 'Veracruz', 'Puebla', 'Guanajuato'] }
  ];

  // Governos em janeiro de 2027 (partidos da coalizão; o primeiro lidera).
  PG.GOVERNOS_INICIAIS = {
    br: null, // sorteado: cenário da eleição de outubro de 2026
    pt: { coal: ['psd', 'cds'], chefeEstadoIdeo: null },
    us: { coal: ['rep'] },
    fr: { coal: ['ren', 'modem', 'hor', 'lr'], presidente: 'ren' },
    de: { coal: ['cdu', 'spd'], presidente: 'spd' },
    es: { coal: ['psoe', 'sumar'] },
    it: { coal: ['fdi', 'lega', 'fi', 'altri'], presidente: 'pd' },
    uk: { coal: ['lab'] },
    ar: { coal: ['lla', 'pro'] },
    mx: { coal: ['morena', 'pvem', 'pt'] }
  };

  // Países simulados em segundo plano (economia, governo, eleições e diplomacia).
  PG.PAISES_FUNDO = [
    { id: 'cn', nome: 'China', bandeira: '🇨🇳', lang: 'zh', regiao: 'Ásia', regime: 'autoritario', pop: 1410, p5: true, otan: false,
      eco: { pib: 19500, cres: 4.8, inf: 0.2, des: 5.2, divida: 90, deficit: 7.0, juros: 3.0, gini: 37, meta: 3, potencial: 4.2, uNat: 5.2, juroNeutro: 1.5, ancora: 1.0 },
      partidos: [{ sigla: 'PCCh', nome: 'Partido Comunista da China', ideo: 'comunismo', forca: 1 }], ciclo: 60, prox: 10, cargo: 'Secretário-Geral do PCCh e Presidente' },
    { id: 'ru', nome: 'Rússia', bandeira: '🇷🇺', lang: 'ru', regiao: 'Europa/Ásia', regime: 'autoritario', pop: 144, p5: true, otan: false,
      eco: { pib: 2100, cres: 1.0, inf: 8.0, des: 2.5, divida: 20, deficit: 2.0, juros: 17, gini: 36, meta: 4, potencial: 1.0, uNat: 3.5, juroNeutro: 3.0, ancora: 6 },
      partidos: [{ sigla: 'RU', nome: 'Rússia Unida', ideo: 'nacionalpopulismo', forca: 1 }], ciclo: 72, prox: 39, cargo: 'Presidente' },
    { id: 'in', nome: 'Índia', bandeira: '🇮🇳', lang: 'hi', regiao: 'Ásia', regime: 'democracia', pop: 1450, p5: false, otan: false,
      eco: { pib: 4100, cres: 6.5, inf: 3.0, des: 5.0, divida: 82, deficit: 7.5, juros: 5.5, gini: 33, meta: 4, potencial: 6.3, uNat: 5.0, juroNeutro: 1.5, ancora: 4, emergente: true },
      partidos: [{ sigla: 'BJP', nome: 'Bharatiya Janata Party', ideo: 'nacionalpopulismo', forca: 0.55 }, { sigla: 'INC', nome: 'Congresso Nacional Indiano', ideo: 'socialdemocracia', forca: 0.45 }], ciclo: 60, prox: 28, cargo: 'Primeiro-Ministro' },
    { id: 'jp', nome: 'Japão', bandeira: '🇯🇵', lang: 'ja', regiao: 'Ásia', regime: 'democracia', pop: 124, p5: false, otan: false,
      eco: { pib: 4100, cres: 0.7, inf: 3.0, des: 2.5, divida: 235, deficit: 3.0, juros: 0.75, gini: 32, meta: 2, potencial: 0.5, uNat: 2.6, juroNeutro: 0, ancora: 2, reserva: true },
      partidos: [{ sigla: 'PLD', nome: 'Partido Liberal Democrata', ideo: 'conservadorismo', forca: 0.6 }, { sigla: 'PCD', nome: 'Partido Constitucional Democrático', ideo: 'liberalsocial', forca: 0.4 }], ciclo: 48, prox: 18, cargo: 'Primeiro-Ministro' },
    { id: 'ca', nome: 'Canadá', bandeira: '🇨🇦', lang: 'en', regiao: 'América do Norte', regime: 'democracia', pop: 41, p5: false, otan: true,
      eco: { pib: 2300, cres: 1.4, inf: 2.0, des: 6.8, divida: 110, deficit: 2.0, juros: 2.25, gini: 31, meta: 2, potencial: 1.6, uNat: 6.2, juroNeutro: 0.7, ancora: 2 },
      partidos: [{ sigla: 'LPC', nome: 'Partido Liberal', ideo: 'liberalsocial', forca: 0.5 }, { sigla: 'CPC', nome: 'Partido Conservador', ideo: 'conservadorismo', forca: 0.5 }], ciclo: 48, prox: 40, cargo: 'Primeiro-Ministro' },
    { id: 'jp2', skip: true },
    { id: 'kr', nome: 'Coreia do Sul', bandeira: '🇰🇷', lang: 'ko', regiao: 'Ásia', regime: 'democracia', pop: 51.7, p5: false, otan: false,
      eco: { pib: 1800, cres: 1.0, inf: 2.0, des: 2.8, divida: 52, deficit: 1.5, juros: 2.5, gini: 31, meta: 2, potencial: 1.8, uNat: 3.2, juroNeutro: 0.5, ancora: 2 },
      partidos: [{ sigla: 'PD', nome: 'Partido Democrático', ideo: 'liberalsocial', forca: 0.52 }, { sigla: 'PPP', nome: 'Partido do Poder Popular', ideo: 'conservadorismo', forca: 0.48 }], ciclo: 60, prox: 64, cargo: 'Presidente' },
    { id: 'tr', nome: 'Turquia', bandeira: '🇹🇷', lang: 'tr', regiao: 'Europa/Ásia', regime: 'hibrido', pop: 86, p5: false, otan: true,
      eco: { pib: 1400, cres: 3.0, inf: 33, des: 8.5, divida: 25, deficit: 3.5, juros: 40, gini: 44, meta: 5, potencial: 3.3, uNat: 9, juroNeutro: 3, ancora: 28, emergente: true, inercia: 0.97 },
      partidos: [{ sigla: 'AKP', nome: 'Partido da Justiça e Desenvolvimento', ideo: 'nacionalpopulismo', forca: 0.55 }, { sigla: 'CHP', nome: 'Partido Republicano do Povo', ideo: 'socialdemocracia', forca: 0.45 }], ciclo: 60, prox: 16, cargo: 'Presidente' },
    { id: 'sa', nome: 'Arábia Saudita', bandeira: '🇸🇦', lang: 'ar', regiao: 'Oriente Médio', regime: 'autoritario', pop: 34, p5: false, otan: false, petroleo: true,
      eco: { pib: 1100, cres: 3.5, inf: 2.0, des: 3.5, divida: 30, deficit: 3.0, juros: 4.5, gini: 45, meta: 2, potencial: 3.0, uNat: 4, juroNeutro: 1, ancora: 2 },
      partidos: [{ sigla: 'Casa de Saud', nome: 'Monarquia absoluta', ideo: 'conservadorismo', forca: 1 }], ciclo: 0, prox: 999, cargo: 'Rei e Príncipe Herdeiro' },
    { id: 'za', nome: 'África do Sul', bandeira: '🇿🇦', lang: 'af', regiao: 'África', regime: 'democracia', pop: 63, p5: false, otan: false,
      eco: { pib: 420, cres: 1.0, inf: 3.5, des: 33, divida: 77, deficit: 5.0, juros: 7.0, gini: 63, meta: 3, potencial: 1.2, uNat: 32, juroNeutro: 2.5, ancora: 4, emergente: true },
      partidos: [{ sigla: 'ANC', nome: 'Congresso Nacional Africano', ideo: 'socialdemocracia', forca: 0.45 }, { sigla: 'DA', nome: 'Aliança Democrática', ideo: 'liberalsocial', forca: 0.3 }, { sigla: 'MK', nome: 'uMkhonto weSizwe', ideo: 'populismoesquerda', forca: 0.25 }], ciclo: 60, prox: 29, cargo: 'Presidente' },
    { id: 'pl', nome: 'Polônia', bandeira: '🇵🇱', lang: 'pl', regiao: 'Europa', regime: 'democracia', pop: 37, p5: false, otan: true, ue: true,
      eco: { pib: 900, cres: 3.3, inf: 3.5, des: 3.2, divida: 58, deficit: 6.0, juros: 4.5, gini: 28, meta: 2.5, potencial: 3.0, uNat: 3.2, juroNeutro: 1.5, ancora: 3 },
      partidos: [{ sigla: 'KO', nome: 'Coalizão Cívica', ideo: 'liberalsocial', forca: 0.5, grupoUE: 'ppe' }, { sigla: 'PiS', nome: 'Lei e Justiça', ideo: 'nacionalpopulismo', forca: 0.5, grupoUE: 'ecr' }], ciclo: 48, prox: 9, cargo: 'Primeiro-Ministro' },
    { id: 'nl', nome: 'Países Baixos', bandeira: '🇳🇱', lang: 'nl', regiao: 'Europa', regime: 'democracia', pop: 18, p5: false, otan: true, ue: true, euro: true,
      eco: { pib: 1200, cres: 1.5, inf: 3.0, des: 3.8, divida: 44, deficit: 2.0, juros: 2.0, gini: 28, meta: 2, potencial: 1.4, uNat: 3.7, juroNeutro: 0.5, ancora: 2 },
      partidos: [{ sigla: 'D66', nome: 'Democratas 66', ideo: 'liberalsocial', forca: 0.4, grupoUE: 'renew' }, { sigla: 'PVV', nome: 'Partido pela Liberdade', ideo: 'nacionalpopulismo', forca: 0.3, grupoUE: 'pfe' }, { sigla: 'VVD', nome: 'Partido Popular pela Liberdade e Democracia', ideo: 'neoliberalismo', forca: 0.3, grupoUE: 'renew' }], ciclo: 48, prox: 34, cargo: 'Primeiro-Ministro' },
    { id: 'ua', nome: 'Ucrânia', bandeira: '🇺🇦', lang: 'uk', regiao: 'Europa', regime: 'democracia', pop: 37, p5: false, otan: false, guerra: true,
      eco: { pib: 190, cres: 2.5, inf: 12, des: 11, divida: 95, deficit: 18, juros: 15.5, gini: 26, meta: 5, potencial: 2.5, uNat: 9, juroNeutro: 3, ancora: 9, emergente: true },
      partidos: [{ sigla: 'SN', nome: 'Servo do Povo', ideo: 'liberalsocial', forca: 0.6 }, { sigla: 'ES', nome: 'Solidariedade Europeia', ideo: 'democraciacrista', forca: 0.4 }], ciclo: 60, prox: 30, cargo: 'Presidente' },
    { id: 'cl', nome: 'Chile', bandeira: '🇨🇱', lang: 'esla', regiao: 'América do Sul', regime: 'democracia', pop: 20, p5: false, otan: false,
      eco: { pib: 330, cres: 2.5, inf: 4.0, des: 8.5, divida: 42, deficit: 2.0, juros: 4.75, gini: 43, meta: 3, potencial: 2.2, uNat: 8, juroNeutro: 1.5, ancora: 3.2, emergente: true },
      partidos: [{ sigla: 'Izq', nome: 'Unidad por Chile', ideo: 'socialdemocracia', forca: 0.45 }, { sigla: 'Der', nome: 'Partido Republicano / Chile Vamos', ideo: 'conservadorismo', forca: 0.55 }], ciclo: 48, prox: 46, cargo: 'Presidente' },
    { id: 'co', nome: 'Colômbia', bandeira: '🇨🇴', lang: 'esla', regiao: 'América do Sul', regime: 'democracia', pop: 53, p5: false, otan: false,
      eco: { pib: 420, cres: 2.5, inf: 5.0, des: 9.0, divida: 60, deficit: 6.5, juros: 9.25, gini: 54, meta: 3, potencial: 2.8, uNat: 9.5, juroNeutro: 2.5, ancora: 4.5, emergente: true },
      partidos: [{ sigla: 'PH', nome: 'Pacto Histórico', ideo: 'populismoesquerda', forca: 0.45 }, { sigla: 'CD', nome: 'Centro Democrático', ideo: 'conservadorismo', forca: 0.55 }], ciclo: 48, prox: 40, cargo: 'Presidente' },
    { id: 'au', nome: 'Austrália', bandeira: '🇦🇺', lang: 'en', regiao: 'Oceania', regime: 'democracia', pop: 27, p5: false, otan: false,
      eco: { pib: 1800, cres: 1.8, inf: 2.8, des: 4.2, divida: 50, deficit: 1.5, juros: 3.6, gini: 33, meta: 2.5, potencial: 2.2, uNat: 4.3, juroNeutro: 1, ancora: 2.6 },
      partidos: [{ sigla: 'ALP', nome: 'Partido Trabalhista', ideo: 'socialdemocracia', forca: 0.55 }, { sigla: 'LNP', nome: 'Coalizão Liberal-Nacional', ideo: 'conservadorismo', forca: 0.45 }], ciclo: 36, prox: 28, cargo: 'Primeiro-Ministro' }
  ].filter(function (p) { return !p.skip; });

  // Grupos políticos do Parlamento Europeu (720 cadeiras, legislatura 2024–2029).
  PG.GRUPOS_PE = [
    { id: 'ppe', nome: 'Partido Popular Europeu', sigla: 'PPE', ideo: 'democraciacrista', cor: '#2563eb', cad: 188 },
    { id: 'sd', nome: 'Socialistas e Democratas', sigla: 'S&D', ideo: 'socialdemocracia', cor: '#dc2626', cad: 136 },
    { id: 'pfe', nome: 'Patriotas pela Europa', sigla: 'PfE', ideo: 'nacionalpopulismo', cor: '#1e3a8a', cad: 85 },
    { id: 'ecr', nome: 'Conservadores e Reformistas Europeus', sigla: 'ECR', ideo: 'conservadorismo', cor: '#0ea5e9', cad: 78, d: { g: -40 } },
    { id: 'renew', nome: 'Renew Europe', sigla: 'Renew', ideo: 'liberalsocial', cor: '#f59e0b', cad: 77 },
    { id: 'verdes', nome: 'Verdes/Aliança Livre Europeia', sigla: 'Verdes/ALE', ideo: 'verde', cor: '#16a34a', cad: 53 },
    { id: 'esquerda', nome: 'A Esquerda', sigla: 'Esquerda', ideo: 'socialismo', cor: '#9f1239', cad: 46 },
    { id: 'esn', nome: 'Europa das Nações Soberanas', sigla: 'ESN', ideo: 'nacionalpopulismo', cor: '#334155', cad: 25, d: { s: 10, g: -15 } },
    { id: 'ni', nome: 'Não inscritos', sigla: 'NI', ideo: 'centrao', cor: '#a3a3a3', cad: 32 }
  ];
})();
