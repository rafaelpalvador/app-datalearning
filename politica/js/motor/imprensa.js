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
    if (/Opera[çc][ãa]o|denuncia|den[úu]ncia|investig|mandados|condenad|r[ée]u|propina|suborno|pagamentos suspeitos|dela[çc][ãa]o/i.test(t)) return /arquiv|absolv/i.test(t) ? 'judicial' : 'escandalo';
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
      return it;
    });
    G.jornal = G.jornal || [];
    for (var i = itens.length - 1; i >= 0; i--) G.jornal.unshift(itens[i]);
    if (G.jornal.length > 500) G.jornal.length = 500;
    if (ev.jogador && itens.length) { var s2 = U.sum(itens, function (x) { return x.tom; }) / itens.length; G.jogador.pop = U.clamp(G.jogador.pop + s2 * (ev.alcance >= 3 ? 0.8 : 0.4), 0, 100); }
    return itens;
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
      'Manchete curta e jornalística (até 14 palavras) e linha fina (até 25 palavras). O tom vai de -2 (muito negativo para o protagonista) a 2.\n' + lista +
      '\n\nResponda: {"itens":[{"i":0,"manchete":"...","linha":"...","tom":0}]}';
    PG.ia.json(prompt, { rapido: true }).then(function (r) {
      (r.itens || []).forEach(function (x) {
        var it = itens[+x.i]; if (!it) return;
        if (x.manchete) it.manchete = String(x.manchete).slice(0, 180);
        if (x.linha) it.linha = String(x.linha).slice(0, 260);
        if (x.tom != null) it.tom = U.clamp(+x.tom || 0, -2, 2);
        it.ia = true;
      });
      if (PG.ui) PG.ui.render();
    }, function () { /* fica a versão procedural */ });
  }

  return { alcanceJogador: alcanceJogador, cobrir: cobrir, deNoticia: deNoticia, reescrever: reescrever, jornaisPais: jornaisPais, regionais: regionais };
})();
