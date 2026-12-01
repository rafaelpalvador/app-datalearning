/* Vida política ampliada.
   PG.partido  — fundo partidário, disputa pelo comando do partido, fundação de partido novo.
   PG.coalizao — contrato de coalizão: pontos prometidos aos parceiros, linhas vermelhas e prazo.
   PG.diplo    — cúpulas (G20, ONU, COP, OTAN, Conselho Europeu, Mercosul), votos na ONU e tratados.
   PG.equipe   — chefe de gabinete, marqueteiro, tesoureiro, assessor de imprensa e advogado.
   PG.legado   — família, saúde, legado e a carreira que continua com um herdeiro político.
   PG.civil    — sociedade civil organizada e redes sociais (desinformação, agências digitais). */
(function () {
  var U = PG.util;
  function K() { return PG.carreira; }
  function pais(G) { return G.paises[G.jogador.pais]; }
  function decisao(G, d) { d.id = U.uid('dc'); d.t = G.t; G.decisoes = (G.decisoes || []).filter(function (x) { return !x.feita && G.t - x.t < 3; }); G.decisoes.unshift(d); }

  // ===================== PARTIDO =====================
  PG.partido = (function () {
    function mes(G) {
      var p = G.jogador, c = pais(G), pa = U.byId(c.partidos, p.partido); if (!pa || p.aposentado) return;
      // fundo partidário: a direção distribui em fevereiro
      if (U.mes(G.t) === 1) {
        var bolo = 20 + pa.cad * 3 + (pa.sen || 0) * 4;
        var parte = Math.round(bolo * (p.lider ? 0.45 : 0.02 + p.partidoRel / 1500 + p.prest / 2500));
        p.fundos += parte;
        K().registro(G, p, 'Fundo partidário do ' + pa.sigla + ': ' + (p.lider ? 'como presidente do partido, você distribuiu a verba e ficou com ' : 'a direção repassou a você ') + parte + ' mil.');
        if (p.lider) (c.politicos || []).forEach(function (n) { if (n.partido === p.partido) n.rel = Math.min(100, n.rel + 3); });
      }
      // partido novo em formação
      var np = p.novoPartido;
      if (np && np.ate <= G.t && !np.feito) {
        np.feito = true;
        var ok = U.chance(U.clamp(0.4 + p.fama / 200 + p.capital / 300, 0.2, 0.9));
        if (!ok) { K().registro(G, p, 'A Justiça Eleitoral nega o registro do ' + np.sigla + ': faltaram assinaturas válidas.'); PG.mundo.noticia(G, c.id, 'Registro do partido ' + np.nome + ', de ' + p.nome + ', é negado por falta de assinaturas válidas.', 'jogador', { valencia: -0.8 }); return; }
        var ideo = U.byId(PG.IDEOLOGIAS, p.ideo);
        var nv = { id: 'np_' + G.t, sigla: np.sigla, nome: np.nome, ideo: p.ideo, cor: np.cor, cad: 0, sen: 0, pos: { e: p.pos.e, s: p.pos.s, a: p.pos.a, g: p.pos.g }, voto: 1 + p.fama / 25, voto0: 1 + p.fama / 30, lider: p.nome, novo: true };
        // quem tem boa relação com você vem junto
        var vem = (c.politicos || []).filter(function (n) { return !n.real && n.rel > 45 && PG.eleicoes.dist(n.pos, p.pos) < 70; }).slice(0, 4);
        vem.forEach(function (n) { var de = U.byId(c.partidos, n.partido); if (de && de.cad > 1) { de.cad--; nv.cad++; } n.partido = nv.id; });
        c.partidos.push(nv);
        var msg = K().trocaPartido(G, p, nv.id, true);
        p.lider = true; p.partidoRel = 90; nv.cad += p.mandato ? 0 : 0;
        PG.mundo.noticia(G, c.id, 'Nasce o ' + nv.nome + ' (' + nv.sigla + '), liderado por ' + p.nome + (vem.length ? ', com adesão de ' + vem.map(function (n) { return n.nome; }).join(', ') : '') + '.', 'jogador', { peso: 1, valencia: 0.6 });
        K().registro(G, p, 'Seu partido, o ' + nv.sigla + ', foi registrado. ' + msg);
      }
    }
    function disputar(G) {
      var p = G.jogador, c = pais(G), pa = U.byId(c.partidos, p.partido);
      if (p.lider) return { erro: 'Você já comanda o partido.' };
      if (p.disputouEm != null && G.t - p.disputouEm < 12) return { erro: 'A próxima convenção só daqui a ' + (12 - (G.t - p.disputouEm)) + ' meses.' };
      if ((p.capital || 0) < 15) return { erro: 'Capital político insuficiente (precisa de 15).' };
      p.capital -= 15; p.disputouEm = G.t;
      var eu = p.prest * 0.4 + p.partidoRel * 0.45 + p.capital * 0.2 + p.fama * 0.15 + U.gauss() * 8;
      var ele = 42 + (pa.cad / 10) + U.gauss() * 8;
      if (eu > ele) {
        p.lider = true; var antigo = pa.lider; pa.lider = p.nome; p.partidoRel = Math.min(100, p.partidoRel + 10);
        PG.mundo.noticia(G, c.id, p.nome + ' vence a convenção e assume o comando do ' + pa.sigla + (antigo ? ', derrotando ' + antigo : '') + '.', 'jogador', { valencia: 0.8 });
        PG.sis.capital(G, 10, 'vitória na convenção do partido');
        return { msg: 'Você venceu a convenção: o partido é seu. Fundo partidário, tempo de TV e candidaturas passam pela sua mesa.' };
      }
      p.partidoRel -= 10; K().limites(p);
      PG.mundo.noticia(G, c.id, 'A direção do ' + pa.sigla + ' derrota ' + p.nome + ' na convenção do partido.', 'jogador', { valencia: -0.6 });
      return { msg: 'Você perdeu a convenção. A direção não vai esquecer.' };
    }
    function fundar(G, nome) {
      var p = G.jogador, c = pais(G);
      if (p.novoPartido && !p.novoPartido.feito) return { erro: 'Seu partido já está em formação.' };
      if (p.novoPartido && p.novoPartido.feito && G.t - p.novoPartido.ate < 48) return { erro: 'Você fundou um partido há pouco tempo. Ninguém leva a sério quem funda um partido por ano.' };
      if (p.fama < 45 || p.prest < 35) return { erro: 'Ninguém assina a ficha de um partido de quem é pouco conhecido. Precisa de notoriedade 45 e prestígio 35.' };
      if ((p.capital || 0) < 25 || p.fundos < 250) return { erro: 'Precisa de 25 de capital político e 250 mil para a coleta de assinaturas.' };
      p.capital -= 25; p.fundos -= 250;
      var nomes = ['Movimento Renovação', 'Partido da Nova Política', 'Aliança Cidadã', 'Partido do Futuro', 'Rede Democrática', 'Movimento Brasil Novo', 'Partido Popular Progressista'];
      var nm = nome || U.pick(nomes), sig = nm.split(' ').filter(function (w) { return w.length > 2; }).map(function (w) { return w[0]; }).join('').toUpperCase().slice(0, 4);
      var exige = { br: '547 mil assinaturas válidas em nove estados', pt: '7.500 assinaturas', us: 'registro estadual e assinaturas em cada estado', uk: 'registro na Comissão Eleitoral', fr: 'registro como associação e financiamento', de: 'estatuto, programa e direção eleita', es: 'registro no Ministério do Interior', it: 'estatuto e simbolo registrados', ar: 'filiados em cinco distritos', mx: 'assembleias em 20 estados e 0,26% do eleitorado' }[c.id] || 'registro legal';
      p.novoPartido = { nome: nm, sigla: sig, cor: U.pick(['#7c3aed', '#0d9488', '#db2777', '#ca8a04', '#4f46e5']), ate: G.t + (c.id === 'br' ? 10 : 5), desde: G.t };
      PG.mundo.noticia(G, c.id, p.nome + ' lança o ' + nm + ' e começa a coleta para o registro (' + exige + ').', 'jogador', { valencia: 0.3 });
      return { msg: 'Coleta para o registro do ' + nm + ' (' + sig + ') começou: ' + exige + '. Resultado em ' + U.dataLonga(p.novoPartido.ate) + '.' };
    }
    return { mes: mes, disputar: disputar, fundar: fundar };
  })();

  // ===================== CONTRATO DE COALIZÃO =====================
  PG.coalizao = (function () {
    function criar(G, c) {
      var chefeP = U.byId(c.partidos, c.gov.chefePartido); if (!chefeP) return;
      var pontos = [], linhas = [];
      c.gov.coal.forEach(function (pid) {
        if (pid === chefeP.id) return;
        var pa = U.byId(c.partidos, pid); if (!pa) return;
        var fav = PG.POLITICAS.filter(function (x) { return !c.leis[x.id] && PG.leg.alinhamento(x.pos, pa.pos, false) > 0.35 && !PG.leg.validar(G, c, x.id, false, { executivo: true }); })
          .sort(function (a, b) { return PG.leg.alinhamento(b.pos, pa.pos, false) - PG.leg.alinhamento(a.pos, pa.pos, false); });
        if (fav[0]) pontos.push({ pol: fav[0].id, parceiro: pid });
        var odio = PG.POLITICAS.filter(function (x) { return !c.leis[x.id] && PG.leg.alinhamento(x.pos, pa.pos, false) < -0.5; })[0];
        if (odio) linhas.push({ pol: odio.id, parceiro: pid });
      });
      c.contrato = { desde: G.t, prazo: G.t + 30, pontos: pontos, linhas: linhas, rompidos: [] };
    }
    function sai(G, c, pid, motivo) {
      var pa = U.byId(c.partidos, pid); if (!pa || c.gov.coal.indexOf(pid) < 0 || pid === c.gov.chefePartido) return;
      c.gov.coal = c.gov.coal.filter(function (x) { return x !== pid; });
      c.gov.minoria = PG.mundo.cadeirasCoal(c) < Math.floor(c.def.camara.total / 2) + 1;
      c.contrato.rompidos.push({ parceiro: pid, t: G.t, motivo: motivo });
      PG.mundo.noticia(G, c.id, pa.sigla + ' deixa o governo: ' + motivo + (c.gov.minoria ? ' O governo fica sem maioria.' : ''), 'governo', { peso: 1 });
      var p = G.jogador; if (K().ehChefeGoverno(p, c)) PG.sis.capital(G, -12, pa.sigla + ' rompeu a coalizão');
      if (p.funcao && p.partido === pid && K().temTipo(p, 'ministro')) K().demitir(G, p, 'Seu partido saiu do governo.');
    }
    function mes(G) {
      for (var k in G.paises) {
        var c = G.paises[k]; if (!c.contrato) { if (c.gov && c.gov.coal && c.gov.coal.length > 1) criar(G, c); continue; }
        var ct = c.contrato;
        ct.linhas.forEach(function (l) { if (c.leis[l.pol] && c.gov.coal.indexOf(l.parceiro) >= 0 && c.leis[l.pol].desde >= ct.desde) sai(G, c, l.parceiro, 'o governo cruzou a linha vermelha com "' + PG.eco.POL[l.pol].nome + '".'); });
        if (G.t === ct.prazo) ct.pontos.forEach(function (pt) { if (!c.leis[pt.pol] && c.gov.coal.indexOf(pt.parceiro) >= 0 && U.chance(0.5)) sai(G, c, pt.parceiro, 'o governo não cumpriu o acordo de aprovar "' + PG.eco.POL[pt.pol].nome + '".'); });
      }
    }
    function proposta(G, c) { // o governo NPC prioriza o que prometeu aos parceiros
      var ct = c.contrato; if (!ct) return null;
      var pend = ct.pontos.filter(function (pt) { return !c.leis[pt.pol] && !c.projetos.some(function (b) { return b.pol === pt.pol && b.estado === 'tramitando'; }); });
      return pend.length ? pend[0].pol : null;
    }
    return { criar: criar, mes: mes, proposta: proposta, sai: sai };
  })();

  // ===================== DIPLOMACIA =====================
  PG.diplo = (function () {
    var CUPULAS = [
      { id: 'g20', nome: 'Cúpula do G20', mes: 10, quem: function (c) { return ['br', 'us', 'fr', 'de', 'it', 'uk', 'ar', 'mx'].indexOf(c.id) >= 0; }, temas: ['taxação global dos super-ricos', 'reforma do FMI e do Banco Mundial', 'tarifas e guerra comercial'] },
      { id: 'onu', nome: 'Assembleia Geral da ONU', mes: 8, quem: function () { return true; }, temas: ['cessar-fogo em conflito no Oriente Médio', 'reforma do Conselho de Segurança', 'sanções contra regime autoritário'] },
      { id: 'cop', nome: 'Conferência do Clima (COP)', mes: 10, quem: function () { return true; }, temas: ['metas de emissões mais duras', 'fundo para países pobres', 'fim dos combustíveis fósseis'] },
      { id: 'otan', nome: 'Cúpula da OTAN', mes: 6, quem: function (c) { return c.def.otan; }, temas: ['meta de 5% do PIB em defesa', 'ajuda militar à Ucrânia', 'adesão de novos membros'] },
      { id: 'ce', nome: 'Conselho Europeu', mes: 5, quem: function (c) { return c.def.ue; }, temas: ['orçamento europeu e contribuição nacional', 'pacto de migração', 'novas sanções à Rússia'] },
      { id: 'mercosul', nome: 'Cúpula do Mercosul', mes: 11, quem: function (c) { return c.id === 'br' || c.id === 'ar'; }, temas: ['acordo com a União Europeia', 'tarifa externa comum', 'adesão da Bolívia'] }
    ];
    function mes(G) {
      var p = G.jogador, c = pais(G);
      if (!(K().ehChefeGoverno(p, c) || K().temTipo(p, 'chefe_estado') || (p.funcao && p.funcao.area === 'exterior'))) return;
      CUPULAS.forEach(function (cp) {
        if (U.mes(G.t) !== cp.mes || !cp.quem(c)) return;
        var tema = U.pick(cp.temas);
        decisao(G, { tipo: 'cupula', ref: cp.id, titulo: cp.nome + ': ' + tema, texto: 'Você representa ' + c.def.nome + ' na ' + cp.nome + '. O tema que divide a mesa é ' + tema + '. Os Estados Unidos e a União Europeia esperam um lado; China e Sul Global, outro.',
          opcoes: [{ txt: 'Liderar a proposta e buscar apoio', k: 'liderar' }, { txt: 'Alinhar com EUA e União Europeia', k: 'ocidente' }, { txt: 'Alinhar com China e Sul Global', k: 'sul' }, { txt: 'Ficar em cima do muro', k: 'muro' }] });
      });
    }
    function decidir(G, d, k) {
      var p = G.jogador, c = pais(G), msg = '';
      function rel(ids, v) { ids.forEach(function (id) { var o = PG.mundo.pais(G, id); if (o) { o.rel[c.id] = U.clamp((o.rel[c.id] || 0) + v, -100, 100); c.rel[id] = U.clamp((c.rel[id] || 0) + v, -100, 100); } }); }
      if (k === 'liderar') { var ok = U.chance(U.clamp(0.3 + p.prest / 200, 0.2, 0.75)); K().aplicaEf(G, p, ok ? { prest: 5, fama: 4 } : { prest: -2, fama: 2 }, true); msg = ok ? 'Sua proposta entra na declaração final. Você sai como liderança global.' : 'A proposta não passa, mas você ganha visibilidade.'; }
      else if (k === 'ocidente') { rel(['us', 'fr', 'de', 'uk', 'it', 'es', 'pt'], 6); rel(['cn', 'ru'], -6); PG.sis.choque(G, c, 0.4, 'alinhamento com o Ocidente na ' + d.titulo.split(':')[0]); msg = 'Washington e Bruxelas agradecem; Pequim registra.'; }
      else if (k === 'sul') { rel(['cn', 'in', 'za', 'br', 'ar', 'mx'], 6); rel(['us', 'uk'], -6); msg = 'O Sul Global aplaude; Washington esfria a relação.'; }
      else { K().aplicaEf(G, p, { prest: -1 }, true); msg = 'Ninguém se ofende, ninguém se lembra de você.'; }
      PG.mundo.noticia(G, c.id, p.nome + ' na ' + d.titulo.split(':')[0] + ': ' + msg, 'jogador');
      return msg;
    }
    return { mes: mes, decidir: decidir, CUPULAS: CUPULAS };
  })();

  // ===================== EQUIPE =====================
  PG.equipe = (function () {
    var FUNCOES = [
      { id: 'gabinete', nome: 'Chefe de gabinete', efeito: 'Organiza a agenda (+1 ponto a partir do nível 4) e melhora a leitura dos bastidores.' },
      { id: 'marketing', nome: 'Marqueteiro(a)', efeito: 'Campanhas rendem mais e a notoriedade cresce mais rápido.' },
      { id: 'tesoureiro', nome: 'Tesoureiro(a)', efeito: 'Arrecada mais para a campanha. Um tesoureiro desleal é bomba-relógio.' },
      { id: 'imprensa', nome: 'Assessor(a) de imprensa', efeito: 'Suaviza a cobertura negativa e emplaca notas positivas.' },
      { id: 'advogado', nome: 'Advogado(a)', efeito: 'Defesa em investigações e processos.' }
    ];
    function lista(p) { return p.equipe || (p.equipe = {}); }
    function candidatos(G, funcao) {
      var c = pais(G);
      return [1, 2, 3].map(function (i) { var nivel = U.clamp(Math.round(1 + U.rand() * 4 + (i === 3 ? 0.6 : 0)), 1, 5); return { nome: U.nome(c.def.lang), nivel: nivel, lealdade: Math.round((0.35 + U.rand() * 0.6) * 100) / 100, salario: nivel * 6 + U.rint(0, 6) }; });
    }
    function contratar(G, funcao, cand) {
      var p = G.jogador, e = lista(p);
      if (p.fundos < cand.salario * 2) return { erro: 'Sem dinheiro para os primeiros dois meses de salário.' };
      e[funcao] = { nome: cand.nome, nivel: cand.nivel, lealdade: cand.lealdade, salario: cand.salario, desde: G.t };
      p.fundos -= cand.salario;
      return { msg: cand.nome + ' é seu/sua novo(a) ' + U.byId(FUNCOES, funcao).nome.toLowerCase() + ' (nível ' + cand.nivel + ').' };
    }
    function demitir(G, funcao) {
      var p = G.jogador, e = lista(p), x = e[funcao]; if (!x) return { erro: 'Ninguém nessa função.' };
      delete e[funcao];
      if (x.lealdade < 0.5 && (p.provas || []).length && U.chance(0.35)) { PG.mundo.noticia(G, p.pais, 'Ex-assessor(a) de ' + p.nome + ', ' + x.nome + ', dá entrevista e conta bastidores do gabinete.', 'jogador', { valencia: -1.2 }); K().aplicaEf(G, p, { rep: -4 }, true); p.risco = Math.min(1, (p.risco || 0) + 0.1); }
      return { msg: x.nome + ' foi desligado(a).' };
    }
    function nivel(G, f) { var p = G.jogador, x = p && p.equipe && p.equipe[f]; return x ? x.nivel : 0; }
    function forte(G) { return nivel(G, 'gabinete') >= 4 || nivel(G, 'articulador') >= 4; }
    function precisao(G) { return U.clamp(0.3 + nivel(G, 'gabinete') * 0.12, 0.3, 0.9); }
    function mes(G) {
      var p = G.jogador, e = lista(p), total = 0;
      for (var f in e) total += e[f].salario;
      if (total) { p.fundos -= total; if (p.fundos < 0) { p.fundos = 0; var f1 = Object.keys(e)[0]; K().registro(G, p, 'Sem dinheiro para pagar a equipe: ' + e[f1].nome + ' pediu demissão.'); delete e[f1]; } }
      if (nivel(G, 'tesoureiro')) p.fundos += nivel(G, 'tesoureiro') * 6;
      if (nivel(G, 'marketing') && p.candidatura && p.candidatura.t - G.t <= 3) p.campanha = Math.min(100, (p.campanha || 0) + nivel(G, 'marketing'));
      if (nivel(G, 'advogado') && p.investigacao) p.investigacao.defesa = Math.max(p.investigacao.defesa || 0, Math.floor(nivel(G, 'advogado') / 2));
      if (e.tesoureiro && e.tesoureiro.lealdade < 0.45 && U.chance(0.01)) { p.provas = p.provas || []; p.provas.push({ tipo: 'caixa dois do tesoureiro', t: G.t }); p.risco = Math.min(1, (p.risco || 0) + 0.12); K().registro(G, p, 'Seu tesoureiro andou recebendo "doações" por fora em seu nome.'); }
    }
    return { FUNCOES: FUNCOES, candidatos: candidatos, contratar: contratar, demitir: demitir, nivel: nivel, precisao: precisao, forte: forte, mes: mes };
  })();

  // ===================== LEGADO, FAMÍLIA, SAÚDE E DINASTIA =====================
  PG.legado = (function () {
    function inicia(G, p) {
      if (p.familia) return;
      var c = G.paises[p.pais], idade = K().idade(p, G);
      var filhos = []; var nf = idade > 30 ? U.rint(0, 3) : U.rint(0, 1);
      for (var i = 0; i < nf; i++) filhos.push({ nome: U.nome(c.def.lang).split(' ')[0] + ' ' + p.nome.split(' ').slice(-1)[0], nasc: U.ano(G.t) - U.rint(2, Math.max(3, idade - 22)) });
      p.familia = { conjuge: U.chance(0.7) ? U.nome(c.def.lang) : null, filhos: filhos };
      p.saude = 85 + U.rint(0, 12);
    }
    function mes(G) {
      var p = G.jogador; inicia(G, p); if (p.aposentado) return;
      var idade = K().idade(p, G);
      // saúde: idade e excesso de agenda cobram
      p.saude = U.clamp(p.saude - (idade > 60 ? 0.25 : 0.08) - (p.pa === 0 ? 0.4 : 0) + 0.15, 5, 100);
      if (p.saude < 40 && U.chance(0.06)) { p.pa = Math.max(0, p.pa - 2); K().registro(G, p, 'Internação de emergência: você perde parte da agenda do mês.'); PG.mundo.noticia(G, p.pais, p.nome + ' é internado(a) para exames; a equipe diz que o quadro é estável.', 'jogador', { semImprensa: p.fama < 40 }); }
      if (p.saude < 15 && idade > 70 && U.chance(0.05)) { p.aposentado = true; p.morreu = true; K().registro(G, p, 'Você morre aos ' + idade + ' anos.'); PG.mundo.noticia(G, p.pais, 'Morre ' + p.nome + ', aos ' + idade + ' anos.', 'jogador', { peso: 1 }); }
    }
    function calcula(G) {
      var p = G.jogador, h = p.historico || [], c = G.paises[p.pais];
      var nivel = K().nivelMax(p);
      var leis = (p.leisAprovadas || []).length;
      var pts = nivel * 12 + leis * 4 + (p.conquistas || []).length * 3 + (p.cred != null ? (p.cred - 50) / 3 : 0) + (p.rep - 50) / 3 - ((p.provas || []).length * 3) - (p.inelegivelAte > 0 ? 15 : 0);
      var chefe = h.some(function (x) { var d = K().cargoDef(p.pais, x.cargo); return d && (d.tipo === 'chefe_ambos' || d.tipo === 'chefe_gov'); }) || K().ehChefeGoverno(p, c);
      var nota = U.clamp(Math.round(pts), 0, 100);
      var frase = nota > 80 ? 'Estadista. Seu nome batiza avenidas e aparece nos livros de história.' : nota > 60 ? 'Figura marcante da sua geração, lembrada pelas reformas que fez.' : nota > 40 ? 'Uma carreira sólida, mais lembrada pelos colegas do que pelo país.' : nota > 20 ? 'Passagem discreta pela política.' : 'Uma carreira marcada por polêmicas.';
      var marcas = (p.leisAprovadas || []).slice(-3).map(function (l) { return l.nome; });
      return { nota: nota, frase: frase, chefe: chefe, marcas: marcas, leis: leis, nivel: nivel };
    }
    // a carreira continua com um herdeiro: filho(a) ou afilhado(a) político(a)
    function herdeiro(G, quem) {
      var p = G.jogador, c = G.paises[p.pais];
      var nome = quem === 'filho' && p.familia && p.familia.filhos[0] ? p.familia.filhos[0].nome : U.nome(c.def.lang);
      var idade = quem === 'filho' && p.familia && p.familia.filhos[0] ? Math.max(25, U.ano(G.t) - p.familia.filhos[0].nasc) : U.rint(28, 40);
      var antigo = p, leg = calcula(G);
      var novo = PG.carreira.novoJogador(G, { nome: nome, idade: idade, pais: p.pais, partido: p.partido, ideo: p.ideo, formacao: 'advogado', inicio: 'nenhum', base: p.base, semReinicio: true });
      novo = G.jogador;
      novo.fama = Math.round(antigo.fama * 0.35); novo.fundos = Math.round(antigo.fundos * 0.3); novo.partidoRel = Math.round(40 + antigo.partidoRel * 0.3); novo.prest = Math.round(10 + antigo.prest * 0.2);
      novo.herancaDe = { nome: antigo.nome, nota: leg.nota, quem: quem };
      novo.registro = [{ t: G.t, txt: 'Você herda o capital político de ' + antigo.nome + (quem === 'filho' ? ' (seu pai/sua mãe)' : ' (seu padrinho/sua madrinha político/a)') + '. Os aliados e os inimigos vêm junto.' }];
      (c.politicos || []).forEach(function (n) { n.rel = Math.round(n.rel * 0.6); n.rancor = Math.round((n.rancor || 0) * 0.5); });
      G.dinastia = (G.dinastia || []).concat([{ nome: antigo.nome, ate: G.t, nota: leg.nota, cargo: K().tituloAtual(antigo) }]);
      PG.mundo.noticia(G, c.id, nome + ' assume o espólio político de ' + antigo.nome + '.', 'jogador');
      return { msg: 'A carreira continua com ' + nome + '.' };
    }
    return { inicia: inicia, mes: mes, calcula: calcula, herdeiro: herdeiro };
  })();

  // ===================== SOCIEDADE CIVIL E REDES =====================
  PG.civil = (function () {
    var MOV = {
      br: [['CUT e centrais sindicais', 'trab'], ['MST', 'pobres'], ['CNI e FIESP', 'empr'], ['CNBB e frentes evangélicas', 'relig'], ['UNE', 'jovens'], ['Observatório do Clima', 'verdes'], ['CNA', 'agro']],
      us: [['AFL-CIO', 'trab'], ['Câmara de Comércio dos EUA', 'empr'], ['NRA', 'media'], ['Southern Baptist Convention', 'relig'], ['Sierra Club', 'verdes'], ['ACLU', 'jovens']],
      pt: [['CGTP e UGT', 'trab'], ['CIP – Confederação Empresarial', 'empr'], ['Conferência Episcopal', 'relig'], ['Movimento Casa para Viver', 'jovens'], ['ZERO', 'verdes']],
      fr: [['CGT e CFDT', 'trab'], ['MEDEF', 'empr'], ['FNSEA (agricultores)', 'agro'], ['Conferência dos Bispos', 'relig'], ['Greenpeace France', 'verdes']],
      de: [['DGB e IG Metall', 'trab'], ['BDI', 'empr'], ['Igrejas católica e evangélica', 'relig'], ['Fridays for Future', 'jovens'], ['Bauernverband', 'agro']],
      es: [['CCOO e UGT', 'trab'], ['CEOE', 'empr'], ['Conferência Episcopal', 'relig'], ['Sindicato de Inquilinos', 'jovens'], ['COAG (agricultores)', 'agro']],
      it: [['CGIL, CISL e UIL', 'trab'], ['Confindustria', 'empr'], ['CEI (bispos)', 'relig'], ['Coldiretti', 'agro'], ['Ultima Generazione', 'verdes']],
      uk: [['TUC e Unite', 'trab'], ['CBI', 'empr'], ['BMA (médicos)', 'serv'], ['Church of England', 'relig'], ['Just Stop Oil', 'verdes']],
      ar: [['CGT', 'trab'], ['UIA', 'empr'], ['Movimentos piqueteros', 'pobres'], ['Mesa de Enlace (campo)', 'agro'], ['Igreja católica', 'relig']],
      mx: [['CTM', 'trab'], ['Coparmex', 'empr'], ['Igreja católica', 'relig'], ['Coletivos de mães buscadoras', 'pobres'], ['CNC (campesinos)', 'agro']]
    };
    function movimentos(c) { return (MOV[c.id] || []).map(function (x) { return { nome: x[0], grupo: x[1] }; }); }
    function reuniao(G, nome) {
      var p = G.jogador, c = pais(G), m = movimentos(c).filter(function (x) { return x.nome === nome; })[0];
      if (!m) return { erro: 'Movimento não encontrado.' };
      var rel = p.grupos[m.grupo] || 0, ok = U.chance(U.clamp(0.5 + rel / 150, 0.15, 0.9));
      var gr = {}; gr[m.grupo] = ok ? 8 : 2;
      K().aplicaEf(G, p, { grupos: gr, fama: 1 }, true);
      if (ok && U.chance(0.4)) PG.mundo.noticia(G, c.id, m.nome + ' declara apoio às propostas de ' + p.nome + '.', 'jogador', { valencia: 0.6 });
      return { msg: ok ? m.nome + ' sai da reunião com você. Apoio garantido.' : m.nome + ' ouve, mas não se compromete.' };
    }
    // desinformação contra o jogador, mais frequente em campanha
    function mes(G) {
      var p = G.jogador, c = pais(G); if (p.aposentado || p.fama < 30) return;
      var campanha = p.candidatura && p.candidatura.t - G.t <= 4;
      if (U.chance(campanha ? 0.12 : 0.025)) {
        var mentira = U.pick(['um vídeo manipulado com IA em que você aparece defendendo o fim da aposentadoria', 'uma montagem dizendo que você tem conta secreta no exterior', 'uma falsa notícia de que você vai fechar igrejas', 'um áudio falso em que você xinga eleitores do interior']);
        decisao(G, { tipo: 'fake', titulo: 'Desinformação contra você', texto: 'Circula nos grupos de mensagens ' + mentira + '. Já são milhões de visualizações.', opcoes: [{ txt: 'Desmentir com vídeo e checagem dos jornais', k: 'desmentir' }, { txt: 'Processar e pedir remoção na Justiça', k: 'processar' }, { txt: 'Ignorar', k: 'ignorar' }, { txt: 'Contratar uma "agência digital" para contra-atacar com disparos em massa', k: 'agencia' }] });
      }
    }
    function decidir(G, d, k) {
      var p = G.jogador, msg;
      if (k === 'desmentir') { K().aplicaEf(G, p, { pop: U.chance(0.6) ? 1 : -2, fama: 2 }, true); msg = 'O desmentido circula, mas menos que a mentira.'; }
      else if (k === 'processar') { K().aplicaEf(G, p, { pop: -1, rep: 1 }, true); msg = 'A Justiça manda tirar do ar; o assunto morre devagar.'; }
      else if (k === 'ignorar') { K().aplicaEf(G, p, { pop: -3 }, true); msg = 'A mentira se espalha sem resposta.'; }
      else { K().aplicaEf(G, p, { pop: 2, fama: 3 }, true); if (p.candidatura) p.campanha = Math.min(100, (p.campanha || 0) + 6); p.provas = p.provas || []; p.provas.push({ tipo: 'disparo em massa', t: G.t }); p.risco = Math.min(1, (p.risco || 0) + 0.08); if (U.chance(0.25)) { K().aplicaEf(G, p, { rep: -6 }, true); PG.mundo.noticia(G, p.pais, 'Reportagem revela que a campanha de ' + p.nome + ' contratou disparos em massa de mensagens.', 'jogador', { valencia: -1.4 }); } msg = 'Os disparos viram o jogo nas redes. E deixam rastro.'; }
      return msg;
    }
    // Termômetro digital: os 3 assuntos que dominaram as redes no mês; o peso das redes cresce de 2025 a 2050
    function pesoRedes(G) { return 0.2 + U.clamp((U.ano(G.t) - 2025) / 25, 0, 1) * 0.6; }
    var MEMES = ['preço do café no supermercado', 'vídeo de bate-boca no plenário', 'calor recorde nas capitais', 'aumento da conta de luz', 'golpe do Pix com voz clonada', 'fila do posto de saúde', 'final do campeonato e briga de torcidas', 'show cancelado por falta de segurança'];
    function viral(G) {
      var p = G.jogador, c = pais(G), w = pesoRedes(G), L = [];
      var minhas = G.noticias.filter(function (n) { return n.t === G.t - 1 && n.pais === c.id && n.tipo === 'jogador'; });
      if (minhas.length && p.fama > 20) { var n = minhas[0]; L.push({ txt: n.txt, alvo: 'jogador', sent: n.valencia != null ? U.clamp(n.valencia, -2, 2) : (U.chance(0.5) ? 1 : -1), alcance: Math.round(p.fama / 10 + U.rand() * 4) }); }
      var npcs = G.noticias.filter(function (n) { return n.t === G.t - 1 && n.pais === c.id && n.tipo === 'npc'; });
      if (npcs.length) L.push({ txt: npcs[0].txt, alvo: 'npc', sent: -1, alcance: U.rint(2, 8) });
      var gov = G.noticias.filter(function (n) { return n.t === G.t - 1 && n.pais === c.id && (n.tipo === 'governo' || n.tipo === 'crise'); });
      if (gov.length) L.push({ txt: gov[0].txt, alvo: 'governo', sent: c.aprov < 40 ? -1 : U.chance(0.5) ? 1 : -1, alcance: U.rint(3, 10) });
      while (L.length < 3) L.push({ txt: 'Assunto do momento: ' + U.pick(MEMES), alvo: 'geral', sent: U.chance(0.4) ? 1 : -1, alcance: U.rint(1, 9) });
      L = L.slice(0, 3);
      var com = PG.equipe ? PG.equipe.nivel(G, 'comunicacao') || PG.equipe.nivel(G, 'imprensa') : 0;
      L.forEach(function (x) {
        if (x.alvo === 'jogador') { var d = x.sent * w * 2 * (x.sent < 0 ? (1 - com * 0.12) : (1 + com * 0.08)); K().aplicaEf(G, p, { pop: Math.round(d), fama: Math.round(w * x.alcance / 2) }, true); }
        if (x.alvo === 'governo') c.aprovExtra = (c.aprovExtra || 0) + x.sent * w * 1.5;
      });
      G.virais = L.map(function (x) { return { t: G.t, txt: String(x.txt).slice(0, 140), alvo: x.alvo, sent: x.sent, alcance: x.alcance, peso: Math.round(w * 100) }; });
    }
    return { movimentos: movimentos, reuniao: reuniao, mes: mes, decidir: decidir, viral: viral, pesoRedes: pesoRedes };
  })();

  PG.vida = {
    mes: function (G) { PG.civil.viral(G); PG.partido.mes(G); PG.coalizao.mes(G); PG.diplo.mes(G); PG.equipe.mes(G); PG.legado.mes(G); PG.civil.mes(G); },
    decidir: function (G, d, k) { if (d.tipo === 'cupula') return PG.diplo.decidir(G, d, k); if (d.tipo === 'fake') return PG.civil.decidir(G, d, k); return null; }
  };
})();
