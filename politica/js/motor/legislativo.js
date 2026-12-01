/* Processo legislativo: projetos, votação por bancada, sanção/veto, medidas provisórias, decretos e legislação europeia. */
PG.leg = (function () {
  var U = PG.util, POL = PG.eco.POL, POLUE = PG.eco.POLUE;
  var W = { e: 1, s: 0.8, a: 0.5, g: 0.6 };

  // −1..1: a política empurra na direção que o partido prefere?
  function alinhamento(pol, pos, revogar) {
    var num = 0, den = 0;
    for (var k in W) { var v = (pol[k] || 0); num += W[k] * v * (pos[k] || 0); den += W[k] * Math.abs(v); }
    if (den === 0) return 0;
    var a = num / (100 * den);
    return revogar ? -a * 0.85 : a;
  }

  function polDe(bill) { return bill.ue ? POLUE[bill.pol] : POL[bill.pol]; }

  function apoioPartido(G, c, partido, bill) {
    var pol = polDe(bill);
    var x = alinhamento(pol.pos, partido.pos, bill.revogar) * 2.4 * (1 - (bill.diluicao || 0));
    var noGov = c.gov && c.gov.coal.indexOf(partido.id) >= 0;
    var autorGov = bill.autor.tipo === 'governo' || (bill.autor.tipo === 'jogador' && bill.autor.governo);
    if (autorGov) x += noGov ? 1.1 : -0.45;
    else if (bill.autor.partido === partido.id) x += 0.9;
    else if (bill.autor.tipo === 'partido' && c.gov && c.gov.coal.indexOf(bill.autor.partido) < 0 && noGov) x -= 0.35;
    if (partido.ideo === 'centrao') x += noGov ? 0.6 : 0.15;
    var ap = bill.apoioPublico != null ? bill.apoioPublico : PG.eco.apoioPublico(pol, bill.revogar);
    x += (ap - 50) / 50 * 0.8;
    if (bill.apoios && bill.apoios[partido.id]) x += bill.apoios[partido.id];
    if (bill.autor.tipo === 'jogador') x += (G.jogador.prest - 40) / 120;
    return U.sigmoid(x * 1.6);
  }

  function totalCasa(c, casa) { return casa === 'senado' ? c.def.senado.total : c.def.camara.total; }
  function cadeiras(p, casa) { return casa === 'senado' ? p.sen : p.cad; }

  function limiar(c, bill, casa, etapa) {
    var total = totalCasa(c, casa);
    if (bill.derrubada) return c.def.leg.derrubada === '2/3' ? { tipo: '2/3', n: Math.ceil(total * 2 / 3) } : { tipo: 'absoluta', n: Math.floor(total / 2) + 1 };
    if (bill.pec) { var q = c.def.leg.pec || '3/5'; return { tipo: q, n: Math.ceil(total * (q === '2/3' ? 2 / 3 : 3 / 5)) }; }
    if (etapa && etapa.retorno) return { tipo: 'absoluta', n: Math.floor(total / 2) + 1 };
    if (casa === 'senado' && c.def.senado.cloture) {
      var pol = polDe(bill);
      if (pol.area === 'fazenda' && pol.ef && pol.ef.def) return { tipo: 'simples', n: 0, reconciliacao: true };
      return { tipo: 'cloture', n: c.def.senado.cloture };
    }
    return { tipo: 'simples', n: 0 };
  }

  function votar(G, c, bill, casa, etapa) {
    var p = G.jogador, res = { casa: casa, sim: 0, nao: 0, abst: 0, partidos: [], t: G.t };
    var votoJ = null;
    var jogadorAqui = p.pais === c.id && PG.carreira.votaEm(p, casa);
    if (jogadorAqui) votoJ = bill.votoJogador && bill.votoJogador[bill.etapa] || 'ausente';
    var esp = PG.bast.esperado(G, c, bill, casa);
    c.partidos.forEach(function (pa) {
      var n = cadeiras(pa, casa); if (!n) return;
      var pr = esp[pa.id] && esp[pa.id].n ? esp[pa.id].sim / esp[pa.id].n : apoioPartido(G, c, pa, bill);
      if (jogadorAqui && pa.id === p.partido) n -= 1;
      var aus = Math.round(n * 0.03);
      var presentes = n - aus;
      var sim = Math.round(presentes * U.clamp(pr + U.gauss() * 0.04, 0, 1));
      var nao = presentes - sim;
      res.sim += sim; res.nao += nao; res.abst += aus;
      res.partidos.push({ id: pa.id, sigla: pa.sigla, cor: pa.cor, sim: sim, nao: nao, abst: aus, orient: pr > 0.5 ? 'sim' : 'nao' });
    });
    if (jogadorAqui) {
      if (votoJ === 'sim') res.sim++; else if (votoJ === 'nao') res.nao++; else res.abst++;
      res.votoJogador = votoJ;
    }
    var L = limiar(c, bill, casa, etapa);
    res.limiar = L;
    res.aprovado = L.tipo === 'simples' ? res.sim > res.nao : res.sim >= L.n;
    return res;
  }

  function validar(G, c, polId, revogar, opts) {
    var pol = POL[polId]; opts = opts || {};
    if (!pol) return 'Política desconhecida.';
    if (!revogar && c.leis[polId]) return 'Essa política já está em vigor.';
    if (revogar && !c.leis[polId]) return 'Não há lei em vigor para revogar.';
    if (!revogar && pol.cond && !pol.cond(c)) return 'Não faz sentido agora: ' + pol.condTxt + '.';
    if (c.projetos.some(function (b) { return b.pol === polId && b.estado === 'tramitando'; })) return 'Já existe projeto sobre isso em tramitação.';
    if (pol.iniciativa === 'executivo' && !opts.executivo && c.def.sistema === 'presidencial') return 'Vício de iniciativa: este tema é de iniciativa privativa do Executivo.';
    if (opts.area && pol.area !== opts.area) return 'Fora da sua pasta (' + PG.AREAS[opts.area] + ').';
    return null;
  }

  function criar(G, c, polId, revogar, autor, extra) {
    var pol = POL[polId];
    var bill = { id: U.uid('pl'), pol: polId, revogar: !!revogar, autor: autor, etapa: 0, estado: 'tramitando', desde: G.t,
      proxVotacao: G.t + 1, votos: [], apoios: {}, votoJogador: {}, pec: !!(pol.pec && pol.pec.indexOf(c.id) >= 0) };
    if (extra) for (var k in extra) bill[k] = extra[k];
    bill.apoioPublico = PG.eco.apoioPublico(pol, revogar);
    bill.numero = (c.contador = (c.contador || 0) + 1) + '/' + U.ano(G.t);
    c.projetos.push(bill);
    if (PG.tram) PG.tram.abrir(G, c, bill);
    if (autor && autor.tipo === 'jogador' && PG.sis) PG.sis.checaPromessas(G, polId, !revogar, 'apresentou "' + nomeProjeto(bill) + '"');
    if (bill.mp) aplicar(G, c, bill, true);
    return bill;
  }

  function nomeProjeto(bill) {
    var pol = polDe(bill);
    return (bill.revogar ? 'Revogação: ' : '') + pol.nome;
  }

  function aplicar(G, c, bill, provisorio) {
    var pol = POL[bill.pol];
    if (bill.revogar) { delete c.leis[bill.pol]; if (c.iniciais[bill.pol]) c.revogadas[bill.pol] = G.t; }
    else c.leis[bill.pol] = { desde: G.t, autor: bill.autor.nome, provisorio: !!provisorio, peso: 1 - (bill.diluicao || 0) };
    if (pol.especial === 'bc') c.bcAutonomo = !bill.revogar;
    if (pol.especial === 'desinflacao' && !bill.revogar) { c.eco.ancora = c.par.meta + 1.5; c.par.inercia = 0.8; c.confExtra = 15; }
    if (pol.especial === 'tarifas' && !bill.revogar && (c.id === 'us' || c.eco.pib > 5000)) PG.mundo.guerraComercial(G, c);
    // reação: grupos, mercado e aprovação
    if (!provisorio) PG.mundo.reacaoLei(G, c, bill);
  }

  function desfazerMP(G, c, bill) {
    if (bill.revogar) { c.leis[bill.pol] = { desde: G.t, autor: 'restabelecida' }; }
    else delete c.leis[bill.pol];
  }

  function chefeDecide(G, c, bill) {
    var lider = PG.mundo.partidoChefe(c);
    if (!lider) return true;
    if (bill.autor.tipo === 'governo') return true;
    var pr = apoioPartido(G, c, lider, bill);
    return pr > 0.38;
  }

  function avancar(G, c, bill) {
    var etapas = c.def.leg.etapas;
    bill.etapa++;
    if (bill.etapa < etapas.length) { bill.proxVotacao = G.t + 1; if (PG.tram) PG.tram.abrir(G, c, bill); return; }
    // fase de sanção
    if (bill.pec) { promulgar(G, c, bill, 'Promulgada pelas Mesas do Congresso (emenda constitucional dispensa sanção).'); return; }
    var s = c.def.leg.sancao;
    if (s === 'cerimonial') { promulgar(G, c, bill, 'Promulgada pelo ' + c.def.chefeEstado.toLowerCase() + '.'); return; }
    var jogadorSanciona = PG.carreira.sanciona(G.jogador, c);
    if (jogadorSanciona) { bill.estado = 'sancao'; bill.prazo = G.t + 1; PG.mundo.noticia(G, c.id, 'Projeto "' + nomeProjeto(bill) + '" chega à sua mesa para sanção ou veto.', 'jogador'); return; }
    var ok = s === 'veto_fraco' ? (chefeEstadoAceita(G, c, bill)) : chefeDecide(G, c, bill);
    if (ok) promulgar(G, c, bill, 'Sancionada.');
    else vetar(G, c, bill);
  }

  function chefeEstadoAceita(G, c, bill) {
    var ideo = c.gov.chefeEstadoIdeo ? U.byId(PG.IDEOLOGIAS, c.gov.chefeEstadoIdeo) : null;
    if (!ideo) return true;
    var a = alinhamento(polDe(bill).pos, ideo.pos, bill.revogar);
    return a > -0.45 || U.chance(0.5);
  }

  function vetar(G, c, bill) {
    bill.estado = 'vetada';
    bill.vetadaEm = G.t;
    PG.mundo.noticia(G, c.id, c.def.chefeEstado + ' veta "' + nomeProjeto(bill) + '". O Parlamento pode tentar derrubar o veto.', 'leg');
    // tentativa de derrubada se o apoio na votação foi alto
    var ult = bill.votos[bill.votos.length - 1];
    var tot = ult ? totalCasa(c, ult.casa) : 1;
    if (ult && ult.sim / tot > 0.52 && !bill.mp) {
      bill.derrubada = true; bill.estado = 'tramitando'; bill.etapa = 0; bill.proxVotacao = G.t + 1;
    }
    if (bill.mp) desfazerMP(G, c, bill);
  }

  function promulgar(G, c, bill, txt) {
    bill.estado = 'aprovada'; bill.fim = G.t;
    if (!bill.mp) aplicar(G, c, bill, false);
    else { c.leis[bill.pol] && (c.leis[bill.pol].provisorio = false); PG.mundo.reacaoLei(G, c, bill); }
    PG.mundo.noticia(G, c.id, '"' + nomeProjeto(bill) + '" vira lei. ' + (txt || ''), 'lei');
    if (PG.sis) { var pz = POL[bill.pol] || {}, gm = (pz.gr && pz.gr.merc || 0) * (bill.revogar ? -1 : 1), dfx = (pz.ef && pz.ef.def || 0) * (bill.revogar ? -1 : 1); if (Math.abs(gm) + Math.abs(dfx) > 3) PG.sis.choque(G, c, gm / 8 - dfx * 0.8, 'aprovação de "' + nomeProjeto(bill) + '"'); }
    if (bill.autor.tipo === 'jogador') PG.carreira.leiAprovada(G, bill, c);
    if (PG.tram) PG.tram.aoPromulgar(G, c, bill);
    if (PG.crise) PG.crise.aoPromulgar(G, c, bill);
    PG.mundo.revisaoJudicial(G, c, bill);
  }

  function rejeitar(G, c, bill, voto) {
    bill.estado = 'rejeitada'; bill.fim = G.t;
    if (bill.mp) desfazerMP(G, c, bill);
    PG.mundo.noticia(G, c.id, '"' + nomeProjeto(bill) + '" é rejeitado(a) no(a) ' + (voto.casa === 'senado' ? c.def.senado.nome : c.def.camara.nome) + ' (' + voto.sim + ' a ' + voto.nao + ').', 'leg');
    if (bill.autor.tipo === 'jogador') PG.carreira.leiRejeitada(G, bill, c);
  }

  // processa os projetos de um país no fim do mês
  function mes(G, c) {
    if (PG.tram) PG.tram.mes(G, c);
    c.projetos.forEach(function (bill) {
      if (bill.estado === 'sancao' && bill.prazo <= G.t) {
        // sanção tácita
        promulgar(G, c, bill, 'Sanção tácita: o prazo terminou sem manifestação.');
        return;
      }
      if (bill.estado !== 'tramitando' || bill.proxVotacao !== G.t) return;
      if (bill.segurado && bill.segurado >= G.t) { bill.proxVotacao = G.t + 1; return; }
      var etapas = c.def.leg.etapas;
      var et = etapas[bill.etapa] || etapas[0];
      if (bill.retorno) et = { casa: 'camara', retorno: true };
      var casa = et.casa;
      var v = votar(G, c, bill, casa, et);
      bill.votos.push(v);
      if (bill.derrubada) {
        if (!v.aprovado) { bill.estado = 'vetada'; bill.fim = G.t; PG.mundo.noticia(G, c.id, 'Veto a "' + nomeProjeto(bill) + '" é mantido.', 'leg'); return; }
        if (casa === 'camara' && c.def.senado && !c.def.senado.revisora) { bill.etapa = 1; bill.proxVotacao = G.t + 1; return; }
        promulgar(G, c, bill, 'Veto derrubado pelo Parlamento.'); return;
      }
      if (v.aprovado) {
        if (bill.retorno) { bill.retorno = false; bill.etapa = etapas.length - 1; }
        avancar(G, c, bill);
      } else if (et.revisora) {
        // Casa revisora rejeita: volta à câmara baixa, que dá a palavra final
        bill.retorno = true; bill.proxVotacao = G.t + (c.id === 'uk' ? 3 : 1);
        PG.mundo.noticia(G, c.id, c.def.senado.nome + ' rejeita "' + nomeProjeto(bill) + '". O texto volta à ' + c.def.camara.nome + '.', 'leg');
      } else rejeitar(G, c, bill, v);
    });
    // MPs perdem validade em 120 dias
    c.projetos.forEach(function (b) {
      if (b.mp && b.estado === 'tramitando' && G.t - b.desde >= 4) {
        b.estado = 'caducou'; b.fim = G.t; desfazerMP(G, c, b);
        PG.mundo.noticia(G, c.id, 'Medida provisória "' + nomeProjeto(b) + '" perde a validade sem ser votada.', 'leg');
      }
    });
    // limpa histórico antigo
    if (c.projetos.length > 60) c.projetos = c.projetos.filter(function (b) { return b.estado === 'tramitando' || b.estado === 'sancao' || G.t - (b.fim || b.desde) < 36; });
  }

  // Governo e partidos NPC apresentam projetos
  function propostasNPC(G, c) {
    var ativos = c.projetos.filter(function (b) { return b.estado === 'tramitando'; }).length;
    if (ativos >= 7) return;
    var lider = PG.mundo.partidoChefe(c);
    var jogadorChefe = PG.carreira.ehChefeGoverno(G.jogador, c);
    if (lider && !jogadorChefe && U.chance(0.33)) {
      var doContrato = PG.coalizao && U.chance(0.5) ? PG.coalizao.proposta(G, c) : null;
      var esc = doContrato ? { id: doContrato, revogar: false } : escolhePolitica(G, c, lider.pos, true);
      if (esc) {
        var b = criar(G, c, esc.id, esc.revogar, { tipo: 'governo', nome: 'Governo', partido: lider.id });
        PG.mundo.noticia(G, c.id, 'Governo envia ao Parlamento: "' + nomeProjeto(b) + '".', 'leg');
      }
    }
    if (U.chance(0.14)) {
      var cands = c.partidos.filter(function (p) { return p.cad > c.def.camara.total * 0.04 && (!c.gov || c.gov.coal.indexOf(p.id) < 0); });
      if (cands.length) {
        var pa = U.pick(cands);
        var e2 = escolhePolitica(G, c, pa.pos, false);
        if (e2) {
          var b2 = criar(G, c, e2.id, e2.revogar, { tipo: 'partido', nome: pa.sigla, partido: pa.id });
          PG.mundo.noticia(G, c.id, pa.sigla + ' apresenta projeto: "' + nomeProjeto(b2) + '".', 'leg');
        }
      }
    }
  }

  function escolhePolitica(G, c, pos, executivo) {
    var melhores = [];
    PG.POLITICAS.forEach(function (pol) {
      var rev = !!c.leis[pol.id];
      if (validar(G, c, pol.id, rev, { executivo: executivo })) return;
      var a = alinhamento(pol.pos, pos, rev);
      var pub = PG.eco.apoioPublico(pol, rev);
      var nota = a + (pub - 50) / 120 + (rev ? -0.25 : 0);
      if (a > 0.25) melhores.push({ id: pol.id, revogar: rev, nota: nota + U.rand() * 0.25 });
    });
    melhores.sort(function (x, y) { return y.nota - x.nota; });
    return melhores[0] || null;
  }

  // ===== União Europeia =====
  function apoioGrupoUE(G, grupo, bill) {
    var pol = POLUE[bill.pol];
    var x = alinhamento(pol.pos, grupo.pos, bill.revogar) * 2.4;
    if (['ppe', 'sd', 'renew'].indexOf(grupo.id) >= 0) x += 0.5; // "maioria von der Leyen"
    if (bill.apoios && bill.apoios[grupo.id]) x += bill.apoios[grupo.id];
    return U.sigmoid(x * 1.6);
  }

  function votarPE(G, bill) {
    var ue = G.ue, res = { casa: 'pe', sim: 0, nao: 0, abst: 0, partidos: [], t: G.t };
    var j = G.jogador, aqui = PG.carreira.tem(j, 'eurodeputado');
    ue.grupos.forEach(function (gr) {
      var n = gr.cad; if (aqui && gr.id === j.grupoUE) n--;
      var pr = apoioGrupoUE(G, gr, bill);
      var aus = Math.round(n * 0.04), pres = n - aus;
      var sim = Math.round(pres * U.clamp(pr + U.gauss() * 0.05, 0, 1));
      res.sim += sim; res.nao += pres - sim; res.abst += aus;
      res.partidos.push({ id: gr.id, sigla: gr.sigla, cor: gr.cor, sim: sim, nao: pres - sim, abst: aus });
    });
    if (aqui) { var v = bill.votoJogador.pe || 'ausente'; if (v === 'sim') res.sim++; else if (v === 'nao') res.nao++; else res.abst++; res.votoJogador = v; }
    res.aprovado = res.sim > res.nao;
    return res;
  }

  function votarConselho(G, bill) {
    var pol = POLUE[bill.pol], estados = 0, popSim = 0, popTot = 0, lista = [];
    var membros = PG.mundo.membrosUE(G);
    membros.forEach(function (m) {
      var pr = U.sigmoid(alinhamento(pol.pos, m.pos, bill.revogar) * 3 + 0.6 + (bill.apoios && bill.apoios['pais_' + m.id] || 0));
      var simN, popS;
      if (m.bloco) { simN = Math.round(m.estados * pr); popS = m.pop * pr; }
      else { var vs = (m.jogador ? m.votoJogador : null); var sim = vs ? vs === 'sim' : pr > 0.5; simN = sim ? 1 : 0; popS = sim ? m.pop : 0; }
      estados += simN; popSim += popS; popTot += m.pop;
      lista.push({ nome: m.nome, sim: simN, de: m.bloco ? m.estados : 1 });
    });
    return { casa: 'conselho', estados: estados, pop: popSim / popTot * 100, lista: lista, aprovado: estados >= 15 && popSim / popTot >= 0.65, t: G.t };
  }

  function mesUE(G) {
    var ue = G.ue;
    ue.projetos.forEach(function (b) {
      if (b.estado !== 'tramitando' || b.proxVotacao !== G.t) return;
      if (b.etapa === 0) {
        var v = votarPE(G, b); b.votos.push(v);
        if (v.aprovado) { b.etapa = 1; b.proxVotacao = G.t + 1; }
        else { b.estado = 'rejeitada'; b.fim = G.t; PG.mundo.noticia(G, 'ue', 'Parlamento Europeu rejeita "' + POLUE[b.pol].nome + '" (' + v.sim + ' a ' + v.nao + ').', 'leg'); if (b.autor.tipo === 'jogador') PG.carreira.leiRejeitada(G, b, null); }
      } else {
        var cv = votarConselho(G, b); b.votos.push(cv);
        if (cv.aprovado) {
          b.estado = 'aprovada'; b.fim = G.t;
          if (b.revogar) delete ue.leis[b.pol]; else ue.leis[b.pol] = { desde: G.t };
          PG.mundo.reacaoLeiUE(G, b);
          PG.mundo.noticia(G, 'ue', 'Conselho da UE aprova "' + POLUE[b.pol].nome + '" por maioria qualificada (' + cv.estados + ' Estados, ' + U.fmt(cv.pop, 0) + '% da população).', 'lei');
          if (b.autor.tipo === 'jogador') PG.carreira.leiAprovada(G, b, null);
        } else {
          b.estado = 'rejeitada'; b.fim = G.t;
          PG.mundo.noticia(G, 'ue', 'Sem maioria qualificada no Conselho, "' + POLUE[b.pol].nome + '" não avança.', 'leg');
          if (b.autor.tipo === 'jogador') PG.carreira.leiRejeitada(G, b, null);
        }
      }
    });
    // Comissão propõe (se o jogador não preside a Comissão)
    var ativos = ue.projetos.filter(function (b) { return b.estado === 'tramitando'; }).length;
    if (ativos < 3 && !PG.carreira.tem(G.jogador, 'pres_comissao') && U.chance(0.22)) {
      var ideo = U.byId(PG.IDEOLOGIAS, ue.comissaoIdeo);
      var cands = PG.POLITICAS_UE.filter(function (p) { return !ue.leis[p.id] && !ue.projetos.some(function (b) { return b.pol === p.id && b.estado === 'tramitando'; }); })
        .map(function (p) { return { p: p, a: alinhamento(p.pos, ideo.pos) + U.rand() * 0.4 }; }).sort(function (a, b) { return b.a - a.a; });
      if (cands.length && cands[0].a > 0) criarUE(G, cands[0].p.id, false, { tipo: 'comissao', nome: 'Comissão Europeia' });
    }
    if (ue.projetos.length > 40) ue.projetos = ue.projetos.filter(function (b) { return b.estado === 'tramitando' || G.t - b.fim < 36; });
  }

  function criarUE(G, polId, revogar, autor) {
    var b = { id: U.uid('ue'), ue: true, pol: polId, revogar: !!revogar, autor: autor, etapa: 0, estado: 'tramitando', desde: G.t, proxVotacao: G.t + 1, votos: [], apoios: {}, votoJogador: {} };
    G.ue.projetos.push(b);
    PG.mundo.noticia(G, 'ue', (autor.tipo === 'jogador' ? 'Você, pela Comissão, propõe' : 'Comissão Europeia propõe') + ' "' + POLUE[polId].nome + '".', 'leg');
    return b;
  }

  return { alinhamento: alinhamento, apoioPartido: apoioPartido, votar: votar, validar: validar, criar: criar, mes: mes, propostasNPC: propostasNPC,
    nomeProjeto: nomeProjeto, promulgar: promulgar, vetar: vetar, polDe: polDe, limiar: limiar, criarUE: criarUE, mesUE: mesUE, apoioGrupoUE: apoioGrupoUE, aplicar: aplicar };
})();
