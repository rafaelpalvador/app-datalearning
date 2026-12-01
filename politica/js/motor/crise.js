/* Política fora do voto oficial e crises que duram meses.
   - CPIs: assinaturas, instalação, depoimentos, vazamentos e relatório final.
   - Greves setoriais: param parte da economia até alguém negociar, ceder ou reprimir.
   - Crises longas: pandemia, enchente, crise bancária e apagão, com decisões encadeadas mês a mês.
   - Bastidores ativos: levantar a ficha de um rival, chantagear, vazar para o veículo certo, soltar balão de ensaio.
   - Ministérios: leis precisam ser regulamentadas; ministros têm competência e podem ser fritados. */
PG.crise = (function () {
  var U = PG.util;
  function K() { return PG.carreira; }
  function noticia(G, c, txt, tipo, o) { PG.mundo.noticia(G, c.id, txt, tipo || 'governo', o); }

  // ===================== CPI =====================
  var TEMAS_CPI = [
    { id: 'obras', nome: 'contratos de obras públicas', curto: 'das Obras', alvo: 'infra' }, { id: 'estatal', nome: 'a gestão da maior estatal do país', curto: 'da Estatal', alvo: 'fazenda' },
    { id: 'saude', nome: 'compras emergenciais da saúde', curto: 'da Saúde', alvo: 'saude' }, { id: 'emendas', nome: 'o destino das emendas parlamentares', curto: 'das Emendas', alvo: 'governo' },
    { id: 'energia', nome: 'as tarifas e os apagões do setor elétrico', curto: 'do Setor Elétrico', alvo: 'infra' }, { id: 'bets', nome: 'as apostas on-line e a lavagem de dinheiro', curto: 'das Apostas', alvo: 'seguranca' },
    { id: 'seguranca', nome: 'o avanço do crime organizado', curto: 'do Crime Organizado', alvo: 'seguranca' }, { id: 'ongs', nome: 'repasses a ONGs', curto: 'das ONGs', alvo: 'social' }
  ];
  function nomeCPI(c) { return { br: 'CPI', us: 'comissão de investigação do Congresso', pt: 'comissão parlamentar de inquérito', fr: "commission d'enquête", de: 'Untersuchungsausschuss', es: 'comisión de investigación', it: "commissione d'inchiesta", uk: 'inquérito parlamentar', ar: 'comisión investigadora', mx: 'comisión de investigación' }[c.id] || 'comissão de inquérito'; }
  function abrirColeta(G, c, tema, autor) {
    c.cpis = c.cpis || [];
    if (c.cpis.some(function (x) { return x.tema === tema.id && !x.fim; })) return null;
    var nec = Math.ceil(c.def.camara.total / 3);
    var nc = nomeCPI(c), x = { id: U.uid('cpi'), tema: tema.id, nome: (nc === 'CPI' ? 'CPI ' : nc.charAt(0).toUpperCase() + nc.slice(1) + ' ') + (tema.curto || 'sobre ' + tema.nome), sobre: tema.nome, autor: autor, assin: 0, nec: nec, aberta: false, desde: G.t, sessoes: 0, desgaste: 0, membroJogador: autor === 'jogador' };
    c.cpis.push(x);
    return x;
  }
  function cpiMes(G, c) {
    c.cpis = (c.cpis || []).filter(function (x) { return !x.fim || G.t - x.fim < 12; });
    var opo = U.sum(c.partidos.filter(function (p) { return c.gov.coal.indexOf(p.id) < 0; }), function (p) { return p.cad; });
    // oposição NPC abre CPI quando o governo está fraco
    if (c.aprov < 40 && U.chance(0.04) && c.cpis.filter(function (x) { return !x.fim; }).length < 2) { var t = U.pick(TEMAS_CPI); var nx = abrirColeta(G, c, t, 'oposição'); if (nx) noticia(G, c, 'Oposição começa a coletar assinaturas para ' + nx.nome + ', sobre ' + t.nome + '.', 'leg'); }
    c.cpis.forEach(function (x) {
      if (x.fim) return;
      if (!x.aberta) {
        var ganho = opo * (0.18 + (45 - Math.min(45, c.aprov)) / 200) + (x.autor === 'jogador' ? G.jogador.prest * 0.6 : 0) + U.gauss() * 6;
        if (x.blindada) ganho *= 0.4;
        x.assin = Math.max(0, Math.round(x.assin + ganho));
        if (x.assin >= x.nec) { x.aberta = true; x.abriu = G.t; x.ate = G.t + U.rint(4, 6);
          var pj = G.jogador; if (pj.pais === c.id && !x.membroJogador && K().casaDoJogador(pj) && c.gov.coal.indexOf(pj.partido) < 0 && U.chance(0.6)) { x.membroJogador = true; noticia(G, c, pj.nome + ' é indicado(a) pela oposição para a ' + x.nome + '.', 'jogador'); } noticia(G, c, x.nome + ' é instalada com ' + x.assin + ' assinaturas. Governo tenta controlar a relatoria.', 'leg', { peso: 1 }); }
        else if (G.t - x.desde > 4) { x.fim = G.t; x.resultado = 'não instalada'; noticia(G, c, 'Sem assinaturas suficientes, ' + x.nome + ' não sai do papel.', 'leg', { semImprensa: true }); }
        return;
      }
      // sessões: depoimentos e vazamentos desgastam o governo
      turnoCPI(G, c, x);
      if (x.sigilo && G.t >= x.sigilo) { x.sigilo = null; if (U.chance(0.55)) { x.desgaste += 3.5; noticia(G, c, x.nome + ': quebra de sigilo revela transferências para empresas de fachada.', 'leg', { peso: 1 }); PG.sis.choque(G, c, -0.3, 'revelações da ' + x.nome); } else noticia(G, c, x.nome + ': quebra de sigilo não encontra nada relevante.', 'leg', { semImprensa: true }); }
      x.sessoes++;
      var d = (1.2 + U.rand() * 1.5) * (x.blindada ? 0.5 : 1) * (1 + (x.convocacoes || 0) * 0.25);
      x.desgaste += d; c.aprovExtra = (c.aprovExtra || 0) - d;
      if (U.chance(0.6)) noticia(G, c, U.pick([x.nome + ': ex-diretor(a) ' + U.nome(c.def.lang) + ' confirma pagamentos suspeitos em depoimento.', x.nome + ': documentos vazados mostram reuniões fora da agenda oficial.', x.nome + ': depoente fica em silêncio amparado por habeas corpus; sessão termina em bate-boca.', x.nome + ': quebra de sigilo bancário de ' + U.pick(PG.EV_TOKENS.empresas) + ' é aprovada.']), 'leg');
      if (G.t >= x.ate) {
        x.fim = G.t;
        var forte = x.desgaste > 8 && !x.blindada && !x.negociado;
        x.resultado = forte ? 'relatório pede indiciamento de ' + U.rint(4, 30) + ' pessoas' : 'termina sem conclusões ("acabou em pizza")';
        noticia(G, c, x.nome + ' encerra os trabalhos: ' + x.resultado + '.', 'leg', { peso: 1 });
        if (forte) { c.aprovExtra = (c.aprovExtra || 0) - 3; PG.sis.choque(G, c, -0.5, 'relatório final da ' + x.nome); }
        if (x.autor === 'jogador') K().aplicaEf(G, G.jogador, forte ? { prest: 5, fama: 5, partido: 4 } : { prest: -2 }, true);
      }
    });
  }
  function cpiAbrir(G, temaId) {
    var p = G.jogador, c = G.paises[p.pais], t = U.byId(TEMAS_CPI, temaId);
    if (!t) return { erro: 'Tema inválido.' };
    if ((p.capital || 0) < 8) return { erro: 'Capital político insuficiente (precisa de 8).' };
    var x = abrirColeta(G, c, t, 'jogador'); if (!x) return { erro: 'Já existe uma comissão sobre isso.' };
    p.capital -= 8; K().aplicaEf(G, p, { fama: 3 }, true);
    noticia(G, c, p.nome + ' começa a coletar assinaturas para ' + x.nome + '. Precisa de ' + x.nec + '.', 'jogador');
    return { msg: 'Coleta de assinaturas aberta. São necessárias ' + x.nec + '. O ritmo depende do tamanho da oposição e da popularidade do governo.' };
  }
  function cpiConvocar(G) {
    var p = G.jogador, c = G.paises[p.pais], x = (c.cpis || []).filter(function (y) { return y.aberta && !y.fim; })[0];
    if (!x) return { erro: 'Não há comissão de inquérito funcionando.' };
    x.convocacoes = (x.convocacoes || 0) + 1;
    var quem = U.pick(c.gov.ministros || [{ nome: U.nome(c.def.lang), area: 'governo' }]);
    K().aplicaEf(G, p, { fama: 4, partido: 2 }, true);
    noticia(G, c, p.nome + ' aprova a convocação do(a) ministro(a) ' + quem.nome + ' (' + (PG.AREAS[quem.area] || 'governo') + ') para depor na ' + x.nome + '.', 'jogador', { valencia: 0.5 });
    return { msg: 'Convocação aprovada. Depoimentos de ministros aumentam o desgaste do governo.' };
  }
  function cpiBlindar(G) {
    var p = G.jogador, c = G.paises[p.pais], x = (c.cpis || []).filter(function (y) { return !y.fim && !y.blindada && y.autor !== 'jogador'; })[0];
    if (!x) return { erro: 'Nenhuma comissão contra o governo para conter.' };
    if ((p.capital || 0) < 10) return { erro: 'Capital político insuficiente (precisa de 10).' };
    p.capital -= 10; x.blindada = true;
    if (U.chance(0.3)) { noticia(G, c, 'Reportagem revela operação do governo para esvaziar a ' + x.nome + ' com cargos e emendas.', 'jogador', { valencia: -1 }); K().aplicaEf(G, p, { rep: -3 }, true); }
    return { msg: x.aberta ? 'O governo assume a relatoria e a presidência: a comissão perde força.' : 'Deputados retiram assinaturas: a coleta trava.' };
  }

  // ===================== greves setoriais =====================
  var GREVES = {
    trab: { nome: 'Greve geral convocada pelas centrais sindicais', pib: 0.25, setor: 'indústria e comércio' },
    serv: { nome: 'Greve dos servidores públicos', pib: 0.08, setor: 'serviços públicos' },
    pobres: { nome: 'Bloqueios de estradas e ocupações nas periferias', pib: 0.06, setor: 'periferias' },
    agro: { nome: 'Tratoraço e bloqueio de estradas por produtores rurais', pib: 0.15, setor: 'agro e logística' },
    jovens: { nome: 'Greve estudantil e ocupação de universidades', pib: 0.02, setor: 'educação' },
    apos: { nome: 'Marchas de aposentados em todo o país', pib: 0.01, setor: 'previdência' },
    media: { nome: 'Panelaços e greve de caminhoneiros autônomos', pib: 0.3, setor: 'transporte de cargas' },
    empr: { nome: 'Locaute: empresários suspendem investimentos e fecham fábricas', pib: 0.2, setor: 'indústria' },
    relig: { nome: 'Grandes marchas de igrejas contra o governo', pib: 0, setor: 'ruas' },
    verdes: { nome: 'Bloqueios de ativistas climáticos', pib: 0.02, setor: 'transporte urbano' },
    merc: { nome: 'Fuga de capitais e greve de investimentos', pib: 0.15, setor: 'mercado financeiro' },
    seg: { nome: 'Motim e operação-padrão das polícias', pib: 0.05, setor: 'segurança pública' }
  };
  function greve(G, c, grupo) {
    var gv = GREVES[grupo]; if (!gv) return;
    c.greves = c.greves || [];
    if (c.greves.some(function (x) { return x.grupo === grupo && !x.fim; })) return;
    var x = { id: U.uid('gv'), grupo: grupo, nome: gv.nome, desde: G.t, intens: 1 };
    c.greves.push(x);
    noticia(G, c, gv.nome + ': ' + gv.setor + ' param em várias cidades.', 'governo', { peso: 1 });
    // quem decide é quem governa (ou o ministro da área)
    var p = G.jogador;
    if (p.pais === c.id && (K().ehChefeGoverno(p, c) || K().temTipo(p, 'ministro'))) decisao(G, { tipo: 'greve', ref: x.id, titulo: gv.nome, texto: 'O movimento atinge ' + gv.setor + ' e já custa ao PIB. Seus assessores pedem uma decisão: cada saída tem um preço.', opcoes: [
      { txt: 'Negociar uma mesa com os líderes do movimento (custo fiscal)', k: 'negociar' }, { txt: 'Ceder às principais reivindicações', k: 'ceder' }, { txt: 'Judicializar: pedir à Justiça que declare a greve abusiva', k: 'judicializar' }, { txt: 'Reprimir: cortar o ponto e usar a polícia', k: 'reprimir' }, { txt: 'Ignorar e esperar o movimento perder força', k: 'esperar' }] });
  }
  function resolverGreve(G, c, x, modo, peloJogador) {
    var g = U.byId(PG.GRUPOS, x.grupo), p = G.jogador, ef = '';
    var rad = c.blocos[x.grupo] ? c.blocos[x.grupo].rad : 30;
    if (modo === 'ceder' && rad > 60 && U.chance(0.5)) { x.intens *= 0.5; c.extra = c.extra || {}; c.extra.def = (c.extra.def || 0) + 0.1; ef = 'A ala moderada aceita, mas os radicais rejeitam o acordo e continuam parados.'; }
    else if (modo === 'judicializar') {
      var ct = c.corte, lean = ct ? ct.juizes.reduce(function (s, z) { return s + z.lean; }, 0) / Math.max(1, ct.juizes.length) : 0;
      var g0 = U.byId(PG.GRUPOS, x.grupo), contra = lean * ((g0.pos.e || 0) / 50) < 0 ? 0.65 : 0.4;
      if (U.chance(contra)) { x.fim = G.t; c.humor[x.grupo] = U.clamp(c.humor[x.grupo] - 8, 0, 100); c.blocos[x.grupo].rad = Math.min(100, rad + 10); ef = 'O tribunal declara a greve abusiva e manda voltar ao trabalho sob multa. O movimento recua, ressentido.'; }
      else { x.intens += 0.2; ef = 'O tribunal nega o pedido e o governo sai menor da disputa.'; c.aprovExtra = (c.aprovExtra || 0) - 1.5; }
    }
    else if (modo === 'ceder') { x.fim = G.t; c.humor[x.grupo] = U.clamp(c.humor[x.grupo] + 15, 0, 100); c.blocos[x.grupo].rad *= 0.6; c.extra = c.extra || {}; c.extra.def = (c.extra.def || 0) + 0.15; PG.sis.choque(G, c, -0.6, 'concessões para encerrar a greve'); ef = 'O movimento acaba, mas o acordo custa caro ao orçamento e o mercado reage mal.'; }
    else if (modo === 'negociar') { c.extra = c.extra || {}; c.extra.def = (c.extra.def || 0) + 0.05; if (U.chance(0.6 + (peloJogador ? (p.prest - 50) / 200 : 0) - rad / 150)) { x.fim = G.t; c.humor[x.grupo] = U.clamp(c.humor[x.grupo] + 7, 0, 100); c.blocos[x.grupo].rad *= 0.8; ef = 'Acordo fechado depois de rodadas tensas.'; } else { x.intens += 0.3; ef = 'As conversas fracassam e o movimento cresce.'; } }
    else if (modo === 'reprimir') {
      x.intens = Math.max(0, x.intens - 0.7); c.humor[x.grupo] = U.clamp(c.humor[x.grupo] - 12, 0, 100); c.blocos[x.grupo].rad = Math.min(100, c.blocos[x.grupo].rad + 22); if (x.intens < 0.5) x.fim = G.t;
      if (U.chance(0.3)) {
        c.aprovExtra = (c.aprovExtra || 0) - 4; PG.sis.choque(G, c, -0.6, 'violência na repressão a protestos');
        PG.mundo.todos(G).forEach(function (o) { if (o !== c && (o.def.ue || o.id === 'us')) o.rel[c.id] = U.clamp((o.rel[c.id] || 0) - 5, -100, 100); });
        ef = 'A ação termina com feridos e mortos. A ONU e governos europeus cobram investigação; o grupo se radicaliza.';
      } else { c.aprovExtra = (c.aprovExtra || 0) + 1; ef = 'A polícia desbloqueia rapidamente. Parte do país aprova; o grupo se radicaliza.'; }
    }
    else { x.intens += 0.15; ef = 'O governo espera; a paralisação continua.'; }
    if (x.fim) x.resultado = modo;
    noticia(G, c, (peloJogador ? p.nome : 'O governo') + (modo === 'ceder' ? ' cede' : modo === 'negociar' ? ' negocia' : modo === 'reprimir' ? ' endurece' : ' aguarda') + ' diante da ' + x.nome.toLowerCase() + '. ' + ef, peloJogador ? 'jogador' : 'governo');
    if (peloJogador) { var gr = {}; gr[x.grupo] = modo === 'ceder' ? 8 : modo === 'negociar' ? 4 : modo === 'reprimir' ? -10 : -3; if (modo === 'ceder') gr.merc = -4; K().aplicaEf(G, p, { grupos: gr }, true); }
    return ef;
  }
  function grevesMes(G, c) {
    (c.greves || []).forEach(function (x) {
      if (x.fim) return;
      var gv = GREVES[x.grupo];
      c.extra = c.extra || {}; c.extra.pib = (c.extra.pib || 0) - gv.pib * x.intens * 0.35;
      c.aprovExtra = (c.aprovExtra || 0) - 0.6 * x.intens;
      var p = G.jogador, decide = p.pais === c.id && (K().ehChefeGoverno(p, c) || K().temTipo(p, 'ministro'));
      if (!decide && G.t - x.desde >= U.rint(1, 3)) resolverGreve(G, c, x, U.pick(['negociar', 'negociar', 'ceder', 'judicializar', 'reprimir', 'esperar']), false);
      else if (G.t - x.desde > 4) { x.fim = G.t; x.resultado = 'esvaziou'; noticia(G, c, x.nome + ' perde força e termina sem acordo.', 'governo', { semImprensa: true }); }
    });
    c.greves = (c.greves || []).filter(function (x) { return !x.fim || G.t - x.fim < 12; });
  }

  // ===================== crises longas =====================
  var CRISES = {
    pandemia: { nome: 'Nova pandemia', etapas: [
      { titulo: 'Vírus desconhecido chega ao país', texto: 'Os primeiros casos de um vírus respiratório aparecem em {cidade}. A OMS fala em emergência internacional. Fechar agora parece exagero; esperar pode custar milhares de vidas.', opcoes: [
        { txt: 'Fechar fronteiras e escolas já', ef: { aprov: -2, pib: -0.6, mortes: -2 } }, { txt: 'Campanha de máscaras e testagem em massa', ef: { aprov: 1, def: 0.3, mortes: -1 } }, { txt: 'Minimizar: "é só uma gripe forte"', ef: { aprov: 2, mortes: 3 } }] },
      { titulo: 'Hospitais lotados', texto: 'UTIs chegam a 95% de ocupação. Governadores pedem dinheiro; o mercado pede responsabilidade fiscal.', opcoes: [
        { txt: 'Auxílio emergencial e hospitais de campanha', ef: { aprov: 5, def: 1.5, pib: 0.4, mortes: -2, mercado: -2 } }, { txt: 'Lockdown nacional de 30 dias', ef: { aprov: -3, pib: -1.2, mortes: -3 } }, { txt: 'Manter tudo aberto e proteger a economia', ef: { pib: 0.3, mortes: 4, aprov: -2 } }] },
      { titulo: 'A vacina', texto: 'Laboratórios anunciam vacinas. Há poucas doses no mundo e todos os países disputam contratos.', opcoes: [
        { txt: 'Comprar de todos os fornecedores, a qualquer preço', ef: { def: 0.6, aprov: 4, mortes: -3 } }, { txt: 'Apostar na produção nacional', ef: { def: 0.3, aprov: 1, mortes: -1 } }, { txt: 'Esperar preço melhor', ef: { mortes: 3, aprov: -4 } }] },
      { titulo: 'A conta da pandemia', texto: 'O pior passou. Agora vem a pergunta: quem paga a dívida e quem responde pelas mortes?', opcoes: [
        { txt: 'Ajuste fiscal para pagar a conta', ef: { mercado: 4, aprov: -3, def: -0.8 } }, { txt: 'Programa de retomada com obras', ef: { pib: 0.5, def: 0.6, aprov: 2 } }, { txt: 'Comissão independente sobre a resposta à pandemia', ef: { aprov: 1, rep: 3 } }] }
    ] },
    enchente: { nome: 'Enchente histórica', etapas: [
      { titulo: 'Cidades debaixo d\'água', texto: 'Chuvas sem precedentes alagam {cidade} e a região. Centenas de milhares estão desalojados e há desaparecidos.', opcoes: [
        { txt: 'Decretar calamidade e mandar as Forças Armadas', ef: { aprov: 4, def: 0.3 } }, { txt: 'Deixar a coordenação com o governo local', ef: { aprov: -3 } }, { txt: 'Visitar a área e anunciar ajuda depois', ef: { aprov: 1 } }] },
      { titulo: 'Reconstrução', texto: 'A água baixou. Prefeitos pedem dinheiro para reconstruir; cientistas pedem para não reconstruir nas mesmas áreas de risco.', opcoes: [
        { txt: 'Fundo de reconstrução com regras climáticas', ef: { def: 0.4, aprov: 2, grupos: { verdes: 5 } } }, { txt: 'Reconstruir rápido onde era', ef: { def: 0.3, aprov: 3, grupos: { verdes: -4 } } }, { txt: 'Crédito barato para empresas atingidas', ef: { pib: 0.2, def: 0.2, grupos: { empr: 4 } } }] }
    ] },
    banco: { nome: 'Crise bancária', etapas: [
      { titulo: 'Corrida a um grande banco', texto: 'Boatos sobre o {empresa_banco} viram fila na porta das agências. As ações despencam 40% em dois dias.', opcoes: [
        { txt: 'Garantir todos os depósitos', ef: { mercado: 5, def: 0.6, aprov: -1 } }, { txt: 'Deixar quebrar: "não vamos salvar banqueiro"', ef: { mercado: -8, pib: -0.8, aprov: 2 } }, { txt: 'Venda forçada para outro banco', ef: { mercado: 2, pib: -0.2 } }] },
      { titulo: 'Contágio', texto: 'Outros bancos menores sofrem saques. O crédito seca para as empresas.', opcoes: [
        { txt: 'Programa de liquidez com o banco central', ef: { mercado: 4, inf: 0.3 } }, { txt: 'Nacionalizar temporariamente os bancos em risco', ef: { mercado: -3, def: 0.8, grupos: { merc: -6 } } }, { txt: 'Esperar o mercado se acalmar', ef: { pib: -0.6, mercado: -3 } }] },
      { titulo: 'A conta da crise', texto: 'A poeira baixou. O Parlamento quer saber quem paga e quem vai preso.', opcoes: [
        { txt: 'Taxar os lucros dos bancos', ef: { def: -0.3, grupos: { merc: -6, pobres: 3 }, aprov: 3 } }, { txt: 'Nova regulação bancária mais dura', ef: { mercado: -1, aprov: 2 } }, { txt: 'Virar a página e focar no crescimento', ef: { mercado: 2, aprov: -1 } }] }
    ] },
    apagao: { nome: 'Crise de energia', etapas: [
      { titulo: 'Reservatórios no limite', texto: 'Seca severa e falta de investimento deixam o sistema elétrico à beira do racionamento.', opcoes: [
        { txt: 'Racionamento de 20% já', ef: { pib: -0.5, aprov: -4 } }, { txt: 'Ligar todas as termelétricas, custe o que custar', ef: { inf: 0.6, def: 0.2, grupos: { verdes: -5 } } }, { txt: 'Campanha de economia voluntária', ef: { aprov: 1, pib: -0.1 } }] },
      { titulo: 'O apagão', texto: 'Um blecaute deixa metade do país no escuro por uma noite. A conta de luz vai subir.', opcoes: [
        { txt: 'Subsidiar a conta de luz', ef: { def: 0.5, aprov: 2, mercado: -2 } }, { txt: 'Leilão emergencial de renováveis', ef: { pib: 0.2, grupos: { verdes: 4, empr: 3 } } }, { txt: 'Culpar as concessionárias e multá-las', ef: { aprov: 2, mercado: -2 } }] }
    ] }
  };
  function crisesMes(G, c) {
    c.crises = (c.crises || []).filter(function (x) { return !x.fim || G.t - x.fim < 24; });
    var ativa = c.crises.filter(function (x) { return !x.fim; })[0];
    if (!ativa && U.chance(c.id === G.jogador.pais ? 0.012 : 0.004)) {
      var tipo = U.pick(Object.keys(CRISES));
      ativa = { id: U.uid('cr'), tipo: tipo, nome: CRISES[tipo].nome, etapa: 0, prox: G.t, desde: G.t, mortes: 0, decisoes: [] };
      c.crises.push(ativa);
      noticia(G, c, 'Começa ' + ativa.nome.toLowerCase() + ' em ' + c.def.nome + '.', 'crise', { peso: 1 });
    }
    if (!ativa || ativa.prox > G.t || ativa.pendente) return;
    var et = CRISES[ativa.tipo].etapas[ativa.etapa];
    if (!et) { encerraCrise(G, c, ativa); return; }
    var p = G.jogador, cid = U.pick(PG.EV_TOKENS.cidades[c.id] || ['a capital']);
    var texto = et.texto.replace('{cidade}', cid).replace('{empresa_banco}', U.pick(['Banco Meridional', 'Banco Atlântico', 'Banco Horizonte', 'Banco Cruzeiro']));
    if (p.pais === c.id && K().ehChefeGoverno(p, c)) {
      ativa.pendente = true;
      decisao(G, { tipo: 'crise', ref: ativa.id, titulo: ativa.nome + ' · ' + et.titulo, texto: texto, opcoes: et.opcoes.map(function (o, i) { return { txt: o.txt, k: i }; }), etapa: ativa.etapa + 1, total: CRISES[ativa.tipo].etapas.length });
    } else {
      // o governo NPC decide; o jogador pode se posicionar
      var i = U.rint(0, et.opcoes.length - 1);
      aplicaEtapa(G, c, ativa, i, false);
      if (p.pais === c.id) decisao(G, { tipo: 'posicao', ref: ativa.id, titulo: ativa.nome + ': ' + et.titulo, texto: texto + ' O governo decidiu: ' + et.opcoes[i].txt.toLowerCase() + '. Como você se posiciona?', opcoes: [{ txt: 'Apoiar a decisão do governo', k: 'apoiar' }, { txt: 'Criticar duramente', k: 'criticar' }, { txt: 'Propor uma alternativa', k: 'alternativa' }] });
    }
  }
  function aplicaEtapa(G, c, a, i, peloJogador) {
    var et = CRISES[a.tipo].etapas[a.etapa], o = et.opcoes[i], ef = o.ef, p = G.jogador;
    c.extra = c.extra || {};
    if (ef.pib) c.extra.pib = (c.extra.pib || 0) + ef.pib;
    if (ef.def) c.extra.def = (c.extra.def || 0) + ef.def;
    if (ef.inf) c.extra.inf = (c.extra.inf || 0) + ef.inf;
    if (ef.aprov) c.aprovExtra = (c.aprovExtra || 0) + ef.aprov;
    if (ef.mercado) PG.sis.choque(G, c, ef.mercado / 3, a.nome.toLowerCase() + ': ' + o.txt.toLowerCase());
    if (ef.grupos) for (var g in ef.grupos) c.humor[g] = U.clamp((c.humor[g] || 50) + ef.grupos[g], 0, 100);
    if (ef.mortes) a.mortes += ef.mortes;
    if (peloJogador) { if (ef.rep) K().aplicaEf(G, p, { rep: ef.rep }, true); if (ef.grupos) K().aplicaEf(G, p, { grupos: ef.grupos }, true); }
    a.decisoes.push({ etapa: a.etapa, txt: o.txt, jogador: !!peloJogador });
    noticia(G, c, a.nome + ': ' + (peloJogador ? p.nome : 'o governo') + ' decide — ' + o.txt.toLowerCase() + '.', peloJogador ? 'jogador' : 'governo', { peso: 1 });
    a.etapa++; a.prox = G.t + U.rint(1, 2); a.pendente = false;
    if (a.etapa >= CRISES[a.tipo].etapas.length) encerraCrise(G, c, a);
  }
  function encerraCrise(G, c, a) {
    a.fim = G.t;
    var nota = U.clamp(50 - a.mortes * 6 + (c.aprov - 40) * 0.5, 0, 100);
    a.avaliacao = nota > 60 ? 'bem avaliada' : nota > 35 ? 'avaliação dividida' : 'mal avaliada';
    noticia(G, c, 'Balanço da ' + a.nome.toLowerCase() + ': gestão ' + a.avaliacao + ' pelas pesquisas.' + (nota < 35 && U.chance(0.6) ? ' A oposição já fala em CPI.' : ''), 'governo', { peso: 1 });
    if (nota < 35 && U.chance(0.6)) abrirColeta(G, c, { id: 'crise_' + a.tipo, nome: 'a resposta do governo à ' + a.nome.toLowerCase(), curto: 'da ' + a.nome }, 'oposição');
  }

  // ===================== decisões na mesa do jogador =====================
  function decisao(G, d) { d.id = U.uid('dc'); d.t = G.t; G.decisoes = (G.decisoes || []).filter(function (x) { return !x.feita && G.t - x.t < 3; }); G.decisoes.unshift(d); }
  // ===================== presidente do banco central =====================
  // perfis: técnico (ancora expectativas), aliado (juros mais baixos, inflação mais alta), heterodoxo (crescimento já, risco de desancorar)
  var PERFIS_BC = {
    tecnico: { d: 'Ancora expectativas: inflação converge à meta; juros caem devagar.', txt: 'Um(a) técnico(a) de carreira respeitado(a) pelo mercado', conf: 4, inf: 0, juros: 0, ancora: 1.4, humor: { merc: 6, empr: 2, trab: -2 } },
    aliado: { d: 'Juros um pouco mais baixos; o mercado desconfia e a inflação sobe um pouco.', txt: 'Um(a) economista próximo(a) do governo', conf: -3, inf: 0.3, juros: -0.6, ancora: 0.8, humor: { merc: -4, trab: 2 } },
    heterodoxo: { d: 'Juros bem mais baixos já; risco real de desancorar inflação e câmbio. Pode cair na sabatina.', txt: 'Um(a) heterodoxo(a) que promete juros baixos e crescimento', conf: -7, inf: 0.55, juros: -1.1, ancora: 0.5, humor: { merc: -9, trab: 4, pobres: 2 } },
    reconduzir: { d: 'Continuidade: sinal de estabilidade, sem surpresas.', txt: 'Reconduzir o(a) atual presidente', conf: 2, inf: 0, juros: 0, ancora: 1.1, humor: { merc: 3 } }
  };
  function indicacaoBC(G, c, atual) {
    var p = G.jogador;
    if (p.pais !== c.id || !K().ehChefeGoverno(p, c)) {
      // governo NPC escolhe conforme a ideologia do chefe
      var ch = U.byId(c.politicos || [], c.gov.chefe), e = ch && ch.pos ? ch.pos.e : 0;
      c.bcPerfil = e > 20 ? 'tecnico' : e < -40 && U.chance(0.5) ? 'heterodoxo' : e < -15 ? 'aliado' : 'tecnico';
      return false;
    }
    if ((G.decisoes || []).some(function (d) { return d.tipo === 'bc' && !d.feita; })) return true;
    atual.ate = G.t + 2; // o(a) atual fica interinamente até a decisão
    decisao(G, { tipo: 'bc', ref: c.id, titulo: 'Novo presidente do ' + c.def.bc, texto: 'O mandato de ' + atual.nome + ' termina. A escolha mexe com juros, câmbio e a credibilidade do seu governo por anos.' + (c.bcAutonomo ? ' O nome passa por sabatina e terá mandato fixo.' : ' Sem autonomia formal, o mercado lê a indicação como sinal de quanto você vai interferir.'),
      opcoes: Object.keys(PERFIS_BC).map(function (k) { return { txt: PERFIS_BC[k].txt, d: PERFIS_BC[k].d, k: k }; }) });
    return true;
  }
  function escolheBC(G, c, k) {
    var msg = '', pf = PERFIS_BC[k] || PERFIS_BC.tecnico, p = G.jogador, nome = k === 'reconduzir' && c.bcChefe ? c.bcChefe.nome : U.nome(c.def.lang);
    if (k === 'heterodoxo' && c.bcAutonomo && U.chance(0.35)) { msg = 'O Senado rejeita o nome na sabatina. Você é obrigado(a) a indicar um(a) técnico(a).'; k = 'tecnico'; pf = PERFIS_BC.tecnico; nome = U.nome(c.def.lang); }
    c.bcPerfil = k === 'reconduzir' ? (c.bcPerfil || 'tecnico') : k;
    c.bcChefe = { nome: nome, nasc: U.ano(G.t) - U.rint(48, 66), ate: G.t + 48, indicado: true };
    c.confExtra = (c.confExtra || 0) + pf.conf;
    for (var g in pf.humor) c.humor[g] = U.clamp((c.humor[g] || 50) + pf.humor[g], 0, 100);
    PG.sis.choque(G, c, pf.conf / 4, 'indicação para o ' + c.def.bc);
    if (pf.conf < 0) p.cred = Math.max(0, (p.cred || 60) - 4);
    if (PG.meta) PG.meta.marco(G, 'indicou ' + nome + ' (' + (k === 'reconduzir' ? 'reconduzido' : k) + ') para o ' + c.def.bc);
    PG.mundo.noticia(G, c.id, p.nome + ' indica ' + nome + ' para a presidência do ' + c.def.bc + '. ' + (pf.conf >= 2 ? 'Mercado comemora; juros futuros caem.' : 'Dólar sobe e juros futuros disparam com o temor de interferência.'), 'jogador', { valencia: pf.conf >= 2 ? 0.6 : -0.6 });
    return (msg ? msg + ' ' : '') + nome + ' assume o ' + c.def.bc + '. ' + (pf.conf >= 2 ? 'Expectativas ancoradas: a inflação tende a convergir para a meta.' : 'Juros podem cair mais rápido, mas a inflação pode desancorar.');
  }
  function perfilBC(c) { return PERFIS_BC[c.bcPerfil] || null; }

  // ===================== CPI: turnos táticos do mês =====================
  var TATICAS_CPI = {
    ataque: [
      { k: 'explosivo', txt: 'Convocar um depoente explosivo', d: 'Um ex-assessor promete "contar tudo". Pode ser a bomba da comissão ou um fiasco ao vivo.' },
      { k: 'sigilo', txt: 'Quebrar sigilos bancário e telefônico', d: 'Precisa de maioria na comissão. Os papéis demoram, mas não mentem.' },
      { k: 'vazar', txt: 'Vazar trechos à imprensa', d: 'Rende manchete e notoriedade; se descobrirem a origem, quem se queima é você.' },
      { k: 'negociar', txt: 'Negociar o relatório com o governo', d: 'Troca o tom do relatório final por cargos e apoio a projetos seus. Desgaste cai.' }
    ],
    defesa: [
      { k: 'troca', txt: 'Trocar membros da comissão por aliados', d: 'Líderes da base substituem os rebeldes. Custa capital e pode virar manchete.' },
      { k: 'contra', txt: 'Levar um contradepoente', d: 'Um técnico desmonta a acusação ponto a ponto. Funciona se o governo tiver razão.' },
      { k: 'stf', txt: 'Pedir à Justiça para barrar quebras de sigilo', d: 'Liminares travam a comissão; a oposição diz que o governo tem o que esconder.' },
      { k: 'ignorar', txt: 'Ignorar e governar', d: 'Não alimentar o assunto. Se a comissão estiver fraca, morre sozinha.' }
    ]
  };
  function lado(G, c, x) {
    var p = G.jogador; if (p.pais !== c.id) return null;
    if (x.membroJogador) return 'ataque';
    if (x.autor !== 'jogador' && (K().ehChefeGoverno(p, c) || K().temTipo(p, 'ministro'))) return 'defesa';
    return null;
  }
  function turnoCPI(G, c, x) {
    var l = lado(G, c, x); if (!l || (G.decisoes || []).some(function (d) { return d.tipo === 'cpi' && d.ref === x.id && !d.feita; })) return;
    var ses = x.sessoes + 1;
    decisao(G, { tipo: 'cpi', ref: x.id, titulo: x.nome + ' · sessão ' + ses, texto: (l === 'ataque' ? 'Você é da comissão. Desgaste acumulado do governo: ' + Math.round(x.desgaste) + '. Qual é a jogada deste mês?' : 'A comissão aperta o governo (desgaste ' + Math.round(x.desgaste) + '). Como você reage?'),
      opcoes: TATICAS_CPI[l].map(function (o) { return { txt: o.txt, k: o.k, d: o.d }; }) });
  }
  function jogadaCPI(G, c, x, k) {
    var p = G.jogador, gov = c.aprov, m;
    switch (k) {
      case 'explosivo':
        if (U.chance(0.55 + (45 - Math.min(45, gov)) / 100)) { x.desgaste += 4; c.aprovExtra = (c.aprovExtra || 0) - 3; K().aplicaEf(G, p, { fama: 6, prest: 2 }, true); noticia(G, c, x.nome + ': depoente detalha esquema e cita nomes; sessão vira o assunto do país.', 'jogador', { valencia: 0.8 }); return 'A bomba explode: o depoimento domina o noticiário e o governo sangra.'; }
        K().aplicaEf(G, p, { prest: -3, fama: 2 }, true); noticia(G, c, x.nome + ': depoente convocado por ' + p.nome + ' se contradiz e vira piada nas redes.', 'jogador', { valencia: -0.8 }); return 'Fiasco ao vivo: o depoente se contradiz e o governo comemora.';
      case 'sigilo':
        x.sigilo = G.t + U.rint(1, 3); x.desgaste += 1; p.capital = Math.max(0, (p.capital || 0) - 4); return 'Quebra aprovada. Os papéis chegam nos próximos meses; pode haver surpresas.';
      case 'vazar':
        x.desgaste += 2; K().aplicaEf(G, p, { fama: 4 }, true);
        if (U.chance(0.25)) { K().aplicaEf(G, p, { rep: -4, prest: -2 }, true); noticia(G, c, 'Presidente da ' + x.nome + ' acusa ' + p.nome + ' de vazar documentos sigilosos.', 'jogador', { valencia: -1 }); return 'O vazamento rende manchete, mas a origem foi descoberta.'; }
        noticia(G, c, 'Documentos da ' + x.nome + ' obtidos pela imprensa mostram reuniões fora da agenda oficial.', 'leg'); return 'A manchete sai no dia seguinte. Ninguém sabe de onde veio.';
      case 'negociar':
        x.desgaste *= 0.6; x.negociado = true; p.capital = (p.capital || 0) + 10; K().aplicaEf(G, p, { partido: -3, prest: -1 }, true);
        if (U.chance(0.3)) noticia(G, c, 'Bastidores: relatório da ' + x.nome + ' foi suavizado em troca de cargos, dizem membros da comissão.', 'jogador', { valencia: -0.8 });
        return 'Acordo fechado: o relatório será brando. Você ganha capital político, mas parte da oposição não perdoa.';
      case 'troca':
        if ((p.capital || 0) < 8) return 'Sem capital político suficiente para trocar membros.';
        p.capital -= 8; x.desgaste *= 0.7; x.blindada = true; if (U.chance(0.3)) { noticia(G, c, 'Governo troca membros da ' + x.nome + ' para controlar o relatório.', 'governo', { valencia: -0.6 }); c.aprovExtra = (c.aprovExtra || 0) - 1; }
        return 'A base assume as cadeiras: a comissão perde o ímpeto.';
      case 'contra':
        if (U.chance(0.35 + (c.aprov - 35) / 100)) { x.desgaste = Math.max(0, x.desgaste - 3); c.aprovExtra = (c.aprovExtra || 0) + 1; return 'O contradepoente desmonta a acusação. A oposição perde o discurso.'; }
        x.desgaste += 1; return 'O contradepoente se enrola e o tiro sai pela culatra.';
      case 'stf':
        x.desgaste = Math.max(0, x.desgaste - 1.5); x.sigilo = null; c.aprovExtra = (c.aprovExtra || 0) - 1; noticia(G, c, 'Liminar suspende quebras de sigilo da ' + x.nome + ' a pedido do governo.', 'governo'); return 'A Justiça trava as quebras de sigilo. A oposição diz que o governo tem o que esconder.';
      default:
        if (x.desgaste > 6) { c.aprovExtra = (c.aprovExtra || 0) - 1.5; return 'O silêncio é lido como culpa: a comissão continua pautando o noticiário.'; }
        return 'Sem combustível, a comissão perde espaço no noticiário.';
    }
  }

  function decidir(G, id, k) {
    var d = (G.decisoes || []).filter(function (x) { return x.id === id; })[0];
    if (!d || d.feita) return { erro: 'Decisão indisponível.' };
    var p = G.jogador, c = G.paises[p.pais], msg = '';
    if (d.tipo === 'greve') { var x = (c.greves || []).filter(function (y) { return y.id === d.ref; })[0]; if (!x || x.fim) msg = 'A greve já terminou.'; else msg = resolverGreve(G, c, x, k, true); }
    else if (d.tipo === 'crise') { var a = (c.crises || []).filter(function (y) { return y.id === d.ref; })[0]; if (a) { aplicaEtapa(G, c, a, +k, true); msg = 'Decisão tomada. O impacto aparece nos próximos meses.'; } }
    else if (d.tipo === 'clima') {
      c.extra = c.extra || {};
      if (k === 'auxilio') { c.extra.def = (c.extra.def || 0) + 0.25; c.humor.agro = U.clamp((c.humor.agro || 50) + 6, 0, 100); c.humor.pobres = U.clamp((c.humor.pobres || 50) + 3, 0, 100); c.aprovExtra = (c.aprovExtra || 0) + 2; msg = 'O auxílio chega rápido; o custo vai para a conta do déficit.'; }
      else if (k === 'adaptacao') { c.extra.def = (c.extra.def || 0) + 0.12; c.extra.pib = (c.extra.pib || 0) + 0.1; c.humor.verdes = U.clamp((c.humor.verdes || 50) + 5, 0, 100); msg = 'O plano demora a aparecer, mas reduz o estrago das próximas secas e enchentes.'; }
      else { c.aprovExtra = (c.aprovExtra || 0) - 3; msg = 'Prefeitos e governadores reclamam de abandono.'; }
    }
    else if (d.tipo === 'bc') msg = escolheBC(G, c, k);
    else if (d.tipo === 'cpi') { var cx = (c.cpis || []).filter(function (y) { return y.id === d.ref; })[0]; msg = cx && !cx.fim ? jogadaCPI(G, c, cx, k) : 'A comissão já encerrou os trabalhos.'; }
    else if (d.tipo === 'posicao') {
      var ef = k === 'apoiar' ? (c.gov.coal.indexOf(p.partido) >= 0 ? { partido: 3, pop: 1 } : { partido: -4, rep: 1 }) : k === 'criticar' ? (c.aprov < 45 ? { pop: 2, fama: 3 } : { pop: -1, fama: 3 }) : { prest: 2, fama: 1 };
      msg = K().aplicaEf(G, p, ef);
      PG.mundo.noticia(G, c.id, p.nome + (k === 'apoiar' ? ' apoia a decisão do governo' : k === 'criticar' ? ' critica duramente o governo' : ' apresenta uma alternativa') + ' sobre a ' + d.titulo.split(':')[0].toLowerCase() + '.', 'jogador');
    }
    else { var mv = PG.geo ? PG.geo.decidir(G, d, k) : null; if (mv == null && PG.vida) mv = PG.vida.decidir(G, d, k); if (mv != null) msg = mv; }
    d.feita = true; d.escolha = (d.opcoes.filter(function (o) { return String(o.k) === String(k); })[0] || {}).txt; d.resultado = msg;
    return { msg: msg };
  }

  // ===================== bastidores ativos =====================
  var PODRES = ['funcionários fantasmas no gabinete', 'contratos da família com a prefeitura', 'jantares pagos por lobistas', 'um imóvel declarado por um terço do valor', 'viagens oficiais para fins pessoais', 'doações não declaradas na campanha'];
  function levantarFicha(G, npcId) {
    var p = G.jogador, c = G.paises[p.pais], n = U.byId(c.politicos || [], npcId);
    if (!n) return { erro: 'Político não encontrado.' };
    if (p.fundos < 30) return { erro: 'Precisa de 30 mil para pagar a investigação particular.' };
    p.fundos -= 30; p.dossies = p.dossies || {};
    if (U.chance(0.12)) { K().aplicaEf(G, p, { rep: -5 }, true); n.rancor = Math.min(100, (n.rancor || 0) + 40); n.rel -= 25; PG.mundo.noticia(G, c.id, n.nome + ' denuncia que está sendo investigado(a) a mando de ' + p.nome + '.', 'jogador', { valencia: -1.2 }); return { msg: 'Fomos descobertos. ' + n.nome + ' foi à imprensa.' }; }
    PG.sis.completaNpc(n);
    if (n.real || n.escrupulos > 0.7 || U.chance(0.35)) return { msg: 'A investigação não encontrou nada que se sustente contra ' + n.nome + '.' };
    var d = { podre: U.pick(PODRES), grav: U.clamp(1 - n.escrupulos + U.rand() * 0.3, 0.2, 1), t: G.t };
    p.dossies[n.id] = d;
    return { msg: 'Dossiê pronto: ' + n.nome + ' tem ' + d.podre + '. Use com cuidado.' };
  }
  function chantagear(G, npcId) {
    var p = G.jogador, c = G.paises[p.pais], n = U.byId(c.politicos || [], npcId), d = p.dossies && p.dossies[npcId];
    if (!n || !d) return { erro: 'Você não tem nada contra essa pessoa.' };
    if (PG.meta) PG.meta.marco(G, 'pressionou ' + n.nome + ' com um dossiê');
    n.coagido = G.t; n.rel = Math.max(n.rel, 20); n.rancor = Math.min(100, (n.rancor || 0) + 50); n.deve = (n.deve || 0) + 3;
    p.provas = p.provas || []; p.provas.push({ tipo: 'chantagem', t: G.t }); p.risco = Math.min(1, (p.risco || 0) + 0.08);
    delete p.dossies[npcId];
    return { msg: n.nome + ' entende o recado e passa a votar com você. Mas agora tem um inimigo silencioso, e a chantagem deixou rastro.' };
  }
  // vazar: o veículo escolhido muda o efeito
  function vazar(G, npcId, veiculo) {
    var p = G.jogador, c = G.paises[p.pais], n = U.byId(c.politicos || [], npcId), d = p.dossies && p.dossies[npcId];
    if (!n || !d) return { erro: 'Você não tem material contra essa pessoa.' };
    var J = PG.imprensa.jornaisPais(c.id), nac = J.nacional || [];
    var j = veiculo === 'tabloide' ? (nac.filter(function (x) { return x.tipo === 'popular'; })[0] || nac[0]) : veiculo === 'economico' ? (nac.filter(function (x) { return x.tipo === 'economico'; })[0] || nac[0]) : (nac.filter(function (x) { return x.tipo !== 'popular' && x.tipo !== 'economico'; })[0] || nac[0]);
    delete p.dossies[npcId];
    n.investigado = true; n.rel -= 10;
    var txt = (j ? j.nome : 'Jornal') + ' revela: ' + n.nome + ' (' + PG.bast.sigla(c, n.partido) + ') tem ' + d.podre + '.';
    if (veiculo === 'tabloide') { PG.mundo.noticia(G, c.id, txt + ' O caso explode nas redes.', 'npc', { peso: 1 }); n.influencia = Math.max(1, Math.round(n.influencia * 0.7)); }
    else if (veiculo === 'economico') { PG.mundo.noticia(G, c.id, txt + ' Investidores temem o impacto na votação das reformas.', 'npc', { peso: 1 }); PG.sis.choque(G, c, -0.8, 'vazamento contra ' + n.nome); if (c.gov.coal.indexOf(n.partido) >= 0) c.aprovExtra = (c.aprovExtra || 0) - 1.5; }
    else if (veiculo === 'tv') {
      var tv = (PG.corrida && PG.corrida.TV && PG.corrida.TV[c.id] || []).slice(-1)[0];
      PG.mundo.noticia(G, c.id, 'O telejornal da noite' + (tv ? ' da ' + tv : '') + ' abre a edição: ' + n.nome + ' (' + PG.bast.sigla(c, n.partido) + ') tem ' + d.podre + '.', 'npc', { peso: 1 });
      var nas = (c.projetos || []).filter(function (b) { return b.estado === 'tramitando' && b.proxVotacao - G.t <= 1; });
      nas.forEach(function (b) { b.apoios[n.partido] = (b.apoios[n.partido] || 0) - 0.12 * (PG.leg.alinhamento(PG.leg.polDe(b).pos, n.pos, b.revogar) > 0 ? 1 : -1); });
      n.influencia = Math.max(1, Math.round(n.influencia * 0.75));
    }
    else if (veiculo === 'redes') {
      if (U.chance(0.35)) { PG.mundo.noticia(G, c.id, 'Vídeo contra ' + n.nome + ' viraliza, mas checadores apontam montagem e o caso perde força.', 'npc'); delete p.dossies[npcId]; return { msg: 'O material circulou, mas foi desacreditado como fake. ' + n.nome + ' sai como vítima.' }; }
      G.viralExtra = { t: G.t, txt: 'Perfis anônimos espalham: ' + n.nome + ' tem ' + d.podre, alvo: 'npc', sent: -1, alcance: U.rint(6, 14) };
      n.influencia = Math.max(1, Math.round(n.influencia * 0.85)); n.rel -= 5;
      PG.mundo.noticia(G, c.id, 'Caso contra ' + n.nome + ' explode nas redes sem autoria conhecida.', 'npc');
      return { msg: 'O material viraliza de perfis anônimos. Ninguém liga a você, por enquanto.' };
    }
    else { PG.mundo.noticia(G, c.id, txt + ' O Ministério Público abre apuração.', 'npc', { peso: 1 }); n.influencia = Math.max(1, Math.round(n.influencia * 0.8)); }
    if (U.chance(0.2)) { K().aplicaEf(G, p, { rep: -4 }, true); PG.mundo.noticia(G, c.id, 'Bastidores: aliados de ' + n.nome + ' apontam ' + p.nome + ' como fonte do vazamento.', 'jogador', { valencia: -0.8 }); n.rancor = Math.min(100, (n.rancor || 0) + 40); }
    return { msg: veiculo === 'tv' ? 'A reportagem abre o telejornal da noite. A bancada dele(a) sente o golpe na votação.' : 'Matéria publicada no ' + (j ? j.nome : 'jornal') + '.' };
  }
  // balão de ensaio: testa uma medida antes de assumir
  function balao(G, polId) {
    var p = G.jogador, c = G.paises[p.pais], pol = PG.eco.POL[polId];
    if (!pol) return { erro: 'Política desconhecida.' };
    var rev = !!c.leis[polId], ap = PG.eco.apoioPublico(pol, rev) + U.gauss() * 4;
    var reac = PG.GRUPOS.map(function (g) { return { g: g, r: PG.eco.reacaoGrupo(pol, g, rev) }; }).sort(function (a, b) { return Math.abs(b.r) - Math.abs(a.r); }).slice(0, 4);
    var gm = (pol.gr && pol.gr.merc || 0) * (rev ? -1 : 1);
    PG.sis.choque(G, c, gm / 20, 'boato: "' + (rev ? 'revogar ' : '') + pol.nome.toLowerCase() + '"');
    PG.mundo.noticia(G, c.id, 'Nos bastidores, fala-se em ' + (rev ? 'revogar ' : '') + '"' + pol.nome.toLowerCase() + '". Ninguém assume a autoria.', 'governo', { semImprensa: true });
    p.baloes = p.baloes || []; p.baloes.unshift({ t: G.t, pol: polId, rev: rev, ap: Math.round(ap), reac: reac.map(function (x) { return [x.g.nome, Math.round(x.r)]; }), merc: Math.round(gm) });
    if (p.baloes.length > 6) p.baloes.length = 6;
    return { msg: 'Reação ao balão de ensaio: ' + Math.round(ap) + '% a favor. ' + reac.map(function (x) { return x.g.nome + ' ' + (x.r > 0 ? 'gosta' : 'detesta'); }).join(', ') + '. Mercado: ' + (gm > 2 ? 'animado' : gm < -2 ? 'nervoso' : 'indiferente') + '.' };
  }

  // ===================== ministérios e regulamentação =====================
  function aoPromulgar(G, c, bill) {
    var L = c.leis[bill.pol]; if (!L || bill.revogar || bill.mp) return;
    var m = (c.gov.ministros || []).filter(function (x) { return x.area === PG.eco.POL[bill.pol].area; })[0];
    var comp = m ? (m.comp != null ? m.comp : (m.comp = 0.3 + U.rand() * 0.6)) : 0.5;
    L.reg = { ate: G.t + Math.round(2 + (1 - comp) * 8 + U.rand() * 2), area: PG.eco.POL[bill.pol].area };
  }
  function regMes(G, c) {
    for (var id in c.leis) { var L = c.leis[id]; if (L.reg && L.reg.ate <= G.t) { delete L.reg; if (c.id === G.jogador.pais && (L.autor === G.jogador.nome)) PG.carreira.registro(G, G.jogador, 'Sua lei "' + PG.eco.POL[id].nome + '" foi regulamentada e começa a funcionar de verdade.'); } }
    // ministros incompetentes geram crises administrativas; o jogador ministro pode ser fritado
    (c.gov.ministros || []).forEach(function (m) { if (m.comp == null) m.comp = 0.3 + U.rand() * 0.6; if (!m.jogador && m.comp < 0.4 && U.chance(0.01)) { c.aprovExtra = (c.aprovExtra || 0) - 1.5; noticia(G, c, 'Apagão de gestão no ministério de ' + (PG.AREAS[m.area] || m.area) + ': ' + U.pick(['programa atrasa pagamentos', 'licitação é suspensa por irregularidades', 'sistema do ministério sai do ar por uma semana']) + '. Ministro(a) ' + m.nome + ' é cobrado(a).', 'governo'); } });
    var p = G.jogador;
    if (p.pais === c.id && K().temTipo(p, 'ministro') && !K().ehChefeGoverno(p, c)) {
      var ofusca = p.fama > 65 && p.pop > c.aprov + 10;
      if ((ofusca || c.aprov < 32) && U.chance(0.05)) {
        p.fritura = (p.fritura || 0) + 1;
        noticia(G, c, U.pick(['Auxiliares do governo dizem, sob reserva, que ' + p.nome + ' "está desgastado(a)".', 'Colunas registram irritação do chefe do governo com o protagonismo de ' + p.nome + '.', 'Planalto deixa vazar críticas à gestão de ' + p.nome + '.']), 'jogador', { valencia: -0.8 });
        if (p.fritura >= 3 && U.chance(0.4)) { p.fritura = 0; K().demitir(G, p, 'Depois de semanas de fritura na imprensa, você é demitido(a).'); }
      }
    }
  }
  function regulamentar(G) {
    var p = G.jogador, c = G.paises[p.pais], area = p.funcao && p.funcao.area, feito = [];
    for (var id in c.leis) { var L = c.leis[id]; if (L.reg && (!area || L.reg.area === area || K().ehChefeGoverno(p, c))) { delete L.reg; feito.push(PG.eco.POL[id].nome); } }
    if (!feito.length) return { erro: 'Não há leis da sua área esperando regulamentação.' };
    K().aplicaEf(G, p, { prest: 2 + feito.length, fama: 1 }, true);
    return { msg: 'Decreto de regulamentação publicado: ' + feito.join(', ') + '. As leis passam a valer de verdade.' };
  }
  function verba(G) {
    var p = G.jogador, c = G.paises[p.pais], area = p.funcao && p.funcao.area;
    if (!area) return { erro: 'Só ministros disputam verba para a pasta.' };
    var faz = (c.gov.ministros || []).filter(function (m) { return m.area === 'fazenda'; })[0];
    var ok = U.chance(U.clamp(0.3 + (p.prest - 40) / 100 + (p.capital || 0) / 200, 0.1, 0.85));
    if (!ok) { K().aplicaEf(G, p, { prest: -2 }, true); return { msg: (faz ? faz.nome + ', da Fazenda,' : 'A Fazenda') + ' segura o dinheiro. Você sai da reunião sem a verba.' }; }
    c.extra = c.extra || {}; c.extra.def = (c.extra.def || 0) + 0.08;
    var gr = { saude: { apos: 3, pobres: 3 }, educacao: { jovens: 4 }, social: { pobres: 5 }, seguranca: { media: 3 }, infra: { empr: 3, trab: 2 }, ambiente: { verdes: 4 }, trabalho: { trab: 4 } }[area] || { media: 2 };
    for (var g in gr) c.humor[g] = U.clamp((c.humor[g] || 50) + gr[g], 0, 100);
    K().aplicaEf(G, p, { prest: 3, pop: 2, grupos: gr }, true);
    PG.sis.choque(G, c, -0.2, 'gasto extra no ministério de ' + (PG.AREAS[area] || area));
    return { msg: 'Você arranca mais verba para ' + (PG.AREAS[area] || area) + '. A pasta entrega, o mercado torce o nariz.' };
  }

  function decisaoClima(G, c, nome) {
    decisao(G, { tipo: 'clima', ref: nome, titulo: nome, texto: 'O evento climático atinge produtores e cidades. Como o governo responde?', opcoes: [
      { txt: 'Auxílio emergencial e crédito para os atingidos', k: 'auxilio' }, { txt: 'Seguro rural e plano de adaptação climática', k: 'adaptacao' }, { txt: 'Deixar estados e municípios cuidarem', k: 'nada' }] });
  }
  function mes(G) {
    for (var k in G.paises) { var c = G.paises[k]; cpiMes(G, c); grevesMes(G, c); crisesMes(G, c); regMes(G, c); }
  }

  return { indicacaoBC: indicacaoBC, escolheBC: escolheBC, perfilBC: perfilBC, PERFIS_BC: PERFIS_BC, TATICAS_CPI: TATICAS_CPI, jogadaCPI: jogadaCPI, TEMAS_CPI: TEMAS_CPI, mes: mes, greve: greve, decisaoClima: decisaoClima, decidir: decidir, cpiAbrir: cpiAbrir, cpiConvocar: cpiConvocar, cpiBlindar: cpiBlindar,
    levantarFicha: levantarFicha, chantagear: chantagear, vazar: vazar, balao: balao, aoPromulgar: aoPromulgar, regulamentar: regulamentar, verba: verba };
})();
