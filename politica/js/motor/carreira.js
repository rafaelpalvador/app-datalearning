/* Carreira do jogador: cargos, poderes de cada função, obrigações, candidaturas, ações e consequências. */
PG.carreira = (function () {
  var U = PG.util;

  // ---------- consultas ----------
  function paisDe(G, p) { return G.paises[p.pais]; }
  function cargoDef(paisId, id) {
    var d = PG.PAISES.filter(function (x) { return x.id === paisId; })[0];
    var c = d && d.cargos.filter(function (x) { return x.id === id; })[0];
    if (c) return c;
    var u = PG.UE_CARGOS.filter(function (x) { return x.id === id; })[0];
    if (u) return u;
    var o = PG.ORGS.filter(function (x) { return 'org_' + x.id === id; })[0];
    if (o) return { id: 'org_' + o.id, titulo: o.cargo, nivel: 6, tipo: 'org', org: o.id, mandato: o.mandato };
    return null;
  }
  function papeis(p) { return [p.mandato, p.funcao].filter(Boolean); }
  function tem(p, id) { return !!p && papeis(p).some(function (r) { return r.cargo === id; }); }
  function temTipo(p, tipo) { return !!p && papeis(p).some(function (r) { var d = cargoDef(p.pais, r.cargo); return d && d.tipo === tipo; }); }
  function tipos(p) { return papeis(p).map(function (r) { var d = cargoDef(p.pais, r.cargo); return d ? d.tipo : null; }).filter(Boolean); }
  function nivelMax(p) {
    var n = 0;
    (p.historico || []).concat(papeis(p)).forEach(function (r) { var d = cargoDef(p.pais, r.cargo); if (d && d.nivel > n) n = d.nivel; });
    return n;
  }
  function jaFoi(p, tiposOuIds) {
    return (p.historico || []).concat(papeis(p)).some(function (r) { var d = cargoDef(p.pais, r.cargo); return d && (tiposOuIds.indexOf(d.tipo) >= 0 || tiposOuIds.indexOf(d.id) >= 0); });
  }
  function jaFoiArea(p, area) {
    return (p.historico || []).concat(papeis(p)).some(function (r) { return r.area === area; });
  }
  function licenciado(p, G) {
    // No presidencialismo, parlamentar que vira ministro se licencia do mandato
    var c = G.paises[p.pais];
    return c.def.sistema === 'presidencial' && !!p.funcao && ['ministro', 'min_junior'].indexOf(cargoDef(p.pais, p.funcao.cargo).tipo) >= 0;
  }
  function ehLegislador(p) { return tipos(p).some(function (t) { return ['leg_local', 'leg_reg', 'leg_nac', 'leg_sup', 'eu_mep', 'pres_casa'].indexOf(t) >= 0; }); }
  function ehExecutivo(p) { return tipos(p).some(function (t) { return ['exec_local', 'exec_reg', 'chefe_gov', 'chefe_ambos', 'chefe_estado', 'ministro'].indexOf(t) >= 0; }); }
  function votaEm(p, casa) {
    if (!p || !p.mandato) return false;
    var G = PG.G; if (licenciado(p, G)) return false;
    var t = cargoDef(p.pais, p.mandato.cargo).tipo;
    if (casa === 'camara') return t === 'leg_nac' && !(p.funcao && cargoDef(p.pais, p.funcao.cargo).neutro);
    if (casa === 'senado') return t === 'leg_sup';
    return false;
  }
  function casaDoJogador(p) { if (votaEm(p, 'camara')) return 'camara'; if (votaEm(p, 'senado')) return 'senado'; return null; }
  function ehChefeGoverno(p, c) { return !!p && !!c && p.pais === c.id && (temTipo(p, 'chefe_gov') || temTipo(p, 'chefe_ambos')); }
  function sanciona(p, c) {
    if (!p || p.pais !== c.id) return false;
    if (c.def.leg.sancao === 'presidente') return temTipo(p, 'chefe_ambos');
    if (c.def.leg.sancao === 'veto_fraco') return temTipo(p, 'chefe_estado');
    return false;
  }
  function podeSerChefeGov(p, c) {
    if (c.id === 'uk' && !tem(p, 'mp')) return false;
    return !!p.mandato && cargoDef(p.pais, p.mandato.cargo).tipo === 'leg_nac' || nivelMax(p) >= 4;
  }
  function tituloAtual(p) {
    var r = papeis(p).map(function (x) { var d = cargoDef(p.pais, x.cargo); return d.titulo + (x.area ? ' — ' + PG.AREAS[x.area] : ''); });
    return r.length ? r.join(' · ') : 'Sem mandato (filiado(a) ao partido)';
  }
  function idade(p, G) { return p.idade0 + Math.floor(G.t / 12); }

  // ---------- criação ----------
  var FORMACOES = [
    { id: 'advogado', nome: 'Advocacia', bonus: { prest: 6, rep: 2 }, txt: 'Conhece o processo legislativo e a Constituição.' },
    { id: 'sindicalista', nome: 'Movimento sindical', bonus: { grupos: { trab: 20, serv: 10, empr: -10 }, fama: 6 }, txt: 'Base sólida entre trabalhadores.' },
    { id: 'empresario', nome: 'Empresário(a)', bonus: { fundos: 400, grupos: { empr: 20, merc: 10, trab: -8 } }, txt: 'Dinheiro para campanha e contatos no mercado.' },
    { id: 'professor', nome: 'Professor(a) universitário(a)', bonus: { prest: 8, grupos: { jovens: 12, serv: 6 } }, txt: 'Respeito intelectual e formulação de políticas.' },
    { id: 'militar', nome: 'Carreira militar ou policial', bonus: { grupos: { relig: 8, media: 8, jovens: -6 }, rep: 4, fama: 4 }, txt: 'Imagem de ordem e disciplina.' },
    { id: 'jornalista', nome: 'Jornalismo', bonus: { fama: 18 }, txt: 'Rosto conhecido e trânsito na imprensa.' },
    { id: 'religioso', nome: 'Liderança religiosa', bonus: { grupos: { relig: 25, jovens: -6 }, fama: 8 }, txt: 'Rede de fiéis que vota junto.' },
    { id: 'ativista', nome: 'Ativismo social e ambiental', bonus: { grupos: { verdes: 20, jovens: 12, agro: -10 }, fama: 6, rep: 4 }, txt: 'Mobilização nas ruas e nas redes.' },
    { id: 'medico', nome: 'Medicina', bonus: { grupos: { apos: 10, pobres: 8 }, rep: 6 }, txt: 'Confiança da população.' },
    { id: 'economista', nome: 'Economia', bonus: { prest: 6, grupos: { merc: 15, empr: 5 } }, txt: 'Credibilidade com o mercado.' }
  ];

  function novoJogador(G, o) {
    var c = G.paises[o.pais];
    var ideo = U.byId(PG.IDEOLOGIAS, o.ideo);
    var p = { nome: o.nome, idade0: o.idade, pais: o.pais, partido: o.partido, ideo: o.ideo, pos: { e: ideo.pos.e, s: ideo.pos.s, a: ideo.pos.a, g: ideo.pos.g },
      formacao: o.formacao, base: o.base || c.def.bases[0], mandato: null, funcao: null, historico: [], lider: false,
      pop: 50, fama: 5, prest: 10, rep: 70, fundos: 80, partidoRel: 55, coer: 70, grupos: {}, pa: 4, paMax: 4,
      candidatura: null, campanha: 0, faltas: { ano: U.ano(G.t), sessoes: 0, aus: 0 }, risco: 0, investigado: false, inelegivelAte: -1,
      local: null, leisAprovadas: [], conquistas: [], registro: [], obrigacoes: {}, orcamentoAno: null, grupoUE: null, aposentado: false };
    PG.GRUPOS.forEach(function (g) { p.grupos[g.id] = Math.round(PG.leg.alinhamento({ e: g.pos.e, s: g.pos.s }, p.pos) * 25); });
    var F = U.byId(FORMACOES, o.formacao);
    if (F) aplicaEf(G, p, F.bonus, true);
    var pa = U.byId(c.partidos, p.partido); p.grupoUE = pa.grupoUE || null;
    // cargo inicial
    if (o.inicio && o.inicio !== 'nenhum') {
      var cd = cargoDef(p.pais, o.inicio);
      var fim = proximaEleicao(G, c, cd.cal);
      p.mandato = { cargo: cd.id, desde: G.t, ate: fim, base: p.base };
      p.fama += cd.nivel * 8; p.prest += cd.nivel * 8;
      if (cd.tipo === 'exec_local' || cd.tipo === 'exec_reg' || cd.tipo === 'leg_local' || cd.tipo === 'leg_reg') p.local = { aprov: 50, caixa: 10, projetos: {} };
    }
    p.paMax = paMaximo(p); p.pa = p.paMax;
    G.jogador = p;
    registro(G, p, 'Início da carreira em ' + c.def.nome + ', filiado(a) ao ' + pa.sigla + '.');
    return p;
  }
  function proximaEleicao(G, c, cal) { if (!cal || c.eleicoes[cal] == null) return G.t + 48; return c.eleicoes[cal]; }

  // agenda: 3 slots na base, 4 com cargo executivo ou de comando, 5 com um gabinete forte
  function paMaximo(p) {
    var G = PG.G, t = G ? tier(G, p) : 1;
    return 3 + (t >= 3 ? 1 : 0) + (G && PG.equipe && PG.equipe.forte && PG.equipe.forte(G) ? 1 : 0);
  }
  // degrau da carreira: 0 sem mandato · 1 vereador/deputado · 2 liderança, senado, presidência da casa ·
  // 3 ministro, governador, prefeito · 4 chefe de governo/Estado · 5 UE e organismos internacionais
  function tier(G, p) {
    var t = tipos(p), c = G.paises[p.pais];
    if (t.some(function (x) { return x === 'org' || (x.indexOf('eu_') === 0 && x !== 'eu_mep'); })) return 5;
    if (ehChefeGoverno(p, c) || t.indexOf('chefe_estado') >= 0 || t.indexOf('chefe_ambos') >= 0) return 4;
    if (t.some(function (x) { return x === 'ministro' || x === 'min_junior' || x === 'exec_reg' || x === 'exec_local'; })) return 3;
    if (t.indexOf('pres_casa') >= 0 || t.indexOf('leg_sup') >= 0 || (p.lider && t.length)) return 2;
    if (t.length) return 1;
    return 0;
  }

  function registro(G, p, txt) { p.registro.unshift({ t: G.t, txt: txt }); if (p.registro.length > 200) p.registro.length = 200; }

  // aplica um pacote de efeitos ao jogador
  function aplicaEf(G, p, ef, silencioso) {
    var msgs = [];
    if (ef.pop === 'sorte') { var d = U.rint(-6, 9); p.pop += d; msgs.push('popularidade ' + U.sinal(d, 0)); }
    else if (ef.pop) { p.pop += ef.pop; msgs.push('popularidade ' + U.sinal(ef.pop, 0)); }
    if (ef.fama) { p.fama += ef.fama; msgs.push('notoriedade ' + U.sinal(ef.fama, 0)); }
    if (ef.prest) { p.prest += ef.prest; msgs.push('prestígio ' + U.sinal(ef.prest, 0)); }
    if (ef.rep) { p.rep += ef.rep; msgs.push('reputação ' + U.sinal(ef.rep, 0)); }
    if (ef.fundos) { p.fundos += ef.fundos; msgs.push('fundos ' + U.sinal(ef.fundos, 0) + ' mil'); }
    if (ef.partido) { p.partidoRel += ef.partido; msgs.push('relação com o partido ' + U.sinal(ef.partido, 0)); }
    if (ef.coer) { p.coer += ef.coer; }
    if (ef.pa) { p.pa = Math.max(0, p.pa + ef.pa); }
    if (ef.risco) { p.risco += ef.risco; }
    if (ef.def) { var c = G.paises[p.pais]; c.extra = c.extra || {}; c.extra.def = (c.extra.def || 0) + ef.def; }
    if (ef.grupos) for (var g in ef.grupos) { p.grupos[g] = (p.grupos[g] || 0) + ef.grupos[g]; var gg = U.byId(PG.GRUPOS, g); msgs.push(gg.nome.toLowerCase() + ' ' + U.sinal(ef.grupos[g], 0)); }
    limites(p);
    return silencioso ? '' : msgs.join(', ');
  }
  function limites(p) {
    p.pop = U.clamp(p.pop, 0, 100); p.fama = U.clamp(p.fama, 0, 100); p.prest = U.clamp(p.prest, 0, 100); p.rep = U.clamp(p.rep, 0, 100);
    p.partidoRel = U.clamp(p.partidoRel, 0, 100); p.coer = U.clamp(p.coer, 0, 100); p.fundos = Math.max(0, Math.round(p.fundos));
    for (var g in p.grupos) p.grupos[g] = U.clamp(p.grupos[g], -100, 100);
  }

  // ---------- reações do eleitorado às leis e votos ----------
  function reacaoVoto(G, p, bill, voto) {
    if (voto !== 'sim' && voto !== 'nao') return;
    var pol = PG.leg.polDe(bill), k = voto === 'sim' ? 1 : -1;
    PG.sis.checaPromessas(G, bill.pol, (voto === 'sim') !== !!bill.revogar, voto === 'sim' ? 'votou a favor de "' + PG.leg.nomeProjeto(bill) + '"' : 'votou contra "' + PG.leg.nomeProjeto(bill) + '"');
    PG.GRUPOS.forEach(function (g) { p.grupos[g.id] += PG.eco.reacaoGrupo(pol, g, bill.revogar) * 0.3 * k; });
    var al = PG.leg.alinhamento(pol.pos, p.pos, bill.revogar) * k;
    if (al < -0.25) { p.coer -= 3; p.pop -= 1; }
    if (al > 0.25) p.coer += 1;
    var c = G.paises[p.pais];
    if (!bill.ue) {
      var meu = U.byId(c.partidos, p.partido);
      var orient = PG.leg.apoioPartido(G, c, meu, bill) > 0.5 ? 'sim' : 'nao';
      if (orient !== voto) { p.partidoRel -= 5; if (p.funcao && cargoDef(p.pais, p.funcao.cargo).tipo === 'ministro' && bill.autor.tipo === 'governo') demitir(G, p, 'Você votou contra o governo.'); }
      else p.partidoRel += 1;
    }
    limites(p);
  }

  function reacaoJogadorLei(G, c, bill) {
    var p = G.jogador; if (!p || p.pais !== c.id) return;
    if (ehChefeGoverno(p, c) || (bill.autor.tipo === 'jogador')) {
      var pol = PG.leg.polDe(bill);
      PG.GRUPOS.forEach(function (g) { p.grupos[g.id] += PG.eco.reacaoGrupo(pol, g, bill.revogar) * 0.4; });
      limites(p);
    }
  }
  function reacaoJogadorLeiUE(G, bill) {
    var p = G.jogador; if (!p || bill.autor.tipo !== 'jogador') return;
    var pol = PG.eco.POLUE[bill.pol];
    PG.GRUPOS.forEach(function (g) { p.grupos[g.id] += PG.eco.reacaoGrupo(pol, g, bill.revogar) * 0.3; });
    limites(p);
  }

  function leiAprovada(G, bill, c) {
    PG.sis.capital(G, 8, 'lei sua aprovada');
    var p = G.jogador;
    p.prest += 5; p.fama += 4;
    p.leisAprovadas.push({ t: G.t, nome: PG.leg.nomeProjeto(bill), pais: c ? c.id : 'ue' });
    if (PG.meta) PG.meta.marco(G, 'aprovou a lei "' + PG.leg.nomeProjeto(bill) + '"');
    registro(G, p, 'Sua proposta "' + PG.leg.nomeProjeto(bill) + '" foi aprovada.');
    if (c) PG.bast.repercussao(G, 'Aprovada a lei "' + PG.leg.nomeProjeto(bill) + '", de autoria de ' + p.nome + '.', { pol: bill.pol, revogar: bill.revogar, valencia: 0.6, detalhe: (PG.eco.POL[bill.pol] || {}).desc });
    conquista(G, p, 'primeira_lei', 'Primeira lei aprovada');
    if (p.leisAprovadas.length >= 10) conquista(G, p, 'legislador', 'Dez leis aprovadas');
    limites(p);
  }
  function leiRejeitada(G, bill) {
    PG.sis.capital(G, -8, 'projeto seu derrotado');
    var p = G.jogador; p.prest -= 2;
    registro(G, p, 'Sua proposta "' + PG.leg.nomeProjeto(bill) + '" foi rejeitada.'); limites(p);
  }
  function conquista(G, p, id, nome) { if (p.conquistas.some(function (x) { return x.id === id; })) return; p.conquistas.push({ id: id, nome: nome, t: G.t }); registro(G, p, 'Conquista: ' + nome + '.'); }

  // ---------- posse e perda de cargos ----------
  function posse(G, p, cargoId, extra) {
    var c = G.paises[p.pais], d = cargoDef(p.pais, cargoId);
    var r = { cargo: cargoId, desde: G.t };
    if (extra) for (var k in extra) r[k] = extra[k];
    var eleito = d.acesso === 'eleicao' || d.acesso === 'indireta' || (d.tipo === 'eu_mep');
    if (eleito) {
      if (p.mandato) encerra(G, p, 'mandato');
      if (p.funcao) {
        var tf = cargoDef(p.pais, p.funcao.cargo).tipo;
        var executivo = ['chefe_ambos', 'chefe_estado', 'exec_local', 'exec_reg'].indexOf(d.tipo) >= 0;
        if (executivo || tf === 'pres_casa' || tf === 'org' || tf.indexOf('eu_') === 0 || c.def.sistema === 'presidencial') { registro(G, p, 'Você deixa o cargo de ' + cargoDef(p.pais, p.funcao.cargo).titulo + ' para assumir o novo mandato.'); encerra(G, p, 'funcao'); }
      }
      r.ate = d.cal ? (c.eleicoes[d.cal] != null ? c.eleicoes[d.cal] : G.t + d.mandato) : G.t + d.mandato;
      if (d.cal && d.mandato > (c.def.cal[d.cal] || {}).cada) r.ate = G.t + d.mandato; // senado: dois ciclos
      if (d.tipo === 'eu_mep') r.ate = G.ue.proxEleicao;
      p.mandato = r;
    } else {
      if (p.funcao) encerra(G, p, 'funcao');
      if (d.mandato) r.ate = G.t + d.mandato;
      p.funcao = r;
    }
    if (['exec_local', 'exec_reg', 'leg_local', 'leg_reg'].indexOf(d.tipo) >= 0) p.local = { aprov: 50, caixa: d.tipo === 'exec_reg' ? 14 : 10, projetos: {} };
    if (d.tipo === 'org' || d.tipo.indexOf('eu_') === 0 && d.tipo !== 'eu_mep') {
      // função internacional: renuncia ao mandato nacional
      if (p.mandato && cargoDef(p.pais, p.mandato.cargo).tipo !== 'eu_mep' && d.tipo === 'org') { registro(G, p, 'Você renuncia ao mandato de ' + cargoDef(p.pais, p.mandato.cargo).titulo + ' para assumir o cargo internacional.'); encerra(G, p, 'mandato'); }
      if (p.mandato && d.tipo !== 'eu_pres_pe' && d.tipo !== 'org') encerra(G, p, 'mandato');
    }
    p.prest += d.nivel * 3; p.fama += d.nivel * 4;
    p.paMax = paMaximo(p);
    registro(G, p, 'Posse como ' + d.titulo + (r.area ? ' (' + PG.AREAS[r.area] + ')' : '') + '.');
    PG.mundo.noticia(G, p.pais, p.nome + ' toma posse como ' + d.titulo + (r.area ? ' (' + PG.AREAS[r.area] + ')' : '') + '.', 'jogador');
    conquista(G, p, 'nivel' + d.nivel, 'Chegou ao nível ' + d.nivel + ': ' + d.titulo);
    if (d.tipo === 'chefe_ambos' || d.tipo === 'chefe_gov') conquista(G, p, 'topo', 'Chefe de governo');
    limites(p);
  }
  function encerra(G, p, qual) {
    var r = p[qual]; if (!r) return;
    var d = cargoDef(p.pais, r.cargo);
    p.historico.push({ cargo: r.cargo, de: r.desde, ate: G.t, area: r.area || null });
    p[qual] = null;
    var cp = G.paises[p.pais];
    if ((d.tipo === 'chefe_ambos' || d.tipo === 'chefe_gov') && cp.gov.chefe === p.nome) {
      // sucessão: vice ou novo líder do partido assume até a próxima formação de governo/eleição
      var suc = d.tipo === 'chefe_ambos' ? U.nome(cp.def.lang) : U.byId(cp.partidos, cp.gov.chefePartido).lider;
      if (suc === p.nome) suc = U.nome(cp.def.lang);
      cp.gov.chefe = suc; if (d.tipo === 'chefe_ambos') cp.gov.chefeEstado = suc;
    }
    if (d.tipo === 'chefe_estado' && cp.gov.chefeEstado === p.nome) cp.gov.chefeEstado = U.nome(cp.def.lang);
    if (d.tipo === 'chefe_ambos' || d.tipo === 'chefe_gov') cp.controladoJogador = false;
    if (['exec_local', 'exec_reg', 'leg_local', 'leg_reg'].indexOf(d.tipo) >= 0 && !papeis(p).some(function (x) { return ['exec_local', 'exec_reg', 'leg_local', 'leg_reg'].indexOf(cargoDef(p.pais, x.cargo).tipo) >= 0; })) p.local = null;
    if (d.tipo === 'pres_casa' || d.tipo === 'chefe_gov') {}
    p.paMax = paMaximo(p);
  }
  function demitir(G, p, motivo) {
    if (!p.funcao) return;
    var d = cargoDef(p.pais, p.funcao.cargo);
    registro(G, p, 'Exonerado(a) do cargo de ' + d.titulo + '. ' + motivo);
    PG.mundo.noticia(G, p.pais, p.nome + ' deixa o cargo de ' + d.titulo + '. ' + motivo, 'jogador');
    encerra(G, p, 'funcao'); p.prest -= 4; limites(p);
  }

  function assumeChefeGov(G, p, c, cargo) {
    var d = cargo || c.def.cargos.filter(function (x) { return x.tipo === 'chefe_gov'; })[0];
    if (!d) return;
    if (d.tipo === 'chefe_gov') {
      if (!tem(p, d.id)) posse(G, p, d.id);
      p.funcao.ate = null;
    } else if (!tem(p, d.id)) posse(G, p, d.id);
    c.gov.chefe = p.nome; c.gov.chefePartido = p.partido; if (d.tipo === 'chefe_ambos') { c.gov.chefeEstado = p.nome; c.gov.chefeEstadoPartido = p.partido; }
    c.gov.desde = G.t;
    c.gov.ministros = PG.mundo.montaMinisterio(G, c);
    c.controladoJogador = true; c.ajuste = c.ajuste || 0;
  }
  function perdeChefeGov(G, p, c, motivo) {
    if (temTipo(p, 'chefe_gov')) { registro(G, p, 'Você deixa a chefia do governo. ' + motivo); encerra(G, p, 'funcao'); }
  }
  function revisaFuncoes(G, p, c) {
    // ministro de partido que saiu do governo perde o cargo
    if (p.funcao && p.pais === c.id) {
      var d = cargoDef(p.pais, p.funcao.cargo);
      if ((d.tipo === 'ministro' || d.tipo === 'min_junior') && c.gov.coal.indexOf(p.partido) < 0) demitir(G, p, 'Seu partido deixou o governo.');
      else if ((d.tipo === 'ministro' || d.tipo === 'min_junior') && c.def.sistema !== 'presidencial' && U.chance(0.5)) demitir(G, p, 'O novo governo montou outro gabinete.');
    }
    if (p.funcao && cargoDef(p.pais, p.funcao.cargo).tipo === 'ministro') {
      c.gov.ministros.forEach(function (m) { if (m.area === p.funcao.area) { m.nome = p.nome; m.partido = p.partido; m.jogador = true; } });
    }
  }

  // ---------- eleições do jogador ----------
  // Índice eleitoral do jogador numa disputa: força (s) contra a dificuldade do cargo (dif). Chance = sigmoide((s - dif) / 7).
  function indiceEleitoral(G, p, c, d) {
    var pa = U.byId(c.partidos, p.partido);
    var forcaPartido = (pa.voto || pa.cad / c.def.camara.total * 100);
    var s, dif;
    if (d.tipo.indexOf('exec') === 0) {
      dif = { exec_local: 36, exec_reg: 52 }[d.tipo] || 55;
      s = p.pop * 0.4 + p.fama * 0.3 + p.campanha * 0.35 + forcaPartido * 0.5 + (p.fundosCampanha || 0) / 40 - (p.investigado ? 12 : 0) + baseGrupos(p) * 0.1;
    } else {
      dif = { leg_local: 26, leg_reg: 38, leg_nac: 48, leg_sup: 60, eu_mep: 50 }[d.tipo] || 45;
      s = p.pop * 0.34 + p.fama * 0.3 + p.campanha * 0.35 + Math.min(18, forcaPartido * 0.7) + (p.fundosCampanha || 0) / 40 + (p.mandato && p.mandato.cargo === d.id ? 6 : 0) - (p.investigado ? 10 : 0) + baseGrupos(p) * 0.08;
      if (c.def.sistemaEleitoral === 'distrital' || c.id === 'us' || c.id === 'fr') s += (forcaPartido - 25) * 0.5; // distrital depende muito do partido
    }
    s += ((p.cred != null ? p.cred : 60) - 60) * 0.1 + (PG.meta ? PG.meta.dif(G).voto : 0);
    return { s: s, dif: dif };
  }
  function chanceLegislativa(G, p, c, d) {
    var x = indiceEleitoral(G, p, c, d);
    return U.clamp(U.sigmoid((x.s - x.dif) / 7), 0.02, 0.98);
  }
  function baseGrupos(p) { var w = function (g) { return PG.sis ? PG.sis.pesoGrupo(p.pais, g) : g.peso; }; return U.sum(PG.GRUPOS, function (g) { return w(g) * (p.grupos[g.id] || 0); }) / U.sum(PG.GRUPOS, w); }

  function chanceExecutivo(G, p, c, d) {
    var x = indiceEleitoral(G, p, c, d);
    return U.clamp(U.sigmoid((x.s - x.dif) / 7), 0.02, 0.97);
  }

  function eleicoesCargosJogador(G, p, c, key) {
    if (p.aposentado) return;
    var cand = p.candidatura;
    var resolvido = false;
    if (cand && cand.t === G.t) {
      var d = cargoDef(p.pais, cand.cargo);
      if (d.tipo === 'chefe_ambos' || d.tipo === 'chefe_estado') { /* resolvido em eleicoes.presidencial */ }
      else if (d.acesso === 'indireta') { /* resolvido em eleicaoIndireta */ }
      else {
        var rr = PG.corrida ? PG.corrida.resolverJogador(G, p, c, d) : null;
        if (rr && rr.segundo) { p.candidatura.t = G.t + 1; }
        else if (rr) resultadoEleicao(G, p, d, rr.ok, rr.pct, rr.detalhe);
        else {
          var ch = d.tipo.indexOf('exec') === 0 ? chanceExecutivo(G, p, c, d) : chanceLegislativa(G, p, c, d);
          resultadoEleicao(G, p, d, U.rand() < ch, null, 'Chance estimada pelas pesquisas: ' + U.fmt(ch * 100, 0) + '%.');
        }
        resolvido = true;
      }
    }
    // quem disputa a reeleição agora só deixa o cargo quando sair o resultado (inclusive de 2º turno)
    var disputaMesmo = p.candidatura && p.mandato && p.candidatura.cargo === p.mandato.cargo && p.candidatura.t >= G.t;
    // fim de mandato sem candidatura vitoriosa
    if (p.mandato && p.mandato.ate <= G.t && !disputaMesmo) {
      var dm = cargoDef(p.pais, p.mandato.cargo);
      if (dm.cal === key || dm.tipo === 'eu_mep' && key === 'europeia') {
        var renovou = p.mandato.desde === G.t; // reeleito agora
        if (!renovou) { registro(G, p, 'Seu mandato de ' + dm.titulo + ' terminou.'); encerra(G, p, 'mandato'); }
      }
    }
  }

  function resultadoEleicao(G, p, d, ganhou, pct, detalhe) {
    var c = G.paises[p.pais];
    p.candidatura = null;
    var gasto = p.fundosCampanha || 0; p.fundosCampanha = 0; p.campanha = 0; p.campRegiao = {};
    // mandato que venceu enquanto o resultado era apurado: termina agora (o eleito toma posse em seguida)
    if (p.mandato && p.mandato.cargo === d.id && p.mandato.ate <= G.t) {
      if (!ganhou) registro(G, p, 'Seu mandato de ' + d.titulo + ' terminou.');
      encerra(G, p, 'mandato');
    }
    PG.sis.capital(G, ganhou ? 15 : -5, ganhou ? 'vitória eleitoral' : 'derrota eleitoral');
    if (PG.meta) PG.meta.marco(G, (ganhou ? 'venceu' : 'perdeu') + ' a eleição para ' + d.titulo);
    if (ganhou) {
      registro(G, p, 'Eleito(a) ' + d.titulo + '! ' + (detalhe || ''));
      PG.mundo.noticia(G, p.pais, p.nome + ' (' + U.byId(c.partidos, p.partido).sigla + ') é eleito(a) ' + d.titulo + '.', 'jogador');
      if (d.tipo !== 'chefe_ambos') posse(G, p, d.id);
      p.ultimoResultado = { ganhou: true, cargo: d.titulo, detalhe: detalhe, t: G.t };
    } else {
      registro(G, p, 'Derrota na eleição para ' + d.titulo + '. ' + (detalhe || ''));
      PG.mundo.noticia(G, p.pais, p.nome + ' não consegue se eleger ' + d.titulo + '.', 'jogador');
      p.prest -= 3; p.ultimoResultado = { ganhou: false, cargo: d.titulo, detalhe: detalhe, t: G.t };
    }
    limites(p);
  }

  function eleicaoIndireta(G, p, c, d) {
    var ch = U.clamp((p.prest - d.prest + 20) / 60 + (c.gov.coal.indexOf(p.partido) >= 0 ? 0.25 : -0.1), 0.05, 0.9);
    var ok = U.rand() < ch;
    resultadoEleicao(G, p, d, ok, null, 'Eleição indireta pelo colégio parlamentar.');
    return ok;
  }

  // ---------- requisitos de candidatura (lei + convenção partidária) ----------
  var IDADE_MIN = { leg_local: 18, exec_local: 21, leg_reg: 21, leg_nac: 21, leg_sup: 35, exec_reg: 30, chefe_ambos: 35, chefe_estado: 35, eu_mep: 18 };

  function podeCandidatar(G, p, d) {
    var c = G.paises[p.pais];
    if (d.acesso !== 'eleicao' && d.acesso !== 'indireta') return 'Este cargo não é eletivo.';
    if (p.candidatura) return 'Você já tem candidatura registrada para ' + cargoDef(p.pais, p.candidatura.cargo).titulo + '.';
    if (temTipo(p, 'org') || temTipo(p, 'eu_comissario') || temTipo(p, 'eu_pres_com') || temTipo(p, 'eu_pres_cons')) return 'Quem ocupa cargo internacional não disputa eleição nacional. Deixe o cargo antes.';
    if (G.t <= p.inelegivelAte) return 'Você está inelegível (Lei da Ficha Limpa) até ' + U.data(p.inelegivelAte) + '.';
    var cal = d.tipo === 'eu_mep' ? null : d.cal;
    var tEleicao = d.tipo === 'eu_mep' ? G.ue.proxEleicao : c.eleicoes[cal];
    if (tEleicao == null) return 'Sem eleição prevista.';
    if (tEleicao - G.t > 14) return 'O prazo de candidaturas abre 14 meses antes da eleição (' + U.dataLonga(tEleicao) + ').';
    if (tEleicao - G.t < 1) return 'O prazo de registro (convenções partidárias) já passou.';
    var idMin = IDADE_MIN[d.tipo] || 18;
    if (c.id === 'us' && d.tipo === 'leg_nac') idMin = 25; if (c.id === 'us' && d.tipo === 'leg_sup') idMin = 30;
    if (idade(p, G) < idMin) return 'Idade mínima para o cargo: ' + idMin + ' anos.';
    if (tem(p, d.id) && d.limite) {
      var vezes = p.historico.filter(function (h) { return h.cargo === d.id; }).length + 1;
      if (vezes >= d.limite) return 'Limite de mandatos consecutivos atingido.';
    }
    if (d.limite === 1 && jaFoi(p, [d.id])) return 'Este cargo não admite reeleição.';
    if (d.poderes === 'moderador' && c.id === 'pt' && p.lider) return 'Em Portugal, candidatos a Presidente concorrem sem vínculo partidário formal; deixe a liderança do partido antes.';
    // convenção: o partido precisa escolher você
    var exige = d.prest * 0.8;
    if (p.prest < exige && p.partidoRel < 75) return 'Seu partido não vai escolher você na convenção: precisa de prestígio ' + Math.round(exige) + ' (você tem ' + Math.round(p.prest) + ') ou relação muito boa com o partido.';
    if ((d.tipo === 'chefe_ambos' || d.tipo === 'chefe_estado' || d.tipo === 'exec_reg') && !p.lider && p.partidoRel < 60) return 'Candidaturas majoritárias importantes exigem ser líder do partido ou ter relação ≥ 60 com ele.';
    return null;
  }

  function candidatar(G, p, cargoId) {
    var d = cargoDef(p.pais, cargoId), c = G.paises[p.pais];
    var erro = podeCandidatar(G, p, d); if (erro) return { erro: erro };
    var tEleicao = d.tipo === 'eu_mep' ? G.ue.proxEleicao : c.eleicoes[d.cal];
    // Primárias nos EUA
    if (d.primarias) {
      var ch = U.clamp(U.sigmoid((p.pop * 0.4 + p.fama * 0.4 + p.partidoRel * 0.2 - 45) / 8), 0.05, 0.95);
      if (U.rand() > ch) { registro(G, p, 'Derrota nas primárias para ' + d.titulo + '.'); p.prest -= 3; limites(p); return { msg: 'Você perdeu as primárias do seu partido (chance estimada ' + U.fmt(ch * 100, 0) + '%).' }; }
      registro(G, p, 'Vitória nas primárias! Você é o(a) candidato(a) do partido a ' + d.titulo + '.');
    }
    p.candidatura = { cargo: cargoId, t: tEleicao };
    p.campanha = 0; p.fundosCampanha = 0;
    registro(G, p, 'Candidatura registrada: ' + d.titulo + ' (eleição em ' + U.dataLonga(tEleicao) + ').');
    return { msg: 'Candidatura registrada para ' + d.titulo + '. Eleição em ' + U.dataLonga(tEleicao) + '. Faça campanha nos últimos meses.' };
  }

  // ---------- nomeações ----------
  function pleitear(G, p, alvo, area) {
    var c = G.paises[p.pais];
    if (alvo === 'ministro' || alvo === 'min_junior') {
      var d = c.def.cargos.filter(function (x) { return x.tipo === alvo; })[0];
      if (!d) return { erro: 'Esse cargo não existe neste país.' };
      if (c.gov.coal.indexOf(p.partido) < 0) return { erro: 'Seu partido não faz parte do governo.' };
      if (ehChefeGoverno(p, c)) return { erro: 'Você chefia o governo.' };
      if (p.prest < d.prest) return { erro: 'Prestígio insuficiente (precisa de ' + d.prest + ').' };
      if (c.id === 'uk' && !tem(p, 'mp')) return { erro: 'No Reino Unido ministros precisam ter assento no Parlamento.' };
      var ch = U.clamp((p.prest - d.prest) / 50 + p.partidoRel / 200 + p.rep / 400, 0.05, 0.8);
      if (d.sabatina) ch *= U.byId(c.partidos, p.partido).sen >= c.def.senado.total / 2 ? 1 : 0.7;
      if (U.rand() < ch) {
        posse(G, p, d.id, { area: area });
        c.gov.ministros.forEach(function (m) { if (m.area === area) { m.nome = p.nome; m.partido = p.partido; m.jogador = true; } });
        if (d.sabatina) registro(G, p, 'Nome aprovado na sabatina do Senado.');
        return { msg: 'Você foi nomeado(a) ' + d.titulo + ' (' + PG.AREAS[area] + ').' };
      }
      p.partidoRel -= 2; limites(p);
      return { msg: 'O(a) ' + c.def.chefeGov.toLowerCase() + ' preferiu outro nome (chance estimada ' + U.fmt(ch * 100, 0) + '%).' };
    }
    if (alvo === 'comissario') {
      if (!c.ue) return { erro: 'Seu país não é membro da UE.' };
      var dc = cargoDef(p.pais, 'comissario');
      if (p.prest < dc.prest || !jaFoi(p, dc.req)) return { erro: 'Requisitos: prestígio ' + dc.prest + ' e experiência como ministro, chefe de governo, presidente de casa ou eurodeputado.' };
      p.querComissario = true;
      return { msg: 'Seu nome foi apresentado ao governo. Os comissários são indicados quando a nova Comissão é formada (' + U.dataLonga(G.ue.comissaoAte) + ').' };
    }
    if (alvo === 'pres_comissao' || alvo === 'pres_conselho') {
      var dd = cargoDef(p.pais, alvo);
      if (p.prest < dd.prest || !jaFoi(p, dd.req)) return { erro: 'Requisitos: prestígio ' + dd.prest + ' e já ter sido ' + (alvo === 'pres_conselho' ? 'chefe de governo' : 'chefe de governo, comissário(a) ou ministro(a)') + '.' };
      p['quer_' + alvo] = true;
      return { msg: 'Candidatura apresentada. A escolha acontece em ' + U.dataLonga(alvo === 'pres_comissao' ? G.ue.comissaoAte : G.ue.conselhoAte) + '.' };
    }
    if (alvo === 'pres_casa') {
      var dp = c.def.cargos.filter(function (x) { return x.tipo === 'pres_casa' && x.exigeAtual === (p.mandato && p.mandato.cargo); })[0];
      if (!dp) return { erro: 'Você precisa ter mandato na casa legislativa.' };
      if (p.prest < dp.prest) return { erro: 'Prestígio insuficiente (precisa de ' + dp.prest + ').' };
      var casa = dp.casa === 'senado' ? 'sen' : 'cad';
      var apoio = U.sum(c.partidos.filter(function (x) { return x.id === p.partido || c.gov.coal.indexOf(x.id) >= 0 && c.gov.coal.indexOf(p.partido) >= 0 || x.ideo === 'centrao'; }), function (x) { return x[casa]; });
      var tot = dp.casa === 'senado' ? c.def.senado.total : c.def.camara.total;
      var chp = U.clamp(apoio / tot * 0.9 + (p.prest - 60) / 80, 0.05, 0.85);
      if (U.rand() < chp) { posse(G, p, dp.id); return { msg: 'Eleito(a) ' + dp.titulo + ' pelos seus pares.' }; }
      p.prest -= 3; limites(p); return { msg: 'Derrota na eleição interna (chance estimada ' + U.fmt(chp * 100, 0) + '%).' };
    }
    return { erro: 'Pedido inválido.' };
  }

  function novaComissao(G) {
    var p = G.jogador; if (!p) return;
    var c = G.paises[p.pais]; if (!c || !c.ue) return;
    if (p.querComissario && c.gov.coal.indexOf(p.partido) >= 0 && !ehChefeGoverno(p, c)) {
      var ch = U.clamp((p.prest - 55) / 40, 0.1, 0.85);
      if (U.rand() < ch) {
        var areas = ['economia', 'clima', 'comercio', 'digital', 'defesa', 'emprego', 'interior', 'agricultura', 'fiscal', 'alargamento'];
        var area = U.pick(areas);
        posse(G, p, 'comissario', { areaUE: area });
        registro(G, p, 'Aprovado(a) em audiência no Parlamento Europeu. Pasta: ' + area + '.');
      } else registro(G, p, 'O governo indicou outro nome para a Comissão Europeia.');
    }
    p.querComissario = false;
  }
  function ganhaUE(G, alvo) {
    var p = G.jogador; if (!p || !p['quer_' + alvo]) return false;
    p['quer_' + alvo] = false;
    var maior = G.ue.grupos.slice().sort(function (a, b) { return b.cad - a.cad; })[0];
    var ch = U.clamp((p.prest - 70) / 30 + (p.grupoUE === maior.id ? 0.35 : -0.1) + (p.fama - 50) / 200, 0.05, 0.85);
    if (U.rand() < ch) {
      if (p.mandato) encerra(G, p, 'mandato');
      posse(G, p, alvo);
      if (alvo === 'pres_comissao') { G.ue.comissaoPres = p.nome; G.ue.comissaoIdeo = p.ideo; }
      if (alvo === 'pres_conselho') G.ue.conselhoPres = p.nome;
      if (alvo === 'pres_pe') G.ue.pePres = p.nome;
      return true;
    }
    registro(G, p, 'Você não foi escolhido(a) para ' + cargoDef(p.pais, alvo).titulo + ' (chance estimada ' + U.fmt(ch * 100, 0) + '%).');
    return false;
  }
  function fimMandatoUE(G, alvo) { var p = G.jogador; if (tem(p, alvo)) { registro(G, p, 'Fim do mandato de ' + cargoDef(p.pais, alvo).titulo + '.'); encerra(G, p, 'funcao'); } }

  function podeOrg(G, p, o) {
    var c = G.paises[p.pais], st = G.orgs[o.id];
    if (o.bloqueio(c)) return 'Convenção: ' + o.convencao;
    if (!jaFoi(p, o.req)) return 'Exige ter sido chefe de governo ou ministro(a).';
    if (o.reqArea && !jaFoiArea(p, o.reqArea) && !jaFoi(p, ['chefe_gov', 'chefe_ambos'])) return 'Exige experiência como ministro(a) de ' + PG.AREAS[o.reqArea] + '.';
    if (p.prest < o.prest) return 'Prestígio insuficiente (precisa de ' + o.prest + ').';
    if (st.ate - G.t > 8) return 'Vaga só abre em ' + U.dataLonga(st.ate) + '. Candidaturas a partir de 8 meses antes.';
    if (st.candidatoJogador) return 'Candidatura já apresentada.';
    return null;
  }
  function ganhaOrg(G, o) {
    var p = G.jogador, st = G.orgs[o.id];
    var c = G.paises[p.pais];
    var aliados = U.sum(PG.mundo.todos(G), function (x) { return (x.rel[c.id] || 0) > 30 ? 1 : 0; });
    var ch = U.clamp((p.prest - o.prest) / 30 + aliados / 40 + p.rep / 300, 0.08, 0.85);
    if (o.id === 'onu') ch *= 0.85; // veto no Conselho de Segurança
    if (U.rand() < ch) {
      st.titular = p.nome; st.pais = p.pais; st.ate = G.t + o.mandato; st.jogador = true;
      posse(G, p, 'org_' + o.id);
      PG.mundo.noticia(G, 'mundo', p.nome + ' (' + c.def.nome + ') é escolhido(a) ' + o.cargo + '.', 'jogador');
      return true;
    }
    registro(G, p, 'Sua candidatura a ' + o.cargo + ' não prosperou (chance estimada ' + U.fmt(ch * 100, 0) + '%).');
    return false;
  }
  function fimMandatoOrg(G, o, st) { var p = G.jogador; if (tem(p, 'org_' + o.id)) { registro(G, p, 'Fim do mandato como ' + o.cargo + '.'); encerra(G, p, 'funcao'); } st.jogador = false; }

  // ---------- mês do jogador ----------
  function mes(G) {
    var p = G.jogador, c = G.paises[p.pais];
    if (p.aposentado) return;
    // votações do mês: presença é obrigação
    var casa = casaDoJogador(p);
    if (casa) {
      c.projetos.forEach(function (b) {
        if (b.estado !== 'tramitando' || b.proxVotacao !== G.t) return;
        var et = c.def.leg.etapas[b.etapa] || {}; var ec = b.retorno ? 'camara' : et.casa;
        if (ec !== casa) return;
        p.faltas.sessoes++;
        var v = b.votoJogador[b.etapa];
        if (!v) { p.faltas.aus++; p.partidoRel -= 1; }
      });
    }
    if (tem(p, 'eurodeputado')) G.ue.projetos.forEach(function (b) { if (b.estado === 'tramitando' && b.proxVotacao === G.t && b.etapa === 0) { p.faltas.sessoes++; if (!b.votoJogador.pe) p.faltas.aus++; } });
    if (U.mes(G.t) === 11) {
      if (p.faltas.sessoes >= 3 && p.faltas.aus / p.faltas.sessoes > 1 / 3 && p.mandato) {
        var dm = cargoDef(p.pais, p.mandato.cargo);
        if (c.id === 'br') { registro(G, p, 'Perda de mandato: você faltou a mais de 1/3 das sessões no ano (art. 55, III, da Constituição).'); PG.mundo.noticia(G, c.id, 'Mesa da Câmara declara a perda do mandato de ' + p.nome + ' por faltas.', 'jogador'); encerra(G, p, 'mandato'); p.prest -= 10; }
        else { registro(G, p, 'Você faltou a mais de 1/3 das votações do ano. A imprensa e o partido cobram.'); p.pop -= 8; p.partidoRel -= 10; p.rep -= 4; }
        void dm;
      }
      p.faltas = { ano: U.ano(G.t) + 1, sessoes: 0, aus: 0 };
    }
    // orçamento anual: obrigação do chefe de governo
    if (ehChefeGoverno(p, c)) {
      var mesOrc = { br: 7, us: 1 }[c.id]; if (mesOrc == null) mesOrc = 9;
      if (U.mes(G.t) === mesOrc && p.orcamentoAno !== U.ano(G.t)) {
        if (c.id === 'us') { registro(G, p, 'Sem orçamento aprovado: o governo federal entra em "shutdown".'); c.aprovExtra = (c.aprovExtra || 0) - 6; PG.mundo.noticia(G, c.id, 'Shutdown: serviços federais param por falta de orçamento.', 'governo'); }
        else { registro(G, p, 'Você não enviou o orçamento no prazo legal. O país opera em duodécimos e a oposição fala em crime de responsabilidade.'); p.prest -= 6; c.aprovExtra = (c.aprovExtra || 0) - 3; if (c.id === 'br') c.pedidoImpeachment = true; }
        p.orcamentoAno = U.ano(G.t);
      }
    }
    // dinheiro e desgaste
    var nivel = Math.max.apply(null, [0].concat(papeis(p).map(function (r) { return cargoDef(p.pais, r.cargo).nivel; })));
    p.fundos += 5 + nivel * 4 + (p.lider ? 10 : 0);
    var pisoFama = nivel * 9;
    if (p.fama > pisoFama) p.fama -= 0.4;
    // popularidade segue os grupos e, para quem governa, a aprovação do governo
    var alvo = 45 + baseGrupos(p) * 0.35 + (p.rep - 60) * 0.1 + (p.coer - 60) * 0.08;
    if (ehChefeGoverno(p, c) || (p.funcao && cargoDef(p.pais, p.funcao.cargo).tipo === 'ministro')) alvo = alvo * 0.4 + c.aprov * 0.6;
    if (p.local) { alvo = alvo * 0.7 + p.local.aprov * 0.3; p.local.aprov += (50 - p.local.aprov) * 0.02 + (p.local.caixa < 0 ? -1 : 0); p.local.caixa += 0.5; }
    p.pop += (alvo - p.pop) * 0.06;
    for (var g in p.grupos) p.grupos[g] *= 0.995;
    // ministro em governo impopular pode cair na reforma ministerial
    if (p.funcao && cargoDef(p.pais, p.funcao.cargo).tipo === 'ministro' && c.aprov < 30 && U.chance(0.03)) demitir(G, p, 'Reforma ministerial.');
    // funções com prazo
    if (p.funcao && p.funcao.ate && p.funcao.ate <= G.t && cargoDef(p.pais, p.funcao.cargo).tipo === 'pres_casa') { registro(G, p, 'Fim do mandato na presidência da casa.'); encerra(G, p, 'funcao'); }
    if (p.funcao && cargoDef(p.pais, p.funcao.cargo).tipo === 'pres_casa' && !p.mandato) encerra(G, p, 'funcao');
    // expulsão
    if (p.partidoRel < 8 && U.chance(0.2)) {
      registro(G, p, 'O partido abre processo e expulsa você. Você precisa se filiar a outra legenda.');
      p.lider = false; p.partidoRel = 40; trocaPartido(G, p, maisProximo(c, p), true);
    }
    // impeachment do jogador
    if (temTipo(p, 'chefe_ambos') && (c.pedidoImpeachment || c.aprov < 15) && c.aprov < 22 && U.chance(0.06)) processoImpeachment(G, p, c);
    // idade
    if (idade(p, G) >= 80 && U.chance(0.02)) { p.aposentado = true; registro(G, p, 'Aos ' + idade(p, G) + ' anos, você se retira da vida pública.'); }
    p.paMax = paMaximo(p); p.pa = p.paMax;
    p.acoesMes = {};
    limites(p);
    sorteiaCarta(G, p, c);
  }

  function processoImpeachment(G, p, c) {
    var tot = c.def.camara.total;
    var opos = U.sum(c.partidos.filter(function (x) { return c.gov.coal.indexOf(x.id) < 0; }), function (x) { return x.cad; });
    var votos = Math.round(opos + (tot - opos) * U.clamp((30 - c.aprov) / 40, 0, 0.6));
    var exige = c.id === 'us' ? Math.floor(tot / 2) + 1 : Math.ceil(tot * 2 / 3);
    PG.mundo.noticia(G, c.id, 'Câmara vota a abertura de impeachment contra ' + p.nome + ': ' + votos + ' votos (precisa de ' + exige + ').', 'governo');
    if (votos >= exige) {
      var st = c.def.senado.total, sv = Math.round(st * U.clamp(votos / tot, 0, 1));
      if (sv >= Math.ceil(st * 2 / 3)) {
        registro(G, p, 'O Senado aprova o impeachment. Você perde o cargo.');
        encerra(G, p, 'mandato'); c.gov.chefe = U.nome(c.def.lang); c.gov.chefeEstado = c.gov.chefe; c.gov.desde = G.t; c.aprov = 40;
        p.inelegivelAte = G.t + 96; p.prest -= 25;
      } else registro(G, p, 'O Senado absolve você no processo de impeachment (' + sv + ' de ' + st + ').');
    } else registro(G, p, 'A abertura do impeachment é barrada na Câmara.');
    c.pedidoImpeachment = false;
  }

  function maisProximo(c, p) {
    return c.partidos.filter(function (x) { return x.id !== p.partido; }).map(function (x) { return { x: x, d: PG.eleicoes.dist(x.pos, p.pos) }; }).sort(function (a, b) { return a.d - b.d; })[0].x.id;
  }

  function trocaPartido(G, p, novo, forcado) {
    var c = G.paises[p.pais];
    var antigo = U.byId(c.partidos, p.partido), nv = U.byId(c.partidos, novo);
    var proporcional = p.mandato && ['leg_local', 'leg_reg', 'leg_nac'].indexOf(cargoDef(p.pais, p.mandato.cargo).tipo) >= 0;
    var janela = c.id === 'br' && c.eleicoes.geral - G.t <= 7 && c.eleicoes.geral - G.t >= 6;
    var janelaMun = c.id === 'br' && c.eleicoes.municipal - G.t <= 7 && c.eleicoes.municipal - G.t >= 6;
    var msg = '';
    if (c.id === 'br' && proporcional && !forcado && !janela && !janelaMun) {
      registro(G, p, 'Fidelidade partidária: ao trocar de partido fora da janela, você perde o mandato (o mandato é do partido, segundo o TSE).');
      encerra(G, p, 'mandato');
      msg = ' Você perdeu o mandato por infidelidade partidária.';
    }
    antigo.cad -= proporcional && p.mandato ? 1 : 0; if (proporcional && p.mandato) nv.cad += 1;
    p.partido = novo; p.lider = false; p.partidoRel = forcado ? 40 : 50; p.grupoUE = nv.grupoUE || null;
    if (p.funcao && ['ministro', 'min_junior'].indexOf(cargoDef(p.pais, p.funcao.cargo).tipo) >= 0 && c.gov.coal.indexOf(novo) < 0) demitir(G, p, 'Seu novo partido não está no governo.');
    p.coer -= 6; p.fama += 3;
    registro(G, p, 'Filiação ao ' + nv.sigla + ' (antes: ' + antigo.sigla + ').' + msg);
    PG.mundo.noticia(G, c.id, p.nome + ' deixa o ' + antigo.sigla + ' e se filia ao ' + nv.sigla + '.', 'jogador');
    limites(p);
    return 'Agora você é do ' + nv.sigla + '.' + msg;
  }

  function sorteiaCarta(G, p, c) {
    if (G.cartaPendente) return;
    if (PG.ia && PG.ia.usa('mestre') && U.chance(0.7)) return; // com IA, os acontecimentos vêm do mestre do jogo
    var cands = PG.CARTAS.filter(function (k) { return k.cond(G, p, c) && U.chance(k.prob); });
    if (cands.length) G.cartaPendente = U.pick(cands).id;
  }
  function resolveCarta(G, i) {
    var k = U.byId(PG.CARTAS, G.cartaPendente); if (!k) return '';
    var op = k.opcoes[i];
    var msg = aplicaEf(G, G.jogador, op.ef);
    registro(G, G.jogador, k.titulo + ': ' + op.txt + '.');
    G.cartaPendente = null;
    return msg;
  }

  // ---------- votar ----------
  function votar(G, billId, voto) {
    var p = G.jogador, c = G.paises[p.pais];
    var b = U.byId(c.projetos, billId);
    if (!b) { b = U.byId(G.ue.projetos, billId); if (!b) return; if (b.etapa === 0) b.votoJogador.pe = voto; else b.votoJogador.conselho = voto; reacaoVoto(G, p, b, voto); return; }
    if (b.votoJogador[b.etapa]) return;
    b.votoJogador[b.etapa] = voto;
    var meu = U.byId(c.partidos, p.partido);
    if (meu && !p.lider && (voto === 'sim' || voto === 'nao') && (PG.leg.apoioPartido(G, c, meu, b) > 0.5 ? 'sim' : 'nao') !== voto) { p.infieis = (p.infieis || []).filter(function (t) { return G.t - t < 12; }); p.infieis.push(G.t); }
    reacaoVoto(G, p, b, voto);
    PG.bast.aposVoto(G, b, voto);
  }

  function decidirSancao(G, billId, sancionar) {
    var p = G.jogador, c = G.paises[p.pais], b = U.byId(c.projetos, billId);
    if (!b || b.estado !== 'sancao') return;
    if (sancionar) { PG.leg.promulgar(G, c, b, 'Sancionada por ' + p.nome + '.'); registro(G, p, 'Você sancionou "' + PG.leg.nomeProjeto(b) + '".'); }
    else { PG.leg.vetar(G, c, b); registro(G, p, 'Você vetou "' + PG.leg.nomeProjeto(b) + '".'); }
    reacaoVoto(G, p, b, sancionar ? 'sim' : 'nao');
  }

  return {
    cargoDef: cargoDef, papeis: papeis, tem: tem, temTipo: temTipo, tipos: tipos, nivelMax: nivelMax, jaFoi: jaFoi, ehLegislador: ehLegislador, ehExecutivo: ehExecutivo,
    votaEm: votaEm, casaDoJogador: casaDoJogador, ehChefeGoverno: ehChefeGoverno, sanciona: sanciona, podeSerChefeGov: podeSerChefeGov, tituloAtual: tituloAtual, idade: idade,
    FORMACOES: FORMACOES, novoJogador: novoJogador, aplicaEf: aplicaEf, limites: limites, registro: registro, reacaoVoto: reacaoVoto, reacaoJogadorLei: reacaoJogadorLei, reacaoJogadorLeiUE: reacaoJogadorLeiUE,
    leiAprovada: leiAprovada, leiRejeitada: leiRejeitada, posse: posse, encerra: encerra, demitir: demitir, assumeChefeGov: assumeChefeGov, perdeChefeGov: perdeChefeGov, revisaFuncoes: revisaFuncoes,
    eleicoesCargosJogador: eleicoesCargosJogador, resultadoEleicao: resultadoEleicao, eleicaoIndireta: eleicaoIndireta, podeCandidatar: podeCandidatar, candidatar: candidatar,
    chanceLegislativa: chanceLegislativa, chanceExecutivo: chanceExecutivo, indiceEleitoral: indiceEleitoral, pleitear: pleitear, novaComissao: novaComissao, ganhaUE: ganhaUE, fimMandatoUE: fimMandatoUE,
    podeOrg: podeOrg, ganhaOrg: ganhaOrg, fimMandatoOrg: fimMandatoOrg, mes: mes, trocaPartido: trocaPartido, resolveCarta: resolveCarta, votar: votar, decidirSancao: decidirSancao,
    baseGrupos: baseGrupos, conquista: conquista, tier: tier, paMaximo: paMaximo, licenciado: licenciado, paisDe: paisDe
  };
})();
