/* Corrida eleitoral: tudo o que acontece entre a pré-campanha e a posse.
   - Até 8 meses antes da eleição abre a corrida: pré-candidatos, pesquisas de institutos reais do país,
     convenções e vices, início da propaganda, debates na TV, reta final e voto útil.
   - O resultado da urna segue as pesquisas, com erro: zebras acontecem, mas raramente.
   - O 2º turno é disputado no mês seguinte: apoios dos derrotados, novo debate e novas pesquisas.
   - Na noite da eleição, a apuração é contada aos poucos (região por região ou zona por zona),
     com viradas, projeções e o discurso de quem ganhou ou perdeu.
   Só o país do jogador tem corrida acompanhada; no resto do mundo as eleições seguem o motor simples. */
PG.corrida = (function () {
  var U = PG.util;

  // [nome, amostra típica, viés (−1 puxa para a esquerda, +1 para a direita)]
  var INST = {
    br: [['Datafolha', 2500, 0], ['Quaest', 2000, 0], ['AtlasIntel', 3500, 0.5], ['Ipec', 2000, -0.3], ['Paraná Pesquisas', 2000, 0.6], ['PoderData', 2500, 0.2]],
    us: [['Gallup', 1500, 0], ['YouGov/The Economist', 1600, -0.2], ['Siena/The New York Times', 1200, 0], ['Emerson College', 1400, 0.2], ['Quinnipiac', 1500, -0.2], ['Rasmussen Reports', 1800, 0.6], ['Marist', 1300, -0.1]],
    pt: [['Aximage', 800, 0.2], ['CESOP–Universidade Católica', 1500, 0], ['Intercampus', 600, -0.2], ['Pitagórica', 600, 0.1], ['ICS/ISCTE', 800, -0.1]],
    fr: [['Ifop', 1500, 0.1], ['Elabe', 1400, 0], ['Ipsos', 1500, 0], ['OpinionWay', 1200, 0.3], ['Harris Interactive', 1300, 0], ['Odoxa', 1000, -0.1]],
    de: [['Infratest dimap', 1300, 0], ['Forschungsgruppe Wahlen', 1300, 0], ['Forsa', 2500, -0.2], ['INSA', 2000, 0.4], ['Allensbach', 1100, 0.1], ['YouGov', 1800, 0]],
    es: [['CIS', 4000, -0.6], ['40dB', 2000, -0.2], ['GAD3', 1500, 0.3], ['Sigma Dos', 1500, 0.2], ['NC Report', 1000, 0.5]],
    it: [['SWG', 1200, 0], ['Tecnè', 1000, 0.3], ['EMG', 1500, 0], ['Ipsos', 1000, 0], ['YouTrend/Quorum', 800, -0.1], ['Demopolis', 1000, -0.1]],
    uk: [['YouGov', 2000, 0], ['Ipsos', 1000, -0.1], ['Opinium', 2000, 0.1], ['Savanta', 2200, 0], ['Survation', 1500, -0.1], ['More in Common', 2000, 0.2]],
    ar: [['Poliarquía', 1200, 0], ['Zuban Córdoba', 1500, -0.4], ['Opina Argentina', 1000, 0.2], ['Management & Fit', 2000, 0.3], ['Analogías', 1400, -0.3]],
    mx: [['Enkoll', 1200, -0.2], ['El Financiero', 1000, 0], ['Mitofsky', 1000, 0.1], ['Buendía & Márquez', 1200, 0], ['Massive Caller', 3000, 0.3]],
    def: [['Ipsos', 1200, 0], ['YouGov', 1500, 0], ['Kantar', 1200, 0]]
  };
  var TV = {
    br: ['Band', 'SBT/CNN Brasil', 'Record', 'TV Globo'], us: ['CNN', 'ABC News', 'NBC News', 'CBS News'], pt: ['RTP', 'SIC', 'TVI', 'CNN Portugal'],
    fr: ['TF1', 'France 2', 'BFMTV'], de: ['ARD', 'ZDF', 'RTL'], es: ['RTVE', 'Atresmedia', 'Mediaset España'], it: ['Rai 1', 'La7', 'Mediaset'],
    uk: ['BBC', 'ITV', 'Sky News', 'Channel 4'], ar: ['TV Pública', 'TN', 'América TV'], mx: ['INE (debate oficial)', 'Televisa', 'TV Azteca']
  };
  var PROPAGANDA = {
    br: 'o horário eleitoral gratuito no rádio e na TV', us: 'a temporada de anúncios na TV depois das convenções nacionais', pt: 'a campanha oficial, com tempos de antena na televisão',
    fr: 'a campanha oficial, com tempo de antena igual para todos', de: 'a fase quente da campanha, com cartazes e spots na TV pública', es: 'a campanha oficial de 15 dias',
    it: 'a campanha oficial, com a par condicio na TV', uk: 'a campanha oficial, com os manifestos dos partidos', ar: 'a campanha oficial e os espaços gratuitos na TV', mx: 'a campanha oficial e os spots do INE'
  };
  var CONV = { br: 'Convenções partidárias', us: 'Convenções nacionais', pt: 'Entrega das candidaturas', fr: 'Entrega das 500 assinaturas', ar: 'PASO (primárias obrigatórias)', mx: 'Registro no INE', uk: 'Entrega das candidaturas', de: 'Listas dos partidos', es: 'Listas dos partidos', it: 'Listas dos partidos' };
  var BOCA = { br: 'Ipec', us: 'Edison Research (pool das TVs)', pt: 'CESOP–Católica', fr: 'Ipsos para France TV', de: 'Infratest dimap para a ARD', es: 'GAD3 para a RTVE', it: 'Opinio para a Rai', uk: 'Ipsos para BBC/ITV/Sky', ar: 'Poliarquía', mx: 'Enkoll' };

  function lista(G) { return G.corridas || (G.corridas = []); }
  function partido(c, id) { return U.byId(c.partidos, id); }
  function cor(c, id) { var p = partido(c, id); return p ? p.cor : '#8a857a'; }
  function dir(pos) { return PG.mapa.direita(pos || { e: 0, s: 0 }); }
  function tv(c, i) { var L = TV[c.id] || ['TV pública', 'principal emissora']; return L[i % L.length]; }
  function inst(c) { return INST[c.id] || INST.def; }
  function nomeEl(k) { return { municipal: 'municipais', geral: 'gerais', legislativa: 'legislativas', presidencial: 'presidenciais', regional: 'regionais', europeia: 'europeias' }[k] || k; }
  function diario(G, r, txt) { r.diario.unshift({ t: G.t, txt: txt }); if (r.diario.length > 30) r.diario.length = 30; }
  function ativa(G, c, cargoId) { return lista(G).filter(function (r) { return r.pais === c.id && r.cargo === cargoId && !r.encerrada; })[0] || null; }

  // ===================== criação =====================
  function mes(G) {
    var j = G.jogador; if (!j || j.aposentado) return;
    var c = G.paises[j.pais]; if (!c || !c.def) return;
    criar(G, c);
    lista(G).forEach(function (r) { if (!r.encerrada && r.pais === c.id) atualizar(G, c, r); });
    discursos(G, c);
    G.corridas = lista(G).filter(function (r) { return !r.encerrada || G.t - (r.fim || r.t) < 4; });
  }

  function criar(G, c) {
    var d = c.def, j = G.jogador;
    // presidência (ou chefia de Estado eleita pelo voto direto)
    d.cargos.forEach(function (cg) {
      if ((cg.tipo !== 'chefe_ambos' && cg.tipo !== 'chefe_estado') || cg.acesso !== 'eleicao') return;
      var te = c.eleicoes[cg.cal]; if (te == null) return;
      if (te - G.t > 8 || te < G.t) return;
      if (lista(G).some(function (r) { return r.chave === cg.id + '@' + te; })) return;
      novaPres(G, c, cg, te);
    });
    // eleição parlamentar (sistemas em que ela define o governo)
    if (d.sistema !== 'presidencial') {
      var key = c.eleicoes.legislativa != null ? 'legislativa' : 'geral', te2 = c.eleicoes[key];
      var aberta = lista(G).filter(function (r) { return r.modo === 'leg' && r.pais === c.id && !r.encerrada; })[0];
      if (aberta && aberta.t !== te2 && te2 >= G.t) { // eleição antecipada
        diario(G, aberta, 'Eleição antecipada: a votação passa para ' + U.dataLonga(te2) + '.');
        aberta.t = te2; aberta.chave = 'leg@' + te2; aberta.agenda = agendaPadrao(G, c, aberta);
      }
      if (te2 != null && te2 - G.t <= 8 && te2 >= G.t && !lista(G).some(function (r) { return r.chave === 'leg@' + te2; })) novaLeg(G, c, key, te2);
    }
    // a disputa do próprio jogador
    var cand = j.candidatura;
    if (cand) {
      var dc = PG.carreira.cargoDef(j.pais, cand.cargo);
      if (dc && dc.tipo !== 'chefe_ambos' && dc.tipo !== 'chefe_estado' && dc.acesso !== 'indireta' && cand.t - G.t <= 8 && cand.t >= G.t &&
        !lista(G).some(function (r) { return r.modo !== 'pres' && r.modo !== 'leg' && r.cargo === dc.id && !r.encerrada; })) novaJog(G, c, dc, cand.t);
    }
  }

  function base(G, c, cg, te, modo) {
    return { id: U.uid('cr'), pais: c.id, cargo: cg ? cg.id : null, modo: modo, t: te, criado: G.t, turnos: cg && cg.turnos || 1, colegio: !!(cg && cg.colegio),
      cands: [], pesq: [], pesq2: [], diario: [], agenda: [], turno: 1, encerrada: false };
  }

  function novaPres(G, c, cg, te) {
    var r = base(G, c, cg, te, 'pres');
    r.chave = cg.id + '@' + te; r.titulo = cg.titulo.split(' (')[0]; r.key = cg.cal;
    var tot = c.def.camara.total;
    var ord = c.partidos.slice().sort(function (a, b) { return (b.voto || b.cad / tot * 100) - (a.voto || a.cad / tot * 100); });
    var n = 0;
    ord.forEach(function (p, i) {
      if (n >= (c.id === 'us' ? 2 : 5)) return;
      if (p.ideo === 'centrao' && c.id === 'br' && !U.chance(0.25)) return; // o centrão raramente lança candidato próprio
      if (c.id === 'us' && i > 1) return;
      var nome = PG.elenco.candidatoPartido(G, c, p, cg);
      if (G.jogador && nome === G.jogador.nome) nome = U.nome(c.def.lang);
      r.cands.push(candidato(G, c, p, nome, n));
      n++;
    });
    r.agenda = agendaPadrao(G, c, r);
    diario(G, r, 'A corrida para ' + r.titulo + ' começa a esquentar: ' + r.cands.map(function (x) { return x.nome + ' (' + x.sigla + ')'; }).join(', ') + ' aparecem como pré-candidatos.');
    lista(G).push(r);
    sincronizaJogador(G, c, r);
    return r;
  }
  function candidato(G, c, p, nome, rank) {
    var npc = (c.politicos || []).filter(function (x) { return x.nome === nome; })[0];
    return { k: U.uid('k'), nome: nome, sigla: p.sigla, partido: p.id, pos: p.pos, cor: p.cor, rank: rank, q: U.gauss() * 0.1, mom: 0, carisma: U.gauss(), npc: npc ? npc.id : null, real: !!(npc && npc.real), vice: null };
  }

  function novaLeg(G, c, key, te) {
    var r = base(G, c, null, te, 'leg');
    r.chave = 'leg@' + te; r.key = key; r.titulo = c.def.camara.nome;
    var tot = c.def.camara.total;
    c.partidos.slice().sort(function (a, b) { return (b.voto || b.cad / tot * 100) - (a.voto || a.cad / tot * 100); }).slice(0, 7).forEach(function (p, i) {
      r.cands.push({ k: p.id, nome: p.nome, lider: p.lider, sigla: p.sigla, partido: p.id, pos: p.pos, cor: p.cor, rank: i, mom: 0, carisma: U.gauss() });
    });
    r.agenda = agendaPadrao(G, c, r);
    diario(G, r, 'Partidos entram em clima de campanha para as eleições ' + nomeEl(key) + ' de ' + U.dataLonga(te) + '.');
    lista(G).push(r);
    return r;
  }

  // disputa do jogador para cargos locais, regionais, Senado, distrito ou lista proporcional
  function majoritaria(c, d) {
    if (['exec_local', 'exec_reg', 'leg_sup'].indexOf(d.tipo) >= 0) return true;
    return ['us', 'uk', 'fr'].indexOf(c.id) >= 0 && ['leg_nac', 'leg_reg', 'leg_local'].indexOf(d.tipo) >= 0;
  }
  function pesoBase(c, nomeBase) {
    var regs = PG.REGIOES[c.id] || [], tot = U.sum(regs, function (x) { return x.peso; }) || 100;
    var r = regs.filter(function (x) { return x.nome === nomeBase; })[0];
    return r ? r.peso / tot * 100 : 100 / Math.max(1, regs.length || 10);
  }
  function novaJog(G, c, d, te) {
    var j = G.jogador, pj = partido(c, j.partido);
    var maj = majoritaria(c, d);
    var r = base(G, c, d, te, maj ? 'maj' : 'lista');
    r.chave = 'jog@' + d.id + '@' + te; r.titulo = d.titulo.split(' (')[0]; r.key = d.cal || 'europeia';
    r.local = d.tipo === 'eu_mep' ? c.def.nome : (j.mandato && j.mandato.base) || j.base;
    r.turnos = maj && ((c.id === 'br' && (d.tipo === 'exec_local' || d.tipo === 'exec_reg')) || (c.id === 'fr' && d.tipo !== 'leg_sup')) ? 2 : 1;
    r.jog = true;
    var eu = { k: 'eu', nome: j.nome, sigla: pj.sigla, partido: pj.id, pos: j.pos, cor: pj.cor, jogador: true, mom: 0, carisma: 0 };
    if (maj) {
      // adversários fictícios dos partidos mais fortes de outros campos
      var outros = c.partidos.filter(function (x) { return x.id !== j.partido && !(c.id === 'br' && x.ideo === 'centrao' && U.chance(0.5)); })
        .sort(function (a, b) { return (b.voto || b.cad) - (a.voto || a.cad); });
      var escolhidos = [], usados = {};
      outros.forEach(function (x) { if (escolhidos.length < 3 && !usados[x.ideo]) { escolhidos.push(x); usados[x.ideo] = 1; } });
      var forcas = [1 + U.gauss() * 4, -12 + U.gauss() * 4, -25 + U.gauss() * 4];
      r.cands = [eu].concat(escolhidos.slice(0, c.id === 'us' || c.id === 'uk' ? 2 : 3).map(function (x, i) {
        return { k: U.uid('k'), nome: U.nome(c.def.lang), sigla: x.sigla, partido: x.id, pos: x.pos, cor: x.cor, forte: forcas[i], mom: 0, carisma: U.gauss(), rank: i };
      }));
    } else {
      // lista proporcional: quantas cadeiras o distrito tem, quantas o partido deve fazer e quantos votos o último eleito costuma ter
      var peso = d.tipo === 'eu_mep' ? 100 : pesoBase(c, r.local);
      var MEP = { pt: 21, es: 61, fr: 81, de: 96, it: 76 };
      var nFed = c.id === 'br' ? U.clamp(Math.round(513 * peso / 100), 8, 70) : Math.max(4, Math.round(c.def.camara.total * peso / 100));
      var N = d.tipo === 'eu_mep' ? (MEP[c.id] || 20) : d.tipo === 'leg_nac' ? nFed : d.tipo === 'leg_reg' ? (c.id === 'br' ? (nFed <= 12 ? nFed * 3 : 36 + nFed - 12) : 60) : U.clamp(Math.round(15 + peso * 1.6), 13, 55);
      var eleitores = c.def.pop * 1e6 * 0.72 * (peso / 100) * (d.tipo === 'leg_local' ? 0.3 : 1);
      var validos = eleitores * (c.id === 'br' || c.id === 'ar' ? 0.78 : 0.62);
      r.lista = { N: N, qe: Math.round(validos / N), corte: Math.round(validos / N * 0.62), colegas: [] };
      r.cands = [eu];
      var nCol = 10;
      for (var i = 0; i < nCol; i++) r.lista.colegas.push({ nome: U.nome(c.def.lang), z: U.gauss() * 0.55 + (i < 2 ? 0.5 : 0) });
      r.serie = [];
    }
    r.agenda = agendaPadrao(G, c, r);
    diario(G, r, 'Sua pré-campanha para ' + r.titulo + (r.local ? ' (' + r.local + ')' : '') + ' começa. ' + (r.modo === 'maj' ? 'Adversários: ' + r.cands.slice(1).map(function (x) { return x.nome + ' (' + x.sigla + ')'; }).join(', ') + '.' : 'São ' + r.lista.N + ' vagas em disputa.'));
    lista(G).push(r);
    return r;
  }

  function agendaPadrao(G, c, r) {
    var t = r.t, A = [];
    function add(dt, id, txt) { if (t - dt >= G.t) A.push({ t: t - dt, id: id, txt: txt, feito: false }); }
    if (r.modo === 'pres' || r.modo === 'leg') {
      add(6, 'pre', 'Pré-campanha');
      add(3, 'conv', CONV[c.id] || 'Registro das candidaturas');
      add(2, 'prop', 'Início da propaganda');
      add(2, 'deb', 'Debate na ' + tv(c, 0));
      add(1, 'deb', 'Debate na ' + tv(c, 1));
      add(0, 'reta', 'Reta final e votação');
      if (r.turnos === 2) A.push({ t: t + 1, id: '2t', txt: '2º turno (se necessário)', feito: false, cond: true });
    } else {
      add(3, 'conv', 'Convenção do partido');
      add(2, 'prop', 'Início da propaganda');
      if (r.modo === 'maj') add(1, 'deb', 'Debate na ' + (c.id === 'br' ? 'afiliada regional da ' + tv(c, 3) : 'TV local'));
      add(0, 'reta', 'Reta final e votação');
      if (r.turnos === 2) A.push({ t: t + 1, id: '2t', txt: '2º turno (se necessário)', feito: false, cond: true });
    }
    return A;
  }

  // o jogador entra na corrida presidencial no lugar do nome do partido
  function sincronizaJogador(G, c, r) {
    var j = G.jogador;
    if (r.modo !== 'pres' || r.turno !== 1) return;
    var em = j.candidatura && j.candidatura.cargo === r.cargo && j.candidatura.t === r.t;
    var tem = r.cands.some(function (x) { return x.jogador; });
    if (em && !tem) {
      var pj = partido(c, j.partido), i = -1;
      r.cands.forEach(function (x, k) { if (x.partido === j.partido) i = k; });
      var eu = { k: 'eu', nome: j.nome, sigla: pj.sigla, partido: pj.id, pos: j.pos, cor: pj.cor, jogador: true, rank: i >= 0 ? r.cands[i].rank : r.cands.length, q: 0, mom: 0, carisma: 0, vice: null };
      if (i >= 0) { diario(G, r, r.cands[i].nome + ' retira a pré-candidatura e o ' + pj.sigla + ' fecha com ' + j.nome + '.'); r.cands[i] = eu; }
      else { r.cands.push(eu); diario(G, r, j.nome + ' (' + pj.sigla + ') entra na disputa.'); }
      r.jog = true;
    }
  }

  // ===================== força de cada candidato =====================
  function forcaPres(G, c, x, base) {
    var p = partido(c, x.partido); if (!p) return 1;
    var f = base + 4 / ((x.rank || 0) + 1);
    if (c.gov.chefePartido === p.id) f *= Math.exp((c.aprov - 45) / 60); // governo bem avaliado ajuda; mal avaliado afunda
    if (x.jogador) f = PG.eleicoes.forcaJogador(G, G.jogador, c, p, f);
    else f *= Math.exp((x.q || 0) + (G.tend[p.ideo] || 0));
    return Math.max(0.5, Math.pow(f * Math.exp(x.mom || 0), 0.85)); // eleitorado polarizado: vitórias esmagadoras são raras
  }
  function indiceJog(G, c, r) {
    var d = PG.carreira.cargoDef(c.id, r.cargo), x = PG.carreira.indiceEleitoral(G, G.jogador, c, d);
    return x.s - x.dif;
  }
  function forcaMaj(G, c, r, x) { return x.jogador ? indiceJog(G, c, r) + (x.mom || 0) * 20 : x.forte + (x.mom || 0) * 20; }

  // participação "verdadeira" de cada candidato hoje (o que a urna daria se a eleição fosse agora)
  function verdade(G, c, r) {
    var cs = r.turno === 2 ? r.final : r.cands;
    if (r.modo === 'pres' && r.turno === 2) { var f2 = forcas2(G, c, c.segundo || r.s2); var s2 = f2.va + f2.vb; return [f2.va / s2 * 100, f2.vb / s2 * 100]; }
    if (r.modo === 'pres') {
      var bs = PG.eleicoes.campos(G, c, cs);
      var cl = cs.map(function (x, i) { return { nome: x.nome, sigla: x.sigla, partido: x.partido, pos: x.pos, forca: forcaPres(G, c, x, bs[i]), jogador: !!x.jogador }; });
      PG.mapa.apurar(G, c, cl);
      return cl.map(function (x) { return x.pct; });
    }
    if (r.modo === 'leg') {
      var w = cs.map(function (x) { var p = partido(c, x.partido); return p ? PG.eleicoes.forcaPartido(G, c, p) * Math.exp(x.mom || 0) : 0.5; });
      var tot = c.def.camara.total, outros = U.sum(c.partidos, function (p) { return cs.some(function (x) { return x.partido === p.id; }) ? 0 : PG.eleicoes.forcaPartido(G, c, p); });
      var s = U.sum(w) + outros;
      return w.map(function (v) { return v / s * 100; });
    }
    if (r.modo === 'maj') {
      var e = cs.map(function (x) { return Math.exp(forcaMaj(G, c, r, x) / 28); }), se = U.sum(e);
      return e.map(function (v) { return v / se * 100; });
    }
    return null;
  }

  // ===================== mês a mês =====================
  function atualizar(G, c, r) {
    sincronizaJogador(G, c, r);
    var tAlvo = r.turno === 2 ? r.t2 : r.t, ml = tAlvo - G.t;
    if (ml < 0) { r.encerrada = true; r.fim = G.t; return; }
    (r.turno === 2 ? r.final : r.cands).forEach(function (x) {
      x.mom = (x.mom || 0) * 0.85 + U.gauss() * 0.035;
      if (r.modo === 'maj' && !x.jogador) x.forte += U.gauss() * 0.8;
    });
    r.agenda.forEach(function (a) { if (a.t === G.t && !a.feito && !(a.id === '2t' && r.turno !== 2)) { a.feito = true; evento(G, c, r, a, ml); } });
    r.fase = r.turno === 2 ? 'Campanha do 2º turno' : ml >= 4 ? 'Pré-campanha' : ml >= 3 ? 'Convenções' : ml >= 1 ? 'Campanha oficial' : 'Reta final';
    if (r.modo === 'lista') { serieLista(G, c, r); return; }
    sondar(G, c, r, ml);
  }

  function evento(G, c, r, a, ml) {
    var j = G.jogador, cs = r.turno === 2 ? r.final : r.cands;
    var euAqui = cs.some(function (x) { return x.jogador; });
    switch (a.id) {
      case 'pre':
        if (r.modo === 'pres') PG.mundo.noticia(G, c.id, 'Pré-campanha para ' + r.titulo + ': ' + cs.map(function (x) { return x.nome + ' (' + x.sigla + ')'; }).join(', ') + ' se movimentam de olho na eleição de ' + U.dataLonga(r.t) + '.', 'eleicao', { semImprensa: true });
        break;
      case 'conv':
        if (r.modo === 'pres') {
          cs.forEach(function (x) {
            if (x.jogador) return;
            var aliado = c.partidos.filter(function (p) { return p.id !== x.partido; }).sort(function (p1, p2) { return PG.eleicoes.dist(p1.pos, x.pos) - PG.eleicoes.dist(p2.pos, x.pos); })[0];
            x.vice = U.nome(c.def.lang) + ' (' + (aliado ? aliado.sigla : x.sigla) + ')';
          });
          var txt = (CONV[c.id] || 'Convenções') + ': ' + cs.filter(function (x) { return !x.jogador; }).map(function (x) { return x.nome + ' (' + x.sigla + '), com vice ' + x.vice; }).join('; ') + '.';
          diario(G, r, txt); PG.mundo.noticia(G, c.id, txt, 'eleicao');
          if (euAqui) agendarAcontecimento(G, 'vice_escolha', ctxVice(G, c));
        } else if (r.modo === 'leg') {
          diario(G, r, 'Partidos registram listas e lançam programas de governo. ' + cs.slice(0, 3).map(function (x) { return x.sigla + ' aposta em ' + (x.lider || 'seu líder'); }).join('; ') + '.');
        } else {
          diario(G, r, 'A convenção do ' + cs[0].sigla + ' oficializa sua candidatura a ' + r.titulo + '.' + (r.modo === 'maj' ? ' Adversários registrados: ' + cs.slice(1).map(function (x) { return x.nome + ' (' + x.sigla + ')'; }).join(', ') + '.' : ''));
        }
        break;
      case 'prop':
        if (r.modo === 'pres' || r.modo === 'leg') {
          // tempo de TV proporcional às bancadas (regra brasileira); nos outros países, peso do partido
          var tot = c.def.camara.total, med = 1 / cs.length;
          cs.forEach(function (x) { var p = partido(c, x.partido); var sh = p ? p.cad / tot : 0; x.tvTempo = Math.round(sh * 100); if (c.id === 'br') x.mom += (sh - med) * 0.12; });
          var t2 = 'Começa ' + (PROPAGANDA[c.id] || 'a propaganda eleitoral') + '.' + (c.id === 'br' && r.modo === 'pres' ? ' Mais tempo de TV: ' + cs.slice().sort(function (a1, b1) { return b1.tvTempo - a1.tvTempo; }).slice(0, 2).map(function (x) { return x.nome; }).join(' e ') + '.' : '');
          diario(G, r, t2); PG.mundo.noticia(G, c.id, t2, 'eleicao', { semImprensa: true });
        } else diario(G, r, 'Começa a propaganda: santinhos, carros de som, inserções na TV e anúncios nas redes.');
        break;
      case 'deb':
        debate(G, c, r, a.txt.replace(/^Debate na /, ''), euAqui);
        break;
      case 'reta':
        if (r.modo === 'pres' || r.modo === 'maj') {
          var v = verdade(G, c, r), ord = cs.map(function (x, i) { return { x: x, v: v[i] }; }).sort(function (a1, b1) { return b1.v - a1.v; });
          // voto útil: quem está fora do páreo perde eleitores para os dois primeiros
          ord.forEach(function (o, i) { if (i >= 2) o.x.mom -= r.turnos === 2 ? 0.04 : 0.1; else o.x.mom += r.turnos === 2 ? 0.01 : 0.03; });
          if (ord.length > 2) diario(G, r, 'Reta final: campanha do voto útil pressiona ' + ord.slice(2).map(function (o) { return o.x.nome; }).join(', ') + '.');
        }
        break;
      case '2t':
        if (r.modo === 'pres') apoios(G, c, r);
        debate(G, c, r, tv(c, 3), euAqui);
        break;
    }
  }

  function debate(G, c, r, emissora, euAqui) {
    var cs = r.turno === 2 ? r.final : r.cands;
    var npcs = cs.filter(function (x) { return !x.jogador; });
    if (!npcs.length) return;
    var notas = npcs.map(function (x) { return { x: x, n: x.carisma * 0.7 + U.gauss() }; }).sort(function (a, b) { return b.n - a.n; });
    var v = verdade(G, c, r), lider = cs[v.indexOf(Math.max.apply(null, v))];
    notas[0].x.mom += 0.05;
    if (notas.length > 1) notas[notas.length - 1].x.mom -= 0.03;
    var quem = r.modo === 'leg' ? function (x) { return (x.lider || x.nome) + ' (' + x.sigla + ')'; } : function (x) { return x.nome; };
    var txt = 'Debate na ' + emissora + ': ' + quem(notas[0].x) + ' se sai melhor' + (notas.length > 1 ? ' e ' + quem(notas[notas.length - 1].x) + ' tropeça' : '') + (lider && !lider.jogador ? '; ' + quem(lider) + ', na frente nas pesquisas, vira alvo dos adversários' : '') + '.';
    diario(G, r, txt);
    PG.mundo.noticia(G, c.id, txt, 'eleicao');
    if (euAqui) {
      var rival = lider && !lider.jogador ? lider : notas[0].x;
      agendarAcontecimento(G, 'debate_tv', { emissora: emissora, rival: rival.nome, rivalId: rival.npc || null, cargo_alvo: r.titulo });
    }
  }

  // derrotados declaram apoio (ou neutralidade) no 2º turno
  function apoios(G, c, r) {
    var a = r.final[0], b = r.final[1], j = G.jogador;
    r.cands.forEach(function (x) {
      if (x.k === a.k || x.k === b.k) return;
      var pct = (r.r1pct && r.r1pct[x.k]) || 3;
      if (x.jogador) { agendarAcontecimento(G, 'apoio_2t', { a: a.nome, b: b.nome, siglaA: a.sigla, siglaB: b.sigla, rivalId: a.npc || null, aliadoId: b.npc || null }); return; }
      var da = PG.eleicoes.dist(x.pos, a.pos), db = PG.eleicoes.dist(x.pos, b.pos), txt;
      if (Math.abs(da - db) < 18 && U.chance(0.6)) txt = x.nome + ' (' + x.sigla + ') anuncia neutralidade no 2º turno.';
      else { var alvo = da < db ? a : b; alvo.mom += 0.008 * pct; txt = x.nome + ' (' + x.sigla + ') declara apoio a ' + alvo.nome + ' no 2º turno.'; }
      diario(G, r, txt); PG.mundo.noticia(G, c.id, txt, 'eleicao');
    });
  }
  function apoioJogador(G, lado) {
    var r = lista(G).filter(function (x) { return x.modo === 'pres' && x.turno === 2 && !x.encerrada; })[0];
    if (!r) return '';
    if (lado === 'a' || lado === 'b') { var alvo = r.final[lado === 'a' ? 0 : 1]; alvo.mom += 0.04 + (G.jogador.fama / 100) * 0.06; diario(G, r, G.jogador.nome + ' declara apoio a ' + alvo.nome + '.'); return 'apoio a ' + alvo.nome; }
    diario(G, r, G.jogador.nome + ' fica neutro(a) no 2º turno.');
    return 'neutralidade';
  }
  function defineVice(G, nome) {
    var r = lista(G).filter(function (x) { return x.modo === 'pres' && !x.encerrada && x.cands.some(function (k) { return k.jogador; }); })[0];
    if (!r) return '';
    r.cands.forEach(function (x) { if (x.jogador) x.vice = String(nome).slice(0, 80); });
    diario(G, r, G.jogador.nome + ' anuncia ' + nome + ' como vice na chapa.');
    return 'vice: ' + nome;
  }
  function ctxVice(G, c) {
    var j = G.jogador;
    var centro = c.partidos.filter(function (p) { return p.id !== j.partido; }).sort(function (a, b) { return b.cad - a.cad; })[0];
    return { vice1: U.nome(c.def.lang) + ' (' + centro.sigla + ')', vice2: U.nome(c.def.lang) + ' (' + partido(c, j.partido).sigla + ')', vice3: U.nome(c.def.lang), sigla_aliada: centro.sigla };
  }

  function agendarAcontecimento(G, id, extra) {
    var ev = U.byId(PG.EVENTOS, id); if (!ev) return;
    var p = G.jogador, c = G.paises[p.pais];
    var ctx = PG.eventos.contexto ? PG.eventos.contexto(G, p, c) : {};
    for (var k in extra) ctx[k] = extra[k];
    var a = PG.eventos.materializar(G, ev, ctx);
    G.acontecimentos = [a].concat(G.acontecimentos || []).slice(0, 6);
  }

  // ===================== pesquisas =====================
  function sondar(G, c, r, ml) {
    var v = verdade(G, c, r); if (!v) return;
    var cs = r.turno === 2 ? r.final : r.cands;
    var L = inst(c), n = r.turno === 2 ? 2 : ml > 4 ? 1 : ml >= 2 ? 2 : 3;
    if (r.modo === 'maj') n = ml > 2 ? 1 : 2;
    var feitas = [];
    for (var i = 0; i < n; i++) {
      var ins = L[(r.pesq.length + i * 2 + G.t) % L.length];
      if (feitas.indexOf(ins[0]) >= 0) continue; feitas.push(ins[0]);
      var amostra = r.modo === 'maj' ? Math.round(ins[1] * 0.4) : ins[1];
      var ind = r.modo === 'leg' ? U.clamp(7 + ml * 1.5 + U.gauss(), 3, 22) : U.clamp(4 + ml * 2.2 + U.gauss() * 1.2, 2, 28);
      if (r.turno === 2) ind = U.clamp(6 + U.gauss(), 3, 12);
      var raw = v.map(function (p, k) {
        var se = Math.sqrt(Math.max(1, p) * (100 - p) / amostra) * 100 / 100;
        return Math.max(0.2, p + ins[2] * dir(cs[k].pos) * 3 + U.gauss() * se * 1.4);
      });
      var s = U.sum(raw);
      var vals = raw.map(function (x) { return Math.round(x / s * (100 - ind)); });
      r.pesq.push({ t: G.t, inst: ins[0], n: amostra, mg: Math.round(1.96 * Math.sqrt(0.25 / amostra) * 100 * 1.3 * 10) / 10, v: vals, ks: cs.map(function (x) { return x.k; }), ind: Math.round(ind), turno: r.turno });
    }
    if (r.pesq.length > 60) r.pesq = r.pesq.slice(-60);
    // simulação de 2º turno entre os dois primeiros
    if (r.modo === 'pres' && r.turnos === 2 && r.turno === 1) {
      var ord = cs.map(function (x, k) { return { x: x, v: v[k] }; }).sort(function (a, b) { return b.v - a.v; });
      var tr = PG.eleicoes.transferencia(ord.map(function (o) { return { pos: o.x.pos, pct: o.v }; }), { pos: ord[0].x.pos, pct: ord[0].v }, { pos: ord[1].x.pos, pct: ord[1].v });
      var tt = tr.va + tr.vb, ind2 = U.clamp(8 + ml + U.gauss(), 4, 18);
      var va = Math.round(tr.va / tt * (100 - ind2) + U.gauss() * 1.5);
      r.pesq2.push({ t: G.t, inst: feitas[0], a: ord[0].x.k, b: ord[1].x.k, va: va, vb: Math.round(100 - ind2 - va) });
      if (r.pesq2.length > 12) r.pesq2 = r.pesq2.slice(-12);
    }
    // a pesquisa mais recente vira notícia
    var ult = r.pesq[r.pesq.length - 1];
    if (ult && ult.t === G.t && (r.modo !== 'maj' || G.jogador.fama > 25)) {
      var top = cs.map(function (x, k) { return { x: x, v: ult.v[k] }; }).sort(function (a, b) { return b.v - a.v; }).slice(0, 4);
      var quem = function (o) { return (r.modo === 'leg' ? o.x.sigla : o.x.nome) + ' ' + o.v + '%'; };
      var tn = 'Pesquisa ' + ult.inst + ' para ' + (r.modo === 'leg' ? 'as ' + nomeEl(r.key) : 'a eleição de ' + r.titulo + (r.local && r.modo === 'maj' ? ' em ' + r.local : '')) + (r.turno === 2 ? ' (2º turno)' : '') + ': ' + top.map(quem).join(', ') + '. Margem de erro de ' + U.fmt(ult.mg, 1) + ' ponto(s).';
      PG.mundo.noticia(G, c.id, tn, r.jog && r.modo === 'maj' ? 'jogador' : 'eleicao', { peso: r.jog ? 0 : undefined });
    }
  }

  function serieLista(G, c, r) {
    var x = projLista(G, c, r);
    r.serie.push({ t: G.t, votos: x.votos, pos: x.pos, K: x.K });
    if (r.serie.length > 12) r.serie.shift();
  }
  function projLista(G, c, r, extra) {
    var j = G.jogador, pj = partido(c, j.partido);
    var sh = (pj.voto || pj.cad / c.def.camara.total * 100) / 100;
    var K = Math.max(1, Math.round(sh * r.lista.N));
    var votos = Math.round(r.lista.corte * Math.exp(U.clamp(indiceJog(G, c, r) + (extra || 0), -50, 45) / 22)); // campeões de voto têm 5 a 7 vezes o corte
    var col = colegasVotos(r, K);
    var pos = 1 + col.filter(function (v) { return v > votos; }).length;
    return { votos: votos, K: K, pos: pos, col: col, corte: col[K - 1] };
  }
  // votos dos colegas de lista, calibrados para que o último eleito do partido fique perto do corte
  function colegasVotos(r, K) {
    var v = r.lista.colegas.map(function (x) { return r.lista.corte * Math.exp(x.z); }).sort(function (a, b) { return b - a; });
    var ref = v[Math.min(K, v.length) - 1], f = r.lista.corte / ref;
    return v.map(function (x) { return Math.round(x * f); });
  }

  // ===================== resultado =====================
  // candidatos da presidência no dia da eleição (o resultado segue as pesquisas, com um erro pequeno)
  function candidatosFinais(G, c, cargo) {
    var r = ativa(G, c, cargo.id); if (!r || r.t !== G.t) return null;
    sincronizaJogador(G, c, r);
    r.erro = U.gauss() * 0.05;
    var bs = PG.eleicoes.campos(G, c, r.cands);
    return r.cands.map(function (x, i) {
      var dv = dir(x.pos) * r.erro * 2; // erro sistemático das pesquisas (como em 2022 no Brasil ou 2016 nos EUA)
      return { nome: x.nome, sigla: x.sigla, partido: x.partido, pos: x.pos, forca: forcaPres(G, c, x, bs[i]) * Math.exp(U.gauss() * 0.05 + dv), jogador: !!x.jogador, vice: x.vice, k: x.k, npc: x.npc };
    });
  }

  function abreSegundo(G, c, cargo, r1, m1, txt) {
    var r = ativa(G, c, cargo.id); if (!r) return;
    function achar(x) { return r.cands.filter(function (y) { return x.k ? y.k === x.k : y.nome === x.nome; })[0]; }
    var ka = achar(r1[0]), kb = achar(r1[1]);
    if (!ka || !kb) return;
    r.r1pct = {}; r1.forEach(function (x) { var k = achar(x); if (k) r.r1pct[k.k] = x.pct; });
    r.turno = 2; r.t2 = G.t + 1; r.final = [ka, kb]; r.final.forEach(function (x) { x.mom = 0; });
    var j = G.jogador;
    r.f2j = (ka.jogador || kb.jogador) ? forcaJog2(G, c, r) : null;
    r.s2 = c.segundo;
    diario(G, r, txt);
    apuracao(G, c, { titulo: r.titulo, sub: '1º turno', modo: 'pres', cands: r1, m: m1, txt: txt, turno: 1, segundo: true, jogador: r1.some(function (x) { return x.jogador; }), ganhou: r1.some(function (x) { return x.jogador; }) && !(ka.jogador || kb.jogador) ? false : null, aindaNo2: !!(ka.jogador || kb.jogador) });
  }
  // força do jogador no 2º turno (campanha, popularidade, notoriedade), sem o momento das pesquisas
  function forcaJog2(G, c, r) {
    var x = r.final[0].jogador ? r.final[0] : r.final[1], p = partido(c, x.partido);
    return PG.eleicoes.forcaJogador(G, G.jogador, c, p, (p.voto || 5) + 20);
  }
  // força dos finalistas no 2º turno: transferência dos votos do 1º, apoios, debate e campanha do jogador
  function forcas2(G, c, s2) {
    var r = lista(G).filter(function (x) { return x.modo === 'pres' && x.turno === 2 && !x.encerrada; })[0];
    var va = s2.va, vb = s2.vb;
    if (r) {
      va *= Math.exp(r.final[0].mom || 0); vb *= Math.exp(r.final[1].mom || 0);
      if (r.f2j) { var k = Math.pow(forcaJog2(G, c, r) / r.f2j, 0.6); if (r.final[0].jogador) va *= k; else vb *= k; }
    }
    return { va: va, vb: vb };
  }
  function fimSegundo(G, c, cargo, o) {
    var r = lista(G).filter(function (x) { return x.modo === 'pres' && x.turno === 2 && !x.encerrada; })[0];
    var eu = o.fin.some(function (x) { return x.jogador; });
    var cands = o.fin.map(function (x, i) { return { nome: x.nome, sigla: x.sigla, partido: x.partido, pos: x.pos, pct: i === 0 ? o.pa : 100 - o.pa, jogador: !!x.jogador }; });
    apuracao(G, c, { titulo: cargo.titulo.split(' (')[0], sub: '2º turno', modo: 'pres', cands: cands, m: o.m, txt: o.txt, turno: 2, jogador: eu, ganhou: eu ? !!o.venc.jogador : null });
    arquivar(G, c, { titulo: cargo.titulo.split(' (')[0] + ' — 2º turno', cands: cands, txt: o.txt, jogador: eu, ganhou: eu ? !!o.venc.jogador : null });
    if (r) { diario(G, r, o.txt); r.encerrada = true; r.fim = G.t; r.vencedor = o.venc.nome; }
  }
  function fimPres(G, c, cargo, o) {
    var r = ativa(G, c, cargo.id); if (!r) return;
    var eu = o.cands.some(function (x) { return x.jogador; });
    apuracao(G, c, { titulo: r.titulo, sub: o.segundo ? '1º e 2º turnos' : (r.turnos === 2 ? '1º turno' : ''), modo: 'pres', cands: o.cands, m: o.m, evs: o.evs, txt: o.txt, turno: 1, jogador: eu, ganhou: eu ? !!o.venc.jogador : null, colegio: !!o.evs });
    arquivar(G, c, { titulo: r.titulo, cands: o.cands.map(function (x) { return { nome: x.nome, sigla: x.sigla, partido: x.partido, pct: x.pct, jogador: !!x.jogador }; }), txt: o.txt, jogador: eu, ganhou: eu ? !!o.venc.jogador : null });
    diario(G, r, o.txt); r.encerrada = true; r.fim = G.t; r.vencedor = o.venc.nome;
  }
  function fimLegislativa(G, c, res, ml, antes) {
    var r = lista(G).filter(function (x) { return x.modo === 'leg' && x.pais === c.id && !x.encerrada && x.t === G.t; })[0];
    if (!r) return;
    var cands = res.slice(0, 7).map(function (x) { var p = partido(c, x.id); return { nome: p.nome, sigla: p.sigla, partido: p.id, pos: p.pos, pct: x.pct, cad: p.cad, antes: antes[p.id] }; });
    var maj = Math.floor(c.def.camara.total / 2) + 1;
    var txt = cands.slice(0, 4).map(function (x) { return x.sigla + ' ' + U.fmt(x.pct, 1) + '% (' + x.cad + ' cadeiras)'; }).join(' · ') + '. Maioria: ' + maj + ' cadeiras.';
    apuracao(G, c, { titulo: c.def.camara.nome, sub: 'eleições ' + nomeEl(r.key), modo: 'leg', cands: cands, m: ml, txt: txt, turno: 1, jogador: false, ganhou: null, maioria: maj, coalizoes: coalizoes(c, maj) });
    arquivar(G, c, { titulo: c.def.camara.nome, cands: cands, txt: txt });
    diario(G, r, 'Resultado: ' + txt); r.encerrada = true; r.fim = G.t;
  }
  function coalizoes(c, maj) {
    var ps = c.partidos.filter(function (p) { return p.cad > 0; }).sort(function (a, b) { return b.cad - a.cad; }).slice(0, 7), out = [];
    var n = ps.length;
    for (var m = 1; m < (1 << n); m++) {
      var soma = 0, ids = [];
      for (var i = 0; i < n; i++) if (m & (1 << i)) { soma += ps[i].cad; ids.push(i); }
      if (soma < maj) continue;
      // mínima: tirar qualquer partido derruba a maioria
      if (ids.some(function (i) { return soma - ps[i].cad >= maj; })) continue;
      var lim = U.sum(ids, function (i) { return PG.eleicoes.dist(ps[i].pos, ps[ids[0]].pos); });
      out.push({ siglas: ids.map(function (i) { return ps[i].sigla; }), cad: soma, dist: lim, n: ids.length });
    }
    return out.sort(function (a, b) { return a.n - b.n || a.dist - b.dist; }).slice(0, 4);
  }

  // disputa do jogador (cargos locais, Senado, distrito ou lista)
  function resolverJogador(G, p, c, d) {
    var r = lista(G).filter(function (x) { return x.jog && x.cargo === d.id && !x.encerrada && x.t === G.t && x.turno === 1; })[0];
    if (!r) return null;
    if (r.modo === 'lista') {
      var x = projLista(G, c, r, U.gauss() * 7);
      var eleito = x.pos <= x.K;
      var votosTot = Math.round(r.lista.qe * x.K * 1.05);
      var det = U.fmt(x.votos) + ' votos, ' + x.pos + 'º na lista do ' + partido(c, p.partido).sigla + ', que elegeu ' + x.K + ' de ' + r.lista.N + ' vagas.' + (eleito ? '' : x.pos <= x.K + 4 ? ' Você fica como suplente.' : '');
      apuracao(G, c, { titulo: r.titulo, sub: r.local || '', modo: 'lista', cands: [{ nome: p.nome, sigla: partido(c, p.partido).sigla, partido: p.partido, pct: 0, jogador: true }], votos: x.votos, K: x.K, pos: x.pos, col: x.col, N: r.lista.N, txt: (eleito ? 'Eleito(a): ' : 'Não eleito(a): ') + det, turno: 1, jogador: true, ganhou: eleito, votosPartido: votosTot });
      arquivar(G, c, { titulo: r.titulo + (r.local ? ' — ' + r.local : ''), cands: [], txt: det, jogador: true, ganhou: eleito });
      diario(G, r, (eleito ? 'Eleito(a)! ' : 'Fim da linha: ') + det);
      r.encerrada = true; r.fim = G.t;
      return { ok: eleito, pct: null, detalhe: det };
    }
    // majoritária
    var fs = r.cands.map(function (x) { return forcaMaj(G, c, r, x) + U.gauss() * 7; });
    var e = fs.map(function (v) { return Math.exp(v / 28); }), se = U.sum(e);
    var pct = e.map(function (v) { return v / se * 100; });
    var ord = r.cands.map(function (x, i) { return { x: x, v: pct[i], f: fs[i] }; }).sort(function (a, b) { return b.v - a.v; });
    var cands = ord.map(function (o) { return { nome: o.x.nome, sigla: o.x.sigla, partido: o.x.partido, pos: o.x.pos, pct: o.v, jogador: !!o.x.jogador }; });
    var meu = cands.filter(function (x) { return x.jogador; })[0];
    if (r.turnos === 2 && ord[0].v < 50 && ord.length > 2) {
      var noSeg = ord[0].x.jogador || ord[1].x.jogador;
      var txt = '1º turno: ' + cands.slice(0, 3).map(function (x) { return x.nome + ' ' + U.fmt(x.pct, 1) + '%'; }).join(', ') + '. ' + ord[0].x.nome + ' e ' + ord[1].x.nome + ' vão ao 2º turno.';
      apuracao(G, c, { titulo: r.titulo, sub: (r.local || '') + ' · 1º turno', modo: 'maj', cands: cands, txt: txt, turno: 1, segundo: true, jogador: true, ganhou: noSeg ? null : false, aindaNo2: noSeg });
      diario(G, r, txt);
      if (noSeg) {
        r.turno = 2; r.t2 = G.t + 1; r.final = [ord[0].x, ord[1].x]; r.r1pct = {}; ord.forEach(function (o) { r.r1pct[o.x.k] = o.v; });
        r.agenda.forEach(function (a) { if (a.id === '2t') a.t = r.t2; });
        return { segundo: true };
      }
      arquivar(G, c, { titulo: r.titulo + (r.local ? ' — ' + r.local : ''), cands: cands, txt: txt, jogador: true, ganhou: false });
      r.encerrada = true; r.fim = G.t;
      return { ok: false, pct: meu.pct, detalhe: txt + ' Você fica fora do 2º turno.' };
    }
    var ganhou = ord[0].x.jogador;
    var txt2 = ord[0].x.nome + ' (' + ord[0].x.sigla + ') vence com ' + U.fmt(ord[0].v, 1) + '%' + (ganhou ? '' : '; você tem ' + U.fmt(meu.pct, 1) + '%') + '.';
    apuracao(G, c, { titulo: r.titulo, sub: r.local || '', modo: 'maj', cands: cands, txt: txt2, turno: 1, jogador: true, ganhou: ganhou });
    arquivar(G, c, { titulo: r.titulo + (r.local ? ' — ' + r.local : ''), cands: cands, txt: txt2, jogador: true, ganhou: ganhou });
    diario(G, r, txt2); r.encerrada = true; r.fim = G.t;
    return { ok: ganhou, pct: meu.pct, detalhe: txt2 };
  }
  // 2º turno da disputa do jogador, no mês seguinte ao 1º
  function segundoJogador(G, c) {
    var p = G.jogador;
    lista(G).filter(function (x) { return x.jog && x.modo === 'maj' && x.turno === 2 && !x.encerrada && x.t2 === G.t; }).forEach(function (r) {
      var d = PG.carreira.cargoDef(c.id, r.cargo);
      var fa = forcaMaj(G, c, r, r.final[0]) + U.gauss() * 6, fb = forcaMaj(G, c, r, r.final[1]) + U.gauss() * 6;
      // eleitores dos eliminados
      var ta = 0, tb = 0;
      r.cands.forEach(function (x) { if (x === r.final[0] || x === r.final[1]) return; var v = r.r1pct[x.k] || 0, da = PG.eleicoes.dist(x.pos, r.final[0].pos), db = PG.eleicoes.dist(x.pos, r.final[1].pos); ta += v * db / (da + db + 1); tb += v * da / (da + db + 1); });
      var pa = 100 / (1 + Math.exp(-((fa - fb) / 28 + (ta - tb) / 40)));
      var venc = pa >= 50 ? r.final[0] : r.final[1];
      var cands = [{ nome: r.final[0].nome, sigla: r.final[0].sigla, partido: r.final[0].partido, pos: r.final[0].pos, pct: pa, jogador: !!r.final[0].jogador }, { nome: r.final[1].nome, sigla: r.final[1].sigla, partido: r.final[1].partido, pos: r.final[1].pos, pct: 100 - pa, jogador: !!r.final[1].jogador }];
      var ganhou = !!venc.jogador, meu = cands.filter(function (x) { return x.jogador; })[0];
      var txt = '2º turno: ' + venc.nome + ' (' + venc.sigla + ') vence com ' + U.fmt(Math.max(pa, 100 - pa), 1) + '%.';
      apuracao(G, c, { titulo: r.titulo, sub: (r.local || '') + ' · 2º turno', modo: 'maj', cands: cands, txt: txt, turno: 2, jogador: true, ganhou: ganhou });
      arquivar(G, c, { titulo: r.titulo + (r.local ? ' — ' + r.local : '') + ' (2º turno)', cands: cands, txt: txt, jogador: true, ganhou: ganhou });
      diario(G, r, txt); r.encerrada = true; r.fim = G.t;
      if (p.candidatura && p.candidatura.cargo === d.id) PG.carreira.resultadoEleicao(G, p, d, ganhou, meu.pct, txt);
    });
  }

  function arquivar(G, c, o) {
    G.eleicoesHist = G.eleicoesHist || [];
    o.t = G.t; o.pais = c.id;
    (o.cands || []).forEach(function (x) { x.cor = x.cor || cor(c, x.partido); x.pct = Math.round(x.pct * 10) / 10; delete x.pos; });
    G.eleicoesHist.unshift(o);
    if (G.eleicoesHist.length > 40) G.eleicoesHist.length = 40;
  }

  function momPartidos(G, c) {
    var r = lista(G).filter(function (x) { return x.modo === 'leg' && x.pais === c.id && !x.encerrada && x.t === G.t; })[0];
    if (!r) return null;
    var m = {}; r.cands.forEach(function (x) { m[x.partido] = x.mom || 0; });
    return m;
  }

  // ===================== noite da apuração =====================
  // Gera os quadros da contagem: cada região (ou zona eleitoral) é apurada num ritmo; as primeiras urnas
  // puxam para um lado e o resultado pode virar ao longo da noite.
  function apuracao(G, c, o) {
    var cands = o.cands.map(function (x) { return { nome: x.nome, sigla: x.sigla, cor: x.cor || cor(c, x.partido), pct: x.pct, jogador: !!x.jogador, pos: x.pos, cad: x.cad, antes: x.antes }; });
    var n = cands.length, regsDef = PG.mapa.regioes(c) || [];
    var zonas;
    if (o.m && o.m.regs && o.m.regs.length && (o.modo === 'pres' || o.modo === 'leg')) {
      // as fatias de cada região seguem a ordem de o.m.cands; reordena para a ordem exibida
      var idx = cands.map(function (x) { var i = -1; (o.m.cands || []).forEach(function (y, k) { if (i < 0 && y.nome === x.nome && y.sigla === x.sigla) i = k; }); return i; });
      zonas = o.m.regs.map(function (r) {
        var d = regsDef.filter(function (x) { return x.id === r.id; })[0] || {};
        var sh = idx.map(function (i, k) { return i >= 0 && r.shares[i] != null ? r.shares[i] : Math.max(0.3, cands[k].pct * 0.8); });
        var iv = 0; sh.forEach(function (v, i) { if (v > sh[iv]) iv = i; });
        return { id: r.id, nome: r.nome, peso: d.peso || 1, ev: r.ev || 0, sh: sh, venc: iv };
      });
    } else {
      // zonas eleitorais fictícias calibradas para somar o resultado final
      var Z = o.modo === 'lista' ? 10 : 12;
      zonas = [];
      for (var z = 0; z < Z; z++) zonas.push({ id: 'z' + z, nome: 'Zona ' + (z + 1), peso: 0.5 + U.rand(), ev: 0, sh: cands.map(function (x) { return Math.max(0.3, x.pct * Math.exp(U.gauss() * 0.14)); }) });
      for (var it = 0; it < 3; it++) {
        var pt = U.sum(zonas, function (q) { return q.peso; });
        var media = cands.map(function (x, i) { return U.sum(zonas, function (q) { return q.peso * q.sh[i] / U.sum(q.sh); }) / pt * 100; });
        zonas.forEach(function (q) { q.sh = q.sh.map(function (v, i) { return v * (cands[i].pct || 0.1) / Math.max(0.1, media[i]); }); var s = U.sum(q.sh); q.sh = q.sh.map(function (v) { return v / s * 100; }); });
      }
      zonas.forEach(function (q) { var iv = 0; q.sh.forEach(function (v, i) { if (v > q.sh[iv]) iv = i; }); q.venc = iv; });
    }
    var pesoTot = U.sum(zonas, function (q) { return q.peso; });
    var sentido = U.gauss();
    zonas.forEach(function (q) {
      q.d = U.rand();
      var sk = cands.map(function (x) { return sentido * dir(x.pos) * 9 + U.gauss() * 2; }), m = U.sum(sk) / n;
      q.sk = sk.map(function (v) { return v - m; });
    });
    var passos = 22, frames = [], chamadas = {}, lider = -1, marcos = { 25: 0, 50: 0, 75: 0 }, matDito = false, evDito = false;
    var ganhou = o.final;
    for (var k = 1; k <= passos; k++) {
      var tau = k / passos, num = cands.map(function () { return 0; }), den = 0, novas = [], msg = [];
      zonas.forEach(function (q) {
        var f = Math.pow(tau, 0.6 + q.d * 2.4);
        var sh = q.sh.map(function (v, i) { return Math.max(0.1, v + q.sk[i] * (1 - f)); }), s = U.sum(sh);
        sh.forEach(function (v, i) { num[i] += q.peso * f * v / s * 100; });
        den += q.peso * f;
        if (!chamadas[q.id]) {
          var ord = sh.slice().sort(function (a, b) { return b - a; }), iv = sh.indexOf(ord[0]);
          var margem = (ord[0] - (ord[1] || 0)) / s * 100;
          if (k === passos || (iv === q.venc && (f >= 0.92 || (f >= 0.55 && margem > 9)))) { chamadas[q.id] = q.venc + 1; novas.push([q.id, q.venc]); }
        }
      });
      var sh2 = num.map(function (v) { return den ? v / den : 0; });
      if (k === passos) sh2 = cands.map(function (x) { return x.pct; });
      var ap = k === passos ? 100 : den / pesoTot * 100;
      var li = sh2.indexOf(Math.max.apply(null, sh2));
      if (k === 1) msg.push(o.modo === 'lista' ? 'Começa a apuração. Seus primeiros votos aparecem nas zonas de ' + (o.sub || 'sua base') + '.' : (BOCA[c.id] ? 'Boca de urna (' + BOCA[c.id] + '): ' + cands.slice().sort(function (a, b) { return b.pct - a.pct; }).slice(0, 3).map(function (x) { return (o.modo === 'leg' ? x.sigla : x.nome) + ' ' + Math.round(x.pct + U.gauss() * 1.5) + '%'; }).join(', ') + '.' : 'Urnas fechadas. Começa a apuração.'));
      else if (li !== lider && lider >= 0 && n > 1 && o.modo !== 'lista' && k < passos) msg.push('Virada: ' + (o.modo === 'leg' ? cands[li].sigla : cands[li].nome) + ' passa à frente com ' + U.fmt(ap, 0) + '% das urnas apuradas.');
      [25, 50, 75].forEach(function (mk) { if (!marcos[mk] && ap >= mk && k < passos && o.modo !== 'lista') { marcos[mk] = 1; var tp = sh2.map(function (v, i) { return { i: i, v: v }; }).sort(function (a, b) { return b.v - a.v; }); msg.push('Com ' + mk + '% apurado: ' + tp.slice(0, 2).map(function (x) { return (o.modo === 'leg' ? cands[x.i].sigla : cands[x.i].nome) + ' ' + U.fmt(x.v, 1) + '%'; }).join(' × ') + '.'); } });
      novas.forEach(function (nv) { var q = zonas.filter(function (z) { return z.id === nv[0]; })[0]; if (q && o.modo !== 'lista' && o.modo !== 'maj' && (q.ev >= 15 || q.peso / pesoTot > 0.08) && k < passos) msg.push((o.modo === 'leg' ? cands[nv[1]].sigla : cands[nv[1]].nome) + ' vence em ' + q.nome + (q.ev ? ' (' + q.ev + ' delegados)' : '') + '.'); });
      var evs = null;
      if (o.colegio) { evs = cands.map(function () { return 0; }); zonas.forEach(function (q) { if (chamadas[q.id]) evs[chamadas[q.id] - 1] += q.ev; }); var vx = evs.indexOf(Math.max.apply(null, evs)); if (evs[vx] >= 270 && !evDito && (evDito = true)) msg.push('Projeção: ' + cands[vx].nome + ' alcança 270 delegados e está eleito(a).'); }
      if (o.modo === 'pres' && !o.segundo && !o.colegio && k < passos && n > 1) {
        var restante = 100 - ap, tp2 = sh2.slice().sort(function (a, b) { return b - a; });
        if ((tp2[0] - tp2[1]) * ap / 100 > restante && !matDito) { msg.push('Matematicamente, ' + cands[li].nome + ' não pode mais ser alcançado(a).'); matDito = true; }
      }
      if (k === passos) msg.push(o.txt);
      lider = li;
      frames.push({ ap: Math.round(ap * 10) / 10, sh: sh2.map(function (v) { return Math.round(v * 10) / 10; }), novas: novas, msg: msg, ev: evs, votos: o.modo === 'lista' ? Math.round(o.votos * Math.min(1, ap / 100) * (1 + (1 - ap / 100) * U.gauss() * 0.1)) : null });
    }
    var item = { id: U.uid('ap'), t: G.t, pais: c.id, titulo: o.titulo, sub: o.sub || '', modo: o.modo, turno: o.turno, cands: cands.map(function (x) { return { nome: x.nome, sigla: x.sigla, cor: x.cor, pct: Math.round(x.pct * 10) / 10, jogador: x.jogador, cad: x.cad, antes: x.antes }; }),
      regs: o.m && o.m.regs && o.m.regs.length && o.modo !== 'lista' && o.modo !== 'maj' ? zonas.map(function (q) { return { id: q.id, nome: q.nome, ev: q.ev, v: q.venc, sh: q.sh.map(function (v) { return Math.round(v * 10) / 10; }) }; }) : null,
      frames: frames, txt: o.txt, jogador: !!o.jogador, ganhou: o.ganhou, segundo: !!o.segundo, aindaNo2: !!o.aindaNo2, colegio: !!o.colegio,
      maioria: o.maioria || null, coalizoes: o.coalizoes || null, votos: o.votos || null, K: o.K || null, pos: o.pos || null, N: o.N || null, col: o.col ? o.col.slice(0, Math.max(o.K + 3, 6)) : null, visto: false };
    G.apuracoes = (G.apuracoes || []).filter(function (a) { return G.t - a.t < 14; });
    G.apuracoes.unshift(item);
    if (G.apuracoes.length > 8) G.apuracoes.length = 8;
    return item;
  }

  // depois do resultado, o jogador faz o discurso (vitória ou derrota) — vira acontecimento no Gabinete
  function discursos(G, c) {
    (G.apuracoes || []).forEach(function (a) {
      if (!a.jogador || a.discurso || a.t !== G.t - 1 || a.ganhou == null) return;
      a.discurso = true;
      var rival = a.cands.filter(function (x) { return !x.jogador; }).sort(function (x, y) { return y.pct - x.pct; })[0];
      agendarAcontecimento(G, a.ganhou ? 'discurso_vitoria' : 'discurso_derrota', { cargo_alvo: a.titulo, rival: rival ? rival.nome : 'o adversário' });
    });
  }

  // projeção do mapa (presidencial) com as forças de hoje
  function mapaHoje(G, c, r) {
    if (r.modo !== 'pres' || !PG.mapa.regioes(c)) return null;
    var cs = r.turno === 2 ? r.final : r.cands;
    var bs = PG.eleicoes.campos(G, c, cs);
    var cl = cs.map(function (x, i) { return { nome: x.nome, sigla: x.sigla, partido: x.partido, pos: x.pos, forca: forcaPres(G, c, x, bs[i]), jogador: !!x.jogador }; });
    var m = PG.mapa.apurar(G, c, cl), res = PG.mapa.resumo(m, c);
    if (r.colegio) res.ev = PG.mapa.colegio(m);
    return res;
  }

  return { TV: TV, mes: mes, ativa: ativa, candidatosFinais: candidatosFinais, abreSegundo: abreSegundo, forcas2: forcas2, fimSegundo: fimSegundo, fimPres: fimPres, fimLegislativa: fimLegislativa,
    resolverJogador: resolverJogador, segundoJogador: segundoJogador, momPartidos: momPartidos, apoioJogador: apoioJogador, defineVice: defineVice, verdade: verdade,
    projLista: projLista, mapaHoje: mapaHoje, lista: lista, nomeEl: nomeEl, INST: INST };
})();

/* Acontecimentos de campanha (só entram pela corrida, nunca no sorteio). */
(function () {
  function O(txt, res) { return { txt: txt, res: res }; }
  function R(peso, mods, txt, ef) { return { peso: peso, mods: mods || {}, txt: txt, ef: ef || {}, seguir: null }; }
  PG.EVENTOS.push(
    { id: 'debate_tv', tema: 'campanha', papeis: ['candidato'], peso: 0, titulo: 'Debate na {emissora}',
      texto: 'Hoje à noite é o debate na {emissora}. {rival} vai estar no púlpito ao lado. Seus assessores dividem-se: uns querem sangue, outros querem números e serenidade.',
      opcoes: [
        O('Partir para o ataque contra {rival}', [R(4, { fama: 0.6, rep: 0.4 }, 'Você encurrala {rival} numa pergunta e o corte viraliza.', { campanha: 12, fama: 4, rivalRel: -15, noticia: { txt: '{nome} encurrala {rival} no debate da {emissora}.', valencia: 1 } }), R(3, {}, 'O ataque soa agressivo demais; os indecisos não gostam.', { campanha: -5, rep: -2, rivalRel: -10 }), R(2, { rep: 0.8 }, '{rival} rebate com uma resposta pronta e você fica sem chão.', { campanha: -8, fama: 2, noticia: { txt: '{rival} leva a melhor sobre {nome} no debate da {emissora}.', valencia: -1 } })]),
        O('Apresentar propostas e números', [R(5, { prest: 0.8 }, 'Você parece preparado(a). Não vira meme, mas convence quem estava em dúvida. Uma das suas propostas vira compromisso público.', { campanha: 7, prest: 2, promessa: 'auto' }), R(3, {}, 'Correto, mas morno. Ninguém fala do debate no dia seguinte.', { campanha: 2 }), R(1, {}, 'Você erra um dado ao vivo e a checagem dos jornais desmente.', { campanha: -4, rep: -2 })]),
        O('Mirar nos indecisos com uma história pessoal', [R(4, { pop: 0.7 }, 'A fala emociona, o trecho é o mais compartilhado da noite e termina com uma promessa.', { campanha: 9, pop: 3, promessa: 'auto' }), R(3, {}, 'Soa ensaiado. Os comentaristas chamam de "momento marqueteiro".', { campanha: 1, rep: -1 })]),
        O('Faltar ao debate', [R(5, {}, 'A cadeira vazia vira assunto a noite toda.', { campanha: -7, rep: -2, noticia: { txt: '{nome} falta ao debate na {emissora}; adversários exploram a ausência.', valencia: -1 } }), R(2, {}, 'Liderando, você evita riscos e quase ninguém liga.', { campanha: -1 })])
      ] },
    { id: 'vice_escolha', tema: 'campanha', papeis: ['candidato'], peso: 0, titulo: 'Quem será seu vice?',
      texto: 'A convenção é este mês e a chapa precisa de vice. O {sigla_aliada} oferece apoio, tempo de TV e palanques nos estados em troca da vaga. Seu partido quer um nome da casa. E há quem sugira alguém de fora da política.',
      opcoes: [
        O('{vice1}, do {sigla_aliada}', [R(5, {}, 'A aliança traz tempo de TV e dinheiro; parte da militância torce o nariz.', { vice: '{vice1}', campanha: 8, fundos: 150, partido: -4 }), R(2, {}, 'O vice tem processos antigos e a imprensa começa a cavar.', { vice: '{vice1}', campanha: 3, rep: -3 })]),
        O('{vice2}, do seu partido', [R(5, {}, 'A chapa puro-sangue anima a militância, mas não amplia o eleitorado.', { vice: '{vice2}', partido: 8, campanha: 2 }), R(2, { partido: 0.5 }, 'O partido inteiro entra de cabeça na campanha.', { vice: '{vice2}', partido: 10, campanha: 5 })]),
        O('{vice3}, nome de fora da política', [R(4, { fama: 0.4 }, 'A escolha surpreende e atrai eleitores cansados de político.', { vice: '{vice3}', campanha: 6, fama: 3, partido: -3 }), R(3, {}, 'Inexperiente, o vice dá uma entrevista desastrosa na primeira semana.', { vice: '{vice3}', campanha: -3, rep: -2 })])
      ] },
    { id: 'apoio_2t', tema: 'campanha', papeis: ['qualquer'], peso: 0, titulo: '2º turno: {a} ou {b}?',
      texto: 'Você ficou fora do 2º turno, mas seus votos decidem a eleição. {a} ({siglaA}) e {b} ({siglaB}) mandaram emissários. Os dois prometem espaço num futuro governo.',
      opcoes: [
        O('Declarar apoio a {a}', [R(5, {}, 'Seu apoio é anunciado em ato com {a}.', { apoio2t: 'a', rivalRel: 20, aliadoRel: -15, prest: 2 })]),
        O('Declarar apoio a {b}', [R(5, {}, 'Seu apoio é anunciado em ato com {b}.', { apoio2t: 'b', aliadoRel: 20, rivalRel: -15, prest: 2 })]),
        O('Ficar neutro(a)', [R(4, {}, 'Você libera seus eleitores. Os dois lados reclamam.', { apoio2t: 'n', rivalRel: -5, aliadoRel: -5 }), R(2, { rep: 0.5 }, 'A neutralidade é vista como coerência.', { apoio2t: 'n', rep: 2 })])
      ] },
    { id: 'discurso_vitoria', tema: 'campanha', papeis: ['qualquer'], peso: 0, titulo: 'Discurso da vitória',
      texto: 'Você venceu a eleição para {cargo_alvo}. A militância lota o palanque e as TVes entram ao vivo. O tom deste discurso marca o começo do mandato.',
      opcoes: [
        O('Discurso conciliador: governar para todos', [R(5, { rep: 0.5 }, 'Até adversários elogiam o tom.', { rep: 3, pop: 2, rivalRel: 10 }), R(2, {}, 'Parte da sua base acha o discurso frouxo.', { partido: -3, rep: 2 })]),
        O('Discurso de combate: "a mudança começou"', [R(5, {}, 'A militância vai ao delírio; os derrotados prometem oposição dura.', { partido: 5, fama: 3, rivalRel: -12, rep: -1 })]),
        O('Agradecer e anunciar as primeiras medidas', [R(5, { prest: 0.5 }, 'Você passa imagem de quem chega pronto(a) para trabalhar.', { prest: 3, rep: 1 })])
      ] },
    { id: 'discurso_derrota', tema: 'campanha', papeis: ['qualquer'], peso: 0, titulo: 'Noite da derrota',
      texto: 'A eleição para {cargo_alvo} está decidida e não foi a seu favor. Os jornalistas esperam na porta do comitê. {rival} já discursa como vencedor(a).',
      opcoes: [
        O('Reconhecer a derrota e ligar para {rival}', [R(6, {}, 'O gesto é elogiado e você sai maior do que entrou.', { rep: 4, prest: 2, rivalRel: 12 })]),
        O('Prometer voltar mais forte', [R(5, {}, 'A militância se emociona; você continua no jogo.', { partido: 4, fama: 1 })]),
        O('Questionar o resultado', [R(3, {}, 'Seus apoiadores mais radicais vibram; o resto do país reage mal.', { rep: -8, prest: -4, fama: 4, grupos: { media: -4 }, noticia: { txt: '{nome} questiona o resultado da eleição sem apresentar provas.', valencia: -2 } }), R(2, {}, 'A Justiça Eleitoral e a imprensa desmentem em horas. Você fica isolado(a).', { rep: -10, partido: -6 })])
      ] }
  );
})();
