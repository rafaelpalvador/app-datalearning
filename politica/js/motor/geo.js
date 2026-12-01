/* Contágio geopolítico, energia e commodities, pressão da UE, resgate do FMI, decisões ativas no Tier 5,
   apadrinhamento de jovens políticos e o Veredito da História. Tudo funciona sem IA. */
PG.geo = (function () {
  var U = PG.util;
  function K() { return PG.carreira; }
  function decisao(G, d) { d.id = U.uid('dc'); d.t = G.t; G.decisoes = G.decisoes || []; G.decisoes.unshift(d); }
  function nm(c) { return c.nome || (c.def && c.def.nome) || c.id; }
  function todos(G) { return Object.keys(G.paises).map(function (k) { return G.paises[k]; }).concat(Object.keys(G.fundo).map(function (k) { return G.fundo[k]; })); }

  // ---------- energia e commodities ----------
  // sensibilidade: + importador de energia (inflação sobe com o petróleo), − exportador (PIB ganha)
  var ENERGIA = { br: 0.1, us: -0.1, mx: -0.15, ar: 0, uk: 0.3, fr: 0.45, de: 0.55, it: 0.55, es: 0.5, pt: 0.5, no: -0.6, ru: -0.7, sa: -0.9, cn: 0.5, jp: 0.6, in: 0.6 };
  var COMMOD = { br: 0.55, ar: 0.6, mx: 0.2, au: 0.5, za: 0.4, cl: 0.6, us: 0.1, ca: 0.4 };
  function choquesExtra(G, c) {
    var g = G.global, s = { pib: 0, inf: 0, conf: 0 };
    var pe = ((g.petroleo || 75) - 75) / 75, co = ((g.commod || 100) - 100) / 100;
    var e = ENERGIA[c.id] != null ? ENERGIA[c.id] : 0.3;
    s.inf += e * pe * 1.1; s.pib -= Math.max(0, e) * pe * 0.35; if (e < 0) s.pib += -e * pe * 0.5;
    s.pib += (COMMOD[c.id] || 0) * co * 0.9;
    if (c.euro && g.criseEuro) s.conf -= c.eco.divida > 110 ? 6 : 2;
    return s;
  }
  function mercadosGlobais(G) {
    var g = G.global; if (g.petroleo == null) g.petroleo = 75; if (g.commod == null) g.commod = 100;
    var conflito = g.choques.some(function (x) { return x.id === 'conflito'; });
    g.petroleo = U.clamp(g.petroleo + (75 - g.petroleo) * 0.05 + (g.tensao - 50) / 25 + (conflito ? 4 : 0) + U.gauss() * 3, 35, 180);
    g.commod = U.clamp(g.commod + (100 - g.commod) * 0.04 + ((g.cresMundo || 3) - 3) * 1.2 + U.gauss() * 2.5, 50, 190);
    if (g.petroleo > 115 && !(g.avisoPet > G.t - 12)) { g.avisoPet = G.t; PG.mundo.noticia(G, 'mundo', 'Petróleo passa de US$ ' + Math.round(g.petroleo) + ' o barril: combustível e frete sobem no mundo todo.', 'crise'); }
  }
  // ---------- contágio na zona do euro ----------
  function contagioEuro(G) {
    var g = G.global, zona = todos(G).filter(function (c) { return c.euro && c.eco; });
    var pior = zona.slice().sort(function (a, b) { return (b.mkt ? b.mkt.risco : 0) - (a.mkt ? a.mkt.risco : 0); })[0];
    var risco = pior && pior.mkt ? pior.mkt.risco : 0, divida = pior ? pior.eco.divida : 0;
    if (!g.criseEuro && (risco > 420 || (divida > 150 && pior.eco.deficit > 6))) {
      g.criseEuro = { desde: G.t, origem: pior.nome || pior.id };
      PG.mundo.noticia(G, 'mundo', 'Crise da dívida na zona do euro: juros de ' + nm(pior) + ' disparam e o contágio chega a Itália, Espanha e Portugal.', 'crise');
      zona.forEach(function (c) { if (c.mkt) PG.sis.choque(G, c, c.eco.divida > 110 ? -1.4 : -0.5, 'contágio da crise do euro'); });
    } else if (g.criseEuro) {
      if (G.t - g.criseEuro.desde === 4) { g.bce = Math.max(0, g.bce - 0.5); PG.mundo.noticia(G, 'mundo', 'BCE anuncia programa de compra de títulos "sem limites" para conter o contágio.', 'mundo'); zona.forEach(function (c) { if (c.mkt) PG.sis.choque(G, c, 0.8, 'BCE intervém'); }); }
      if (G.t - g.criseEuro.desde > 14 && risco < 300) { PG.mundo.noticia(G, 'mundo', 'Spreads voltam ao normal: a crise do euro perde força.', 'mundo'); g.criseEuro = null; }
    }
  }
  // ---------- regra fiscal da UE (procedimento por déficit excessivo) ----------
  function pressaoUE(G) {
    var p = G.jogador, c = G.paises[p.pais]; if (!c || !c.def.ue && !c.ue) return;
    c.defAlto = c.eco.deficit > 3.2 ? (c.defAlto || 0) + 1 : Math.max(0, (c.defAlto || 0) - 1);
    if (c.defAlto < 14 || (c.avisoUE && G.t - c.avisoUE < 30)) return;
    c.avisoUE = G.t;
    if (!K().ehChefeGoverno(p, c) && !K().temTipo(p, 'ministro')) { PG.mundo.noticia(G, c.id, 'Comissão Europeia abre procedimento por déficit excessivo contra ' + nm(c) + '. O governo promete ajuste.', 'governo'); c.extra = c.extra || {}; c.extra.def = (c.extra.def || 0) - 0.3; return; }
    decisao(G, { tipo: 'ue_deficit', ref: c.id, titulo: 'Bruxelas abre procedimento por déficit excessivo', texto: 'O déficit está acima de 3% do PIB há mais de um ano (' + U.fmt(c.eco.deficit, 1) + '%). A Comissão Europeia exige um plano de correção, sob risco de multa e de perder fundos.', opcoes: [
      { k: 'ajuste', txt: 'Apresentar um ajuste duro', d: 'Bruxelas e o mercado aprovam; servidores e aposentados vão à rua.' },
      { k: 'prazo', txt: 'Negociar mais prazo', d: 'Ganha tempo; custa credibilidade e capital político em Bruxelas.' },
      { k: 'desafiar', txt: 'Desafiar Bruxelas', d: 'Aplausos da base soberanista; spread sobe e a multa vira ameaça real.' }] });
  }
  // ---------- resgate do FMI ----------
  function resgate(G) {
    todos(G).forEach(function (c) {
      if (!c.mkt || c.euro || c.fmiAte > G.t) return;
      var aperto = c.mkt.risco > 750 || (c.eco.conf < 18 && c.eco.divida > 85 && c.par && c.par.emergente);
      if (!aperto) return;
      c.fmiAte = G.t + 36;
      var p = G.jogador;
      if (p.pais === c.id && K().ehChefeGoverno(p, c)) {
        decisao(G, { tipo: 'fmi', ref: c.id, titulo: 'O FMI na porta', texto: 'Reservas caindo, risco-país em ' + Math.round(c.mkt.risco) + ' pontos e o câmbio sem freio. O Fundo oferece um pacote, com condições.', opcoes: [
          { k: 'aceitar', txt: 'Aceitar o pacote com condicionalidades', d: 'Mercado respira; cortes e reformas exigidas custam caro nas ruas.' },
          { k: 'china', txt: 'Buscar socorro bilateral (China, Golfo)', d: 'Menos condições, mais dependência; Washington não gosta.' },
          { k: 'recusar', txt: 'Recusar e controlar o câmbio', d: 'Soberania no discurso; inflação e fuga de capitais na prática.' }] });
      } else {
        aplicaFMI(G, c, c.gov && (U.byId(c.politicos || [], c.gov.chefe) || {}).pos && U.byId(c.politicos, c.gov.chefe).pos.e < -40 ? 'recusar' : 'aceitar', true);
      }
    });
  }
  function aplicaFMI(G, c, k, npc) {
    c.extra = c.extra || {};
    if (k === 'aceitar') { PG.sis.choque(G, c, 2.2, 'acordo com o FMI'); c.extra.def = (c.extra.def || 0) - 0.9; c.aprovExtra = (c.aprovExtra || 0) - 5; if (c.humor) { c.humor.serv = U.clamp((c.humor.serv || 50) - 8, 0, 100); c.humor.trab = U.clamp((c.humor.trab || 50) - 6, 0, 100); } PG.mundo.noticia(G, c.id, nm(c) + ' fecha acordo com o FMI: US$ ' + U.rint(10, 50) + ' bilhões em troca de ajuste fiscal e reformas.', 'governo', { peso: 1 }); return 'O dinheiro chega e o câmbio estabiliza. As condições do Fundo vão doer por dois anos.'; }
    if (k === 'china') { PG.sis.choque(G, c, 1, 'socorro bilateral'); if (c.rel) { c.rel.cn = U.clamp((c.rel.cn || 0) + 15, -100, 100); c.rel.us = U.clamp((c.rel.us || 0) - 10, -100, 100); } PG.mundo.noticia(G, c.id, nm(c) + ' recebe linha de swap da China e evita o FMI.', 'governo'); return 'O socorro chega sem cartilha fiscal, mas com contratos e portos na mesa.'; }
    PG.sis.choque(G, c, -1.8, 'controle de capitais'); c.extra.inf = (c.extra.inf || 0) + 2.5; c.aprovExtra = (c.aprovExtra || 0) + (npc ? 1 : 3);
    PG.mundo.noticia(G, c.id, nm(c) + ' recusa o FMI e impõe controle de câmbio. Mercado paralelo dispara.', 'governo', { peso: 1 });
    return 'Você ganha a manchete da soberania. O dólar paralelo e a inflação cobram a conta.';
  }

  // ---------- Tier 5: decisões ativas nos organismos ----------
  var T5 = {
    onu: [{ titulo: 'Mediação de um cessar-fogo', texto: 'Uma guerra regional mata civis todos os dias. O Conselho de Segurança está travado por vetos.', ops: [
      { k: 'mediar', txt: 'Mediar pessoalmente', d: 'Viagens a duas capitais em guerra. Se der certo, Nobel na conversa; se der errado, desgaste.', ok: 0.4, sim: { prest: 10, fama: 8 }, nao: { prest: -3, fama: 4 }, tensao: -12 },
      { k: 'sancoes', txt: 'Pressionar por sanções', d: 'Agrada ao Ocidente, irrita o agressor e seus aliados.', ok: 0.7, sim: { prest: 4 }, nao: { prest: -2 }, tensao: -4 },
      { k: 'neutro', txt: 'Manter a neutralidade da Secretaria', d: 'Ninguém reclama; a guerra continua.', ok: 1, sim: { prest: -2 }, tensao: 2 }] }],
    fmi: [{ titulo: 'Resgate de um país em default', texto: 'Um governo do Sul Global pede socorro de emergência. Os acionistas do Fundo divergem sobre as condições.', ops: [
      { k: 'duro', txt: 'Condições duras', d: 'Credibilidade do Fundo intacta; protestos no país e críticas ao "receituário".', ok: 0.8, sim: { prest: 4, rep: -2 }, nao: { prest: -2 }, cres: -0.1 },
      { k: 'brando', txt: 'Condições brandas e prazo longo', d: 'Aplausos do Sul Global; Washington e Berlim desconfiam.', ok: 0.6, sim: { prest: 5, pop: 2 }, nao: { prest: -4 }, cres: 0.1 },
      { k: 'negar', txt: 'Negar o resgate', d: 'Contágio possível em outros emergentes.', ok: 1, sim: { prest: -5 }, cres: -0.3 }] }],
    omc: [{ titulo: 'Guerra tarifária entre gigantes', texto: 'EUA e China trocam tarifas e ameaçam a cadeia global. Os dois pedem que a OMC "não se meta".', ops: [
      { k: 'painel', txt: 'Abrir painel de arbitragem', d: 'Lento, mas institucional.', ok: 0.5, sim: { prest: 6 }, nao: { prest: -2 }, cres: 0.15 },
      { k: 'cupula', txt: 'Convocar cúpula de emergência', d: 'Alto risco, alta visibilidade.', ok: 0.3, sim: { prest: 10, fama: 6 }, nao: { prest: -4, fama: 3 }, cres: 0.3 },
      { k: 'aguardar', txt: 'Aguardar', d: 'A OMC some do noticiário.', ok: 1, sim: { prest: -3 }, cres: -0.1 }] }],
    oms: [{ titulo: 'Surto de um vírus novo', texto: 'Casos de uma síndrome respiratória crescem em três países. Declarar emergência mexe com turismo e bolsas.', ops: [
      { k: 'declarar', txt: 'Declarar emergência global já', d: 'Se for sério, você salvou vidas; se não, foi alarmista.', ok: 0.55, sim: { prest: 8 }, nao: { prest: -4, rep: -2 }, cres: -0.1 },
      { k: 'monitorar', txt: 'Monitorar mais duas semanas', d: 'Prudente; pode ser tarde demais.', ok: 0.6, sim: { prest: 2 }, nao: { prest: -6 } }] }],
    otan: [{ titulo: 'Provocação na fronteira leste', texto: 'Drones não identificados sobrevoam um país-membro. Alguns aliados querem invocar o Artigo 4.', ops: [
      { k: 'firme', txt: 'Reforçar tropas na fronteira', d: 'Dissuasão; a tensão sobe antes de cair.', ok: 0.6, sim: { prest: 6 }, nao: { prest: -2 }, tensao: 5 },
      { k: 'dialogo', txt: 'Abrir canal de diálogo', d: 'Bálticos e Polônia acusam fraqueza.', ok: 0.5, sim: { prest: 5 }, nao: { prest: -4 }, tensao: -8 }] }],
    bm: [{ titulo: 'Fundo climático para países pobres', texto: 'Doadores prometem bilhões, mas querem controle sobre os projetos.', ops: [
      { k: 'ambicioso', txt: 'Meta ambiciosa e gestão local', d: 'Aplausos no Sul; doadores reclamam.', ok: 0.5, sim: { prest: 7 }, nao: { prest: -3 } },
      { k: 'seguro', txt: 'Projetos seguros e controle dos doadores', d: 'Menos impacto, menos risco.', ok: 0.85, sim: { prest: 3 } }] }],
    ue: [{ titulo: 'Diretiva europeia em disputa', texto: 'Uma diretiva sobre regras fiscais e investimento verde divide o Conselho: o Norte quer disciplina, o Sul quer espaço para investir.', ops: [
      { k: 'disciplina', txt: 'Regra fiscal mais dura', d: 'Mercados aplaudem; Itália, Espanha e Portugal protestam.', ok: 0.6, sim: { prest: 5 }, nao: { prest: -3 }, euro: -0.3 },
      { k: 'investir', txt: 'Exceção para investimento verde e defesa', d: 'Crescimento no médio prazo; o Norte acusa leniência.', ok: 0.5, sim: { prest: 6 }, nao: { prest: -3 }, euro: 0.2 },
      { k: 'adiar', txt: 'Adiar a votação', d: 'Ninguém perde agora; o problema volta.', ok: 1, sim: { prest: -2 } }] }]
  };
  function orgDoJogador(G, p) {
    var t = K().tipos(p); if (t.indexOf('org') >= 0) { var r = K().papeis(p).filter(function (x) { return x.cargo.indexOf('org_') === 0; })[0]; return r ? r.cargo.slice(4) : null; }
    if (t.some(function (x) { return x.indexOf('eu_') === 0 && x !== 'eu_mep'; }) || K().tem(p, 'pres_comissao') || K().tem(p, 'pres_conselho')) return 'ue';
    return null;
  }
  function tier5(G) {
    var p = G.jogador; if (!p || p.aposentado || K().tier(G, p) < 5) return;
    if ((G.decisoes || []).some(function (d) { return d.tipo === 't5' && !d.feita; }) || !U.chance(0.12)) return;
    var org = orgDoJogador(G, p), L = T5[org]; if (!L) return;
    var cen = U.pick(L);
    decisao(G, { tipo: 't5', ref: org, titulo: cen.titulo, texto: cen.texto, opcoes: cen.ops.map(function (o) { return { k: o.k, txt: o.txt, d: o.d }; }) });
  }
  function decidirT5(G, d, k) {
    var p = G.jogador, cen = null; (T5[d.ref] || []).forEach(function (c) { if (c.titulo === d.titulo) cen = c; });
    var o = cen && cen.ops.filter(function (x) { return x.k === k; })[0]; if (!o) return 'Decisão registrada.';
    var ok = U.chance(o.ok), ef = ok ? o.sim : (o.nao || o.sim);
    var msg = K().aplicaEf(G, p, ef);
    if (o.tensao) G.global.tensao = U.clamp(G.global.tensao + (ok ? o.tensao : -o.tensao / 2), 5, 100);
    if (o.cres) G.global.choques.push({ id: 't5_' + d.ref, nome: d.titulo, pib: ok ? o.cres : -Math.abs(o.cres), inf: 0, ate: G.t + 12 });
    if (o.euro) todos(G).forEach(function (c) { if (c.euro && c.mkt) PG.sis.choque(G, c, o.euro, d.titulo); });
    PG.mundo.noticia(G, 'mundo', d.titulo + ': ' + p.nome + ' decide "' + o.txt.toLowerCase() + '". ' + (ok ? 'A aposta dá certo.' : 'O resultado decepciona.'), 'jogador', { valencia: ok ? 0.8 : -0.6 });
    if (PG.meta) PG.meta.marco(G, d.titulo + ': ' + o.txt.toLowerCase() + (ok ? ' (deu certo)' : ' (fracassou)'));
    return (ok ? 'Deu certo. ' : 'Não funcionou. ') + msg;
  }

  // ---------- apadrinhamento ----------
  function apadrinhar(G) {
    var p = G.jogador, c = G.paises[p.pais];
    var vivos = (p.afilhados || []).filter(function (id) { var n = U.byId(c.politicos || [], id); return n && !n.rompeu; });
    if (vivos.length >= 2) return { erro: 'Você já tem dois afilhados políticos. Ninguém consegue cuidar de mais.' };
    if ((p.capital || 0) < 10) return { erro: 'Precisa de 10 de capital político.' };
    p.capital -= 10;
    var n = { id: U.uid('np'), nome: U.nome(c.def.lang), partido: p.partido, cargo: 'Vereador(a) em ascensão', influencia: 2, ganancia: U.rand() * 0.5, lealdade: 0.55 + U.rand() * 0.35, ambicao: 0.5 + U.rand() * 0.5,
      pos: { e: p.pos.e + U.gauss() * 10, s: p.pos.s + U.gauss() * 10, a: p.pos.a, g: p.pos.g }, rel: 70, rancor: 0, deve: 0, credor: 0, recebeu: false, investigado: false, memoria: [], afilhado: true, padrinhoDesde: G.t, nasc: U.ano(G.t) - U.rint(24, 32) };
    PG.sis.completaNpc(n); c.politicos.push(n);
    p.afilhados = vivos.concat([n.id]);
    PG.mundo.noticia(G, c.id, p.nome + ' apadrinha ' + n.nome + ', jovem quadro do ' + PG.bast.sigla(c, p.partido) + ', e passa a levá-lo(a) às agendas.', 'jogador');
    return { msg: n.nome + ' é seu/sua afilhado(a) político(a). Cresce com a sua sombra; um dia pode querer sair dela.' };
  }
  function afilhadosMes(G) {
    var p = G.jogador; if (!p || !(p.afilhados || []).length) return; var c = G.paises[p.pais];
    p.afilhados.forEach(function (id) {
      var n = U.byId(c.politicos || [], id); if (!n || n.rompeu) return;
      n.influencia = Math.min(25, n.influencia + 0.12 + p.fama / 1500);
      var risco = (n.ambicao - 0.6) * 0.02 + (p.pop < 35 ? 0.01 : 0) + (n.rel < 30 ? 0.02 : 0);
      if (G.t - n.padrinhoDesde > 24 && U.chance(Math.max(0, risco))) {
        n.rompeu = G.t; n.rel = -30; n.rancor = 50;
        PG.mundo.noticia(G, c.id, n.nome + ', afilhado(a) político(a) de ' + p.nome + ', rompe publicamente: "Tenho luz própria."', 'jogador', { valencia: -0.7 });
        K().aplicaEf(G, p, { prest: -3 }, true);
      }
    });
  }

  // ---------- Veredito da História ----------
  function veredito(G) {
    var p = G.jogador, c = G.paises[p.pais]; if (p.veredito) return p.veredito;
    var leis = (p.leisAprovadas || []).filter(function (l) { return !l.local; });
    var sobrevivem = leis.map(function (l) {
      var b = PG.POLITICAS.filter(function (x) { return x.nome === l.nome || l.nome.indexOf(x.nome) >= 0; })[0];
      var ap = b && PG.eco && PG.eco.apoioPublico ? PG.eco.apoioPublico(b, false) : 50;
      var surv = U.clamp(0.35 + (ap - 50) / 80 + (c.leis && b && c.leis[b.id] ? 0.25 : -0.2) + U.gauss() * 0.1, 0.05, 0.97);
      return { nome: l.nome, ano: U.ano(l.t), dura: U.chance(surv) ? (U.chance(0.5) ? 30 : 20) : U.rint(2, 12) };
    });
    var duram = sobrevivem.filter(function (x) { return x.dura >= 20; }).length;
    var h = p.hist || {}, popMed = h.pop && h.pop.length ? U.sum(h.pop, function (x) { return x; }) / h.pop.length : p.pop;
    var cred = p.cred != null ? p.cred : 55, provas = (p.provas || []).length, nivel = K().nivelMax(p);
    var eco = c.eco, ecoNota = U.clamp(50 + (eco.cres - 2) * 8 - Math.max(0, eco.inf - 4) * 3 - Math.max(0, eco.divida - 90) * 0.4, 0, 100);
    // projeção de 20 anos: o rumo atual com ruído
    var pib20 = Math.round(((Math.pow(1 + (eco.cres * 0.6 + 1.2) / 100, 20) - 1) * 100) + U.gauss() * 6), div20 = Math.round(U.clamp(eco.divida + (eco.deficit - 2.5) * 6 + U.gauss() * 10, 20, 250));
    var cls;
    if (provas >= 3 || p.inelegivelAte > 0 || (p.rep || 50) < 20) cls = 'Pária';
    else if (duram >= 3 && cred >= 60 && ecoNota >= 50 && nivel >= 6) cls = 'Estadista';
    else if (duram >= 2) cls = 'Reformista';
    else if (popMed >= 55 && cred < 50) cls = 'Populista';
    else cls = 'Sobrevivente';
    var DESC = { 'Estadista': 'Reformas que atravessaram governos, palavra cumprida e um país mais sólido do que encontrou.', 'Reformista': 'Mudou leis que continuaram de pé muito depois de sair. Nem sempre foi amado, mas deixou obra.', 'Populista': 'Popular enquanto durou, com promessas maiores que a entrega. Os números depois cobraram a conta.', 'Sobrevivente': 'Atravessou crises, trocou de lado quando precisou e ficou. A história lembra mais da permanência do que da obra.', 'Pária': 'O nome ficou associado a escândalos e processos. Os aliados de antes evitam citá-lo.' };
    var morte = p.morreu ? U.ano(G.t) : U.ano(G.t) + U.rint(8, 22), idade = K().idade(p, G) + (morte - U.ano(G.t));
    var marcos = (p.marcos || []).slice(0, 15).reverse().map(function (m) { return m.txt; });
    var obit = (p.morreu ? 'Morreu' : 'Morre, em ' + morte + ',') + ' aos ' + idade + ' anos, ' + p.nome + ', ' + (K().tituloAtual(p) || 'ex-' + (p.historico && p.historico.length ? p.historico[p.historico.length - 1].cargo.replace(/_/g, ' ') : 'político(a)')) + '. ' +
      DESC[cls] + (marcos.length ? ' Entre os momentos lembrados: ' + marcos.slice(-3).join('; ') + '.' : '') + (duram ? ' ' + duram + ' das leis que aprovou continuavam em vigor duas décadas depois.' : '');
    p.veredito = { cls: cls, desc: DESC[cls], leis: sobrevivem, duram: duram, popMed: Math.round(popMed), cred: Math.round(cred), ecoNota: Math.round(ecoNota), pib20: pib20, div20: div20, ano: U.ano(G.t) + 20, obit: obit };
    if (PG.meta) PG.meta.marco(G, 'veredito da história: ' + cls);
    return p.veredito;
  }

  function mes(G) {
    mercadosGlobais(G); contagioEuro(G); resgate(G);
    if (G.jogador && !G.jogador.aposentado) { pressaoUE(G); tier5(G); afilhadosMes(G); }
  }
  function decidir(G, d, k) {
    var p = G.jogador, c = G.paises[p.pais];
    if (d.tipo === 'fmi') return aplicaFMI(G, c, k, false);
    if (d.tipo === 't5') return decidirT5(G, d, k);
    if (d.tipo === 'ue_deficit') {
      c.extra = c.extra || {};
      if (k === 'ajuste') { c.extra.def = (c.extra.def || 0) - 0.9; PG.sis.choque(G, c, 0.8, 'plano de ajuste enviado a Bruxelas'); c.aprovExtra = (c.aprovExtra || 0) - 3; if (c.humor) { c.humor.serv = U.clamp((c.humor.serv || 50) - 6, 0, 100); c.humor.apos = U.clamp((c.humor.apos || 50) - 4, 0, 100); } return 'Bruxelas aceita o plano. Os sindicatos já marcaram greve.'; }
      if (k === 'prazo') { p.capital = Math.max(0, (p.capital || 0) - 8); p.cred = Math.max(0, (p.cred || 60) - 3); c.extra.def = (c.extra.def || 0) - 0.3; return 'Mais dois anos de prazo, em troca de compromissos que você vai ter de cumprir.'; }
      PG.sis.choque(G, c, -1.2, 'governo desafia Bruxelas'); c.aprovExtra = (c.aprovExtra || 0) + 1.5; if (c.humor) c.humor.seg = U.clamp((c.humor.seg || 50) + 4, 0, 100); if (U.chance(0.4)) { c.extra.def = (c.extra.def || 0) + 0.2; PG.mundo.noticia(G, c.id, 'Comissão Europeia suspende parte dos fundos de coesão para ' + nm(c) + '.', 'governo', { valencia: -0.8 }); }
      return 'A base aplaude. O spread sobe e Bruxelas ameaça cortar fundos.';
    }
    return null;
  }
  return { mes: mes, decidir: decidir, choquesExtra: choquesExtra, apadrinhar: apadrinhar, veredito: veredito, T5: T5, aplicaFMI: aplicaFMI };
})();
