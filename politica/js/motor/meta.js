/* Camada de jogo: cenários, dificuldade, conquistas, dicas para quem começa, relatório anual e a memória viva
   que a IA usa para lembrar o que você fez anos atrás. */
PG.meta = (function () {
  var U = PG.util;
  function K() { return PG.carreira; }

  // ===================== dificuldade =====================
  var DIFICULDADES = [
    { id: 'facil', nome: 'Aprendiz', txt: 'Eleitores mais generosos, mais capital político e aliados mais fiéis.', voto: 6, capital: 1.5, traicao: 0.6, mercado: 0.7 },
    { id: 'normal', nome: 'Realista', txt: 'O equilíbrio pensado para o jogo.', voto: 0, capital: 1, traicao: 1, mercado: 1 },
    { id: 'dificil', nome: 'Raposa velha', txt: 'Mercado nervoso, aliados traiçoeiros, eleitor desconfiado e capital escasso.', voto: -6, capital: 0.7, traicao: 1.5, mercado: 1.4 }
  ];
  function dif(G) { return U.byId(DIFICULDADES, (G && G.dificuldade) || 'normal') || DIFICULDADES[1]; }

  // ===================== cenários =====================
  // começam em janeiro de 2027, inspirados em momentos reais da história
  var CENARIOS = [
    { id: 'atual', nome: 'Mundo de hoje', txt: 'Situação de 2025–2026, com os governos e números reais.' },
    { id: 'divida', nome: 'Crise da dívida', txt: 'Como a Europa do Sul em 2011: juros disparando, mercado em pânico e um governo sem saída fácil.' },
    { id: 'impeachment', nome: 'Governo à beira do abismo', txt: 'Como o Brasil de 2015–2016: recessão, aprovação de um dígito e pedido de impeachment na mesa.' },
    { id: 'pandemia', nome: 'A pandemia começa', txt: 'Como março de 2020: um vírus desconhecido chega no primeiro mês.' },
    { id: 'polarizacao', nome: 'País rachado ao meio', txt: 'Como 2022: grupos mobilizados e radicalizados, eleição apertada e rua cheia.' },
    { id: 'bonanca', nome: 'Bonança', txt: 'Como o boom das commodities de 2007: crescimento forte, emprego em alta e governo popular.' },
    { id: 'hiper', nome: 'Inflação descontrolada', txt: 'Como os anos 1980 na América Latina: preços sobem toda semana e a moeda derrete.' }
  ];
  function aplicaCenario(G, id) {
    G.cenario = id || 'atual';
    var c = G.paises[G.jogador.pais];
    if (id === 'divida') { c.eco.divida += 30; c.eco.juros += 4; c.eco.deficit += 2.5; c.eco.cres -= 2; c.eco.des += 3; c.eco.conf = 25; c.aprov = 30; if (c.mkt) c.mkt.risco *= 3.2; }
    if (id === 'impeachment') { c.aprov = 13; c.eco.cres = -3.2; c.eco.des += 4; c.eco.inf += 3; c.pedidoImpeachment = true; c.aprovExtra = -10; }
    if (id === 'pandemia') { c.crises = [{ id: 'crini', tipo: 'pandemia', nome: 'Nova pandemia', etapa: 0, prox: G.t + 1, desde: G.t, mortes: 0, decisoes: [] }]; }
    if (id === 'polarizacao') { PG.GRUPOS.forEach(function (g) { var b = c.blocos && c.blocos[g.id]; if (b) { b.mob = Math.min(100, b.mob + 30); b.rad = Math.min(100, b.rad + 28); } c.humor[g.id] = U.clamp(c.humor[g.id] + (U.chance(0.5) ? 22 : -22), 0, 100); }); }
    if (id === 'bonanca') { c.eco.cres += 2.5; c.eco.des = Math.max(3, c.eco.des - 2); c.aprov = 66; c.eco.conf = 75; c.extra = c.extra || {}; c.extra.pib = (c.extra.pib || 0) + 1.5; }
    if (id === 'hiper') { c.eco.inf = 38; c.eco.ancora = 30; c.eco.juros = 42; c.aprov = 24; c.eco.conf = 30; if (c.par) c.par.inercia = 0.95; }
    if (id && id !== 'atual') PG.mundo.noticia(G, c.id, 'Cenário: ' + U.byId(CENARIOS, id).txt, 'governo', { semImprensa: true });
  }

  // ===================== memória viva (para a IA e para os jornais) =====================
  function marco(G, txt) { var p = G.jogador; if (!p) return; p.marcos = p.marcos || []; p.marcos.unshift({ t: G.t, txt: String(txt).slice(0, 180) }); if (p.marcos.length > 30) p.marcos.length = 30; }
  function memoriaTexto(G) { var p = G.jogador; return (p.marcos || []).slice(0, 15).map(function (m) { return '- ' + U.data(m.t) + ': ' + m.txt; }).join('\n'); }

  // ===================== conquistas =====================
  var CONQ = [
    { id: 'relator', nome: 'Relator(a) de peso', chk: function (G, p, c) { return c.projetos.some(function (b) { return b.com && b.com.relator === 'jogador' && b.estado === 'aprovada'; }); } },
    { id: 'cred_ferro', nome: 'Palavra de ferro (credibilidade acima de 85)', chk: function (G, p) { return (p.cred || 0) > 85; } },
    { id: 'estelionato', nome: 'Estelionatário(a) eleitoral (três promessas quebradas)', chk: function (G, p) { return (p.promessasPub || []).filter(function (x) { return x.estado === 'quebrada'; }).length >= 3; } },
    { id: 'cpi_dono', nome: 'Dono(a) da CPI', chk: function (G, p, c) { return (c.cpis || []).some(function (x) { return x.autor === 'jogador' && x.aberta; }); } },
    { id: 'toga', nome: 'Indicou um juiz para a corte constitucional', chk: function (G, p, c) { return c.corte && c.corte.juizes.some(function (z) { return z.indicado === p.nome; }); } },
    { id: 'fundador', nome: 'Fundador(a) de partido', chk: function (G, p) { return p.novoPartido && p.novoPartido.feito && U.byId(G.paises[p.pais].partidos, p.partido) && U.byId(G.paises[p.pais].partidos, p.partido).novo; } },
    { id: 'chefe_partido', nome: 'Dono(a) da legenda', chk: function (G, p) { return p.lider; } },
    { id: 'capital_cheio', nome: 'Cofre cheio (capital político 90+)', chk: function (G, p) { return (p.capital || 0) >= 90; } },
    { id: 'dinastia', nome: 'Dinastia política', chk: function (G) { return (G.dinastia || []).length > 0; } },
    { id: 'virou_2t', nome: 'Vitória no 2º turno', chk: function (G, p) { return (G.apuracoes || []).some(function (a) { return a.jogador && a.turno === 2 && a.ganhou; }); } },
    { id: 'sobrevivente', nome: 'Sobrevivente (investigação arquivada)', chk: function (G, p) { return (p.registro || []).some(function (r) { return /arquivad/i.test(r.txt); }); } },
    { id: 'gestor_crise', nome: 'Gestor(a) de crise bem avaliado(a)', chk: function (G, p, c) { return (c.crises || []).some(function (x) { return x.avaliacao === 'bem avaliada' && x.decisoes.some(function (d) { return d.jogador; }); }); } },
    { id: 'estadista', nome: 'Estadista (legado acima de 80)', chk: function (G) { return PG.legado.calcula(G).nota > 80; } },
    { id: 'diplomata', nome: 'Liderança global (proposta aprovada numa cúpula)', chk: function (G, p) { return (p.registro || []).some(function (r) { return /declaração final/.test(r.txt); }) || (G.decisoes || []).some(function (d) { return d.tipo === 'cupula' && /declaração final/.test(d.resultado || ''); }); } },
    { id: 'equipe_top', nome: 'Gabinete de elite (três assessores nível 4+)', chk: function (G, p) { var e = p.equipe || {}; return Object.keys(e).filter(function (k) { return e[k].nivel >= 4; }).length >= 3; } }
  ];
  function conquistasMes(G) {
    var p = G.jogador, c = G.paises[p.pais];
    CONQ.forEach(function (q) { try { if (q.chk(G, p, c)) K().conquista(G, p, q.id, q.nome); } catch (e) { /* condição indisponível */ } });
  }

  // ===================== dicas para quem começa =====================
  var DICAS = [
    'Comece pela Mesa: os alertas dos assessores mostram o que vence este mês. Depois gaste os pontos de agenda nas ações do Gabinete.',
    'Promessas públicas rendem apoio na hora, mas ficam registradas. Votar contra o que você prometeu vira manchete e derruba sua credibilidade.',
    'No Plenário, abra o "Painel de votos" dos projetos que você articula: ele mostra a contagem estimada, os indecisos e as táticas para virar votos.',
    'Capital político é a sua moeda: urgência, emendas, CPIs e indicações custam caro. Vitórias, prestígio e promessas cumpridas o recompõem.',
    'Nos Bastidores, converse e negocie com líderes de bancada. Dá também para levantar a ficha de um rival ou soltar um balão de ensaio antes de propor algo polêmico.',
    'Eleições: registre a candidatura com antecedência e faça campanha nos 3 últimos meses. A aba Eleições mostra pesquisas, debates e o mapa.'
  ];
  function dica(G) { var p = G.jogador; if (G.semDicas || G.t >= DICAS.length + (G.dicaInicio || 0)) return null; return DICAS[Math.max(0, G.t - (G.dicaInicio || 0))]; }

  // ===================== histórico e relatório anual =====================
  function mes(G) {
    var p = G.jogador, c = G.paises[p.pais];
    p.hist = p.hist || { t: [], pop: [], fama: [], prest: [], capital: [], cred: [] };
    p.hist.t.push(G.t); ['pop', 'fama', 'prest', 'capital', 'cred'].forEach(function (k) { p.hist[k].push(Math.round(p[k] || 0)); if (p.hist[k].length > 72) p.hist[k].shift(); });
    if (p.hist.t.length > 72) p.hist.t.shift();
    conquistasMes(G);
    if (U.mes(G.t) === 0 && G.t > 0) relatorio(G, U.ano(G.t) - 1);
  }
  function relatorio(G, ano) {
    var p = G.jogador, c = G.paises[p.pais], ini = (ano - U.ano(0)) * 12, fim = ini + 12;
    var reg = (p.registro || []).filter(function (r) { return r.t >= ini && r.t < fim; });
    var leis = (p.leisAprovadas || []).filter(function (l) { return l.t >= ini && l.t < fim; });
    var h = p.hist, i0 = h.t.indexOf(ini) >= 0 ? h.t.indexOf(ini) : 0;
    function delta(k) { var a = h[k][i0], b = h[k][h[k].length - 1]; return a == null ? 0 : b - a; }
    var r = { ano: ano, cargo: K().tituloAtual(p), pop: Math.round(p.pop), dpop: delta('pop'), dfama: delta('fama'), dprest: delta('prest'), capital: Math.round(p.capital || 0), cred: Math.round(p.cred || 60),
      leis: leis.map(function (l) { return l.nome; }), destaques: reg.filter(function (x) { return /Eleit|Derrota|Conquista|Posse|Promessa|lei|Estelionato|indicação|CPI|partido/i.test(x.txt); }).slice(0, 8).map(function (x) { return x.txt; }),
      eco: { cres: c.eco.cres, inf: c.eco.inf, des: c.eco.des }, aprov: Math.round(c.aprov), serie: { pop: h.pop.slice(-12), fama: h.fama.slice(-12), capital: h.capital.slice(-12) } };
    G.relatorios = (G.relatorios || []).concat([r]).slice(-30);
    G.relatorioPendente = ano;
  }

  return { DIFICULDADES: DIFICULDADES, dif: dif, CENARIOS: CENARIOS, aplicaCenario: aplicaCenario, marco: marco, memoriaTexto: memoriaTexto, CONQ: CONQ, dica: dica, mes: mes };
})();
