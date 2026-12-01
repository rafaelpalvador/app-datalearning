/* Motor econômico mensal. Valores anuais (%), atualizados com suavização mensal.
   Crescimento puxa o desemprego (Okun), hiato e choques puxam a inflação (Phillips),
   bancos centrais seguem a regra de Taylor, dívida acumula déficit menos crescimento nominal. */
PG.eco = (function () {
  var U = PG.util;
  var POL = {}; PG.POLITICAS.forEach(function (p) { POL[p.id] = p; });
  var POLUE = {}; PG.POLITICAS_UE.forEach(function (p) { POLUE[p.id] = p; });

  function fase(desde, t) { return U.clamp((t - desde) / 12, 0, 1); }
  // quanto tempo cada reforma leva para mudar PIB, emprego e desigualdade (o custo fiscal é imediato)
  var DEFASAGEM = { educacao: 84, saude_universal: 36, infra: 24, saneamento: 48, renovaveis: 36, nuclear: 96, reforma_trabalhista: 18, previdencia: 18, iva: 24, reforma_adm: 30, abertura: 18, bc_autonomo: 12, desmatamento: 24, habitacao: 18, transferencia: 6, renda_basica: 6, salario_minimo: 4 };
  function faseLenta(desde, t, lag) { if (!lag || lag <= 12) return fase(desde, t); return U.clamp((t - desde - lag * 0.5) / (lag * 0.5 + 6), 0, 1); }
  function somaDefasada(alvo, ef, desde, t, peso, id) {
    var lag = DEFASAGEM[id] || 12;
    for (var k in ef) { var f = (k === 'def' || k === 'inf') ? fase(desde, t) : faseLenta(desde, t, lag); alvo[k] = (alvo[k] || 0) + ef[k] * f * peso; }
  }

  // Soma dos efeitos estruturais das leis em vigor, menos as que já existiam no início (já embutidas nos dados).
  function estrutural(G, c) {
    var e = { pib: 0, inf: 0, des: 0, def: 0, gini: 0 };
    function soma(ef, k) { for (var x in e) if (ef[x]) e[x] += ef[x] * k; }
    for (var id in c.leis) {
      var L = c.leis[id]; if (c.iniciais[id]) continue;
      if (POL[id] && !L.suspensa) somaDefasada(e, POL[id].ef, L.desde, G.t, (L.peso == null ? 1 : L.peso) * (L.reg ? 0.4 : 1), id); // sem regulamentação, a lei funciona pela metade
    }
    for (var j = 0; j < c.iniciaisList.length; j++) {
      var idI = c.iniciaisList[j];
      if (!c.leis[idI] && POL[idI]) soma(POL[idI].ef, -fase(c.revogadas[idI] || 0, G.t));
    }
    if (c.ue && G.ue) {
      for (var u in G.ue.leis) { if (G.ue.iniciais[u]) continue; if (POLUE[u]) soma(POLUE[u].ef, fase(G.ue.leis[u].desde, G.t)); }
    }
    if (c.extra) for (var k in c.extra) e[k] = (e[k] || 0) + c.extra[k];
    if (c.infFx) e.inf += c.infFx; // repasse do câmbio
    if (c.orcPib) e.pib += c.orcPib; if (c.orcInf) e.inf += c.orcInf; if (c.orcGini) e.gini += c.orcGini;
    return e;
  }

  function choques(G, c) {
    var s = { pib: 0, inf: 0, conf: 0, des: 0 };
    G.global.choques.forEach(function (ch) {
      var rest = ch.ate - G.t; if (rest <= 0) return;
      var k = Math.min(1, rest / 6); // dissipa no final
      s.pib += (ch.pib || 0) * k; s.inf += (ch.inf || 0) * k; s.conf += (ch.conf || 0) * k; s.des += (ch.des || 0) * k;
      if (ch.exportadores && ch.exportadores[c.id]) s.pib += ch.exportadores[c.id] * k;
      if (ch.pais === c.id) { s.pib += (ch.pibLocal || 0) * k; s.inf += (ch.infLocal || 0) * k; s.conf += (ch.confLocal || 0) * k; }
    });
    return s;
  }

  function taxaZonaEuro(G) {
    var paises = Object.keys(G.paises).map(function (k) { return G.paises[k]; }).concat(Object.keys(G.fundo).map(function (k) { return G.fundo[k]; }))
      .filter(function (c) { return c.euro; });
    var w = U.sum(paises, function (c) { return c.eco.pib; });
    var inf = U.sum(paises, function (c) { return c.eco.inf * c.eco.pib; }) / w;
    var gap = U.sum(paises, function (c) { return (c.eco.cres - c.par.potencial) * c.eco.pib; }) / w;
    return { inf: inf, gap: gap };
  }

  function passo(G, c, ze) {
    var E = c.eco, P = c.par, est = c.detalhado ? estrutural(G, c) : (c.extra || { pib: 0, inf: 0, des: 0, def: 0, gini: 0 });
    var ch = choques(G, c);
    if (PG.geo) { var gx = PG.geo.choquesExtra(G, c); ch.pib += gx.pib; ch.inf += gx.inf; ch.conf += gx.conf; }
    c.est = est;
    var potencial = P.potencial + (est.pib || 0);
    var juroReal = E.juros - E.inf;
    // impulso fiscal: é a MUDANÇA do déficit primário que aquece ou esfria a economia (multiplicador ~0,5)
    if (E.primSuave == null) E.primSuave = E.deficitPrim;
    var impulso = (E.deficitPrim - E.primSuave) * 0.5;
    E.primSuave += (E.deficitPrim - E.primSuave) * 0.06;
    var confEf = (E.conf - 55) / 100 * 0.8;
    var alvo = potencial + ch.pib - 0.22 * (juroReal - P.juroNeutro) + impulso + confEf + (c.guerra ? -0.3 : 0);
    E.cres += (alvo - E.cres) * 0.18 + U.gauss() * 0.12;
    E.cres = U.clamp(E.cres, -15, 15);
    var hiato = E.cres - potencial;

    // Inflação: inércia + expectativa ancorada + hiato + choques + política
    var inercia = P.inercia || 0.9;
    var ancora = E.ancora;
    var infEq = ancora + 0.35 * hiato + ch.inf + (est.inf || 0) + Math.max(0, E.deficitPrim - 3) * 0.15;
    if (!c.bcAutonomo && c.pressaoBC) infEq += 0.6;
    var pfBC = !c.euro && PG.crise && PG.crise.perfilBC(c);
    if (pfBC) infEq += pfBC.inf;
    E.inf = E.inf * inercia + infEq * (1 - inercia) + U.gauss() * 0.08;
    E.inf = U.clamp(E.inf, -3, 300);
    // expectativas migram para a meta se o BC tem credibilidade
    var cred = (c.bcAutonomo ? 0.03 : 0.012) * (pfBC ? pfBC.ancora : 1);
    E.ancora += (P.meta - E.ancora) * cred + (E.inf - E.ancora) * 0.02;

    // Juros: Taylor com suavização. Zona do euro usa taxa do BCE.
    if (c.euro) {
      E.juros = G.global.bce;
    } else {
      var premio = P.emergente ? Math.max(0, (60 - E.conf) / 10) + Math.max(0, E.divida - 70) / 40 : 0;
      var taylor = P.juroNeutro + E.inf + 0.5 * (E.inf - P.meta) + 0.5 * hiato + premio * 0.5;
      if (!c.bcAutonomo && c.pressaoBC) taylor -= 1.5;
      if (pfBC) taylor += pfBC.juros;
      E.juros += (Math.max(0, taylor) - E.juros) * 0.08;
    }

    // Desemprego (Okun) com retorno lento à taxa natural
    E.des += -0.35 * hiato / 12 * 2 + ch.des * 0.03 + (P.uNat + (est.des || 0) + ch.des - E.des) * 0.03;
    E.des = U.clamp(E.des, 0.8, 45);

    // Contas públicas
    // Governos NPC seguem uma regra fiscal: déficit-alvo cai quando a dívida sobe
    if (!c.controladoJogador) {
      // estabilizar a dívida perto do nível de referência: déficit = crescimento nominal × dívida − correção do excesso
      var gn = P.potencial + P.meta;
      var defAlvo = U.clamp(gn * E.divida / 100 - (E.divida - P.dividaRef) / 12 - Math.max(0, 40 - E.conf) / 20, -3, 6);
      c.ajuste = U.clamp((c.ajuste || 0) + (defAlvo - E.deficit) * 0.012, -9, 5);
    }
    E.deficitPrim = P.deficitPrim0 + (est.def || 0) - 0.3 * hiato + (c.orcamento || 0) + (c.ajuste || 0);
    // custo médio da dívida: parte é prefixada ou indexada, então segue os juros básicos só em parte
    var alvoJM = E.inf > 12 ? Math.max(2, E.juros - E.inf) + 3 : P.emergente ? E.juros * 0.6 + 1.5 + E.inf * 0.15 : E.juros * 0.85 + 0.5;
    E.juroMedio += (alvoJM - E.juroMedio) * 0.03;
    E.deficit = E.deficitPrim + E.juroMedio * E.divida / 100;
    var nominal = E.cres + E.inf;
    E.divida += (E.deficit - nominal * E.divida / 100) / 12;
    E.divida = U.clamp(E.divida, 0, 400);

    // Desigualdade
    E.gini += ((P.gini0 + (est.gini || 0) + (E.des - P.uNat) * 0.15) - E.gini) * 0.02;

    // Confiança do mercado
    var confAlvo = 60 - Math.max(0, E.deficit - 3) * 3 - Math.max(0, E.divida - 90) * 0.25 - Math.max(0, E.inf - P.meta - 2) * 1.2 + E.cres * 2 + ch.conf + (c.bcAutonomo ? 4 : -4) + (c.confExtra || 0);
    E.conf += (U.clamp(confAlvo, 2, 98) - E.conf) * 0.1 + U.gauss() * 0.8;
    E.conf = U.clamp(E.conf, 0, 100);
    if (c.confExtra) c.confExtra *= 0.9;
    // crise da dívida: mercado fecha, governo faz ajuste de emergência (troika, FMI)
    if (E.conf < 12 && E.divida > 90 && (c.ultimaCrise == null || G.t - c.ultimaCrise > 36)) {
      c.ultimaCrise = G.t; c.ajuste = Math.max(-9, (c.ajuste || 0) - 2.5); c.confExtra = (c.confExtra || 0) + 25; c.aprovExtra = (c.aprovExtra || 0) - 12;
      E.cres -= 1.5;
      PG.mundo.noticia(G, c.id, 'Crise da dívida em ' + c.def.nome + ': juros disparam e o governo anuncia ajuste de emergência' + (c.euro ? ' com apoio do Mecanismo Europeu de Estabilidade.' : ' e negocia com o FMI.'), 'crise');
    }
    if (c.extra) { if (c.extra.def) c.extra.def *= 0.985; if (c.extra.pib) c.extra.pib *= 0.99; if (c.extra.inf) c.extra.inf *= 0.96; }

    E.pib *= 1 + (E.cres + E.inf * 0.3) / 1200;

    // Aprovação do governo
    var miseria = (E.inf - P.meta) * 1.6 + (E.des - P.uNat) * 2.4 - (E.cres - P.potencial) * 3;
    var lua = Math.max(0, 8 - (G.t - (c.gov ? c.gov.desde : -99)) * 0.7);
    var desgaste = Math.min(12, Math.max(0, (G.t - (c.gov ? c.gov.desde : 0)) / 6));
    var alvoA = 46 - miseria + lua - desgaste + (c.aprovExtra || 0);
    c.aprov += (U.clamp(alvoA, 5, 85) - c.aprov) * 0.12 + U.gauss() * 1.2;
    c.aprov = U.clamp(c.aprov, 3, 92);
    if (c.aprovExtra) c.aprovExtra *= 0.85;

    // Histórico (últimos 120 meses)
    var H = c.hist;
    ['cres', 'inf', 'des', 'divida', 'juros', 'deficit', 'conf', 'gini'].forEach(function (k) { H[k].push(+E[k].toFixed(2)); if (H[k].length > 120) H[k].shift(); });
    H.aprov.push(+c.aprov.toFixed(1)); if (H.aprov.length > 120) H.aprov.shift();
  }

  function iniciaEco(c, src) {
    var e = src.eco;
    var jm = e.juroImplicito || (e.inf > 12 ? Math.max(2, e.juros - e.inf) + 3 : e.emergente ? e.juros * 0.6 + 1.5 + e.inf * 0.15 : e.juros * 0.85 + 0.5);
    c.eco = { pib: e.pib, cres: e.cres, inf: e.inf, des: e.des, divida: e.divida, juros: e.juros, gini: e.gini, conf: 55, ancora: e.ancora, juroMedio: jm };
    var juros = jm;
    c.eco.deficitPrim = e.deficit - juros * e.divida / 100;
    c.eco.deficit = e.deficit;
    c.par = { potencial: e.potencial, meta: e.meta, uNat: e.uNat, juroNeutro: e.juroNeutro, emergente: !!e.emergente, inercia: e.inercia, deficitPrim0: c.eco.deficitPrim, gini0: e.gini, dividaRef: Math.max(45, Math.min(110, e.divida)) };
    c.hist = { cres: [], inf: [], des: [], divida: [], juros: [], deficit: [], conf: [], gini: [], aprov: [] };
    c.aprov = 45;
  }

  function mes(G) {
    // BCE uma vez por mês
    var ze = taxaZonaEuro(G);
    var taylorBCE = 0.5 + ze.inf + 0.5 * (ze.inf - 2) + 0.5 * ze.gap;
    G.global.bce += (Math.max(0, taylorBCE) - G.global.bce) * 0.08;
    for (var k in G.paises) passo(G, G.paises[k], ze);
    for (var f in G.fundo) passo(G, G.fundo[f], ze);
    G.global.choques = G.global.choques.filter(function (ch) { return ch.ate > G.t; });
    // PIB mundial
    var todos = Object.keys(G.paises).map(function (k) { return G.paises[k]; }).concat(Object.keys(G.fundo).map(function (k) { return G.fundo[k]; }));
    var w = U.sum(todos, function (c) { return c.eco.pib; });
    G.global.cresMundo = U.sum(todos, function (c) { return c.eco.cres * c.eco.pib; }) / w;
  }

  // Opinião pública sobre uma política (0..100) num país
  function apoioPublico(pol, revogar) {
    var s = 0;
    PG.GRUPOS.forEach(function (g) {
      var r = reacaoGrupo(pol, g, revogar);
      s += g.peso * U.sigmoid(r / 7);
    });
    return U.clamp(s / U.sum(PG.GRUPOS, function (g) { return g.peso; }) * 100, 3, 97);
  }
  function reacaoGrupo(pol, g, revogar) {
    var r = (pol.gr && pol.gr[g.id]) || 0;
    var al = ((pol.pos.e || 0) * g.pos.e + (pol.pos.s || 0) * g.pos.s) / 10000;
    r += al * 14;
    return revogar ? -r * 0.8 : r;
  }

  return { DEFASAGEM: DEFASAGEM, mes: mes, iniciaEco: iniciaEco, apoioPublico: apoioPublico, reacaoGrupo: reacaoGrupo, estrutural: estrutural, POL: POL, POLUE: POLUE };
})();
