/* Mapa eleitoral: a votação é apurada região por região. Cada região puxa para a esquerda ou para a direita
   (dados reais de 2022/2024), a campanha do jogador em cada região pesa, e a base eleitoral dele dá vantagem.
   Nos EUA, quem vence o estado leva todos os delegados do Colégio Eleitoral (270 de 538 elegem). */
PG.mapa = (function () {
  var U = PG.util, K = 2.6;
  function direita(pos) { return ((pos.e || 0) * 0.6 + (pos.s || 0) * 0.4) / 100; }
  function regioes(c) { return PG.REGIOES[c.id] || null; }

  // cands: [{nome, sigla, partido, pos, forca, jogador, cor}] → altera cand.pct (nacional) e devolve o mapa
  function apurar(G, c, cands) {
    var regs = regioes(c), j = G.jogador;
    if (!regs) { var tot0 = U.sum(cands, function (x) { return Math.max(0.5, x.forca); }); cands.forEach(function (x) { x.pct = Math.max(0.5, x.forca) / tot0 * 100; }); return { regs: [], cands: cands }; }
    var pesoTot = U.sum(regs, function (r) { return r.peso; });
    var nac = cands.map(function () { return 0; });
    var out = regs.map(function (r) {
      var w = cands.map(function (x) {
        var f = Math.max(0.5, x.forca) * Math.exp(K * r.incl * direita(x.pos));
        if (x.jogador && j) { f *= Math.exp(((j.campRegiao && j.campRegiao[r.id]) || 0) / 90); if (j.base === r.nome) f *= 1.15; }
        return f;
      });
      var s = U.sum(w);
      var sh = w.map(function (v) { return v / s * 100; });
      sh.forEach(function (v, i) { nac[i] += v * r.peso / pesoTot; });
      var iv = 0; sh.forEach(function (v, i) { if (v > sh[iv]) iv = i; });
      var seg = sh.slice().sort(function (a, b) { return b - a; })[1] || 0;
      return { id: r.id, nome: r.nome, ev: r.ev || 0, venc: iv, pct: sh[iv], margem: sh[iv] - seg, shares: sh.map(function (v) { return +v.toFixed(1); }) };
    });
    cands.forEach(function (x, i) { x.pct = nac[i]; });
    return { regs: out, cands: cands };
  }

  function colegio(m) {
    var ev = m.cands.map(function () { return 0; });
    m.regs.forEach(function (r) { ev[r.venc] += r.ev; });
    return ev;
  }

  function resumo(m, c) {
    return { regs: m.regs.map(function (r) { return { id: r.id, nome: r.nome, ev: r.ev, v: r.venc, pct: +r.pct.toFixed(1), mg: +r.margem.toFixed(1), sh: r.shares }; }),
      cands: m.cands.map(function (x) { var p = U.byId(c.partidos, x.partido); return { nome: x.nome, sigla: x.sigla, cor: p ? p.cor : '#888', pct: +x.pct.toFixed(1), jogador: !!x.jogador }; }) };
  }

  // projeção atual (sem sorteio), para pesquisas e para planejar a campanha
  function projecao(G, c) {
    var j = G.jogador, d = c.def;
    var cargo = d.cargos.filter(function (x) { return (x.tipo === 'chefe_ambos' || x.tipo === 'chefe_estado') && x.acesso === 'eleicao'; })[0];
    if (!cargo || !regioes(c)) return null;
    var tot = d.camara.total;
    var ord = c.partidos.slice().sort(function (a, b) { return b.cad - a.cad; }).filter(function (p) { return !(p.ideo === 'centrao' && c.id === 'br'); }).slice(0, c.id === 'us' ? 2 : 4);
    var candJ = j && j.pais === c.id && j.candidatura && j.candidatura.cargo === cargo.id;
    var cands = ord.map(function (p) {
      var forca = (p.voto || p.cad / tot * 100);
      if (c.gov.chefePartido === p.id) forca *= 0.7 + c.aprov / 75;
      var eJ = candJ && p.id === j.partido;
      if (eJ) forca = PG.eleicoes.forcaJogador(G, j, c, p, forca);
      return { nome: eJ ? j.nome : p.lider, sigla: p.sigla, partido: p.id, pos: p.pos, forca: forca, jogador: eJ };
    });
    if (candJ && !cands.some(function (x) { return x.jogador; })) { var pj = U.byId(c.partidos, j.partido); cands.push({ nome: j.nome, sigla: pj.sigla, partido: pj.id, pos: pj.pos, forca: PG.eleicoes.forcaJogador(G, j, c, pj, pj.voto || 3), jogador: true }); }
    var m = apurar(G, c, cands);
    var r = resumo(m, c); r.cargo = cargo.titulo; r.t = c.eleicoes[cargo.cal]; r.colegio = !!cargo.colegio;
    if (cargo.colegio) r.ev = colegio(m);
    return r;
  }

  return { apurar: apurar, colegio: colegio, resumo: resumo, projecao: projecao, regioes: regioes, direita: direita };
})();

/* Orçamento anual por área, no estilo dos simuladores de governo: cada passo muda 5% do gasto da área
   ou da arrecadação de um tributo. O Parlamento vota. */
PG.orc = (function () {
  var U = PG.util;
  var AREAS = [
    { id: 'previdencia', nome: 'Previdência', peso: 8, gr: { apos: 5, trab: 1, merc: -1.5 } },
    { id: 'saude', nome: 'Saúde', peso: 4, gr: { pobres: 3, apos: 3, trab: 1 } },
    { id: 'educacao', nome: 'Educação', peso: 5, gr: { jovens: 3, serv: 1.5, pobres: 1 }, pib: 0.04 },
    { id: 'servidores', nome: 'Salários do funcionalismo', peso: 4, gr: { serv: 5, media: -1 } },
    { id: 'assistencia', nome: 'Assistência social', peso: 1.5, gr: { pobres: 5, media: -1 } },
    { id: 'infra', nome: 'Investimento em infraestrutura', peso: 1.5, gr: { empr: 3, trab: 2 }, pib: 0.08 },
    { id: 'seguranca', nome: 'Segurança pública', peso: 1.2, gr: { media: 2, relig: 1.5, jovens: -0.5 } },
    { id: 'defesa', nome: 'Defesa', peso: 1.5, gr: { relig: 1, empr: 1, verdes: -1 } },
    { id: 'ciencia', nome: 'Ciência e tecnologia', peso: 0.5, gr: { jovens: 2, empr: 1 }, pib: 0.05 },
    { id: 'ambiente', nome: 'Meio ambiente', peso: 0.3, gr: { verdes: 5, agro: -1 } }
  ];
  var RECEITAS = [
    { id: 'ir', nome: 'Imposto de renda das pessoas', peso: 3, gr: { media: -3, merc: -1.5, trab: -1 }, gini: -0.1 },
    { id: 'consumo', nome: 'Impostos sobre consumo', peso: 12, gr: { pobres: -3, media: -2, empr: -1 }, inf: 0.12, gini: 0.08 },
    { id: 'empresas', nome: 'Impostos sobre empresas e capital', peso: 3, gr: { empr: -4, merc: -4, trab: 0.5 }, pib: -0.04, gini: -0.05 }
  ];

  function calcular(v) {
    var r = { def: 0, pib: 0, inf: 0, gini: 0, gr: {} };
    AREAS.forEach(function (a) { var s = +v[a.id] || 0; if (!s) return; r.def += a.peso * 0.05 * s; r.pib += (a.pib || 0) * s; for (var g in a.gr) r.gr[g] = (r.gr[g] || 0) + a.gr[g] * s; });
    RECEITAS.forEach(function (a) { var s = +v[a.id] || 0; if (!s) return; r.def -= a.peso * 0.05 * s; r.pib += (a.pib || 0) * s; r.inf += (a.inf || 0) * s; r.gini += (a.gini || 0) * s; for (var g in a.gr) r.gr[g] = (r.gr[g] || 0) + a.gr[g] * s; });
    var ap = 0, pt = 0; PG.GRUPOS.forEach(function (g) { ap += g.peso * (r.gr[g.id] || 0); pt += g.peso; }); r.opiniao = ap / pt;
    return r;
  }

  function chanceAprovar(G, c, v) {
    var r = calcular(v), tot = c.def.camara.total, base = PG.mundo.cadeirasCoal(c) / tot;
    var x = (base - 0.5) * 12 + (c.aprov - 40) / 20 + r.opiniao / 2 - Math.abs(r.def) * 0.35 + (c.cargosDistribuidos || 0) * 0.05;
    if (c.def.sistema !== 'presidencial') x += 1.5; // no parlamentarismo, quem tem maioria aprova o orçamento quase sempre
    return U.clamp(U.sigmoid(x), 0.03, 0.97);
  }

  function enviar(G, v) {
    var p = G.jogador, c = G.paises[p.pais];
    var ch = chanceAprovar(G, c, v), r = calcular(v);
    var ano = U.ano(G.t) + 1;
    if (U.rand() > ch) {
      PG.mundo.noticia(G, c.id, c.def.camara.nome + ' rejeita a proposta de orçamento de ' + ano + ' do governo ' + p.nome + '.', 'jogador', { valencia: -1 });
      p.prest -= 3; PG.carreira.limites(p);
      return { erro: 'O Parlamento rejeitou o orçamento (chance era ' + U.fmt(ch * 100, 0) + '%). Negocie com a base e envie de novo antes do prazo.' };
    }
    c.orcAreas = {}; for (var k in v) if (+v[k]) c.orcAreas[k] = +v[k];
    c.orcamento = +r.def.toFixed(2); c.orcPib = +r.pib.toFixed(3); c.orcInf = +r.inf.toFixed(3); c.orcGini = +r.gini.toFixed(3);
    for (var g in r.gr) { p.grupos[g] = (p.grupos[g] || 0) + r.gr[g] * 0.8; c.humor[g] = U.clamp((c.humor[g] || 50) + r.gr[g] * 0.5, 0, 100); }
    c.aprovExtra = (c.aprovExtra || 0) + r.opiniao / 2;
    c.confExtra = (c.confExtra || 0) - r.def * 5;
    p.orcamentoAno = U.ano(G.t);
    PG.carreira.limites(p);
    PG.carreira.conquista(G, p, 'orcamento', 'Primeiro orçamento aprovado');
    var txt = 'Parlamento aprova o orçamento de ' + ano + ': ' + (r.def > 0.2 ? 'mais gasto, déficit maior em ' + U.fmt(r.def, 1) + '% do PIB' : r.def < -0.2 ? 'ajuste de ' + U.fmt(-r.def, 1) + '% do PIB' : 'sem grande mudança no déficit') + '.';
    PG.bast.repercussao(G, txt, { valencia: r.opiniao / 5, detalhe: 'Mudanças por área: ' + Object.keys(c.orcAreas).map(function (k2) { var a = AREAS.concat(RECEITAS).filter(function (x) { return x.id === k2; })[0]; return a.nome + ' ' + (c.orcAreas[k2] > 0 ? '+' : '') + c.orcAreas[k2] * 5 + '%'; }).join(', ') });
    return { msg: 'Orçamento aprovado. ' + txt };
  }

  return { AREAS: AREAS, RECEITAS: RECEITAS, calcular: calcular, chanceAprovar: chanceAprovar, enviar: enviar };
})();
