/* Leis escritas pelo jogador (ou pela IA para governos NPC). O motor procedural converte instrumento, intensidade,
   beneficiados e prejudicados em posição ideológica e efeitos; com IA, o texto livre é analisado de verdade. */
PG.leisCustom = (function () {
  var U = PG.util;

  var INSTR = {
    imposto_novo: { nome: 'Criar ou aumentar imposto', pos: { e: -40, s: 0, a: 10, g: 0 }, ef: { def: -0.35, pib: -0.08 } },
    imposto_corte: { nome: 'Cortar imposto', pos: { e: 45, s: 0, a: -5, g: 0 }, ef: { def: 0.4, pib: 0.1 } },
    gasto: { nome: 'Criar programa ou gasto público', pos: { e: -35, s: 0, a: 5, g: 0 }, ef: { def: 0.4, pib: 0.08 } },
    corte_gasto: { nome: 'Cortar gasto público', pos: { e: 45, s: 0, a: 5, g: 0 }, ef: { def: -0.4, pib: -0.1 } },
    regulacao: { nome: 'Regular ou proibir uma atividade econômica', pos: { e: -30, s: 0, a: 20, g: 0 }, ef: { pib: -0.05 } },
    desregulacao: { nome: 'Desregular / liberar mercado', pos: { e: 45, s: 0, a: -15, g: 10 }, ef: { pib: 0.1, gini: 0.15 } },
    direitos: { nome: 'Ampliar direitos civis ou liberdades', pos: { e: 0, s: -45, a: -30, g: 10 }, ef: {} },
    costumes: { nome: 'Restringir costumes / proteger valores tradicionais', pos: { e: 0, s: 50, a: 25, g: -10 }, ef: {} },
    penal: { nome: 'Endurecer penas ou poderes de polícia', pos: { e: 0, s: 35, a: 50, g: -5 }, ef: { def: 0.08 } },
    garantias: { nome: 'Ampliar garantias contra o Estado', pos: { e: 0, s: -20, a: -45, g: 5 }, ef: {} },
    institucional: { nome: 'Reforma institucional ou política', pos: { e: 0, s: 0, a: 10, g: 0 }, ef: {} },
    comercio_aberto: { nome: 'Abrir comércio / integrar ao mundo', pos: { e: 35, s: 0, a: -5, g: 55 }, ef: { pib: 0.12, inf: -0.1 } },
    protecao: { nome: 'Proteger indústria / soberania nacional', pos: { e: -15, s: 15, a: 15, g: -55 }, ef: { pib: -0.08, inf: 0.15 } }
  };

  function analisar(f) {
    var I = INSTR[f.instrumento] || INSTR.institucional, k = (+f.intensidade || 2) / 2;
    var pos = { e: I.pos.e * k, s: I.pos.s * k, a: I.pos.a * k, g: I.pos.g * k };
    var ganha = f.ganha || [], perde = f.perde || [];
    ganha.forEach(function (g) { var gr = U.byId(PG.GRUPOS, g); pos.e += gr.pos.e * 0.15; pos.s += gr.pos.s * 0.15; });
    perde.forEach(function (g) { var gr = U.byId(PG.GRUPOS, g); pos.e -= gr.pos.e * 0.15; pos.s -= gr.pos.s * 0.15; });
    for (var x in pos) pos[x] = Math.round(U.clamp(pos[x], -100, 100));
    var ef = {}; for (var e in I.ef) ef[e] = +(I.ef[e] * k).toFixed(2);
    var custo = +f.custo || 0; if (custo) ef.def = +((ef.def || 0) + custo).toFixed(2);
    if (ganha.indexOf('pobres') >= 0) ef.gini = +((ef.gini || 0) - 0.4 * k).toFixed(2);
    if (ganha.indexOf('merc') >= 0 || ganha.indexOf('empr') >= 0) ef.gini = +((ef.gini || 0) + 0.2 * k).toFixed(2);
    var gr = {}; ganha.forEach(function (g) { gr[g] = Math.round(10 * k); }); perde.forEach(function (g) { gr[g] = -Math.round(12 * k); });
    return { pos: pos, ef: ef, gr: gr };
  }

  function limpar(r) {
    var pos = r.pos || {}, ef = r.ef || {}, gr = r.gr || {};
    var lim = { pib: 1, inf: 2, des: 1.5, def: 4, gini: 3 }, o = { pos: {}, ef: {}, gr: {} };
    ['e', 's', 'a', 'g'].forEach(function (k) { o.pos[k] = Math.round(U.clamp(+pos[k] || 0, -100, 100)); });
    for (var k in lim) if (ef[k]) o.ef[k] = +U.clamp(+ef[k] || 0, -lim[k], lim[k]).toFixed(2);
    PG.GRUPOS.forEach(function (g) { if (gr[g.id]) o.gr[g.id] = Math.round(U.clamp(+gr[g.id] || 0, -30, 30)); });
    return o;
  }

  function registrar(G, pol) {
    G.leisCustom = G.leisCustom || {};
    G.leisCustom[pol.id] = pol;
    PG.eco.POL[pol.id] = pol;
  }
  function registrarTodas(G) { for (var id in (G.leisCustom || {})) PG.eco.POL[id] = G.leisCustom[id]; }
  function todas(G) { return PG.POLITICAS.concat(Object.keys(G.leisCustom || {}).map(function (k) { return G.leisCustom[k]; })); }

  // cria a lei a partir do formulário; devolve uma Promise com a política registrada
  function criar(G, f, autor) {
    var p = G.jogador, c = G.paises[p.pais];
    var base = analisar(f);
    var pol = { id: 'c' + U.uid('l'), custom: true, nome: String(f.titulo || 'Lei sem título').slice(0, 90), area: f.area || 'governo', pos: base.pos, ef: base.ef, gr: base.gr,
      desc: String(f.texto || '').slice(0, 1200), exemplo: 'Proposta original de ' + autor, iniciativa: f.executivo ? 'executivo' : null, pec: f.constitucional ? [c.id] : null, autor: autor, criada: G.t, instrumento: f.instrumento, analise: null };
    registrar(G, pol);
    if (!PG.ia.pronto()) return Promise.resolve(pol);
    var prompt = 'CONTEXTO: ' + PG.bast.contextoPais(G, c) + '\n\nUm parlamentar redigiu este projeto de lei.\nTÍTULO: ' + pol.nome + '\nTEXTO: ' + (f.texto || '(sem texto)') + '\nINSTRUMENTO declarado: ' + INSTR[f.instrumento].nome + ', intensidade ' + f.intensidade + '/3, custo fiscal declarado ' + (f.custo || 0) + '% do PIB.' +
      '\nBeneficiados declarados: ' + (f.ganha || []).join(', ') + '. Prejudicados: ' + (f.perde || []).join(', ') +
      '\n\nAnalise como um consultor legislativo e um economista do país fariam: efeitos realistas de longo prazo, posição ideológica, reação dos grupos e se exige emenda constitucional em ' + c.def.nome + '. Não exagere efeitos de leis pequenas.' +
      '\nGRUPOS: ' + PG.GRUPOS.map(function (g) { return g.id + '=' + g.nome; }).join('; ') +
      '\nEixos de posição (−100 a 100): e (estatização→mercado), s (progressista→conservador), a (liberdades→autoridade), g (soberanismo→globalismo).' +
      '\nJSON: {"nome_curto":"até 8 palavras","resumo":"1 frase","pos":{"e":0,"s":0,"a":0,"g":0},"ef":{"pib":0,"inf":0,"des":0,"def":0,"gini":0},"gr":{"id_grupo":-30 a 30},"area":"uma de: ' + Object.keys(PG.AREAS).join(', ') + '","pec":true/false,"iniciativa_executivo":true/false,"comparavel":"lei real parecida, com país e ano, ou null","parecer":"2 a 3 frases de análise técnica e política","risco_constitucional":0 a 1}' +
      '\nUnidades de ef: pontos percentuais anuais (pib, inf, des), % do PIB (def, positivo = mais déficit), pontos de Gini.';
    return PG.ia.json(prompt).then(function (r) {
      var l = limpar(r);
      pol.pos = l.pos; pol.ef = l.ef; pol.gr = l.gr;
      if (r.area && PG.AREAS[r.area]) pol.area = r.area;
      if (r.pec) pol.pec = [c.id];
      if (r.iniciativa_executivo) pol.iniciativa = 'executivo';
      if (r.comparavel) pol.exemplo = 'Proposta original de ' + autor + '. Parecida com: ' + String(r.comparavel).slice(0, 160);
      pol.analise = { resumo: String(r.resumo || '').slice(0, 300), parecer: String(r.parecer || '').slice(0, 800), risco: U.clamp(+r.risco_constitucional || 0, 0, 1), nomeCurto: String(r.nome_curto || '').slice(0, 80) };
      if (pol.analise.resumo) pol.desc = pol.analise.resumo + (pol.desc ? ' — ' + pol.desc : '');
      registrar(G, pol);
      return pol;
    }, function () { return pol; });
  }

  // IA inventa uma lei que o governo NPC proporia agora
  function leiDoGoverno(G, c) {
    if (!PG.ia.pronto() || !PG.ia.cfg.leisNPC) return Promise.resolve(null);
    var lid = PG.mundo.partidoChefe(c);
    var ideo = U.byId(PG.IDEOLOGIAS, lid.ideo);
    var vigentes = Object.keys(c.leis).map(function (id) { return PG.eco.POL[id] ? PG.eco.POL[id].nome : id; }).join('; ');
    var prompt = 'CONTEXTO: ' + PG.bast.contextoPais(G, c) + '\nO governo é liderado pelo ' + lid.nome + ' (' + ideo.nome + ').\nLeis já em vigor: ' + vigentes +
      '\n\nInvente UM projeto de lei novo e específico que esse governo plausivelmente enviaria agora, dada a situação (economia, aprovação, crises). Deve ser algo concreto, com nome de lei verossímil no país, diferente das leis em vigor.' +
      '\nGRUPOS: ' + PG.GRUPOS.map(function (g) { return g.id; }).join(', ') +
      '\nJSON: {"nome":"até 10 palavras","texto":"2 frases explicando o que muda","area":"uma de: ' + Object.keys(PG.AREAS).join(', ') + '","pos":{"e":0,"s":0,"a":0,"g":0},"ef":{"pib":0,"inf":0,"des":0,"def":0,"gini":0},"gr":{"grupo":-30 a 30},"pec":false,"comparavel":"lei real parecida ou null"}';
    return PG.ia.json(prompt).then(function (r) {
      var l = limpar(r);
      var pol = { id: 'c' + U.uid('l'), custom: true, nome: String(r.nome || 'Projeto do governo').slice(0, 90), area: PG.AREAS[r.area] ? r.area : 'governo', pos: l.pos, ef: l.ef, gr: l.gr,
        desc: String(r.texto || '').slice(0, 600), exemplo: 'Proposta do governo ' + c.gov.chefe + (r.comparavel ? '. Parecida com: ' + String(r.comparavel).slice(0, 140) : ''), pec: r.pec ? [c.id] : null, autor: c.gov.chefe, criada: G.t, ia: true };
      registrar(G, pol);
      var b = PG.leg.criar(G, c, pol.id, false, { tipo: 'governo', nome: 'Governo', partido: lid.id });
      PG.mundo.noticia(G, c.id, 'Governo envia ao Parlamento o projeto "' + pol.nome + '": ' + pol.desc, 'leg');
      if (PG.ui) PG.ui.render();
      return b;
    }, function () { return null; });
  }

  return { INSTR: INSTR, analisar: analisar, criar: criar, registrar: registrar, registrarTodas: registrarTodas, todas: todas, leiDoGoverno: leiDoGoverno };
})();
