/* Ações do jogador. Cada cargo só pode fazer o que a função permite.
   arg: tipo de escolha que a interface precisa pedir antes de executar. */
PG.acoes = (function () {
  var U = PG.util, K = function () { return PG.carreira; };
  function pais(G) { return G.paises[G.jogador.pais]; }
  function T(p, lista) { var t = K().tipos(p); return lista.some(function (x) { return t.indexOf(x) >= 0; }); }
  function campanhaAberta(G, p) { return p.candidatura && p.candidatura.t - G.t <= 3 && p.candidatura.t >= G.t; }
  function sorte(a, b) { return U.rint(a, b); }

  var A = [
    // ===== Gerais =====
    { id: 'discurso', grupo: 'Imagem pública', nome: 'Fazer discurso', pa: 1, desc: 'Fala em evento público ou na tribuna. Aumenta notoriedade; o efeito na popularidade depende da sua imagem.',
      quem: function () { return true; },
      exec: function (G, p) { return K().aplicaEf(G, p, { fama: 2, pop: p.rep > 50 ? sorte(0, 3) : sorte(-2, 2) }); } },
    { id: 'redes', grupo: 'Imagem pública', nome: 'Campanha nas redes sociais', pa: 1, custo: 15, desc: 'Vídeos curtos e impulsionamento. Notoriedade sobe rápido, especialmente entre jovens.',
      quem: function () { return true; },
      exec: function (G, p) { return K().aplicaEf(G, p, { fama: 4, grupos: { jovens: 3 }, pop: sorte(-1, 2) }); } },
    { id: 'entrevista', grupo: 'Imagem pública', nome: 'Dar entrevista', pa: 1, desc: 'Entrevista a um grande veículo. Bom para notoriedade; arriscado se sua reputação estiver baixa.',
      quem: function (G, p) { return p.fama >= 8; },
      exec: function (G, p) { return K().aplicaEf(G, p, { fama: 3, pop: p.rep > 55 ? sorte(0, 3) : sorte(-4, 2) }); } },
    { id: 'base', grupo: 'Base eleitoral', nome: 'Visitar a base eleitoral', pa: 1, desc: 'Agenda em bairros e cidades da sua região.',
      quem: function () { return true; },
      exec: function (G, p) { return K().aplicaEf(G, p, { pop: 2, grupos: { pobres: 2, trab: 2 }, fama: 1 }); } },
    { id: 'grupo', grupo: 'Base eleitoral', nome: 'Reunir-se com um grupo social', pa: 1, arg: 'grupo', desc: 'Fortalece a relação com um grupo. Grupos com interesses opostos notam.',
      quem: function () { return true; },
      exec: function (G, p, g) {
        var gr = U.byId(PG.GRUPOS, g), ef = { grupos: {} }; ef.grupos[g] = 8;
        PG.GRUPOS.forEach(function (o) { if (o.id !== g && (o.pos.e * gr.pos.e + o.pos.s * gr.pos.s) < -800) ef.grupos[o.id] = -2; });
        if (g === 'empr' || g === 'merc' || g === 'agro') ef.fundos = 25;
        return K().aplicaEf(G, p, ef);
      } },
    { id: 'arrecadar', grupo: 'Base eleitoral', nome: 'Arrecadar doações', pa: 1, desc: 'Jantares e doações de pessoas físicas, dentro da lei eleitoral.',
      quem: function () { return true; },
      exec: function (G, p) { var v = Math.round(15 + p.fama * 1 + p.prest * 0.8 + Math.max(0, p.grupos.empr) * 0.5); return K().aplicaEf(G, p, { fundos: v }); } },
    { id: 'partido', grupo: 'Partido', nome: 'Articular dentro do partido', pa: 1, desc: 'Reuniões com a direção e as bancadas. Melhora sua relação e seu espaço no partido.',
      quem: function () { return true; },
      exec: function (G, p) { return K().aplicaEf(G, p, { partido: 6, prest: 1 }); } },
    { id: 'militancia', grupo: 'Partido', nome: 'Militância e formação política', pa: 1, desc: 'Cursos, núcleos de base e trabalho voluntário. É assim que quem não tem mandato cresce.',
      quem: function (G, p) { return !p.mandato && !p.funcao; },
      exec: function (G, p) { return K().aplicaEf(G, p, { prest: 2, fama: 2, partido: 3 }); } },
    { id: 'lideranca', grupo: 'Partido', nome: 'Disputar a liderança do partido', pa: 2, desc: 'Concorre à presidência/liderança partidária. Líderes escolhem candidatos, orientam a bancada e, no parlamentarismo, viram chefe de governo se o partido vencer.',
      quem: function (G, p) { return !p.lider && p.prest >= 40; },
      exec: function (G, p) {
        var c = pais(G), pa = U.byId(c.partidos, p.partido);
        var ch = U.clamp((p.prest - 40) / 60 + (p.partidoRel - 50) / 100 + (p.fama - 30) / 200, 0.05, 0.85);
        if (K().ehChefeGoverno(p, c)) ch = 0.95;
        if (U.rand() < ch) { p.lider = true; pa.lider = p.nome; K().registro(G, p, 'Você foi eleito(a) líder do ' + pa.sigla + '.'); PG.mundo.noticia(G, c.id, p.nome + ' vence a disputa interna e passa a liderar o ' + pa.sigla + '.', 'jogador'); p.prest += 6; p.fama += 6;
          // no parlamentarismo, se o partido governa, o novo líder pode assumir
          if (c.def.sistema !== 'presidencial' && c.gov.chefePartido === pa.id && K().podeSerChefeGov(p, c) && c.id !== 'fr') { c.gov.chefe = p.nome; K().assumeChefeGov(G, p, c); PG.mundo.noticia(G, c.id, p.nome + ' assume como ' + c.def.chefeGov.toLowerCase() + '.', 'governo'); }
          K().limites(p); return 'Vitória! Você lidera o ' + pa.sigla + '.'; }
        p.partidoRel -= 8; p.prest -= 2; K().limites(p);
        return 'Derrota na disputa interna (chance estimada ' + U.fmt(ch * 100, 0) + '%). Seus adversários no partido não esquecem.';
      } },
    { id: 'trocar_partido', grupo: 'Partido', nome: 'Trocar de partido', pa: 2, arg: 'partido', desc: 'No Brasil, quem tem mandato proporcional só troca sem perder o mandato na janela partidária (seis meses antes da eleição).',
      quem: function () { return true; },
      exec: function (G, p, novo) { return K().trocaPartido(G, p, novo, false); } },
    // ===== Candidaturas e nomeações =====
    { id: 'folga', grupo: 'Gabinete', nome: 'Tirar uma folga', pa: 1, desc: 'Um fim de semana longe de tudo. Reduz o estresse e recupera a saúde; ninguém nota a sua ausência, a não ser que haja crise.',
      quem: function (G, p) { return !p.aposentado && (p.estresse || 0) > 25; },
      exec: function (G, p) { p.estresse = Math.max(0, (p.estresse || 0) - 22); p.saude = Math.min(100, (p.saude || 90) + 3); if ((G.decisoes || []).some(function (d) { return !d.feita; })) { K().aplicaEf(G, p, { pop: -2 }, true); return 'Você descansa, mas a oposição pergunta onde você estava no meio da crise.'; } return 'Você volta mais descansado(a). Estresse ' + Math.round(p.estresse) + '.'; } },
    { id: 'retorno', grupo: 'Carreira', nome: 'Articular a volta', pa: 1, desc: 'Sem mandato, você faz almoços, palestras e telefonemas para manter o nome vivo e costurar a próxima candidatura.',
      quem: function (G, p) { return !p.aposentado && K().tier(G, p) === 0; },
      exec: function (G, p) { K().aplicaEf(G, p, { prest: 2, partido: 3, fama: 1 }, true); PG.sis.capital(G, 2); return 'Telefonemas e jantares: você continua no jogo. Prestígio e relação com o partido sobem.'; } },
    { id: 'apadrinhar', grupo: 'Partido', nome: 'Apadrinhar um jovem político', pa: 1, desc: 'Até dois afilhados. Crescem à sua sombra, viram herdeiros possíveis e, um dia, podem romper. Custa 10 de capital.',
      quem: function (G, p) { return !p.aposentado && K().tier(G, p) >= 2; },
      exec: function (G, p) { var r = PG.geo.apadrinhar(G); return r.erro ? r : r.msg; } },
    { id: 'cabo', grupo: 'Carreira', nome: 'Ser cabo eleitoral do partido', pa: 1, desc: 'Sem mandato, você roda o país pedindo votos para os candidatos do partido. A direção lembra de quem ajudou.',
      quem: function (G, p) { return !p.aposentado && K().tier(G, p) === 0; },
      exec: function (G, p) { K().aplicaEf(G, p, { partido: 5, fama: 2, pop: 1 }, true); PG.sis.capital(G, 3); var pa = U.byId(pais(G).partidos, p.partido); if (pa) pa.voto = (pa.voto || 0) + 0.15; return 'Comícios no interior e vídeos com candidatos: o partido agradece e você continua visível.'; } },
    { id: 'palestras', grupo: 'Carreira', nome: 'Dar palestras e consultorias', pa: 1, desc: 'Fora do cargo, sua experiência vale dinheiro. Mas cachês altos de empresas reguladas viram manchete.',
      quem: function (G, p) { return !p.aposentado && K().tier(G, p) === 0 && K().nivelMax(p) >= 3; },
      exec: function (G, p) { var v = U.rint(40, 60) * Math.max(1, K().nivelMax(p) - 2); p.fundos += v; if (U.chance(0.15)) { K().aplicaEf(G, p, { rep: -3 }, true); PG.mundo.noticia(G, p.pais, 'Cachê de ' + p.nome + ' por palestra a uma empresa com contratos públicos gera críticas.', 'jogador', { valencia: -0.6 }); return 'Você recebe ' + v + ' mil. E uma manchete desconfortável.'; } K().aplicaEf(G, p, { prest: 1 }, true); return 'Auditório cheio e ' + v + ' mil na conta.'; } },
    { id: 'disputar_partido', grupo: 'Partido', nome: 'Disputar o comando do partido', pa: 2, desc: 'Convenção partidária: quem comanda o partido distribui o fundo partidário, o tempo de TV e as candidaturas. 15 de capital.',
      quem: function (G, p) { return !p.lider && !p.aposentado && K().nivelMax(p) >= 2; },
      exec: function (G, p) { var r = PG.partido.disputar(G); return r.erro ? r : r.msg; } },
    { id: 'fundar_partido', grupo: 'Partido', nome: 'Fundar um partido', pa: 3, arg: 'ideo_partido', desc: 'Escolha a ideologia, colete assinaturas em várias regiões e registre o partido. Quem tem boa relação com você pode vir junto. Depois, a cláusula de barreira decide se ele sobrevive. 25 de capital e 250 mil.',
      quem: function (G, p) { return !p.aposentado && !(p.novoPartido && !p.novoPartido.feito); },
      exec: function (G, p, arg) { var r = PG.partido.fundar(G, null, arg); return r.erro ? r : r.msg; } },
    { id: 'movimento', grupo: 'Base eleitoral', nome: 'Reunir-se com um movimento organizado', pa: 1, arg: 'movimento', desc: 'Sindicatos, confederações empresariais, igrejas, movimentos sociais e estudantis. Garantir o apoio deles vale votos e gente na rua.',
      quem: function (G, p) { return !p.aposentado && PG.civil.movimentos(pais(G)).length > 0; },
      exec: function (G, p, nome) { var r = PG.civil.reuniao(G, nome); return r.erro ? r : r.msg; } },
    { id: 'equipe', grupo: 'Gabinete', nome: 'Montar a equipe', pa: 0, desc: 'Chefe de gabinete, marqueteiro, tesoureiro, assessor de imprensa e advogado. Bons profissionais custam caro; desleais são um risco.',
      quem: function (G, p) { return !p.aposentado; },
      exec: function (G, p) { if (PG.ui) { PG.ui.UI.aba = 'carreira'; PG.ui.UI.verEquipe = true; } return 'Veja a sua equipe na aba Carreira.'; } },
    { id: 'cpi', grupo: 'Mandato legislativo', nome: 'Coletar assinaturas para uma CPI', pa: 1, arg: 'tema_cpi', desc: 'Precisa de 1/3 da casa. Instalada, a comissão tem depoimentos e vazamentos que sangram o governo por meses. Custa 8 de capital.',
      quem: function (G, p) { return T(p, ['leg_nac', 'leg_sup']) && !K().licenciado(p, G); },
      exec: function (G, p, tema) { var r = PG.crise.cpiAbrir(G, tema); return r.erro ? r : r.msg; } },
    { id: 'convocar', grupo: 'Mandato legislativo', nome: 'Convocar ministro para depor', pa: 1, desc: 'Na comissão de inquérito em funcionamento. Rende manchetes e desgasta o governo.',
      quem: function (G, p) { var c = pais(G); return T(p, ['leg_nac', 'leg_sup']) && (c.cpis || []).some(function (x) { return x.aberta && !x.fim; }); },
      exec: function (G, p) { var r = PG.crise.cpiConvocar(G); return r.erro ? r : r.msg; } },
    { id: 'blindar_cpi', grupo: 'Chefia do governo', nome: 'Esvaziar a comissão de inquérito', pa: 1, desc: 'Cargos e emendas para tirar assinaturas ou controlar a relatoria. 10 de capital. Se vazar, o custo é alto.',
      quem: function (G, p) { var c = pais(G); return (K().ehChefeGoverno(p, c) || T(p, ['ministro'])) && (c.cpis || []).some(function (x) { return !x.fim && !x.blindada && x.autor !== 'jogador'; }); },
      exec: function (G, p) { var r = PG.crise.cpiBlindar(G); return r.erro ? r : r.msg; } },
    { id: 'ficha', grupo: 'Bastidores', nome: 'Levantar a ficha de um rival', pa: 1, arg: 'npc_alvo', desc: 'Detetive particular e contatos (30 mil). Pode não achar nada, ou ser descoberto.',
      quem: function (G, p) { return !!pais(G).politicos && !p.aposentado; },
      exec: function (G, p, id) { var r = PG.crise.levantarFicha(G, id); return r.erro ? r : r.msg; } },
    { id: 'chantagem', grupo: 'Bastidores', nome: 'Usar um dossiê como pressão', pa: 1, arg: 'npc_dossie', desc: 'O alvo passa a votar com você. Gera um inimigo e deixa rastro.',
      quem: function (G, p) { return p.dossies && Object.keys(p.dossies).length > 0; },
      exec: function (G, p, id) { var r = PG.crise.chantagear(G, id); return r.erro ? r : r.msg; } },
    { id: 'vazar', grupo: 'Bastidores', nome: 'Vazar um dossiê para a imprensa', pa: 1, arg: 'vazamento', desc: 'Tabloide explode na opinião pública; jornal econômico mexe com o mercado; jornal de referência pode virar investigação.',
      quem: function (G, p) { return p.dossies && Object.keys(p.dossies).length > 0; },
      exec: function (G, p, arg) { var r = PG.crise.vazar(G, arg.npc, arg.veiculo); return r.erro ? r : r.msg; } },
    { id: 'balao', grupo: 'Bastidores', nome: 'Soltar um balão de ensaio', pa: 1, arg: 'politica_balao', desc: 'Uma nota anônima testa uma medida antes de você assumir a ideia: mostra a reação do público, dos grupos e do mercado.',
      quem: function (G, p) { return !p.aposentado; },
      exec: function (G, p, id) { var r = PG.crise.balao(G, id); return r.erro ? r : r.msg; } },
    { id: 'regulamentar', grupo: 'Ministério', nome: 'Regulamentar leis aprovadas', pa: 1, desc: 'Sem regulamentação, a lei funciona pela metade. Decretos da sua pasta destravam a execução.',
      quem: function (G, p) { var c = pais(G); return (K().ehChefeGoverno(p, c) || T(p, ['ministro'])) && Object.keys(c.leis).some(function (k) { return c.leis[k].reg && (!p.funcao || !p.funcao.area || c.leis[k].reg.area === p.funcao.area || K().ehChefeGoverno(p, c)); }); },
      exec: function (G, p) { var r = PG.crise.regulamentar(G); return r.erro ? r : r.msg; } },
    { id: 'verba', grupo: 'Ministério', nome: 'Disputar verba com a Fazenda', pa: 1, desc: 'Mais dinheiro para a sua pasta entrega resultados e popularidade, à custa do déficit e da relação com a equipe econômica.',
      quem: function (G, p) { return T(p, ['ministro']) && p.funcao && p.funcao.area && p.funcao.area !== 'fazenda'; },
      exec: function (G, p) { var r = PG.crise.verba(G); return r.erro ? r : r.msg; } },
    { id: 'adi', grupo: 'Mandato legislativo', nome: 'Questionar uma lei no tribunal', pa: 1, arg: 'lei_vigente', desc: 'Seu partido entra com ação contra uma lei aprovada recentemente. Pode haver liminar; o plenário da corte decide em meses.',
      quem: function (G, p) { return T(p, ['leg_nac', 'leg_sup']) && (p.capital || 0) >= 5; },
      exec: function (G, p, polId) {
        var c = pais(G), b = (c.projetos || []).filter(function (x) { return x.pol === polId && x.estado === 'aprovada'; }).slice(-1)[0];
        if (!b) return { erro: 'Lei não encontrada.' };
        PG.jud.iniciar(G, c);
        var a = PG.jud.questionar(G, c, b, 'jogador');
        if (!a) return { erro: 'Já existe ação contra essa lei na corte.' };
        p.capital -= 5; p.fama += 2; K().limites(p);
        return 'Ação protocolada. Julgamento previsto para ' + U.dataLonga(a.julgarEm) + (a.liminar ? '. ' + a.liminar + ' já concedeu liminar suspendendo a lei!' : '.');
      } },
    { id: 'prometer', grupo: 'Imagem pública', nome: 'Fazer uma promessa pública', pa: 1, arg: 'promessa', desc: 'Compromisso que rende votos e apoio de grupos agora. Fica registrado: fazer o contrário depois custa caro em credibilidade.',
      quem: function (G, p) { return !p.aposentado; },
      exec: function (G, p, id) { var r = PG.sis.prometer(G, id); return r.erro ? { erro: r.erro } : r.msg; } },
    { id: 'candidatar', grupo: 'Carreira', nome: 'Registrar candidatura', pa: 1, arg: 'cargo_eletivo', desc: 'O partido precisa escolher você na convenção. O registro abre 14 meses antes da eleição.',
      quem: function (G, p) { return !p.candidatura && !p.aposentado; },
      exec: function (G, p, cargo) { var r = K().candidatar(G, p, cargo); return r.erro ? { erro: r.erro } : r.msg; } },
    { id: 'campanha', grupo: 'Campanha', nome: 'Fazer campanha', pa: 1, arg: 'campanha', desc: 'Comícios, propaganda de rádio e TV, debates e corpo a corpo. Só nos 3 meses antes da eleição.',
      quem: function (G, p) { return campanhaAberta(G, p); },
      exec: function (G, p, tipo) {
        var tab = { comicio: { c: 8, custo: 30, fama: 2 }, tv: { c: 12, custo: 90, fama: 4 }, debate: { c: sorte(-4, 14), custo: 0, fama: 5 }, porta: { c: 6, custo: 5, fama: 1 }, digital: { c: 9, custo: 40, fama: 3, gr: { jovens: 3 } } };
        var x = tab[tipo];
        if (p.fundos < x.custo) return { erro: 'Fundos insuficientes (precisa de ' + x.custo + ' mil).' };
        p.fundos -= x.custo; p.fundosCampanha = (p.fundosCampanha || 0) + x.custo; p.campanha = U.clamp(p.campanha + x.c, 0, 100);
        K().aplicaEf(G, p, { fama: x.fama, grupos: x.gr || {} }, true);
        var prom = (tipo === 'comicio' || tipo === 'tv') && U.chance(0.4) && !(p.prometeuEm === G.t) ? PG.sis.prometerAuto(G, 'campanha') : null;
        if (prom) p.prometeuEm = G.t;
        return 'Campanha: força ' + Math.round(p.campanha) + '/100. ' + (tipo === 'debate' ? (x.c > 6 ? 'Você foi bem no debate.' : 'O debate não foi bom.') : '') + (prom ? ' No palanque, você prometeu: "' + prom.txt + '". Isso fica registrado.' : '');
      } },
    { id: 'pleitear', grupo: 'Carreira', nome: 'Pleitear nomeação', pa: 1, arg: 'nomeacao', desc: 'Ministérios dependem de o seu partido estar no governo. Presidências de casa são eleitas pelos pares.',
      quem: function (G, p) { return !p.funcao && !p.aposentado; },
      exec: function (G, p, arg) { var r = K().pleitear(G, p, arg.alvo, arg.area); return r.erro ? { erro: r.erro } : r.msg; } },
    { id: 'org', grupo: 'Carreira', nome: 'Candidatar-se a organização internacional', pa: 2, arg: 'org', desc: 'ONU, OTAN, FMI, Banco Mundial, OMC e OMS têm requisitos formais e convenções informais.',
      quem: function (G, p) { return K().nivelMax(p) >= 4 && !K().temTipo(p, 'org'); },
      exec: function (G, p, orgId) { var o = U.byId(PG.ORGS, orgId); var e = K().podeOrg(G, p, o); if (e) return { erro: e }; G.orgs[orgId].candidatoJogador = true; return 'Candidatura apresentada. A escolha sai em ' + U.dataLonga(G.orgs[orgId].ate) + '.'; } },
    { id: 'renunciar', grupo: 'Carreira', nome: 'Deixar o cargo de nomeação', pa: 0, desc: 'Pede demissão da função atual (ministério, presidência de casa ou cargo internacional).',
      quem: function (G, p) { return !!p.funcao && !K().temTipo(p, 'chefe_gov'); },
      exec: function (G, p) { var d = K().cargoDef(p.pais, p.funcao.cargo); K().encerra(G, p, 'funcao'); K().registro(G, p, 'Você deixou o cargo de ' + d.titulo + '.'); return 'Você deixou o cargo de ' + d.titulo + '.'; } },
    { id: 'aposentar', grupo: 'Carreira', nome: 'Encerrar a carreira', pa: 0, desc: 'Aposenta seu personagem. O mundo continua.',
      quem: function (G, p) { return !p.aposentado; },
      exec: function (G, p) { p.aposentado = true; K().registro(G, p, 'Você encerra a carreira política.'); return 'Carreira encerrada.'; } },

    // ===== Legislador =====
    { id: 'propor', grupo: 'Mandato legislativo', nome: 'Apresentar projeto de lei', pa: 2, arg: 'politica', desc: 'Protocola um projeto (ou revogação). Temas de iniciativa privativa do Executivo não podem ser propostos por parlamentares no presidencialismo.',
      quem: function (G, p) { return T(p, ['leg_nac', 'leg_sup']) && !K().licenciado(p, G); },
      exec: function (G, p, arg) {
        var c = pais(G), err = PG.leg.validar(G, c, arg.pol, arg.revogar, {});
        if (err) return { erro: err };
        var b = PG.leg.criar(G, c, arg.pol, arg.revogar, { tipo: 'jogador', nome: p.nome, partido: p.partido });
        K().registro(G, p, 'Você apresentou o projeto "' + PG.leg.nomeProjeto(b) + '".');
        PG.bast.repercussao(G, p.nome + ' apresenta projeto: "' + PG.leg.nomeProjeto(b) + '".', { pol: arg.pol, revogar: arg.revogar, detalhe: PG.eco.POL[arg.pol].desc });
        p.fama += 2; K().limites(p);
        return 'Projeto ' + b.numero + ' protocolado. Opinião pública: ' + U.fmt(b.apoioPublico, 0) + '% a favor. Votação em plenário em ' + U.dataLonga(b.proxVotacao) + '.';
      } },
    { id: 'bastidores', grupo: 'Mandato legislativo', nome: 'Negociar votos nos bastidores', pa: 0, desc: 'Abre a lista de líderes, coordenadores de bancadas e articuladores com quem negociar.',
      quem: function (G, p) { return T(p, ['leg_nac', 'leg_sup', 'pres_casa', 'chefe_gov', 'chefe_ambos', 'ministro']); },
      exec: function (G, p) { if (PG.ui) { PG.ui.UI.aba = 'bastidores'; } return 'Escolha com quem negociar.'; } },
    { id: 'relatoria', grupo: 'Mandato legislativo', nome: 'Pedir a relatoria de um projeto', pa: 1, arg: 'projeto', desc: 'O relator escreve o parecer e negocia o texto com todas as bancadas.',
      quem: function (G, p) { return T(p, ['leg_nac', 'leg_sup']) && !K().licenciado(p, G); },
      exec: function (G, p, billId) {
        var c = pais(G), b = U.byId(c.projetos, billId);
        if (!b || b.estado !== 'tramitando') return { erro: 'Projeto indisponível.' };
        if (b.com && !b.com.parecer) {
          if (b.com.relator === 'jogador') return { erro: 'Você já é o(a) relator(a) deste projeto.' };
          var ch0 = U.clamp(p.prest / 100 + p.partidoRel / 200 + (p.capital || 0) / 200, 0.1, 0.9);
          if (U.rand() > ch0) return 'A presidência da ' + b.com.nome + ' manteve outro relator.';
          b.com.relator = 'jogador'; b.com.ate = Math.max(b.com.ate, G.t); p.prest += 2; p.fama += 2; K().limites(p);
          return 'Você é o(a) relator(a) na ' + b.com.nome + '. Dê o parecer no Plenário até ' + U.dataLonga(b.com.ate) + '.';
        }
        if (b.relator) return { erro: 'Esse projeto já tem relator: ' + b.relator + '.' };
        var ch = U.clamp(p.prest / 100 + p.partidoRel / 200, 0.1, 0.9);
        if (U.rand() > ch) return 'A presidência da comissão escolheu outro relator.';
        b.relator = p.nome;
        var al = PG.leg.alinhamento(PG.leg.polDe(b).pos, p.pos, b.revogar);
        c.partidos.forEach(function (pa) { b.apoios[pa.id] = (b.apoios[pa.id] || 0) + (al > 0 ? 0.25 : -0.25); });
        p.prest += 3; p.fama += 2; K().limites(p);
        return 'Você é o(a) relator(a). Seu parecer ' + (al > 0 ? 'favorável' : 'contrário') + ' muda o humor do plenário.';
      } },
    { id: 'obstruir', grupo: 'Mandato legislativo', nome: 'Obstruir votação', pa: 1, arg: 'projeto', desc: 'Pedidos de vista, requerimentos e kit obstrução adiam a votação em um mês.',
      quem: function (G, p) { return T(p, ['leg_nac', 'leg_sup']) && !K().licenciado(p, G); },
      exec: function (G, p, billId) {
        var c = pais(G), b = U.byId(c.projetos, billId);
        if (!b || b.estado !== 'tramitando') return { erro: 'Projeto indisponível.' };
        if (b.obstruido === G.t) return { erro: 'Já houve obstrução neste mês.' };
        b.obstruido = G.t; b.proxVotacao = Math.max(b.proxVotacao, G.t) + 1;
        p.fama += 2; if (c.gov.coal.indexOf(p.partido) < 0) p.partidoRel += 2; else p.partidoRel -= 4; K().limites(p);
        return 'Votação adiada para ' + U.dataLonga(b.proxVotacao) + '.';
      } },
    { id: 'cpi', grupo: 'Mandato legislativo', nome: 'Propor comissão de inquérito', pa: 2, desc: 'Investiga o governo. No Brasil precisa de assinatura de 1/3 da casa (art. 58, §3º).',
      quem: function (G, p) { return T(p, ['leg_nac', 'leg_sup']) && pais(G).gov.coal.indexOf(p.partido) < 0; },
      exec: function (G, p) {
        var c = pais(G), opos = U.sum(c.partidos.filter(function (x) { return c.gov.coal.indexOf(x.id) < 0; }), function (x) { return x.cad; });
        if (opos < c.def.camara.total / 3 && U.chance(0.6)) return 'Faltaram assinaturas: a oposição tem só ' + opos + ' de ' + c.def.camara.total + ' cadeiras.';
        c.aprovExtra = (c.aprovExtra || 0) - 6; p.fama += 8; p.prest += 3; p.grupos.media += 3;
        PG.mundo.noticia(G, c.id, 'Comissão de inquérito proposta por ' + p.nome + ' é instalada e convoca ministros.', 'jogador');
        K().limites(p); return 'Comissão instalada. O governo sente o desgaste.';
      } },
    { id: 'emendas', grupo: 'Mandato legislativo', nome: 'Destinar emendas parlamentares', pa: 1, desc: 'Verba do orçamento para obras e saúde na sua base. No Brasil, emendas individuais são de execução obrigatória (EC 86/2015).',
      quem: function (G, p) { return T(p, ['leg_nac', 'leg_sup']) && ['br', 'us', 'ar', 'mx'].indexOf(p.pais) >= 0; },
      exec: function (G, p) { if (p.acoesMes && p.acoesMes.emendas) return { erro: 'Suas emendas deste ano já foram indicadas neste mês.' }; p.acoesMes = p.acoesMes || {}; p.acoesMes.emendas = 1; return K().aplicaEf(G, p, { pop: 3, grupos: { pobres: 3, apos: 2 } }); } },
    { id: 'fiscalizar', grupo: 'Mandato legislativo', nome: 'Fiscalizar o Executivo', pa: 1, desc: 'Requerimentos de informação, visitas e denúncias. Função típica de todo legislador.',
      quem: function (G, p) { return T(p, ['leg_local', 'leg_reg', 'leg_nac', 'leg_sup']); },
      exec: function (G, p) { var ef = { prest: 2, fama: 2 }; if (pais(G).gov.coal.indexOf(p.partido) >= 0) ef.partido = -2; return K().aplicaEf(G, p, ef); } },
    { id: 'projeto_local', grupo: 'Mandato local', nome: 'Apresentar projeto local', pa: 1, arg: 'local', desc: 'Projeto de lei municipal ou estadual/provincial. Depende de maioria na casa local e de orçamento.',
      quem: function (G, p) { return T(p, ['leg_local', 'leg_reg']); },
      exec: function (G, p, id) {
        var pr = U.byId(PG.PROJETOS_LOCAIS, id), L = p.local;
        if (L.projetos[id]) return { erro: 'Já aprovado.' };
        var al = PG.leg.alinhamento(pr.pos, PG.mundo.posGov(G, pais(G)));
        var ch = U.clamp(0.35 + p.prest / 150 + al * 0.3 - Math.max(0, pr.custo - L.caixa) * 0.05, 0.05, 0.9);
        if (U.rand() > ch) { p.prest -= 1; K().limites(p); return 'Projeto rejeitado pela casa (chance estimada ' + U.fmt(ch * 100, 0) + '%).'; }
        L.projetos[id] = G.t; L.caixa -= pr.custo; L.aprov += pr.aprov;
        var m = K().aplicaEf(G, p, { grupos: pr.gr, prest: 3, pop: Math.round(pr.aprov / 2) });
        p.leisAprovadas.push({ t: G.t, nome: pr.nome, pais: p.pais, local: true });
        K().conquista(G, p, 'primeira_lei', 'Primeira lei aprovada');
        return 'Aprovado: ' + pr.nome + '. ' + m;
      } },

    // ===== Executivo local/regional =====
    { id: 'programa_local', grupo: 'Governo local', nome: 'Executar programa de governo', pa: 1, arg: 'local', desc: 'Prefeitos e governadores executam programas com o orçamento disponível. Caixa negativo pesa na aprovação.',
      quem: function (G, p) { return T(p, ['exec_local', 'exec_reg']); },
      exec: function (G, p, id) {
        var pr = U.byId(PG.PROJETOS_LOCAIS, id), L = p.local;
        if (L.projetos[id]) return { erro: 'Programa já em execução.' };
        if (L.caixa - pr.custo < -8) return { erro: 'Não há orçamento: a Lei de Responsabilidade Fiscal impede (caixa ' + U.fmt(L.caixa, 0) + ').' };
        L.projetos[id] = G.t; L.caixa -= pr.custo; L.aprov += pr.aprov * 1.3;
        var m = K().aplicaEf(G, p, { grupos: pr.gr, prest: 2, pop: Math.round(pr.aprov / 2), fama: 2 });
        return pr.nome + ' em execução. ' + m;
      } },
    { id: 'verba', grupo: 'Governo local', nome: 'Buscar verbas do governo central', pa: 1, desc: 'Convênios e transferências. Mais fácil se o seu partido está no governo nacional.',
      quem: function (G, p) { return T(p, ['exec_local', 'exec_reg']); },
      exec: function (G, p) {
        var c = pais(G), aliado = c.gov.coal.indexOf(p.partido) >= 0;
        var v = aliado ? U.rint(3, 6) : U.rint(0, 3);
        p.local.caixa += v; return v ? 'Convênio assinado: +' + v + ' no caixa.' : 'O ministério não liberou a verba.';
      } },

    // ===== Presidente de casa legislativa =====
    { id: 'pautar', grupo: 'Presidência da casa', nome: 'Pautar projeto', pa: 1, arg: 'projeto', desc: 'Quem preside a casa decide o que vai a voto: o projeto é votado ainda este mês.',
      quem: function (G, p) { return T(p, ['pres_casa']); },
      exec: function (G, p, id) { var b = U.byId(pais(G).projetos, id); if (!b || b.estado !== 'tramitando') return { erro: 'Projeto indisponível.' }; b.proxVotacao = G.t; b.segurado = null; p.prest += 1; K().limites(p); return 'Projeto incluído na pauta deste mês.'; } },
    { id: 'engavetar', grupo: 'Presidência da casa', nome: 'Segurar projeto na gaveta', pa: 1, arg: 'projeto', desc: 'Não pautar é um dos maiores poderes do cargo. O projeto fica parado por 6 meses.',
      quem: function (G, p) { return T(p, ['pres_casa']); },
      exec: function (G, p, id) {
        var c = pais(G), b = U.byId(c.projetos, id); if (!b || b.estado !== 'tramitando') return { erro: 'Projeto indisponível.' };
        b.segurado = G.t + 6; b.proxVotacao = G.t + 6;
        if (b.autor.tipo === 'governo') { c.aprovExtra = (c.aprovExtra || 0) - 1; p.partidoRel += c.gov.coal.indexOf(p.partido) < 0 ? 3 : -6; }
        p.fama += 2; K().limites(p); return 'Projeto parado até ' + U.dataLonga(b.segurado) + '.';
      } },
    { id: 'impeachment', grupo: 'Presidência da casa', nome: 'Aceitar pedido de impeachment', pa: 2, desc: 'No Brasil, o presidente da Câmara decide sozinho se um pedido de impeachment tramita (Lei 1.079/1950).',
      quem: function (G, p) { return T(p, ['pres_casa']) && p.pais === 'br' && pais(G).pedidoImpeachment; },
      exec: function (G, p) {
        var c = pais(G);
        var opos = U.sum(c.partidos.filter(function (x) { return c.gov.coal.indexOf(x.id) < 0; }), function (x) { return x.cad; });
        var votos = Math.round(opos + (513 - opos) * U.clamp((30 - c.aprov) / 35, 0, 0.7));
        p.fama += 15;
        if (votos >= 342 && Math.round(81 * votos / 513) >= 54) {
          var vice = U.nome(c.def.lang);
          PG.mundo.noticia(G, c.id, 'Impeachment aprovado: ' + votos + ' deputados e o Senado afastam ' + c.gov.chefe + '. ' + vice + ' assume.', 'governo');
          c.gov.chefe = vice; c.gov.chefeEstado = vice; c.gov.desde = G.t; c.pedidoImpeachment = false; c.aprov = 42; p.prest += 6;
          return 'O impeachment passou (' + votos + ' votos na Câmara).';
        }
        c.pedidoImpeachment = false; p.prest -= 6; p.partidoRel -= 5; K().limites(p);
        return 'O pedido foi derrotado no plenário (' + votos + ' votos; eram necessários 342).';
      } },

    // ===== Ministro =====
    { id: 'propor_area', grupo: 'Ministério', nome: 'Elaborar projeto da pasta', pa: 2, arg: 'politica_area', desc: 'Ministros só propõem dentro da sua área, e o projeto sai como do governo, com aval do chefe de governo.',
      quem: function (G, p) { return T(p, ['ministro', 'min_junior']); },
      exec: function (G, p, arg) {
        var c = pais(G), area = p.funcao.area;
        var err = PG.leg.validar(G, c, arg.pol, arg.revogar, { executivo: true, area: area }); if (err) return { erro: err };
        var chefe = PG.mundo.partidoChefe(c), pol = PG.eco.POL[arg.pol];
        var al = PG.leg.alinhamento(pol.pos, chefe.pos, arg.revogar);
        if (al < -0.15 && U.chance(0.8)) { p.prest -= 1; K().limites(p); return 'O(a) ' + c.def.chefeGov.toLowerCase() + ' não deu aval: a proposta contraria a linha do governo.'; }
        var b = PG.leg.criar(G, c, arg.pol, arg.revogar, { tipo: 'jogador', governo: true, nome: p.nome, partido: p.partido });
        K().registro(G, p, 'Seu ministério enviou "' + PG.leg.nomeProjeto(b) + '" ao Parlamento.');
        PG.bast.repercussao(G, 'Ministério de ' + PG.AREAS[area] + ', chefiado por ' + p.nome + ', envia projeto: "' + PG.leg.nomeProjeto(b) + '".', { pol: arg.pol, revogar: arg.revogar, detalhe: PG.eco.POL[arg.pol].desc });
        return 'Projeto do governo enviado. Opinião pública: ' + U.fmt(b.apoioPublico, 0) + '% a favor.';
      } },
    { id: 'programa', grupo: 'Ministério', nome: 'Lançar programa da pasta', pa: 1, desc: 'Ação administrativa dentro da lei existente: aparece, rende votos, custa um pouco ao Tesouro.',
      quem: function (G, p) { return T(p, ['ministro', 'min_junior']); },
      exec: function (G, p) {
        var c = pais(G), area = p.funcao.area;
        var gr = { saude: { pobres: 4, apos: 4 }, educacao: { jovens: 5, serv: 3 }, social: { pobres: 6 }, trabalho: { trab: 5 }, fazenda: { merc: 4, empr: 3 }, ambiente: { verdes: 6, agro: -2 }, seguranca: { media: 4, relig: 2 }, infra: { empr: 4, trab: 3 }, comercio: { agro: 4, empr: 4 }, defesa: { relig: 2 }, costumes: { jovens: 3 }, governo: { media: 4 }, exterior: { merc: 2 } }[area] || {};
        c.extra = c.extra || {}; c.extra.def = (c.extra.def || 0) + 0.02;
        if (p.acoesMes.programa) return { erro: 'Você já lançou um programa este mês.' };
        p.acoesMes.programa = 1; c.aprovExtra = (c.aprovExtra || 0) + 0.8;
        return K().aplicaEf(G, p, { grupos: gr, fama: 3, prest: 2 });
      } },
    { id: 'audiencia', grupo: 'Ministério', nome: 'Comparecer a audiência no Parlamento', pa: 1, desc: 'Ministros são convocados a prestar contas. Ir bem rende prestígio.',
      quem: function (G, p) { return T(p, ['ministro', 'min_junior']); },
      exec: function (G, p) { return K().aplicaEf(G, p, { prest: 2, fama: 2, pop: p.rep > 50 ? 1 : -1 }); } },

    // ===== Chefe de governo =====
    { id: 'propor_gov', grupo: 'Chefia do governo', nome: 'Enviar projeto do governo', pa: 1, arg: 'politica', desc: 'O governo pode propor sobre qualquer tema, inclusive os de iniciativa privativa.',
      quem: function (G, p) { return T(p, ['chefe_gov', 'chefe_ambos']) || (T(p, ['chefe_estado']) && K().cargoDef(p.pais, (p.mandato || {}).cargo || '') && K().cargoDef(p.pais, p.mandato.cargo).poderes === 'forte'); },
      exec: function (G, p, arg) {
        var c = pais(G), err = PG.leg.validar(G, c, arg.pol, arg.revogar, { executivo: true }); if (err) return { erro: err };
        var b = PG.leg.criar(G, c, arg.pol, arg.revogar, { tipo: 'jogador', governo: true, nome: p.nome, partido: p.partido });
        K().registro(G, p, 'Governo envia "' + PG.leg.nomeProjeto(b) + '".');
        PG.bast.repercussao(G, 'Governo de ' + p.nome + ' envia ao Parlamento: "' + PG.leg.nomeProjeto(b) + '".', { pol: arg.pol, revogar: arg.revogar, peso: 0, detalhe: PG.eco.POL[arg.pol].desc });
        return 'Projeto ' + b.numero + ' enviado. Opinião pública: ' + U.fmt(b.apoioPublico, 0) + '% a favor. ' + (b.pec ? 'Exige emenda constitucional (quórum qualificado).' : '');
      } },
    { id: 'mp', grupo: 'Chefia do governo', nome: 'Editar medida provisória / decreto', pa: 2, arg: 'politica_decreto', desc: 'No Brasil: medida provisória vale na hora e caduca em 120 dias se o Congresso não aprovar. EUA: ordem executiva. Argentina: DNU. Só para o que a lei permite fazer por ato do Executivo.',
      quem: function (G, p) { var c = pais(G); return T(p, ['chefe_ambos']) && (c.def.leg.mp || c.def.leg.decreto); },
      exec: function (G, p, arg) {
        var c = pais(G), pol = PG.eco.POL[arg.pol];
        var err = PG.leg.validar(G, c, arg.pol, arg.revogar, { executivo: true }); if (err) return { erro: err };
        if (c.def.leg.mp) {
          if (pol.pec && pol.pec.indexOf(c.id) >= 0) return { erro: 'Medida provisória não pode tratar de matéria constitucional.' };
          var b = PG.leg.criar(G, c, arg.pol, arg.revogar, { tipo: 'jogador', governo: true, nome: p.nome, partido: p.partido }, { mp: true });
          K().registro(G, p, 'Você editou medida provisória: "' + PG.leg.nomeProjeto(b) + '".');
          PG.bast.repercussao(G, p.nome + ' edita medida provisória: "' + PG.leg.nomeProjeto(b) + '", em vigor imediatamente.', { pol: arg.pol, revogar: arg.revogar });
          return 'Medida provisória em vigor. O Congresso tem 120 dias para aprovar.';
        }
        if (!pol.decreto) return { erro: 'Isso exige lei aprovada pelo Congresso; não pode ser feito por ' + c.def.leg.decreto + '.' };
        var fake = { pol: arg.pol, revogar: arg.revogar, autor: { tipo: 'jogador', governo: true, nome: p.nome }, apoioPublico: PG.eco.apoioPublico(pol, arg.revogar) };
        PG.leg.aplicar(G, c, fake, false);
        if (U.chance(0.15)) { delete c.leis[arg.pol]; PG.mundo.noticia(G, c.id, 'Justiça federal suspende o ' + c.def.leg.decreto + ' sobre ' + pol.nome.toLowerCase() + '.', 'leg'); return 'Assinado, mas um juiz suspendeu os efeitos.'; }
        PG.mundo.noticia(G, c.id, p.nome + ' assina ' + c.def.leg.decreto + ': ' + (arg.revogar ? 'revoga ' : '') + pol.nome.toLowerCase() + '.', 'lei');
        return 'Assinado: ' + pol.nome + '.';
      } },
    { id: 'coalizao', grupo: 'Chefia do governo', nome: 'Reforma ministerial', pa: 2, arg: 'partido_coal', desc: 'Traz um partido para o governo em troca de ministérios, ou o tira. É assim que se forma maioria no presidencialismo de coalizão.',
      quem: function (G, p) { return T(p, ['chefe_gov', 'chefe_ambos']); },
      exec: function (G, p, pid) {
        var c = pais(G), pa = U.byId(c.partidos, pid);
        if (pid === p.partido) return { erro: 'É o seu partido.' };
        var i = c.gov.coal.indexOf(pid);
        if (i >= 0) { c.gov.coal.splice(i, 1); c.gov.ministros = PG.mundo.montaMinisterio(G, c); return pa.sigla + ' deixa o governo. Base: ' + PG.mundo.cadeirasCoal(c) + ' cadeiras.'; }
        var dist = PG.eleicoes.dist(pa.pos, U.byId(c.partidos, p.partido).pos);
        var ch = pa.ideo === 'centrao' ? 0.85 : U.clamp(1 - dist / 180, 0.05, 0.8);
        if (U.rand() > ch) return pa.sigla + ' recusou entrar no governo.';
        c.gov.coal.push(pid); c.gov.ministros = PG.mundo.montaMinisterio(G, c); c.aprovExtra = (c.aprovExtra || 0) - 1;
        PG.mundo.noticia(G, c.id, pa.sigla + ' entra no governo e ganha ministérios.', 'governo');
        return pa.sigla + ' entra no governo. Base: ' + PG.mundo.cadeirasCoal(c) + ' de ' + c.def.camara.total + ' cadeiras.';
      } },
    { id: 'orcamento', grupo: 'Chefia do governo', nome: 'Montar e enviar o orçamento anual', pa: 2, arg: 'orcamento', desc: 'Obrigação legal todo ano. Você define o gasto de cada área e o peso de cada imposto; o Parlamento vota.',
      quem: function (G, p) { return T(p, ['chefe_gov', 'chefe_ambos']) && p.orcamentoAno !== U.ano(G.t); },
      exec: function (G, p, valores) { var r = PG.orc.enviar(G, valores || {}); return r.erro ? r : r.msg; } },
    { id: 'campanha_regional', grupo: 'Campanha', nome: 'Fazer campanha numa região', pa: 1, custo: 40, arg: 'regiao', desc: 'Comícios, carreatas e tempo de TV concentrados num estado ou região. Decisivo nos estados-pêndulo.',
      quem: function (G, p) { if (!campanhaAberta(G, p)) return false; var d = K().cargoDef(p.pais, p.candidatura.cargo); return (d.tipo === 'chefe_ambos' || d.tipo === 'chefe_estado') && !!PG.mapa.regioes(pais(G)); },
      exec: function (G, p, reg) { p.campRegiao = p.campRegiao || {}; p.campRegiao[reg] = Math.min(60, (p.campRegiao[reg] || 0) + 12); p.fama += 1; var r = PG.mapa.regioes(pais(G)).filter(function (x) { return x.id === reg; })[0]; return 'Campanha em ' + r.nome + ': presença ' + p.campRegiao[reg] + '/60.'; } },
    { id: 'ministerio', grupo: 'Chefia do governo', nome: 'Nomear ou trocar ministros', pa: 1, arg: 'ministerio', desc: 'Escolha quem comanda cada pasta. Político de partido aliado amarra o apoio da bancada; técnico agrada o mercado e irrita a base. Quem é demitido guarda rancor.',
      quem: function (G, p) { return T(p, ['chefe_gov', 'chefe_ambos']); },
      exec: function (G, p, arg) { var r = PG.elenco.nomearMinistro(G, arg.area, arg.npc); return r.erro ? r : r.msg; } },
    { id: 'impeachment_pedido', grupo: 'Mandato legislativo', nome: 'Protocolar pedido de impeachment', pa: 2, desc: 'Acusa o presidente de crime de responsabilidade. O presidente da Câmara decide se abre; depois são 2/3 na Câmara e 2/3 no Senado. Só prospera com governo impopular.',
      quem: function (G, p) { var c = pais(G); return c.def.sistema === 'presidencial' && T(p, ['leg_nac', 'leg_sup']) && c.gov.coal.indexOf(p.partido) < 0; },
      exec: function (G, p) { var r = PG.elenco.pedirImpeachment(G); return r.erro ? r : r.msg; } },
    { id: 'mocao_censura', grupo: 'Mandato legislativo', nome: 'Apresentar moção de censura', pa: 2, desc: 'Derruba o governo se tiver maioria absoluta. Na Alemanha é construtiva: precisa eleger outro chanceler ao mesmo tempo.',
      quem: function (G, p) { var c = pais(G); return c.def.sistema !== 'presidencial' && T(p, ['leg_nac']) && c.gov.coal.indexOf(p.partido) < 0; },
      exec: function (G, p) { var r = PG.elenco.mocaoCensura(G); return r.erro ? r : r.msg; } },
    { id: 'pronunciamento', grupo: 'Chefia do governo', nome: 'Pronunciamento em cadeia nacional', pa: 1, desc: 'Fala à nação em rádio e TV.',
      quem: function (G, p) { return T(p, ['chefe_gov', 'chefe_ambos', 'chefe_estado']); },
      exec: function (G, p) { var c = pais(G), d = U.rint(-2, 4) + (p.rep > 60 ? 1 : 0); c.aprovExtra = (c.aprovExtra || 0) + d; p.fama += 2; K().limites(p); return d >= 0 ? 'Boa repercussão (+' + d + ' na aprovação).' : 'Panelaço durante a fala (' + d + ' na aprovação).'; } },
    { id: 'pressionar_bc', grupo: 'Chefia do governo', nome: 'Pressionar o banco central a cortar juros', pa: 1, desc: 'Só funciona onde o BC não é autônomo. Juros caem, mas a inflação sobe e o mercado reage mal.',
      quem: function (G, p) { return T(p, ['chefe_gov', 'chefe_ambos']) && !pais(G).euro; },
      exec: function (G, p) { var c = pais(G); if (c.bcAutonomo) return { erro: 'O ' + c.def.bc + ' é autônomo por lei: diretores têm mandato fixo e não podem ser demitidos por discordância.' }; c.pressaoBC = G.t + 6; c.confExtra = (c.confExtra || 0) - 8; return 'O ' + c.def.bc + ' cede à pressão. Mercado vê risco inflacionário.'; } },
    { id: 'viagem', grupo: 'Política externa', nome: 'Visita de Estado', pa: 1, arg: 'pais', desc: 'Melhora a relação bilateral e o seu prestígio internacional.',
      quem: function (G, p) { return T(p, ['chefe_gov', 'chefe_ambos', 'chefe_estado']) || (T(p, ['ministro']) && p.funcao.area === 'exterior'); },
      exec: function (G, p, id) { var c = pais(G), o = PG.mundo.pais(G, id); c.rel[id] = U.clamp((c.rel[id] || 0) + 8, -100, 100); o.rel[c.id] = U.clamp((o.rel[c.id] || 0) + 8, -100, 100); p.prest += 2; K().limites(p); PG.mundo.noticia(G, c.id, p.nome + ' visita ' + o.def.nome + '.', 'mundo'); return 'Relação com ' + o.def.nome + ': ' + Math.round(c.rel[id]) + '.'; } },
    { id: 'acordo', grupo: 'Política externa', nome: 'Assinar acordo comercial', pa: 2, arg: 'pais', desc: 'Exige boa relação. Membros da UE não negociam sozinhos: comércio é competência exclusiva da União.',
      quem: function (G, p) { return T(p, ['chefe_gov', 'chefe_ambos']) || (T(p, ['ministro']) && ['exterior', 'comercio'].indexOf(p.funcao.area) >= 0); },
      exec: function (G, p, id) {
        var c = pais(G), o = PG.mundo.pais(G, id);
        if (c.ue) return { erro: 'Política comercial é competência exclusiva da UE (art. 3º do TFUE).' };
        c.acordos = c.acordos || {};
        if (c.acordos[id]) return { erro: 'Já existe acordo com ' + o.def.nome + '.' };
        if ((o.rel[c.id] || 0) < 25) return 'O governo de ' + o.def.nome + ' não aceitou negociar (relação ' + Math.round(o.rel[c.id] || 0) + ').';
        c.acordos[id] = G.t; c.extra = c.extra || {}; c.extra.pib = (c.extra.pib || 0) + Math.min(0.15, o.eco.pib / 60000);
        o.extra = o.extra || {}; o.extra.pib = (o.extra.pib || 0) + 0.05;
        K().aplicaEf(G, p, { grupos: { agro: 5, empr: 2, trab: -2 }, prest: 3 }, true);
        PG.mundo.noticia(G, c.id, c.def.nome + ' e ' + o.def.nome + ' assinam acordo de livre comércio.', 'mundo');
        return 'Acordo assinado com ' + o.def.nome + '.';
      } },
    { id: 'sancoes', grupo: 'Política externa', nome: 'Impor sanções', pa: 2, arg: 'pais', desc: 'Sanções econômicas contra outro governo. A relação despenca.',
      quem: function (G, p) { return T(p, ['chefe_gov', 'chefe_ambos']); },
      exec: function (G, p, id) { var c = pais(G), o = PG.mundo.pais(G, id); o.rel[c.id] = -60; c.rel[id] = -60; o.confExtra = (o.confExtra || 0) - 6; o.aprovExtra = (o.aprovExtra || 0) + 3; PG.mundo.noticia(G, c.id, c.def.nome + ' anuncia sanções contra ' + o.def.nome + '.', 'mundo'); return 'Sanções em vigor. ' + o.def.nome + ' promete retaliar.'; } },
    { id: 'dissolver', grupo: 'Chefia do governo', nome: 'Dissolver o Parlamento', pa: 2, desc: 'Convoca eleições antecipadas. Em Portugal é poder do Presidente; no Reino Unido e na Espanha, o chefe de governo pede a dissolução. A Alemanha não permite livremente.',
      quem: function (G, p) { var c = pais(G); return (T(p, ['chefe_gov']) && ['uk', 'es'].indexOf(c.id) >= 0) || (T(p, ['chefe_estado']) && ['pt', 'it', 'fr'].indexOf(c.id) >= 0); },
      exec: function (G, p) { var c = pais(G); c.eleicoes.legislativa = G.t + 2; PG.mundo.noticia(G, c.id, p.nome + ' dissolve o Parlamento. Eleições em ' + U.dataLonga(G.t + 2) + '.', 'governo'); return 'Eleições antecipadas marcadas para ' + U.dataLonga(G.t + 2) + '.'; } },
    { id: 'art493', grupo: 'Chefia do governo', nome: 'Usar o artigo 49.3', pa: 2, arg: 'projeto', desc: 'Aprova o texto sem votação na Assembleia, mas abre caminho para uma moção de censura.',
      quem: function (G, p) { return p.pais === 'fr' && T(p, ['chefe_gov']); },
      exec: function (G, p, id) {
        var c = pais(G), b = U.byId(c.projetos, id); if (!b || b.estado !== 'tramitando') return { erro: 'Projeto indisponível.' };
        var opos = U.sum(c.partidos.filter(function (x) { return c.gov.coal.indexOf(x.id) < 0; }), function (x) { return x.cad; });
        var censura = Math.round(opos * U.clamp(0.55 + (40 - c.aprov) / 100, 0.3, 0.95));
        PG.leg.promulgar(G, c, b, 'Adotada pelo artigo 49.3.');
        if (censura >= 289) { PG.mundo.noticia(G, c.id, 'Moção de censura aprovada com ' + censura + ' votos. O governo cai.', 'governo'); K().perdeChefeGov(G, p, c, 'Moção de censura.'); PG.mundo.formaGoverno(G, c, 'Após a censura,'); return 'O texto passou, mas a moção de censura derrubou seu governo (' + censura + ' votos).'; }
        return 'Texto adotado. A moção de censura teve ' + censura + ' votos (precisava de 289).';
      } },
    { id: 'nomear_pm', grupo: 'Chefia do Estado', nome: 'Nomear primeiro-ministro', pa: 1, arg: 'partido', desc: 'Na França o Presidente escolhe o PM, que precisa sobreviver a moções de censura na Assembleia.',
      quem: function (G, p) { return p.pais === 'fr' && tipoMandato(p) === 'chefe_estado'; },
      exec: function (G, p, pid) { var c = pais(G), pa = U.byId(c.partidos, pid); c.gov.chefePartido = pid; c.gov.chefe = pa.lider; c.gov.desde = G.t; PG.mundo.coalizaoPresidencial(G, c, pid); PG.mundo.noticia(G, c.id, p.nome + ' nomeia ' + pa.lider + ' (' + pa.sigla + ') primeiro(a)-ministro(a).', 'governo'); return pa.lider + ' é o(a) novo(a) primeiro(a)-ministro(a).'; } },
    { id: 'magisterio', grupo: 'Chefia do Estado', nome: 'Usar a "magistratura de influência"', pa: 1, desc: 'Presidentes moderadores (Portugal, Itália, Alemanha) influenciam pela palavra, sem governar.',
      quem: function (G, p) { return tipoMandato(p) === 'chefe_estado' || (p.funcao && K().cargoDef(p.pais, p.funcao.cargo).tipo === 'chefe_estado'); },
      exec: function (G, p) { return K().aplicaEf(G, p, { pop: 2, prest: 2, rep: 1 }); } },

    // ===== União Europeia =====
    { id: 'ue_iniciativa', grupo: 'Parlamento Europeu', nome: 'Pedir iniciativa legislativa à Comissão', pa: 2, arg: 'politica_ue', desc: 'Eurodeputados não propõem leis: pedem à Comissão (art. 225 do TFUE), que decide se propõe.',
      quem: function (G, p) { return K().tem(p, 'eurodeputado'); },
      exec: function (G, p, arg) {
        var pol = PG.eco.POLUE[arg.pol];
        if (!arg.revogar && G.ue.leis[arg.pol]) return { erro: 'Já está em vigor.' };
        if (G.ue.projetos.some(function (b) { return b.pol === arg.pol && b.estado === 'tramitando'; })) return { erro: 'Já em tramitação.' };
        var ideo = U.byId(PG.IDEOLOGIAS, G.ue.comissaoIdeo), al = PG.leg.alinhamento(pol.pos, ideo.pos, arg.revogar);
        var ch = U.clamp(0.25 + al * 0.6 + p.prest / 300, 0.05, 0.85);
        if (U.rand() > ch) return 'A Comissão respondeu que não vai propor agora (chance estimada ' + U.fmt(ch * 100, 0) + '%).';
        var b = PG.leg.criarUE(G, arg.pol, arg.revogar, { tipo: 'jogador', nome: p.nome });
        p.prest += 3; K().limites(p);
        return 'A Comissão aceitou e apresentou a proposta. Votação no Parlamento Europeu em ' + U.dataLonga(b.proxVotacao) + '.';
      } },
    { id: 'ue_relatorio', grupo: 'Parlamento Europeu', nome: 'Ser relator(a) de um dossiê', pa: 1, arg: 'projeto_ue', desc: 'Negocia o texto entre os grupos políticos e no "trílogo" com Conselho e Comissão.',
      quem: function (G, p) { return K().tem(p, 'eurodeputado'); },
      exec: function (G, p, id) { var b = U.byId(G.ue.projetos, id); if (!b || b.estado !== 'tramitando') return { erro: 'Indisponível.' }; var pos = PG.eco.POLUE[b.pol].pos; var al = PG.leg.alinhamento(pos, p.pos); G.ue.grupos.forEach(function (g) { b.apoios[g.id] = (b.apoios[g.id] || 0) + (al > 0 ? 0.3 : -0.3); }); p.prest += 3; p.fama += 2; K().limites(p); return 'Você é relator(a). Parecer ' + (al > 0 ? 'favorável' : 'contrário') + '.'; } },
    { id: 'ue_propor', grupo: 'Comissão Europeia', nome: 'Propor legislação europeia', pa: 2, arg: 'politica_ue', desc: 'A Comissão tem o monopólio da iniciativa legislativa na UE. Comissários propõem na sua pasta; a presidência, em qualquer tema.',
      quem: function (G, p) { return K().tem(p, 'comissario') || K().tem(p, 'pres_comissao'); },
      exec: function (G, p, arg) {
        var pol = PG.eco.POLUE[arg.pol];
        if (K().tem(p, 'comissario') && !K().tem(p, 'pres_comissao') && p.funcao.areaUE !== pol.area) return { erro: 'Fora da sua pasta (' + p.funcao.areaUE + ').' };
        if (!arg.revogar && G.ue.leis[arg.pol]) return { erro: 'Já em vigor.' };
        if (G.ue.projetos.some(function (b) { return b.pol === arg.pol && b.estado === 'tramitando'; })) return { erro: 'Já em tramitação.' };
        PG.leg.criarUE(G, arg.pol, arg.revogar, { tipo: 'jogador', nome: p.nome }); p.prest += 2; K().limites(p);
        return 'Proposta adotada pelo Colégio de Comissários e enviada ao Parlamento e ao Conselho.';
      } },
    { id: 'ue_cimeira', grupo: 'Conselho Europeu', nome: 'Costurar acordo numa cimeira', pa: 1, arg: 'projeto_ue', desc: 'O presidente do Conselho Europeu media entre os 27 chefes de governo.',
      quem: function (G, p) { return K().tem(p, 'pres_conselho') || K().tem(p, 'pres_comissao'); },
      exec: function (G, p, id) { var b = U.byId(G.ue.projetos, id); if (!b) return { erro: 'Indisponível.' }; PG.mundo.membrosUE(G).forEach(function (m) { b.apoios['pais_' + m.id] = (b.apoios['pais_' + m.id] || 0) + 0.5; }); p.prest += 2; K().limites(p); return 'Os chefes de governo sinalizam apoio.'; } },

    // ===== Defesa jurídica =====
    { id: 'def_advogados', grupo: 'Defesa jurídica', nome: 'Contratar criminalistas', pa: 1, custo: 0, desc: 'Escritório de defesa de primeira linha (120 mil). Reduz a chance de condenação.',
      quem: function (G, p) { return !!p.investigacao; }, exec: function (G, p) { var r = PG.bast.defesa(G, 'advogados'); return r.erro ? r : r.msg; } },
    { id: 'def_publico', grupo: 'Defesa jurídica', nome: 'Negar tudo em público', pa: 1, desc: 'Falar em perseguição política. Funciona melhor com reputação alta.',
      quem: function (G, p) { return !!p.investigacao; }, exec: function (G, p) { return PG.bast.defesa(G, 'publico').msg; } },
    { id: 'def_interferir', grupo: 'Defesa jurídica', nome: 'Trocar o comando da polícia e da procuradoria', pa: 2, desc: 'Esfria a investigação, mas é vista como interferência e pode abrir processo de impeachment.',
      quem: function (G, p) { return !!p.investigacao && K().ehChefeGoverno(p, pais(G)); }, exec: function (G, p) { var r = PG.bast.defesa(G, 'interferir'); return r.erro ? r : r.msg; } },
    { id: 'def_delatar', grupo: 'Defesa jurídica', nome: 'Fazer delação premiada', pa: 2, desc: 'Confessar e entregar quem participou. Evita a prisão, mas encerra a carreira e cria inimigos.',
      quem: function (G, p) { return !!p.investigacao && p.investigacao.fase !== 'imprensa'; }, exec: function (G, p) { return PG.bast.defesa(G, 'delatar').msg; } },

    // ===== Organizações internacionais =====
    { id: 'onu_resolucao', grupo: 'ONU', nome: 'Levar crise ao Conselho de Segurança', pa: 2, desc: 'Resolução precisa de 9 votos e nenhum veto dos 5 permanentes.',
      quem: function (G, p) { return K().tem(p, 'org_onu'); },
      exec: function (G, p) {
        var vetos = ['us', 'ru', 'cn', 'uk', 'fr'].filter(function () { return U.chance(G.global.tensao / 220); });
        if (vetos.length) { p.prest -= 1; K().limites(p); return 'Resolução vetada por ' + vetos.map(function (v) { return PG.mundo.pais(G, v).def.nome; }).join(' e ') + '.'; }
        G.global.tensao -= 12; p.prest += 5; p.fama += 4; K().limites(p);
        PG.mundo.noticia(G, 'mundo', 'Conselho de Segurança aprova resolução proposta pelo Secretário-Geral ' + p.nome + '.', 'mundo');
        return 'Resolução aprovada. Tensão internacional cai.';
      } },
    { id: 'onu_mediar', grupo: 'ONU', nome: 'Mediar conflito ("bons ofícios")', pa: 1, desc: 'Conversas discretas entre as partes.',
      quem: function (G, p) { return K().tem(p, 'org_onu'); },
      exec: function (G, p) { var ok = U.chance(0.45); if (ok) { G.global.tensao -= 6; p.prest += 3; } K().limites(p); return ok ? 'Cessar-fogo temporário acordado.' : 'As partes não aceitaram sentar à mesa.'; } },
    { id: 'onu_paz', grupo: 'ONU', nome: 'Propor missão de paz', pa: 2, desc: 'Capacetes azuis dependem de mandato do Conselho e de tropas cedidas pelos países (o Brasil liderou a MINUSTAH no Haiti, 2004–2017).',
      quem: function (G, p) { return K().tem(p, 'org_onu'); },
      exec: function (G, p) { G.global.tensao -= 4; p.prest += 3; K().limites(p); PG.mundo.noticia(G, 'mundo', 'ONU aprova nova missão de paz.', 'mundo'); return 'Missão aprovada.'; } },
    { id: 'onu_cop', grupo: 'ONU', nome: 'Convocar cúpula do clima', pa: 1, desc: 'Pressiona países por metas de emissão (como o Acordo de Paris, 2015).',
      quem: function (G, p) { return K().tem(p, 'org_onu'); },
      exec: function (G, p) { p.prest += 2; p.fama += 2; K().limites(p); PG.mundo.noticia(G, 'mundo', 'Cúpula do clima convocada pela ONU termina com novas metas voluntárias.', 'mundo'); return 'Compromissos anunciados.'; } },
    { id: 'otan_gasto', grupo: 'OTAN', nome: 'Cobrar a meta de gasto militar', pa: 1, desc: 'Pressiona aliados a gastar mais em defesa.',
      quem: function (G, p) { return K().tem(p, 'org_otan'); },
      exec: function (G, p) { PG.mundo.todos(G).forEach(function (c) { if (c.otan) { c.extra = c.extra || {}; c.extra.def = (c.extra.def || 0) + 0.05; } }); p.prest += 2; K().limites(p); return 'Aliados prometem elevar gastos.'; } },
    { id: 'otan_dissuasao', grupo: 'OTAN', nome: 'Reforçar o flanco leste', pa: 2, desc: 'Exercícios e tropas nos países bálticos e na Polônia.',
      quem: function (G, p) { return K().tem(p, 'org_otan'); },
      exec: function (G, p) { G.global.tensao += U.chance(0.5) ? -6 : 4; p.prest += 3; K().limites(p); return 'Tropas deslocadas. Tensão: ' + Math.round(G.global.tensao) + '.'; } },
    { id: 'otan_adesao', grupo: 'OTAN', nome: 'Abrir processo de adesão', pa: 2, desc: 'Novos membros precisam da aprovação unânime dos aliados (Suécia e Finlândia entraram em 2023–2024).',
      quem: function (G, p) { return K().tem(p, 'org_otan'); },
      exec: function (G, p) { var ok = U.chance(0.35); G.global.tensao += 6; if (ok) p.prest += 5; K().limites(p); return ok ? 'Todos os aliados ratificaram.' : 'Um aliado bloqueou a adesão.'; } },
    { id: 'fmi_resgate', grupo: 'FMI', nome: 'Aprovar programa de resgate', pa: 2, arg: 'pais', desc: 'Empréstimo com condicionalidade: o país recebe dólares e precisa fazer ajuste fiscal.',
      quem: function (G, p) { return K().tem(p, 'org_fmi'); },
      exec: function (G, p, id) { var o = PG.mundo.pais(G, id); if (o.eco.conf > 45) return { erro: o.def.nome + ' não está em crise (confiança ' + Math.round(o.eco.conf) + ').' }; o.confExtra = (o.confExtra || 0) + 18; o.extra = o.extra || {}; o.extra.def = (o.extra.def || 0) - 1; o.aprovExtra = (o.aprovExtra || 0) - 6; p.prest += 4; K().limites(p); PG.mundo.noticia(G, id, 'FMI aprova programa para ' + o.def.nome + '. Protestos contra o ajuste.', 'mundo'); return 'Programa aprovado.'; } },
    { id: 'fmi_alerta', grupo: 'FMI', nome: 'Publicar alerta sobre riscos globais', pa: 1, desc: 'O World Economic Outlook move mercados.',
      quem: function (G, p) { return K().tem(p, 'org_fmi'); },
      exec: function (G, p) { p.fama += 3; p.prest += 1; K().limites(p); return 'Relatório repercute.'; } },
    { id: 'fmi_cotas', grupo: 'FMI', nome: 'Reformar as cotas de voto', pa: 2, desc: 'Dar mais peso aos emergentes, como pedem os BRICS. Precisa de 85% dos votos, e os EUA têm veto (16,5%).',
      quem: function (G, p) { return K().tem(p, 'org_fmi'); },
      exec: function (G, p) { var ok = U.chance(0.25); ['br', 'in', 'cn', 'za', 'mx'].forEach(function (id) { var o = PG.mundo.pais(G, id); if (o && ok) o.confExtra = (o.confExtra || 0) + 3; }); if (ok) p.prest += 6; K().limites(p); return ok ? 'Reforma aprovada.' : 'Os EUA não aprovaram.'; } },
    { id: 'bm_infra', grupo: 'Banco Mundial', nome: 'Financiar infraestrutura em países pobres', pa: 1, desc: 'Empréstimos de longo prazo e juros baixos.',
      quem: function (G, p) { return K().tem(p, 'org_bm'); },
      exec: function (G, p) { ['za', 'in', 'co'].forEach(function (id) { var o = PG.mundo.pais(G, id); o.extra.pib = (o.extra.pib || 0) + 0.1; }); p.prest += 2; K().limites(p); return 'Programas aprovados.'; } },
    { id: 'bm_clima', grupo: 'Banco Mundial', nome: 'Lançar fundo de adaptação climática', pa: 1, desc: '',
      quem: function (G, p) { return K().tem(p, 'org_bm'); },
      exec: function (G, p) { p.prest += 2; p.fama += 2; K().limites(p); return 'Fundo lançado.'; } },
    { id: 'omc_rodada', grupo: 'OMC', nome: 'Lançar rodada de negociações', pa: 2, desc: 'Precisa de consenso entre 166 membros (a Rodada Doha, de 2001, nunca terminou).',
      quem: function (G, p) { return K().tem(p, 'org_omc'); },
      exec: function (G, p) { var ok = U.chance(0.15); if (ok) { G.global.choques.push({ id: 'rodada', nome: 'Acordo comercial global', pib: 0.3, inf: -0.2, ate: G.t + 24 }); p.prest += 10; PG.mundo.noticia(G, 'mundo', 'Acordo histórico na OMC reduz tarifas no mundo.', 'mundo'); } K().limites(p); return ok ? 'Acordo fechado!' : 'Sem consenso: Índia e EUA bloquearam.'; } },
    { id: 'omc_painel', grupo: 'OMC', nome: 'Instalar painel contra tarifas', pa: 1, desc: 'Solução de controvérsias. O Órgão de Apelação está paralisado desde 2019 por bloqueio americano.',
      quem: function (G, p) { return K().tem(p, 'org_omc'); },
      exec: function (G, p) { p.prest += 2; K().limites(p); return 'Painel instalado. A decisão pode demorar anos.'; } },
    { id: 'oms_emergencia', grupo: 'OMS', nome: 'Declarar emergência sanitária internacional', pa: 1, desc: 'Coordena a resposta global a uma epidemia.',
      quem: function (G, p) { return K().tem(p, 'org_oms'); },
      exec: function (G, p) { var pand = G.global.choques.filter(function (c) { return c.id === 'pandemia'; })[0]; if (!pand) { p.rep -= 3; K().limites(p); return 'Sem surto relevante: a declaração foi vista como alarmista.'; } pand.pib *= 0.7; pand.des *= 0.7; p.prest += 6; K().limites(p); return 'Resposta coordenada reduz o impacto da pandemia.'; } },
    { id: 'oms_vacina', grupo: 'OMS', nome: 'Campanha global de vacinação', pa: 1, desc: '',
      quem: function (G, p) { return K().tem(p, 'org_oms'); },
      exec: function (G, p) { p.prest += 2; p.fama += 2; K().limites(p); return 'Campanha lançada.'; } }
  ];

  function tipoMandato(p) { return p.mandato ? K().cargoDef(p.pais, p.mandato.cargo).tipo : null; }

  function disponiveis(G) {
    var p = G.jogador;
    return A.filter(function (a) { try { return a.quem(G, p); } catch (e) { return false; } });
  }

  function executar(G, id, arg) {
    var p = G.jogador, a = U.byId(A, id);
    if (!a || !a.quem(G, p)) return { erro: 'Seu cargo atual não permite essa ação.' };
    if (p.pa < a.pa) return { erro: 'Sem agenda disponível este mês (pontos de ação).' };
    if (a.custo && p.fundos < a.custo) return { erro: 'Fundos insuficientes (precisa de ' + a.custo + ' mil).' };
    p.acoesMes = p.acoesMes || {};
    var r = a.exec(G, p, arg);
    if (r && r.erro) return r;
    p.pa -= a.pa; if (a.custo) p.fundos -= a.custo;
    K().limites(p);
    return { msg: r || 'Feito.' };
  }

  return { LISTA: A, disponiveis: disponiveis, executar: executar };
})();
