/* Mestre do jogo: com IA, cria acontecimentos e recados novos a cada mês, resolve ações livres escritas pelo
   jogador, conduz entrevistas coletivas e avalia discursos. Todo efeito passa por limites fixos e pelas regras do cargo. */
PG.mestre = (function () {
  var U = PG.util;
  function K() { return PG.carreira; }

  // ---------- contexto enviado à IA ----------
  function contexto(G) {
    var p = G.jogador, c = G.paises[p.pais];
    var acoes = PG.acoes.disponiveis(G).map(function (a) { return a.nome; }).slice(0, 25).join('; ');
    var npcs = (c.politicos || []).slice().sort(function (a, b) { return b.influencia - a.influencia; }).slice(0, 14).map(function (n) {
      return n.id + ': ' + n.nome + ' (' + PG.bast.sigla(c, n.partido) + ', ' + n.cargo + ', relação ' + Math.round(n.rel) + (n.rancor > 40 ? ', com rancor' : '') + (n.real ? ', PESSOA REAL' : '') + ')';
    }).join('\n');
    var bills = c.projetos.filter(function (b) { return b.estado === 'tramitando' || b.estado === 'sancao'; }).slice(0, 8).map(function (b) { return b.id + ': "' + PG.leg.nomeProjeto(b) + '" (autor ' + b.autor.nome + ', votação ' + U.data(b.proxVotacao) + ', ' + Math.round(b.apoioPublico) + '% de apoio popular)'; }).join('\n');
    var noticias = G.noticias.filter(function (n) { return n.pais === c.id || n.tipo === 'crise'; }).slice(0, 8).map(function (n) { return '- ' + n.txt; }).join('\n');
    var reg = p.registro.slice(0, 6).map(function (r) { return '- ' + r.txt; }).join('\n');
    var grupos = PG.GRUPOS.map(function (g) { return g.id + ' (' + g.nome + ') ' + Math.round(p.grupos[g.id] || 0); }).join(', ');
    var memoria = PG.meta ? PG.meta.memoriaTexto(G) : '';
    return 'DATA: ' + U.dataLonga(G.t) + '\nPAÍS: ' + PG.bast.contextoPais(G, c) + (memoria ? '\nO QUE O JOGADOR FEZ E AS PESSOAS LEMBRAM (use para cobrar, elogiar ou chantagear):\n' + memoria : '') +
      '\nJOGADOR: ' + p.nome + ', ' + K().idade(p, G) + ' anos, ' + K().tituloAtual(p) + ', partido ' + PG.bast.sigla(c, p.partido) + (p.lider ? ' (líder do partido)' : '') + ', ideologia ' + U.byId(PG.IDEOLOGIAS, p.ideo).nome +
      '. Popularidade ' + Math.round(p.pop) + ', notoriedade ' + Math.round(p.fama) + ', prestígio ' + Math.round(p.prest) + ', reputação ' + Math.round(p.rep) + ', relação com o partido ' + Math.round(p.partidoRel) + ', fundos ' + p.fundos + ' mil' +
      (p.investigacao ? ', SOB INVESTIGAÇÃO (' + p.investigacao.nome + ', fase ' + p.investigacao.fase + ')' : '') + (p.candidatura ? ', candidato(a) a ' + K().cargoDef(p.pais, p.candidatura.cargo).titulo + ' em ' + U.dataLonga(p.candidatura.t) : '') +
      '.\nRelação com grupos sociais (−100 a 100): ' + grupos +
      '\nO QUE O CARGO DELE PERMITE FAZER: ' + acoes +
      '\nPOLÍTICOS (use os ids):\n' + npcs + '\nPROJETOS EM TRAMITAÇÃO (use os ids):\n' + (bills || 'nenhum') + '\nNOTÍCIAS RECENTES:\n' + (noticias || '-') + '\nÚLTIMOS FATOS DA CARREIRA:\n' + (reg || '-');
  }

  var REGRAS = 'REGRAS: (1) Realismo político do país, com nomes de instituições, cargos e práticas reais. (2) O jogador só pode fazer o que o cargo dele permite; se tentar algo fora da competência, o resultado é o que aconteceria de verdade (recusa, desgaste, ação judicial). ' +
    '(3) A partir de 2025 é história alternativa: políticos marcados como PESSOA REAL podem errar, cometer gafes, dar declarações explosivas, trair acordos, mudar de posição por oportunismo, brigar com a imprensa e o Judiciário e gerir mal, como qualquer político. Mas nunca cometem, aceitam ou propõem crimes (propina, caixa dois, dossiê ilegal) nem são condenados criminalmente: crimes só envolvem personagens fictícios (invente nomes quando precisar). ' +
    '(4) Consequências proporcionais e às vezes inesperadas; nada de final feliz garantido. (5) Seja específico e variado: cite pessoas, lugares, valores, datas.' +
    '\nFORMATO DE EFEITO ("ef"): {"pop":−6..6,"fama":−8..8,"prest":−5..5,"rep":−8..8,"partido":−10..10,"fundos":−200..200,"grupos":{"id_grupo":−10..10},"npc":{"id_npc":−20..20},"projeto":{"id":"id do projeto","partido":"id do partido ou null","delta":−1..1},"aprovGov":−4..4,"mercado":−8..8,"risco":0..0.2,"pa":−2..0,"noticia":{"txt":"manchete em 1 frase ou null","valencia":−2..2},"promessas":["ids de promessas públicas que o jogador fez com as próprias palavras: sem_impostos, aposentadoria, social, fiscal, privatizar, nao_privatizar, seguranca, menos_armas, ambiente, fronteiras, corrupcao, familia, direitos, trabalhador, reformas"],"tom":"institucional|combativo|incendiário"}. Inclua só as chaves que mudam. O motor do jogo aplica limites rígidos a todos os números.';

  // ---------- aplicar efeitos com limites ----------
  function aplicar(G, ef, origem) {
    if (!ef || typeof ef !== 'object') return '';
    var p = G.jogador, c = G.paises[p.pais], partes = [];
    function n(v, a) { v = +v || 0; return U.clamp(v, -a, a); }
    var base = {};
    if (ef.pop) base.pop = Math.round(n(ef.pop, 6));
    if (ef.fama) base.fama = Math.round(n(ef.fama, 8));
    if (ef.prest) base.prest = Math.round(n(ef.prest, 5));
    if (ef.rep) base.rep = Math.round(n(ef.rep, 8));
    if (ef.partido) base.partido = Math.round(n(ef.partido, 10));
    if (ef.fundos) base.fundos = Math.round(n(ef.fundos, 200));
    if (ef.pa) base.pa = Math.round(U.clamp(+ef.pa || 0, -2, 0));
    if (ef.grupos) { base.grupos = {}; for (var g in ef.grupos) if (U.byId(PG.GRUPOS, g)) base.grupos[g] = Math.round(n(ef.grupos[g], 10)); }
    if (ef.risco) base.risco = U.clamp(+ef.risco || 0, 0, 0.2);
    var txt = K().aplicaEf(G, p, base);
    if (txt) partes.push(txt);
    if (ef.npc) for (var id in ef.npc) {
      var np = U.byId(c.politicos || [], id); if (!np) continue;
      var d = Math.round(n(ef.npc[id], 20)); np.rel = U.clamp(np.rel + d, -100, 100); if (d < -10) np.rancor = Math.min(100, np.rancor + (-d));
      PG.bast.lembrar(G, np, (origem || 'Episódio') + (d >= 0 ? ' (gostou)' : ' (não gostou)'), d);
      partes.push(np.nome + ' ' + U.sinal(d, 0));
    }
    if (ef.projeto && ef.projeto.id) {
      var b = U.byId(c.projetos, String(ef.projeto.id));
      if (b && b.estado === 'tramitando') {
        var dd = n(ef.projeto.delta, 1);
        if (ef.projeto.partido && U.byId(c.partidos, ef.projeto.partido)) b.apoios[ef.projeto.partido] = (b.apoios[ef.projeto.partido] || 0) + dd;
        else c.partidos.forEach(function (pa) { b.apoios[pa.id] = (b.apoios[pa.id] || 0) + dd * 0.3; });
        partes.push('"' + PG.leg.nomeProjeto(b) + '" ' + (dd > 0 ? 'ganha' : 'perde') + ' apoio');
      }
    }
    if (Array.isArray(ef.promessas)) ef.promessas.slice(0, 2).forEach(function (id) { if (U.byId(PG.sis.PROMESSAS, id)) { var rp = PG.sis.prometer(G, id); if (!rp.erro) partes.push('promessa registrada: "' + U.byId(PG.sis.PROMESSAS, id).txt + '"'); } });
    if (ef.promessa === 'auto') { var pa = PG.sis.prometerAuto(G, origem); if (pa) partes.push('você prometeu: "' + pa.txt + '"'); }
    if (ef.tom === 'incendiário') { K().aplicaEf(G, p, { fama: 2, rep: -1 }, true); p.estresse = Math.min(100, (p.estresse || 0) + 3); }
    if (ef.campanha && p.candidatura) { var dc = Math.round(n(ef.campanha, 15)); p.campanha = U.clamp((p.campanha || 0) + dc, 0, 100); partes.push('campanha ' + U.sinal(dc, 0)); }
    if (ef.vice && PG.corrida) { var tv = PG.corrida.defineVice(G, ef.vice); if (tv) partes.push(tv); }
    if (ef.apoio2t && PG.corrida) { var ta = PG.corrida.apoioJogador(G, ef.apoio2t); if (ta) partes.push(ta); }
    if (ef.aprovGov) c.aprovExtra = (c.aprovExtra || 0) + n(ef.aprovGov, 4);
    if (ef.mercado) { c.confExtra = (c.confExtra || 0) + n(ef.mercado, 8); PG.sis.choque(G, c, n(ef.mercado, 8) / 3, origem ? String(origem).slice(0, 80) : null); }
    if (ef.noticia && ef.noticia.txt) PG.mundo.noticia(G, c.id, String(ef.noticia.txt).slice(0, 220), 'jogador', { valencia: n(ef.noticia.valencia, 2) });
    K().limites(p);
    return partes.join(' · ');
  }

  // ---------- acontecimentos e recados do mês ----------
  function gerarMes(G) {
    if (!PG.ia.usa('mestre')) return Promise.resolve(null);
    var p = G.jogador, c = G.paises[p.pais];
    var anteriores = (G.historicoMestre || []).slice(0, 10).join(' | ');
    var prompt = 'Você é o mestre de um simulador político realista. ' + REGRAS + '\n\n' + contexto(G) +
      '\n\nSITUAÇÕES QUE JÁ APARECERAM (não repita o tema): ' + (anteriores || 'nenhuma') +
      '\n\nCrie para este mês: (a) 1 ou 2 ACONTECIMENTOS que exigem decisão do jogador, ligados ao momento (projetos, crises, eleição, rivais, base, imprensa, família, partido, economia, escândalos de terceiros, convites, armadilhas). Cada um com 3 opções concretas e diferentes, com efeitos coerentes; o jogador também poderá responder em texto livre. ' +
      '(b) 1 a 3 RECADOS de bastidores (alguém que procura o jogador querendo algo: políticos da lista, prefeitos, empresários, sindicalistas, lideranças religiosas, embaixadores, assessores, jornalistas), cada um com 2 ou 3 respostas possíveis com efeitos.' +
      '\nJSON: {"acontecimentos":[{"titulo":"até 8 palavras","texto":"3 a 5 frases","npc":"id ou null","opcoes":[{"txt":"ação em até 12 palavras","ef":{...}}]}],"recados":[{"de":"quem manda (nome e função)","npc":"id ou null","titulo":"até 8 palavras","texto":"2 a 3 frases","opcoes":[{"txt":"resposta em até 10 palavras","ef":{...}}]}]}';
    G.mestreCarregando = G.t;
    return PG.ia.json(prompt).then(function (r) {
      G.mestreCarregando = null;
      var ac = (r.acontecimentos || []).slice(0, 2).map(function (a) {
        return { id: U.uid('ac'), t: G.t, titulo: String(a.titulo || 'Acontecimento').slice(0, 80), texto: String(a.texto || '').slice(0, 900), npc: a.npc || null,
          opcoes: (a.opcoes || []).slice(0, 4).map(function (o) { return { txt: String(o.txt || '').slice(0, 120), ef: o.ef || {} }; }), ia: true };
      }).filter(function (a) { return a.opcoes.length; });
      G.acontecimentos = (G.acontecimentos || []).filter(function (x) { return (!x.resolvido && G.t - x.t < 3) || x.resolvidoEm === G.t; }).concat(ac).slice(0, 6);
      (r.recados || []).slice(0, 3).forEach(function (x) {
        PG.bast.novoRecado(G, { de: x.npc && U.byId(c.politicos, x.npc) ? x.npc : null, remetente: String(x.de || '').slice(0, 80), tipo: 'ia', titulo: String(x.titulo || 'Recado').slice(0, 80), texto: String(x.texto || '').slice(0, 600),
          opcoes: (x.opcoes || []).slice(0, 3).map(function (o) { return { txt: String(o.txt || '').slice(0, 100), acao: 'ef', ef: o.ef || {} }; }), ia: true });
      });
      G.historicoMestre = ac.map(function (a) { return a.titulo; }).concat((r.recados || []).map(function (x) { return x.titulo; })).concat(G.historicoMestre || []).slice(0, 20);
      if (PG.ui) PG.ui.render();
      return r;
    }, function (e) { G.mestreCarregando = null; G.mestreErro = e && e.message; if (PG.ui) PG.ui.render(); return null; });
  }

  function escolher(G, acId, i) {
    var a = U.byId(G.acontecimentos || [], acId); if (!a || a.resolvido) return { erro: 'Já resolvido.' };
    if (a.evId) return PG.eventos.escolher(G, a, i);
    var o = a.opcoes[i]; a.resolvido = true; a.resolvidoEm = G.t; a.escolha = o.txt;
    var r = aplicar(G, o.ef, a.titulo);
    a.resultado = 'Você seguiu esse caminho.'; a.efeitos = r;
    K().registro(G, G.jogador, a.titulo + ': ' + o.txt + '.');
    return { msg: o.txt + (r ? ' → ' + r : '') };
  }

  // resposta em texto livre a um acontecimento, ou ação livre do jogador
  function livre(G, texto, acId) {
    var p = G.jogador;
    var a = acId ? U.byId(G.acontecimentos || [], acId) : null;
    var prompt = 'Você é o mestre de um simulador político realista. ' + REGRAS + '\n\n' + contexto(G) +
      (a ? '\n\nSITUAÇÃO: ' + a.titulo + ' — ' + a.texto + '\nO JOGADOR RESPONDEU ASSIM: "' + texto + '"' : '\n\nO JOGADOR DECLARA ESTA AÇÃO PARA O MÊS: "' + texto + '"') +
      '\n\nNarre o que acontece de fato (2 a 5 frases, com nomes e reações), decida se a ação é permitida pelo cargo e quanto da agenda do mês ela consome (1 a 3 pontos). Se for impossível ou fora da competência, diga o que acontece por tentar. Se envolver ilegalidade, aplique risco e consequências.' +
      '\nJSON: {"permitido": true/false, "custo": 1 a 3, "narracao": "texto", "ef": {...}, "desdobramento": "um fato que pode acontecer depois, ou null"}';
    return PG.ia.json(prompt).then(function (r) {
      var custo = U.clamp(Math.round(+r.custo || 1), 1, 3);
      if (!a) p.pa = Math.max(0, p.pa - custo);
      var res = aplicar(G, r.ef, a ? a.titulo : 'Ação livre');
      if (a) { a.resolvido = true; a.resolvidoEm = G.t; a.escolha = texto; a.resultado = String(r.narracao || '').slice(0, 1200); a.efeitos = res; }
      var narr = String(r.narracao || '').slice(0, 1200);
      K().registro(G, p, (a ? a.titulo + ': ' : 'Ação: ') + texto.slice(0, 120));
      if (r.desdobramento) { G.acontecimentosFuturos = (G.acontecimentosFuturos || []).concat([String(r.desdobramento).slice(0, 300)]).slice(-6); }
      return { narracao: narr, efeitos: res, custo: a ? 0 : custo, permitido: r.permitido !== false };
    });
  }

  // ---------- entrevista coletiva ----------
  function entrevistaPerguntas(G, jornal) {
    var prompt = 'Você é o mestre de um simulador político realista. ' + REGRAS + '\n\n' + contexto(G) +
      '\n\nO jogador dá uma entrevista exclusiva ao ' + jornal.nome + ' (linha editorial ' + (jornal.lean < -0.3 ? 'de esquerda' : jornal.lean > 0.3 ? 'de direita' : 'de centro') + '). Escreva 3 perguntas difíceis e específicas que um repórter desse veículo faria agora, sobre temas reais do momento do jogo (projetos, alianças, contradições, escândalos de terceiros, economia, eleição).' +
      '\nJSON: {"reporter":"nome fictício do repórter","perguntas":["...","...","..."]}';
    return PG.ia.json(prompt);
  }
  function entrevistaAvaliar(G, jornal, perguntas, respostas) {
    var qa = perguntas.map(function (q, i) { return 'P: ' + q + '\nR: ' + (respostas[i] || '(não respondeu)'); }).join('\n\n');
    var prompt = 'Você é o mestre de um simulador político realista. ' + REGRAS + '\n\n' + contexto(G) +
      '\n\nENTREVISTA AO ' + jornal.nome + ':\n' + qa +
      '\n\nAvalie como o jornal publica a entrevista e como público, grupos, partido e políticos reagem. Respostas evasivas, contraditórias ou ofensivas custam caro; respostas firmes e coerentes com a base rendem. Se o jogador fizer acusações contra pessoas reais, trate como difamação com consequência negativa para ele.' +
      '\nJSON: {"manchete":"como o jornal publica","linha":"linha fina","corpo":"3 a 4 frases resumindo a matéria publicada","tom":−2..2,"avaliacao":"2 frases de análise para o jogador","ef":{...}}';
    return PG.ia.json(prompt).then(function (r) {
      var p = G.jogador, c = G.paises[p.pais];
      var it = PG.imprensa.cobrir(G, { pais: c.id, alcance: Math.max(2, PG.imprensa.alcanceJogador(G)), regiao: p.base, txt: String(r.manchete || 'Entrevista de ' + p.nome), jogador: true, valencia: U.clamp(+r.tom || 0, -2, 2), paisNome: c.def.nome });
      var pr = it.filter(function (x) { return x.jornal === jornal.nome; })[0] || it[0];
      if (pr) { pr.manchete = String(r.manchete || pr.manchete).slice(0, 180); pr.linha = String(r.linha || pr.linha).slice(0, 260); if (r.corpo) pr.corpo = String(r.corpo).slice(0, 1200); pr.tom = U.clamp(+r.tom || 0, -2, 2); pr.ia = true; }
      var res = aplicar(G, r.ef, 'Entrevista ao ' + jornal.nome);
      K().registro(G, p, 'Entrevista ao ' + jornal.nome + ': "' + String(r.manchete || '').slice(0, 100) + '"');
      return { manchete: r.manchete, linha: r.linha, avaliacao: r.avaliacao, efeitos: res, tom: r.tom };
    });
  }

  // ---------- discurso ----------
  function discurso(G, texto, plateia) {
    var prompt = 'Você é o mestre de um simulador político realista. ' + REGRAS + '\n\n' + contexto(G) +
      '\n\nO jogador faz este discurso para: ' + plateia + '.\nDISCURSO: "' + texto + '"' +
      '\n\nAvalie a reação da plateia, da imprensa e dos grupos sociais, como um analista político faria. Discurso vago rende pouco; discurso que contradiz votos anteriores custa coerência; promessa grande cria cobrança.' +
      '\nJSON: {"reacao":"2 a 4 frases do que aconteceu na hora","manchete":"como saiu na imprensa ou null","ef":{...}}';
    return PG.ia.json(prompt).then(function (r) {
      var res = aplicar(G, r.ef, 'Discurso');
      if (r.manchete) PG.mundo.noticia(G, G.jogador.pais, String(r.manchete).slice(0, 200), 'jogador', { valencia: (r.ef && r.ef.pop) ? U.clamp(r.ef.pop / 3, -2, 2) : 0 });
      K().registro(G, G.jogador, 'Discurso para ' + plateia + '.');
      return { reacao: r.reacao, efeitos: res };
    });
  }

  return { contexto: contexto, aplicar: aplicar, gerarMes: gerarMes, escolher: escolher, livre: livre, entrevistaPerguntas: entrevistaPerguntas, entrevistaAvaliar: entrevistaAvaliar, discurso: discurso };
})();
