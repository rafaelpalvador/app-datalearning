/* Bastidores: políticos com nome e memória, bancadas e facções, negociação de votos, favores, traições,
   retaliações, corrupção, investigações e recados que chegam ao gabinete do jogador. */
PG.bast = (function () {
  var U = PG.util;
  function K() { return PG.carreira; }

  // ================= elenco =================
  function npcNovo(G, c, partido, cargo, casa, influencia, extra) {
    var fis = partido.ideo === 'centrao';
    var n = { id: U.uid('np'), nome: U.nome(c.def.lang), partido: partido.id, cargo: cargo, casa: casa || 'camara', faccao: null, influencia: Math.max(1, Math.round(influencia)),
      ganancia: U.clamp(U.rand() * 0.8 + (fis ? 0.25 : 0), 0, 1), lealdade: U.clamp(0.35 + U.rand() * 0.6, 0, 1), ambicao: U.rand(),
      pos: { e: partido.pos.e + U.gauss() * 10, s: partido.pos.s + U.gauss() * 10, a: partido.pos.a, g: partido.pos.g }, rel: 0, rancor: 0, deve: 0, credor: 0, recebeu: false, investigado: false, memoria: [], nasc: U.ano(PG.G ? PG.G.t : 0) - U.rint(38, 72) };
    if (extra) for (var k in extra) n[k] = extra[k];
    if (PG.sis) PG.sis.completaNpc(n);
    return n;
  }

  function iniciar(G, c) {
    var j = G.jogador;
    c.politicos = [];
    var ord = c.partidos.slice().sort(function (a, b) { return b.cad - a.cad; });
    // presidentes das casas
    var base = ord.filter(function (p) { return c.gov.coal.indexOf(p.id) >= 0; });
    var presC = U.pick(base.filter(function (p) { return p.ideo === 'centrao'; }).concat(base.slice(0, 1)));
    c.politicos.push(npcNovo(G, c, presC, 'Presidente da ' + c.def.camara.nome, 'camara', c.def.camara.total * 0.08, { presidente: 'camara', ganancia: 0.6 }));
    if (c.def.senado && !c.def.senado.naoEleita) c.politicos.push(npcNovo(G, c, U.pick(base), 'Presidente do(a) ' + c.def.senado.nome, 'senado', c.def.senado.total * 0.08, { presidente: 'senado' }));
    // articulador do governo
    var chefeP = PG.mundo.partidoChefe(c);
    c.politicos.push(npcNovo(G, c, chefeP, c.id === 'br' ? 'Ministro(a) das Relações Institucionais' : c.def.sistema === 'presidencial' ? 'Articulador(a) político(a) do governo' : 'Whip / líder do governo no Parlamento', 'camara', 6, { articulador: true, lealdade: 0.8 }));
    // líderes de bancada e nomes de destaque
    ord.forEach(function (p) {
      if (p.cad >= 3) c.politicos.push(npcNovo(G, c, p, 'Líder do ' + p.sigla + ' na ' + c.def.camara.nome, 'camara', p.cad * 0.45, { liderBancada: true }));
      if (p.cad >= 40) for (var i = 0; i < 2; i++) c.politicos.push(npcNovo(G, c, p, U.pick(['Deputado(a) com base forte', 'Ex-ministro(a)', 'Vice-líder', 'Presidente de comissão']), 'camara', U.rint(3, 9)));
      if (c.def.senado && !c.def.senado.naoEleita && p.sen >= 5) c.politicos.push(npcNovo(G, c, p, 'Líder do ' + p.sigla + ' no(a) ' + c.def.senado.nome, 'senado', p.sen * 0.45, { liderBancada: true }));
    });
    // facções e bancadas
    var defs = PG.FACCOES[c.id] || [];
    var fac = defs.map(function (f) { return Object.assign({}, f, { pos: Object.assign({ e: 0, s: 0, a: 0, g: 0 }, f.pos) }); });
    // alas genéricas para partidos grandes sem facção cadastrada
    ord.filter(function (p) { return p.cad >= 40 && !fac.some(function (f) { return f.partidos.indexOf(p.id) >= 0; }); }).forEach(function (p) {
      fac.push({ id: 'ala_' + p.id, nome: 'Ala ideológica do ' + p.sigla, partidos: [p.id], tamanho: Math.round(p.cad * 0.3), pos: { e: p.pos.e * 1.4, s: p.pos.s * 1.3, a: p.pos.a, g: p.pos.g * 1.2 }, gosta: [], odeia: [], estilo: 'ideologica', desc: 'Militância mais convicta do partido, que pressiona a direção contra concessões.' });
    });
    fac.forEach(function (f) {
      var tot = U.sum(f.partidos, function (pid) { var p = U.byId(c.partidos, pid); return p ? p.cad : 0; }) || 1;
      f.frac = {};
      f.partidos.forEach(function (pid) { var p = U.byId(c.partidos, pid); if (p) f.frac[pid] = Math.min(0.85, f.tamanho / tot); });
      f.rel = j && j.pais === c.id ? Math.round(PG.leg.alinhamento(f.pos, j.pos) * 30) : 0;
      var pl = U.byId(c.partidos, U.pick(f.partidos)) || ord[0];
      var lider = npcNovo(G, c, pl, 'Coordenador(a) da ' + f.nome, 'camara', f.tamanho * 0.25, { faccao: f.id, liderFaccao: true, pos: { e: f.pos.e, s: f.pos.s, a: f.pos.a || 0, g: f.pos.g || 0 }, ganancia: f.estilo === 'fisiologica' ? 0.75 : 0.3 + U.rand() * 0.3 });
      f.lider = lider.id; c.politicos.push(lider);
    });
    c.faccoes = fac;
    relacoesIniciais(G, c);
  }

  function relacoesIniciais(G, c) {
    var j = G.jogador; if (!j || j.pais !== c.id) return;
    c.politicos.forEach(function (n) {
      n.rel = Math.round((n.partido === j.partido ? 25 : c.gov.coal.indexOf(n.partido) >= 0 === (c.gov.coal.indexOf(j.partido) >= 0) ? 5 : -8) + PG.leg.alinhamento(n.pos, j.pos) * 20);
    });
  }

  function membros(c, f, pid) { var p = U.byId(c.partidos, pid); return p ? Math.round((f.frac[pid] || 0) * p.cad) : 0; }

  // ================= votos com bancadas e acordos =================
  function probFaccao(G, c, f, bill) {
    var pol = PG.leg.polDe(bill);
    var x = PG.leg.alinhamento(pol.pos, f.pos, bill.revogar) * 2.6 * (1 - (bill.diluicao || 0));
    if (f.gosta.indexOf(bill.pol) >= 0) x += bill.revogar ? -1.8 : 1.8;
    if (f.odeia.indexOf(bill.pol) >= 0) x += bill.revogar ? 1.8 : -2;
    var autorGov = bill.autor.tipo === 'governo' || bill.autor.governo || bill.mp;
    if (f.estilo === 'fisiologica') x += autorGov ? (c.gov.coal.some(function (pid) { return f.partidos.indexOf(pid) >= 0; }) ? 0.9 : 0.2) + (c.cargosDistribuidos || 0) * 0.05 : 0;
    x += (bill.apoiosFac && bill.apoiosFac[f.id]) || 0;
    if (bill.autor.tipo === 'jogador' && G.jogador) x += (f.rel || 0) / 60;
    return U.sigmoid(x * 1.5);
  }

  // votos esperados de cada partido (sem sorteio)
  function esperado(G, c, bill, casa) {
    var res = {};
    c.partidos.forEach(function (pa) {
      var n = casa === 'senado' ? pa.sen : pa.cad; if (!n) { res[pa.id] = { n: 0, sim: 0 }; return; }
      var pr = PG.leg.apoioPartido(G, c, pa, bill);
      var fs = (c.faccoes || []).filter(function (f) { return f.frac[pa.id]; });
      var tot = U.sum(fs, function (f) { return f.frac[pa.id]; });
      var escala = tot > 0.9 ? 0.9 / tot : 1;
      var sim = n * pr * (1 - tot * escala);
      fs.forEach(function (f) { var m = n * f.frac[pa.id] * escala; sim += m * (0.65 * probFaccao(G, c, f, bill) + 0.35 * pr); });
      res[pa.id] = { n: n, sim: sim };
    });
    // acordos individuais e retaliações
    (c.politicos || []).forEach(function (np) {
      var r = res[np.partido]; if (!r || !r.n || (np.casa !== casa && !np.presidente)) return;
      var s = bill.npc && bill.npc[np.id];
      if (np.coagido && bill.autor.tipo === 'jogador') s = 1; // chantageado vota com quem tem o dossiê
      if (s) r.sim += s * Math.min(np.influencia, r.n);
      if (np.rancor > 50 && bill.autor.tipo === 'jogador') r.sim -= Math.min(np.influencia, r.n) * 0.5;
      r.sim = U.clamp(r.sim, 0, r.n);
    });
    return res;
  }

  // ================= negociação =================
  var OFERTAS = {
    cargo: { nome: 'Indicar aliado para cargo no governo', desc: 'Diretoria de estatal, superintendência regional ou secretaria. Legal, mas é "toma lá, dá cá".', poder: 'governo' },
    emenda: { nome: 'Liberar emendas para a base dele', desc: 'Verba para obras na região do parlamentar. Custa ao Tesouro.', poder: 'governo' },
    apoio_projeto: { nome: 'Prometer voto num projeto dele', desc: 'Ele vai cobrar. Quebrar a promessa gera retaliação.' },
    palanque: { nome: 'Apoio na eleição dele', desc: 'Palanque, presença em comício e recursos de campanha (60 mil).' },
    texto: { nome: 'Ceder no texto (desidratar o projeto)', desc: 'Reduz os efeitos da lei para ganhar quem é contra.' },
    dinheiro: { nome: 'Pagamento por fora', desc: 'Crime: corrupção ativa. Rende votos de quem é corruptível e deixa rastro.', ilegal: true },
    ameaca: { nome: 'Pressionar ou ameaçar', desc: 'Funciona se você tiver poder sobre ele. Se não, ele se volta contra você.' }
  };

  function temPoder(G, p) { var c = G.paises[p.pais]; return K().ehChefeGoverno(p, c) || K().temTipo(p, 'ministro') || K().temTipo(p, 'pres_casa'); }
  function ofertasDisponiveis(G, p, bill) {
    return Object.keys(OFERTAS).filter(function (k) {
      if (OFERTAS[k].poder === 'governo' && !temPoder(G, p)) return false;
      if (k === 'texto' && !bill) return false;
      return true;
    });
  }

  function valorOferta(G, p, n, k, c) {
    var f = n.faccao ? U.byId(c.faccoes, n.faccao) : null;
    var fis = (f && f.estilo === 'fisiologica') || U.byId(c.partidos, n.partido).ideo === 'centrao';
    switch (k) {
      case 'cargo': return 25 + n.ganancia * 45 + (fis ? 20 : 0);
      case 'emenda': return 18 + n.ganancia * 25 + (fis ? 10 : 0);
      case 'apoio_projeto': return 14 + (1 - n.ganancia) * 10;
      case 'palanque': return 8 + n.ambicao * 25;
      case 'texto': return 0; // calculado à parte
      case 'dinheiro': return n.ganancia < 0.35 ? -40 : 15 + n.ganancia * 110;
      case 'ameaca': return (K().ehChefeGoverno(p, c) || n.recebeu || n.investigado) ? 35 : -35;
    }
    return 0;
  }

  function resistencia(G, p, n, bill, sentido, c) {
    var need = 22 - n.rel / 3;
    if (bill) {
      var pol = PG.leg.polDe(bill);
      var al = PG.leg.alinhamento(pol.pos, n.pos, bill.revogar) * (sentido === 'contra' ? -1 : 1);
      need += Math.max(0, -al) * 65 - Math.max(0, al) * 25;
      var ap = bill.apoioPublico != null ? bill.apoioPublico : 50;
      if ((sentido !== 'contra' && ap < 40) || (sentido === 'contra' && ap > 60)) need += 12;
      var govBill = bill.autor.tipo === 'governo' || bill.autor.governo;
      if (govBill && sentido !== 'contra' && c.gov.coal.indexOf(n.partido) < 0) need += 12;
      var f = n.faccao ? U.byId(c.faccoes, n.faccao) : null;
      if (f && f.odeia.indexOf(bill.pol) >= 0 && sentido !== 'contra') need += 25;
    }
    if (n.rancor > 40) need += n.rancor / 2;
    need += (60 - (p.cred != null ? p.cred : 60)) / 3; // quem não cumpre promessas tem palavra mais barata
    return need;
  }

  // ofertas: lista de chaves · retorna {ok, msg, contra}
  function negociar(G, npcId, billId, ofertas, sentido) {
    var p = G.jogador, c = G.paises[p.pais], n = U.byId(c.politicos, npcId);
    var bill = billId ? U.byId(c.projetos, billId) : null;
    if (!n) return { erro: 'Político não encontrado.' };
    var valor = 0, ilegal = false;
    ofertas.forEach(function (k) {
      if (k === 'texto' && bill) { var al = PG.leg.alinhamento(PG.leg.polDe(bill).pos, n.pos, bill.revogar); valor += Math.max(0, -al) * 45 + 5; }
      else valor += valorOferta(G, p, n, k, c);
      if (OFERTAS[k].ilegal) ilegal = true;
    });
    var need = resistencia(G, p, n, bill, sentido, c);
    lembrar(G, n, 'Negociação' + (bill ? ' sobre "' + PG.leg.nomeProjeto(bill) + '"' : '') + ': ofertas ' + ofertas.map(function (k) { return OFERTAS[k].nome.toLowerCase(); }).join(', '), 0);
    // corruptível honesto denuncia
    if (ilegal && n.real) { n.rel -= 10; return { ok: false, msg: n.nome + ' recusou na hora e encerrou a conversa. (Pessoas reais nunca aceitam ilegalidades no jogo.)' }; }
    if (ilegal && n.ganancia < 0.35) {
      n.rel -= 35; n.rancor += 50;
      if (U.chance(0.45)) {
        denuncia(G, n, 'Deputado(a) ' + n.nome + ' (' + sigla(c, n.partido) + ') denuncia ter recebido oferta de dinheiro de ' + p.nome + '.');
        return { ok: false, msg: n.nome + ' recusou ofendido(a) e foi à imprensa denunciar a oferta.' };
      }
      return { ok: false, msg: n.nome + ' recusou com frieza. Não vai esquecer.' };
    }
    if (ofertas.indexOf('ameaca') >= 0 && valorOferta(G, p, n, 'ameaca', c) < 0) {
      n.rel -= 30; n.rancor += 45; lembrar(G, n, 'Foi ameaçado(a)', -30);
      if (U.chance(0.4)) PG.mundo.noticia(G, c.id, n.nome + ' (' + sigla(c, n.partido) + ') acusa ' + p.nome + ' de tentar intimidá-lo(a).', 'jogador');
      return { ok: false, msg: 'A ameaça não colou. ' + n.nome + ' agora trabalha contra você.' };
    }
    if (valor >= need) {
      aplicaAcordo(G, p, c, n, bill, ofertas, sentido);
      return { ok: true, msg: n.nome + ' fechou acordo' + (bill ? ' e vai ' + (sentido === 'contra' ? 'votar contra' : 'votar a favor') + (n.liderBancada ? ', orientando a bancada' : n.liderFaccao ? ' e levar a bancada temática junto' : '') : '') + '.' };
    }
    if (valor >= need * 0.7) {
      var faltam = ofertasDisponiveis(G, p, bill).filter(function (k) { return ofertas.indexOf(k) < 0 && k !== 'ameaca' && k !== 'dinheiro'; })
        .sort(function (a, b) { return valorOferta(G, p, n, b, c) - valorOferta(G, p, n, a, c); });
      var pede = faltam[0];
      return { ok: false, contra: pede, msg: n.nome + ' diz que topa se você também ' + (pede ? '"' + OFERTAS[pede].nome.toLowerCase() + '"' : 'oferecer mais') + '.' };
    }
    n.rel -= 3;
    return { ok: false, msg: n.nome + ' não aceitou. A distância entre vocês é grande (precisaria de muito mais).' };
  }

  function aplicaAcordo(G, p, c, n, bill, ofertas, sentido) {
    var s = sentido === 'contra' ? -1 : 1;
    if (bill) {
      bill.npc = bill.npc || {}; bill.npc[n.id] = s;
      if (n.liderBancada) { bill.apoios[n.partido] = (bill.apoios[n.partido] || 0) + 0.7 * s; }
      if (n.liderFaccao) { bill.apoiosFac = bill.apoiosFac || {}; bill.apoiosFac[n.faccao] = (bill.apoiosFac[n.faccao] || 0) + 0.9 * s; }
      bill.acordos = (bill.acordos || []).concat([{ npc: n.id, sentido: s, t: G.t }]);
    }
    ofertas.forEach(function (k) {
      if (k === 'cargo') { c.cargosDistribuidos = (c.cargosDistribuidos || 0) + 1; c.aprovExtra = (c.aprovExtra || 0) - 0.3; p.risco += 0.01; }
      if (k === 'emenda') { c.extra = c.extra || {}; c.extra.def = (c.extra.def || 0) + 0.03; }
      if (k === 'palanque') p.fundos = Math.max(0, p.fundos - 60);
      if (k === 'apoio_projeto') promessa(G, p, n, 'voto', 'Votar a favor do próximo projeto de ' + n.nome);
      if (k === 'texto' && bill) bill.diluicao = Math.min(0.6, (bill.diluicao || 0) + 0.25);
      if (k === 'dinheiro') {
        var v = U.rint(80, 220); p.fundos = Math.max(0, p.fundos - v); p.risco += 0.12; n.recebeu = true;
        p.provas = (p.provas || []).concat([{ t: G.t, tipo: 'pagamento', npc: n.id, valor: v }]);
        p.rep -= 4;
      }
      if (k === 'ameaca') { n.rancor += 25; n.rel -= 10; }
    });
    n.rel += 6; n.credor = Math.max(0, n.credor - 1);
    lembrar(G, n, 'Fechou acordo' + (bill ? ' em "' + PG.leg.nomeProjeto(bill) + '"' : ''), 6);
    K().limites(p);
  }

  function promessa(G, p, n, tipo, txt, extra) {
    p.promessas = p.promessas || [];
    var pr = { id: U.uid('pr'), npc: n.id, tipo: tipo, txt: txt, t: G.t, prazo: G.t + 12, estado: 'aberta' };
    if (extra) for (var k in extra) pr[k] = extra[k];
    p.promessas.push(pr);
    if (tipo === 'voto') n.querVoto = true;
    return pr;
  }

  function lembrar(G, n, txt, delta) { n.memoria.unshift({ t: G.t, txt: txt, d: delta }); if (n.memoria.length > 12) n.memoria.length = 12; }
  function sigla(c, pid) { var p = U.byId(c.partidos, pid); return p ? p.sigla : '?'; }

  function denuncia(G, n, txt) {
    var p = G.jogador;
    PG.mundo.noticia(G, p.pais, txt, 'jogador', { peso: 1, valencia: -1.2 });
    p.risco += 0.1; p.rep -= 8;
    if (!p.investigacao) abrirInvestigacao(G, p, 'imprensa', 0.5);
  }

  // ================= votação do jogador e promessas =================
  function aposVoto(G, bill, voto) {
    var p = G.jogador, c = G.paises[p.pais];
    // facções a que o jogador pertence
    (p.faccoes || []).forEach(function (fid) {
      var f = U.byId(c.faccoes || [], fid); if (!f) return;
      var pr = probFaccao(G, c, f, bill), orient = pr > 0.5 ? 'sim' : 'nao';
      if ((voto === 'sim' || voto === 'nao') && voto !== orient) { f.rel -= 10; if (f.rel < -30) { p.faccoes = p.faccoes.filter(function (x) { return x !== fid; }); K().registro(G, p, 'Você foi afastado(a) da ' + f.nome + ' por votar contra a pauta da bancada.'); } }
      else f.rel += 2;
    });
    // bancadas temáticas observam
    (c.faccoes || []).forEach(function (f) {
      if (f.gosta.indexOf(bill.pol) >= 0) f.rel += (voto === 'sim') === !bill.revogar ? 3 : -4;
      if (f.odeia.indexOf(bill.pol) >= 0) f.rel += (voto === 'nao') === !bill.revogar ? 3 : -4;
    });
    // lobista que pagou espera o voto
    (p.promessas || []).forEach(function (pr) {
      if (pr.estado !== 'aberta' || pr.tipo !== 'lobby' || pr.pol !== bill.pol || (voto !== 'sim' && voto !== 'nao')) return;
      var aFavor = (voto === 'sim') !== !!bill.revogar;
      if (aFavor === (pr.sentido === 'favor')) pr.estado = 'cumprida';
      else { pr.estado = 'quebrada'; p.risco += 0.05; if (U.chance(0.35)) { PG.mundo.noticia(G, c.id, 'Lobista contrariado vaza à imprensa mensagens com ' + p.nome + '.', 'jogador', { peso: 1, valencia: -1.2 }); if (!p.investigacao) abrirInvestigacao(G, p, 'imprensa', 0.55); } }
    });
    // promessa de voto cobrada
    (p.promessas || []).forEach(function (pr) {
      if (pr.estado !== 'aberta' || pr.bill !== bill.id) return;
      var n = U.byId(c.politicos, pr.npc);
      if (voto === 'sim') { pr.estado = 'cumprida'; if (n) { n.rel += 8; n.deve += 1; lembrar(G, n, 'Você cumpriu a palavra', 8); } }
      else { pr.estado = 'quebrada'; if (n) traicaoDoJogador(G, n, 'quebrou a promessa de votar no projeto dele'); }
    });
  }

  function traicaoDoJogador(G, n, oque) {
    var p = G.jogador, c = G.paises[p.pais];
    n.rel -= 40; n.rancor = Math.min(100, n.rancor + 55); lembrar(G, n, 'Você ' + oque, -40);
    if (PG.meta) PG.meta.marco(G, 'traiu ' + n.nome + ': ' + oque);
    PG.mundo.noticia(G, c.id, n.nome + ' (' + sigla(c, n.partido) + ') acusa ' + p.nome + ' de traição: "' + U.pick(['Palavra aqui vale ouro. Isso não fica assim.', 'Acordo é acordo. A bancada vai cobrar.', 'Quem trai uma vez trai sempre.']) + '"', 'jogador', { valencia: -0.6 });
    var f = n.faccao ? U.byId(c.faccoes, n.faccao) : null; if (f) f.rel -= 15;
    c.politicos.forEach(function (o) { if (o !== n && o.partido === n.partido) o.rel -= 5; });
  }

  // ================= mês =================
  function mes(G) {
    var p = G.jogador; if (!p || p.aposentado) return;
    var c = G.paises[p.pais];
    if (!c.politicos) iniciar(G, c);
    // NPCs com acordo podem trair na hora H
    c.projetos.forEach(function (b) {
      if (b.estado !== 'tramitando' || b.proxVotacao !== G.t || !b.npc) return;
      Object.keys(b.npc).forEach(function (id) {
        var n = U.byId(c.politicos, id); if (!n) return;
        var oposicaoForte = Math.abs(PG.leg.alinhamento(PG.leg.polDe(b).pos, n.pos, b.revogar)) > 0.5;
        if (U.chance((1 - n.lealdade) * (oposicaoForte ? 0.35 : 0.15) * (PG.meta ? PG.meta.dif(G).traicao : 1))) {
          delete b.npc[id];
          p.partidoRel -= 0;
          K().registro(G, p, n.nome + ' (' + sigla(c, n.partido) + ') roeu o acordo e mudou o voto em "' + PG.leg.nomeProjeto(b) + '".');
          PG.mundo.noticia(G, c.id, 'Na hora da votação, ' + n.nome + ' (' + sigla(c, n.partido) + ') abandona acordo com ' + p.nome + '.', 'jogador', { valencia: -0.4 });
          n.rel -= 10;
        }
      });
    });
    // NPC cobra voto prometido: apresenta um projeto e marca a promessa
    (p.promessas || []).forEach(function (pr) {
      if (pr.estado !== 'aberta') return;
      var n = U.byId(c.politicos, pr.npc);
      if (pr.tipo === 'voto' && !pr.bill && n && U.chance(0.25)) {
        var pa = U.byId(c.partidos, n.partido);
        var esc = PG.POLITICAS.filter(function (x) { return !PG.leg.validar(G, c, x.id, !!c.leis[x.id], {}); })
          .map(function (x) { return { x: x, a: PG.leg.alinhamento(x.pos, n.pos, !!c.leis[x.id]) + U.rand() * 0.3 }; }).sort(function (a, b) { return b.a - a.a; })[0];
        if (esc) {
          var b = PG.leg.criar(G, c, esc.x.id, !!c.leis[esc.x.id], { tipo: 'partido', nome: n.nome + ' (' + pa.sigla + ')', partido: pa.id });
          pr.bill = b.id; b.cobradoPor = n.id;
          novoRecado(G, { de: n.id, tipo: 'cobranca', titulo: 'Hora de pagar o favor', texto: n.nome + ' apresentou "' + PG.leg.nomeProjeto(b) + '" e lembra que você prometeu o voto. Votação em ' + U.dataLonga(b.proxVotacao) + '.', opcoes: [{ txt: 'Confirmar que vai votar a favor', acao: 'ok' }] });
        }
      }
      if (pr.prazo <= G.t && pr.estado === 'aberta' && !pr.bill) { pr.estado = 'expirada'; }
    });
    // retaliações
    c.politicos.forEach(function (n) {
      if (n.rancor > 45 && U.chance(0.12)) retaliar(G, n);
      n.rancor = Math.max(0, n.rancor - 3);
      n.rel = U.clamp(n.rel, -100, 100);
    });
    (c.faccoes || []).forEach(function (f) { f.rel = U.clamp(f.rel * 0.99, -100, 100); });
    // escândalos de NPCs (os gananciosos caem mais) e delações
    if (U.chance(0.05)) {
      var alvo = c.politicos.filter(function (x) { return !x.real; }).sort(function (a, b) { return b.ganancia - a.ganancia + U.gauss() * 0.3; })[0];
      if (alvo && !alvo.investigado) {
        alvo.investigado = G.t;
        var op = 'Operação ' + U.pick(PG.NOMES_OPERACAO);
        PG.mundo.noticia(G, c.id, op + ': Polícia faz buscas em endereços de ' + alvo.nome + ' (' + sigla(c, alvo.partido) + '), ' + alvo.cargo.toLowerCase() + '.', 'npc');
        if (alvo.recebeu && U.chance(0.25 + (1 - alvo.lealdade) * 0.4)) {
          K().registro(G, p, alvo.nome + ' fechou acordo de delação premiada e citou você.');
          PG.mundo.noticia(G, c.id, 'Delação de ' + alvo.nome + ' cita pagamentos feitos por ' + p.nome + '.', 'jogador', { peso: 1, valencia: -1.5 });
          p.risco += 0.2; abrirInvestigacao(G, p, 'inquerito', 0.75);
        }
      }
    }
    investigacaoMes(G, p, c);
    gerarRecados(G, p, c);
    if (G.recados) G.recados = G.recados.filter(function (r) { return !r.resolvido && r.expira >= G.t; }).slice(0, 12);
  }

  function retaliar(G, n) {
    var p = G.jogador, c = G.paises[p.pais];
    var r = U.rand();
    if (r < 0.4) {
      PG.mundo.noticia(G, c.id, 'Bastidores: ' + n.nome + ' (' + sigla(c, n.partido) + ') distribui a jornalistas críticas a ' + p.nome + ': "' + U.pick(['Só pensa na própria carreira.', 'Não tem palavra.', 'Está isolado(a) no Congresso.', 'Faz política com chantagem.']) + '"', 'jogador', { valencia: -0.8 });
      K().registro(G, p, n.nome + ' passou a atacar você na imprensa.');
    } else if (r < 0.7) {
      c.projetos.forEach(function (b) { if (b.estado === 'tramitando' && b.autor.tipo === 'jogador') { b.apoios[n.partido] = (b.apoios[n.partido] || 0) - 0.4; } });
      K().registro(G, p, n.nome + ' passou a orientar a bancada contra os seus projetos.');
    } else if ((p.provas || []).length && U.chance(0.6)) {
      K().registro(G, p, n.nome + ' entregou à imprensa informações sobre seus acordos por fora.');
      PG.mundo.noticia(G, c.id, 'Reportagem revela pagamentos suspeitos ligados a ' + p.nome + '. Fonte: aliado rompido.', 'jogador', { peso: 1, valencia: -1.4 });
      p.risco += 0.1; if (!p.investigacao) abrirInvestigacao(G, p, 'imprensa', 0.6);
    } else {
      K().registro(G, p, n.nome + ' pediu ao Conselho de Ética que investigue sua conduta.');
      PG.mundo.noticia(G, c.id, n.nome + ' protocola representação contra ' + p.nome + ' no Conselho de Ética.', 'jogador', { valencia: -0.5 });
      p.prest -= 2;
    }
    n.rancor -= 20;
    K().limites(p);
  }

  // ================= investigação =================
  function abrirInvestigacao(G, p, fase, gravidade) {
    var c = G.paises[p.pais];
    if (p.investigacao) { p.investigacao.gravidade = Math.min(1, p.investigacao.gravidade + 0.15); return; }
    var foro = c.id === 'br' && p.mandato && ['leg_nac', 'leg_sup', 'chefe_ambos'].indexOf(K().cargoDef(p.pais, p.mandato.cargo).tipo) >= 0;
    p.investigacao = { nome: 'Operação ' + U.pick(PG.NOMES_OPERACAO), fase: fase, desde: G.t, gravidade: gravidade || 0.4, defesa: 0, foro: foro };
    var txt = fase === 'imprensa' ? 'Jornalistas investigam ' + p.nome + '.' : p.investigacao.nome + ': Polícia cumpre mandados contra ' + p.nome + '.';
    PG.mundo.noticia(G, p.pais, txt, 'jogador', { peso: 1, valencia: -1.3 });
    K().registro(G, p, txt + (foro ? ' Por ter foro privilegiado, o caso vai ao Supremo.' : ''));
    p.pop -= 6; p.rep -= 10; p.investigado = G.t;
    K().limites(p);
  }

  function investigacaoMes(G, p, c) {
    // jornalismo investigativo e órgãos de controle
    if (!p.investigacao && p.risco > 0 && U.chance(p.risco * 0.04 + p.fama / 4000)) abrirInvestigacao(G, p, U.chance(0.5) ? 'imprensa' : 'inquerito', U.clamp(p.risco, 0.2, 0.9));
    var inv = p.investigacao; if (!inv) return;
    var dur = G.t - inv.desde;
    var prazo = { imprensa: 3, inquerito: 6, denuncia: 3, julgamento: inv.foro ? 12 : 6 }[inv.fase];
    if (dur < prazo) return;
    inv.desde = G.t;
    var culpa = U.clamp(inv.gravidade * 0.8 + Math.min(1, p.risco) * 0.3 - inv.defesa * 0.12, 0.03, 0.95);
    if (inv.fase === 'imprensa') { if (U.chance(culpa)) { inv.fase = 'inquerito'; PG.mundo.noticia(G, p.pais, 'Ministério Público abre inquérito sobre ' + p.nome + ' após reportagens (' + inv.nome + ').', 'jogador', { valencia: -1 }); } else { arquivar(G, p, 'A apuração jornalística não encontrou provas.'); } return; }
    if (inv.fase === 'inquerito') { if (U.chance(culpa)) { inv.fase = 'denuncia'; PG.sis.checaCorrupcao(G); PG.sis.capital(G, -10, 'denúncia do Ministério Público'); PG.mundo.noticia(G, p.pais, 'Procuradoria denuncia ' + p.nome + ' por corrupção e lavagem de dinheiro.', 'jogador', { peso: 1, valencia: -1.5 }); p.pop -= 6; } else arquivar(G, p, 'Inquérito arquivado por falta de provas.'); return; }
    if (inv.fase === 'denuncia') { inv.fase = 'julgamento'; PG.mundo.noticia(G, p.pais, (inv.foro ? c.def.corte : 'Justiça') + ' aceita a denúncia: ' + p.nome + ' vira réu(ré).', 'jogador', { valencia: -1.2 }); return; }
    if (inv.fase === 'julgamento') {
      if (U.chance(culpa)) {
        K().registro(G, p, 'Condenação: você perde o cargo e fica inelegível por 8 anos' + (c.id === 'br' ? ' (Lei da Ficha Limpa)' : '') + '.');
        PG.mundo.noticia(G, p.pais, p.nome + ' é condenado(a) por corrupção.', 'jogador', { peso: 1, valencia: -2 });
        if (p.mandato) K().encerra(G, p, 'mandato'); if (p.funcao) K().encerra(G, p, 'funcao');
        p.inelegivelAte = G.t + 96; p.prest -= 20; p.candidatura = null; p.lider = false; p.investigacao = null; p.investigado = false; p.risco *= 0.3;
      } else arquivar(G, p, 'Absolvição: o tribunal considerou as provas insuficientes.');
    }
  }
  function arquivar(G, p, txt) { K().registro(G, p, txt); PG.mundo.noticia(G, p.pais, p.nome + ': ' + txt, 'jogador', { valencia: 0.6 }); p.investigacao = null; p.investigado = false; p.rep += 5; p.risco *= 0.6; K().limites(p); }

  function defesa(G, tipo) {
    var p = G.jogador, inv = p.investigacao, c = G.paises[p.pais];
    if (!inv) return { erro: 'Não há investigação contra você.' };
    if (tipo === 'advogados') { if (p.fundos < 120) return { erro: 'Precisa de 120 mil.' }; p.fundos -= 120; inv.defesa += 1; return { msg: 'Escritório de criminalistas contratado. Suas chances melhoram.' }; }
    if (tipo === 'publico') { p.pop += p.rep > 50 ? 3 : -2; return { msg: 'Você foi às redes negar tudo e falar em perseguição. A base acreditou' + (p.rep > 50 ? '.' : ' pouco.') }; }
    if (tipo === 'interferir') {
      if (!K().ehChefeGoverno(p, c)) return { erro: 'Só o chefe de governo nomeia a direção da polícia e da procuradoria.' };
      inv.gravidade -= 0.25; c.aprovExtra = (c.aprovExtra || 0) - 8; p.rep -= 15;
      PG.mundo.noticia(G, c.id, 'Troca no comando da polícia e da procuradoria é vista como interferência para proteger ' + p.nome + '.', 'jogador', { peso: 1, valencia: -1.6 });
      if (c.def.sistema === 'presidencial') c.pedidoImpeachment = true;
      return { msg: 'Você trocou o comando da investigação. O caso esfriou, mas a oposição pede seu impeachment.' };
    }
    if (tipo === 'delatar') {
      var citados = (p.provas || []).map(function (x) { return U.byId(c.politicos, x.npc); }).filter(Boolean);
      citados.forEach(function (n) { n.investigado = G.t; n.rancor = 100; n.rel = -100; lembrar(G, n, 'Você o(a) delatou', -100); });
      PG.mundo.noticia(G, c.id, p.nome + ' fecha delação premiada e entrega ' + (citados.length ? citados.map(function (n) { return n.nome; }).join(', ') : 'empresários e operadores') + '.', 'jogador', { peso: 1, valencia: -1 });
      if (p.mandato) K().encerra(G, p, 'mandato'); if (p.funcao) K().encerra(G, p, 'funcao');
      p.inelegivelAte = G.t + 96; p.investigacao = null; p.investigado = false; p.provas = []; p.risco = 0; p.prest -= 25; p.partidoRel = 5;
      K().limites(p);
      return { msg: 'Delação homologada: você evita a prisão, mas perde o cargo, fica inelegível e vira pária no meio político.' };
    }
    return { erro: 'Opção inválida.' };
  }

  // ================= recados =================
  function novoRecado(G, r) {
    G.recados = G.recados || [];
    r.id = U.uid('rc'); r.t = G.t; r.expira = r.expira || G.t + 2;
    G.recados.unshift(r);
  }

  function gerarRecados(G, p, c) {
    if ((G.recados || []).filter(function (r) { return !r.resolvido; }).length >= 4 || !U.chance(0.55)) return;
    var opcoes = [];
    var poder = temPoder(G, p);
    var fis = c.politicos.filter(function (n) { return n.ganancia > 0.55 && !n.real; });
    var aberto = c.projetos.filter(function (b) { return b.estado === 'tramitando'; });
    var vota = !!K().casaDoJogador(p);
    if (poder && fis.length) opcoes.push('pedido_cargo');
    if (vota && aberto.length) opcoes.push('oferta_governo', 'pedido_voto', 'lobby');
    if (vota) opcoes.push('convite_faccao');
    if ((p.provas || []).length) opcoes.push('chantagem');
    if (p.mandato || p.funcao) opcoes.push('lobby');
    // recados variados do dia a dia (montados com nomes, lugares e projetos do jogo)
    var variados = recadosVariados(G, p, c);
    if (variados.length && (!opcoes.length || U.chance(0.6))) { novoRecado(G, U.pick(variados)); return; }
    if (!opcoes.length) return;
    var tipo = U.pick(opcoes);
    var art = c.politicos.filter(function (n) { return n.articulador; })[0];
    if (tipo === 'pedido_cargo') {
      var n = U.pick(fis);
      var cargo = U.pick(['uma diretoria na estatal de energia', 'a superintendência regional da saúde', 'a presidência do fundo de desenvolvimento regional', 'a secretaria-executiva de um ministério', 'a diretoria de engenharia dos portos']);
      novoRecado(G, { de: n.id, tipo: tipo, titulo: n.nome + ' quer ' + cargo, texto: n.nome + ' (' + sigla(c, n.partido) + ', influência sobre ' + n.influencia + ' votos) pede para indicar o nome de ' + cargo + '. Em troca, promete apoio nas próximas votações.',
        opcoes: [{ txt: 'Nomear o indicado', acao: 'cargo' }, { txt: 'Nomear, mas exigir "porteira fechada" sob seu controle', acao: 'cargo_controle' }, { txt: 'Recusar', acao: 'recusar' }] });
    } else if (tipo === 'oferta_governo' && art && !K().ehChefeGoverno(p, c)) {
      var b = U.pick(aberto.filter(function (x) { return x.autor.tipo === 'governo'; }).concat(aberto)).id;
      var bb = U.byId(c.projetos, b);
      novoRecado(G, { de: art.id, tipo: tipo, bill: b, titulo: 'O governo quer seu voto', texto: art.nome + ', ' + art.cargo.toLowerCase() + ', oferece liberar emendas para a sua base se você votar a favor de "' + PG.leg.nomeProjeto(bb) + '".',
        opcoes: [{ txt: 'Aceitar as emendas e prometer o voto', acao: 'emenda_voto' }, { txt: 'Recusar', acao: 'recusar' }] });
    } else if (tipo === 'pedido_voto') {
      var b2 = U.pick(aberto), autor = c.politicos.filter(function (n2) { return n2.partido === b2.autor.partido; })[0] || U.pick(c.politicos);
      novoRecado(G, { de: autor.id, tipo: tipo, bill: b2.id, titulo: autor.nome + ' pede seu voto', texto: autor.nome + ' (' + sigla(c, autor.partido) + ') pede que você vote a favor de "' + PG.leg.nomeProjeto(b2) + '" e diz que ficará devendo um favor.',
        opcoes: [{ txt: 'Prometer o voto', acao: 'prometer' }, { txt: 'Dizer que vai pensar', acao: 'nada' }, { txt: 'Recusar', acao: 'recusar' }] });
    } else if (tipo === 'lobby') {
      var L = U.pick(PG.LOBBIES), valor = U.rint(L.valor[0], L.valor[1]);
      var alvo = L.quer || L.contra, pol = PG.eco.POL[alvo];
      novoRecado(G, { de: null, lobby: L.id, tipo: tipo, valor: valor, pol: alvo, sentido: L.quer ? 'favor' : 'contra', titulo: 'Proposta de um lobista', texto: 'O representante de uma ' + L.nome.toLowerCase() + ' pede seu empenho ' + (L.quer ? 'a favor de' : 'contra') + ' "' + pol.nome + '". Oferece ' + valor + ' mil "para a campanha", sem registro oficial.',
        opcoes: [{ txt: 'Aceitar o dinheiro (caixa dois)', acao: 'propina' }, { txt: 'Aceitar só doação oficial declarada', acao: 'doacao' }, { txt: 'Recusar', acao: 'recusar' }, { txt: 'Recusar e denunciar à polícia', acao: 'denunciar' }] });
    } else if (tipo === 'convite_faccao') {
      var fs = (c.faccoes || []).filter(function (f) { return (p.faccoes || []).indexOf(f.id) < 0 && f.partidos.indexOf(p.partido) >= 0 && PG.leg.alinhamento(f.pos, p.pos) > 0.15; });
      if (!fs.length) return;
      var f = U.pick(fs), lid = U.byId(c.politicos, f.lider);
      novoRecado(G, { de: lid && lid.id, faccao: f.id, tipo: tipo, titulo: 'Convite: ' + f.nome, texto: (lid ? lid.nome : 'A coordenação') + ' convida você a integrar a ' + f.nome + '. ' + f.desc + ' Membros votam com a bancada nos temas dela.',
        opcoes: [{ txt: 'Entrar na bancada', acao: 'entrar_faccao' }, { txt: 'Agradecer e recusar', acao: 'nada' }] });
    } else if (tipo === 'chantagem') {
      var prova = U.pick(p.provas), n3 = U.byId(c.politicos, prova.npc) || U.pick(c.politicos);
      novoRecado(G, { de: n3.id, tipo: tipo, titulo: 'Um recado ameaçador', texto: n3.nome + ' manda dizer que "sabe do pagamento" e quer ' + U.pick(['uma nomeação para um aliado', 'seu apoio incondicional nas próximas votações', '150 mil para "custos"']) + '. Caso contrário, vai falar com a imprensa.',
        opcoes: [{ txt: 'Ceder à chantagem', acao: 'ceder' }, { txt: 'Enfrentar', acao: 'enfrentar' }] });
    }
  }

  function recadosVariados(G, p, c) {
    var L = [], base = p.mandato && p.mandato.base || p.base;
    var aberto = c.projetos.filter(function (b) { return b.estado === 'tramitando'; });
    var npcs = (c.politicos || []).filter(function (n) { return n.nome !== p.nome; });
    var gov = npcs.filter(function (n) { return n.papel === 'governador'; });
    var J = PG.imprensa.jornaisPais(c.id), jornal = U.pick((J.nacional || []).concat(PG.imprensa.regionais(c.id, base)));
    var prefeito = U.nome(c.def.lang), valor = U.rint(2, 30);
    L.push({ remetente: 'Prefeito(a) ' + prefeito, tipo: 'v', titulo: 'Prefeito(a) pede socorro', texto: prefeito + ', prefeito(a) de uma cidade de ' + base + ', diz que o posto de saúde vai fechar se não chegarem R$ ' + valor + ' milhões até o fim do ano e pede sua intervenção junto ao governo.',
      opcoes: [{ txt: 'Ir pessoalmente ao ministério', acao: 'ef', ef: { pop: 3, grupos: { pobres: 3, apos: 2 }, pa: -1, noticia: { txt: p.nome + ' leva ao ministério o pedido de socorro de cidade de ' + base + '.', valencia: 0.6 } } }, { txt: 'Prometer ajudar depois', acao: 'ef', ef: { pop: -1 } }, { txt: 'Dizer que não é sua atribuição', acao: 'ef', ef: { pop: -3, grupos: { pobres: -3 } } }] });
    if (jornal) L.push({ remetente: 'Repórter do ' + jornal.nome, tipo: 'v', titulo: 'Pedido de entrevista', texto: 'Uma repórter do ' + jornal.nome + ' (' + (jornal.lean < -0.3 ? 'linha de esquerda' : jornal.lean > 0.3 ? 'linha de direita' : 'linha de centro') + ') quer uma entrevista exclusiva sobre ' + (aberto.length ? '"' + PG.leg.nomeProjeto(U.pick(aberto)) + '"' : 'seus planos para a próxima eleição') + '.',
      opcoes: [{ txt: 'Dar a entrevista', acao: 'entrevista', jornal: jornal.nome }, { txt: 'Mandar só uma nota', acao: 'ef', ef: { fama: 1 } }, { txt: 'Recusar', acao: 'ef', ef: { fama: -1, rep: -1 } }] });
    L.push({ remetente: 'Central sindical', tipo: 'v', titulo: 'Convite para ato de trabalhadores', texto: 'As centrais sindicais fazem ato em ' + base + ' contra ' + U.pick(['a terceirização irrestrita', 'o corte no seguro-desemprego', 'a demissão em massa numa montadora', 'a precarização de entregadores de aplicativo']) + ' e querem você no palanque.',
      opcoes: [{ txt: 'Discursar no ato', acao: 'ef', ef: { grupos: { trab: 6, serv: 3, empr: -4 }, fama: 2, pa: -1 } }, { txt: 'Mandar uma nota de apoio', acao: 'ef', ef: { grupos: { trab: 2 } } }, { txt: 'Recusar', acao: 'ef', ef: { grupos: { trab: -4, empr: 2 } } }] });
    L.push({ remetente: 'Federação das indústrias', tipo: 'v', titulo: 'Jantar com empresários', texto: 'A federação das indústrias oferece um jantar fechado com 40 empresários de ' + base + ' para "ouvir suas propostas". Muitos costumam doar a campanhas.',
      opcoes: [{ txt: 'Ir e defender redução de impostos', acao: 'ef', ef: { grupos: { empr: 6, merc: 3, trab: -2 }, fundos: 60, pa: -1 } }, { txt: 'Ir e cobrar investimento e empregos', acao: 'ef', ef: { grupos: { empr: 1, trab: 2 }, fundos: 20, prest: 1, pa: -1 } }, { txt: 'Recusar o convite', acao: 'ef', ef: { grupos: { empr: -3 } } }] });
    L.push({ remetente: 'Liderança religiosa', tipo: 'v', titulo: 'Convite para culto com 5 mil fiéis', texto: 'Um bispo com grande rebanho em ' + base + ' convida você para falar num culto e pede seu compromisso contra ' + U.pick(['a legalização do aborto', 'a descriminalização das drogas', 'a educação sexual nas escolas']) + '.',
      opcoes: [{ txt: 'Ir e assumir o compromisso', acao: 'ef', ef: { grupos: { relig: 8, jovens: -4 }, fama: 2, pa: -1 } }, { txt: 'Ir, mas sem compromisso', acao: 'ef', ef: { grupos: { relig: 2 }, pa: -1 } }, { txt: 'Recusar', acao: 'ef', ef: { grupos: { relig: -5, jovens: 2 } } }] });
    if (npcs.length) { var col = U.pick(npcs.filter(function (n) { return n.partido !== p.partido; }).concat(npcs)); var oque = U.pick(['uma CPI sobre contratos de obras de saneamento', 'uma PEC que amplia as emendas parlamentares', 'um requerimento de urgência para ' + (aberto.length ? '"' + PG.leg.nomeProjeto(U.pick(aberto)) + '"' : 'um projeto de segurança')]);
      L.push({ de: col.id, remetente: col.nome, tipo: 'v', titulo: 'Pedido de assinatura', texto: col.nome + ' (' + sigla(c, col.partido) + ') pede sua assinatura em ' + oque + '. Diz que retribui quando você precisar.',
        opcoes: [{ txt: 'Assinar', acao: 'ef', ef: (function () { var e = { npc: {} }; e.npc[col.id] = 10; e.partido = col.partido === p.partido ? 2 : -3; return e; })() }, { txt: 'Não assinar', acao: 'ef', ef: (function () { var e = { npc: {} }; e.npc[col.id] = -6; return e; })() }] }); }
    if (gov.length) { var gv = U.pick(gov); L.push({ de: gv.id, remetente: gv.nome, tipo: 'v', titulo: gv.nome + ' quer você por perto', texto: gv.nome + ', ' + gv.cargo.toLowerCase() + ', convida você para a inauguração de ' + U.pick(['um hospital regional', 'uma linha de metrô', 'uma escola técnica', 'uma rodovia duplicada']) + ' e quer posar ao seu lado.',
      opcoes: [{ txt: 'Ir e aparecer na foto', acao: 'ef', ef: (function () { var e = { npc: {}, fama: 2, pa: -1 }; e.npc[gv.id] = 10; if (gv.partido !== p.partido) e.partido = -3; return e; })() }, { txt: 'Mandar um assessor', acao: 'ef', ef: (function () { var e = { npc: {} }; e.npc[gv.id] = -3; return e; })() }] }); }
    L.push({ remetente: 'Embaixada estrangeira', tipo: 'v', titulo: 'Convite para missão oficial', texto: 'A embaixada de ' + U.pick(['Alemanha', 'China', 'Estados Unidos', 'Japão', 'França', 'Índia', 'Coreia do Sul']) + ' convida você para uma missão de cinco dias sobre ' + U.pick(['transição energética', 'inteligência artificial', 'agronegócio', 'segurança pública', 'semicondutores']) + '.',
      opcoes: [{ txt: 'Viajar', acao: 'ef', ef: { prest: 2, fama: 1, pa: -2, grupos: { empr: 2 } } }, { txt: 'Recusar por causa da agenda', acao: 'ef', ef: {} }] });
    L.push({ remetente: 'Movimento estudantil', tipo: 'v', titulo: 'Debate na universidade', texto: 'Estudantes da principal universidade de ' + base + ' convidam você para um debate aberto, com transmissão ao vivo. A plateia costuma ser dura.',
      opcoes: [{ txt: 'Aceitar o debate', acao: 'ef', ef: { grupos: { jovens: U.rint(-4, 8) }, fama: 3, pa: -1 } }, { txt: 'Recusar', acao: 'ef', ef: { grupos: { jovens: -3 } } }] });
    L.push({ remetente: 'Seu chefe de gabinete', tipo: 'v', titulo: 'Pesquisa interna', texto: 'Uma pesquisa encomendada pelo partido mostra você com ' + Math.round(p.pop) + '% de aprovação entre quem te conhece, mas ' + Math.round(100 - p.fama) + '% do eleitorado ainda não sabe quem você é. A assessoria sugere uma estratégia.',
      opcoes: [{ txt: 'Investir em vídeos curtos nas redes (40 mil)', acao: 'ef', ef: { fundos: -40, fama: 5, grupos: { jovens: 2 } } }, { txt: 'Rodar o interior em caravana', acao: 'ef', ef: { pop: 3, fama: 2, pa: -2, grupos: { agro: 2, pobres: 2 } } }, { txt: 'Manter a estratégia atual', acao: 'ef', ef: {} }] });
    L.push({ remetente: 'Associação de aposentados', tipo: 'v', titulo: 'Aposentados querem audiência', texto: 'Um grupo de aposentados de ' + base + ' denuncia atraso no pagamento de benefícios e descontos indevidos e quer uma audiência pública.',
      opcoes: [{ txt: 'Convocar audiência pública', acao: 'ef', ef: { grupos: { apos: 6 }, fama: 2, pa: -1, noticia: { txt: p.nome + ' convoca audiência sobre descontos indevidos em aposentadorias.', valencia: 0.8 } } }, { txt: 'Encaminhar ao órgão responsável', acao: 'ef', ef: { grupos: { apos: 1 } } }] });
    if (p.rep < 60 || (p.provas || []).length) L.push({ remetente: 'Assessor de imprensa', tipo: 'v', titulo: 'Alerta: jornalista fazendo perguntas', texto: 'Um repórter do ' + (jornal ? jornal.nome : 'maior jornal do país') + ' está ligando para ex-funcionários do seu gabinete. Ninguém sabe ainda o que ele procura.',
      opcoes: [{ txt: 'Publicar todos os gastos do gabinete', acao: 'ef', ef: { rep: 5, fama: 1 } }, { txt: 'Contratar advogado preventivamente (60 mil)', acao: 'ef', ef: { fundos: -60 } }, { txt: 'Ignorar', acao: 'ef', ef: { risco: 0.03 } }] });
    var rival = U.pick(npcs.filter(function (n) { return n.partido === p.partido && n.liderBancada !== true; }));
    if (rival) L.push({ de: rival.id, remetente: rival.nome, tipo: 'v', titulo: 'Disputa dentro do partido', texto: rival.nome + ', do seu próprio partido, anda dizendo que você "não representa a bancada" e articula para ficar com ' + U.pick(['a próxima vaga de relatoria', 'a cabeça de chapa na sua região', 'o tempo de TV do partido']) + '.',
      opcoes: [{ txt: 'Chamar para conversar e dividir espaço', acao: 'ef', ef: (function () { var e = { npc: {}, partido: 3 }; e.npc[rival.id] = 12; return e; })() }, { txt: 'Enfrentar na reunião da bancada', acao: 'ef', ef: (function () { var e = { npc: {}, prest: 2, partido: -3 }; e.npc[rival.id] = -15; return e; })() }, { txt: 'Ignorar', acao: 'ef', ef: { partido: -1 } }] });
    return L;
  }

  function responderRecado(G, id, acao, idx) {
    var p = G.jogador, c = G.paises[p.pais], r = U.byId(G.recados || [], id);
    if (!r || r.resolvido) return { erro: 'Recado indisponível.' };
    r._i = idx != null ? +idx : r.opcoes.map(function (o) { return o.acao; }).indexOf(acao);
    r.resolvido = true;
    var n = r.de ? U.byId(c.politicos, r.de) : null, msg = '';
    switch (acao) {
      case 'ok': msg = 'Anotado.'; r.resolvido = false; r.expira = G.t; break;
      case 'ef': { var op = r.opcoes[r._i] || r.opcoes[0]; var res = PG.mestre.aplicar(G, op && op.ef, r.titulo); K().registro(G, p, r.titulo + ': ' + (op ? op.txt : '') + '.'); msg = (op ? op.txt : 'Feito') + (res ? ' → ' + res : ''); break; }
      case 'entrevista': r.resolvido = true; msg = 'entrevista:' + (r.opcoes.filter(function (o) { return o.acao === 'entrevista'; })[0] || {}).jornal; break;
      case 'nada': msg = 'Sem compromisso.'; if (n) n.rel -= 1; break;
      case 'recusar': if (n) { n.rel -= 8; lembrar(G, n, 'Você recusou um pedido', -8); } msg = 'Você recusou.'; break;
      case 'cargo': c.cargosDistribuidos = (c.cargosDistribuidos || 0) + 1; if (n) { n.rel += 15; n.deve += 1; lembrar(G, n, 'Você nomeou o indicado dele', 15); } c.aprovExtra = (c.aprovExtra || 0) - 0.3; msg = 'Indicação publicada no Diário Oficial. Ele fica devendo um favor.'; break;
      case 'cargo_controle': c.cargosDistribuidos = (c.cargosDistribuidos || 0) + 1; if (n) { n.rel += 6; n.deve += 1; } p.risco += 0.06; p.provas = (p.provas || []).concat([{ t: G.t, tipo: 'loteamento', npc: n ? n.id : null }]); msg = 'Feito. O cargo vira moeda sua também, mas deixa rastro.'; break;
      case 'emenda_voto': {
        p.pop += 3; p.grupos.pobres += 3; if (n) n.rel += 6;
        var b = U.byId(c.projetos, r.bill); if (b && n) promessa(G, p, n, 'voto', 'Votar a favor de "' + PG.leg.nomeProjeto(b) + '"', { bill: b.id });
        msg = 'Emendas liberadas para sua base. O governo vai cobrar o voto.'; break; }
      case 'prometer': { var b2 = U.byId(c.projetos, r.bill); if (b2 && n) { promessa(G, p, n, 'voto', 'Votar a favor de "' + PG.leg.nomeProjeto(b2) + '"', { bill: b2.id }); n.deve += 1; n.rel += 5; } msg = 'Promessa feita. Ele fica devendo um favor a você.'; break; }
      case 'propina': {
        p.fundos += r.valor; p.risco += 0.15; p.rep -= 5; p.provas = (p.provas || []).concat([{ t: G.t, tipo: 'caixa dois', lobby: r.lobby, valor: r.valor }]);
        var bb = c.projetos.filter(function (x) { return x.pol === r.pol && x.estado === 'tramitando'; })[0];
        if (bb) { bb.npc = bb.npc || {}; }
        p.promessas = (p.promessas || []).concat([{ id: U.uid('pr'), npc: null, lobby: r.lobby, tipo: 'lobby', pol: r.pol, sentido: r.sentido, txt: (r.sentido === 'favor' ? 'Defender ' : 'Barrar ') + '"' + PG.eco.POL[r.pol].nome + '"', t: G.t, prazo: G.t + 18, estado: 'aberta' }]);
        msg = '+' + r.valor + ' mil sem registro. O lobista espera resultado.'; break; }
      case 'doacao': p.fundos += Math.round(r.valor * 0.3); msg = 'O lobista doou ' + Math.round(r.valor * 0.3) + ' mil oficialmente, declarados à Justiça Eleitoral.'; break;
      case 'denunciar': p.rep += 10; p.fama += 6; p.prest += 2; PG.mundo.noticia(G, c.id, p.nome + ' denuncia à polícia tentativa de suborno por lobista.', 'jogador', { valencia: 1.2 }); msg = 'A denúncia virou notícia. Sua reputação sobe; alguns colegas ficam desconfiados.'; c.politicos.forEach(function (x) { if (x.ganancia > 0.7) x.rel -= 4; }); break;
      case 'entrar_faccao': p.faccoes = (p.faccoes || []).concat([r.faccao]); var f = U.byId(c.faccoes, r.faccao); f.rel += 20; p.prest += 3; msg = 'Você agora integra a ' + f.nome + '. Votar contra a pauta da bancada terá custo.'; break;
      case 'ceder': p.fundos = Math.max(0, p.fundos - 150); if (n) { n.rancor = 0; n.rel += 5; } p.risco += 0.03; msg = 'Você cedeu. Ele pode voltar a pedir.'; break;
      case 'enfrentar': if (U.chance(0.5)) { if (n) { n.rancor = 80; retaliar(G, n); } msg = 'Ele cumpriu a ameaça.'; } else msg = 'Era blefe. Ele recuou.'; break;
    }
    K().limites(p);
    return { msg: msg };
  }

  // ================= IA: conversa com político =================
  function contextoPais(G, c) {
    var e = c.eco, p = G.jogador;
    return c.def.nome + ', ' + U.dataLonga(G.t) + '. Governo: ' + c.gov.chefe + ' (' + sigla(c, c.gov.chefePartido) + '), aprovação ' + Math.round(c.aprov) + '%, base ' + c.gov.coal.map(function (x) { return sigla(c, x); }).join(', ') +
      '. Economia: PIB ' + U.fmt(e.cres, 1) + '%, inflação ' + U.fmt(e.inf, 1) + '%, desemprego ' + U.fmt(e.des, 1) + '%, dívida ' + U.fmt(e.divida, 0) + '% do PIB.' +
      (PG.PERFIS && PG.PERFIS[c.id] ? ' Realidade do país: ' + PG.PERFIS[c.id].ia : '') +
      (p ? ' O jogador: ' + p.nome + ' (' + sigla(c, p.partido) + ', ' + K().tituloAtual(p) + ', ideologia ' + U.byId(PG.IDEOLOGIAS, p.ideo).nome + ', popularidade ' + Math.round(p.pop) + ', prestígio ' + Math.round(p.prest) + ', reputação ' + Math.round(p.rep) + ').' : '');
  }

  function conversar(G, npcId, historico, mensagem) {
    var p = G.jogador, c = G.paises[p.pais], n = U.byId(c.politicos, npcId);
    var f = n.faccao ? U.byId(c.faccoes, n.faccao) : null;
    var projetos = c.projetos.filter(function (b) { return b.estado === 'tramitando'; }).slice(0, 8).map(function (b) {
      var al = PG.leg.alinhamento(PG.leg.polDe(b).pos, n.pos, b.revogar);
      return '- id ' + b.id + ': "' + PG.leg.nomeProjeto(b) + '" (autor ' + b.autor.nome + ', votação ' + U.data(b.proxVotacao) + '; ' + n.nome + ' é ' + (al > 0.2 ? 'a favor' : al < -0.2 ? 'contra' : 'indiferente') + ' por convicção)';
    }).join('\n');
    var ofertas = ofertasDisponiveis(G, p, true).filter(function (k) { return !(n.real && OFERTAS[k].ilegal); }).map(function (k) { return k + ' (' + OFERTAS[k].nome + ')'; }).join('; ');
    var perfil = n.nome + ', ' + n.cargo + ', partido ' + sigla(c, n.partido) + ' (' + U.byId(PG.IDEOLOGIAS, U.byId(c.partidos, n.partido).ideo).nome + ')' + (f ? ', coordena/integra: ' + f.nome + ' (' + f.desc + ')' : '') +
      '. Controla cerca de ' + n.influencia + ' votos. Traços (0 a 1): ganância ' + n.ganancia.toFixed(2) + ', lealdade ' + n.lealdade.toFixed(2) + ', ambição ' + n.ambicao.toFixed(2) +
      '. Relação com o jogador: ' + Math.round(n.rel) + ' (−100 a 100), rancor ' + Math.round(n.rancor) + ', favores que deve ao jogador: ' + n.deve + (n.investigado ? '. Está sendo investigado(a).' : '') +
      (n.real ? '. É uma pessoa real numa história alternativa a partir de 2025: pode ser vaidosa, oportunista, mudar de posição, trair acordos, se exaltar e errar como qualquer político, mas nunca aceita, propõe ou comete crimes (propina, caixa dois, chantagem)' : '') +
      (n.ego != null ? '. Ego/teimosia ' + n.ego.toFixed(2) + ', tom ' + PG.atores.tomTxt(n.tom) : '') +
      '. Memória: ' + (n.memoria.slice(0, 5).map(function (m) { return U.data(m.t) + ' ' + m.txt; }).join('; ') || 'nenhum contato anterior') + '.' +
      (PG.meta && G.jogador.marcos && G.jogador.marcos.length ? ' O que todo mundo sabe do jogador: ' + G.jogador.marcos.slice(0, 8).map(function (m) { return U.data(m.t) + ' ' + m.txt; }).join('; ') + '. Se fizer sentido, jogue isso na cara dele(a) ou use a favor na negociação.' : '');
    var conversa = historico.slice(-8).map(function (h) { return (h.de === 'jogador' ? p.nome : n.nome) + ': ' + h.txt; }).join('\n');
    var prompt = 'CONTEXTO: ' + contextoPais(G, c) + '\n\nVOCÊ INTERPRETA: ' + perfil + '\n\nPROJETOS EM TRAMITAÇÃO:\n' + (projetos || 'nenhum') +
      '\n\nO QUE O JOGADOR PODE OFERECER DE FATO (pelo cargo dele): ' + ofertas +
      '\n\nCONVERSA ATÉ AGORA:\n' + conversa + '\n' + p.nome + ': ' + mensagem +
      '\n\nResponda como ' + n.nome + ' falaria de verdade (bastidores, linguagem de político do país, sem moralismo, coerente com os traços). Ele(a) defende seus interesses, pode pedir contrapartidas, blefar, recusar, ameaçar ou aceitar. ' +
      'Só feche acordo se fizer sentido para ele(a). Se o jogador propuser algo ilegal e ele(a) tiver ganância baixa, recuse e pode denunciar.\n' +
      'JSON: {"fala": "resposta em 1 a 4 frases", "acordo": null ou {"projeto": "id do projeto ou null", "sentido": "favor" ou "contra", "ofertas_do_jogador": ["chaves da lista acima que o jogador ofereceu e ele aceitou"]}, "aceitou": true/false, "relacao": número de -15 a 15, "denuncia": true/false, "pedido": "o que ele(a) quer em troca, se pediu, ou null"}';
    if (!PG.ia.usa('conversa')) return Promise.reject(new Error('Conversas com IA desligadas em Ajustes.'));
    return PG.ia.json(prompt).then(function (r) {
      var out = { fala: String(r.fala || '...').slice(0, 700), pedido: r.pedido || null, acordo: false };
      n.rel = U.clamp(n.rel + U.clamp(+r.relacao || 0, -15, 15), -100, 100);
      lembrar(G, n, 'Conversa: "' + mensagem.slice(0, 60) + '"', U.clamp(+r.relacao || 0, -15, 15));
      if (r.denuncia) { n.rancor += 40; denuncia(G, n, n.nome + ' (' + sigla(c, n.partido) + ') diz ter recebido proposta indecorosa de ' + p.nome + '.'); out.denuncia = true; }
      if (r.aceitou && r.acordo) {
        var disp = ofertasDisponiveis(G, p, true);
        var ofs = (r.acordo.ofertas_do_jogador || []).filter(function (k) { return disp.indexOf(k) >= 0; });
        var bill = r.acordo.projeto ? U.byId(c.projetos, String(r.acordo.projeto)) : null;
        aplicaAcordo(G, p, c, n, bill && bill.estado === 'tramitando' ? bill : null, ofs, r.acordo.sentido === 'contra' ? 'contra' : 'favor');
        out.acordo = true; out.bill = bill ? PG.leg.nomeProjeto(bill) : null; out.ofertas = ofs;
      }
      K().limites(p);
      return out;
    });
  }

  // ================= IA: repercussão de um fato =================
  function repercussao(G, fato, opts) {
    opts = opts || {};
    var p = G.jogador, c = G.paises[p.pais];
    var alc = PG.imprensa.alcanceJogador(G, opts.peso || 0);
    var reg = p.mandato && p.mandato.base || p.base;
    // cobertura procedural imediata
    var itens = PG.imprensa.cobrir(G, { pais: c.id, alcance: opts.alcance || alc, regiao: reg, txt: fato, jogador: true, pos: opts.pos || p.pos, valencia: opts.valencia || 0, paisNome: c.def.nome });
    var falas = procedimentoFalas(G, c, opts.pol, opts.revogar);
    G.falas = (falas.concat(G.falas || [])).slice(0, 40);
    if (!PG.ia.usa('repercussao') && !PG.ia.usa('jornais')) return;
    var npcs = c.politicos.slice().sort(function (a, b) { return b.influencia - a.influencia; }).slice(0, 8).map(function (n) { return n.id + ': ' + n.nome + ' (' + sigla(c, n.partido) + ', ' + n.cargo + ', relação ' + Math.round(n.rel) + ')'; }).join('\n');
    var jornais = itens.slice(0, 6).map(function (x, i) { return i + '. ' + x.jornal + ' (' + (x.lean < -0.3 ? 'esquerda' : x.lean > 0.3 ? 'direita' : 'centro') + ', ' + x.escopo + ')'; }).join('\n');
    var grupos = PG.GRUPOS.map(function (g) { return g.id + ' = ' + g.nome; }).join('; ');
    var prompt = 'CONTEXTO: ' + contextoPais(G, c) + '\n\nFATO: ' + fato + (opts.detalhe ? '\nDETALHES: ' + opts.detalhe : '') +
      '\n\nComo o mundo político e a sociedade reagem a isso, de forma realista e específica (nada genérico)?\nPOLÍTICOS (use os ids):\n' + npcs + '\nJORNAIS QUE COBREM (use os índices; ' + (jornais ? '' : 'nenhum, deixe a lista vazia') + '):\n' + jornais + '\nGRUPOS: ' + grupos +
      '\n\nJSON: {"manchetes":[{"i":0,"manchete":"até 14 palavras, no idioma do jornal","linha":"até 25 palavras","corpo":"3 a 4 frases resumindo a matéria como o jornal a publicaria, com contexto e reação","tom":-2 a 2}], "declaracoes":[{"npc":"id","fala":"frase curta entre aspas, como político real falaria"}] (3 a 5), "grupos":{"id_do_grupo": -10 a 10}, "mercado": -10 a 10, "opiniao": -5 a 5, "relacoes":{"id_npc": -15 a 15}, "desdobramento": "um fato concreto que acontece por causa disso, ou null"}';
    PG.ia.json(prompt).then(function (r) {
      if (PG.ia.usa('jornais')) (r.manchetes || []).forEach(function (x) { var it = itens[+x.i]; if (!it) return; if (x.manchete) it.manchete = String(x.manchete).slice(0, 180); if (x.linha) it.linha = String(x.linha).slice(0, 260); if (x.corpo) it.corpo = String(x.corpo).slice(0, 1200); if (x.tom != null) it.tom = U.clamp(+x.tom || 0, -2, 2); it.ia = true; });
      var novas = (r.declaracoes || []).slice(0, 6).map(function (d) { var n = U.byId(c.politicos, String(d.npc)); return n ? { t: G.t, npc: n.id, nome: n.nome, partido: sigla(c, n.partido), fala: String(d.fala || '').slice(0, 300), ia: true } : null; }).filter(Boolean);
      if (!PG.ia.usa('repercussao')) { if (PG.ui) PG.ui.render(); return; }
      G.falas = (novas.concat(G.falas || [])).slice(0, 40);
      for (var g in (r.grupos || {})) if (p.grupos[g] != null) p.grupos[g] += U.clamp(+r.grupos[g] || 0, -10, 10);
      if (r.mercado) c.confExtra = (c.confExtra || 0) + U.clamp(+r.mercado || 0, -10, 10);
      if (r.opiniao) { if (K().ehChefeGoverno(p, c)) c.aprovExtra = (c.aprovExtra || 0) + U.clamp(+r.opiniao, -5, 5); else p.pop += U.clamp(+r.opiniao, -5, 5); }
      for (var id in (r.relacoes || {})) { var n2 = U.byId(c.politicos, id); if (n2) n2.rel = U.clamp(n2.rel + U.clamp(+r.relacoes[id] || 0, -15, 15), -100, 100); }
      if (r.desdobramento) PG.mundo.noticia(G, c.id, String(r.desdobramento).slice(0, 240), 'reacao');
      K().limites(p);
      if (PG.ui) PG.ui.render();
    }, function () { /* sem IA, fica a reação procedural */ });
  }

  function procedimentoFalas(G, c, polId, revogar) {
    if (!polId) return [];
    var pol = PG.eco.POL[polId]; if (!pol) return [];
    return c.politicos.slice().sort(function (a, b) { return b.influencia - a.influencia; }).slice(0, 4).map(function (n) {
      var al = PG.leg.alinhamento(pol.pos, n.pos, revogar);
      var fala = al > 0.3 ? U.pick(['É um passo importante e vamos trabalhar pela aprovação.', 'O país precisava disso há anos.', 'Conte com a nossa bancada.']) : al < -0.3 ? U.pick(['É um erro grave e vamos obstruir.', 'Isso vai custar caro ao país.', 'Não passa sem muita negociação.']) : U.pick(['Vamos analisar o texto com calma.', 'Depende do que o governo colocar na mesa.', 'Não há consenso na bancada.']);
      return { t: G.t, npc: n.id, nome: n.nome, partido: sigla(c, n.partido), fala: fala };
    });
  }

  function atualizaAposEleicao(G, c) {
    if (!c.politicos) return;
    // quem perdeu a cadeira sai; novos líderes entram
    var ord = c.partidos.slice().sort(function (a, b) { return b.cad - a.cad; });
    c.politicos = c.politicos.filter(function (n) { var p = U.byId(c.partidos, n.partido); return n.real || n.liderFaccao || n.articulador || n.presidente || (p && p.cad > 0 && U.chance(0.75)); });
    ord.forEach(function (p) {
      if (p.cad >= 3 && !c.politicos.some(function (n) { return n.liderBancada && n.partido === p.id && n.casa === 'camara'; })) c.politicos.push(npcNovo(G, c, p, 'Líder do ' + p.sigla + ' na ' + c.def.camara.nome, 'camara', p.cad * 0.45, { liderBancada: true }));
    });
    c.politicos.forEach(function (n) { if (n.liderBancada) { var p = U.byId(c.partidos, n.partido); if (p) n.influencia = Math.max(1, Math.round((n.casa === 'senado' ? p.sen : p.cad) * 0.45)); } });
    relacoesIniciais(G, c);
  }

  return { novoRecado: novoRecado, relacoesIniciais: relacoesIniciais, lembrar: lembrar, iniciar: iniciar, esperado: esperado, probFaccao: probFaccao, OFERTAS: OFERTAS, ofertasDisponiveis: ofertasDisponiveis, negociar: negociar, aposVoto: aposVoto, mes: mes,
    responderRecado: responderRecado, defesa: defesa, conversar: conversar, repercussao: repercussao, membros: membros, abrirInvestigacao: abrirInvestigacao, atualizaAposEleicao: atualizaAposEleicao, sigla: sigla, contextoPais: contextoPais, temPoder: temPoder };
})();
