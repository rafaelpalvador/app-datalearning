/* Elenco: políticos reais no início, envelhecimento, aposentadoria e sucessão, limite de mandatos,
   nomeação e demissão de ministros, pedidos de impeachment e moções de censura. */
PG.elenco = (function () {
  var U = PG.util;
  function K() { return PG.carreira; }

  function idade(G, n) { return U.ano(G.t) - (n.nasc || 1970); }

  function aplicar(G, c) {
    var lista = PG.POLITICOS_REAIS[c.id]; if (!lista) return;
    var cen = c.id === 'br' ? (c.cenarioId || 'cenarioPT') : null;
    c.politicos = c.politicos || [];
    c.politicos.forEach(function (n) { if (!n.nasc) n.nasc = U.rint(1952, 1988); });
    lista.forEach(function (x) {
      var nome = x[0], pid = x[1], nasc = x[2], papel = x[3], cargo = x[4], extra = x[5], tag = x[6];
      if (tag && tag !== cen) return;
      var pa = pid ? U.byId(c.partidos, pid) : null;
      if (papel === 'chefe') {
        c.gov.chefe = nome; if (pa) { c.gov.chefePartido = pid; if (c.gov.coal.indexOf(pid) < 0) c.gov.coal.unshift(pid); pa.lider = pa.lider && c.def.sistema !== 'presidencial' ? nome : pa.lider; }
        if (c.def.sistema === 'presidencial') { c.gov.chefeEstado = nome; c.gov.chefeEstadoPartido = pid; }
        c.gov.mandatosSeguidos = { br: 2, us: 2, mx: 1, ar: 1 }[c.id] || 1;
        if (c.def.sistema !== 'presidencial' && pa) pa.lider = nome;
      }
      if (papel === 'chefe_estado') { c.gov.chefeEstado = nome; if (pa) { c.gov.chefeEstadoPartido = pid; c.gov.chefeEstadoIdeo = pa.ideo; } }
      if (papel === 'vice') c.gov.vice = nome;
      if (papel === 'lider_partido' && pa) pa.lider = nome;
      if ((papel === 'ministro' || papel === 'vice') && extra && PG.AREAS[extra]) {
        var m = (c.gov.ministros || []).filter(function (mm) { return mm.area === extra; })[0];
        if (m) { m.nome = nome; m.partido = pid || m.partido; m.real = true; }
      }
      // NPC correspondente nos bastidores
      var casa = extra === 'senado' ? 'senado' : 'camara';
      if (papel === 'pres_camara' || papel === 'pres_senado') c.politicos = c.politicos.filter(function (n) { return n.presidente !== (papel === 'pres_camara' ? 'camara' : 'senado'); });
      if (papel === 'lider_bancada' && pa) c.politicos = c.politicos.filter(function (n) { return !(n.liderBancada && n.partido === pid && n.casa === casa); });
      var p0 = pa || PG.mundo.partidoChefe(c);
      var infl = { chefe: 2, vice: 6, chefe_estado: 1, pres_camara: c.def.camara.total * 0.08, pres_senado: (c.def.senado ? c.def.senado.total : 50) * 0.08, lider_partido: (pa ? pa.cad : 10) * 0.25, lider_bancada: (pa ? (casa === 'senado' ? pa.sen : pa.cad) : 10) * 0.45, ministro: 3, governador: 9, figura: 7 }[papel] || 4;
      var n = { id: U.uid('np'), nome: nome, partido: p0 ? p0.id : null, cargo: cargo, casa: casa, faccao: null, influencia: Math.max(1, Math.round(infl)),
        ganancia: 0.15, lealdade: 0.6 + U.rand() * 0.3, ambicao: U.rand(), pos: p0 ? { e: p0.pos.e, s: p0.pos.s, a: p0.pos.a, g: p0.pos.g } : { e: 0, s: 0, a: 0, g: 0 },
        rel: 0, rancor: 0, deve: 0, credor: 0, recebeu: false, investigado: false, memoria: [], real: true, nasc: nasc, papel: papel };
      if (papel === 'pres_camara') n.presidente = 'camara';
      if (papel === 'pres_senado') n.presidente = 'senado';
      if (papel === 'lider_bancada') n.liderBancada = true;
      if (papel === 'chefe' || papel === 'chefe_estado') n.semVoto = true;
      if (pid || papel === 'pres_camara') c.politicos.push(n);
    });
    if (!c.gov.vice && c.def.sistema === 'presidencial') c.gov.vice = U.nome(c.def.lang);
    // presidente da casa precisa ter partido válido
    c.politicos.forEach(function (n) { if (!n.partido) n.partido = PG.mundo.partidoChefe(c).id; });
    var j = G.jogador; if (j && j.pais === c.id) PG.bast.relacoesIniciais(G, c);
  }

  function orgsReais(G) {
    for (var k in PG.ORGS_REAIS) { var x = PG.ORGS_REAIS[k]; G.orgs[k] = { titular: x[0], pais: x[1], ate: x[3], jogador: false, real: true }; }
    G.ue.comissaoPres = PG.UE_REAIS.comissao[0]; G.ue.conselhoPres = PG.UE_REAIS.conselho[0]; G.ue.pePres = PG.UE_REAIS.pe[0];
  }

  // quem o partido lança para presidente: governador, vice, ministro ou figura forte, com idade e mandatos permitidos
  function candidatoPartido(G, c, p, cargo) {
    var pool = (c.politicos || []).filter(function (n) {
      return n.partido === p.id && ['governador', 'vice', 'figura', 'ministro', 'lider_partido', 'chefe'].indexOf(n.papel) >= 0 && idade(G, n) < 79 && n.nome !== (G.jogador && G.jogador.nome);
    });
    var chefeOk = c.gov.chefePartido === p.id && (c.gov.mandatosSeguidos || 1) < (cargo.limite || 99);
    if (chefeOk) { var ch = pool.filter(function (n) { return n.nome === c.gov.chefe; })[0]; if (ch || !pool.length) return c.gov.chefe; }
    pool = pool.filter(function (n) { return n.nome !== c.gov.chefe; });
    if (!pool.length) return p.lider;
    pool.sort(function (a, b) { return (b.influencia + (b.papel === 'governador' ? 8 : 0) + b.ambicao * 5) - (a.influencia + (a.papel === 'governador' ? 8 : 0) + a.ambicao * 5); });
    return pool[0].nome;
  }

  // ---------- aposentadoria e sucessão ----------
  function mes(G) {
    for (var k in G.paises) {
      var c = G.paises[k]; if (!c.politicos) continue;
      c.politicos.slice().forEach(function (n) {
        var id = idade(G, n);
        // no meio do mandato quase ninguém sai: só por idade muito avançada ou saúde
        var p = n.real ? (id >= 86 ? 0.006 : id >= 80 ? 0.0015 : 0.0002) : (id >= 80 ? 0.008 : id >= 70 ? 0.002 : 0.0004);
        if (n.nome === c.gov.chefe || n.nome === c.gov.chefeEstado) return; // ninguém larga a chefia no meio do mandato
        if (!U.chance(p)) return;
        aposentar(G, c, n);
      });
    }
    autoridadesMes(G);
  }

  // em ano de eleição é que os políticos decidem não concorrer de novo
  function aposentadoriaEleitoral(G, c) {
    (c.politicos || []).slice().forEach(function (n) {
      if (n.nome === c.gov.chefe || n.nome === c.gov.chefeEstado) return;
      var id = idade(G, n);
      var p = id >= 73 ? U.clamp((id - 72) * 0.07, 0, 0.8) : id >= 66 ? 0.05 : 0.01;
      if (U.chance(p)) aposentar(G, c, n, true);
    });
  }

  // presidentes de bancos centrais e de cortes supremas
  function autoridades(G) {
    for (var k in G.paises) {
      var c = G.paises[k], bc = c.euro ? PG.BC_REAIS.euro : PG.BC_REAIS[k], ct = PG.CORTES_REAIS[k];
      c.bcChefe = bc ? { nome: bc[0], nasc: bc[1], ate: bc[2], real: true } : { nome: U.nome(c.def.lang), nasc: U.ano(0) - U.rint(48, 66), ate: U.rint(6, 48) };
      c.corteChefe = ct ? { nome: ct[0], nasc: ct[1], ate: ct[2], real: true } : { nome: U.nome(c.def.lang), nasc: U.ano(0) - U.rint(55, 72), ate: U.rint(6, 36) };
    }
  }
  function autoridadesMes(G) {
    for (var k in G.paises) {
      var c = G.paises[k];
      [['bcChefe', 'presidência do ' + c.def.bc, 48], ['corteChefe', 'presidência do(a) ' + c.def.corte, 24]].forEach(function (x) {
        var a = c[x[0]]; if (!a || a.ate > G.t) return;
        if (x[0] === 'bcChefe' && !c.euro && PG.crise.indicacaoBC(G, c, a)) return;
        var novo = U.nome(c.def.lang);
        PG.mundo.noticia(G, c.id, novo + ' assume a ' + x[1] + ' no lugar de ' + a.nome + ', cujo mandato terminou.', 'governo');
        c[x[0]] = { nome: novo, nasc: U.ano(G.t) - U.rint(50, 66), ate: G.t + x[2] };
      });
    }
  }

  function aposentar(G, c, n, eleicao) {
    var pa = U.byId(c.partidos, n.partido);
    var nome = U.nome(c.def.lang);
    var suc = { id: U.uid('np'), nome: nome, partido: n.partido, cargo: n.cargo, casa: n.casa, faccao: n.faccao, influencia: n.influencia, ganancia: U.clamp(U.rand() * 0.8, 0, 1), lealdade: 0.35 + U.rand() * 0.6,
      ambicao: U.rand(), pos: { e: n.pos.e + U.gauss() * 8, s: n.pos.s + U.gauss() * 8, a: n.pos.a, g: n.pos.g }, rel: 0, rancor: 0, deve: 0, credor: 0, recebeu: false, investigado: false, memoria: [],
      nasc: U.ano(G.t) - U.rint(38, 58), papel: n.papel, presidente: n.presidente, liderBancada: n.liderBancada, liderFaccao: n.liderFaccao, articulador: n.articulador };
    c.politicos = c.politicos.map(function (x) { return x === n ? suc : x; });
    (c.faccoes || []).forEach(function (f) { if (f.lider === n.id) f.lider = suc.id; });
    if (pa && pa.lider === n.nome) pa.lider = nome;
    (c.gov.ministros || []).forEach(function (m) { if (m.nome === n.nome) { m.nome = nome; m.real = false; } });
    if (c.gov.vice === n.nome) c.gov.vice = nome;
    var txt = n.nome + ' (' + (pa ? pa.sigla : 'sem partido') + '), ' + idade(G, n) + ' anos, ' + (eleicao ? 'decide não disputar mais eleições e deixa a vida pública.' : 'anuncia a aposentadoria da vida pública.') + ' ' + nome + ' assume como ' + n.cargo.toLowerCase().replace(/^(ministra?o?)/, '$1') + '.';
    PG.mundo.noticia(G, c.id, txt, n.real ? 'governo' : 'npc');
  }

  // ---------- ministério do jogador ----------
  function candidatosMinistro(G, c) {
    return (c.politicos || []).filter(function (n) { return !n.semVoto && !n.presidente && n.nome !== G.jogador.nome && n.papel !== 'governador'; })
      .sort(function (a, b) { return (c.gov.coal.indexOf(b.partido) >= 0) - (c.gov.coal.indexOf(a.partido) >= 0) || b.influencia - a.influencia; });
  }

  function nomearMinistro(G, area, npcId) {
    var p = G.jogador, c = G.paises[p.pais];
    if (!K().ehChefeGoverno(p, c)) return { erro: 'Só quem chefia o governo nomeia ministros.' };
    var m = c.gov.ministros.filter(function (x) { return x.area === area; })[0];
    var antigo = m && m.npc ? U.byId(c.politicos, m.npc) : null;
    var txt;
    if (npcId === 'tecnico') {
      var nome = U.nome(c.def.lang);
      if (m) { m.nome = nome; m.partido = null; m.tecnico = true; m.npc = null; m.real = false; }
      if (area === 'fazenda') c.confExtra = (c.confExtra || 0) + 6;
      c.aprovExtra = (c.aprovExtra || 0) + 1;
      c.gov.coal.forEach(function (pid) { c.politicos.forEach(function (n) { if (n.partido === pid && n.ganancia > 0.5) n.rel -= 3; }); });
      txt = nome + ', técnico(a) sem partido, assume ' + PG.AREAS[area] + '. Mercado aprova; partidos da base reclamam de espaço.';
    } else {
      var n = U.byId(c.politicos, npcId); if (!n) return { erro: 'Político não encontrado.' };
      var pa = U.byId(c.partidos, n.partido);
      if (c.gov.coal.indexOf(n.partido) < 0) {
        var d = PG.eleicoes.dist(pa.pos, PG.mundo.partidoChefe(c).pos);
        var ch = pa.ideo === 'centrao' ? 0.85 : U.clamp(1 - d / 160, 0.05, 0.8);
        if (U.rand() > ch) return { msg: n.nome + ' recusou: o ' + pa.sigla + ' não quer entrar no governo.' };
        c.gov.coal.push(n.partido);
      }
      if (c.def.leg && c.id === 'us') {
        var sen = U.sum(c.partidos.filter(function (x) { return c.gov.coal.indexOf(x.id) >= 0; }), function (x) { return x.sen; });
        if (sen < 50 && U.chance(0.6)) return { msg: 'O Senado rejeitou a indicação de ' + n.nome + ' na sabatina (' + sen + ' senadores na base).' };
      }
      if (m) { m.nome = n.nome; m.partido = n.partido; m.npc = n.id; m.tecnico = false; m.real = !!n.real; }
      n.cargo = 'Ministro(a) de ' + PG.AREAS[area]; n.papel = 'ministro'; n.rel += 15; n.deve += 1;
      PG.bast.lembrar(G, n, 'Foi nomeado(a) ministro(a) por você', 15);
      c.politicos.forEach(function (o) { if (o.partido === n.partido && o !== n) o.rel += 4; });
      txt = n.nome + ' (' + pa.sigla + ') é nomeado(a) ministro(a) de ' + PG.AREAS[area] + '.';
    }
    if (antigo) { antigo.rel -= 20; antigo.rancor += 25; antigo.cargo = 'Ex-ministro(a) de ' + PG.AREAS[area]; antigo.papel = 'figura'; PG.bast.lembrar(G, antigo, 'Você o(a) demitiu do ministério', -20); }
    PG.mundo.noticia(G, c.id, txt, 'governo');
    return { msg: txt };
  }

  // ---------- impeachment e moção de censura propostos pelo jogador ----------
  function pedirImpeachment(G) {
    var p = G.jogador, c = G.paises[p.pais];
    if (c.def.sistema !== 'presidencial') return { erro: 'Impeachment é do presidencialismo. No parlamentarismo, use a moção de censura.' };
    if (K().ehChefeGoverno(p, c)) return { erro: 'Você é o(a) presidente.' };
    var pres = c.politicos.filter(function (n) { return n.presidente === 'camara'; })[0];
    var base = c.gov.coal.indexOf(pres ? pres.partido : '') >= 0;
    var aceita = U.clamp((35 - c.aprov) / 30 + (pres ? pres.rel / 200 : 0) + (base ? -0.25 : 0.15) + (c.pedidoImpeachment ? 0.25 : 0), 0.02, 0.9);
    PG.mundo.noticia(G, c.id, p.nome + ' protocola pedido de impeachment contra ' + c.gov.chefe + '.', 'jogador', { valencia: -0.2 });
    if (U.rand() > aceita) { if (pres) { pres.rel -= 3; } return { msg: (pres ? pres.nome : 'O presidente da casa') + ' arquivou o pedido (chance estimada de abertura: ' + U.fmt(aceita * 100, 0) + '%). Pedidos só andam com governo impopular e presidente da casa fora da base.' }; }
    var tot = c.def.camara.total, opos = U.sum(c.partidos.filter(function (x) { return c.gov.coal.indexOf(x.id) < 0; }), function (x) { return x.cad; });
    var votos = Math.round(opos * 0.9 + (tot - opos) * U.clamp((32 - c.aprov) / 40, 0, 0.6));
    var exige = c.id === 'us' ? Math.floor(tot / 2) + 1 : Math.ceil(tot * 2 / 3);
    var txt = 'Câmara vota a admissibilidade do impeachment de ' + c.gov.chefe + ': ' + votos + ' votos (precisa de ' + exige + ').';
    if (votos < exige) { PG.mundo.noticia(G, c.id, txt + ' O processo é barrado.', 'governo'); p.prest -= 2; K().limites(p); return { msg: txt + ' Barrado.' }; }
    var st = c.def.senado.total, sv = Math.round(st * U.clamp(votos / tot + U.gauss() * 0.04, 0, 1)), exS = Math.ceil(st * 2 / 3);
    if (sv < exS) { PG.mundo.noticia(G, c.id, txt + ' No Senado, a condenação teve ' + sv + ' votos (precisava de ' + exS + '): absolvição.', 'governo'); return { msg: 'A Câmara aprovou, mas o Senado absolveu (' + sv + ' de ' + exS + ').' }; }
    var vice = c.gov.vice || U.nome(c.def.lang), antigo = c.gov.chefe;
    c.gov.chefe = vice; c.gov.chefeEstado = vice; c.gov.vice = null; c.gov.desde = G.t; c.gov.mandatosSeguidos = 1; c.aprov = 42; c.pedidoImpeachment = false;
    PG.mundo.noticia(G, c.id, 'Impeachment: o Senado condena ' + antigo + ' (' + sv + ' votos). ' + vice + ' assume a Presidência.', 'governo');
    p.prest += 6; p.fama += 10; K().limites(p);
    return { msg: 'Impeachment aprovado. ' + vice + ' assume.' };
  }

  function mocaoCensura(G) {
    var p = G.jogador, c = G.paises[p.pais];
    if (c.def.sistema === 'presidencial') return { erro: 'No presidencialismo não há moção de censura; o caminho é o impeachment.' };
    if (K().ehChefeGoverno(p, c)) return { erro: 'Você chefia o governo.' };
    var tot = c.def.camara.total, maj = Math.floor(tot / 2) + 1;
    var opos = U.sum(c.partidos.filter(function (x) { return c.gov.coal.indexOf(x.id) < 0; }), function (x) { return x.cad; });
    var votos = Math.round(opos * U.clamp(0.7 + (40 - c.aprov) / 100, 0.4, 0.98) + (tot - opos) * U.clamp((25 - c.aprov) / 80, 0, 0.3));
    var construtiva = !!c.def.leg.censuraConstrutiva;
    var txt = 'Moção de censura contra ' + c.gov.chefe + ' proposta por ' + p.nome + ': ' + votos + ' votos (precisa de ' + maj + ').';
    if (votos < maj || (construtiva && U.chance(0.5))) { PG.mundo.noticia(G, c.id, txt + (construtiva && votos >= maj ? ' Sem acordo sobre um novo chanceler, a moção construtiva fracassa.' : ' O governo sobrevive.'), 'governo'); p.prest -= 2; K().limites(p); return { msg: txt + ' O governo sobrevive.' }; }
    PG.mundo.noticia(G, c.id, txt + ' O governo cai.', 'governo');
    p.prest += 5; p.fama += 8; K().limites(p);
    if (['pt', 'uk', 'es', 'it'].indexOf(c.id) >= 0 && U.chance(0.5)) { c.eleicoes.legislativa = G.t + 2; PG.mundo.noticia(G, c.id, 'Parlamento dissolvido: eleições antecipadas em ' + U.dataLonga(G.t + 2) + '.', 'governo'); }
    else PG.mundo.formaGoverno(G, c, 'Após a moção de censura,');
    return { msg: 'O governo caiu.' };
  }

  return { aposentadoriaEleitoral: aposentadoriaEleitoral, autoridades: autoridades, autoridadesMes: autoridadesMes, aplicar: aplicar, orgsReais: orgsReais, candidatoPartido: candidatoPartido, mes: mes, idade: idade, candidatosMinistro: candidatosMinistro, nomearMinistro: nomearMinistro, pedirImpeachment: pedirImpeachment, mocaoCensura: mocaoCensura };
})();
