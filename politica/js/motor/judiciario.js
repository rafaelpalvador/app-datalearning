/* Judiciário: a corte constitucional de cada país, com juízes de carne e osso (inclinação, mandato, quem indicou).
   - A oposição (ou você) pode questionar leis: a ação entra na pauta, pode haver liminar suspendendo a lei,
     e o plenário vota juiz a juiz.
   - Quando abre uma vaga, quem indica escolhe entre perfis, e o Senado (ou o órgão de cada país) sabatina.
     Uma indicação molda o país por décadas. */
PG.jud = (function () {
  var U = PG.util;
  // regras de cada corte: tamanho, mandato (0 = vitalício, com aposentadoria compulsória), quem indica, quem confirma
  var REGRAS = {
    br: { n: 11, mandato: 0, compulsoria: 75, indica: 'chefe', confirma: 'senado', quorum: 'absoluta', liminar: 0.35, txt: 'Onze ministros indicados pelo Presidente e aprovados pelo Senado (maioria absoluta); aposentadoria compulsória aos 75 anos. Decisões monocráticas (liminares) são frequentes.' },
    us: { n: 9, mandato: 0, compulsoria: 95, indica: 'chefe', confirma: 'senado', quorum: 'simples', liminar: 0.15, txt: 'Nove juízes vitalícios, indicados pelo Presidente e confirmados pelo Senado por maioria simples. A maioria conservadora de 6 a 3 define a jurisprudência desde 2020.' },
    pt: { n: 13, mandato: 9, indica: 'parlamento', confirma: 'parlamento2/3', quorum: 'qualificada', liminar: 0, txt: 'Treze juízes: dez eleitos pela Assembleia da República por 2/3 e três cooptados; mandato de 9 anos. O Presidente pode pedir a fiscalização preventiva antes de promulgar.' },
    fr: { n: 9, mandato: 9, indica: 'repartido', confirma: 'comissoes', quorum: 'simples', liminar: 0, txt: 'Nove membros com mandato de 9 anos: três nomeados pelo Presidente, três pelo presidente da Assembleia e três pelo do Senado. Ex-presidentes também têm assento, mas não o ocupam desde 2010.' },
    de: { n: 16, mandato: 12, indica: 'parlamento', confirma: 'parlamento2/3', quorum: 'qualificada', liminar: 0.1, txt: 'Dezesseis juízes em dois senados, eleitos metade pelo Bundestag e metade pelo Bundesrat por 2/3, para um mandato único de 12 anos. Pode proibir partidos.' },
    es: { n: 12, mandato: 9, indica: 'repartido', confirma: 'parlamento3/5', quorum: 'qualificada', liminar: 0.1, txt: 'Doze magistrados por 9 anos: quatro do Congresso e quatro do Senado (3/5), dois do governo e dois do Conselho Geral do Poder Judicial.' },
    it: { n: 15, mandato: 9, indica: 'repartido', confirma: 'parlamento3/5', quorum: 'simples', liminar: 0, txt: 'Quinze juízes por 9 anos: cinco nomeados pelo Presidente da República, cinco pelo Parlamento em sessão conjunta e cinco pelas altas magistraturas.' },
    uk: { n: 12, mandato: 0, compulsoria: 75, indica: 'comissao', confirma: 'nenhum', quorum: 'simples', liminar: 0, semAnulacao: true, txt: 'Doze juízes escolhidos por uma comissão independente. Pela soberania do Parlamento, não anula leis: pode apenas declarar incompatibilidade com a Lei de Direitos Humanos.' },
    ar: { n: 5, mandato: 0, compulsoria: 75, indica: 'chefe', confirma: 'senado2/3', quorum: 'absoluta', liminar: 0.3, txt: 'Cinco juízes indicados pelo Presidente e aprovados por 2/3 do Senado. Em 2025 a Corte funcionava com apenas três membros por falta de acordo no Senado.' },
    mx: { n: 9, mandato: 12, indica: 'voto', confirma: 'voto', quorum: 'qualificada', liminar: 0.1, txt: 'Desde a reforma judicial de 2024, os nove ministros da Suprema Corte são eleitos por voto popular, para mandatos de 12 anos.' }
  };
  // juízes reais na composição de 2025 (inclinação: −1 garantista/progressista … +1 conservadora)
  var REAIS = {
    br: [['Edson Fachin', 1958, -0.4], ['Alexandre de Moraes', 1968, 0.1], ['Gilmar Mendes', 1955, 0], ['Cármen Lúcia', 1954, -0.3], ['Dias Toffoli', 1967, 0.05], ['Luiz Fux', 1953, 0.25], ['Nunes Marques', 1972, 0.55], ['André Mendonça', 1972, 0.6], ['Cristiano Zanin', 1975, -0.35], ['Flávio Dino', 1968, -0.5]],
    us: [['John Roberts', 1955, 0.45], ['Clarence Thomas', 1948, 0.95], ['Samuel Alito', 1950, 0.9], ['Sonia Sotomayor', 1954, -0.85], ['Elena Kagan', 1960, -0.7], ['Neil Gorsuch', 1967, 0.75], ['Brett Kavanaugh', 1965, 0.6], ['Amy Coney Barrett', 1972, 0.65], ['Ketanji Brown Jackson', 1970, -0.85]]
  };

  function iniciar(G, c) {
    if (c.corte) return;
    var R = REGRAS[c.id]; if (!R) return;
    var gov = PG.mundo.partidoChefe(c), lean0 = gov ? leanIdeo(gov.pos) : 0;
    var juizes = [];
    (REAIS[c.id] || []).forEach(function (x) { juizes.push({ id: U.uid('jz'), nome: x[0], nasc: x[1], lean: x[2], real: true, desde: -U.rint(12, 200), ate: R.mandato ? U.rint(1, R.mandato * 12) : null }); });
    while (juizes.length < R.n - (c.id === 'br' ? 1 : c.id === 'ar' ? 2 : 0)) juizes.push(novoJuiz(G, c, U.clamp(lean0 * 0.4 + U.gauss() * 0.45, -1, 1), R.mandato ? U.rint(1, R.mandato * 12) : null));
    c.corte = { juizes: juizes, pauta: [], decisoes: [], vagas: R.n - juizes.length, indicacao: null };
    if (c.corte.vagas > 0) c.corte.vagasDesde = 0;
  }
  function novoJuiz(G, c, lean, prazo) {
    var R = REGRAS[c.id];
    return { id: U.uid('jz'), nome: U.nome(c.def.lang), nasc: U.ano(G.t) - U.rint(48, 63), lean: lean, real: false, desde: G.t, ate: R.mandato ? G.t + (prazo != null ? prazo : R.mandato * 12) : null };
  }
  function leanIdeo(pos) { return U.clamp(((pos.s || 0) * 0.6 + (pos.e || 0) * 0.4 + (pos.a || 0) * 0.2) / 70, -1, 1); }
  function leanLei(pol, revogar) { var l = leanIdeo(pol.pos); return revogar ? -l : l; }
  function riscoInconst(c, pol) {
    var r = 0.25;
    if ((pol.pos.a || 0) > 40) r += 0.25; // restringe liberdades
    if (pol.pec && pol.pec.indexOf(c.id) >= 0) r += 0.2; // tema constitucional tratado por lei comum
    if (pol.especial) r += 0.05;
    return Math.min(0.85, r);
  }

  // ---------- ações contra leis ----------
  function questionar(G, c, bill, autor) {
    iniciar(G, c); var ct = c.corte; if (!ct) return null;
    if (ct.pauta.some(function (a) { return a.pol === bill.pol; })) return null;
    var R = REGRAS[c.id], pol = PG.leg.polDe(bill);
    var a = { id: U.uid('adi'), pol: bill.pol, revogar: !!bill.revogar, nome: PG.leg.nomeProjeto(bill), autor: autor, desde: G.t, julgarEm: G.t + U.rint(2, 10), liminar: false };
    ct.pauta.push(a);
    var nomeAcao = { br: 'ação direta de inconstitucionalidade (ADI)', us: 'ação na Justiça federal', pt: 'pedido de fiscalização da constitucionalidade', de: 'recurso ao Tribunal Constitucional', es: 'recurso de inconstitucionalidade', ar: 'ação de inconstitucionalidade', mx: 'ação de inconstitucionalidade' }[c.id] || 'recurso ao ' + c.def.corte;
    PG.mundo.noticia(G, c.id, (autor === 'jogador' ? G.jogador.nome : autor) + ' entra com ' + nomeAcao + ' contra "' + a.nome + '" no(a) ' + c.def.corte + '.', autor === 'jogador' ? 'jogador' : 'leg');
    // liminar: um juiz sozinho pode suspender a lei até o julgamento
    if (R.liminar && c.leis[bill.pol] && !bill.revogar && U.chance(R.liminar * (0.5 + riscoInconst(c, pol)))) {
      var j = U.pick(ct.juizes.filter(function (z) { return z.lean * leanLei(pol, false) < 0; }).concat(ct.juizes));
      a.liminar = j.nome; c.leis[bill.pol].suspensa = true;
      PG.mundo.noticia(G, c.id, 'Liminar: ' + j.nome + ' suspende "' + a.nome + '" até o julgamento no plenário do(a) ' + c.def.corte + '.', 'leg', { peso: 1 });
      if (PG.sis) PG.sis.choque(G, c, -0.3, 'liminar contra "' + a.nome + '"');
    }
    return a;
  }
  // depois de toda lei aprovada: a oposição decide se vai ao tribunal
  function aposLei(G, c, bill) {
    iniciar(G, c); if (!c.corte) return;
    var pol = PG.leg.polDe(bill), risco = riscoInconst(c, pol);
    var polemica = bill.apoioPublico < 45 || Math.abs(leanLei(pol, bill.revogar)) > 0.35;
    if (U.chance((polemica ? 0.35 : 0.1) + risco * 0.3)) {
      var gov = c.gov.coal, opo = c.partidos.filter(function (p) { return gov.indexOf(p.id) < 0 && p.cad > 0; }).sort(function (a, b) { return Math.abs(PG.leg.alinhamento(pol.pos, b.pos, bill.revogar)) - Math.abs(PG.leg.alinhamento(pol.pos, a.pos, bill.revogar)); });
      var quem = opo.filter(function (p) { return PG.leg.alinhamento(pol.pos, p.pos, bill.revogar) < 0; })[0];
      if (quem) questionar(G, c, bill, quem.sigla);
    }
  }
  function julgar(G, c, a) {
    var ct = c.corte, R = REGRAS[c.id], pol = PG.eco.POL[a.pol];
    var risco = riscoInconst(c, pol), l = leanLei(pol, a.revogar);
    var votos = ct.juizes.map(function (z) { var x = 3 * (risco - 0.5) - 2.4 * z.lean * l + U.gauss() * 0.6; return { nome: z.nome, inconst: x > 0 }; });
    var contra = votos.filter(function (v) { return v.inconst; }).length, n = votos.length;
    var precisa = R.quorum === 'qualificada' ? Math.ceil(n * 0.6) : Math.floor(n / 2) + 1;
    var derruba = contra >= precisa;
    var placar = contra + ' a ' + (n - contra);
    var lei = c.leis[a.pol];
    if (derruba && R.semAnulacao) {
      PG.mundo.noticia(G, c.id, 'Supreme Court declara "' + a.nome + '" incompatível com a Lei de Direitos Humanos (' + placar + '). A lei continua valendo, mas o governo é pressionado a mudá-la.', 'leg');
      if (lei) delete lei.suspensa;
    } else if (derruba) {
      if (!a.revogar && lei) delete c.leis[a.pol];
      if (a.revogar && !lei) c.leis[a.pol] = { desde: G.t, autor: 'restabelecida pela ' + c.def.corte };
      PG.mundo.noticia(G, c.id, c.def.corte + ' declara inconstitucional "' + a.nome + '" por ' + placar + '.', 'leg', { peso: 1 });
      if (PG.sis) PG.sis.choque(G, c, l > 0 ? -0.4 : 0.2, 'decisão do(a) ' + c.def.corte);
    } else {
      if (lei) delete lei.suspensa;
      PG.mundo.noticia(G, c.id, c.def.corte + ' confirma a validade de "' + a.nome + '" por ' + (n - contra) + ' a ' + contra + (a.liminar ? '; a liminar cai' : '') + '.', 'leg');
    }
    a.resultado = derruba ? (R.semAnulacao ? 'incompatível' : 'inconstitucional') : 'constitucional'; a.placar = placar; a.julgadaEm = G.t;
    ct.decisoes.unshift(a); if (ct.decisoes.length > 20) ct.decisoes.length = 20;
    // efeito na carreira de quem moveu a ação e de quem fez a lei
    var p = G.jogador;
    if (a.autor === 'jogador') PG.carreira.aplicaEf(G, p, derruba ? { prest: 3, fama: 3 } : { prest: -2 }, true);
    var autorLei = (c.projetos || []).filter(function (b) { return b.pol === a.pol && b.estado === 'aprovada'; }).slice(-1)[0];
    if (autorLei && autorLei.autor.tipo === 'jogador' && derruba && !R.semAnulacao) { PG.carreira.registro(G, p, 'O(a) ' + c.def.corte + ' derrubou a sua lei "' + a.nome + '".'); if (PG.sis) PG.sis.capital(G, -6, 'lei sua derrubada no tribunal'); }
  }

  // ---------- vagas e indicações ----------
  var PERFIS = [
    { id: 'aliado', nome: 'Jurista aliado(a)', desc: 'Pensa como você. Fiel, mas a oposição vai chamar de "indicação política".', lean: 1, sabat: -0.15 },
    { id: 'tecnico', nome: 'Magistrado(a) de carreira', desc: 'Respeitado(a) por todos os lados, independente e imprevisível.', lean: 0.2, sabat: 0.2 },
    { id: 'negociado', nome: 'Nome negociado com o Senado', desc: 'Agrada os senadores do centro. Garante a aprovação, mas não pensa como você.', lean: -0.2, sabat: 0.35 },
    { id: 'militante', nome: 'Jurista combativo(a)', desc: 'A base adora. A sabatina vai ser uma guerra.', lean: 1.4, sabat: -0.35 }
  ];
  function quemIndica(G, c) {
    var R = REGRAS[c.id], p = G.jogador, K = PG.carreira;
    if (R.indica === 'chefe') return K.ehChefeGoverno(p, c) && p.pais === c.id ? 'jogador' : 'npc';
    if (R.indica === 'repartido' && p.pais === c.id && (K.ehChefeGoverno(p, c) || K.temTipo(p, 'pres_casa'))) return U.chance(0.4) ? 'jogador' : 'npc';
    if (R.indica === 'parlamento' && p.pais === c.id && K.ehChefeGoverno(p, c)) return 'jogador'; // o governo costura a lista no parlamento
    return 'npc';
  }
  function abreVaga(G, c, motivo, jaAberta) {
    var ct = c.corte; if (!jaAberta) ct.vagas++;
    var quem = quemIndica(G, c);
    if (quem === 'jogador') {
      var p = G.jogador, base = leanIdeo(p.pos);
      ct.indicacao = { t: G.t, prazo: G.t + 3, motivo: motivo, opcoes: PERFIS.map(function (x) { return { perfil: x.id, nome: U.nome(c.def.lang), lean: U.clamp(base * x.lean + U.gauss() * 0.15, -1, 1), sabat: x.sabat }; }) };
      PG.mundo.noticia(G, c.id, motivo + ' Cabe a ' + p.nome + ' indicar o substituto no(a) ' + c.def.corte + '.', 'jogador', { peso: 1 });
    } else preencheNPC(G, c, motivo);
  }
  function preencheNPC(G, c, motivo) {
    var ct = c.corte, R = REGRAS[c.id], gov = PG.mundo.partidoChefe(c);
    var lean = R.indica === 'voto' ? U.gauss() * 0.4 + (gov ? leanIdeo(gov.pos) * 0.6 : 0) : R.indica === 'comissao' ? U.gauss() * 0.3 : (gov ? leanIdeo(gov.pos) * 0.7 : 0) + U.gauss() * 0.3;
    var z = novoJuiz(G, c, U.clamp(lean, -1, 1)); ct.juizes.push(z); ct.vagas = Math.max(0, ct.vagas - 1);
    PG.mundo.noticia(G, c.id, motivo + ' ' + z.nome + ' assume a vaga no(a) ' + c.def.corte + '.', 'leg', { semImprensa: true });
  }
  // o jogador escolhe; a casa que confirma vota
  function indicar(G, i) {
    var p = G.jogador, c = G.paises[p.pais], ct = c.corte;
    if (!ct || !ct.indicacao) return { erro: 'Não há vaga aberta para você indicar.' };
    if ((p.capital || 0) < 12) return { erro: 'Capital político insuficiente (precisa de 12).' };
    var o = ct.indicacao.opcoes[i]; if (!o) return { erro: 'Opção inválida.' };
    p.capital -= 12;
    var R = REGRAS[c.id];
    var base = R.confirma.indexOf('senado') === 0 ? (c.def.senado ? PG.mundo.cadeirasCoal(c) / c.def.camara.total : 0.5) : PG.mundo.cadeirasCoal(c) / c.def.camara.total;
    var exige = R.confirma.indexOf('2/3') >= 0 ? 0.67 : R.confirma.indexOf('3/5') >= 0 ? 0.6 : 0.5;
    var ch = U.clamp(U.sigmoid(((base + o.sabat * 0.4 + (p.capital - 30) / 300) - exige) * 9), 0.05, 0.95);
    if (R.confirma === 'nenhum' || R.confirma === 'comissoes') ch = 0.95;
    var nomeCasa = R.confirma.indexOf('senado') === 0 && c.def.senado ? c.def.senado.nome : c.def.camara.nome;
    if (U.rand() < ch) {
      var z = novoJuiz(G, c, o.lean); z.nome = o.nome; z.indicado = p.nome; ct.juizes.push(z); ct.vagas = Math.max(0, ct.vagas - 1); ct.indicacao = null;
      PG.mundo.noticia(G, c.id, nomeCasa + ' aprova ' + o.nome + ', indicado(a) por ' + p.nome + ', para o(a) ' + c.def.corte + '.', 'jogador', { valencia: 0.6 });
      if (PG.meta) PG.meta.marco(G, 'indicou ' + o.nome + ' para o(a) ' + c.def.corte);
      PG.carreira.registro(G, p, 'Sua indicação ' + o.nome + ' foi aprovada para o(a) ' + c.def.corte + '. Vai ficar lá por muitos anos.');
      return { msg: o.nome + ' aprovado(a) na sabatina (chance estimada ' + Math.round(ch * 100) + '%).' };
    }
    o.rejeitada = true;
    PG.mundo.noticia(G, c.id, nomeCasa + ' rejeita a indicação de ' + o.nome + ' ao(à) ' + c.def.corte + '. Derrota para ' + p.nome + '.', 'jogador', { valencia: -1.2 });
    if (PG.sis) PG.sis.capital(G, -6, 'indicação rejeitada na sabatina');
    return { msg: 'Indicação rejeitada (chance estimada era ' + Math.round(ch * 100) + '%). Escolha outro nome.' };
  }

  function mes(G) {
    for (var k in G.paises) {
      var c = G.paises[k]; iniciar(G, c); var ct = c.corte; if (!ct) continue;
      var R = REGRAS[c.id];
      // julgamentos marcados
      ct.pauta = ct.pauta.filter(function (a) { if (a.julgarEm > G.t) return true; julgar(G, c, a); return false; });
      // aposentadorias e fim de mandato
      ct.juizes = ct.juizes.filter(function (z) {
        var idade = U.ano(G.t) - z.nasc;
        var sai = (R.compulsoria && idade >= R.compulsoria) || (z.ate != null && z.ate <= G.t) || (idade > 70 && U.chance(0.003));
        if (sai) abreVagaDepois.push([c, z.nome + (R.compulsoria && idade >= R.compulsoria ? ' se aposenta compulsoriamente aos ' + idade + ' anos.' : z.ate != null && z.ate <= G.t ? ' encerra o mandato no(a) ' + c.def.corte + '.' : ' anuncia a aposentadoria.')]);
        return !sai;
      });
      // vagas antigas sem indicação (como na Argentina) acabam preenchidas
      if (ct.vagas > 0 && !ct.indicacao && U.chance(0.06)) { if (quemIndica(G, c) === 'jogador') abreVaga(G, c, 'Há vaga aberta no(a) ' + c.def.corte + '.', true); else preencheNPC(G, c, 'Senado aprova nome para vaga aberta há meses.'); }
      // prazo para indicar: se o jogador não indicar, a pressão cresce
      if (ct.indicacao && ct.indicacao.prazo <= G.t) { ct.indicacao.prazo = G.t + 2; PG.carreira.aplicaEf(G, G.jogador, { prest: -2 }, true); PG.mundo.noticia(G, c.id, 'Cadeira vazia no(a) ' + c.def.corte + ' há meses: juristas cobram a indicação de ' + G.jogador.nome + '.', 'jogador', { valencia: -0.5 }); }
    }
    abreVagaDepois.forEach(function (x) { abreVaga(G, x[0], x[1]); }); abreVagaDepois = [];
  }
  var abreVagaDepois = [];

  // composição em blocos (para a interface)
  function blocos(c) {
    var ct = c.corte; if (!ct) return null;
    var b = { prog: 0, centro: 0, cons: 0 };
    ct.juizes.forEach(function (z) { if (z.lean < -0.25) b.prog++; else if (z.lean > 0.25) b.cons++; else b.centro++; });
    return b;
  }
  function regras(c) { return REGRAS[c.id] || null; }

  return { iniciar: iniciar, questionar: questionar, aposLei: aposLei, mes: mes, indicar: indicar, blocos: blocos, regras: regras, PERFIS: PERFIS, leanLei: leanLei };
})();
