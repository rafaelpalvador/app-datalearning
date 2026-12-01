/* Tramitação: um projeto não vai direto ao plenário.
   Comissão → relator → parecer → plenário → casa revisora → sanção.
   Antes de pautar, o articulador mostra a contagem estimada (com margem de erro) e quem está indeciso,
   e o autor escolhe a tática: desidratar o texto, aceitar um "jabuti", liberar emendas, pedir urgência,
   adiar ou ir a voto e arriscar a derrota. */
PG.tram = (function () {
  var U = PG.util;
  var COMISSOES = { fazenda: 'Finanças e Tributação', social: 'Seguridade Social e Família', saude: 'Saúde', trabalho: 'Trabalho', educacao: 'Educação', infra: 'Infraestrutura e Obras', ambiente: 'Meio Ambiente', seguranca: 'Segurança Pública', governo: 'Constituição e Justiça', costumes: 'Constituição e Justiça', comercio: 'Desenvolvimento Econômico', defesa: 'Relações Exteriores e Defesa' };
  var NOME_PARECER = { favoravel: 'favorável', contrario: 'contrário', substitutivo: 'favorável com substitutivo' };

  function casaDe(c, bill) { if (bill.retorno) return 'camara'; var et = c.def.leg.etapas[bill.etapa]; return et ? et.casa : 'camara'; }

  function abrir(G, c, bill) {
    if (bill.mp || bill.urgente || bill.ue) { bill.com = null; return; }
    var casa = casaDe(c, bill), pol = PG.leg.polDe(bill);
    var nomeCasa = casa === 'senado' && c.def.senado ? c.def.senado.nome : c.def.camara.nome;
    var prazo = bill.autor.tipo === 'governo' ? 1 : U.rint(1, 2);
    bill.com = { nome: 'Comissão de ' + (COMISSOES[pol.area] || 'Constituição e Justiça'), casa: casa, casaNome: nomeCasa, relator: null, parecer: null, ate: G.t + prazo };
    // o presidente da comissão escolhe o relator: projetos do governo costumam cair com aliados
    var gov = bill.autor.tipo === 'governo' || (bill.autor.tipo === 'jogador' && bill.autor.governo);
    var pool = (c.politicos || []).filter(function (n) { return (n.casa === casa || (!n.casa && casa === 'camara')) && !n.presidente && !n.articulador; });
    if (pool.length) {
      var w = pool.map(function (n) { var x = n.influencia + 3; if (gov && c.gov.coal.indexOf(n.partido) >= 0) x *= 2.2; if (bill.autor.partido === n.partido) x *= 1.6; return x * (0.5 + U.rand()); });
      var i = w.indexOf(Math.max.apply(null, w));
      bill.com.relator = pool[i].id;
    }
    bill.proxVotacao = Math.max(bill.proxVotacao || 0, bill.com.ate + 1);
  }

  // parecer: muda o humor do plenário e, no substitutivo, o próprio texto
  function aplicarParecer(G, c, bill, tipo, quem) {
    var com = bill.com; if (!com) return;
    com.parecer = tipo;
    var d = tipo === 'favoravel' ? 0.07 : tipo === 'contrario' ? -0.1 : 0.05;
    c.partidos.forEach(function (pa) { bill.apoios[pa.id] = (bill.apoios[pa.id] || 0) + d; });
    if (tipo === 'substitutivo') bill.diluicao = Math.min(0.6, (bill.diluicao || 0) + 0.15);
    var relevante = bill.autor.tipo === 'jogador' || bill.autor.tipo === 'governo' || quem === 'jogador';
    if (relevante) PG.mundo.noticia(G, c.id, (quem === 'jogador' ? G.jogador.nome : quem) + ', relator(a) na ' + com.nome + ', apresenta parecer ' + NOME_PARECER[tipo] + ' a "' + PG.leg.nomeProjeto(bill) + '".', quem === 'jogador' ? 'jogador' : 'leg', { semImprensa: quem !== 'jogador' });
  }

  function mes(G, c) {
    (c.projetos || []).forEach(function (b) {
      if (b.estado !== 'tramitando' || !b.com || b.com.parecer || b.com.ate > G.t) return;
      if (b.com.relator === 'jogador') {
        var al = PG.leg.alinhamento(PG.leg.polDe(b).pos, G.jogador.pos, b.revogar);
        aplicarParecer(G, c, b, al > 0.1 ? 'favoravel' : al < -0.2 ? 'contrario' : 'substitutivo', 'jogador');
        PG.carreira.registro(G, G.jogador, 'Prazo da relatoria venceu: seu parecer saiu automaticamente.');
        return;
      }
      var n = U.byId(c.politicos || [], b.com.relator);
      if (!n) { aplicarParecer(G, c, b, 'favoravel', 'O relator'); return; }
      var a = PG.leg.alinhamento(PG.leg.polDe(b).pos, n.pos, b.revogar);
      if (b.autor.tipo === 'jogador') a += (n.rel - n.rancor * 0.5) / 120;
      if (b.autor.tipo === 'governo' && c.gov.coal.indexOf(n.partido) >= 0) a += 0.2;
      aplicarParecer(G, c, b, a > 0.15 ? 'favoravel' : a < -0.25 ? 'contrario' : 'substitutivo', n.nome);
    });
  }

  function parecerJogador(G, billId, tipo) {
    var c = G.paises[G.jogador.pais], b = U.byId(c.projetos, billId);
    if (!b || !b.com || b.com.relator !== 'jogador' || b.com.parecer) return { erro: 'Você não tem parecer pendente neste projeto.' };
    aplicarParecer(G, c, b, tipo, 'jogador');
    var al = PG.leg.alinhamento(PG.leg.polDe(b).pos, G.jogador.pos, b.revogar);
    var coerente = (tipo === 'contrario') === (al < 0);
    PG.carreira.aplicaEf(G, G.jogador, { prest: 2, fama: 2, coer: coerente ? 2 : -3 });
    return { msg: 'Parecer ' + NOME_PARECER[tipo] + ' apresentado.' };
  }

  // ---------- contagem de votos ----------
  function contagem(G, c, bill) {
    var casa = casaDe(c, bill), esp = PG.bast.esperado(G, c, bill, casa), total = casa === 'senado' ? c.def.senado.total : c.def.camara.total;
    var sim = 0, partidos = [];
    c.partidos.forEach(function (pa) { var e = esp[pa.id]; if (!e || !e.n) return; sim += e.sim; partidos.push({ id: pa.id, sigla: pa.sigla, cor: pa.cor, n: e.n, sim: Math.round(e.sim), prob: e.sim / e.n }); });
    var et = c.def.leg.etapas[bill.etapa] || {};
    var L = PG.leg.limiar(c, bill, casa, bill.retorno ? { retorno: true } : et);
    var precisa = L.tipo === 'simples' ? Math.floor(total * 0.97 / 2) + 1 : L.n;
    var margem = Math.round(Math.sqrt(total) * 1.3 * (PG.equipe ? 1.6 - PG.equipe.precisao(G) : 1));
    var indecisos = (c.politicos || []).filter(function (n) { if (n.casa !== casa && !(n.presidente === casa)) return false; var pa = partidos.filter(function (x) { return x.id === n.partido; })[0]; return pa && pa.prob > 0.3 && pa.prob < 0.7; })
      .sort(function (a, b) { return b.influencia - a.influencia; }).slice(0, 6);
    partidos.sort(function (a, b) { return b.prob - a.prob; });
    var traira = 0; Object.keys(bill.npc || {}).forEach(function (id) { var n = U.byId(c.politicos || [], id); if (n && n.lealdade < 0.55) traira += Math.round(n.influencia * (1 - n.lealdade) * 0.6); });
    return { traira: traira, casa: casa, casaNome: casa === 'senado' && c.def.senado ? c.def.senado.nome : c.def.camara.nome, sim: Math.round(sim), total: total, precisa: precisa, tipo: L.tipo, margem: margem, partidos: partidos, indecisos: indecisos, chance: U.sigmoid((sim - precisa) / Math.max(4, margem * 0.8)) };
  }

  // ---------- táticas ----------
  function podeArticular(G, p, c, bill) {
    if (!p || p.pais !== c.id || bill.estado !== 'tramitando' || bill.ue) return false;
    if (bill.autor.tipo === 'jogador') return true;
    if (bill.com && bill.com.relator === 'jogador') return true;
    var K = PG.carreira;
    if (bill.autor.tipo === 'governo' && (K.ehChefeGoverno(p, c) || K.temTipo(p, 'ministro'))) return true;
    return K.temTipo(p, 'pres_casa');
  }
  function taticas(G, c, bill) {
    var p = G.jogador, K = PG.carreira, L = [];
    var governo = K.ehChefeGoverno(p, c) || K.temTipo(p, 'ministro') || K.temTipo(p, 'pres_casa');
    var mandaPauta = K.ehChefeGoverno(p, c) || K.temTipo(p, 'pres_casa') || p.lider;
    var naComissao = bill.com && !bill.com.parecer;
    L.push({ id: 'desidratar', nome: 'Desidratar o texto', custo: 0, desc: 'Corta pontos polêmicos: ganha os moderados, mas a lei sai mais fraca (' + Math.round((bill.diluicao || 0) * 100) + '% desidratada hoje).', ok: (bill.diluicao || 0) < 0.6 });
    var f = jabutiFaccao(c, bill);
    L.push({ id: 'jabuti', nome: f ? 'Aceitar um jabuti da ' + f.nome : 'Aceitar um jabuti', custo: 3, desc: 'A bancada pendura um trecho estranho ao projeto em troca dos votos. Pode virar escândalo e custar ao Tesouro.', ok: !!f && !bill.jabuti });
    L.push({ id: 'emendas', nome: 'Liberar emendas', custo: 10, desc: 'Verba para as bases dos deputados da coalizão. Funciona, custa capital político e dinheiro público.', ok: governo });
    L.push({ id: 'urgencia', nome: 'Pedir urgência', custo: 8, desc: 'Pula a comissão e vota ainda este mês.', ok: mandaPauta && naComissao });
    L.push({ id: 'pressao', nome: 'Pressionar pela imprensa e pela rua', custo: 5, desc: 'Entrevistas, vídeos e atos convocados por aliados: se o povo apoia, os indecisos sentem o calor. Se não apoia, o tiro sai pela culatra.', ok: p.fama >= 25 });
    var dos = Object.keys(p.dossies || {}).filter(function (id) { var n = U.byId(c.politicos || [], id); return n && !n.real && !n.coagido && (n.casa === casaDe(c, bill) || !n.casa); });
    L.push({ id: 'dossie', nome: 'Usar um dossiê na votação', custo: 0, desc: dos.length ? 'Você tem material contra ' + U.byId(c.politicos, dos[0]).nome + '. Ele(a) e a turma dele(a) votam com você; o rastro fica.' : 'Você não tem dossiê de ninguém desta casa.', ok: dos.length > 0 });
    L.push({ id: 'adiar', nome: 'Adiar a votação', custo: 2, desc: 'Ganha um mês para costurar votos.', ok: true });
    L.push({ id: 'retirar', nome: 'Retirar o projeto', custo: 3, desc: 'Evita a derrota humilhante, mas é um recuo público.', ok: bill.autor.tipo === 'jogador' || (bill.autor.tipo === 'governo' && K.ehChefeGoverno(p, c)) });
    L.forEach(function (t) { if (t.custo > (p.capital || 0)) { t.ok = false; t.falta = true; } });
    return L;
  }
  function jabutiFaccao(c, bill) {
    var cand = (c.faccoes || []).filter(function (f) { return f.gosta && f.gosta.some(function (x) { return x !== bill.pol && !c.leis[x]; }); });
    return cand[0] || null;
  }
  function executar(G, billId, tat) {
    var p = G.jogador, c = G.paises[p.pais], b = U.byId(c.projetos, billId);
    if (!b || !podeArticular(G, p, c, b)) return { erro: 'Você não articula este projeto.' };
    var t = taticas(G, c, b).filter(function (x) { return x.id === tat; })[0];
    if (!t || !t.ok) return { erro: t && t.falta ? 'Capital político insuficiente.' : 'Tática indisponível agora.' };
    p.capital = Math.max(0, (p.capital || 0) - t.custo);
    var nome = PG.leg.nomeProjeto(b);
    switch (tat) {
      case 'desidratar': b.diluicao = Math.min(0.6, (b.diluicao || 0) + 0.2); PG.carreira.aplicaEf(G, p, { coer: -1 }, true); return { msg: 'Texto desidratado (' + Math.round(b.diluicao * 100) + '%). Mais votos, menos efeito.' };
      case 'jabuti': {
        var f = jabutiFaccao(c, b), pj = f.gosta.filter(function (x) { return x !== b.pol && !c.leis[x]; })[0];
        b.jabuti = { faccao: f.id, pol: pj, nome: PG.eco.POL[pj] ? PG.eco.POL[pj].nome : pj };
        Object.keys(f.frac || {}).forEach(function (pid) { b.apoios[pid] = (b.apoios[pid] || 0) + 0.3 * Math.min(1, f.frac[pid] * 2); });
        return { msg: 'A ' + f.nome + ' fecha com o projeto em troca de um trecho sobre "' + b.jabuti.nome + '".' };
      }
      case 'emendas': c.gov.coal.forEach(function (pid) { b.apoios[pid] = (b.apoios[pid] || 0) + 0.14; }); c.extra = c.extra || {}; c.extra.def = (c.extra.def || 0) + 0.04; return { msg: 'Emendas liberadas para a base. A coalizão se alinha.' };
      case 'urgencia': if (b.com) { var n = U.byId(c.politicos || [], b.com.relator); b.com.ate = G.t; aplicarParecer(G, c, b, 'favoravel', n ? n.nome : 'O relator de plenário'); } b.proxVotacao = G.t; return { msg: 'Urgência aprovada: "' + nome + '" vai a voto no fim deste mês.' };
      case 'pressao': {
        var ap = b.apoioPublico || 50;
        if (ap >= 48) { b.apoioPublico = Math.min(80, ap + p.fama / 12); c.partidos.forEach(function (pa) { b.apoios[pa.id] = (b.apoios[pa.id] || 0) + 0.06; }); PG.mundo.noticia(G, c.id, 'Atos e campanha nas redes pressionam o Parlamento a aprovar "' + nome + '".', 'jogador', { valencia: 0.4 }); return { msg: 'A pressão funciona: o apoio popular sobe e os indecisos sentem o calor.' }; }
        b.apoioPublico = Math.max(15, ap - 4); PG.carreira.aplicaEf(G, p, { pop: -2 }, true); return { msg: 'O tiro sai pela culatra: o projeto é impopular e a pressão vira contra você.' };
      }
      case 'dossie': {
        var alvo = Object.keys(p.dossies || {}).filter(function (id) { var n = U.byId(c.politicos || [], id); return n && !n.real && !n.coagido; })[0];
        var r = PG.crise.chantagear(G, alvo);
        var n2 = U.byId(c.politicos, alvo); if (n2) { b.npc = b.npc || {}; b.npc[n2.id] = 1; }
        return r.erro ? r : { msg: r.msg };
      }
      case 'adiar': b.proxVotacao = Math.max(b.proxVotacao, G.t) + 1; return { msg: 'Votação adiada para ' + U.dataLonga(b.proxVotacao) + '.' };
      case 'retirar': b.estado = 'retirado'; b.fim = G.t; PG.mundo.noticia(G, c.id, (b.autor.tipo === 'jogador' ? p.nome : 'O governo') + ' retira "' + nome + '" de pauta para evitar a derrota.', 'jogador', { valencia: -0.4 }); return { msg: 'Projeto retirado.' };
    }
    return { erro: 'Tática desconhecida.' };
  }
  // jabuti aprovado: custo e risco de escândalo
  function aoPromulgar(G, c, b) {
    if (!b.jabuti) return;
    c.extra = c.extra || {}; c.extra.def = (c.extra.def || 0) + 0.08;
    if (b.autor.tipo === 'jogador' && U.chance(0.35)) {
      PG.carreira.aplicaEf(G, G.jogador, { rep: -4, pop: -2 }, true);
      PG.mundo.noticia(G, c.id, 'Jabuti: reportagem revela que "' + PG.leg.nomeProjeto(b) + '" foi aprovado com um trecho sobre "' + b.jabuti.nome + '" que não tinha nada a ver com o projeto.', 'jogador', { valencia: -1.2 });
    }
  }

  return { abrir: abrir, mes: mes, parecerJogador: parecerJogador, contagem: contagem, taticas: taticas, executar: executar, podeArticular: podeArticular, aoPromulgar: aoPromulgar, casaDe: casaDe, NOME_PARECER: NOME_PARECER };
})();
