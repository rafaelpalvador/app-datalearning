/* Atores: os políticos (reais e fictícios) como gente — erram, se exaltam, mudam de posição e traem.
   Depois de 2025 a simulação é história alternativa: polêmicas, gafes, traições, quebra de decoro,
   conflitos institucionais e má gestão valem para todos. Crimes (propina, dossiê ilegal, condenação penal)
   continuam só com personagens fictícios.
   Traços: ambição, lealdade, competência, ideologia (posição), ego/teimosia e tom retórico (0 institucional · 1 incendiário). */
PG.atores = (function () {
  var U = PG.util;
  var POPULISTAS = { nacionalpopulismo: 1, populismoesquerda: 1, comunismo: 0.5, fascismo: 1 };

  function tracos(G, c, n) {
    PG.sis.completaNpc(n);
    if (n.ego == null) n.ego = U.clamp(0.35 + n.ambicao * 0.35 + U.gauss() * 0.18, 0, 1);
    if (n.tom == null) { var pa = U.byId(c.partidos, n.partido), pop = pa ? (POPULISTAS[pa.ideo] || 0) : 0; n.tom = U.clamp(0.3 + pop * 0.35 + U.gauss() * 0.2, 0, 1); }
    return n;
  }
  function tomTxt(v) { return v > 0.65 ? 'incendiário' : v > 0.4 ? 'combativo' : 'institucional'; }

  // ---------- o que um ator faz no mês ----------
  var TEMAS_GAFE = [
    { t: 'economia', frases: ['diz que a alta dos preços "é coisa de quem não sabe fazer compras"', 'afirma em entrevista que o dólar "vai a onde precisar ir"', 'chama a inflação de "febre passageira" e é desmentido(a) por economistas', 'promete um corte de impostos que a equipe econômica nega na mesma tarde'], merc: -0.8 },
    { t: 'exterior', frases: ['ironiza o governo de {paisx} numa entrevista e provoca reação do embaixador', 'compara o líder de {paisx} a um "ditadorzinho de quinta" em discurso', 'diz que {paisx} "só atrapalha" e o Itamaraty/chancelaria corre para pôr panos quentes'], rel: -8 },
    { t: 'costumes', frases: ['faz comentário sobre mulheres na política e pede desculpas horas depois', 'compara adversários a "praga" num culto e a fala viraliza', 'confunde dados de violência num debate e vira meme'], aprov: -1 },
    { t: 'instituicoes', frases: ['ataca a {corte} e diz que "não vai cumprir decisão absurda"', 'chama jornalistas de "inimigos do povo" numa coletiva tumultuada', 'insinua fraude nas urnas sem apresentar provas'], aprov: -1.2, inst: true }
  ];
  function gafe(G, c, n) {
    var T = U.pick(TEMAS_GAFE), fr = U.pick(T.frases).replace('{paisx}', U.pick(PG.EV_TOKENS.paises)).replace('{corte}', c.def.corte);
    var gov = c.gov.coal.indexOf(n.partido) >= 0, chefe = c.gov.chefe === n.nome;
    PG.mundo.noticia(G, c.id, n.nome + ' (' + PG.bast.sigla(c, n.partido) + ') ' + fr + '.', 'npc', { peso: chefe ? 1 : undefined });
    if (T.merc && (chefe || gov)) PG.sis.choque(G, c, T.merc * (chefe ? 1.5 : 0.6), 'fala de ' + n.nome);
    if (T.aprov && (chefe || gov)) c.aprovExtra = (c.aprovExtra || 0) + T.aprov * (chefe ? 2 : 0.5);
    if (T.rel) { var o = U.pick(PG.mundo.todos(G).filter(function (x) { return x !== c; })); if (o) o.rel[c.id] = U.clamp((o.rel[c.id] || 0) + T.rel * (chefe ? 1.5 : 0.4), -100, 100); }
    n.fama = (n.fama || 0) + 3;
  }
  function trairCoalizao(G, c, n) {
    if (c.gov.coal.indexOf(n.partido) < 0 || c.gov.chefePartido === n.partido) return false;
    var alvo = (c.projetos || []).filter(function (b) { return b.estado === 'tramitando' && (b.autor.tipo === 'governo' || (b.autor.tipo === 'jogador' && b.autor.governo)); })[0];
    if (!alvo) return false;
    alvo.apoios[n.partido] = (alvo.apoios[n.partido] || 0) - 0.35;
    PG.mundo.noticia(G, c.id, n.nome + ' (' + PG.bast.sigla(c, n.partido) + ') rompe com o governo na votação de "' + PG.leg.nomeProjeto(alvo) + '" e leva parte da bancada junto: "' + U.pick(['Não sou carimbador do Planalto.', 'Meu compromisso é com quem me elegeu.', 'Esse texto não passa do jeito que está.']) + '"', 'npc');
    return true;
  }
  function mudarDePosicao(G, c, n) {
    var b = (c.projetos || []).filter(function (x) { return x.estado === 'tramitando'; })[0]; if (!b) return false;
    var antes = PG.leg.alinhamento(PG.leg.polDe(b).pos, n.pos, b.revogar) > 0;
    var ap = b.apoioPublico || 50, vira = (ap > 55 && !antes) || (ap < 45 && antes);
    if (!vira) return false;
    b.apoios[n.partido] = (b.apoios[n.partido] || 0) + (antes ? -0.2 : 0.2);
    PG.mundo.noticia(G, c.id, 'De olho nas pesquisas, ' + n.nome + ' (' + PG.bast.sigla(c, n.partido) + ') muda de posição e agora ' + (antes ? 'critica' : 'defende') + ' "' + PG.leg.nomeProjeto(b) + '".', 'npc');
    return true;
  }
  function atacarJogador(G, c, n) {
    var p = G.jogador; if (!p || p.pais !== c.id || p.fama < 25 || n.partido === p.partido) return false;
    // rival incendiário: explora o último erro do jogador
    var erro = G.noticias.filter(function (x) { return x.pais === c.id && x.tipo === 'jogador' && x.valencia != null && x.valencia < -0.5 && G.t - x.t <= 2; })[0];
    if (erro && n.tom > 0.55) {
      PG.mundo.noticia(G, c.id, n.nome + ' (' + PG.bast.sigla(c, n.partido) + ') explora o caso e martela nas redes: "' + String(erro.txt).replace(/\.$/, '').slice(0, 90) + '. É isso que ' + p.nome + ' é."', 'jogador', { valencia: -0.8 });
      PG.carreira.aplicaEf(G, p, { pop: -2, fama: 2 }, true); n.rel -= 5; n.fama = (n.fama || 0) + 2;
      return true;
    }
    var fr = U.pick(['"' + p.nome + ' é um(a) oportunista que muda de opinião conforme o vento."', '"Vamos mostrar ao país quem é ' + p.nome + ' de verdade."', 'que ' + p.nome + ' "não entrega nada além de discurso"', 'que ' + p.nome + ' "traiu quem acreditou nas promessas"']);
    PG.mundo.noticia(G, c.id, n.nome + ' (' + PG.bast.sigla(c, n.partido) + ') diz ' + fr, 'jogador', { valencia: -0.6 });
    PG.carreira.aplicaEf(G, p, { pop: -1, fama: 1 }, true);
    n.rel -= 3;
    return true;
  }
  function insistir(G, c, n) { // ego: não recua de medida impopular
    if (c.gov.chefe !== n.nome && !(c.gov.ministros || []).some(function (m) { return m.nome === n.nome; })) return false;
    var b = (c.projetos || []).filter(function (x) { return x.estado === 'tramitando' && x.apoioPublico < 42 && x.autor.tipo === 'governo'; })[0]; if (!b) return false;
    c.aprovExtra = (c.aprovExtra || 0) - 1.5;
    PG.mundo.noticia(G, c.id, n.nome + ' ignora as pesquisas e diz que não recua de "' + PG.leg.nomeProjeto(b) + '": "Governar não é concurso de popularidade."', 'governo');
    return true;
  }
  function maGestao(G, c, n) {
    var m = (c.gov.ministros || []).filter(function (x) { return x.nome === n.nome; })[0]; if (!m) return false;
    c.aprovExtra = (c.aprovExtra || 0) - 1;
    PG.mundo.noticia(G, c.id, 'Ministério de ' + (PG.AREAS[m.area] || m.area) + ' sob ' + n.nome + ': ' + U.pick(['obra prometida para o semestre não sai do papel', 'programa anunciado com festa não chega a quem precisa', 'meta do ano fica longe de ser cumprida', 'troca de secretários paralisa a pasta']) + '.', 'governo');
    return true;
  }

  function mes(G) {
    for (var k in G.paises) {
      var c = G.paises[k]; if (!c.politicos) continue;
      var minha = G.jogador && G.jogador.pais === c.id;
      if (!minha && !U.chance(0.3)) continue;
      var top = c.politicos.slice().sort(function (a, b) { return b.influencia - a.influencia; }).slice(0, 20);
      // o chefe de governo NPC também é ator, se estiver na lista
      var n0 = 0;
      top.forEach(function (n) {
        if (n0 >= (minha ? 2 : 1)) return;
        tracos(G, c, n);
        var chance = 0.025 + n.tom * 0.05 + n.ego * 0.02;
        if (!U.chance(chance)) return;
        var feito = false, r = U.rand();
        if (r < 0.32 + (n.tom - 0.5) * 0.3 && (1 - n.competencia) + n.tom > 0.6) { gafe(G, c, n); feito = true; }
        else if (r < 0.48 && n.lealdade < 0.55 && n.ambicao > 0.5) feito = trairCoalizao(G, c, n);
        else if (r < 0.62 && n.lealdade < 0.6) feito = mudarDePosicao(G, c, n);
        else if (r < 0.78 && n.tom > 0.45 && n.rel < 0) feito = atacarJogador(G, c, n);
        else if (r < 0.88 && n.ego > 0.6) feito = insistir(G, c, n);
        else if (n.competencia < 0.45) feito = maGestao(G, c, n);
        if (feito) { n0++; if (minha) PG.bast.lembrar(G, n, 'virou notícia', 0); }
      });
    }
  }

  // conspiração: um ambicioso do próprio partido trabalha para tomar a sua vaga na próxima chapa
  function conspiracao(G) {
    var p = G.jogador; if (!p || p.aposentado) return; var c = G.paises[p.pais]; if (!c.politicos) return;
    if ((G.decisoes || []).some(function (d) { return d.tipo === 'conspira' && !d.feita; })) return;
    if (p.conspiraEm != null && G.t - p.conspiraEm < 18) return;
    var perto = p.candidatura || (PG.carreira.tier(G, p) >= 1 && U.chance(0.4));
    if (!perto || !U.chance(0.035)) return;
    var n = c.politicos.filter(function (x) { return x.partido === p.partido && !x.coagido && x.rel < 30; }).map(function (x) { tracos(G, c, x); return x; }).filter(function (x) { return x.ambicao > 0.6; }).sort(function (a, b) { return b.influencia - a.influencia; })[0];
    if (!n) return;
    p.conspiraEm = G.t; p.partidoRel = Math.max(0, p.partidoRel - 4);
    PG.mundo.noticia(G, c.id, 'Bastidores: ' + n.nome + ' articula com a direção do ' + PG.bast.sigla(c, n.partido) + ' para ser o nome do partido no lugar de ' + p.nome + '.', 'jogador', { valencia: -0.4 });
    G.decisoes = G.decisoes || []; G.decisoes.unshift({ id: U.uid('dc'), t: G.t, tipo: 'conspira', ref: n.id, titulo: n.nome + ' quer a sua vaga', texto: n.nome + ' (ambição alta, ' + (n.real ? 'nome conhecido' : 'quadro do partido') + ') está ligando para dirigentes e prometendo apoio a quem trocar de lado. Como você responde?', opcoes: [
      { txt: 'Oferecer um cargo ou espaço', k: 'cargo', d: 'Custa capital político; compra a paz por um tempo.' },
      { txt: 'Enfrentar e expor a manobra', k: 'enfrentar', d: 'Pode desmontar o rival ou rachar o partido.' },
      { txt: 'Ignorar', k: 'ignorar', d: 'Se ele(a) tiver força, chega à convenção com a máquina na mão.' }] });
  }
  function decidirConspira(G, d, k) {
    var p = G.jogador, c = G.paises[p.pais], n = U.byId(c.politicos || [], d.ref); if (!n) return 'O rival saiu de cena.';
    if (k === 'cargo') { if ((p.capital || 0) < 8) return 'Sem capital político para oferecer nada.'; p.capital -= 8; n.rel += 25; n.ambicao = Math.max(0.2, n.ambicao - 0.15); n.deve = (n.deve || 0) + 1; return n.nome + ' aceita o espaço e recua. Por enquanto.'; }
    if (k === 'enfrentar') { var ok = U.chance(U.clamp(0.35 + (p.partidoRel - 50) / 100 + (p.prest - n.influencia) / 200, 0.15, 0.85)); if (ok) { n.influencia = Math.max(1, Math.round(n.influencia * 0.8)); p.partidoRel = Math.min(100, p.partidoRel + 6); PG.mundo.noticia(G, c.id, p.nome + ' desmonta a articulação de ' + n.nome + ' e sai fortalecido(a) no partido.', 'jogador', { valencia: 0.5 }); return 'A manobra é exposta e o rival perde força.'; } p.partidoRel = Math.max(0, p.partidoRel - 10); n.rancor = Math.min(100, (n.rancor || 0) + 30); PG.mundo.noticia(G, c.id, 'Racha no ' + PG.bast.sigla(c, p.partido) + ': briga entre ' + p.nome + ' e ' + n.nome + ' vai a público.', 'jogador', { valencia: -0.6 }); return 'O confronto racha o partido. A direção culpa você.'; }
    if (n.influencia > 12 && p.candidatura && U.chance(0.25)) { p.partidoRel = Math.max(0, p.partidoRel - 12); return n.nome + ' ganha terreno na máquina partidária. Sua candidatura está ameaçada.'; }
    return 'Você deixa correr. Por ora, nada acontece.';
  }
  return { tracos: tracos, tomTxt: tomTxt, mes: mes, conspiracao: conspiracao, decidirConspira: decidirConspira };
})();
