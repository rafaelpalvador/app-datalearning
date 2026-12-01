/* Estado do mundo: criação, governos, reações, notícias, eventos e organizações. */
PG.mundo = (function () {
  var U = PG.util;
  var DEF = {}; PG.PAISES.forEach(function (d) { DEF[d.id] = d; });
  var DEFF = {}; PG.PAISES_FUNDO.forEach(function (d) { DEFF[d.id] = d; });
  var IDEO = {}; PG.IDEOLOGIAS.forEach(function (i) { IDEO[i.id] = i; });

  function anexar(c) {
    Object.defineProperty(c, 'def', { value: c.detalhado ? DEF[c.id] : DEFF[c.id], enumerable: false, writable: true, configurable: true });
  }
  function anexarTodos(G) { for (var k in G.paises) anexar(G.paises[k]); for (var f in G.fundo) anexar(G.fundo[f]); }

  function todos(G) { return Object.keys(G.paises).map(function (k) { return G.paises[k]; }).concat(Object.keys(G.fundo).map(function (k) { return G.fundo[k]; })); }
  function pais(G, id) { return G.paises[id] || G.fundo[id] || null; }

  function criar(seed) {
    var G = PG.G = { v: 1, rng: seed >>> 0, seq: 0, t: 0, paises: {}, fundo: {}, noticias: [], global: { choques: [], bce: 2.0, cresMundo: 3.1, tensao: 55, petroleo: 75 }, tend: {} };
    PG.IDEOLOGIAS.forEach(function (i) { G.tend[i.id] = 0; });
    PG.PAISES.forEach(function (d) {
      var c = { id: d.id, detalhado: true, ue: d.ue, euro: d.euro, otan: d.otan, p5: d.p5, projetos: [], leis: {}, iniciais: {}, iniciaisList: d.leis.slice(), revogadas: {}, rel: {}, figuras: [], humor: {} };
      anexar(c);
      PG.eco.iniciaEco(c, d);
      c.partidos = d.partidos.map(function (p) {
        return { id: p.id, sigla: p.sigla, nome: p.nome, ideo: p.ideo, cor: p.cor, pos: { e: p.pos.e, s: p.pos.s, a: p.pos.a, g: p.pos.g }, cad: p.cad, sen: p.sen, grupoUE: p.grupoUE || null,
          voto: p.cad / d.camara.total * 100, voto0: p.cad / d.camara.total * 100, lider: U.nome(d.lang) };
      });
      d.leis.forEach(function (id) { c.leis[id] = { desde: -24, autor: 'legislação vigente' }; c.iniciais[id] = true; });
      c.bcAutonomo = !!c.leis.bc_autonomo || !!d.euro;
      c.eleicoes = {};
      for (var key in d.cal) c.eleicoes[key] = d.cal[key].t;
      PG.GRUPOS.forEach(function (g) { c.humor[g.id] = 50; });
      G.paises[d.id] = c;
    });
    PG.PAISES_FUNDO.forEach(function (d) {
      var c = { id: d.id, detalhado: false, nome: d.nome, ue: !!d.ue, euro: !!d.euro, otan: !!d.otan, p5: !!d.p5, guerra: !!d.guerra, extra: {}, rel: {} };
      anexar(c);
      PG.eco.iniciaEco(c, d);
      c.bcAutonomo = d.regime === 'democracia';
      var p0 = d.partidos.slice().sort(function (a, b) { return b.forca - a.forca; })[0];
      c.gov = { partido: p0.sigla, ideo: p0.ideo, chefe: U.nome(d.lang), desde: -U.rint(6, 40) };
      c.aprov = d.regime === 'autoritario' ? 70 : U.rint(35, 50);
      c.proxEleicao = d.prox;
      G.fundo[d.id] = c;
    });
    governosIniciais(G);
    // relações bilaterais iniciais pela afinidade ideológica dos governos
    todos(G).forEach(function (a) { todos(G).forEach(function (b) { if (a !== b) a.rel[b.id] = Math.round(afinidade(G, a, b) * 40 + 20); }); });
    // União Europeia
    G.ue = { leis: {}, iniciais: {}, projetos: [], grupos: PG.GRUPOS_PE.map(function (g) {
      var b = IDEO[g.ideo].pos, d2 = g.d || {};
      return { id: g.id, sigla: g.sigla, nome: g.nome, cor: g.cor, cad: g.cad, ideo: g.ideo, pos: { e: b.e + (d2.e || 0), s: b.s + (d2.s || 0), a: b.a + (d2.a || 0), g: b.g + (d2.g || 0) } };
    }), comissaoPres: U.nome('de'), comissaoIdeo: 'democraciacrista', comissaoAte: 34, conselhoPres: U.nome('ptpt'), conselhoAte: 4, pePres: U.nome('es'), peAte: 30, proxEleicao: 29, comissarios: {} };
    ['ue_cbam', 'ue_ia', 'ue_migracao', 'ue_salario', 'ue_defesa'].forEach(function (id) { G.ue.leis[id] = { desde: -24 }; G.ue.iniciais[id] = true; });
    // Organizações internacionais
    G.orgs = {};
    PG.ORGS.forEach(function (o) {
      var elegiveis = todos(G).filter(function (c) { return !o.bloqueio(c); });
      var origem = U.pick(elegiveis.length ? elegiveis : todos(G));
      G.orgs[o.id] = { titular: U.nome(origem.def.lang), pais: origem.id, ate: U.rint(4, o.mandato), jogador: false, candidatos: [] };
    });
    G.orgs.onu.ate = 0; // novo Secretário-Geral toma posse em 1º de janeiro de 2027
    for (var k in G.paises) { figurasIniciais(G, G.paises[k]); PG.bast.iniciar(G, G.paises[k]); PG.elenco.aplicar(G, G.paises[k]); }
    PG.elenco.orgsReais(G);
    PG.elenco.autoridades(G);
    // aquece a economia para criar histórico
    for (var i = 0; i < 6; i++) PG.eco.mes(G);
    return G;
  }

  function afinidade(G, a, b) {
    var pa = posGov(G, a), pb = posGov(G, b);
    var d = Math.abs(pa.e - pb.e) + Math.abs(pa.s - pb.s) * 0.8 + Math.abs(pa.g - pb.g) * 0.6;
    return 1 - d / 240;
  }
  function posGov(G, c) {
    if (c.detalhado) { var p = partidoChefe(c); return p ? p.pos : { e: 0, s: 0, a: 0, g: 0 }; }
    return IDEO[c.gov.ideo].pos;
  }

  function governosIniciais(G) {
    for (var id in G.paises) {
      var c = G.paises[id], d = c.def, ini = PG.GOVERNOS_INICIAIS[id];
      if (id === 'br') {
        // Cenário de outubro de 2026: a eleição é sorteada a cada novo jogo
        var esquerda = U.chance(0.5);
        ini = esquerda ? { coal: ['pt', 'psd', 'mdb', 'psb', 'pdt', 'psol', 'pcdob', 'pv', 'rede', 'avante', 'solid'] } : { coal: ['rep', 'pl', 'pp', 'uniao', 'psd', 'pode', 'novo', 'prd', 'mdb'] };
        c.cenarioId = esquerda ? 'cenarioPT' : 'cenarioDireita';
        c.cenario = esquerda ? 'Cenário simulado: em 2026, Lula (PT) foi reeleito.' : 'Cenário simulado: em 2026, Tarcísio de Freitas (Republicanos) venceu com o apoio do PL.';
        // Câmara eleita em 2026: pequeno ajuste a favor do bloco vencedor
        c.partidos.forEach(function (p) { if ((esquerda ? 'pt' : 'pl') === p.id) p.cad += 8; else if ((esquerda ? 'pl' : 'pt') === p.id) p.cad -= 8; });
      }
      if (id === 'us') {
        var demGanho = U.rint(4, 16);
        var rep = U.byId(c.partidos, 'rep'), dem = U.byId(c.partidos, 'dem');
        rep.cad -= demGanho; dem.cad += demGanho; var s = U.rint(-2, 1); rep.sen += s; dem.sen -= s;
        c.cenario = 'Nas eleições de meio de mandato de 2026, os democratas ' + (dem.cad >= 218 ? 'retomaram a Câmara' : 'avançaram, mas a Câmara segue republicana') + '.';
      }
      if (id === 'pt') c.cenario = 'O Presidente da República eleito em janeiro de 2026 é um personagem simulado.';
      var lider = U.byId(c.partidos, ini.coal[0]);
      c.gov = { coal: ini.coal.slice(), chefePartido: lider.id, chefe: lider.lider, desde: -U.rint(3, 20), chefeEstado: null, chefeEstadoPartido: ini.presidente || null, chefeEstadoIdeo: null };
      if (d.sistema === 'presidencial') { c.gov.chefeEstado = c.gov.chefe; c.gov.chefeEstadoPartido = lider.id; c.gov.desde = id === 'br' ? 0 : c.gov.desde; }
      else if (d.monarquia) c.gov.chefeEstado = 'Monarca';
      else {
        var peh = ini.presidente ? U.byId(c.partidos, ini.presidente) : null;
        c.gov.chefeEstado = U.nome(d.lang);
        c.gov.chefeEstadoIdeo = peh ? peh.ideo : U.pick(['democraciacrista', 'socialdemocracia', 'liberalsocial']);
      }
      c.aprov = { br: 50, pt: 42, us: 41, fr: 28, de: 34, es: 37, it: 43, uk: 26, ar: 44, mx: 66 }[id] || 40;
      c.gov.ministros = montaMinisterio(G, c);
    }
  }

  function montaMinisterio(G, c) {
    var areas = Object.keys(PG.AREAS);
    var coal = c.gov.coal.map(function (id) { return U.byId(c.partidos, id); }).filter(Boolean);
    if (!coal.length) { var pc = U.byId(c.partidos, c.gov.chefePartido) || c.partidos.slice().sort(function (a, b) { return b.cad - a.cad; })[0]; coal = [pc]; c.gov.coal = [pc.id]; }
    var tot = U.sum(coal, function (p) { return p.cad; }) || 1;
    var lista = [];
    areas.forEach(function (a, i) {
      // partidos maiores ficam com mais pastas; o partido do chefe fica com Fazenda e Exterior
      var p = (a === 'fazenda' || a === 'exterior' || i % 3 === 0) ? coal[0] : pesado(coal, tot);
      lista.push({ area: a, nome: U.nome(c.def.lang), partido: p.id, jogador: false });
    });
    return lista;
  }
  function pesado(coal, tot) {
    var r = U.rand() * tot;
    for (var i = 0; i < coal.length; i++) { r -= coal[i].cad; if (r <= 0) return coal[i]; }
    return coal[0];
  }

  function figurasIniciais(G, c) {
    var cargos = ['Líder da oposição', 'Líder do governo', 'Senador(a) influente', 'Governador(a) popular', 'Prefeito(a) da capital', 'Deputado(a) em ascensão', 'Ex-ministro(a)'];
    c.figuras = cargos.map(function (cg, i) {
      var p = i === 0 ? oposicaoPrincipal(c) : i === 1 ? partidoChefe(c) : U.pick(c.partidos.slice(0, 6));
      return { nome: U.nome(c.def.lang), partido: p.id, papel: cg, prest: U.rint(35, 75), pop: U.rint(30, 60) };
    });
  }

  function ehReal(c, nome) { return !!nome && ((c.politicos || []).some(function (n) { return n.real && n.nome === nome; }) || (PG.POLITICOS_REAIS[c.id] || []).some(function (x) { return x[0] === nome; })); }
  function partidoChefe(c) {
    if (!c.detalhado || !c.gov) return null;
    return U.byId(c.partidos, c.gov.chefePartido);
  }
  function oposicaoPrincipal(c) {
    var ops = c.partidos.filter(function (p) { return c.gov.coal.indexOf(p.id) < 0; }).sort(function (a, b) { return b.cad - a.cad; });
    return ops[0] || c.partidos[0];
  }
  function cadeirasCoal(c) { return U.sum(c.gov.coal.map(function (id) { return U.byId(c.partidos, id); }).filter(Boolean), function (p) { return p.cad; }); }

  function noticia(G, paisId, txt, tipo, opts) {
    var n = { t: G.t, pais: paisId, txt: txt, tipo: tipo || 'geral' };
    if (opts) { if (opts.peso) n.peso = opts.peso; if (opts.valencia != null) n.valencia = opts.valencia; }
    G.noticias.unshift(n);
    if (G.noticias.length > 400) G.noticias.length = 400;
    if (PG.imprensa && !(opts && opts.semImprensa)) PG.imprensa.deNoticia(G, n);
  }

  // Reação da sociedade a uma nova lei
  function reacaoLei(G, c, bill) {
    var pol = PG.leg.polDe(bill);
    var ap = PG.eco.apoioPublico(pol, bill.revogar);
    var reac = PG.GRUPOS.map(function (g) { return { g: g, r: PG.eco.reacaoGrupo(pol, g, bill.revogar) }; }).sort(function (a, b) { return a.r - b.r; });
    reac.forEach(function (x) { c.humor[x.g.id] = U.clamp(c.humor[x.g.id] + x.r * 0.4, 0, 100); });
    var autorGov = bill.autor.tipo === 'governo' || bill.autor.governo || bill.mp;
    if (autorGov) c.aprovExtra = (c.aprovExtra || 0) + (ap - 50) / 8;
    if (pol.ef && pol.ef.def) c.confExtra = (c.confExtra || 0) - pol.ef.def * (bill.revogar ? -6 : 6);
    if (reac[0].r < -12) noticia(G, c.id, U.esc(cap(reac[0].g.voz)) + ' anunciam protestos contra "' + PG.leg.nomeProjeto(bill) + '".', 'reacao');
    var top = reac[reac.length - 1];
    if (top.r > 12) noticia(G, c.id, cap(top.g.voz) + ' comemoram "' + PG.leg.nomeProjeto(bill) + '".', 'reacao');
    // repercussão internacional
    if (['desmatamento', 'tarifas', 'nacionalizacao', 'estabilizacao', 'renda_basica', 'aborto', 'casamento'].indexOf(bill.pol) >= 0) {
      noticia(G, c.id, 'Imprensa internacional repercute a decisão de ' + c.def.nome + ' sobre ' + pol.nome.toLowerCase() + '.', 'mundo');
      if (bill.pol === 'desmatamento') todos(G).forEach(function (o) { if (o.ue) o.rel[c.id] = U.clamp((o.rel[c.id] || 0) + (bill.revogar ? -10 : 8), -100, 100); });
      if (bill.pol === 'nacionalizacao' && !bill.revogar) { c.confExtra = (c.confExtra || 0) - 12; todos(G).forEach(function (o) { if (o.id === 'us') o.rel[c.id] -= 12; }); }
    }
    if (PG.carreira) PG.carreira.reacaoJogadorLei(G, c, bill);
  }
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }

  function reacaoLeiUE(G, bill) {
    var pol = PG.eco.POLUE[bill.pol];
    membrosDetalhadosUE(G).forEach(function (c) {
      PG.GRUPOS.forEach(function (g) { c.humor[g.id] = U.clamp(c.humor[g.id] + PG.eco.reacaoGrupo(pol, g, bill.revogar) * 0.2, 0, 100); });
    });
    if (pol.externo) for (var k in pol.externo) { var c2 = pais(G, k); if (c2) { c2.extra = c2.extra || {}; c2.extra.pib = (c2.extra.pib || 0) + pol.externo[k]; noticia(G, k, 'Acordo com a União Europeia entra em vigor e abre mercado para exportações de ' + c2.def.nome + '.', 'mundo'); } }
    if (PG.carreira) PG.carreira.reacaoJogadorLeiUE(G, bill);
  }

  function revisaoJudicial(G, c, bill) {
    if (PG.jud) { PG.jud.aposLei(G, c, bill); return; }
    var pol = PG.leg.polDe(bill);
    var controverso = bill.apoioPublico < 42 || (pol.pos.a || 0) > 40 || (bill.pec === false && pol.pec && pol.pec.indexOf(c.id) >= 0);
    if (controverso && !bill.revogar && U.chance(0.08)) {
      delete c.leis[bill.pol];
      bill.estado = 'derrubada_corte';
      noticia(G, c.id, c.def.corte + ' declara inconstitucional "' + pol.nome + '" após ação de partidos da oposição.', 'leg');
    }
  }

  function guerraComercial(G, c) {
    G.global.choques.push({ nome: 'Guerra comercial', pib: -0.4, inf: 0.6, ate: G.t + 12 });
    noticia(G, c.id, 'Parceiros comerciais anunciam retaliação às tarifas de ' + c.def.nome + '. FMI alerta para desaceleração global.', 'mundo');
    todos(G).forEach(function (o) { if (o !== c) o.rel[c.id] = U.clamp((o.rel[c.id] || 0) - 10, -100, 100); });
  }

  function membrosDetalhadosUE(G) { return Object.keys(G.paises).map(function (k) { return G.paises[k]; }).filter(function (c) { return c.ue; }); }
  function membrosUE(G) {
    var j = G.jogador, lista = [];
    todos(G).forEach(function (c) {
      if (!c.ue) return;
      var m = { id: c.id, nome: c.def.nome, pop: c.def.pop, pos: posGov(G, c) };
      if (c.detalhado && j && j.pais === c.id && PG.carreira.ehChefeGoverno(j, c)) { m.jogador = true; m.votoJogador = null; }
      lista.push(m);
    });
    var popSim = U.sum(lista, function (m) { return m.pop; });
    lista.push({ id: 'resto', nome: 'Demais 20 Estados-membros', bloco: true, estados: 27 - lista.length, pop: 449 - popSim, pos: IDEO.democraciacrista.pos });
    return lista;
  }

  // Formação de governo em sistemas parlamentares (e semipresidencial português)
  function formaGoverno(G, c, motivo) {
    var maj = Math.floor(c.def.camara.total / 2) + 1;
    var ord = c.partidos.slice().sort(function (a, b) { return b.cad - a.cad; });
    var cordao = { afd: true, rn: c.id === 'fr' };
    var formador = ord[0];
    if (cordao[formador.id]) formador = ord[1];
    var coal = [formador];
    var soma = formador.cad;
    var cands = c.partidos.filter(function (p) { return p !== formador && !cordao[p.id]; })
      .map(function (p) { return { p: p, d: Math.abs(p.pos.e - formador.pos.e) + Math.abs(p.pos.s - formador.pos.s) * 0.7 + Math.abs(p.pos.g - formador.pos.g) * 0.6 }; })
      .sort(function (a, b) { return a.d - b.d; });
    for (var i = 0; i < cands.length && soma < maj; i++) {
      if (cands[i].d > 170) break;
      if (c.id === 'pt' && cands[i].p.id === 'chega' && formador.id === 'psd') continue; // "não é não"
      coal.push(cands[i].p); soma += cands[i].p.cad;
    }
    var anterior = c.gov ? c.gov.chefePartido : null;
    var jog = G.jogador;
    var chefe = formador.lider;
    c.gov.coal = coal.map(function (p) { return p.id; });
    c.gov.chefePartido = formador.id;
    c.gov.desde = G.t;
    c.gov.minoria = soma < maj;
    var jogadorChefe = jog && jog.pais === c.id && jog.partido === formador.id && jog.lider && PG.carreira.podeSerChefeGov(jog, c);
    if (jogadorChefe) {
      chefe = jog.nome;
      PG.carreira.assumeChefeGov(G, jog, c);
    } else if (jog && PG.carreira.ehChefeGoverno(jog, c)) {
      PG.carreira.perdeChefeGov(G, jog, c, motivo || 'Novo governo formado.');
    }
    c.gov.chefe = chefe;
    c.gov.ministros = montaMinisterio(G, c);
    if (jog) PG.carreira.revisaFuncoes(G, jog, c);
    noticia(G, c.id, (motivo ? motivo + ' ' : '') + chefe + ' (' + formador.sigla + ') forma governo com ' + coal.map(function (p) { return p.sigla; }).join(', ') + (c.gov.minoria ? ' — governo minoritário (' + soma + ' de ' + c.def.camara.total + ' cadeiras).' : ' — maioria de ' + soma + ' cadeiras.'), 'governo');
    if (anterior && anterior !== formador.id) c.aprov = 48;
    if (PG.coalizao) PG.coalizao.criar(G, c);
  }

  // Coalizão de apoio ao presidente (presidencialismo de coalizão)
  function coalizaoPresidencial(G, c, partidoId) {
    var pres = U.byId(c.partidos, partidoId);
    var maj = Math.floor(c.def.camara.total / 2) + 1;
    var coal = [pres], soma = pres.cad;
    var cands = c.partidos.filter(function (p) { return p !== pres; }).map(function (p) {
      var d = Math.abs(p.pos.e - pres.pos.e) + Math.abs(p.pos.s - pres.pos.s) * 0.6;
      if (p.ideo === 'centrao') d *= 0.35;
      return { p: p, d: d };
    }).sort(function (a, b) { return a.d - b.d; });
    for (var i = 0; i < cands.length && soma < maj * 1.08; i++) { if (cands[i].d > 120) break; coal.push(cands[i].p); soma += cands[i].p.cad; }
    c.gov.coal = coal.map(function (p) { return p.id; });
    c.gov.minoria = soma < maj;
    c.gov.ministros = montaMinisterio(G, c);
    if (PG.coalizao && G.t > 0) PG.coalizao.criar(G, c);
  }

  function estabilidade(G, c) {
    if (c.def.sistema === 'presidencial') return;
    var maj = Math.floor(c.def.camara.total / 2) + 1;
    var soma = cadeirasCoal(c);
    var jog = G.jogador;
    var risco = (c.aprov < 25 ? 0.025 : 0.004) * (soma < maj ? 2.2 : 0.6);
    if (c.def.leg.censuraConstrutiva) risco *= 0.3;
    if (jog && PG.carreira.ehChefeGoverno(jog, c)) risco *= (jog.prest > 70 ? 0.6 : 1);
    if (G.t - c.gov.desde < 6) risco = 0;
    if (U.chance(risco)) {
      noticia(G, c.id, 'Moção de censura aprovada: o governo de ' + c.gov.chefe + ' cai.', 'governo');
      if (['pt', 'uk', 'es', 'it'].indexOf(c.id) >= 0 && U.chance(0.55)) {
        c.eleicoes.legislativa = G.t + 2;
        noticia(G, c.id, 'Parlamento dissolvido. Eleições antecipadas marcadas para ' + U.dataLonga(G.t + 2) + '.', 'governo');
        if (jog && PG.carreira.ehChefeGoverno(jog, c)) jog.prest -= 6;
      } else {
        // outro partido do bloco tenta formar governo
        formaGoverno(G, c, 'Após a queda do governo,');
      }
    }
  }

  // Mundo em segundo plano
  function mesFundo(G, c) {
    var d = c.def;
    if (d.regime !== 'autoritario' && c.proxEleicao === G.t && d.ciclo) {
      var opcoes = d.partidos.map(function (p) { return { p: p, s: p.forca * (p.sigla === c.gov.partido ? (0.75 + c.aprov / 100) : 1.05) * Math.exp(U.gauss() * 0.25 + (G.tend[p.ideo] || 0)) }; })
        .sort(function (a, b) { return b.s - a.s; });
      var venc = opcoes[0].p;
      var muda = venc.sigla !== c.gov.partido;
      c.gov = { partido: venc.sigla, ideo: venc.ideo, chefe: muda ? U.nome(d.lang) : c.gov.chefe, desde: muda ? G.t : c.gov.desde };
      if (muda) c.aprov = 52;
      c.proxEleicao = G.t + d.ciclo;
      noticia(G, c.id, 'Eleições em ' + d.nome + ': ' + venc.nome + ' (' + venc.sigla + ') ' + (muda ? 'chega ao poder. ' + c.gov.chefe + ' será ' + d.cargo.toLowerCase() + '.' : 'se mantém no poder.'), 'eleicao');
    } else if (d.regime === 'autoritario' && d.ciclo && c.proxEleicao === G.t) {
      c.proxEleicao = G.t + d.ciclo;
      noticia(G, c.id, d.nome + ' realiza votação sem competição real; o governo de ' + c.gov.chefe + ' é mantido. Observadores internacionais criticam.', 'eleicao');
    }
    if (U.chance(0.012)) {
      var ev = U.pick(['escândalo de corrupção atinge o governo', 'protestos de massa tomam as ruas da capital', 'governo anuncia pacote de estímulo', 'banco central surpreende com mudança de juros']);
      noticia(G, c.id, d.nome + ': ' + ev + '.', 'mundo');
      if (ev.indexOf('escândalo') >= 0) c.aprov -= 8;
      if (ev.indexOf('estímulo') >= 0) { c.extra.pib = (c.extra.pib || 0) + 0.2; c.extra.def = (c.extra.def || 0) + 0.5; }
      if (ev.indexOf('protestos') >= 0) c.aprov -= 4;
    }
    if (c.extra.pib) c.extra.pib *= 0.97;
    if (c.extra.def) c.extra.def *= 0.97;
  }

  function eventosGlobais(G) {
    PG.EVENTOS_MUNDO.forEach(function (ev) {
      if (G.global.choques.some(function (ch) { return ch.id === ev.id; })) return;
      if (!U.chance(ev.prob)) return;
      var ch = { id: ev.id, nome: ev.nome, pib: ev.pib, inf: ev.inf, conf: ev.conf || 0, des: ev.des || 0, exportadores: ev.exportadores, ate: G.t + ev.dur };
      G.global.choques.push(ch);
      noticia(G, 'mundo', ev.nome + ': ' + ev.txt, 'crise');
      if (ev.id === 'pandemia') G.global.pandemia = G.t + ev.dur;
    });
    // tensões geopolíticas
    G.global.tensao = U.clamp(G.global.tensao + U.gauss() * 1.5, 5, 100);
    if (G.global.tensao > 85 && U.chance(0.05)) {
      noticia(G, 'mundo', 'Escalada militar na fronteira leste da Europa. Aliados da OTAN convocam reunião de emergência.', 'crise');
      G.global.choques.push({ id: 'conflito', nome: 'Escalada militar', pib: -0.3, inf: 0.6, conf: -6, ate: G.t + 6 });
      G.global.tensao -= 15;
    }
    // ondas ideológicas (zeitgeist) se movem devagar
    for (var k in G.tend) G.tend[k] = U.clamp(G.tend[k] * 0.98 + U.gauss() * 0.02, -0.35, 0.35);
    if (G.global.choques.some(function (c) { return c.id === 'crise_fin'; })) { G.tend.nacionalpopulismo += 0.01; G.tend.populismoesquerda += 0.01; }
  }

  function orgsMes(G) {
    PG.ORGS.forEach(function (o) {
      var st = G.orgs[o.id];
      if (st.ate > G.t) return;
      if (st.jogador) { PG.carreira.fimMandatoOrg(G, o, st); }
      var cand = st.candidatoJogador;
      st.candidatoJogador = false;
      if (cand && PG.carreira.ganhaOrg(G, o)) return;
      var elegiveis = todos(G).filter(function (c) { return !o.bloqueio(c); });
      var origem = U.pick(elegiveis);
      st.titular = U.nome(origem.def.lang); st.pais = origem.id; st.ate = G.t + o.mandato; st.jogador = false;
      noticia(G, 'mundo', st.titular + ' (' + origem.def.nome + ') assume como ' + o.cargo + '.', 'mundo');
    });
    var ue = G.ue;
    if (ue.comissaoAte <= G.t) {
      if (!PG.carreira.tem(G.jogador, 'pres_comissao')) {
        var maior = ue.grupos.slice().sort(function (a, b) { return b.cad - a.cad; })[0];
        if (!PG.carreira.ganhaUE(G, 'pres_comissao')) {
          ue.comissaoPres = U.nome(U.pick(['de', 'fr', 'it', 'es', 'nl', 'pl'])); ue.comissaoIdeo = maior.ideo;
          noticia(G, 'ue', 'Parlamento Europeu aprova ' + ue.comissaoPres + ' (' + maior.sigla + ') como presidente da Comissão Europeia.', 'governo');
        }
      } else PG.carreira.fimMandatoUE(G, 'pres_comissao');
      ue.comissaoAte = G.t + 60;
      PG.carreira.novaComissao(G);
    }
    if (ue.conselhoAte <= G.t) {
      if (PG.carreira.tem(G.jogador, 'pres_conselho')) PG.carreira.fimMandatoUE(G, 'pres_conselho');
      if (!PG.carreira.ganhaUE(G, 'pres_conselho')) { ue.conselhoPres = U.nome(U.pick(['ptpt', 'nl', 'pl', 'it', 'es'])); noticia(G, 'ue', ue.conselhoPres + ' é eleito(a) presidente do Conselho Europeu.', 'governo'); }
      ue.conselhoAte = G.t + 30;
    }
    if (ue.peAte <= G.t) {
      if (PG.carreira.tem(G.jogador, 'pres_pe')) PG.carreira.fimMandatoUE(G, 'pres_pe');
      if (!PG.carreira.ganhaUE(G, 'pres_pe')) { ue.pePres = U.nome(U.pick(['es', 'it', 'de', 'fr', 'pl'])); noticia(G, 'ue', ue.pePres + ' é eleito(a) presidente do Parlamento Europeu.', 'governo'); }
      ue.peAte = G.t + 30;
    }
  }

  function npcVidas(G, c) {
    // políticos NPC sobem, caem e brigam
    if (U.chance(0.05)) {
      var f = U.pick(c.figuras);
      var p = U.byId(c.partidos, f.partido);
      var r = U.rand();
      if (r < 0.3) { f.prest = U.clamp(f.prest + 8, 0, 100); noticia(G, c.id, f.nome + ' (' + p.sigla + '), ' + f.papel.toLowerCase() + ', ganha destaque nacional após discurso no Parlamento.', 'npc'); }
      else if (r < 0.5) { f.prest -= 12; f.pop -= 10; noticia(G, c.id, 'Polícia faz busca e apreensão em endereços de ' + f.nome + ' (' + p.sigla + '). Ele(a) nega irregularidades.', 'npc'); }
      else if (r < 0.7 && G.jogador && G.jogador.pais === c.id && G.jogador.fama > 25) {
        noticia(G, c.id, f.nome + ' (' + p.sigla + ') critica duramente ' + G.jogador.nome + ' em entrevista.', 'npc');
        if (p.id !== G.jogador.partido) G.jogador.fama += 1;
      } else if (r < 0.85) {
        // troca de liderança partidária
        var pp = U.pick(c.partidos.slice(0, 8));
        if (!(G.jogador && G.jogador.pais === c.id && G.jogador.partido === pp.id && G.jogador.lider)) {
          pp.lider = U.nome(c.def.lang);
          noticia(G, c.id, pp.sigla + ' elege nova liderança: ' + pp.lider + '.', 'npc');
          if (c.gov.chefePartido === pp.id && c.def.sistema !== 'presidencial' && U.chance(0.4)) {
            c.gov.chefe = pp.lider; c.gov.desde = G.t;
            noticia(G, c.id, pp.lider + ' assume como ' + c.def.chefeGov.toLowerCase() + ' sem eleição geral, após troca no comando do partido.', 'governo');
          }
        }
      } else { f.pop += 6; noticia(G, c.id, 'Pesquisa mostra ' + f.nome + ' (' + p.sigla + ') entre os nomes mais lembrados para ' + (U.ano(G.t) + 2) + '.', 'npc'); }
    }
    // escândalo no governo
    if (U.chance(0.012)) {
      c.aprovExtra = (c.aprovExtra || 0) - 8;
      var fict = (c.gov.ministros || []).filter(function (m) { return !m.real && !m.jogador && !ehReal(c, m.nome); });
      if (!fict.length) return;
      var mm = U.pick(fict), novo = U.nome(c.def.lang);
      noticia(G, c.id, 'Escândalo: ' + mm.nome + ', ministro(a) de ' + PG.AREAS[mm.area] + ', é acusado(a) de desvio de verbas e pede demissão. ' + novo + ' assume.', 'governo');
      mm.nome = novo;
      if (c.def.sistema === 'presidencial' && c.aprov < 20 && U.chance(0.3)) c.pedidoImpeachment = true;
    }
    // impeachment de presidente NPC
    if (c.pedidoImpeachment && c.def.sistema === 'presidencial' && !PG.carreira.ehChefeGoverno(G.jogador, c) && c.aprov < 16 && U.chance(0.04)) {
      var vice = c.gov.vice || U.nome(c.def.lang); c.gov.vice = null;
      noticia(G, c.id, 'Impeachment: o Senado condena ' + c.gov.chefe + ', que perde o cargo. ' + vice + ' (vice) assume.', 'governo');
      c.gov.chefe = vice; c.gov.chefeEstado = vice; c.gov.desde = G.t; c.aprov = 40; c.pedidoImpeachment = false;
    }
  }

  function mes(G) {
    PG.eco.mes(G);
    eventosGlobais(G);
    for (var k in G.paises) {
      var c = G.paises[k];
      PG.leg.mes(G, c);
      PG.leg.propostasNPC(G, c);
      if (c.pressaoBC && c.pressaoBC <= G.t) c.pressaoBC = false;
      estabilidade(G, c);
      npcVidas(G, c);
      PG.eleicoes.checa(G, c);
    }
    for (var f in G.fundo) mesFundo(G, G.fundo[f]);
    PG.leg.mesUE(G);
    if (G.ue.proxEleicao === G.t) PG.eleicoes.europeias(G);
    orgsMes(G);
  }

  return { ehReal: ehReal, criar: criar, anexarTodos: anexarTodos, todos: todos, pais: pais, partidoChefe: partidoChefe, oposicaoPrincipal: oposicaoPrincipal, cadeirasCoal: cadeirasCoal,
    noticia: noticia, reacaoLei: reacaoLei, reacaoLeiUE: reacaoLeiUE, revisaoJudicial: revisaoJudicial, guerraComercial: guerraComercial,
    membrosUE: membrosUE, formaGoverno: formaGoverno, coalizaoPresidencial: coalizaoPresidencial, montaMinisterio: montaMinisterio, afinidade: afinidade, posGov: posGov, mes: mes, IDEO: IDEO };
})();
