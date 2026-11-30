/* Imprensa: quem cobre o quê. Desconhecido só sai no jornal da sua região; figura nacional sai nos jornais nacionais;
   chefe de governo e fatos globais saem na imprensa internacional. Cada jornal enquadra pela sua linha editorial. */
PG.imprensa = (function () {
  var U = PG.util;

  // 0 = ninguém cobre · 1 = regional · 2 = regional forte · 3 = nacional · 4 = internacional
  function alcanceJogador(G, peso) {
    var p = G.jogador; if (!p) return 0;
    var nivel = 0; PG.carreira.papeis(p).forEach(function (r) { var d = PG.carreira.cargoDef(p.pais, r.cargo); if (d && d.nivel > nivel) nivel = d.nivel; });
    var c = G.paises[p.pais];
    var a = p.fama < 8 && nivel <= 1 ? 0 : 1;
    if (nivel >= 2 || p.fama >= 20) a = 2;
    if (nivel >= 3 && p.fama >= 30 || nivel >= 4 || p.fama >= 50) a = 3;
    if (PG.carreira.ehChefeGoverno(p, c) || PG.carreira.temTipo(p, 'org') || PG.carreira.temTipo(p, 'eu_pres_com') || p.fama >= 90) a = 4;
    return U.clamp(a + (peso || 0), 0, 4);
  }

  function jornaisPais(id) { return PG.JORNAIS[id] || { nacional: [] }; }
  function regionais(id, regiao) { var j = jornaisPais(id); return (j.regional && j.regional[regiao]) || []; }

  function escolher(G, ev) {
    var out = [], j = jornaisPais(ev.pais);
    var reg = ev.regiao ? regionais(ev.pais, ev.regiao) : [];
    if (ev.alcance >= 1 && reg.length) out.push({ j: reg[0], escopo: 'regional' });
    if (ev.alcance >= 2 && reg.length > 1) out.push({ j: reg[1], escopo: 'regional' });
    if (ev.alcance >= 3 && j.nacional) U.shuffle(j.nacional.slice()).slice(0, ev.alcance >= 4 ? 4 : 3).forEach(function (x) { out.push({ j: x, escopo: 'nacional' }); });
    if (ev.alcance >= 4) U.shuffle(PG.JORNAIS.intl.slice()).slice(0, 2).forEach(function (x) { out.push({ j: x, escopo: 'internacional' }); });
    if (ev.alcance >= 2 && !reg.length && j.nacional && j.nacional.length && ev.alcance < 3) out.push({ j: U.pick(j.nacional), escopo: 'nacional' });
    return out;
  }

  var LINHAS = {
    escandalo: { pos: ['Defesa fala em perseguição e diz que vai provar inocência.', 'Aliados minimizam e pedem cautela antes de condenações.'], neu: ['Investigação está em fase inicial; caso corre sob sigilo.', 'Oposição pede explicações; governo evita comentar.'], neg: ['Caso amplia o desgaste e já há quem fale em afastamento.', 'Documentos obtidos pela reportagem complicam a defesa.'] },
    judicial: { pos: ['Decisão encerra um capítulo que pesava sobre a carreira.', 'Defesa comemora; adversários dizem que vão recorrer.'], neu: ['Caso ainda pode ter recurso.', 'Decisão divide juristas.'], neg: ['Críticos veem leniência e falam em impunidade.', 'Absolvição não apaga o desgaste político.'] },
    lei: { pos: ['Defensores falam em avanço histórico.', 'Setores beneficiados elogiam; impacto começa nos próximos meses.'], neu: ['Especialistas se dividem sobre os efeitos.', 'Texto ainda depende de regulamentação.'], neg: ['Críticos apontam custo alto e falhas no texto.', 'Oposição promete recorrer à Justiça.'] },
    eleicao: { pos: ['Resultado consolida a nova correlação de forças.', 'Vencedores prometem governar para todos.'], neu: ['Abstenção e votos nulos chamaram atenção.', 'Analistas avaliam o novo mapa político.'], neg: ['Derrotados questionam a campanha e falam em reconstrução.', 'Resultado acende alerta no campo perdedor.'] },
    critica: { pos: ['Aliados saem em defesa e falam em ataque eleitoreiro.', 'Briga expõe disputa por espaço no campo político.'], neu: ['Troca de farpas marca a semana em Brasília.', 'Atrito revela divisões nos bastidores.'], neg: ['Ataque se soma a uma sequência de desgastes.', 'Críticas ecoam entre ex-aliados.'] },
    geral: { pos: ['Aliados comemoram e falam em vitória política.', 'Analistas veem acerto e ganho de capital político.'], neu: ['Reação no meio político foi cautelosa.', 'Desdobramentos ainda são incertos.'], neg: ['Críticos apontam riscos e falta de diálogo.', 'Episódio amplia a pressão sobre os envolvidos.'] }
  };
  function categoria(t) {
    if (/Opera[çc][ãa]o|denuncia|den[úu]ncia|investig|mandados|condenad|r[ée]u|propina|suborno|pagamentos suspeitos|dela[çc][ãa]o|esc[âa]ndalo|desvio|corrup/i.test(t)) return /arquiv|absolv/i.test(t) ? 'judicial' : 'escandalo';
    if (/arquiv|absolv/i.test(t)) return 'judicial';
    if (/vira lei|aprova|projeto|medida provis|sanciona|veta|revoga/i.test(t)) return 'lei';
    if (/elei[çc]|eleito|turno|vence/i.test(t)) return 'eleicao';
    if (/critica|acusa|ataca|trai|rompe/i.test(t)) return 'critica';
    return 'geral';
  }

  function cobrir(G, ev) {
    if (!ev.alcance || ev.alcance < 1) return [];
    var sel = escolher(G, ev);
    var itens = sel.map(function (s) {
      var pos = ev.pos ? (ev.pos.e * 0.6 + ev.pos.s * 0.4) / 100 : 0; // −1 esquerda .. +1 direita
      var tom = (ev.valencia || 0) + (ev.pos ? -Math.abs(s.j.lean - pos) * 0.9 + 0.45 : 0) + U.gauss() * 0.25;
      if (s.j.tipo === 'agencia' || s.j.tipo === 'estatal') tom *= 0.4;
      var chave = tom > 0.3 ? 'pos' : tom < -0.3 ? 'neg' : 'neu';
      var it = { id: U.uid('n'), t: G.t, pais: s.escopo === 'internacional' ? 'intl' : ev.pais, origem: ev.pais, jornal: s.j.nome, lean: s.j.lean, escopo: s.escopo, regiao: s.escopo === 'regional' ? ev.regiao : null,
        manchete: titulo(ev, s, tom), linha: U.pick(LINHAS[categoria(ev.txt)][chave]), tom: Math.round(U.clamp(tom, -2, 2) * 10) / 10, jogador: !!ev.jogador, evId: ev.id || null };
      it.corpo = corpo(G, ev, s, tom, categoria(ev.txt));
      it.tipo = s.j.tipo; var cj = G.paises[ev.pais]; it.autor = U.nome(cj && cj.def ? cj.def.lang : 'en');
      return it;
    });
    G.jornal = G.jornal || [];
    for (var i = itens.length - 1; i >= 0; i--) G.jornal.unshift(itens[i]);
    if (G.jornal.length > 500) G.jornal.length = 500;
    if (ev.jogador && itens.length) { var s2 = U.sum(itens, function (x) { return x.tom; }) / itens.length; G.jogador.pop = U.clamp(G.jogador.pop + s2 * (ev.alcance >= 3 ? 0.8 : 0.4), 0, 100); }
    return itens;
  }

  // ---------- corpo da matéria (resumo de 3 a 4 frases, com contexto e o enquadramento do jornal) ----------
  var FONTES = {
    pos: ['Aliados ouvidos pela reportagem dizem que', 'Interlocutores próximos afirmam que', 'Na avaliação de apoiadores,', 'Integrantes da base comemoram e dizem que'],
    neg: ['Críticos ouvidos pela reportagem afirmam que', 'Especialistas consultados avaliam que', 'Adversários dizem, sob reserva, que', 'Para a oposição,'],
    eleicao: ['Cientistas políticos ouvidos pelo jornal avaliam que', 'Segundo analistas,', 'Para pesquisadores eleitorais,'],
    lei: { pos: ['Para defensores da medida,', 'Relatores do texto sustentam que'], neg: ['Para a oposição,', 'Economistas críticos ao texto afirmam que'] }
  };
  var ANG = {
    pos: { lei: ['o texto corrige uma distorção antiga e tende a ter efeito positivo nos próximos anos', 'a mudança responde a uma demanda antiga da sociedade', 'o custo é compensado pelos ganhos sociais e econômicos'],
      eleicao: ['o resultado reflete o desejo de mudança do eleitorado', 'o vencedor ampliou sua base em regiões antes hostis'],
      escandalo: ['é preciso esperar o fim das investigações antes de qualquer julgamento', 'não há, até agora, prova de envolvimento direto dos citados'],
      judicial: ['a decisão restabelece a segurança jurídica', 'o tribunal seguiu a jurisprudência consolidada'],
      critica: ['os ataques têm motivação eleitoral', 'a crítica não encontra eco fora da bolha política'],
      geral: ['o episódio fortalece a posição dos envolvidos', 'o momento é de recuperação e confiança'] },
    neg: { lei: ['a medida terá custo alto e foi aprovada sem debate suficiente', 'o texto cria insegurança e pode ser contestado na Justiça', 'os efeitos práticos devem ficar abaixo do prometido'],
      eleicao: ['o resultado aprofunda a fragmentação política', 'o novo quadro torna a governabilidade mais difícil'],
      escandalo: ['o caso revela um padrão que vai além de um episódio isolado', 'as explicações dadas até aqui são insuficientes'],
      judicial: ['a decisão deixa perguntas sem resposta', 'o entendimento abre um precedente perigoso'],
      critica: ['a briga expõe o isolamento crescente de um dos lados', 'o conflito paralisa a agenda do país'],
      geral: ['o episódio amplia o desgaste e a desconfiança', 'o quadro pode piorar nos próximos meses'] }
  };
  function nomePais(c) { return c ? (c.def ? c.def.nome : c.nome) : 'O país'; }
  function corpo(G, ev, s, tom, cat) {
    var c = (PG.mundo.pais && PG.mundo.pais(G, ev.pais)) || G.paises[ev.pais] || null, fr = [], lado = tom >= 0 ? 'pos' : 'neg';
    var lugar = s.escopo === 'regional' && ev.regiao ? ev.regiao : nomePais(c);
    var abre = capitaliza(lugar) + ', ' + U.dataLonga(G.t) + ' — ';
    var ctx = ''; try { ctx = contextoFato(G, ev, c, cat); } catch (e) { ctx = ''; } // governo em formação etc.
    // o fato já está na manchete: o corpo abre pelo contexto; só repete o fato quando a manchete o resumiu demais
    var man = titulo(ev, s, tom);
    if (!ctx || man.length < String(ev.txt).length * 0.6) fr.push(abre + limpar(ev.txt)); else ctx = abre + ctx;
    if (ctx) fr.push(ctx);
    var fonte = cat === 'eleicao' ? U.pick(FONTES.eleicao) : cat === 'lei' && U.chance(0.5) ? U.pick(FONTES.lei[lado]) : U.pick(FONTES[lado]);
    fr.push(fonte + ' ' + U.pick(ANG[lado][cat]) + '.');
    if (s.escopo === 'regional') fr.push((ev.regiao ? 'Em ' + ev.regiao : 'Na região') + ', lideranças locais e prefeitos acompanham o caso de perto' + (ev.jogador && G.jogador ? ', já que ' + G.jogador.nome + ' tem ali sua base eleitoral' : '') + '.');
    else if (s.escopo === 'internacional' && c && c.eco && cat !== 'eleicao') fr.push(nomePais(c) + ', ' + (c.eco.pib > 2000 ? 'uma das maiores economias do mundo' : 'economia de porte médio') + ', cresce ' + U.fmt(c.eco.cres, 1) + '% ao ano, com inflação de ' + U.fmt(c.eco.inf, 1) + '%' + (c.aprov != null ? ' e um governo ' + (c.aprov < 35 ? 'impopular' : c.aprov > 55 ? 'bem avaliado' : 'que divide a opinião pública') : '') + '.');
    else if (s.j.tipo === 'economico' && c && c.eco) fr.push('No mercado, ' + (c.eco.conf < 45 ? 'o câmbio pressionou e os juros futuros avançaram' : 'os ativos tiveram dia estável') + '; a taxa básica está em ' + U.fmt(c.eco.juros, 2) + '% ao ano.');
    return fr.join(' ');
  }
  function proxEleicao(G, c) { var m = G.t + 24; for (var k in c.eleicoes) if (c.eleicoes[k] > G.t && c.eleicoes[k] < m) m = c.eleicoes[k]; return m; }
  function capitaliza(x) { x = String(x); return x.charAt(0).toUpperCase() + x.slice(1); }
  function limpar(t) { t = String(t || '').trim(); return /[.!?]$/.test(t) ? t : t + '.'; }
  function contextoFato(G, ev, c, cat) {
    if (!c || !c.eco) return '';
    if (!c.def && cat !== 'eleicao' && cat !== 'escandalo' && cat !== 'judicial') return '';
    var t = ev.txt || '';
    if (cat === 'lei') {
      var bs = (c.projetos || []).filter(function (x) { return t.indexOf(PG.leg.nomeProjeto(x)) >= 0; }), b = bs[bs.length - 1];
      if (b) {
        var pol = PG.leg.polDe(b), v = /apresenta|envia|protocola/i.test(t) ? null : b.votos[b.votos.length - 1];
        return (v ? 'Na última votação' + (v.casa === 'senado' && c.def.senado ? ' (' + c.def.senado.nome + ')' : v.casa === 'camara' ? ' (' + c.def.camara.nome + ')' : '') + ', foram ' + v.sim + ' votos a favor e ' + v.nao + ' contra. ' : (b.proxVotacao > G.t ? 'O projeto vai a voto em ' + U.dataLonga(b.proxVotacao) + '. ' : 'O texto começa agora a tramitar nas comissões. ')) +
          'Pesquisas indicam ' + Math.round(b.apoioPublico) + '% de apoio na população' + (pol && pol.exemplo && !pol.custom ? '; especialistas lembram a experiência de ' + pol.exemplo.split(';')[0] : '') + '.';
      }
      return 'O governo de ' + c.gov.chefe + ' tem hoje ' + Math.round(c.aprov) + '% de aprovação e base de ' + PG.mundo.cadeirasCoal(c) + ' cadeiras na ' + c.def.camara.nome + '.';
    }
    if (cat === 'eleicao') return 'A disputa ocorreu com a economia crescendo ' + U.fmt(c.eco.cres, 1) + '% ao ano e desemprego de ' + U.fmt(c.eco.des, 1) + '%, fatores que pesaram no voto segundo analistas.';
    if (cat === 'escandalo') return U.pick(['O caso corre sob sigilo. A Polícia e o Ministério Público não comentaram detalhes; a defesa dos citados nega irregularidades e diz que vai colaborar com as investigações.',
      'Segundo pessoas com acesso ao inquérito, os investigadores analisam movimentações financeiras e trocas de mensagens. Os citados negam qualquer irregularidade.',
      'A defesa afirma que ainda não teve acesso aos autos e classifica as acusações como "ilações". O órgão responsável pela investigação não se manifestou.',
      'Nos corredores do Congresso, o caso já é tratado como um dos assuntos da semana; parlamentares falam em CPI, enquanto os envolvidos dizem estar tranquilos.']);
    if (cat === 'judicial') return 'A decisão ainda pode ser contestada em instâncias superiores, segundo advogados ouvidos pela reportagem.';
    if (cat === 'critica') return 'A troca de acusações acontece a ' + Math.max(1, Math.round((proxEleicao(G, c) - G.t) / 12)) + ' ano(s) da próxima eleição nacional, num ambiente de polarização crescente.';
    return 'O episódio ocorre com a aprovação do governo de ' + c.gov.chefe + ' em ' + Math.round(c.aprov) + '%, inflação de ' + U.fmt(c.eco.inf, 1) + '% e desemprego de ' + U.fmt(c.eco.des, 1) + '%.';
  }

  // ---------- redação com IA: a cada mês reescreve as matérias principais do país do jogador ----------
  function redacaoMes(G) {
    if (!PG.ia.usa('jornais')) return;
    var p = G.jogador; if (!p) return;
    var itens = (G.jornal || []).filter(function (x) { return !x.ia && x.t >= G.t - 1 && (x.pais === p.pais || x.jogador) && x.escopo !== 'internacional'; });
    itens.sort(function (a, b) { return (b.jogador ? 1 : 0) - (a.jogador ? 1 : 0); });
    itens = itens.slice(0, 6); if (!itens.length) return;
    var c = G.paises[p.pais];
    var lista = itens.map(function (x, i) { return i + '. ' + x.jornal + ' (' + (x.lean < -0.3 ? 'esquerda' : x.lean > 0.3 ? 'direita' : 'centro') + ', ' + x.escopo + (x.regiao ? ' de ' + x.regiao : '') + '): fato = "' + x.manchete + '". Contexto que o jornal tem: ' + x.corpo; }).join('\n');
    var prompt = 'CONTEXTO: ' + PG.bast.contextoPais(G, c) + '\n\nVocê é a redação de cada jornal abaixo. Para cada item, escreva a matéria como ela sairia no jornal, com a linha editorial dele, no idioma do jornal: manchete (até 14 palavras), linha fina (até 25 palavras) e corpo (3 a 4 frases: o que aconteceu, contexto com números, quem ganha e quem perde, e uma reação de fonte). Não invente crimes de pessoas reais.\n' + lista +
      '\n\nJSON: {"itens":[{"i":0,"manchete":"...","linha":"...","corpo":"...","tom":-2..2}]}';
    PG.ia.json(prompt).then(function (r) {
      (r.itens || []).forEach(function (x) { var it = itens[+x.i]; if (!it) return; if (x.manchete) it.manchete = String(x.manchete).slice(0, 180); if (x.linha) it.linha = String(x.linha).slice(0, 260); if (x.corpo) it.corpo = String(x.corpo).slice(0, 1200); if (x.tom != null) it.tom = U.clamp(+x.tom || 0, -2, 2); it.ia = true; });
      if (PG.ui) PG.ui.render();
    }, function () { /* fica a versão do motor */ });
  }

  function titulo(ev, s, tom) {
    var t = ev.titulo || ev.txt;
    if (s.escopo === 'internacional' && ev.paisNome && t.indexOf(ev.paisNome) < 0) t = ev.paisNome + ': ' + t;
    if (s.j.tipo === 'popular' && Math.abs(tom) > 0.6) t = (tom > 0 ? '' : 'POLÊMICA: ') + t;
    return t;
  }

  // Ponte com o feed antigo: cada notícia vira cobertura conforme o tipo
  function deNoticia(G, n) {
    var p = G.jogador, alc = 0, regiao = null, jog = false, pos = null, val = 0;
    var detal = !!G.paises[n.pais], fundo = !!G.fundo[n.pais];
    if (n.tipo === 'jogador' || (p && n.txt.indexOf(p.nome) >= 0)) {
      jog = true; alc = alcanceJogador(G, n.peso != null ? n.peso : (n.tipo === 'jogador' ? 0 : -1));
      if (alc >= 4 && !(n.peso >= 1) && !PG.carreira.ehChefeGoverno(p, G.paises[p.pais])) alc = 3; regiao = p.mandato && p.mandato.base || p.base; pos = p.pos; val = n.valencia != null ? n.valencia : 0;
    } else if (n.pais === 'mundo') alc = 4;
    else if (n.pais === 'ue') { alc = 0; }
    else if (detal) alc = { governo: 3, eleicao: 3, lei: 3, crise: 4, reacao: 3, leg: 2, npc: 2, mundo: 3 }[n.tipo] || 2;
    else if (fundo) alc = n.tipo === 'eleicao' || n.tipo === 'crise' ? 4 : 3;
    if (!alc) return;
    
    var c = PG.mundo.pais(G, n.pais);
    cobrir(G, { pais: detal || fundo ? n.pais : (p ? p.pais : 'br'), alcance: alc, regiao: regiao, txt: n.txt, jogador: jog, pos: pos, valencia: val, paisNome: c ? c.def.nome : null });
  }

  // A IA reescreve manchetes de um evento importante com a voz de cada jornal
  function reescrever(G, itens, contexto) {
    if (!PG.ia.pronto() || !itens.length) return;
    var lista = itens.slice(0, 6).map(function (x, i) { return i + '. ' + x.jornal + ' (linha editorial ' + (x.lean < -0.3 ? 'de esquerda' : x.lean > 0.3 ? 'de direita' : 'de centro') + ', ' + x.escopo + '): "' + x.manchete + '"'; }).join('\n');
    var prompt = 'Contexto do jogo (' + U.dataLonga(G.t) + '):\n' + contexto + '\n\nReescreva a cobertura deste fato para cada jornal abaixo, com a linha editorial real de cada um, no idioma do jornal. ' +
      'Manchete curta e jornalística (até 14 palavras), linha fina (até 25 palavras) e corpo (3 a 4 frases resumindo a matéria, com contexto e reação). O tom vai de -2 (muito negativo para o protagonista) a 2.\n' + lista +
      '\n\nResponda: {"itens":[{"i":0,"manchete":"...","linha":"...","corpo":"...","tom":0}]}';
    PG.ia.json(prompt, { rapido: true }).then(function (r) {
      (r.itens || []).forEach(function (x) {
        var it = itens[+x.i]; if (!it) return;
        if (x.manchete) it.manchete = String(x.manchete).slice(0, 180);
        if (x.linha) it.linha = String(x.linha).slice(0, 260);
        if (x.corpo) it.corpo = String(x.corpo).slice(0, 1200);
        if (x.tom != null) it.tom = U.clamp(+x.tom || 0, -2, 2);
        it.ia = true;
      });
      if (PG.ui) PG.ui.render();
    }, function () { /* fica a versão procedural */ });
  }

  return { categoria: categoria, redacaoMes: redacaoMes, alcanceJogador: alcanceJogador, cobrir: cobrir, deNoticia: deNoticia, reescrever: reescrever, jornaisPais: jornaisPais, regionais: regionais };
})();
