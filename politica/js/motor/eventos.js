/* Motor de acontecimentos: sorteia situações conforme o cargo e o momento, preenche o texto com nomes,
   lugares e valores novos, rola o desfecho de cada escolha (com peso dos atributos e sorte) e agenda desdobramentos. */
PG.eventos = (function () {
  var U = PG.util, T = function () { return PG.EV_TOKENS; };
  function K() { return PG.carreira; }

  function papeis(G, p) {
    var c = G.paises[p.pais], t = K().tipos(p), s = { qualquer: 1 };
    if (p.mandato || p.funcao) s.mandato = 1; else s.sem = 1;
    if (t.some(function (x) { return /^leg_/.test(x) || x === 'pres_casa'; })) s.leg = 1;
    if (t.some(function (x) { return x === 'exec_local' || x === 'exec_reg' || x === 'chefe_gov' || x === 'chefe_ambos'; })) s.exec = 1;
    if (t.some(function (x) { return x === 'exec_local' || x === 'leg_local'; })) s.local = 1;
    if (K().ehChefeGoverno(p, c)) s.chefe = 1;
    if (t.indexOf('ministro') >= 0 || t.indexOf('min_junior') >= 0) s.ministro = 1;
    if (p.candidatura && p.candidatura.t - G.t <= 4) s.candidato = 1;
    if (c.gov.coal.indexOf(p.partido) >= 0) s.governo = 1; else s.oposicao = 1;
    return s;
  }

  function elegivel(G, p, c, ev, ps) {
    if (!ev.peso) return false;
    if (ev.paises && ev.paises.indexOf(c.id) < 0) return false;
    if (!ev.papeis.some(function (x) { return ps[x]; })) return false;
    if (G.evUso && G.evUso[ev.id] != null && G.t - G.evUso[ev.id] < 20) return false;
    try { if (ev.cond && !ev.cond(G, p, c)) return false; } catch (e) { return false; }
    return true;
  }

  function contexto(G, p, c) {
    var npcs = c.politicos || [];
    var ficticios = npcs.filter(function (n) { return !n.real; });
    var rivais = npcs.filter(function (n) { return n.partido !== p.partido && !n.semVoto; });
    var aliados = npcs.filter(function (n) { return n.partido === p.partido && n.nome !== p.nome; });
    var aberto = c.projetos.filter(function (b) { return b.estado === 'tramitando'; });
    var J = PG.imprensa.jornaisPais(c.id), jornal = U.pick((J.nacional || [{ nome: 'principal jornal do país' }]));
    var rival = U.pick(rivais.length ? rivais : npcs), aliado = U.pick(aliados.length ? aliados : npcs);
    var tk = T();
    return {
      nome: p.nome, cidade: U.pick(tk.cidades[c.id] || [p.base]), estado: p.mandato && p.mandato.base || p.base, npc: U.nome(c.def.lang), npcFic: ficticios.length ? U.pick(ficticios).id : null,
      rival: rival ? rival.nome : U.nome(c.def.lang), rivalId: rival ? rival.id : null, aliado: aliado ? aliado.nome : U.nome(c.def.lang), aliadoId: aliado ? aliado.id : null,
      partido: PG.bast.sigla(c, p.partido), projeto: aberto.length ? PG.leg.nomeProjeto(U.pick(aberto)) : U.pick(PG.POLITICAS).nome, jornal: jornal.nome,
      valor: U.rint(2, 90), mil: U.rint(2, 40), n: U.rint(3, 12), pct: U.rint(4, 18), mm: U.rint(120, 320), h: U.rint(3, 14), cent: U.rint(20, 90),
      empresa: U.pick(tk.empresas), programa: U.pick(tk.programas), frase: U.pick(tk.frases), setor: U.pick(tk.setores), paisx: U.pick(tk.paises),
      operacao: U.pick(PG.NOMES_OPERACAO), grupo_nome: U.pick(PG.GRUPOS).nome.toLowerCase(), area: PG.AREAS[U.pick(Object.keys(PG.AREAS))],
      cargo_alvo: U.pick(['o Senado', 'o governo do estado', 'a prefeitura da capital', 'deputado federal']), chefe: c.gov.chefe
    };
  }
  function preencher(txt, ctx) { return String(txt || '').replace(/\{(\w+)\}/g, function (m, k) { return ctx[k] != null ? ctx[k] : m; }).replace(/\b([OoAa]) ([OA]) (?=[A-ZÁÉÍÓÚ])/g, '$2 '); } // "O O Globo" → "O Globo"

  function materializar(G, ev, ctx) {
    var p = G.jogador, c = G.paises[p.pais];
    ctx = ctx || contexto(G, p, c);
    G.evUso = G.evUso || {}; G.evUso[ev.id] = G.t;
    return { id: U.uid('ac'), t: G.t, evId: ev.id, titulo: preencher(ev.titulo, ctx), texto: preencher(ev.texto, ctx), opcoes: ev.opcoes.map(function (o) { return { txt: preencher(o.txt, ctx) }; }), ctx: ctx, tema: ev.tema };
  }

  function mes(G) {
    var p = G.jogador; if (!p || p.aposentado) return;
    var c = G.paises[p.pais], ps = papeis(G, p), novos = [];
    // desdobramentos agendados
    G.evAgendados = (G.evAgendados || []).filter(function (a) {
      if (a.t > G.t) return true;
      var ev = U.byId(PG.EVENTOS, a.id); if (ev) novos.push(materializar(G, ev, a.ctx));
      return false;
    });
    // sorteio do mês
    var n = (ps.mandato ? 1 : 0) + (U.chance(0.55) ? 1 : 0);
    if (PG.ia.usa('mestre')) n = Math.min(n, 1); // com IA, metade vem do mestre do jogo
    var cands = PG.EVENTOS.filter(function (ev) { return elegivel(G, p, c, ev, ps); });
    for (var i = 0; i < n && cands.length; i++) {
      var pesos = cands.map(function (ev) {
        var w = ev.peso;
        if (ev.tema === 'economia' && c.eco.conf < 45) w *= 1.8;
        if (ev.tema === 'campanha' && ps.candidato) w *= 2;
        if (ev.tema === 'corrupcao' && p.risco > 0.2) w *= 1.5;
        return w * (0.6 + U.rand() * 0.8);
      });
      var tot = U.sum(pesos), r = U.rand() * tot, k = 0;
      for (; k < pesos.length - 1 && r > pesos[k]; k++) r -= pesos[k];
      novos.push(materializar(G, cands[k]));
      cands.splice(k, 1);
    }
    G.acontecimentos = novos.concat(G.acontecimentos || []).slice(0, 5);
  }

  function rolar(p, res) {
    var stat = { rep: p.rep, prest: p.prest, fama: p.fama, pop: p.pop, partido: p.partidoRel };
    var w = res.map(function (r) {
      var s = 0; for (var k in r.mods) s += r.mods[k] * ((stat[k] || 50) - 50) / 50;
      return r.peso * Math.exp(s) * Math.exp(U.gauss() * 0.35);
    });
    var tot = U.sum(w), x = U.rand() * tot;
    for (var i = 0; i < w.length; i++) { if (x <= w[i]) return { r: res[i], chance: w[i] / tot }; x -= w[i]; }
    return { r: res[res.length - 1], chance: w[w.length - 1] / tot };
  }

  function escolher(G, a, i) {
    var p = G.jogador, ev = U.byId(PG.EVENTOS, a.evId);
    if (!ev || a.resolvido) return { erro: 'Indisponível.' };
    var op = ev.opcoes[i], rr = rolar(p, op.res), r = rr.r, ctx = a.ctx || {};
    var ef = JSON.parse(JSON.stringify(r.ef || {}));
    ef.npc = ef.npc || {};
    if (ef.aliadoRel && ctx.aliadoId) ef.npc[ctx.aliadoId] = ef.aliadoRel;
    if (ef.rivalRel && ctx.rivalId) ef.npc[ctx.rivalId] = ef.rivalRel;
    delete ef.aliadoRel; delete ef.rivalRel;
    if (ef.noticia && ef.noticia.txt) ef.noticia.txt = preencher(ef.noticia.txt, ctx);
    if (typeof ef.vice === 'string') ef.vice = preencher(ef.vice, ctx);
    var efeitos = PG.mestre.aplicar(G, ef, a.titulo);
    if (r.seguir) G.evAgendados = (G.evAgendados || []).concat([{ id: r.seguir[0], t: G.t + r.seguir[1], ctx: ctx }]);
    var txt = preencher(r.txt, ctx);
    a.resolvido = true; a.resolvidoEm = G.t; a.escolha = a.opcoes[i].txt; a.resultado = txt; a.efeitos = efeitos;
    K().registro(G, p, a.titulo + ': ' + a.escolha + '. ' + txt);
    return { msg: txt + (efeitos ? ' → ' + efeitos : ''), resultado: txt, efeitos: efeitos, desdobramento: !!r.seguir };
  }

  return { mes: mes, escolher: escolher, papeis: papeis, materializar: materializar, rolar: rolar, contexto: contexto };
})();
