/* Eleições: votos por partido, distribuição de cadeiras (D'Hondt ou distrital), eleições presidenciais em dois turnos,
   Colégio Eleitoral americano e Parlamento Europeu. */
PG.eleicoes = (function () {
  var U = PG.util;

  function dhondt(votos, cadeiras, barreira) {
    var tot = U.sum(votos, function (v) { return v.v; });
    var ok = votos.filter(function (v) { return v.v / tot * 100 >= (barreira || 0); });
    var res = {}; votos.forEach(function (v) { res[v.id] = 0; });
    for (var i = 0; i < cadeiras; i++) {
      var best = null, bq = -1;
      ok.forEach(function (v) { var q = v.v / (res[v.id] + 1); if (q > bq) { bq = q; best = v.id; } });
      res[best]++;
    }
    return res;
  }

  function majoritario(votos, cadeiras, expo) {
    var w = votos.map(function (v) { return { id: v.id, w: Math.pow(v.v, expo) }; });
    var tot = U.sum(w, function (x) { return x.w; });
    var res = {}, dist = 0;
    w.forEach(function (x) { res[x.id] = Math.floor(x.w / tot * cadeiras); dist += res[x.id]; });
    w.sort(function (a, b) { return b.w - a.w; });
    for (var i = 0; dist < cadeiras; i++, dist++) res[w[i % w.length].id]++;
    return res;
  }

  // Força estrutural de um partido (sem sorteio): voto anterior, avaliação do governo, ondas de opinião
  function forcaPartido(G, c, p) {
    var j = G.jogador, maj = c.def.camara.total;
    var atual = p.voto || p.cad / maj * 100;
    var base = Math.max(0.4, atual * 0.6 + (p.voto0 != null ? p.voto0 : atual) * 0.4);
    var gov = c.gov.coal.indexOf(p.id) >= 0;
    var lider = c.gov.chefePartido === p.id;
    var sw = (c.aprov - 42) / 100 * (lider ? 1.3 : gov ? 0.7 : -0.35);
    sw += (G.tend[p.ideo] || 0);
    if (c.blocos) { var mobAj = 0, wt = 0; PG.GRUPOS.forEach(function (g) { var b = c.blocos[g.id]; if (!b) return; var w = g.peso, al = PG.leg.alinhamento({ e: g.pos.e, s: g.pos.s }, p.pos); mobAj += w * al * (b.mob - 40) / 100; wt += w; }); sw += U.clamp(mobAj / (wt || 1) * 0.6, -0.15, 0.15); }
    if (j && j.pais === c.id && j.partido === p.id) sw += U.clamp((j.fama / 100) * ((j.pop - 45) / 100) * (j.lider ? 1.2 : 0.4), -0.2, 0.22);
    return base * Math.exp(sw);
  }
  // Intenção de voto por partido. Com corrida acompanhada por pesquisas, o resultado segue a tendência delas
  // (o erro da urna em relação às pesquisas fica menor que o de uma eleição sem acompanhamento).
  function votos(G, c) {
    var mom = PG.corrida ? PG.corrida.momPartidos(G, c) : null;
    var ruido = mom ? 0.07 : 0.13;
    return c.partidos.map(function (p) {
      return { id: p.id, v: forcaPartido(G, c, p) * Math.exp(U.gauss() * ruido + (mom && mom[p.id] || 0)) };
    });
  }

  function aplicaCamara(G, c, casa, fracao) {
    var vs = votos(G, c), tot = U.sum(vs, function (v) { return v.v; });
    var total = casa === 'senado' ? c.def.senado.total : c.def.camara.total;
    var renovar = Math.round(total * (fracao || 1));
    var sist = c.def.sistemaEleitoral || ({ us: 'eua', fr: 'doisTurnos' })[c.id] || 'proporcional';
    var res;
    if (sist === 'distrital') res = majoritario(vs, renovar, 1.8);
    else if (sist === 'eua') res = majoritario(vs, renovar, 1.4);
    else if (sist === 'doisTurnos') res = majoritario(vs, renovar, 1.35);
    else res = dhondt(vs, renovar, c.id === 'de' ? 5 : c.id === 'es' ? 3 : c.id === 'it' ? 3 : 1);
    c.partidos.forEach(function (p) {
      var k = casa === 'senado' ? 'sen' : 'cad';
      var mantidas = Math.round(p[k] * (1 - (fracao || 1)));
      p[k] = mantidas + (res[p.id] || 0);
      if (casa !== 'senado') p.voto = vs.filter(function (v) { return v.id === p.id; })[0].v / tot * 100;
    });
    // corrige arredondamento
    var k2 = casa === 'senado' ? 'sen' : 'cad';
    var soma = U.sum(c.partidos, function (p) { return p[k2]; });
    var maior = c.partidos.slice().sort(function (a, b) { return b[k2] - a[k2]; })[0];
    maior[k2] += total - soma;
    return vs.map(function (v) { return { id: v.id, pct: v.v / tot * 100 }; }).sort(function (a, b) { return b.pct - a.pct; });
  }

  function legislativa(G, c, comSenado, fracaoSenado) {
    var antes = {}; c.partidos.forEach(function (p) { antes[p.id] = p.cad; });
    var r = aplicaCamara(G, c, 'camara', 1);
    if (comSenado && c.def.senado && !c.def.senado.naoEleita) aplicaCamara(G, c, 'senado', fracaoSenado || 1);
    var top = r.slice(0, 4).map(function (x) { var p = U.byId(c.partidos, x.id); return p.sigla + ' ' + U.fmt(x.pct, 1) + '% (' + p.cad + ' cadeiras, ' + U.sinal(p.cad - antes[p.id], 0) + ')'; });
    PG.mundo.noticia(G, c.id, 'Eleições para o(a) ' + c.def.camara.nome + ': ' + top.join(' · ') + '.', 'eleicao');
    if (PG.partido && PG.partido.barreira) try { PG.partido.barreira(G, c, r); } catch (e) {}
    var top = r.slice(0, 6).map(function (x) { var p = U.byId(c.partidos, x.id); return { nome: p.nome, sigla: p.sigla, partido: p.id, pos: p.pos, forca: x.pct }; });
    var ml = PG.mapa.apurar(G, c, top);
    c.ultimaEleicaoLeg = { t: G.t, tipo: 'legislativa', cargo: c.def.camara.nome, mapa: ml.regs.length ? PG.mapa.resumo(ml, c) : null };
    c.ultimaEleicao = { t: G.t, tipo: 'legislativa', res: r };
    if (PG.corrida) PG.corrida.fimLegislativa(G, c, r, ml, antes);
    PG.elenco.aposentadoriaEleitoral(G, c);
    PG.bast.atualizaAposEleicao(G, c);
  }

  // Eleição presidencial (NPC ou com o jogador)
  function presidencial(G, c, cargo) {
    var j = G.jogador;
    var cands = (PG.corrida && PG.corrida.candidatosFinais(G, c, cargo)) || candidatosPres(G, c, cargo);
    var turnos = cargo.turnos || 1;
    var m1 = PG.mapa.apurar(G, c, cands), mapa2 = null, evs = null;
    var mapa1 = PG.mapa.resumo(m1, c);
    var r1 = cands.slice().sort(function (a, b) { return b.pct - a.pct; });
    var venc = r1[0], txt;
    if (cargo.colegio && m1.regs.length) {
      evs = PG.mapa.colegio(m1);
      var iv = 0; evs.forEach(function (v, i) { if (v > evs[iv]) iv = i; });
      venc = cands[iv];
      txt = venc.nome + ' (' + venc.sigla + ') vence com ' + evs[iv] + ' votos no Colégio Eleitoral (' + U.fmt(venc.pct, 1) + '% do voto popular)' + (venc !== r1[0] ? ', mesmo perdendo no voto popular' : '') + '.';
      mapa1.ev = evs;
    } else if (turnos === 2) {
      var precisa2 = cargo.ballotageAR ? !(r1[0].pct >= 45 || (r1[0].pct >= 40 && r1[0].pct - r1[1].pct >= 10)) : r1[0].pct < 50;
      if (precisa2 && PG.corrida && PG.corrida.ativa(G, c, cargo.id)) {
        // a campanha do 2º turno dura um mês: apoios, debate e pesquisas antes da votação
        var tr = transferencia(r1, r1[0], r1[1]);
        c.segundo = { t: G.t + 1, cargo: cargo.id, a: r1[0], b: r1[1], va: tr.va, vb: tr.vb, r1: r1.map(function (x) { return { nome: x.nome, sigla: x.sigla, partido: x.partido, pos: x.pos, pct: x.pct, jogador: !!x.jogador }; }), mapa1: mapa1, t1: G.t };
        txt = '1º turno: ' + r1.slice(0, 3).map(function (x) { return x.nome + ' ' + U.fmt(x.pct, 1) + '%'; }).join(', ') + '. ' + r1[0].nome + ' e ' + r1[1].nome + ' disputam o 2º turno.';
        PG.mundo.noticia(G, c.id, 'Eleição para ' + cargo.titulo + ': ' + txt, 'eleicao');
        var pc1 = cands.filter(function (x) { return x.jogador; })[0];
        if (pc1 && pc1 !== r1[0] && pc1 !== r1[1]) PG.carreira.resultadoEleicao(G, j, cargo, false, pc1.pct, txt);
        else if (pc1 && j.candidatura) j.candidatura.t = G.t + 1;
        PG.corrida.abreSegundo(G, c, cargo, r1, m1, txt);
        c.ultimaEleicao = { t: G.t, tipo: 'presidencial', cargo: cargo.titulo, cands: r1.map(function (x) { return { nome: x.nome, sigla: x.sigla, pct: x.pct }; }), mapa: mapa1, mapa2: null, colegio: false, segundoPendente: true };
        c.ultimaPres = c.ultimaEleicao;
        return;
      }
      if (precisa2) {
        var a = r1[0], b = r1[1];
        var tr0 = transferencia(r1, a, b), va = tr0.va, vb = tr0.vb;
        va *= Math.exp(U.gauss() * 0.04); vb *= Math.exp(U.gauss() * 0.04);
        var fin = [{ nome: a.nome, sigla: a.sigla, partido: a.partido, pos: a.pos, forca: va, jogador: a.jogador }, { nome: b.nome, sigla: b.sigla, partido: b.partido, pos: b.pos, forca: vb, jogador: b.jogador }];
        var m2 = PG.mapa.apurar(G, c, fin);
        if (m2.regs.length) { va = fin[0].pct; vb = fin[1].pct; mapa2 = PG.mapa.resumo(m2, c); }
        var pa2 = va / (va + vb) * 100;
        venc = pa2 >= 50 ? a : b;
        txt = '1º turno: ' + r1.slice(0, 3).map(function (x) { return x.nome + ' ' + U.fmt(x.pct, 1) + '%'; }).join(', ') + '. 2º turno: ' + venc.nome + ' (' + venc.sigla + ') vence com ' + U.fmt(Math.max(pa2, 100 - pa2), 1) + '%.';
        venc.segundo = Math.max(pa2, 100 - pa2);
      } else txt = venc.nome + ' (' + venc.sigla + ') vence já no 1º turno com ' + U.fmt(venc.pct, 1) + '%.';
    } else txt = venc.nome + ' (' + venc.sigla + ') vence com ' + U.fmt(venc.pct, 1) + '%.';
    PG.mundo.noticia(G, c.id, 'Eleição para ' + cargo.titulo + ': ' + txt, 'eleicao');
    var playerCand = cands.filter(function (x) { return x.jogador; })[0];
    c.ultimaEleicao = { t: G.t, tipo: 'presidencial', cargo: cargo.titulo, cands: r1.map(function (x) { return { nome: x.nome, sigla: x.sigla, pct: x.pct }; }), mapa: mapa1, mapa2: mapa2, colegio: !!evs };
    c.ultimaPres = c.ultimaEleicao;
    if (PG.corrida) PG.corrida.fimPres(G, c, cargo, { cands: r1, m: m1, evs: evs, venc: venc, txt: txt, segundo: !!mapa2, vf: venc.segundo });
    empossa(G, c, cargo, venc, txt, playerCand);
  }

  // Votos do 3º colocado em diante migram para o finalista mais próximo ideologicamente
  function transferencia(r1, a, b) {
    var va = a.pct, vb = b.pct;
    r1.slice(2).forEach(function (x) {
      var da = dist(x.pos, a.pos), db = dist(x.pos, b.pos);
      var pa = db / (da + db + 1);
      va += x.pct * pa * 0.85; vb += x.pct * (1 - pa) * 0.85;
    });
    return { va: va, vb: vb };
  }

  // 2º turno disputado no mês seguinte ao 1º
  function segundoTurno(G, c) {
    var s2 = c.segundo, j = G.jogador; c.segundo = null;
    var cargo = PG.carreira.cargoDef(c.id, s2.cargo);
    var f = PG.corrida.forcas2(G, c, s2);
    var va = f.va * Math.exp(U.gauss() * 0.035), vb = f.vb * Math.exp(U.gauss() * 0.035);
    var a = s2.a, b = s2.b;
    var fin = [{ nome: a.nome, sigla: a.sigla, partido: a.partido, pos: a.pos, forca: va, jogador: a.jogador }, { nome: b.nome, sigla: b.sigla, partido: b.partido, pos: b.pos, forca: vb, jogador: b.jogador }];
    var m2 = PG.mapa.apurar(G, c, fin), mapa2 = null;
    if (m2.regs.length) { va = fin[0].pct; vb = fin[1].pct; mapa2 = PG.mapa.resumo(m2, c); }
    var pa2 = va / (va + vb) * 100;
    var venc = pa2 >= 50 ? a : b, vf = Math.max(pa2, 100 - pa2);
    venc.segundo = vf;
    var txt = '2º turno: ' + venc.nome + ' (' + venc.sigla + ') vence com ' + U.fmt(vf, 1) + '% dos votos válidos, contra ' + U.fmt(100 - vf, 1) + '% de ' + (venc === a ? b : a).nome + '.';
    PG.mundo.noticia(G, c.id, 'Eleição para ' + cargo.titulo + ': ' + txt, 'eleicao');
    c.ultimaEleicao = { t: s2.t1, tipo: 'presidencial', cargo: cargo.titulo, cands: s2.r1.map(function (x) { return { nome: x.nome, sigla: x.sigla, pct: x.pct }; }), mapa: s2.mapa1, mapa2: mapa2, colegio: false, t2: G.t };
    c.ultimaPres = c.ultimaEleicao;
    PG.corrida.fimSegundo(G, c, cargo, { fin: fin, m: m2, venc: venc, txt: txt, pa: pa2 });
    var playerCand = fin.filter(function (x) { return x.jogador; })[0];
    if (playerCand) playerCand.pct = playerCand === fin[0] ? pa2 : 100 - pa2;
    empossa(G, c, cargo, venc, txt, playerCand);
  }

  function empossa(G, c, cargo, venc, txt, playerCand) {
    var j = G.jogador, chefeAntes = c.gov.chefe;
    var ganhouJogador = !!venc.jogador;
    if (playerCand) PG.carreira.resultadoEleicao(G, j, cargo, ganhouJogador, playerCand.pct, txt);
    // posse
    var chefeAmbos = cargo.tipo === 'chefe_ambos';
    if (chefeAmbos) {
      c.gov.mandatosSeguidos = venc.nome === chefeAntes ? (c.gov.mandatosSeguidos || 1) + 1 : 1;
      if (venc.nome !== chefeAntes) c.gov.vice = venc.vice || U.nome(c.def.lang);
      c.gov.chefe = venc.nome; c.gov.chefeEstado = venc.nome; c.gov.chefePartido = venc.partido; c.gov.desde = G.t;
      c.aprov = 52; c.pedidoImpeachment = false;
      PG.mundo.coalizaoPresidencial(G, c, venc.partido);
      if (ganhouJogador) PG.carreira.assumeChefeGov(G, j, c, cargo);
      else if (PG.carreira.ehChefeGoverno(j, c)) PG.carreira.perdeChefeGov(G, j, c, 'Fim do mandato presidencial.');
    } else {
      // chefe de Estado em sistema semipresidencial/parlamentar
      c.gov.chefeEstado = venc.nome; c.gov.chefeEstadoPartido = venc.partido; c.gov.chefeEstadoIdeo = U.byId(c.partidos, venc.partido).ideo;
      if (c.id === 'fr') {
        // presidente francês nomeia PM do seu campo se tiver maioria relativa
        nomeiaPMFranca(G, c, venc.partido);
      }
    }
  }

  function nomeiaPMFranca(G, c, partidoPres) {
    var pres = U.byId(c.partidos, partidoPres);
    // Coabitação: se o campo do presidente não tem a maior bancada, o PM vem da maioria parlamentar
    var ord = c.partidos.slice().sort(function (a, b) { return b.cad - a.cad; });
    var blocoPres = c.partidos.filter(function (p) { return dist(p.pos, pres.pos) < 60; });
    var somaPres = U.sum(blocoPres, function (p) { return p.cad; });
    if (somaPres >= ord[0].cad || blocoPres.indexOf(ord[0]) >= 0) {
      c.gov.coal = blocoPres.map(function (p) { return p.id; });
      c.gov.chefePartido = blocoPres.sort(function (a, b) { return b.cad - a.cad; })[0].id;
      var jog = G.jogador;
      if (jog && jog.pais === 'fr' && PG.carreira.tem(jog, 'presidente')) { /* o jogador escolhe pela ação Nomear PM */ }
      c.gov.chefe = U.byId(c.partidos, c.gov.chefePartido).lider;
      c.gov.desde = G.t;
      c.gov.ministros = PG.mundo.montaMinisterio(G, c);
      PG.mundo.noticia(G, c.id, 'Presidente nomeia ' + c.gov.chefe + ' primeiro(a)-ministro(a).', 'governo');
    } else {
      PG.mundo.formaGoverno(G, c, 'Coabitação:');
    }
  }

  function dist(a, b) { return Math.abs(a.e - b.e) + Math.abs(a.s - b.s) * 0.8 + Math.abs(a.g - b.g) * 0.5; }

  // Base de cada candidato: votos do próprio partido + eleitores dos partidos sem candidato, que migram
  // para o candidato ideologicamente mais próximo (é assim que o centrão e os nanicos se dividem)
  function campos(G, c, cs) {
    var tot = c.def.camara.total, com = {};
    cs.forEach(function (x) { com[x.partido] = 1; });
    var base = cs.map(function (x) { var p = U.byId(c.partidos, x.partido); return p ? (p.voto || p.cad / tot * 100) : 2; });
    c.partidos.forEach(function (p) {
      if (com[p.id]) return;
      var v = p.voto || p.cad / tot * 100;
      var w = cs.map(function (x) { var px = x.pos || (U.byId(c.partidos, x.partido) || p).pos; return Math.exp(-dist(p.pos, px) / 22); }), sw = U.sum(w);
      cs.forEach(function (x, i) { base[i] += v * 0.85 * w[i] / sw; });
    });
    return base;
  }

  function candidatosPres(G, c, cargo) {
    var j = G.jogador;
    var tot = c.def.camara.total;
    var ord = c.partidos.slice().sort(function (a, b) { return b.cad - a.cad; });
    var lista = [];
    var usados = {};
    var temJogador = j && j.pais === c.id && j.candidatura && j.candidatura.cargo === cargo.id && j.candidatura.t === G.t;
    var sel = ord.slice(0, 5).filter(function (p, i) { return !(i >= 4 && U.chance(0.5)) && !(c.id === 'us' && i > 1) && !(p.ideo === 'centrao' && c.id === 'br' && !U.chance(0.25)); });
    var bases = campos(G, c, sel.map(function (p) { return { partido: p.id }; }));
    sel.forEach(function (p, i) {
      var forca = bases[i] + 4 / (i + 1);
      var gov = c.gov.chefePartido === p.id;
      if (gov) forca *= Math.exp((c.aprov - 45) / 60);
      var jogador = temJogador && p.id === j.partido;
      var nome = jogador ? j.nome : PG.elenco.candidatoPartido(G, c, p, cargo);
      if (!jogador && j && nome === j.nome) nome = U.nome(c.def.lang);
      if (jogador) forca = forcaJogador(G, j, c, p, forca);
      usados[p.id] = true;
      lista.push({ nome: nome, sigla: p.sigla, partido: p.id, pos: p.pos, forca: forca * Math.exp(U.gauss() * 0.18 + (G.tend[p.ideo] || 0)), jogador: jogador });
    });
    if (temJogador && !usados[j.partido]) {
      var pj = U.byId(c.partidos, j.partido);
      lista.push({ nome: j.nome, sigla: pj.sigla, partido: pj.id, pos: pj.pos, forca: forcaJogador(G, j, c, pj, (pj.voto || 3)), jogador: true });
    }
    return lista;
  }

  function forcaJogador(G, j, c, p, base) {
    var camp = (j.campanha || 0);
    return ((j.cred != null ? j.cred : 60) - 60) * 0.08 + base * 0.45 + j.pop * 0.22 + j.fama * 0.18 + camp * 0.25 + (j.fundosCampanha || 0) / 60 - (j.investigado ? 6 : 0) + (PG.carreira.ehChefeGoverno(j, c) ? (c.aprov - 40) * 0.35 : 0);
  }

  function apurar(cands) {
    var tot = U.sum(cands, function (x) { return Math.max(0.5, x.forca); });
    cands.forEach(function (x) { x.pct = Math.max(0.5, x.forca) / tot * 100; });
    return cands.sort(function (a, b) { return b.pct - a.pct; });
  }

  function checa(G, c) {
    var d = c.def;
    if (c.segundo && c.segundo.t === G.t) segundoTurno(G, c);
    if (PG.corrida && G.jogador && G.jogador.pais === c.id) PG.corrida.segundoJogador(G, c);
    for (var key in c.eleicoes) {
      if (c.eleicoes[key] !== G.t) continue;
      c.eleicoes[key] = G.t + d.cal[key].cada;
      if (key === 'legislativa' && G.t !== d.cal[key].t && (G.t - d.cal.legislativa.t) % d.cal[key].cada !== 0) { /* eleição antecipada reinicia o ciclo */ }
      realiza(G, c, key);
    }
  }

  function realiza(G, c, key) {
    var d = c.def, j = G.jogador;
    var aqui = j && j.pais === c.id;
    // cargos locais e regionais do jogador
    if (aqui) PG.carreira.eleicoesCargosJogador(G, j, c, key);
    if (key === 'geral' || key === 'legislativa') {
      var fracSen = c.id === 'us' ? 1 / 3 : c.id === 'br' ? 0.5 : c.id === 'ar' ? 1 / 3 : 1;
      var comSen = !!d.senado && !d.senado.naoEleita && c.id !== 'fr' && c.id !== 'de';
      if (c.id === 'fr' || c.id === 'de') { comSen = true; fracSen = c.id === 'fr' ? 0.5 : 0.25; }
      if (c.id === 'mx' && key === 'legislativa') comSen = false;
      legislativa(G, c, comSen, fracSen);
      if (d.sistema !== 'presidencial') {
        if (c.id === 'fr') nomeiaPMFranca(G, c, c.gov.chefeEstadoPartido || c.gov.chefePartido);
        else PG.mundo.formaGoverno(G, c, 'Após a eleição,');
      } else {
        // presidente mantém, mas a coalizão se reorganiza
        if (!(key === 'geral' && c.id === 'br')) PG.mundo.coalizaoPresidencial(G, c, c.gov.chefePartido);
      }
    }
    if (key === 'municipal' && c.id === 'mx') { legislativa(G, c, false); PG.mundo.coalizaoPresidencial(G, c, c.gov.chefePartido); }
    // presidência
    var cargoPres = d.cargos.filter(function (cg) { return (cg.tipo === 'chefe_ambos' || cg.tipo === 'chefe_estado') && cg.cal === key; })[0];
    if (cargoPres) {
      if (cargoPres.acesso === 'indireta') {
        var p = PG.mundo.partidoChefe(c);
        var nomeI = U.nome(d.lang);
        var jogInd = aqui && j.candidatura && j.candidatura.cargo === cargoPres.id && j.candidatura.t === G.t;
        if (jogInd) { var ok = PG.carreira.eleicaoIndireta(G, j, c, cargoPres); if (ok) nomeI = j.nome; }
        c.gov.chefeEstado = nomeI; c.gov.chefeEstadoPartido = p.id; c.gov.chefeEstadoIdeo = p.ideo;
        PG.mundo.noticia(G, c.id, nomeI + ' é eleito(a) ' + cargoPres.titulo.split(' (')[0] + ' pelo colégio parlamentar.', 'eleicao');
      } else if (!(c.id === 'us' && key === 'geral' && (G.t - d.cal.presidencial.t) % 48 !== 0)) presidencial(G, c, cargoPres);
    }
    if (key === 'geral' && c.id === 'us' && c.eleicoes.presidencial === G.t) { /* tratado na chave presidencial */ }
  }

  function europeias(G) {
    var ue = G.ue, j = G.jogador;
    var votosG = ue.grupos.map(function (g) {
      var sw = (G.tend[g.ideo] || 0) + U.gauss() * 0.1;
      return { id: g.id, v: g.cad * Math.exp(sw) };
    });
    var res = dhondt(votosG, 720, 0);
    ue.grupos.forEach(function (g) { g.cad = res[g.id]; });
    ue.proxEleicao = G.t + 60;
    var top = ue.grupos.slice().sort(function (a, b) { return b.cad - a.cad; }).slice(0, 4).map(function (g) { return g.sigla + ' ' + g.cad; });
    PG.mundo.noticia(G, 'ue', 'Eleições europeias: ' + top.join(' · ') + ' cadeiras no novo Parlamento Europeu.', 'eleicao');
    for (var k in G.paises) if (G.paises[k].ue && j && j.pais === k) PG.carreira.eleicoesCargosJogador(G, j, G.paises[k], 'europeia');
  }

  return { checa: checa, dhondt: dhondt, votos: votos, forcaPartido: forcaPartido, campos: campos, transferencia: transferencia, europeias: europeias, candidatosPres: candidatosPres, forcaJogador: forcaJogador, dist: dist };
})();
