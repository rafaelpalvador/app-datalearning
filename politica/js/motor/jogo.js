/* Controle do jogo: novo jogo, avanço do tempo, salvar e carregar. */
PG.jogo = (function () {
  var U = PG.util, CHAVE = 'pg_politica_save_v1';

  function novo(opts) {
    var seed = opts.seed != null ? opts.seed : Math.floor(Math.random() * 1e9);
    var G = PG.mundo.criar(seed);
    PG.carreira.novoJogador(G, opts);
    PG.bast.iniciar(G, G.paises[opts.pais]);
    PG.sis.iniciaJogador(G.jogador); for (var k in G.paises) { PG.sis.iniciaPais(G.paises[k]); PG.jud.iniciar(G, G.paises[k]); }
    PG.elenco.aplicar(G, G.paises[opts.pais]);
    G.dificuldade = opts.dificuldade || 'normal'; G.dicaInicio = 0;
    PG.meta.aplicaCenario(G, opts.cenario || 'atual');
    PG.mundo.noticia(G, opts.pais, 'Janeiro de 2027. ' + (G.paises[opts.pais].cenario || '') + ' Começa a carreira de ' + opts.nome + '.', 'jogador');
    return G;
  }

  // Encerra o mês atual: resolve tudo e avança para o próximo
  function avancar(G) {
    var p = G.jogador;
    var antes = { pop: p.pop, prest: p.prest, fama: p.fama, cargos: PG.carreira.tituloAtual(p) };
    p.paUsado = Math.max(0, (p.paMax || 3) - (p.pa || 0)); p.paSobra = Math.max(0, p.pa || 0);
    PG.mundo.mes(G);
    G.t++;
    PG.carreira.mes(G);
    PG.bast.mes(G);
    PG.elenco.mes(G);
    PG.sis.mes(G);
    PG.jud.mes(G);
    PG.crise.mes(G);
    PG.vida.mes(G);
    PG.atores.mes(G);
    PG.geo.mes(G);
    var c = G.paises[p.pais];
    if (G.t % 4 === 2 && !PG.carreira.ehChefeGoverno(p, c) && PG.ia.usa('leisNPC')) PG.leisCustom.leiDoGoverno(G, c);
    G.acontecimentos = (G.acontecimentos || []).filter(function (a) { return !a.resolvido && G.t - a.t < 3; });
    PG.eventos.mes(G);
    PG.corrida.mes(G);
    PG.imprensa.redacaoMes(G);
    if (PG.ia.usa('mestre')) PG.mestre.gerarMes(G);
    PG.meta.mes(G);
    var resumo = { t: G.t, pop: p.pop - antes.pop, prest: p.prest - antes.prest, fama: p.fama - antes.fama, mudouCargo: antes.cargos !== PG.carreira.tituloAtual(p) };
    G.ultimoResumo = resumo;
    return resumo;
  }

  function salvar(G) {
    try { localStorage.setItem(CHAVE, JSON.stringify(G)); return true; } catch (e) { return false; }
  }
  function carregar() {
    try {
      var s = localStorage.getItem(CHAVE); if (!s) return null;
      var G = JSON.parse(s); PG.G = G; PG.mundo.anexarTodos(G); PG.leisCustom.registrarTodas(G); compat(G); return G;
    } catch (e) { return null; }
  }
  function apagar() { try { localStorage.removeItem(CHAVE); } catch (e) { /* sem armazenamento */ } }
  function exportar(G) { return btoa(unescape(encodeURIComponent(JSON.stringify(G)))); }
  function importar(txt) { var G = JSON.parse(decodeURIComponent(escape(atob(txt.trim())))); PG.G = G; PG.mundo.anexarTodos(G); PG.leisCustom.registrarTodas(G); compat(G); return G; }
  // saves antigos ganham os sistemas novos
  function compat(G) { if (G.jogador) PG.sis.iniciaJogador(G.jogador); for (var k in G.paises) PG.sis.iniciaPais(G.paises[k]); }

  return { novo: novo, avancar: avancar, salvar: salvar, carregar: carregar, apagar: apagar, exportar: exportar, importar: importar };
})();
