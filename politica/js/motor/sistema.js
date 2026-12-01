/* Motor sistêmico: os recursos escassos da política e as forças que reagem sem roteiro.
   - Capital político: moeda para pautar, liberar emendas, abrir CPI, indicar juízes. Ganha com vitórias, perde com derrotas.
   - Credibilidade e promessas públicas: o que você promete fica registrado; fazer o contrário vira "estelionato eleitoral".
   - Termômetro social: cada grupo tem apoio ao governo, mobilização (vai à rua? vai votar?) e radicalização.
   - Mercado em tempo real: câmbio, bolsa e risco-país reagem na hora a falas, nomeações e boatos;
     a economia real (PIB, emprego) continua respondendo devagar, meses ou anos depois. */
PG.sis = (function () {
  var U = PG.util;
  function K() { return PG.carreira; }

  // ===================== promessas públicas =====================
  // quebra: apoiar estas políticas quebra a promessa · cumpre: apoiar cumpre · exige: votar contra o que cumpre também quebra
  var PROMESSAS = [
    { id: 'sem_impostos', txt: 'Não vou aumentar impostos', frase: 'Comigo não tem aumento de imposto.', quebra: ['fortunas', 'dividendos', 'carbono', 'ue_digital', 'ue_cbam'], cumpre: ['corte_ir', 'isencao_ir'], gr: { media: 4, empr: 4, merc: 3 } },
    { id: 'aposentadoria', txt: 'Não vou mexer na aposentadoria de ninguém', frase: 'Aposentadoria não se toca.', quebra: ['previdencia'], cumpre: [], gr: { apos: 7, serv: 2 } },
    { id: 'social', txt: 'Vou ampliar os programas sociais', frase: 'Ninguém vai ficar para trás.', quebra: ['austeridade', 'teto'], cumpre: ['transferencia', 'renda_basica', 'salario_minimo', 'habitacao'], gr: { pobres: 7, trab: 3, merc: -3 } },
    { id: 'fiscal', txt: 'Responsabilidade fiscal acima de tudo', frase: 'Não se gasta o que não se tem.', quebra: ['renda_basica', 'nacionalizacao', 'corte_ir'], cumpre: ['teto', 'lrf', 'austeridade'], gr: { merc: 7, empr: 3, pobres: -2 } },
    { id: 'privatizar', txt: 'Vou privatizar estatais', frase: 'O Estado precisa sair do que não é dele.', quebra: ['nacionalizacao'], cumpre: ['privatizacao', 'saneamento'], exige: true, gr: { merc: 6, empr: 4, serv: -4 } },
    { id: 'nao_privatizar', txt: 'Não vou vender o patrimônio público', frase: 'O que é do povo não está à venda.', quebra: ['privatizacao', 'saneamento'], cumpre: ['nacionalizacao'], gr: { serv: 5, trab: 3, merc: -4 } },
    { id: 'seguranca', txt: 'Bandido vai ter vida dura', frase: 'Lugar de bandido é na cadeia.', quebra: ['drogas'], cumpre: ['penal', 'armas'], gr: { media: 4, relig: 3, jovens: -2 } },
    { id: 'menos_armas', txt: 'Menos armas nas ruas', frase: 'Arma não traz segurança.', quebra: ['armas'], cumpre: ['controle_armas'], gr: { jovens: 3, media: 1 } },
    { id: 'ambiente', txt: 'Desmatamento zero e energia limpa', frase: 'Não existe planeta B.', quebra: ['petroleo'], cumpre: ['desmatamento', 'renovaveis', 'carbono', 'ue_clima'], gr: { verdes: 8, jovens: 3, agro: -4 } },
    { id: 'fronteiras', txt: 'Controle total das fronteiras', frase: 'Quem manda no país é quem mora nele.', quebra: ['regularizacao', 'ue_migracao'], cumpre: ['imigracao_restr'], gr: { relig: 3, media: 3, jovens: -3 } },
    { id: 'corrupcao', txt: 'Tolerância zero com a corrupção', frase: 'Comigo, corrupto vai para a cadeia.', quebra: ['fundo_eleitoral'], cumpre: ['anticorrupcao', 'transparencia'], corrupcao: true, gr: { media: 5, jovens: 2 } },
    { id: 'familia', txt: 'Defender a família tradicional', frase: 'Família é a base de tudo.', quebra: ['aborto', 'drogas', 'eutanasia'], cumpre: ['escola_civica'], gr: { relig: 8, jovens: -3 } },
    { id: 'direitos', txt: 'Direitos iguais para todos', frase: 'Ninguém é cidadão de segunda classe.', quebra: ['escola_civica'], cumpre: ['casamento', 'aborto'], gr: { jovens: 5, relig: -5 } },
    { id: 'trabalhador', txt: 'Nenhum direito trabalhista a menos', frase: 'Direito do trabalhador não se negocia.', quebra: ['reforma_trabalhista'], cumpre: ['jornada', 'sindical', 'salario_minimo'], gr: { trab: 7, empr: -4 } },
    { id: 'reformas', txt: 'Vou destravar o país com reformas', frase: 'Sem reforma, o país não cresce.', quebra: [], cumpre: ['iva', 'reforma_adm', 'reforma_trabalhista', 'previdencia'], exige: true, gr: { merc: 5, empr: 5, serv: -3 } }
  ];

  function iniciaJogador(p) {
    if (p.capital == null) p.capital = 20;
    if (p.cred == null) p.cred = 60;
    if (!p.promessasPub) p.promessasPub = [];
  }

  function capital(G, d, motivo) {
    var p = G.jogador; iniciaJogador(p);
    p.capital = U.clamp(p.capital + d, 0, 100);
    if (motivo && Math.abs(d) >= 5) K().registro(G, p, 'Capital político ' + U.sinal(d, 0) + ': ' + motivo + '.');
  }

  function prometer(G, id) {
    var p = G.jogador, pr = U.byId(PROMESSAS, id); iniciaJogador(p);
    if (!pr) return { erro: 'Promessa desconhecida.' };
    if (p.promessasPub.some(function (x) { return x.id === id && x.estado === 'viva'; })) return { erro: 'Você já fez essa promessa.' };
    var conflito = p.promessasPub.filter(function (x) { return x.estado === 'viva'; }).map(function (x) { return U.byId(PROMESSAS, x.id); }).filter(function (o) { return o && (o.cumpre.some(function (k) { return pr.quebra.indexOf(k) >= 0; }) || pr.cumpre.some(function (k) { return o.quebra.indexOf(k) >= 0; })); })[0];
    if (conflito) return { erro: 'Contradiz o que você já prometeu: "' + conflito.txt + '".' };
    p.promessasPub.push({ id: id, t: G.t, estado: 'viva', cargo: K().tituloAtual(p) });
    var gr = {}; for (var g in pr.gr) gr[g] = Math.round(pr.gr[g] * (0.6 + p.cred / 100));
    var msg = K().aplicaEf(G, p, { pop: 2, fama: 1, grupos: gr });
    PG.mundo.noticia(G, p.pais, p.nome + ' promete: "' + pr.frase + '"', 'jogador', { valencia: 0.3 });
    return { msg: 'Promessa registrada: "' + pr.txt + '". Ela vai ser cobrada. ' + msg };
  }

  // promessa feita no calor de um debate, comício ou entrevista: escolhe uma coerente com as ideias do jogador
  function prometerAuto(G, origem) {
    var p = G.jogador; iniciaJogador(p);
    var feitas = p.promessasPub.filter(function (x) { return x.estado === 'viva'; }).map(function (x) { return x.id; });
    var cands = PROMESSAS.filter(function (pr) { return feitas.indexOf(pr.id) < 0; }).map(function (pr) {
      var s = 0; for (var g in pr.gr) s += pr.gr[g] * (p.grupos[g] || 0); return { pr: pr, s: s + U.gauss() * 40 };
    }).sort(function (a, b) { return b.s - a.s; });
    for (var i = 0; i < cands.length; i++) { var r = prometer(G, cands[i].pr.id); if (!r.erro) { p.promessasPub[p.promessasPub.length - 1].origem = origem; return cands[i].pr; } }
    return null;
  }
  // chamado quando o jogador vota ou propõe: apoia = true se a política vai entrar em vigor por causa dele
  function checaPromessas(G, polId, apoia, como) {
    var p = G.jogador; iniciaJogador(p);
    p.promessasPub.forEach(function (x) {
      if (x.estado !== 'viva') return;
      var pr = U.byId(PROMESSAS, x.id); if (!pr) return;
      var quebrou = (apoia && pr.quebra.indexOf(polId) >= 0) || (!apoia && pr.exige && pr.cumpre.indexOf(polId) >= 0);
      var cumpriu = apoia && pr.cumpre.indexOf(polId) >= 0;
      if (quebrou) quebra(G, x, pr, como);
      else if (cumpriu && !x.cumpridaUma) { x.cumpridaUma = true; p.cred = Math.min(100, p.cred + 4); p.pop += 1; K().limites(p); K().registro(G, p, 'Promessa cumprida: "' + pr.txt + '" (credibilidade +4).'); }
    });
  }
  function quebra(G, x, pr, como) {
    var p = G.jogador, c = G.paises[p.pais];
    x.estado = 'quebrada'; x.quebradaEm = G.t;
    p.cred = Math.max(0, p.cred - 15);
    var gr = {}; for (var g in pr.gr) gr[g] = -Math.round(pr.gr[g] * 1.5);
    K().aplicaEf(G, p, { pop: -3, rep: -2, grupos: gr }, true);
    var J = PG.imprensa.jornaisPais(c.id), jornal = U.pick(J.nacional || [{ nome: 'A imprensa' }]).nome;
    if (PG.meta) PG.meta.marco(G, 'quebrou a promessa pública "' + pr.txt + '" (' + (como || 'votou') + ')');
    K().registro(G, p, 'Estelionato eleitoral: você ' + (como || 'votou') + ' contra a própria promessa "' + pr.txt + '" (credibilidade −15).');
    PG.mundo.noticia(G, c.id, jornal + ' resgata frase de ' + p.nome + ' em ' + U.dataLonga(x.t) + ': "' + pr.frase + '" Agora, ' + p.nome + ' ' + (como || 'votou') + ' no sentido oposto.', 'jogador', { valencia: -1.6, peso: 1 });
    PG.mundo.noticia(G, c.id, 'Adversários acusam ' + p.nome + ' de estelionato eleitoral.', 'jogador', { valencia: -1, semImprensa: true });
  }
  // escândalo comprovado quebra a promessa de combate à corrupção
  function checaCorrupcao(G) {
    var p = G.jogador; iniciaJogador(p);
    p.promessasPub.forEach(function (x) { var pr = U.byId(PROMESSAS, x.id); if (x.estado === 'viva' && pr && pr.corrupcao) quebra(G, x, pr, 'foi denunciado(a) pelo Ministério Público, contrariando a promessa'); });
  }

  // ===================== termômetro social =====================
  var IDOSOS = { br: 11, pt: 24, us: 18, fr: 22, de: 23, es: 21, it: 24, uk: 19, ar: 12, mx: 9 };
  function pesoGrupo(paisId, g) {
    var m = (PG.PESOS_GRUPOS[paisId] || {})[g.id] || 1, c = PG.G && PG.G.paises[paisId];
    if (g.id === 'apos' && c && c.demog) m *= 1 + (c.demog.idosos - c.demog.ini) / 20; // envelhecimento aumenta o peso dos aposentados
    return g.peso * m;
  }
  function iniciaPais(c) {
    if (!c.blocos) c.blocos = {};
    PG.GRUPOS.forEach(function (g) { if (!c.blocos[g.id]) c.blocos[g.id] = { mob: 25 + U.rint(0, 15), rad: 10 + U.rint(0, 15) }; if (c.humor && c.humor[g.id] == null) c.humor[g.id] = 50; });
    if (!c.demog && IDOSOS[c.id] != null) c.demog = { idosos: IDOSOS[c.id], ini: IDOSOS[c.id] };
    if (!c.mkt) iniciaMercado(c);
  }
  function humorPonderado(c) { var s = 0, w = 0; PG.GRUPOS.forEach(function (g) { var x = pesoGrupo(c.id, g); s += x * (c.humor[g.id] != null ? c.humor[g.id] : 50); w += x; }); return s / w; }
  // longo prazo: envelhecimento pressiona a previdência; eventos climáticos extremos ficam mais frequentes
  function longoPrazo(G, c) {
    if (U.mes(G.t) !== 6 || !c.demog) return;
    var ritmo = { br: 0.42, mx: 0.38, ar: 0.3 }[c.id] || 0.28;
    c.demog.idosos += ritmo;
    c.extra = c.extra || {};
    c.extra.def = (c.extra.def || 0) + (c.leis.previdencia ? 0.015 : 0.05);
    var pClima = 0.08 + Math.max(0, U.ano(G.t) - 2027) * 0.004;
    if (U.chance(pClima)) {
      var ev = U.pick([['Seca histórica', 'quebra de safra e alta no preço dos alimentos'], ['Onda de calor extrema', 'apagões, mortes de idosos e perdas no campo'], ['Chuvas torrenciais', 'cidades alagadas e estradas destruídas']]);
      c.extra.pib = (c.extra.pib || 0) - 0.3; c.extra.inf = (c.extra.inf || 0) + 0.4;
      c.humor.agro = U.clamp((c.humor.agro || 50) - 6, 0, 100);
      PG.mundo.noticia(G, c.id, ev[0] + ' atinge ' + c.def.nome + ': ' + ev[1] + '. Cientistas ligam o evento ao aquecimento global.', 'crise', { peso: 1 });
      var p = G.jogador;
      if (p && p.pais === c.id && PG.carreira.ehChefeGoverno(p, c) && PG.crise) PG.crise.decisaoClima(G, c, ev[0]);
    }
  }
  function blocosMes(G, c) {
    iniciaPais(c);
    var perto = Object.keys(c.eleicoes || {}).some(function (k) { var dt = c.eleicoes[k] - G.t; return dt >= 0 && dt <= 3; });
    PG.GRUPOS.forEach(function (g) {
      var b = c.blocos[g.id], ap = c.humor[g.id] != null ? c.humor[g.id] : 50;
      var alvoMob = 18 + Math.abs(ap - 50) * 1.1 + (perto ? 22 : 0) + (b.rad * 0.25);
      b.mob = U.clamp(b.mob + (alvoMob - b.mob) * 0.2 + U.gauss() * 2, 0, 100);
      var alvoRad = 8 + Math.max(0, 38 - ap) * 1.6 + (c.eco.des > 10 && (g.id === 'trab' || g.id === 'jovens' || g.id === 'pobres') ? 12 : 0) + (c.eco.inf > 8 ? 8 : 0);
      b.rad = U.clamp(b.rad + (alvoRad - b.rad) * 0.06 + U.gauss(), 0, 100);
      // grupo hostil, mobilizado e radicalizado vai para a rua
      if (ap < 32 && b.mob > 58 && b.rad > 38 && U.chance(0.12) && !(c.protestos && c.protestos[g.id] && G.t - c.protestos[g.id] < 6)) {
        c.protestos = c.protestos || {}; c.protestos[g.id] = G.t;
        c.aprovExtra = (c.aprovExtra || 0) - 2;
        choque(G, c, -0.6, 'protestos');
        PG.mundo.noticia(G, c.id, U.pick(['Milhares de manifestantes', 'Protesto de', 'Ato convocado por movimentos de']) + ' ' + g.nome.toLowerCase() + ' toma as ruas de ' + U.pick((PG.EV_TOKENS.cidades[c.id] || ['várias cidades'])) + ' contra o governo.', 'governo', { peso: 1 });
        if (PG.crise && PG.crise.greve) PG.crise.greve(G, c, g.id);
      }
    });
  }

  // ===================== mercado em tempo real =====================
  var MKT0 = {
    br: { fx: 5.45, bolsa: 128000, risco: 250, moeda: 'R$/US$', indice: 'Ibovespa', riscoNome: 'risco-país (EMBI)' },
    pt: { fx: 0.92, bolsa: 6700, risco: 60, moeda: '€/US$', indice: 'PSI', riscoNome: 'spread sobre a Alemanha' },
    us: { fx: 100, bolsa: 5600, risco: 40, moeda: 'índice do dólar (DXY)', indice: 'S&P 500', riscoNome: 'CDS de 5 anos', dxy: true },
    fr: { fx: 0.92, bolsa: 7600, risco: 75, moeda: '€/US$', indice: 'CAC 40', riscoNome: 'spread sobre a Alemanha' },
    de: { fx: 0.92, bolsa: 19000, risco: 0, moeda: '€/US$', indice: 'DAX', riscoNome: 'juro do Bund 10 anos (pb)', bund: true },
    es: { fx: 0.92, bolsa: 11800, risco: 70, moeda: '€/US$', indice: 'IBEX 35', riscoNome: 'spread sobre a Alemanha' },
    it: { fx: 0.92, bolsa: 35000, risco: 120, moeda: '€/US$', indice: 'FTSE MIB', riscoNome: 'spread sobre a Alemanha' },
    uk: { fx: 0.78, bolsa: 8300, risco: 50, moeda: '£/US$', indice: 'FTSE 100', riscoNome: 'spread do gilt sobre o Bund' },
    ar: { fx: 1150, bolsa: 2000000, risco: 750, moeda: 'ARS/US$', indice: 'Merval', riscoNome: 'risco-país (EMBI)' },
    mx: { fx: 18.8, bolsa: 54000, risco: 320, moeda: 'MXN/US$', indice: 'S&P/BMV IPC', riscoNome: 'risco-país (EMBI)' }
  };
  function iniciaMercado(c) {
    var m = MKT0[c.id]; if (!m) return;
    c.mkt = { fx: m.fx, bolsa: m.bolsa, risco: m.risco, fx0: m.fx, bolsa0: m.bolsa, risco0: Math.max(m.risco, 20), def0: c.eco.deficit, div0: c.eco.divida, choque: 0, hist: { fx: [m.fx], bolsa: [m.bolsa], risco: [m.risco] }, var: { fx: 0, bolsa: 0, risco: 0 }, motivos: [] };
  }
  function choque(G, c, x, motivo) {
    iniciaPais(c); if (!c.mkt) return;
    if (x < 0 && PG.meta) x *= PG.meta.dif(G).mercado;
    if (x < 0 && G.jogador && G.jogador.pais === c.id && PG.equipe && PG.carreira.tier(G, G.jogador) >= 3) x *= 1 - PG.equipe.nivel(G, 'economista') * 0.07;
    c.mkt.choque += x;
    if (motivo) { c.mkt.motivos.unshift({ t: G.t, x: Math.round(x * 10) / 10, txt: motivo }); if (c.mkt.motivos.length > 8) c.mkt.motivos.length = 8; }
  }
  function mercadoMes(G, c) {
    iniciaPais(c); var m = c.mkt; if (!m) return;
    var e = c.eco, ant = { fx: m.fx, bolsa: m.bolsa, risco: m.risco };
    var fund = (e.conf - 55) / 100 - (e.deficit - m.def0) / 35 - (e.divida - m.div0) / 300 + (G.global.cresMundo - 3) / 20;
    var s = m.choque; m.choque = 0;
    // risco: puxado pelos fundamentos, empurrado pelos choques
    var alvoR = m.risco0 * Math.exp(-2.2 * fund) * (1 + Math.max(0, G.global.tensao - 50) / 200);
    m.risco = Math.max(5, m.risco + (alvoR - m.risco) * 0.25 + m.risco * (-s * 0.07 + U.gauss() * 0.04));
    // câmbio: diferencial de inflação + confiança (no DXY, crise lá fora fortalece o dólar)
    var dInf = (e.inf - 2.5) / 1200;
    if (c.euro) m.fx = G.global.eur; // a zona do euro tem uma moeda só
    else if (MKT0[c.id].dxy) m.fx = m.fx * (1 + U.gauss() * 0.012 + (G.global.tensao - 50) / 5000) + (100 - m.fx) * 0.04;
    else { var alvoF = m.fx0 * Math.exp(-0.9 * fund) ; m.fx0 *= 1 + (c.euro || c.id === 'uk' ? 0 : dInf); m.fx = m.fx * (1 + (c.euro || c.id === 'uk' ? 0 : dInf) - s * 0.012 + U.gauss() * 0.018) + (alvoF - m.fx) * 0.15; }
    // bolsa: lucro nominal das empresas + humor
    m.bolsa = m.bolsa * (1 + (e.cres + e.inf) / 1200 + s * 0.02 + U.gauss() * 0.028 - (m.risco - ant.risco) / Math.max(200, m.risco0 * 4));
    m.var = { fx: (m.fx / ant.fx - 1) * 100, bolsa: (m.bolsa / ant.bolsa - 1) * 100, risco: m.risco - ant.risco };
    ['fx', 'bolsa', 'risco'].forEach(function (k) { m.hist[k].push(m[k]); if (m.hist[k].length > 36) m.hist[k].shift(); });
    // o estresse de mercado contamina a economia real aos poucos
    if (m.risco > m.risco0 * 1.8 + 40) c.confExtra = (c.confExtra || 0) - 0.6;
    if (G.jogador && G.jogador.pais === c.id && Math.abs(m.var.bolsa) > 6) PG.mundo.noticia(G, c.id, (m.var.bolsa > 0 ? 'Euforia: ' : 'Dia de pânico: ') + MKT0[c.id].indice + ' ' + (m.var.bolsa > 0 ? 'sobe ' : 'cai ') + U.fmt(Math.abs(m.var.bolsa), 1) + '% no mês' + (m.motivos[0] && m.motivos[0].t >= G.t - 1 ? ', após ' + m.motivos[0].txt : '') + '.', 'mundo');
  }
  function infoMercado(c) { return MKT0[c.id] || null; }

  // ===================== mês =====================
  function mes(G) {
    var p = G.jogador; if (!p) return;
    iniciaJogador(p);
    var c = G.paises[p.pais];
    // euro: uma cotação para todos os países da moeda, puxada pelo BCE e pelo humor global
    G.global.eur = (G.global.eur || 0.92) * (1 + U.gauss() * 0.014 + (G.global.tensao - 50) / 6000) + (0.92 - (G.global.eur || 0.92)) * 0.04;
    for (var k in G.paises) {
      var cc = G.paises[k]; blocosMes(G, cc); mercadoMes(G, cc); longoPrazo(G, cc);
      // a aprovação do governo segue o humor dos grupos, com o peso de cada um no país
      cc.aprovExtra = (cc.aprovExtra || 0) + (humorPonderado(cc) - cc.aprov) * 0.04;
      // câmbio contamina a inflação de 2 a 6 meses depois (onde a moeda é própria)
      if (cc.mkt && !cc.euro && cc.mkt.hist.fx.length > 6) { var dep = cc.mkt.hist.fx[cc.mkt.hist.fx.length - 1] / cc.mkt.hist.fx[cc.mkt.hist.fx.length - 7] - 1; if (infoMercado(cc) && infoMercado(cc).dxy) dep = -dep * 0.3; var novo = U.clamp(dep * 100 * 0.1, -1.2, 4); cc.infFx = novo; }
    }
    // capital político: renda mensal e desgaste
    var chefe = K().ehChefeGoverno(p, c);
    var renda = PG.meta.dif(G).capital * (p.estresse > 75 ? 0.8 : 1) * (1.5 + p.prest / 45) + (p.lider ? 1 : 0) + (chefe ? (c.aprov - 40) / 12 : 0) + (p.cred - 60) / 40;
    p.capital = U.clamp(p.capital + renda - (p.capital > 70 ? (p.capital - 70) * 0.05 : 0), 0, 100);
    // estresse: agenda cheia, crises e investigações acumulam; folga alivia
    if (p.estresse == null) p.estresse = 20;
    var carga = (p.paUsado || 0) * 3.2 - (p.paSobra || 0) * 4 + (p.investigacao ? 6 : 0) + ((G.decisoes || []).some(function (d) { return !d.feita; }) ? 4 : 0) + (p.candidatura && p.candidatura.t - G.t <= 3 ? 4 : 0) - 6;
    p.estresse = U.clamp(p.estresse + carga, 0, 100);
    if (p.estresse > 75) { p.saude = Math.max(5, (p.saude || 90) - 0.8); if (U.chance(0.08)) { PG.carreira.aplicaEf(G, p, { rep: -3, fama: 3 }, true); PG.mundo.noticia(G, p.pais, 'Esgotado(a), ' + p.nome + ' ' + U.pick(['perde a calma com uma repórter e a cena viraliza', 'troca nomes de ministros num discurso', 'diz uma frase atravessada sobre aposentados numa entrevista', 'abandona uma entrevista ao vivo']) + '.', 'jogador', { valencia: -1 }); } }
    // credibilidade volta devagar
    p.cred = U.clamp(p.cred + (p.cred < 60 ? 0.25 : -0.05), 0, 100);
    // NPCs com ambição: desafio à sua liderança no partido
    if (p.lider && c.politicos && U.chance(0.025)) {
      var riv = c.politicos.filter(function (n) { return n.partido === p.partido && !n.real && n.ambicao > 0.75 && n.rel < 10; })[0];
      if (riv) {
        var forca = p.prest * 0.5 + p.partidoRel * 0.5 + p.capital * 0.2, dele = 30 + riv.influencia * 0.8 + riv.ambicao * 25 + U.gauss() * 12;
        if (dele > forca) { p.lider = false; p.partidoRel -= 8; capital(G, -10, 'perdeu a liderança do partido'); K().registro(G, p, riv.nome + ' articulou com a bancada e tomou de você a liderança do partido.'); PG.mundo.noticia(G, c.id, riv.nome + ' derruba ' + p.nome + ' e assume a liderança do ' + PG.bast.sigla(c, p.partido) + '.', 'jogador', { valencia: -1 }); riv.rel -= 15; }
        else { capital(G, 4, 'resistiu a um desafio interno'); K().registro(G, p, riv.nome + ' tentou tomar a liderança do partido, mas você manteve o controle.'); riv.rel -= 10; riv.rancor = Math.min(100, (riv.rancor || 0) + 25); }
      }
    }
  }

  // ===================== personagens: traços que faltavam =====================
  function completaNpc(n) {
    if (n.competencia == null) n.competencia = U.clamp(0.3 + U.rand() * 0.6 + (n.real ? 0.1 : 0), 0, 1);
    if (n.escrupulos == null) n.escrupulos = n.real ? 0.95 : U.clamp(1 - n.ganancia * 0.8 + U.gauss() * 0.1, 0, 1);
    if (n.ambicao == null) n.ambicao = U.rand();
    if (n.lealdade == null) n.lealdade = 0.5;
    return n;
  }
  // o que o jogador consegue saber de um personagem: estimativa com erro (névoa) que diminui com a equipe
  function estima(G, v, id) {
    var p = G.jogador, prec = PG.equipe ? PG.equipe.precisao(G) : 0.5;
    var h = 0; String(id).split('').forEach(function (ch) { h = (h * 31 + ch.charCodeAt(0)) >>> 0; });
    var ruido = ((h % 1000) / 1000 - 0.5) * 0.6 * (1 - prec);
    var x = U.clamp(v + ruido, 0, 1);
    return x > 0.7 ? 'alta' : x > 0.4 ? 'média' : 'baixa';
  }

  return { PROMESSAS: PROMESSAS, iniciaJogador: iniciaJogador, capital: capital, prometer: prometer, prometerAuto: prometerAuto, checaPromessas: checaPromessas, checaCorrupcao: checaCorrupcao,
    iniciaPais: iniciaPais, pesoGrupo: pesoGrupo, humorPonderado: humorPonderado, choque: choque, infoMercado: infoMercado, mes: mes, completaNpc: completaNpc, estima: estima };
})();
