/* Interface do Mandato: renderização com innerHTML e delegação de eventos. */
PG.ui = (function () {
  var U = PG.util, K = PG.carreira, esc = U.esc;
  var UI = { aba: 'gabinete', casa: 'camara', filtroNoticias: 'pais', modal: null, ecoPais: null, encArea: 'ideologias', plMostrar: 'ativos', polArea: 'todas', polBusca: '' };
  var NJ = null; // formulário de novo jogo
  var raiz;

  // ================= utilidades visuais =================
  function sparkline(vals, opts) {
    opts = opts || {};
    if (!vals || vals.length < 2) return '<svg viewBox="0 0 120 40"></svg>';
    var v = vals.slice(-60), w = 120, h = 40, pad = 4;
    var mn = Math.min.apply(null, v), mx = Math.max.apply(null, v);
    if (opts.ref != null) { mn = Math.min(mn, opts.ref); mx = Math.max(mx, opts.ref); }
    if (mx - mn < 0.5) { mx += 0.25; mn -= 0.25; }
    var x = function (i) { return pad + i * (w - pad * 2) / (v.length - 1); };
    var y = function (val) { return h - pad - (val - mn) / (mx - mn) * (h - pad * 2); };
    var d = v.map(function (val, i) { return (i ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(val).toFixed(1); }).join(' ');
    var area = d + ' L' + x(v.length - 1).toFixed(1) + ' ' + (h - pad) + ' L' + x(0).toFixed(1) + ' ' + (h - pad) + ' Z';
    var ref = opts.ref != null ? '<line x1="' + pad + '" x2="' + (w - pad) + '" y1="' + y(opts.ref).toFixed(1) + '" y2="' + y(opts.ref).toFixed(1) + '" stroke="var(--ink-3)" stroke-dasharray="2 3" stroke-width="1"/>' : '';
    var cor = opts.cor || 'var(--accent)';
    return '<svg viewBox="0 0 ' + w + ' ' + h + '" preserveAspectRatio="none" aria-hidden="true">' + ref +
      '<path d="' + area + '" fill="' + cor + '" fill-opacity=".12" stroke="none"/>' +
      '<path d="' + d + '" fill="none" stroke="' + cor + '" stroke-width="1.6" vector-effect="non-scaling-stroke"/>' +
      '<circle cx="' + x(v.length - 1).toFixed(1) + '" cy="' + y(v[v.length - 1]).toFixed(1) + '" r="2.6" fill="' + cor + '"/></svg>';
  }

  // Hemiciclo: cadeiras em fileiras semicirculares, partidos ordenados da esquerda para a direita
  function hemiciclo(partidos, total, destaque, opts) {
    opts = opts || {};
    var ps = partidos.filter(function (p) { return p.n > 0; }).sort(function (a, b) { return a.e - b.e; });
    var soma = U.sum(ps, function (p) { return p.n; });
    total = soma;
    if (!total) return '';
    var linhas = Math.max(3, Math.min(14, Math.round(Math.sqrt(total / 4.5))));
    var r0 = 0.38, r1 = 1;
    var raios = []; for (var i = 0; i < linhas; i++) raios.push(r0 + (r1 - r0) * i / (linhas - 1));
    var somaR = U.sum(raios);
    var porLinha = raios.map(function (r) { return Math.max(1, Math.round(total * r / somaR)); });
    var dif = total - U.sum(porLinha); porLinha[linhas - 1] += dif;
    var seats = [];
    raios.forEach(function (r, li) {
      var n = porLinha[li];
      for (var k = 0; k < n; k++) { var ang = Math.PI - (n === 1 ? Math.PI / 2 : k * Math.PI / (n - 1)); seats.push({ ang: ang, r: r }); }
    });
    seats.sort(function (a, b) { return b.ang - a.ang || a.r - b.r; });
    var W = 200, H = 108, cx = 100, cy = 102, R = 96;
    var raio = Math.max(0.9, Math.min(4.2, 92 / (linhas * 2.6) * (1 / Math.max(1, Math.sqrt(total / 180)))));
    raio = Math.min(raio, (R * (r1 - r0) / linhas) * 0.42);
    var idx = 0, out = '';
    ps.forEach(function (p) {
      for (var j = 0; j < p.n && idx < seats.length; j++, idx++) {
        var s = seats[idx];
        var x = cx + Math.cos(s.ang) * s.r * R, y = cy - Math.sin(s.ang) * s.r * R;
        out += '<circle cx="' + x.toFixed(2) + '" cy="' + y.toFixed(2) + '" r="' + raio.toFixed(2) + '" fill="' + p.cor + '"' + (destaque && p.id === destaque ? ' stroke="var(--ink)" stroke-width="0.5"' : '') + '><title>' + esc(p.sigla) + '</title></circle>';
      }
    });
    var maj = Math.floor(total / 2) + 1;
    return '<svg class="hemi" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Composição: ' + ps.map(function (p) { return p.sigla + ' ' + p.n; }).join(', ') + '">' + out +
      '<text x="' + cx + '" y="' + (cy - 6) + '" text-anchor="middle" font-family="var(--f-display)" font-weight="800" font-size="13" fill="var(--ink)">' + total + '</text>' +
      '<text x="' + cx + '" y="' + (cy + 3) + '" text-anchor="middle" font-family="var(--f-mono)" font-size="5" fill="var(--ink-3)">maioria: ' + maj + '</text></svg>';
  }

  function ordemLR(pos) { return pos.e * 0.55 + pos.s * 0.45 - pos.g * 0.15; }
  function chipPartido(p) { return '<span class="partido-chip"><i style="background:' + p.cor + '"></i>' + esc(p.sigla) + '</span>'; }
  function stat(lbl, val, max, cls, fmt) {
    var pct = U.clamp(val / (max || 100) * 100, 0, 100);
    return '<div class="stat ' + (cls || '') + '"><span class="lbl">' + lbl + '</span><span class="val">' + (fmt || Math.round(val)) + '</span><div class="bar"><span style="width:' + pct + '%"></span></div></div>';
  }
  function efeitosChips(ef, revogar) {
    var k = revogar ? -1 : 1, out = [];
    var nomes = { pib: ['PIB', 1], inf: ['inflação', -1], des: ['desemprego', -1], def: ['déficit', -1], gini: ['desigualdade', -1] };
    for (var x in nomes) if (ef && ef[x]) { var v = ef[x] * k; var bom = v * nomes[x][1] > 0; out.push('<span class="pill ' + (bom ? 'good' : 'bad') + '">' + nomes[x][0] + ' ' + U.sinal(v, x === 'gini' ? 1 : 2) + '</span>'); }
    return out.join(' ');
  }
  function ideoNome(id) { var i = U.byId(PG.IDEOLOGIAS, id); return i ? i.nome : id; }
  function toast(msg, erro) {
    var velho = document.querySelector('.toast'); if (velho) velho.remove();
    var t = document.createElement('div'); t.className = 'toast' + (erro ? ' erro' : ''); t.setAttribute('role', 'status'); t.textContent = msg;
    document.body.appendChild(t); setTimeout(function () { t.remove(); }, erro ? 4200 : 3400);
  }

  // ================= tela inicial =================
  function iniciaForm() {
    var d = PG.PAISES[0];
    NJ = { nome: '', idade: 32, pais: d.id, partido: d.partidos[1].id, ideo: d.partidos[1].ideo, formacao: 'advogado', inicio: 'vereador', base: d.bases[0] };
  }
  function telaInicio() {
    if (!NJ) iniciaForm();
    var d = PG.PAISES.filter(function (x) { return x.id === NJ.pais; })[0];
    var temSave = false; try { temSave = !!localStorage.getItem('pg_politica_save_v1'); } catch (e) { /* sem armazenamento */ }
    var sist = { presidencial: 'Presidencialismo', parlamentar: 'Parlamentarismo', semipresidencial: 'Semipresidencialismo' };
    var h = '<div class="inicio">';
    h += '<div class="marca"><span class="eyebrow">Simulador de carreira política · 10 países · UE · ONU, OTAN, FMI</span><h1>Mandato<em>.</em></h1>' +
      '<p>Comece como vereador ou deputado e dispute cada eleição até a chefia do governo, a Comissão Europeia ou a Secretaria-Geral da ONU. Cada cargo só pode fazer o que a função permite. O mundo segue: eleições, crises e governos de outros países acontecem com ou sem você.</p>' +
      (temSave ? '<div class="row"><button class="btn primary" data-a="continuar">Continuar carreira salva</button><span class="muted small">ou comece uma nova abaixo</span></div>' : '') + '</div>';
    h += '<section class="passo"><h3><span class="n">1</span> País</h3><div class="cedula">' + PG.PAISES.map(function (p) {
      return '<button data-a="nj" data-k="pais" data-v="' + p.id + '" aria-pressed="' + (p.id === NJ.pais) + '"><span class="flag">' + p.bandeira + '</span><b>' + p.nome + '</b><span class="tiny muted">' + sist[p.sistema] + (p.ue ? ' · UE' : '') + '</span></button>';
    }).join('') + '</div><p class="small muted">' + esc(d.camara.nome) + (d.senado ? ' e ' + esc(d.senado.nome) : '') + ' · chefe de governo: ' + esc(d.chefeGov) + ' · banco central: ' + esc(d.bc) + '</p></section>';
    h += '<section class="passo"><h3><span class="n">2</span> Partido</h3><div class="cedula">' + d.partidos.map(function (p) {
      return '<button data-a="nj" data-k="partido" data-v="' + p.id + '" aria-pressed="' + (p.id === NJ.partido) + '"><span class="row"><span class="partido-chip"><i style="background:' + p.cor + '"></i>' + esc(p.sigla) + '</span><span class="tiny muted num">' + p.cad + ' cadeiras</span></span><b class="small">' + esc(p.nome) + '</b><span class="tiny muted">' + ideoNome(p.ideo) + '</span></button>';
    }).join('') + '</div></section>';
    var ideo = U.byId(PG.IDEOLOGIAS, NJ.ideo);
    h += '<section class="passo"><h3><span class="n">3</span> Suas convicções</h3><p class="small muted">Começa igual à do partido. Votar contra o que você acredita reduz sua coerência; votar contra o partido reduz sua relação com ele.</p><div class="cedula">' +
      PG.IDEOLOGIAS.filter(function (i) { return i.jogavel; }).map(function (i) {
        return '<button data-a="nj" data-k="ideo" data-v="' + i.id + '" aria-pressed="' + (i.id === NJ.ideo) + '"><b class="small">' + i.nome + '</b><span class="tiny muted">' + esc(i.resumo.slice(0, 80)) + '…</span></button>';
      }).join('') + '</div>' + eixos(ideo.pos) + '</section>';
    h += '<section class="passo"><h3><span class="n">4</span> Trajetória antes da política</h3><div class="cedula">' + K.FORMACOES.map(function (f) {
      return '<button data-a="nj" data-k="formacao" data-v="' + f.id + '" aria-pressed="' + (f.id === NJ.formacao) + '"><b class="small">' + f.nome + '</b><span class="tiny muted">' + f.txt + '</span></button>';
    }).join('') + '</div></section>';
    var inicios = [{ id: 'nenhum', titulo: 'Sem mandato', txt: 'Militante do partido, mirando a próxima eleição' }].concat(d.cargos.filter(function (c) { return c.tipo === 'leg_local' || c.tipo === 'leg_nac'; }).map(function (c) {
      var t = PG.G0 ? null : c.cal ? d.cal[c.cal].t : null;
      return { id: c.id, titulo: c.titulo, txt: 'Recém-eleito(a). Mandato até ' + (t != null ? U.dataLonga(t) : '–') };
    }));
    h += '<section class="passo"><h3><span class="n">5</span> Ponto de partida</h3><div class="cedula">' + inicios.map(function (o) {
      return '<button data-a="nj" data-k="inicio" data-v="' + o.id + '" aria-pressed="' + (o.id === NJ.inicio) + '"><b class="small">' + esc(o.titulo) + '</b><span class="tiny muted">' + esc(o.txt) + '</span></button>';
    }).join('') + '</div></section>';
    h += '<section class="passo"><h3><span class="n">★</span> Inteligência artificial (opcional)</h3><p class="small muted">Com IA, políticos conversam com você em texto livre, jornais escrevem manchetes próprias e governos criam leis novas. Dá para configurar depois, na aba Ajustes.</p>' +
      (UI.iaInicio ? '<div class="card">' + camposIA() + '</div>' : '<div class="row"><button class="btn" data-a="ia">' + (PG.ia.pronto() ? 'IA ligada: ' + esc(PG.ia.rotulo()) + ' · alterar' : 'Configurar IA agora') + '</button></div>') + '</section>';
    h += '<section class="passo"><h3><span class="n">6</span> Quem é você</h3><div class="grid g3">' +
      '<label class="f">Nome<input type="text" id="nj-nome" maxlength="40" placeholder="Ex.: Helena Duarte" value="' + esc(NJ.nome) + '"></label>' +
      '<label class="f">Idade <small>mínimo legal varia por cargo</small><input type="number" id="nj-idade" min="18" max="70" value="' + NJ.idade + '"></label>' +
      '<label class="f">Base eleitoral<select id="nj-base">' + d.bases.map(function (b) { return '<option' + (b === NJ.base ? ' selected' : '') + '>' + esc(b) + '</option>'; }).join('') + '</select></label></div>' +
      '<div class="row"><button class="btn primary" data-a="comecar">Começar em janeiro de 2027</button><span class="small muted">Partidos, instituições, leis e números são reais (dados de 2025). Os políticos são personagens fictícios.</span></div></section>';
    h += '</div>';
    raiz.innerHTML = h;
  }
  function eixos(pos) {
    function e(a, b, v) { return '<div class="eixo"><span>' + a + '</span><div class="trk"><i style="left:' + ((v + 100) / 2) + '%"></i></div><span>' + b + '</span></div>'; }
    return '<div class="stack">' + e('Estatização', 'Mercado', pos.e) + e('Progressista', 'Conservador', pos.s) + e('Liberdades', 'Autoridade', pos.a) + e('Soberanismo', 'Globalismo', pos.g) + '</div>';
  }

  // ================= jogo =================
  var ABAS = [['gabinete', 'Gabinete'], ['plenario', 'Plenário'], ['bastidores', 'Bastidores'], ['imprensa', 'Imprensa'], ['economia', 'Economia'], ['mundo', 'Mundo'], ['carreira', 'Carreira'], ['enciclopedia', 'Enciclopédia'], ['ajustes', 'Ajustes']];

  function pendencias(G) {
    var p = G.jogador, c = G.paises[p.pais], n = 0;
    var casa = K.casaDoJogador(p);
    if (casa) n += c.projetos.filter(function (b) { return b.estado === 'tramitando' && b.proxVotacao === G.t && casaBill(c, b) === casa && !b.votoJogador[b.etapa]; }).length;
    n += c.projetos.filter(function (b) { return b.estado === 'sancao'; }).length;
    if (K.tem(p, 'eurodeputado')) n += G.ue.projetos.filter(function (b) { return b.estado === 'tramitando' && b.proxVotacao === G.t && b.etapa === 0 && !b.votoJogador.pe; }).length;
    if (c.ue && K.ehChefeGoverno(p, c)) n += G.ue.projetos.filter(function (b) { return b.estado === 'tramitando' && b.proxVotacao === G.t && b.etapa === 1 && !b.votoJogador.conselho; }).length;
    return n;
  }
  function casaBill(c, b) { if (b.retorno) return 'camara'; var et = c.def.leg.etapas[b.etapa]; return et ? et.casa : 'camara'; }

  function telaJogo() {
    var G = PG.G, p = G.jogador, c = G.paises[p.pais];
    var pend = pendencias(G);
    var nRec = (G.recados || []).filter(function (r) { return !r.resolvido; }).length;
    var h = '<div class="app"><aside class="side">' + ficha(G) + '</aside><div class="main">';
    h += '<div class="topbar"><span class="data">' + U.MESES_LONGOS[U.mes(G.t)] + ' ' + U.ano(G.t) + '</span><span>' + c.def.bandeira + '</span><span class="small muted esconder-sm">' + esc(c.def.nome) + '</span><span class="spacer"></span>' +
      '<button class="btn sm ' + (PG.ia.pronto() ? '' : 'ghost') + '" data-a="ia" title="Configurar a IA">' + (PG.ia.pronto() ? 'IA ligada' : 'IA desligada') + '</button><span class="small muted agenda-txt">Agenda ' + p.pa + '/' + p.paMax + '</span><button class="btn primary" data-a="encerrar">Encerrar mês →</button></div>';
    h += '<nav class="tabs" role="tablist">' + ABAS.map(function (a) { return '<button role="tab" data-a="aba" data-v="' + a[0] + '" aria-selected="' + (UI.aba === a[0]) + '">' + a[1] + (a[0] === 'plenario' && pend ? ' <span class="badge">' + pend + '</span>' : '') + (a[0] === 'gabinete' && G.cartaPendente ? ' <span class="badge">!</span>' : '') + (a[0] === 'bastidores' && nRec ? ' <span class="badge">' + nRec + '</span>' : '') + '</button>'; }).join('') + '</nav>';
    h += '<div class="content">' + ({ gabinete: abaGabinete, plenario: abaPlenario, economia: abaEconomia, mundo: abaMundo, carreira: abaCarreira, noticias: abaImprensa, bastidores: abaBastidores, imprensa: abaImprensa, ajustes: abaAjustes, enciclopedia: abaEnciclopedia }[UI.aba] || abaGabinete)(G) + '</div>';
    h += '</div></div>';
    h += '<nav class="bottomnav">' + ABAS.map(function (a) { return '<button data-a="aba" data-v="' + a[0] + '" aria-selected="' + (UI.aba === a[0]) + '">' + a[1] + (a[0] === 'plenario' && pend ? '<span class="badge">' + pend + '</span>' : '') + (a[0] === 'bastidores' && nRec ? '<span class="badge">' + nRec + '</span>' : '') + '</button>'; }).join('') + '</nav>';
    if (UI.modal) h += modalHTML(G);
    raiz.innerHTML = h;
  }

  function ficha(G) {
    var p = G.jogador, c = G.paises[p.pais], pa = U.byId(c.partidos, p.partido);
    var h = '<div class="stack"><span class="eyebrow">' + c.def.bandeira + ' ' + esc(c.def.nome) + ' · ' + K.idade(p, G) + ' anos</span>' +
      '<div class="ficha-nome">' + esc(p.nome) + '</div><div class="ficha-cargo small">' + esc(K.tituloAtual(p)) + '</div>' +
      '<div class="row">' + chipPartido(pa) + (p.lider ? '<span class="pill accent">líder do partido</span>' : '') + '<span class="pill">' + ideoNome(p.ideo) + '</span></div></div>';
    h += '<div class="stats">' + stat('Popularidade', p.pop, 100, p.pop < 30 ? 'bad' : p.pop > 60 ? 'good' : '') + stat('Notoriedade', p.fama) + stat('Prestígio', p.prest) +
      stat('Reputação', p.rep, 100, p.rep < 35 ? 'bad' : '') + stat('Relação com o partido', p.partidoRel, 100, p.partidoRel < 25 ? 'bad' : '') + stat('Coerência', p.coer, 100, p.coer < 35 ? 'bad' : '') + '</div>';
    h += '<div class="row between"><span class="small muted">Fundos de campanha</span><span class="num">' + ({ real: 'R$', euro: '€', 'dólar': 'US$', libra: '£', peso: '$' }[c.def.moeda] || '$') + ' ' + U.fmt(p.fundos) + ' mil</span></div>';
    h += '<div class="row between"><span class="small muted">Agenda do mês</span><span class="agenda-dots">' + Array.apply(null, Array(p.paMax)).map(function (_, i) { return '<i class="' + (i < p.pa ? 'on' : '') + '"></i>'; }).join('') + '</span></div>';
    if (p.candidatura) {
      var d = K.cargoDef(p.pais, p.candidatura.cargo);
      h += '<div class="card flat" style="padding:12px"><span class="eyebrow">Candidatura</span><b class="small">' + esc(d.titulo) + '</b><span class="small muted">Eleição em ' + U.dataLonga(p.candidatura.t) + ' · campanha ' + Math.round(p.campanha) + '/100</span></div>';
    }
    if (p.investigado) h += '<span class="pill bad">Sob investigação desde ' + U.data(p.investigado) + '</span>';
    if (p.aposentado) h += '<span class="pill warn">Carreira encerrada</span>';
    h += '<div class="row between"><span class="small muted">IA</span><button class="btn sm ' + (PG.ia.pronto() ? '' : 'ghost') + '" data-a="ia">' + esc(PG.ia.pronto() ? (PG.ia.ocupada() ? 'trabalhando… ' : '') + PG.ia.PROV[PG.ia.cfg.provedor].nome : 'desligada · ligar') + '</button></div>';
    h += '<div class="side-foot"><button class="btn sm" data-a="salvar">Salvar</button><button class="btn sm" data-a="exportar">Exportar</button><button class="btn sm ghost" data-a="tema">Tema</button><button class="btn sm ghost" data-a="novo">Novo jogo</button></div>';
    return h;
  }

  // ----- Gabinete -----
  function obrigacoes(G) {
    var p = G.jogador, c = G.paises[p.pais], L = [];
    var casa = K.casaDoJogador(p);
    if (casa) {
      var vs = c.projetos.filter(function (b) { return b.estado === 'tramitando' && b.proxVotacao === G.t && casaBill(c, b) === casa; });
      var falt = vs.filter(function (b) { return !b.votoJogador[b.etapa]; }).length;
      L.push({ s: falt ? 'pend' : 'ok', tag: falt ? falt + ' pendente' + (falt > 1 ? 's' : '') : 'em dia', txt: 'Votar em plenário. Ausências contam como falta' + (c.id === 'br' ? '; mais de 1/3 no ano leva à perda do mandato (art. 55, III).' : '.'), ir: 'plenario' });
      L.push({ s: p.faltas.sessoes && p.faltas.aus / p.faltas.sessoes > 0.25 ? 'pend' : 'ok', tag: p.faltas.aus + '/' + p.faltas.sessoes, txt: 'Presença nas votações de ' + U.ano(G.t) + '.' });
    }
    if (K.licenciado(p, G) && p.mandato) L.push({ s: '', tag: 'licença', txt: 'Você está licenciado(a) do mandato enquanto ocupa o ministério; o suplente vota no seu lugar.' });
    if (K.temTipo(p, 'pres_casa')) L.push({ s: '', tag: 'pauta', txt: 'Você decide o que vai a voto. Pautar e engavetar são os poderes do cargo; não vota como deputado comum.' });
    if (K.temTipo(p, 'ministro') || K.temTipo(p, 'min_junior')) L.push({ s: '', tag: 'pasta', txt: 'Ministério de ' + PG.AREAS[p.funcao.area] + ': só propõe e executa nessa área. Votar contra o governo leva à exoneração.' });
    if (K.ehChefeGoverno(p, c)) {
      var mesOrc = { br: 7, us: 1 }[c.id]; if (mesOrc == null) mesOrc = 9;
      L.push({ s: p.orcamentoAno === U.ano(G.t) ? 'ok' : (U.mes(G.t) >= mesOrc - 1 ? 'pend' : ''), tag: p.orcamentoAno === U.ano(G.t) ? 'enviado' : 'até ' + U.MESES[mesOrc], txt: 'Enviar o orçamento de ' + (U.ano(G.t) + 1) + ' ao Parlamento.' });
      var maj = Math.floor(c.def.camara.total / 2) + 1, base = PG.mundo.cadeirasCoal(c);
      L.push({ s: base >= maj ? 'ok' : 'pend', tag: base + '/' + c.def.camara.total, txt: 'Manter maioria na ' + c.def.camara.nome + (c.def.sistema !== 'presidencial' ? '. Sem ela, uma moção de censura derruba o governo.' : '. Sem ela, nenhum projeto passa e cresce o risco de impeachment.') });
    }
    if (K.sanciona(p, c)) {
      var s = c.projetos.filter(function (b) { return b.estado === 'sancao'; }).length;
      L.push({ s: s ? 'pend' : 'ok', tag: s ? s + ' na mesa' : 'nada', txt: 'Sancionar ou vetar projetos aprovados (' + c.def.leg.prazoSancao + ').', ir: 'plenario' });
    }
    if (p.local) L.push({ s: p.local.caixa < 0 ? 'pend' : 'ok', tag: 'caixa ' + U.fmt(p.local.caixa, 0), txt: 'Executar projetos locais sem estourar o caixa (Lei de Responsabilidade Fiscal). Aprovação local: ' + Math.round(p.local.aprov) + '%.' });
    if (K.tem(p, 'eurodeputado')) L.push({ s: '', tag: 'PE', txt: 'Votar a legislação europeia. Eurodeputados não propõem leis: pedem à Comissão.', ir: 'plenario' });
    K.papeis(p).forEach(function (r) { var d = K.cargoDef(p.pais, r.cargo); if (d.tipo === 'org') { var o = U.byId(PG.ORGS, d.org); L.push({ s: '', tag: o.sigla, txt: o.funcao }); } });
    if (!p.mandato && !p.funcao) L.push({ s: '', tag: 'sem cargo', txt: 'Sem mandato, você cresce pela militância e pela imagem pública até a próxima eleição.' });
    if (p.candidatura) L.push({ s: p.candidatura.t - G.t <= 3 ? 'pend' : '', tag: 'campanha', txt: 'Eleição para ' + K.cargoDef(p.pais, p.candidatura.cargo).titulo + ' em ' + U.dataLonga(p.candidatura.t) + '. Campanha nos últimos 3 meses.', ir: PG.mapa.regioes(c) ? 'carreira' : null });
    return L;
  }

  function abaGabinete(G) {
    var p = G.jogador, c = G.paises[p.pais], h = '';
    if (G.cartaPendente) {
      var k = U.byId(PG.CARTAS, G.cartaPendente);
      h += '<section class="card alert"><span class="eyebrow">Decisão</span><h2>' + esc(k.titulo) + '</h2><p>' + esc(k.texto) + '</p><div class="opcao-lista">' +
        k.opcoes.map(function (o, i) { return '<button class="opcao" data-a="carta" data-v="' + i + '"><span class="tt">' + esc(o.txt) + '</span></button>'; }).join('') + '</div></section>';
    }
    h += painelMestre(G);
    if (p.ultimoResultado && G.t - p.ultimoResultado.t <= 1) {
      var r = p.ultimoResultado;
      h += '<section class="card" style="border-color:' + (r.ganhou ? 'var(--good)' : 'var(--bad)') + '"><span class="eyebrow">Resultado da eleição</span><h2>' + (r.ganhou ? 'Eleito(a): ' : 'Derrota: ') + esc(r.cargo) + '</h2><p class="muted">' + esc(r.detalhe || '') + '</p></section>';
    }
    h += '<div class="grid g2"><section class="card"><div class="row between"><h3>Obrigações do cargo</h3><span class="pill">' + esc(K.tituloAtual(p).split(' · ')[0]) + '</span></div>' +
      obrigacoes(G).map(function (o) { return '<div class="dever ' + o.s + '"><b>' + esc(o.tag) + '</b><span>' + esc(o.txt) + (o.ir ? ' <button class="btn sm ghost" data-a="aba" data-v="' + o.ir + '">abrir</button>' : '') + '</span></div>'; }).join('') + '</section>';
    h += '<section class="card"><div class="row between"><h3>' + c.def.bandeira + ' ' + esc(c.def.nome) + ' agora</h3><span class="pill ' + (c.aprov >= 45 ? 'good' : c.aprov < 30 ? 'bad' : '') + '">governo ' + Math.round(c.aprov) + '% aprovação</span></div>' +
      '<p class="small">' + esc(c.def.chefeGov) + ': <b>' + esc(c.gov.chefe) + '</b> (' + esc(U.byId(c.partidos, c.gov.chefePartido).sigla) + ')' + (c.def.sistema !== 'presidencial' && c.gov.chefeEstado ? ' · ' + esc(c.def.chefeEstado) + ': ' + esc(c.gov.chefeEstado) : '') + '</p>' +
      (c.corteChefe ? '<p class="small muted">' + esc(c.def.corte) + ': presidido por ' + esc(c.corteChefe.nome) + (c.bcChefe ? ' · ' + esc(c.def.bc) + ': ' + esc(c.bcChefe.nome) : '') + '</p>' : '') +
      '<p class="small muted">Base do governo: ' + c.gov.coal.map(function (id) { return U.byId(c.partidos, id).sigla; }).join(', ') + ' — ' + PG.mundo.cadeirasCoal(c) + ' de ' + c.def.camara.total + ' cadeiras' + (c.gov.minoria ? ' (minoria)' : '') + '.</p>' +
      '<div class="grid g3">' + miniInd('PIB', c.eco.cres, '%', c.hist.cres) + miniInd('Inflação', c.eco.inf, '%', c.hist.inf) + miniInd('Desemprego', c.eco.des, '%', c.hist.des) + '</div>' +
      '<p class="small muted">Próximas eleições: ' + Object.keys(c.eleicoes).map(function (k2) { return nomeEleicao(k2) + ' ' + U.data(c.eleicoes[k2]); }).join(' · ') + (c.ue ? ' · europeias ' + U.data(G.ue.proxEleicao) : '') + '</p></section></div>';
    // ações
    var acs = PG.acoes.disponiveis(G);
    var grupos = {}; acs.forEach(function (a) { (grupos[a.grupo] = grupos[a.grupo] || []).push(a); });
    var ordem = Object.keys(grupos).sort(function (a, b) { var pri = ['Chefia do governo', 'Chefia do Estado', 'Ministério', 'Presidência da casa', 'Mandato legislativo', 'Governo local', 'Mandato local', 'Comissão Europeia', 'Parlamento Europeu', 'Conselho Europeu', 'ONU', 'OTAN', 'FMI', 'Banco Mundial', 'OMC', 'OMS', 'Política externa', 'Campanha']; var ia = pri.indexOf(a), ib = pri.indexOf(b); return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib); });
    h += '<section class="stack" style="gap:18px"><div class="row between"><h2>O que fazer este mês</h2><span class="muted small">Cada ação gasta pontos da agenda (' + p.pa + ' restantes). Só aparecem as que o seu cargo permite.</span></div>' +
      ordem.map(function (g) {
        return '<div class="grupo-acoes"><h4>' + esc(g) + '</h4><div class="acoes">' + grupos[g].map(function (a) {
          return '<button class="acao" data-a="acao" data-v="' + a.id + '"' + (p.pa < a.pa ? ' disabled' : '') + '><span class="t">' + esc(a.nome) + '<span class="pill">' + (a.pa ? a.pa + ' pt' : 'livre') + (a.custo ? ' · ' + a.custo + ' mil' : '') + '</span></span><span class="d">' + esc(a.desc) + '</span></button>';
        }).join('') + '</div></div>';
      }).join('') + '</section>';
    h += '<section class="card"><h3>Diário da carreira</h3><div class="news">' + p.registro.slice(0, 10).map(function (r) { return '<div class="news-item"><span class="d">' + U.data(r.t) + '</span><span>' + esc(r.txt) + '</span></div>'; }).join('') + '</div></section>';
    return h;
  }
  function miniInd(l, v, suf, hist) { return '<div class="ind"><span class="l">' + l + '</span><span class="v" style="font-size:1.2rem">' + U.fmt(v, 1) + suf + '</span>' + sparkline(hist) + '</div>'; }
  function nomeEleicao(k) { return { municipal: 'municipais', geral: 'gerais', legislativa: 'legislativas', presidencial: 'presidenciais', regional: 'regionais', europeia: 'europeias' }[k] || k; }

  // ----- Plenário -----
  function previsao(G, c, b) {
    var casa = casaBill(c, b), sim = 0, tot = 0, esp = PG.bast.esperado(G, c, b, casa);
    c.partidos.forEach(function (pa) { var x = esp[pa.id]; if (!x) return; tot += x.n; sim += x.sim; });
    var L = PG.leg.limiar(c, b, casa, b.retorno ? { retorno: true } : null);
    return { sim: Math.round(sim), nao: Math.round(tot - sim), L: L, casa: casa };
  }
  function trilhaHTML(c, b) {
    var et = c.def.leg.etapas.map(function (e) { return e.casa === 'senado' ? c.def.senado.nome : c.def.camara.nome; });
    if (!b.pec && c.def.leg.sancao !== 'cerimonial') et.push('Sanção');
    else et.push(b.pec ? 'Promulgação' : 'Promulgação');
    var atual = b.estado === 'sancao' ? et.length - 1 : b.estado === 'tramitando' ? b.etapa : -1;
    return '<div class="trilha">' + et.map(function (n, i) {
      var cls = b.estado === 'aprovada' ? 'feito' : i < atual ? 'feito' : i === atual ? 'agora' : '';
      if ((b.estado === 'rejeitada' || b.estado === 'vetada' || b.estado === 'caducou') && i === Math.min(b.votos.length, et.length - 1)) cls = 'falhou';
      return '<span class="' + cls + '">' + esc(n) + '</span>';
    }).join('') + '</div>';
  }
  function estadoPill(b) {
    var m = { tramitando: ['em tramitação', 'accent'], sancao: ['aguardando sanção', 'warn'], aprovada: ['virou lei', 'good'], rejeitada: ['rejeitado', 'bad'], vetada: ['vetado', 'bad'], caducou: ['caducou', 'bad'], derrubada_corte: ['derrubada pela Corte', 'bad'] };
    var x = m[b.estado] || [b.estado, '']; return '<span class="pill ' + x[1] + '">' + x[0] + '</span>';
  }
  function billHTML(G, c, b) {
    var p = G.jogador, pol = PG.leg.polDe(b), casaJ = K.casaDoJogador(p);
    var votaAgora = b.estado === 'tramitando' && b.proxVotacao === G.t && casaJ && casaBill(c, b) === casaJ && p.pais === c.id;
    var h = '<article class="pl' + (votaAgora && !b.votoJogador[b.etapa] ? ' urgente' : '') + '"><div class="pl-head"><div class="stack" style="gap:2px"><span class="eyebrow">' + (b.mp ? 'Medida provisória' : b.pec ? 'Emenda constitucional' : 'Projeto de lei') + ' ' + esc(b.numero) + ' · autor: ' + esc(b.autor.nome) + (b.relator ? ' · relator(a): ' + esc(b.relator) : '') + '</span><span class="pl-nome">' + esc(PG.leg.nomeProjeto(b)) + '</span></div>' + estadoPill(b) + '</div>';
    h += '<p class="small muted">' + esc(pol.desc || '') + ' <i>Exemplo real: ' + esc(pol.exemplo) + '.</i></p>';
    h += '<div class="row"><span class="pill ' + (b.apoioPublico >= 55 ? 'good' : b.apoioPublico < 45 ? 'bad' : '') + '">' + U.fmt(b.apoioPublico, 0) + '% da população a favor</span>' + efeitosChips(pol.ef, b.revogar) + '</div>';
    h += trilhaHTML(c, b);
    if (b.estado === 'tramitando') {
      var pv = previsao(G, c, b);
      var lim = pv.L.tipo === 'simples' ? 'maioria simples' : pv.L.tipo === 'cloture' ? pv.L.n + ' votos para encerrar o debate (filibuster)' : pv.L.n + ' votos (' + pv.L.tipo + ')';
      h += '<p class="small">Votação em <b>' + U.dataLonga(b.proxVotacao) + '</b> no(a) ' + esc(pv.casa === 'senado' ? c.def.senado.nome : c.def.camara.nome) + '. Previsão: <b class="num">' + pv.sim + ' sim × ' + pv.nao + ' não</b>. Precisa de ' + lim + (pv.L.reconciliacao ? ' (reconciliação orçamentária)' : '') + '.</p>';
      if (p.pais === c.id && (K.casaDoJogador(p) || PG.bast.temPoder(G, p))) h += '<div class="row"><button class="btn sm" data-a="negociarBill" data-v="' + b.id + '">Negociar votos</button>' + (b.acordos && b.acordos.length ? '<span class="small muted">' + b.acordos.length + ' acordo(s) fechado(s)' + (b.diluicao ? ' · texto desidratado ' + Math.round(b.diluicao * 100) + '%' : '') + '</span>' : '') + '</div>';
      if (votaAgora) {
        var meu = U.byId(c.partidos, p.partido), orient = PG.leg.apoioPartido(G, c, meu, b) > 0.5 ? 'SIM' : 'NÃO';
        var al = PG.leg.alinhamento(pol.pos, p.pos, b.revogar);
        var v = b.votoJogador[b.etapa];
        h += '<div class="votar"><span class="small">Seu partido orienta <b>' + orient + '</b> · suas convicções: <b>' + (al > 0.2 ? 'a favor' : al < -0.2 ? 'contra' : 'neutras') + '</b></span>' +
          (v ? '<span class="pill accent">Você votou: ' + v.toUpperCase() + '</span>' : '<button class="btn good sm" data-a="votar" data-id="' + b.id + '" data-v="sim">Votar SIM</button><button class="btn bad sm" data-a="votar" data-id="' + b.id + '" data-v="nao">Votar NÃO</button><button class="btn sm" data-a="votar" data-id="' + b.id + '" data-v="abst">Abster-se</button>') + '</div>';
      }
    }
    if (b.estado === 'sancao' && K.sanciona(p, c)) {
      h += '<div class="votar"><span class="small">Prazo: ' + esc(c.def.leg.prazoSancao) + '.</span><button class="btn good sm" data-a="sancao" data-id="' + b.id + '" data-v="1">Sancionar</button><button class="btn bad sm" data-a="sancao" data-id="' + b.id + '" data-v="0">Vetar</button></div>';
    }
    if (b.votos.length) {
      var ult = b.votos[b.votos.length - 1];
      var tot = ult.sim + ult.nao + ult.abst;
      h += '<details><summary class="small muted">Última votação: ' + ult.sim + ' sim, ' + ult.nao + ' não, ' + ult.abst + ' ausências (' + U.data(ult.t) + ')' + (ult.votoJogador ? ' · seu voto: ' + ult.votoJogador : '') + '</summary>' +
        '<div class="placar" style="margin:8px 0"><i style="width:' + (ult.sim / tot * 100) + '%;background:var(--good)"></i><i style="width:' + (ult.nao / tot * 100) + '%;background:var(--bad)"></i></div>' +
        '<div class="scroll-x"><table class="t"><tr><th>Bancada</th><th>Sim</th><th>Não</th><th>Ausentes</th></tr>' + (ult.partidos || []).map(function (x) { return '<tr><td><span class="partido-chip"><i style="background:' + x.cor + '"></i>' + esc(x.sigla) + '</span></td><td class="n">' + x.sim + '</td><td class="n">' + x.nao + '</td><td class="n">' + x.abst + '</td></tr>'; }).join('') + '</table></div></details>';
    }
    return h + '</article>';
  }
  function billUEHTML(G, b) {
    var p = G.jogador, pol = PG.eco.POLUE[b.pol], c = G.paises[p.pais];
    var h = '<article class="pl"><div class="pl-head"><div class="stack" style="gap:2px"><span class="eyebrow">Proposta legislativa da UE · ' + esc(b.autor.nome) + '</span><span class="pl-nome">' + esc(pol.nome) + '</span></div>' + estadoPill(b) + '</div>';
    h += '<p class="small muted"><i>Referência: ' + esc(pol.exemplo) + '.</i></p><div class="row">' + efeitosChips(pol.ef, b.revogar) + '</div>';
    h += '<div class="trilha"><span class="' + (b.etapa > 0 || b.estado === 'aprovada' ? 'feito' : b.estado === 'tramitando' ? 'agora' : 'falhou') + '">Parlamento Europeu</span><span class="' + (b.estado === 'aprovada' ? 'feito' : b.etapa === 1 && b.estado === 'tramitando' ? 'agora' : '') + '">Conselho da UE (maioria qualificada)</span></div>';
    if (b.estado === 'tramitando') {
      h += '<p class="small">Votação em <b>' + U.dataLonga(b.proxVotacao) + '</b>.</p>';
      if (b.proxVotacao === G.t && b.etapa === 0 && K.tem(p, 'eurodeputado')) h += votoBtns(b, 'pe');
      if (b.proxVotacao === G.t && b.etapa === 1 && c.ue && K.ehChefeGoverno(p, c)) h += '<p class="small">Você vota no Conselho em nome de ' + esc(c.def.nome) + '.</p>' + votoBtns(b, 'conselho');
    }
    if (b.votos.length) { var v = b.votos[b.votos.length - 1]; h += '<p class="small muted">' + (v.casa === 'pe' ? 'Parlamento Europeu: ' + v.sim + ' sim, ' + v.nao + ' não' : 'Conselho: ' + v.estados + ' Estados, ' + U.fmt(v.pop, 0) + '% da população (precisa de 15 e 65%)') + '</p>'; }
    return h + '</article>';
  }
  function votoBtns(b, k) {
    var v = b.votoJogador[k];
    return '<div class="votar">' + (v ? '<span class="pill accent">Seu voto: ' + v.toUpperCase() + '</span>' : '<button class="btn good sm" data-a="votar" data-id="' + b.id + '" data-v="sim">SIM</button><button class="btn bad sm" data-a="votar" data-id="' + b.id + '" data-v="nao">NÃO</button><button class="btn sm" data-a="votar" data-id="' + b.id + '" data-v="abst">Abster-se</button>') + '</div>';
  }

  function abaPlenario(G) {
    var p = G.jogador, c = G.paises[p.pais], h = '';
    var casas = [['camara', c.def.camara.nome]]; if (c.def.senado) casas.push(['senado', c.def.senado.nome]); if (c.ue) casas.push(['pe', 'Parlamento Europeu']);
    if (!casas.some(function (x) { return x[0] === UI.casa; })) UI.casa = 'camara';
    var propor = PG.acoes.disponiveis(G).filter(function (a) { return ['propor', 'propor_gov', 'propor_area', 'mp', 'ue_iniciativa', 'ue_propor'].indexOf(a.id) >= 0; });
    h += '<div class="row between"><div class="row">' + casas.map(function (x) { return '<button class="btn sm' + (UI.casa === x[0] ? ' primary' : '') + '" data-a="casa" data-v="' + x[0] + '">' + esc(x[1]) + '</button>'; }).join('') + '</div>' +
      '<div class="row">' + propor.map(function (a) { return '<button class="btn sm primary" data-a="acao" data-v="' + a.id + '"' + (p.pa < a.pa ? ' disabled' : '') + '>' + esc(a.nome) + ' <span class="pa">' + a.pa + ' pt</span></button>'; }).join('') + '</div></div>';
    if (UI.casa === 'pe') {
      var ue = G.ue;
      h += '<section class="card"><div class="row between"><h3>Parlamento Europeu</h3><span class="small muted">Presidente: ' + esc(ue.pePres) + '</span></div>' +
        hemiciclo(ue.grupos.map(function (g) { return { id: g.id, sigla: g.sigla, cor: g.cor, n: g.cad, e: ordemLR(g.pos) }; }), 720, p.grupoUE) +
        '<div class="legenda">' + ue.grupos.map(function (g) { return '<span><i style="background:' + g.cor + '"></i>' + esc(g.sigla) + ' <b class="num">' + g.cad + '</b></span>'; }).join('') + '</div></section>';
      var ativos = ue.projetos.filter(function (b) { return b.estado === 'tramitando'; });
      h += '<section class="stack"><h3>Legislação europeia em tramitação</h3>' + (ativos.length ? ativos.map(function (b) { return billUEHTML(G, b); }).join('') : '<p class="empty">Nenhuma proposta da Comissão em tramitação.</p>') + '</section>';
      var rec = ue.projetos.filter(function (b) { return b.estado !== 'tramitando'; }).slice(-6).reverse();
      if (rec.length) h += '<section class="stack"><h3>Decididas recentemente</h3>' + rec.map(function (b) { return billUEHTML(G, b); }).join('') + '</section>';
      h += '<section class="card"><h3>Direito da UE em vigor</h3><div class="row">' + Object.keys(ue.leis).map(function (id) { return '<span class="pill">' + esc(PG.eco.POLUE[id].nome) + '</span>'; }).join('') + '</div></section>';
      return h;
    }
    var k = UI.casa === 'senado' ? 'sen' : 'cad';
    var total = UI.casa === 'senado' ? c.def.senado.total : c.def.camara.total;
    var semEleicao = UI.casa === 'senado' && c.def.senado.naoEleita;
    h += '<section class="card"><div class="row between"><h3>' + esc(UI.casa === 'senado' ? c.def.senado.nome : c.def.camara.nome) + '</h3><span class="small muted">' + (semEleicao ? 'Casa não eleita: atrasa leis, mas não as derruba (Parliament Acts).' : (c.def.senado && c.def.senado.revisora && UI.casa === 'senado' ? 'Casa revisora: se rejeitar, a câmara baixa dá a palavra final.' : 'Governo: ' + c.gov.coal.map(function (id) { return U.byId(c.partidos, id).sigla; }).join(' + '))) + '</span></div>';
    if (!semEleicao) h += hemiciclo(c.partidos.map(function (x) { return { id: x.id, sigla: x.sigla, cor: x.cor, n: x[k], e: ordemLR(x.pos) }; }), total, p.partido) +
      '<div class="legenda">' + c.partidos.filter(function (x) { return x[k] > 0; }).map(function (x) { return '<span><i style="background:' + x.cor + '"></i>' + esc(x.sigla) + ' <b class="num">' + x[k] + '</b>' + (c.gov.coal.indexOf(x.id) >= 0 ? '★' : '') + '</span>'; }).join('') + '</div><p class="tiny muted">★ partidos da base do governo. A ordem vai da esquerda para a direita no eixo econômico.</p>';
    h += '</section>';
    var sanc = c.projetos.filter(function (b) { return b.estado === 'sancao'; });
    if (sanc.length) h += '<section class="stack"><h3>Na sua mesa para sanção</h3>' + sanc.map(function (b) { return billHTML(G, c, b); }).join('') + '</section>';
    var agora = c.projetos.filter(function (b) { return b.estado === 'tramitando' && b.proxVotacao === G.t; });
    var depois = c.projetos.filter(function (b) { return b.estado === 'tramitando' && b.proxVotacao !== G.t; });
    h += '<section class="stack"><h3>Em votação este mês</h3>' + (agora.length ? agora.map(function (b) { return billHTML(G, c, b); }).join('') : '<p class="empty">Nada na pauta deste mês.</p>') + '</section>';
    if (depois.length) h += '<section class="stack"><h3>Em tramitação</h3>' + depois.map(function (b) { return billHTML(G, c, b); }).join('') + '</section>';
    var rec2 = c.projetos.filter(function (b) { return ['aprovada', 'rejeitada', 'vetada', 'caducou', 'derrubada_corte'].indexOf(b.estado) >= 0; }).slice(-8).reverse();
    if (rec2.length) h += '<section class="stack"><h3>Decididos recentemente</h3>' + rec2.map(function (b) { return billHTML(G, c, b); }).join('') + '</section>';
    if (c.ue && G.ue.projetos.some(function (b) { return b.estado === 'tramitando'; })) h += '<section class="card flat"><p class="small">Há legislação europeia em tramitação. <button class="btn sm" data-a="casa" data-v="pe">Ver Parlamento Europeu</button></p></section>';
    h += '<section class="card"><h3>Leis em vigor que o jogo acompanha</h3><div class="row">' + Object.keys(c.leis).map(function (id) { var pol = PG.eco.POL[id]; return pol ? '<span class="pill' + (c.leis[id].provisorio ? ' warn' : '') + '" title="' + esc(pol.exemplo) + '">' + esc(pol.nome) + (c.leis[id].provisorio ? ' (provisória)' : '') + '</span>' : ''; }).join('') + '</div></section>';
    return h;
  }

  // ----- Economia -----
  function abaEconomia(G) {
    var p = G.jogador, id = UI.ecoPais || p.pais, c = PG.mundo.pais(G, id), E = c.eco, P = c.par, d = c.def;
    var h = '<div class="row between"><h2>' + d.bandeira + ' Economia de ' + esc(d.nome) + '</h2><select id="eco-pais" aria-label="País">' + PG.mundo.todos(G).map(function (x) { return '<option value="' + x.id + '"' + (x.id === id ? ' selected' : '') + '>' + x.def.bandeira + ' ' + esc(x.def.nome) + '</option>'; }).join('') + '</select></div>';
    function card(l, v, suf, hist, ref, nota, bomAlto) {
      var ult = hist[hist.length - 13], delta = ult != null ? v - ult : 0;
      var cls = Math.abs(delta) < 0.05 ? '' : (delta > 0) === bomAlto ? 'up' : 'down';
      return '<div class="card"><div class="ind"><span class="l">' + l + '</span><span class="v">' + U.fmt(v, 1) + suf + '</span><span class="small ' + cls + '">' + (ult != null ? U.sinal(delta, 1) + ' em 12 meses' : '&nbsp;') + '</span>' + sparkline(hist, { ref: ref }) + (nota ? '<span class="tiny muted">' + nota + '</span>' : '') + '</div></div>';
    }
    h += '<div class="grid g4">' + card('Crescimento do PIB (anual)', E.cres, '%', c.hist.cres, P.potencial, 'potencial ' + U.fmt(P.potencial + ((c.est && c.est.pib) || 0), 1) + '%', true) +
      card('Inflação (12 meses)', E.inf, '%', c.hist.inf, P.meta, 'meta ' + U.fmt(P.meta, 1) + '%', false) +
      card('Desemprego', E.des, '%', c.hist.des, null, 'taxa natural ' + U.fmt(P.uNat, 1) + '%', false) +
      card('Juros básicos', E.juros, '%', c.hist.juros, null, (c.euro ? 'definidos pelo BCE' : esc(d.bc || 'banco central')) + (c.bcAutonomo ? ' · autônomo' : ' · sem autonomia') + (c.bcChefe ? ' · presidente: ' + esc(c.bcChefe.nome) : ''), false) +
      card('Dívida pública / PIB', E.divida, '%', c.hist.divida, null, null, false) +
      card('Déficit nominal / PIB', E.deficit, '%', c.hist.deficit, 3, (E.deficitPrim < 0 ? 'superávit primário ' + U.fmt(-E.deficitPrim, 1) : 'déficit primário ' + U.fmt(E.deficitPrim, 1)) + '% + juros da dívida ' + U.fmt(E.juroMedio * E.divida / 100, 1) + '% do PIB', false) +
      card('Confiança do mercado', E.conf, '', c.hist.conf, 50, P.emergente ? 'afeta o risco-país' : null, true) +
      card('Aprovação do governo', c.aprov, '%', c.hist.aprov, null, null, true) + '</div>';
    h += '<div class="grid g3"><div class="card"><span class="eyebrow">PIB nominal</span><span class="ind"><span class="v">' + U.bi(E.pib) + '</span></span><span class="small muted">' + U.fmt(d.pop, 1) + ' milhões de habitantes · PIB per capita ' + U.fmt(E.pib / d.pop * 1000, 0) + ' US$</span></div>' +
      '<div class="card"><span class="eyebrow">Desigualdade (Gini)</span><span class="ind"><span class="v">' + U.fmt(E.gini, 1) + '</span></span>' + sparkline(c.hist.gini) + '</div>' +
      '<div class="card"><span class="eyebrow">Mundo</span><span class="small">Crescimento global: <b class="num">' + U.fmt(G.global.cresMundo, 1) + '%</b></span><span class="small">Juros do BCE: <b class="num">' + U.fmt(G.global.bce, 2) + '%</b></span>' +
      (G.global.choques.length ? G.global.choques.map(function (ch) { return '<span class="pill bad">' + esc(ch.nome) + ' até ' + U.data(ch.ate) + '</span>'; }).join(' ') : '<span class="small muted">Sem choques globais ativos.</span>') + '</div></div>';
    if (c.detalhado) {
      var ef = c.est || {};
      h += '<section class="card"><h3>Efeito acumulado das leis aprovadas desde 2027</h3><div class="row">' + (efeitosChips(ef) || '<span class="muted small">Nenhuma mudança estrutural ainda.</span>') + '</div><p class="small muted">Leis entram em vigor aos poucos, ao longo de 12 meses. O banco central reage à inflação pela regra de Taylor; governos que não são do jogador seguem uma regra fiscal para estabilizar a dívida.</p></section>';
    }
    h += '<section class="card"><h3>Comparativo</h3><div class="scroll-x"><table class="t"><tr><th>País</th><th>PIB</th><th>Cresc.</th><th>Inflação</th><th>Desemp.</th><th>Juros</th><th>Dívida</th><th>Aprov.</th></tr>' +
      PG.mundo.todos(G).slice().sort(function (a, b) { return b.eco.pib - a.eco.pib; }).map(function (x) { var e = x.eco; return '<tr' + (x.id === p.pais ? ' class="me"' : '') + '><td>' + x.def.bandeira + ' ' + esc(x.def.nome) + '</td><td class="n">' + U.bi(e.pib) + '</td><td class="n">' + U.fmt(e.cres, 1) + '%</td><td class="n">' + U.fmt(e.inf, 1) + '%</td><td class="n">' + U.fmt(e.des, 1) + '%</td><td class="n">' + U.fmt(e.juros, 1) + '%</td><td class="n">' + U.fmt(e.divida, 0) + '%</td><td class="n">' + Math.round(x.aprov) + '%</td></tr>'; }).join('') + '</table></div></section>';
    return h;
  }

  // ----- Mundo -----
  function abaMundo(G) {
    var p = G.jogador, me = G.paises[p.pais], h = '';
    var tend = Object.keys(G.tend).map(function (k) { return { k: k, v: G.tend[k] }; }).sort(function (a, b) { return b.v - a.v; });
    h += '<div class="grid g2"><section class="card"><h3>Clima internacional</h3><p class="small">Tensão geopolítica: <b class="num">' + Math.round(G.global.tensao) + '/100</b> · crescimento mundial <b class="num">' + U.fmt(G.global.cresMundo, 1) + '%</b></p>' +
      '<p class="small">Ondas de opinião: ' + tend.slice(0, 2).filter(function (t) { return t.v > 0.03; }).map(function (t) { return '<span class="pill good">↑ ' + ideoNome(t.k) + '</span>'; }).join(' ') + ' ' + tend.slice(-2).filter(function (t) { return t.v < -0.03; }).map(function (t) { return '<span class="pill bad">↓ ' + ideoNome(t.k) + '</span>'; }).join(' ') + '</p>' +
      (G.global.choques.length ? G.global.choques.map(function (ch) { return '<span class="pill bad">' + esc(ch.nome) + '</span>'; }).join(' ') : '<p class="small muted">Sem crises globais ativas.</p>') + '</section>';
    h += '<section class="card"><h3>Organizações internacionais</h3><div class="scroll-x"><table class="t"><tr><th>Cargo</th><th>Titular</th><th>Até</th></tr>' + PG.ORGS.map(function (o) { var st = G.orgs[o.id], pc = PG.mundo.pais(G, st.pais); return '<tr' + (st.jogador ? ' class="me"' : '') + '><td><b>' + o.sigla + '</b> <span class="small muted">' + esc(o.cargo) + '</span></td><td>' + esc(st.titular) + ' <span class="small muted">' + (pc ? pc.def.bandeira : '') + '</span></td><td class="n">' + U.data(st.ate) + '</td></tr>'; }).join('') + '</table></div></section></div>';
    h += '<section class="card"><h3>União Europeia</h3><div class="grid g3"><div class="small"><span class="eyebrow">Comissão Europeia</span><br>' + esc(G.ue.comissaoPres) + ' <span class="muted">(' + ideoNome(G.ue.comissaoIdeo) + ', até ' + U.data(G.ue.comissaoAte) + ')</span></div><div class="small"><span class="eyebrow">Conselho Europeu</span><br>' + esc(G.ue.conselhoPres) + ' <span class="muted">(até ' + U.data(G.ue.conselhoAte) + ')</span></div><div class="small"><span class="eyebrow">Parlamento Europeu</span><br>' + esc(G.ue.pePres) + ' <span class="muted">(eleições ' + U.data(G.ue.proxEleicao) + ')</span></div></div></section>';
    h += '<section class="card"><h3>Países</h3><div class="scroll-x"><table class="t"><tr><th>País</th><th>Governo</th><th>Chefe</th><th>Aprov.</th><th>Cresc.</th><th>Infl.</th><th>Relação</th></tr>' +
      PG.mundo.todos(G).map(function (x) {
        var gov, chefe;
        if (x.detalhado) { var pp = PG.mundo.partidoChefe(x); gov = '<span class="partido-chip"><i style="background:' + pp.cor + '"></i>' + esc(pp.sigla) + '</span> <span class="small muted">' + ideoNome(pp.ideo) + '</span>'; chefe = x.gov.chefe; }
        else { gov = esc(x.gov.partido) + ' <span class="small muted">' + ideoNome(x.gov.ideo) + (x.def.regime !== 'democracia' ? ' · ' + (x.def.regime === 'autoritario' ? 'autoritário' : 'regime híbrido') : '') + '</span>'; chefe = x.gov.chefe; }
        var rel = x.id === p.pais ? '–' : Math.round(me.rel[x.id] || 0);
        return '<tr' + (x.id === p.pais ? ' class="me"' : '') + '><td>' + x.def.bandeira + ' ' + esc(x.def.nome) + '</td><td>' + gov + '</td><td class="small">' + esc(chefe) + '</td><td class="n">' + Math.round(x.aprov) + '%</td><td class="n">' + U.fmt(x.eco.cres, 1) + '%</td><td class="n">' + U.fmt(x.eco.inf, 1) + '%</td><td class="n ' + (rel > 30 ? 'up' : rel < 0 ? 'down' : '') + '">' + rel + '</td></tr>';
      }).join('') + '</table></div><p class="tiny muted">Relação: como cada governo vê o seu país (−100 a 100). Muda com acordos, sanções, visitas e leis com repercussão internacional.</p></section>';
    return h;
  }

  // ----- Carreira -----
  function abaCarreira(G) {
    var p = G.jogador, c = G.paises[p.pais], d = c.def, h = '';
    function status(cg) {
      if (K.tem(p, cg.id)) return '<span class="pill accent">atual</span>';
      var foi = p.historico.some(function (x) { return x.cargo === cg.id; });
      var acc = { eleicao: 'eleição', indireta: 'eleição indireta', nomeacao: 'nomeação', interna: 'eleição interna', governo: 'formação de governo', nomeacao_pm: 'nomeação pelo Presidente', indicacao: 'indicação' }[cg.acesso];
      var extra = '';
      if (cg.acesso === 'eleicao' || cg.acesso === 'indireta') {
        var tE = cg.tipo === 'eu_mep' ? G.ue.proxEleicao : c.eleicoes[cg.cal];
        var erro = K.podeCandidatar(G, p, cg);
        extra = '<span class="small muted">próxima: ' + (tE != null ? U.data(tE) : '–') + '</span> ' + (erro ? '<span class="small muted" title="' + esc(erro) + '">· ' + esc(erro.length > 70 ? erro.slice(0, 68) + '…' : erro) + '</span>' : '<button class="btn sm primary" data-a="candidatar" data-v="' + cg.id + '">Registrar candidatura</button>');
      } else if (cg.tipo === 'chefe_gov') extra = '<span class="small muted">Exige liderar o partido que forma o governo' + (d.id === 'uk' ? ' e ter assento nos Comuns' : '') + '.</span>';
      else if (cg.acesso === 'nomeacao' || cg.acesso === 'interna' || cg.acesso === 'indicacao') extra = '<span class="small muted">Prestígio mínimo ' + cg.prest + '. Peça pela ação "Pleitear nomeação".</span>';
      return (foi ? '<span class="pill good">já exerceu</span> ' : '') + '<span class="pill">' + acc + '</span> ' + extra;
    }
    h += secaoMapa(G);
    var nac = d.cargos.filter(function (x) { return x.tipo.indexOf('eu_') !== 0; }).sort(function (a, b) { return a.nivel - b.nivel; });
    h += '<section class="stack"><div class="row between"><h2>Caminho até o topo em ' + esc(d.nome) + '</h2><span class="small muted">' + { presidencial: 'Presidencialismo', parlamentar: 'Parlamentarismo', semipresidencial: 'Semipresidencialismo' }[d.sistema] + '</span></div><div class="escada">' +
      nac.map(function (cg) { var cls = K.tem(p, cg.id) ? 'atual' : p.historico.some(function (x) { return x.cargo === cg.id; }) ? 'feito' : ''; return '<div class="degrau ' + cls + '"><span class="nv">' + cg.nivel + '</span><div class="stack" style="gap:2px"><b>' + esc(cg.titulo) + '</b><span class="tiny muted">' + (cg.mandato ? 'mandato de ' + cg.mandato / 12 + ' anos' : 'sem mandato fixo') + (cg.limite ? ' · até ' + cg.limite + ' mandato(s) seguido(s)' : '') + '</span></div><div class="row">' + status(cg) + '</div></div>'; }).join('') + '</div></section>';
    if (c.ue) h += '<section class="stack"><h3>União Europeia</h3><div class="escada">' + d.cargos.filter(function (x) { return x.tipo.indexOf('eu_') === 0; }).map(function (cg) { var cls = K.tem(p, cg.id) ? 'atual' : ''; return '<div class="degrau ' + cls + '"><span class="nv">' + cg.nivel + '</span><div class="stack" style="gap:2px"><b>' + esc(cg.titulo) + '</b><span class="tiny muted">mandato de ' + cg.mandato / 12 + ' anos</span></div><div class="row">' + status(cg) + '</div></div>'; }).join('') + '</div></section>';
    h += '<section class="stack"><h3>Organizações internacionais</h3><div class="escada">' + PG.ORGS.map(function (o) {
      var erro = K.podeOrg(G, p, o), st = G.orgs[o.id];
      return '<div class="degrau' + (K.tem(p, 'org_' + o.id) ? ' atual' : '') + '"><span class="nv">' + o.sigla.slice(0, 3) + '</span><div class="stack" style="gap:2px"><b>' + esc(o.cargo) + '</b><span class="tiny muted">' + esc(o.convencao) + '</span></div><div class="row">' + (K.tem(p, 'org_' + o.id) ? '<span class="pill accent">atual</span>' : st.candidatoJogador ? '<span class="pill warn">candidatura apresentada</span>' : erro ? '<span class="small muted">' + esc(erro) + '</span>' : '<button class="btn sm primary" data-a="acao" data-v="org">Candidatar-se</button>') + '</div></div>';
    }).join('') + '</div></section>';
    h += '<div class="grid g2"><section class="card"><h3>Trajetória</h3>' + (p.historico.length ? '<div class="news">' + p.historico.slice().reverse().map(function (x) { var dd = K.cargoDef(p.pais, x.cargo); return '<div class="news-item"><span class="d">' + U.data(x.de) + '</span><span>' + esc(dd.titulo) + (x.area ? ' — ' + esc(PG.AREAS[x.area]) : '') + ' <span class="muted small">até ' + U.data(x.ate) + '</span></span></div>'; }).join('') + '</div>' : '<p class="empty">Ainda sem cargos encerrados.</p>') +
      '<h3>Leis aprovadas por você</h3>' + (p.leisAprovadas.length ? '<div class="row">' + p.leisAprovadas.map(function (l) { return '<span class="pill good">' + esc(l.nome) + '</span>'; }).join('') + '</div>' : '<p class="empty">Nenhuma ainda.</p>') + '</section>';
    h += '<section class="card"><h3>Conquistas</h3>' + (p.conquistas.length ? p.conquistas.map(function (x) { return '<div class="dever ok"><b>' + U.data(x.t) + '</b><span>' + esc(x.nome) + '</span></div>'; }).join('') : '<p class="empty">Nenhuma ainda.</p>') +
      '<h3>Relação com os grupos sociais</h3>' + PG.GRUPOS.map(function (g) { var v = p.grupos[g.id] || 0; return '<div class="stat ' + (v < -20 ? 'bad' : v > 20 ? 'good' : '') + '"><span class="lbl">' + esc(g.nome) + '</span><span class="val">' + U.sinal(v, 0) + '</span><div class="bar"><span style="width:' + ((v + 100) / 2) + '%"></span></div></div>'; }).join('') + '</section></div>';
    return h;
  }

  // ----- Notícias -----
  function abaNoticias(G) {
    var p = G.jogador, f = UI.filtroNoticias;
    var lista = G.noticias.filter(function (n) {
      if (f === 'pais') return n.pais === p.pais;
      if (f === 'mim') return n.tipo === 'jogador' || n.txt.indexOf(p.nome) >= 0;
      if (f === 'ue') return n.pais === 'ue';
      if (f === 'mundo') return n.pais !== p.pais;
      return true;
    }).slice(0, 150);
    var nomes = { mundo: 'Mundo', ue: 'UE' };
    var h = '<div class="row">' + [['pais', 'Meu país'], ['mundo', 'Outros países'], ['ue', 'União Europeia'], ['mim', 'Sobre mim'], ['todas', 'Tudo']].map(function (x) { return '<button class="btn sm' + (f === x[0] ? ' primary' : '') + '" data-a="filtroN" data-v="' + x[0] + '">' + x[1] + '</button>'; }).join('') + '</div>';
    h += '<section class="card"><div class="news">' + (lista.length ? lista.map(function (n) {
      var pc = PG.mundo.pais(G, n.pais);
      return '<div class="news-item' + (n.tipo === 'jogador' ? ' jogador' : '') + '"><span class="d">' + U.data(n.t) + '</span><span><span class="tag">' + (pc ? pc.def.bandeira + ' ' : '') + (nomes[n.pais] || '') + ' ' + esc(n.tipo) + '</span>' + esc(n.txt) + '</span></div>';
    }).join('') : '<p class="empty">Sem notícias neste filtro.</p>') + '</div></section>';
    return h;
  }

  // ----- Enciclopédia -----
  function abaEnciclopedia() {
    var a = UI.encArea, h = '<div class="row">' + [['ideologias', 'Ideologias'], ['conceitos', 'Conceitos e regras'], ['politicas', 'Políticas públicas'], ['locais', 'Projetos locais'], ['ue', 'Legislação da UE']].map(function (x) { return '<button class="btn sm' + (a === x[0] ? ' primary' : '') + '" data-a="enc" data-v="' + x[0] + '">' + x[1] + '</button>'; }).join('') + '</div>';
    if (a === 'ideologias') h += '<div class="grid g2">' + PG.IDEOLOGIAS.map(function (i) { return '<section class="card"><div class="row between"><h3>' + esc(i.nome) + '</h3>' + (i.jogavel ? '' : '<span class="pill">só conceito</span>') + '</div><p>' + esc(i.resumo) + '</p>' + eixos(i.pos) + '<p class="small"><b>Pensadores:</b> ' + esc(i.pensadores) + '</p><p class="small"><b>Exemplos:</b> ' + esc(i.exemplos) + '</p><p class="small muted"><b>Debate:</b> ' + esc(i.critica) + '</p></section>'; }).join('') + '</div>';
    if (a === 'conceitos') {
      var cats = {}; PG.CONCEITOS.forEach(function (x) { (cats[x.cat] = cats[x.cat] || []).push(x); });
      h += Object.keys(cats).map(function (k) { return '<section class="card"><h3>' + esc(k) + '</h3>' + cats[k].map(function (x) { return '<div><b>' + esc(x.nome) + '.</b> <span class="small">' + esc(x.txt) + '</span></div>'; }).join('') + '</section>'; }).join('');
    }
    if (a === 'politicas') h += '<section class="card"><div class="scroll-x"><table class="t"><tr><th>Política</th><th>Exemplo real</th><th>Efeitos de longo prazo</th></tr>' + PG.POLITICAS.map(function (x) { return '<tr><td><b>' + esc(x.nome) + '</b><br><span class="small muted">' + esc(PG.AREAS[x.area]) + (x.iniciativa === 'executivo' ? ' · iniciativa do Executivo' : '') + (x.decreto ? ' · pode ser por decreto' : '') + '</span></td><td class="small">' + esc(x.exemplo) + '</td><td>' + efeitosChips(x.ef) + '</td></tr>'; }).join('') + '</table></div></section>';
    if (a === 'locais') h += '<section class="card"><div class="scroll-x"><table class="t"><tr><th>Projeto</th><th>Custo</th><th>Exemplo</th></tr>' + PG.PROJETOS_LOCAIS.map(function (x) { return '<tr><td><b>' + esc(x.nome) + '</b></td><td class="n">' + x.custo + '</td><td class="small">' + esc(x.exemplo) + '</td></tr>'; }).join('') + '</table></div></section>';
    if (a === 'ue') h += '<section class="card"><div class="scroll-x"><table class="t"><tr><th>Proposta</th><th>Referência</th><th>Efeitos</th></tr>' + PG.POLITICAS_UE.map(function (x) { return '<tr><td><b>' + esc(x.nome) + '</b><br><span class="small muted">pasta: ' + esc(x.area) + '</span></td><td class="small">' + esc(x.exemplo) + '</td><td>' + efeitosChips(x.ef) + '</td></tr>'; }).join('') + '</table></div></section>';
    return h;
  }

  // ================= modais =================
  function abrirAcao(id) {
    var G = PG.G, a = U.byId(PG.acoes.LISTA, id);
    if (id === 'orcamento') { var cO = G.paises[G.jogador.pais]; UI.modal = { tipo: 'orc', valores: Object.assign({}, cO.orcAreas || {}) }; render(); return; }
    if (id === 'ministerio') { UI.modal = { tipo: 'ministerio' }; render(); return; }
    if (id === 'bastidores') { UI.aba = 'bastidores'; render(); window.scrollTo(0, 0); return; }
    if (!a.arg) { executar(id, null); return; }
    UI.modal = { tipo: 'arg', acao: id, passo: 1 };
    render();
  }

  function modalHTML(G) {
    var m = UI.modal, p = G.jogador, c = G.paises[p.pais];
    if (m.tipo === 'resumo') return resumoHTML(G, m);
    if (m.tipo === 'neg') return modalNegociar(G, m);
    if (m.tipo === 'orc') return modalOrc(G, m);
    if (m.tipo === 'entrevista') return modalEntrevista(G, m);
    if (m.tipo === 'discurso') return modalDiscurso(G, m);
    if (m.tipo === 'ministerio') return modalMinisterio(G, m);
    if (m.tipo === 'perfil') return modalPerfil(G, m);
    if (m.tipo === 'conversa') return modalConversa(G, m);
    if (m.tipo === 'lei') return modalLei(G, m);
    if (m.tipo === 'escolherNpc') {
      var bE = U.byId(c.projetos, m.bill);
      return modalBase('Negociar votos', esc(PG.leg.nomeProjeto(bE)), '<p class="small">Com quem você quer falar? Líderes orientam bancadas inteiras; coordenadores de frentes movem votos de vários partidos.</p><div class="opcao-lista">' + c.politicos.slice().sort(function (x, y) { return y.influencia - x.influencia; }).map(function (n) {
        var al = PG.leg.alinhamento(PG.leg.polDe(bE).pos, n.pos, bE.revogar);
        return '<button class="opcao" data-a="negociar" data-v="' + n.id + '"><span class="tt"><span>' + esc(n.nome) + ' · ' + esc(PG.bast.sigla(c, n.partido)) + '</span><span class="row" style="gap:4px"><span class="pill">' + n.influencia + ' votos</span><span class="pill ' + (al > 0.2 ? 'good' : al < -0.2 ? 'bad' : '') + '">' + (al > 0.2 ? 'a favor' : al < -0.2 ? 'contra' : 'indeciso') + '</span>' + relPill(n.rel) + '</span></span><span class="small muted">' + esc(n.cargo) + '</span></button>';
      }).join('') + '</div>', '');
    }
    if (m.tipo === 'texto') return '<div class="modal-bg" data-a="fechar-fundo"><div class="modal" role="dialog" aria-modal="true"><div class="modal-h"><h3>' + esc(m.titulo) + '</h3><button class="btn sm ghost" data-a="fechar">Fechar</button></div><div class="modal-b">' + m.html + '</div></div></div>';
    var a = U.byId(PG.acoes.LISTA, m.acao), corpo = '', titulo = a.nome;
    function op(v, tt, sub, dis, extra) { return '<button class="opcao" data-a="arg" data-v="' + esc(typeof v === 'string' ? v : JSON.stringify(v)) + '"' + (dis ? ' disabled' : '') + '><span class="tt"><span>' + tt + '</span>' + (extra || '') + '</span>' + (sub ? '<span class="small muted">' + sub + '</span>' : '') + '</button>'; }
    switch (a.arg) {
      case 'grupo': corpo = PG.GRUPOS.map(function (g) { return op(g.id, esc(g.nome), 'Porta-voz: ' + esc(g.voz), false, '<span class="pill">' + U.sinal(p.grupos[g.id] || 0, 0) + '</span>'); }).join(''); break;
      case 'partido':
        corpo = c.partidos.filter(function (x) { return x.id !== p.partido; }).map(function (x) { var dd = PG.eleicoes.dist(x.pos, p.pos); return op(x.id, chipPartido(x) + ' ' + esc(x.nome), ideoNome(x.ideo) + ' · ' + x.cad + ' cadeiras', false, '<span class="pill ' + (dd < 60 ? 'good' : dd > 140 ? 'bad' : '') + '">afinidade ' + Math.round(100 - dd / 3) + '</span>'); }).join('');
        if (a.id === 'trocar_partido' && c.id === 'br') corpo = '<p class="small">Janela partidária: ' + (Math.abs(c.eleicoes.geral - G.t - 6.5) <= 0.5 || Math.abs(c.eleicoes.municipal - G.t - 6.5) <= 0.5 ? '<b class="up">aberta agora</b>' : 'fechada; quem tem mandato proporcional perde o mandato ao trocar') + '.</p>' + corpo;
        break;
      case 'partido_coal': corpo = c.partidos.filter(function (x) { return x.id !== p.partido; }).map(function (x) { var dentro = c.gov.coal.indexOf(x.id) >= 0; return op(x.id, chipPartido(x) + ' ' + esc(x.nome), (dentro ? 'Na base — escolher retira do governo' : 'Fora do governo — convidar') + ' · ' + x.cad + ' cadeiras', false, '<span class="pill ' + (dentro ? 'good' : '') + '">' + (dentro ? 'na base' : ideoNome(x.ideo)) + '</span>'); }).join(''); break;
      case 'cargo_eletivo':
        corpo = c.def.cargos.filter(function (x) { return x.acesso === 'eleicao' || x.acesso === 'indireta'; }).map(function (x) {
          var err = K.podeCandidatar(G, p, x);
          var ch = !err && x.tipo !== 'chefe_ambos' && x.tipo !== 'chefe_estado' && x.acesso === 'eleicao' ? (x.tipo.indexOf('exec') === 0 ? K.chanceExecutivo(G, p, c, x) : K.chanceLegislativa(G, p, c, x)) : null;
          return op(x.id, esc(x.titulo), err ? esc(err) : 'Eleição em ' + U.dataLonga(x.tipo === 'eu_mep' ? G.ue.proxEleicao : c.eleicoes[x.cal]), !!err, ch != null ? '<span class="pill">pesquisa hoje: ' + U.fmt(ch * 100, 0) + '%</span>' : '');
        }).join(''); break;
      case 'campanha': corpo = [['comicio', 'Comício', 30], ['tv', 'Propaganda de rádio e TV', 90], ['digital', 'Campanha digital', 40], ['porta', 'Corpo a corpo', 5], ['debate', 'Debate na TV (arriscado)', 0]].map(function (x) { return op(x[0], x[1], 'Custo: ' + x[2] + ' mil', p.fundos < x[2]); }).join(''); break;
      case 'nomeacao':
        if (m.passo === 2) { titulo = 'Qual pasta?'; corpo = Object.keys(PG.AREAS).map(function (ar) { var oc = c.gov.ministros.filter(function (mm) { return mm.area === ar; })[0]; return op({ alvo: m.alvo, area: ar }, esc(PG.AREAS[ar]), oc ? 'Hoje: ' + esc(oc.nome) + ' (' + esc(U.byId(c.partidos, oc.partido).sigla) + ')' : ''); }).join(''); break; }
        corpo = [['ministro', 'Ministério', 'Seu partido precisa estar no governo.'], ['min_junior', 'Secretaria de Estado / ministro júnior', 'Degrau antes do ministério (Portugal, Reino Unido).'], ['pres_casa', 'Presidência da sua casa legislativa', 'Eleição entre os pares.'], ['comissario', 'Comissário(a) Europeu(eia)', 'Indicado pelo governo nacional.'], ['pres_comissao', 'Presidência da Comissão Europeia', 'Indicação do Conselho Europeu e voto do Parlamento Europeu.'], ['pres_conselho', 'Presidência do Conselho Europeu', 'Eleição pelos chefes de governo.']]
          .filter(function (x) { if (x[0] === 'min_junior') return c.def.cargos.some(function (y) { return y.tipo === 'min_junior'; }); if (x[0].indexOf('pres_c') === 0 || x[0] === 'comissario') return c.ue; return true; })
          .map(function (x) { return op({ alvo: x[0], area: null, passo2: x[0] === 'ministro' || x[0] === 'min_junior' }, x[1], x[2]); }).join(''); break;
      case 'org': corpo = PG.ORGS.map(function (o) { var e = K.podeOrg(G, p, o); return op(o.id, esc(o.cargo), e ? esc(e) : 'Vaga em ' + U.dataLonga(G.orgs[o.id].ate), !!e); }).join(''); break;
      case 'pais': corpo = PG.mundo.todos(G).filter(function (x) { return x.id !== p.pais; }).map(function (x) { var r = Math.round(x.rel[p.pais] || 0); return op(x.id, x.def.bandeira + ' ' + esc(x.def.nome), 'Governo: ' + esc(x.detalhado ? PG.mundo.partidoChefe(x).sigla : x.gov.partido) + (x.eco.conf < 45 ? ' · confiança do mercado ' + Math.round(x.eco.conf) : ''), false, '<span class="pill ' + (r > 30 ? 'good' : r < 0 ? 'bad' : '') + '">relação ' + r + '</span>'); }).join(''); break;
      case 'orcamento': corpo = op('1', 'Expansão de gastos', 'Investimento e programas sociais; aquece a economia, aumenta o déficit e desagrada o mercado.') + op('0', 'Orçamento neutro', 'Mantém o tamanho do gasto.') + op('-1', 'Contenção de despesas', 'Corta gastos; esfria a economia e reduz o déficit.'); break;
      case 'regiao': corpo = PG.mapa.regioes(c).map(function (r) { return op(r.id, esc(r.nome), (r.ev ? r.ev + ' delegados · ' : 'peso ' + r.peso + '% · ') + 'sua presença: ' + ((p.campRegiao && p.campRegiao[r.id]) || 0)); }).join(''); break;
      case 'local': corpo = PG.PROJETOS_LOCAIS.map(function (x) { var feito = p.local && p.local.projetos[x.id] != null; return op(x.id, esc(x.nome), 'Custo ' + x.custo + ' · caixa atual ' + U.fmt(p.local ? p.local.caixa : 0, 0) + ' · ex.: ' + esc(x.exemplo), feito, feito ? '<span class="pill good">feito</span>' : ''); }).join(''); break;
      case 'projeto': corpo = c.projetos.filter(function (b) { return b.estado === 'tramitando'; }).map(function (b) { return op(b.id, esc(PG.leg.nomeProjeto(b)), 'Votação em ' + U.data(b.proxVotacao) + ' · autor: ' + esc(b.autor.nome)); }).join('') || '<p class="empty">Nenhum projeto em tramitação.</p>'; break;
      case 'projeto_ue': corpo = G.ue.projetos.filter(function (b) { return b.estado === 'tramitando'; }).map(function (b) { return op(b.id, esc(PG.eco.POLUE[b.pol].nome), 'Etapa: ' + (b.etapa ? 'Conselho' : 'Parlamento Europeu')); }).join('') || '<p class="empty">Nada em tramitação na UE.</p>'; break;
      case 'negociacao':
        if (m.passo === 2) {
          var b2 = U.byId(c.projetos, m.bill); titulo = 'Negociar: ' + PG.leg.nomeProjeto(b2);
          corpo = '<div class="row"><button class="btn sm' + (m.sentido !== 'contra' ? ' primary' : '') + '" data-a="sentido" data-v="favor">Convencer a votar a favor</button><button class="btn sm' + (m.sentido === 'contra' ? ' primary' : '') + '" data-a="sentido" data-v="contra">Convencer a votar contra</button></div>' +
            c.partidos.filter(function (x) { return x.cad > 0; }).map(function (x) { var pr = PG.leg.apoioPartido(G, c, x, b2); return op({ bill: m.bill, partido: x.id, sentido: m.sentido || 'favor' }, chipPartido(x) + ' ' + esc(x.nome), x.cad + ' deputados' + (c.def.senado ? ' · ' + x.sen + ' senadores' : ''), false, '<span class="pill ' + (pr > 0.5 ? 'good' : 'bad') + '">' + U.fmt(pr * 100, 0) + '% a favor</span>'); }).join('');
          break;
        }
        corpo = c.projetos.filter(function (b) { return b.estado === 'tramitando'; }).map(function (b) { return op({ bill: b.id, passo2: true }, esc(PG.leg.nomeProjeto(b)), 'Votação em ' + U.data(b.proxVotacao)); }).join('') || '<p class="empty">Nenhum projeto em tramitação.</p>'; break;
      case 'politica': case 'politica_area': case 'politica_decreto': corpo = seletorPolitica(G, a); break;
      case 'politica_ue': corpo = PG.POLITICAS_UE.map(function (x) { var vig = !!G.ue.leis[x.id]; var fora = K.tem(p, 'comissario') && !K.tem(p, 'pres_comissao') && p.funcao.areaUE !== x.area; return op({ pol: x.id, revogar: vig }, (vig ? 'Revogar: ' : '') + esc(x.nome), esc(x.exemplo) + ' · pasta: ' + esc(x.area), fora, efeitosChips(x.ef, vig)); }).join(''); break;
    }
    return '<div class="modal-bg" data-a="fechar-fundo"><div class="modal" role="dialog" aria-modal="true" aria-label="' + esc(titulo) + '"><div class="modal-h"><div class="stack" style="gap:2px"><span class="eyebrow">' + esc(a.grupo) + (a.pa ? ' · ' + a.pa + ' pt de agenda' : '') + '</span><h3>' + esc(titulo) + '</h3><span class="small muted">' + esc(a.desc) + '</span></div><button class="btn sm ghost" data-a="fechar">Fechar</button></div><div class="modal-b"><div class="opcao-lista">' + corpo + '</div></div></div></div>';
  }

  function seletorPolitica(G, a) {
    var p = G.jogador, c = G.paises[p.pais];
    var area = a.arg === 'politica_area' ? p.funcao.area : null;
    var lista = PG.leisCustom.todas(G).filter(function (x) {
      if (x.custom && x.autor !== p.nome && a.id !== 'propor_gov') return false;
      if (area && x.area !== area) return false;
      if (UI.polArea !== 'todas' && !area && x.area !== UI.polArea) return false;
      if (UI.polBusca && (x.nome + ' ' + x.exemplo).toLowerCase().indexOf(UI.polBusca.toLowerCase()) < 0) return false;
      return true;
    });
    var h = '<div class="card flat" style="padding:12px"><div class="row between"><span class="small"><b>Quer algo que não está na lista?</b> Escreva a sua própria lei.</span><button class="btn sm primary" data-a="redigir">Redigir lei própria</button></div></div>';
    if (!area) h += '<div class="row"><input type="text" id="pol-busca" placeholder="Buscar política ou exemplo (ex.: Bolsa Família, NHS)" value="' + esc(UI.polBusca) + '" style="flex:1;min-width:200px"></div><div class="row">' + ['todas'].concat(Object.keys(PG.AREAS)).map(function (k) { return '<button class="btn sm' + (UI.polArea === k ? ' primary' : '') + '" data-a="polArea" data-v="' + k + '">' + (k === 'todas' ? 'Todas' : esc(PG.AREAS[k])) + '</button>'; }).join('') + '</div>';
    else h += '<p class="small">Sua pasta: <b>' + esc(PG.AREAS[area]) + '</b>.</p>';
    h += lista.map(function (x) {
      var rev = !!c.leis[x.id];
      var opts = { executivo: a.id !== 'propor', area: area };
      var err = PG.leg.validar(G, c, x.id, rev, opts);
      if (!err && a.id === 'mp') { if (c.def.leg.mp && x.pec && x.pec.indexOf(c.id) >= 0) err = 'Medida provisória não trata de matéria constitucional.'; if (!c.def.leg.mp && !x.decreto) err = 'Exige lei: não pode ser feito por ' + c.def.leg.decreto + '.'; }
      var ap = PG.eco.apoioPublico(x, rev), al = PG.leg.alinhamento(x.pos, p.pos, rev);
      var pec = x.pec && x.pec.indexOf(c.id) >= 0;
      return '<button class="opcao" data-a="arg" data-v="' + esc(JSON.stringify({ pol: x.id, revogar: rev })) + '"' + (err ? ' disabled' : '') + '><span class="tt"><span>' + (rev ? 'Revogar: ' : '') + esc(x.nome) + (x.custom ? ' <span class="pill accent">sua lei</span>' : '') + '</span><span class="row" style="gap:4px"><span class="pill ' + (ap >= 55 ? 'good' : ap < 45 ? 'bad' : '') + '">' + U.fmt(ap, 0) + '% a favor</span><span class="pill ' + (al > 0.2 ? 'good' : al < -0.2 ? 'bad' : '') + '">' + (al > 0.2 ? 'você apoia' : al < -0.2 ? 'contra suas ideias' : 'neutra p/ você') + '</span>' + (pec ? '<span class="pill warn">emenda constitucional</span>' : '') + '</span></span>' +
        '<span class="small muted">' + esc(x.exemplo) + '</span><span class="row" style="gap:4px">' + efeitosChips(x.ef, rev) + '</span>' + (err ? '<span class="small down">' + esc(err) + '</span>' : '') + '</button>';
    }).join('');
    return h;
  }

  function resumoHTML(G, m) {
    var p = G.jogador, r = m.r;
    var novas = G.noticias.filter(function (n) { return n.t === G.t - 1 && (n.pais === p.pais || n.tipo === 'jogador' || n.tipo === 'crise' || n.tipo === 'eleicao' && n.pais === 'ue'); }).slice(0, 10);
    function d(v, l) { return '<span class="pill ' + (v > 0.4 ? 'good' : v < -0.4 ? 'bad' : '') + '">' + l + ' ' + U.sinal(v, 1) + '</span>'; }
    return '<div class="modal-bg"><div class="modal" role="dialog" aria-modal="true" aria-label="Resumo do mês"><div class="modal-h"><div class="stack" style="gap:2px"><span class="eyebrow">Fim de ' + U.MESES_LONGOS[U.mes(G.t - 1)] + ' de ' + U.ano(G.t - 1) + '</span><h3>O que aconteceu</h3></div></div><div class="modal-b"><div class="row">' + d(r.pop, 'popularidade') + d(r.prest, 'prestígio') + d(r.fama, 'notoriedade') + '</div>' +
      (r.mudouCargo ? '<p><b>Mudança na sua situação:</b> ' + esc(K.tituloAtual(p)) + '</p>' : '') +
      (function () { var cc = G.paises[p.pais], up = cc.ultimaPres; return up && up.t === G.t - 1 && (up.mapa2 || up.mapa) ? '<b class="small">Resultado por região: ' + esc(up.cargo || '') + '</b>' + mapaHTML(G, cc, up.mapa2 || up.mapa) : ''; })() +
      (function () { var cl = (G.jornal || []).filter(function (x) { return x.jogador && x.t >= G.t - 1; }).slice(0, 6); return cl.length ? '<div class="stack"><b class="small">Você na imprensa</b>' + cl.map(function (x) { return '<details class="small clip"><summary><b>' + esc(x.jornal) + '</b>: ' + esc(x.manchete) + ' <span class="pill ' + (x.tom > 0.3 ? 'good' : x.tom < -0.3 ? 'bad' : '') + '">' + (x.tom > 0.3 ? 'favorável' : x.tom < -0.3 ? 'desfavorável' : 'neutra') + '</span></summary><p class="muted">' + esc(x.linha || '') + '</p>' + (x.corpo ? '<p class="corpo">' + esc(x.corpo) + '</p>' : '') + '</details>'; }).join('') + '</div>' : ((G.recados || []).some(function (x) { return !x.resolvido; }) ? '' : ''); })() +
      ((G.recados || []).filter(function (x) { return !x.resolvido; }).length ? '<p class="small"><b>' + (G.recados || []).filter(function (x) { return !x.resolvido; }).length + ' recado(s)</b> esperando resposta em Bastidores.</p>' : '') +
      '<div class="news">' + (novas.length ? novas.map(function (n) { var pc = PG.mundo.pais(G, n.pais); return '<div class="news-item' + (n.tipo === 'jogador' ? ' jogador' : '') + '"><span class="d">' + (pc ? pc.def.bandeira : n.pais === 'ue' ? 'UE' : '🌐') + '</span><span>' + esc(n.txt) + '</span></div>'; }).join('') : '<p class="empty">Um mês tranquilo.</p>') + '</div></div><div class="modal-f"><button class="btn primary" data-a="fechar">Continuar</button></div></div></div>';
  }

  // ================= Bastidores =================
  function relPill(v) { v = Math.round(v); return '<span class="pill ' + (v >= 25 ? 'good' : v <= -25 ? 'bad' : '') + '">' + (v > 0 ? '+' : '') + v + '</span>'; }
  function abaBastidores(G) {
    var p = G.jogador, c = G.paises[p.pais], h = '';
    if (!c.politicos) PG.bast.iniciar(G, c);
    var rec = (G.recados || []).filter(function (r) { return !r.resolvido; });
    h += '<div class="row between"><h2>Bastidores</h2><span class="small muted">' + (PG.ia.pronto() ? 'Conversas com IA ativas: ' + esc(PG.ia.rotulo()) : 'IA desligada: negociação por propostas. Ligue a IA para conversar livremente.') + ' <button class="btn sm" data-a="ia">Configurar IA</button></span></div>';
    h += '<section class="card' + (rec.length ? ' alert' : '') + '"><h3>Recados no gabinete</h3>' + (rec.length ? rec.map(function (r) {
      return '<div class="stack" style="padding:10px 0;border-bottom:1px solid var(--line)">' + (r.remetente ? '<span class="eyebrow">De: ' + esc(r.remetente) + (r.ia ? ' · IA' : '') + '</span>' : '') + '<b>' + esc(r.titulo) + '</b><span class="small">' + esc(r.texto) + '</span><div class="row">' + r.opcoes.map(function (o, i) { return '<button class="btn sm' + (/Recusar|recusar|Ignorar|Não /.test(o.txt) ? '' : ' primary') + '" data-a="recado" data-id="' + r.id + '" data-v="' + o.acao + '" data-i="' + i + '">' + esc(o.txt) + '</button>'; }).join('') + '</div></div>';
    }).join('') : '<p class="empty">Ninguém pediu nada este mês. Com mais poder, mais gente bate à sua porta.</p>') + '</section>';
    // investigação
    var inv = p.investigacao;
    if (inv || (p.provas || []).length) {
      var fases = ['imprensa', 'inquerito', 'denuncia', 'julgamento'], nomes = { imprensa: 'Reportagens', inquerito: 'Inquérito', denuncia: 'Denúncia', julgamento: 'Julgamento' + (inv && inv.foro ? ' no Supremo (foro)' : '') };
      h += '<section class="card"><div class="row between"><h3>' + (inv ? esc(inv.nome) : 'Seu rastro') + '</h3><span class="pill ' + (p.risco > 0.4 ? 'bad' : p.risco > 0.15 ? 'warn' : '') + '">risco ' + Math.round(Math.min(1, p.risco) * 100) + '%</span></div>' +
        (inv ? '<div class="trilha">' + fases.map(function (f) { var i = fases.indexOf(f), a = fases.indexOf(inv.fase); return '<span class="' + (i < a ? 'feito' : i === a ? 'agora' : '') + '">' + nomes[f] + '</span>'; }).join('') + '</div><p class="small">Gravidade das provas: ' + Math.round(inv.gravidade * 100) + '% · defesa contratada: ' + inv.defesa + '. As ações de defesa aparecem no Gabinete.</p>' : '') +
        '<p class="small muted">' + (p.provas || []).length + ' ato(s) fora da lei deixaram rastro: ' + (p.provas || []).slice(-4).map(function (x) { return x.tipo + (x.valor ? ' (' + x.valor + ' mil)' : '') + ' em ' + U.data(x.t); }).join(', ') + '. Quem recebeu dinheiro pode delatar se for investigado.</p></section>';
    }
    // falas
    var falas = (G.falas || []).slice(0, 8);
    h += '<div class="grid g2"><section class="card"><h3>O que estão dizendo</h3>' + (falas.length ? falas.map(function (f) { return '<div class="small"><b>' + esc(f.nome) + '</b> <span class="muted">(' + esc(f.partido) + ', ' + U.data(f.t) + ')</span>: “' + esc(f.fala) + '”' + (f.ia ? ' <span class="pill">IA</span>' : '') + '</div>'; }).join('') : '<p class="empty">Quando você apresentar projetos ou se envolver em polêmicas, os políticos vão comentar aqui.</p>') + '</section>';
    var prom = (p.promessas || []).slice(-8).reverse();
    h += '<section class="card"><h3>Compromissos</h3>' + (prom.length ? prom.map(function (x) { var n = x.npc ? U.byId(c.politicos, x.npc) : null; return '<div class="dever ' + (x.estado === 'quebrada' ? 'pend' : x.estado === 'cumprida' ? 'ok' : '') + '"><b>' + x.estado + '</b><span class="small">' + esc(x.txt) + (n ? ' — com ' + esc(n.nome) : x.lobby ? ' — com um lobista' : '') + '</span></div>'; }).join('') : '<p class="empty">Nenhum acordo ainda. Promessas quebradas viram retaliação.</p>') + '</section></div>';
    // políticos
    var todos = c.politicos.slice().sort(function (a, b) { return b.influencia - a.influencia; });
    var lista = UI.verTodos ? todos : todos.slice(0, 20);
    h += '<section class="card"><div class="row between"><h3>Quem decide os votos</h3><span class="small muted">Líderes orientam bancadas; coordenadores de frentes movem votos de vários partidos.</span></div><div class="scroll-x"><table class="t"><tr><th>Político</th><th>Cargo</th><th>Votos</th><th>Relação</th><th>Última lembrança</th><th></th></tr>' +
      lista.map(function (n) {
        var pa = U.byId(c.partidos, n.partido), f = n.faccao ? U.byId(c.faccoes, n.faccao) : null;
        var tags = (n.rancor > 40 ? ' <span class="pill bad">rancor</span>' : '') + (n.deve > 0 ? ' <span class="pill good">te deve ' + n.deve + '</span>' : '') + (n.investigado ? ' <span class="pill warn">investigado</span>' : '') + (n.ganancia > 0.75 && n.rel > 20 ? ' <span class="pill">fisiológico</span>' : '');
        return '<tr><td><button class="link" data-a="perfil" data-v="' + n.id + '"><b>' + esc(n.nome) + '</b></button> ' + chipPartido(pa) + (n.real ? ' <span class="pill accent">real</span>' : '') + tags + '<br><span class="tiny muted">' + PG.elenco.idade(G, n) + ' anos</span></td><td class="small">' + esc(n.cargo) + (f && !n.liderFaccao ? '<br><span class="muted">' + esc(f.nome) + '</span>' : '') + '</td><td class="n">' + n.influencia + '</td><td>' + relPill(n.rel) + '</td><td class="small muted">' + (n.memoria[0] ? esc(n.memoria[0].txt) : '—') + '</td>' +
          '<td><div class="row" style="flex-wrap:nowrap"><button class="btn sm" data-a="conversa" data-v="' + n.id + '">Conversar</button><button class="btn sm primary" data-a="negociar" data-v="' + n.id + '">Negociar</button></div></td></tr>';
      }).join('') + '</table></div>' + (todos.length > 20 ? '<button class="btn sm ghost" data-a="verTodos">' + (UI.verTodos ? 'Mostrar só os 20 mais influentes' : 'Ver todos os ' + todos.length + ' políticos') + '</button>' : '') + '</section>';
    // facções
    h += '<section class="card"><h3>Bancadas e facções</h3><div class="grid g2">' + (c.faccoes || []).map(function (f) {
      var tam = U.sum(f.partidos, function (pid) { return PG.bast.membros(c, f, pid); }), lid = U.byId(c.politicos, f.lider);
      var membro = (p.faccoes || []).indexOf(f.id) >= 0;
      return '<div class="stack" style="border:1px solid var(--line);border-radius:10px;padding:12px"><div class="row between"><b>' + esc(f.nome) + '</b><span class="row">' + (membro ? '<span class="pill accent">você integra</span>' : '') + relPill(f.rel) + '</span></div><span class="small muted">' + esc(f.desc || '') + '</span>' +
        '<span class="small">' + tam + ' parlamentares · ' + (f.estilo === 'fisiologica' ? 'vota por cargos e emendas' : 'vota por convicção') + (lid ? ' · coordena: ' + esc(lid.nome) : '') + '</span>' +
        '<div class="row" style="gap:4px">' + f.gosta.map(function (x) { return PG.eco.POL[x] ? '<span class="pill good">' + esc(PG.eco.POL[x].nome) + '</span>' : ''; }).join('') + f.odeia.map(function (x) { return PG.eco.POL[x] ? '<span class="pill bad">' + esc(PG.eco.POL[x].nome) + '</span>' : ''; }).join('') + '</div>' +
        (lid ? '<div class="row"><button class="btn sm primary" data-a="negociar" data-v="' + lid.id + '">Negociar com a bancada</button></div>' : '') + '</div>';
    }).join('') + '</div></section>';
    return h;
  }

  // ================= Imprensa =================
  function abaImprensa(G) {
    var p = G.jogador, sel = UI.impPais || p.pais, esc0 = UI.impEscopo || 'todos';
    var opcoesP = PG.mundo.todos(G).map(function (x) { return '<option value="' + x.id + '"' + (x.id === sel ? ' selected' : '') + '>' + x.def.bandeira + ' ' + esc(x.def.nome) + '</option>'; }).join('');
    var h = '<div class="row between"><h2>Imprensa</h2><div class="row"><select id="imp-pais" aria-label="País"><option value="intl"' + (sel === 'intl' ? ' selected' : '') + '>🌐 Imprensa internacional</option>' + opcoesP + '</select></div></div>';
    h += '<div class="row">' + [['todos', 'Todas as capas'], ['nacional', 'Nacionais'], ['regional', 'Estaduais e regionais'], ['mim', 'Sobre você'], ['agencia', 'Linha do tempo']].map(function (x) { return '<button class="btn sm' + (esc0 === x[0] ? ' primary' : '') + '" data-a="impEscopo" data-v="' + x[0] + '">' + x[1] + '</button>'; }).join('') + '</div>';
    if (esc0 === 'agencia') {
      var lista = G.noticias.filter(function (n) { return sel === 'intl' ? true : n.pais === sel; }).slice(0, 120);
      return h + '<section class="card"><div class="news">' + lista.map(function (n) { return '<div class="news-item' + (n.tipo === 'jogador' ? ' jogador' : '') + '"><span class="d">' + U.data(n.t) + '</span><span><span class="tag">' + esc(n.tipo) + '</span>' + esc(n.txt) + '</span></div>'; }).join('') + '</div></section>';
    }
    var itens = (G.jornal || []).filter(function (x) {
      if (esc0 === 'mim') return x.jogador;
      if (sel === 'intl') return x.escopo === 'internacional';
      if (x.pais !== sel) return false;
      if (esc0 === 'nacional') return x.escopo === 'nacional';
      if (esc0 === 'regional') return x.escopo === 'regional';
      return true;
    });
    if (!itens.length) return h + '<section class="card"><p class="empty">' + (esc0 === 'mim' ? 'Você ainda não saiu em nenhum jornal. Desconhecidos não viram notícia: cresça na sua região primeiro.' : 'Nenhuma reportagem neste filtro ainda.') + '</p></section>';
    var porJornal = {};
    itens.forEach(function (x) { var k = x.jornal + '|' + (x.regiao || ''); (porJornal[k] = porJornal[k] || []).push(x); });
    var ks = Object.keys(porJornal).sort(function (a, b) { return porJornal[b][0].t - porJornal[a][0].t || porJornal[b].length - porJornal[a].length; }).slice(0, 24);
    h += '<div class="grid g2">' + ks.map(function (k) {
      var xs = porJornal[k], j = xs[0];
      var linha = j.lean < -0.3 ? 'centro-esquerda/esquerda' : j.lean > 0.3 ? 'centro-direita/direita' : 'centro';
      return '<article class="card jornal"><div class="row between"><span class="masthead">' + esc(j.jornal) + '</span><span class="tiny muted">' + (j.escopo === 'regional' ? esc(j.regiao || 'regional') : j.escopo) + ' · ' + linha + '</span></div>' +
        xs.slice(0, 3).map(function (x, i) { return '<div class="materia' + (i === 0 ? ' principal' : '') + '"><span class="tiny muted">' + U.data(x.t) + (x.ia ? ' · texto por IA' : '') + '</span><b>' + esc(x.manchete) + '</b><span class="small muted">' + esc(x.linha) + '</span>' + (x.corpo ? (i === 0 ? '<p class="corpo">' + esc(x.corpo) + '</p>' : '<details><summary class="tiny">Ler a matéria</summary><p class="corpo">' + esc(x.corpo) + '</p></details>') : '') + (x.jogador ? '<span class="pill ' + (x.tom > 0.3 ? 'good' : x.tom < -0.3 ? 'bad' : '') + '">' + (x.tom > 0.3 ? 'favorável a você' : x.tom < -0.3 ? 'desfavorável a você' : 'neutra') + '</span>' : '') + '</div>'; }).join('') + '</article>';
    }).join('') + '</div>';
    return h;
  }

  // ================= modais novos =================
  function modalNegociar(G, m) {
    var p = G.jogador, c = G.paises[p.pais], n = U.byId(c.politicos, m.npc), corpo = '';
    var abertos = c.projetos.filter(function (b) { return b.estado === 'tramitando'; });
    if (!m.bill && m.bill !== '') {
      corpo = '<p class="small">Sobre qual votação?</p>' + abertos.map(function (b) {
        var al = PG.leg.alinhamento(PG.leg.polDe(b).pos, n.pos, b.revogar);
        return '<button class="opcao" data-a="negBill" data-v="' + b.id + '"><span class="tt"><span>' + esc(PG.leg.nomeProjeto(b)) + '</span><span class="pill ' + (al > 0.2 ? 'good' : al < -0.2 ? 'bad' : '') + '">' + esc(n.nome.split(' ')[0]) + ' é ' + (al > 0.2 ? 'a favor' : al < -0.2 ? 'contra' : 'indiferente') + '</span></span><span class="small muted">Votação em ' + U.data(b.proxVotacao) + '</span></button>';
      }).join('') + '<button class="opcao" data-a="negBill" data-v=""><span class="tt">Apoio político geral (sem votação específica)</span><span class="small muted">Constrói relação e deixa favores a cobrar.</span></button>';
    } else {
      var bill = m.bill ? U.byId(c.projetos, m.bill) : null;
      var ofs = PG.bast.ofertasDisponiveis(G, p, bill);
      corpo = (bill ? '<p class="small">Votação: <b>' + esc(PG.leg.nomeProjeto(bill)) + '</b>. ' + '<button class="btn sm' + (m.sentido !== 'contra' ? ' primary' : '') + '" data-a="negSentido" data-v="favor">Quero o voto a favor</button> <button class="btn sm' + (m.sentido === 'contra' ? ' primary' : '') + '" data-a="negSentido" data-v="contra">Quero o voto contra</button></p>' : '<p class="small">Apoio político geral.</p>') +
        '<p class="small muted">Marque o que você oferece. Cada tentativa gasta 1 ponto de agenda.</p>' +
        ofs.map(function (k) { var o = PG.bast.OFERTAS[k]; var on = m.ofertas.indexOf(k) >= 0; return '<button class="opcao" data-a="negOferta" data-v="' + k + '" aria-pressed="' + on + '" style="' + (on ? 'border-color:var(--accent);box-shadow:0 0 0 1px var(--accent)' : '') + '"><span class="tt"><span>' + (on ? '☑ ' : '☐ ') + esc(o.nome) + '</span>' + (o.ilegal ? '<span class="pill bad">ilegal</span>' : '') + '</span><span class="small muted">' + esc(o.desc) + '</span></button>'; }).join('') +
        (m.resultado ? '<div class="card flat" style="border-color:' + (m.ok ? 'var(--good)' : 'var(--warn)') + '"><b>' + esc(m.resultado) + '</b>' + (m.contra ? '<button class="btn sm" data-a="negOferta" data-v="' + m.contra + '">Adicionar: ' + esc(PG.bast.OFERTAS[m.contra].nome) + '</button>' : '') + '</div>' : '');
    }
    var f = n.faccao ? U.byId(c.faccoes, n.faccao) : null;
    return modalBase('Negociar com ' + n.nome, esc(n.cargo) + ' · ' + esc(PG.bast.sigla(c, n.partido)) + (f ? ' · ' + esc(f.nome) : '') + ' · move ~' + n.influencia + ' votos · relação ' + Math.round(n.rel), corpo,
      m.bill != null && !m.ok ? '<button class="btn primary" data-a="negEnviar"' + (!m.ofertas.length || p.pa < 1 ? ' disabled' : '') + '>Fazer a proposta (1 pt)</button>' : '');
  }

  function modalConversa(G, m) {
    var p = G.jogador, c = G.paises[p.pais], n = U.byId(c.politicos, m.npc);
    var corpo = '<div class="chat">' + (m.hist.length ? m.hist.map(function (x) { return '<div class="msg ' + (x.de === 'jogador' ? 'eu' : 'ele') + '"><span class="tiny muted">' + (x.de === 'jogador' ? esc(p.nome) : esc(n.nome)) + '</span>' + esc(x.txt) + '</div>'; }).join('') : '<p class="small muted">Diga o que quer. Ele(a) lembra do que você já fez. Você só pode oferecer o que o seu cargo permite; acordos fechados aqui valem no plenário.</p>') +
      (m.aguardando ? '<div class="msg ele"><span class="tiny muted">' + esc(n.nome) + '</span>pensando…</div>' : '') + '</div>';
    if (!PG.ia.pronto()) corpo += '<div class="card flat"><p class="small">A conversa livre precisa de IA. ' + (PG.ia.paginaDisponivel() ? 'Ative o "Claude desta página".' : 'Configure um provedor com sua chave.') + '</p><div class="row"><button class="btn sm primary" data-a="ia">Configurar IA</button><button class="btn sm" data-a="negociar" data-v="' + n.id + '">Negociar por propostas</button></div></div>';
    else corpo += '<textarea id="chat-msg" rows="3" placeholder="Ex.: Preciso do seu voto na reforma. O que você precisa para a sua base?"></textarea>';
    return modalBase('Conversa com ' + n.nome, esc(n.cargo) + ' · ' + esc(PG.bast.sigla(c, n.partido)) + ' · relação ' + Math.round(n.rel) + (m.cobrou ? '' : ' · a primeira mensagem gasta 1 pt de agenda'), corpo,
      PG.ia.pronto() ? '<button class="btn primary" data-a="chatEnviar"' + (m.aguardando ? ' disabled' : '') + '>Enviar</button>' : '');
  }

  function modalLei(G, m) {
    var p = G.jogador;
    if (m.pol) {
      var pol = m.pol, an = pol.analise;
      return modalBase('Projeto pronto: ' + pol.nome, an ? 'Analisado pela IA' : 'Analisado pelo motor do jogo', '<p>' + esc(pol.desc || '') + '</p>' + (an && an.parecer ? '<div class="card flat"><b class="small">Parecer da consultoria legislativa</b><p class="small">' + esc(an.parecer) + '</p>' + (an.risco > 0.4 ? '<span class="pill warn">risco de inconstitucionalidade ' + Math.round(an.risco * 100) + '%</span>' : '') + '</div>' : '') +
        '<div class="row">' + efeitosChips(pol.ef) + (pol.pec ? '<span class="pill warn">exige emenda constitucional</span>' : '') + (pol.iniciativa === 'executivo' ? '<span class="pill warn">iniciativa do Executivo</span>' : '') + '</div>' + eixos(pol.pos) +
        '<p class="small muted">' + esc(pol.exemplo) + '. Opinião pública estimada: ' + U.fmt(PG.eco.apoioPublico(pol, false), 0) + '% a favor.</p>',
        m.acao ? '<button class="btn primary" data-a="leiApresentar">Apresentar agora (' + U.byId(PG.acoes.LISTA, m.acao).pa + ' pt)</button>' : '<span class="small muted">Sua lei foi salva. Com um cargo que permita propor, ela aparece na lista de projetos.</span>');
    }
    var areas = Object.keys(PG.AREAS).map(function (k) { return '<option value="' + k + '">' + esc(PG.AREAS[k]) + '</option>'; }).join('');
    var instr = Object.keys(PG.leisCustom.INSTR).map(function (k) { return '<option value="' + k + '">' + esc(PG.leisCustom.INSTR[k].nome) + '</option>'; }).join('');
    var grupos = function (nome) { return '<div class="row" style="gap:6px">' + PG.GRUPOS.map(function (g) { return '<label class="chk"><input type="checkbox" id="' + nome + '-' + g.id + '"> ' + esc(g.nome) + '</label>'; }).join('') + '</div>'; };
    var corpo = '<label class="f">Nome da lei<input type="text" id="lei-titulo" maxlength="90" placeholder="Ex.: Lei do Passe Livre Estudantil Nacional"></label>' +
      '<label class="f">O que ela faz <small>Escreva como um projeto de lei: o que muda, para quem, como é paga. ' + (PG.ia.pronto() ? 'A IA vai analisar o texto.' : 'Sem IA, o jogo usa só os campos abaixo.') + '</small><textarea id="lei-texto" rows="4" placeholder="Art. 1º Fica instituída..."></textarea></label>' +
      '<div class="grid g3"><label class="f">Área<select id="lei-area">' + areas + '</select></label><label class="f">Instrumento<select id="lei-instr">' + instr + '</select></label><label class="f">Intensidade<select id="lei-int"><option value="1">Pequena</option><option value="2" selected>Média</option><option value="3">Grande</option></select></label></div>' +
      '<label class="f">Custo fiscal (% do PIB por ano; negativo = arrecada)<input type="number" id="lei-custo" step="0.1" min="-3" max="4" value="0"></label>' +
      '<div class="f"><b class="small">Quem ganha</b>' + grupos('ganha') + '</div><div class="f"><b class="small">Quem perde</b>' + grupos('perde') + '</div>' +
      '<label class="chk"><input type="checkbox" id="lei-pec"> Mexe na Constituição</label>' + (m.analisando ? '<p class="small">Consultoria legislativa analisando…</p>' : '');
    return modalBase('Redigir lei própria', 'Uma lei nova, que não está no catálogo', corpo, '<button class="btn primary" data-a="leiAnalisar"' + (m.analisando ? ' disabled' : '') + '>Analisar e salvar</button>');
  }

  function modalIA(G) {
    var cfg = PG.ia.cfg, P = PG.ia.PROV, pv = P[cfg.provedor];
    var corpo = '<label class="chk"><input type="checkbox" id="ia-ativo"' + (cfg.ativo ? ' checked' : '') + '> Usar IA no jogo (jornais, conversas com políticos, análise de leis e leis novas dos governos)</label>' +
      '<div class="opcao-lista">' + Object.keys(P).map(function (k) {
        var dis = k === 'pagina' && !PG.ia.paginaDisponivel();
        return '<button class="opcao" data-a="iaProv" data-v="' + k + '"' + (dis ? ' disabled' : '') + ' style="' + (cfg.provedor === k ? 'border-color:var(--accent);box-shadow:0 0 0 1px var(--accent)' : '') + '"><span class="tt"><span>' + esc(P[k].nome) + '</span>' + (k === 'pagina' ? '<span class="pill">' + (dis ? 'só no claude.ai' : 'sem chave') + '</span>' : '') + '</span></button>';
      }).join('') + '</div>';
    if (cfg.provedor !== 'pagina') corpo += (pv.semChave && cfg.provedor !== 'custom' ? '' : '<label class="f">Chave de API <small>Fica salva só neste navegador e é enviada apenas ao provedor escolhido.</small><input type="text" id="ia-chave" autocomplete="off" placeholder="' + esc(pv.dica || '') + '" value="' + esc(cfg.chaves[cfg.provedor] || '') + '"></label>') +
      '<label class="f">Modelo<input type="text" id="ia-modelo" placeholder="' + esc(pv.modelo || '') + '" value="' + esc(cfg.modelos[cfg.provedor] || '') + '"></label>' +
      (cfg.provedor === 'custom' ? '<label class="f">Endereço da API<input type="text" id="ia-base" placeholder="http://localhost:1234/v1" value="' + esc(cfg.bases.custom || '') + '"></label>' : '') +
      (cfg.provedor === 'anthropic' && location.protocol === 'file:' ? '<p class="small down">Para o Claude pela sua chave, abra o jogo por um servidor (npm start na raiz do repositório), não direto do arquivo.</p>' : '');
    corpo += '<label class="chk"><input type="checkbox" id="ia-leis"' + (cfg.leisNPC ? ' checked' : '') + '> Governos NPC podem criar leis novas com a IA</label><p class="small muted">Cada uso consome créditos do provedor escolhido. No "Claude desta página", consome o uso da sua conta Claude e pede permissão na primeira vez.</p>' + (m2 ? '<p class="small">' + esc(m2) + '</p>' : '');
    return modalBase('Inteligência artificial', 'Estado: ' + esc(PG.ia.rotulo()), corpo, '<button class="btn" data-a="iaTestar">Testar</button><button class="btn primary" data-a="iaSalvar">Salvar</button>');
  }
  var m2 = '';
  function modalBase(titulo, sub, corpo, rodape) {
    return '<div class="modal-bg" data-a="fechar-fundo"><div class="modal" role="dialog" aria-modal="true" aria-label="' + esc(titulo) + '"><div class="modal-h"><div class="stack" style="gap:2px"><h3>' + esc(titulo) + '</h3><span class="small muted">' + sub + '</span></div><button class="btn sm ghost" data-a="fechar">Fechar</button></div><div class="modal-b">' + corpo + '</div>' + (rodape ? '<div class="modal-f">' + rodape + '</div>' : '') + '</div></div>';
  }
  function lerIA() {
    var cfg = PG.ia.cfg, g = function (id) { return document.getElementById(id); };
    if (g('ia-ativo')) cfg.ativo = g('ia-ativo').checked;
    if (g('ia-leis')) cfg.leisNPC = g('ia-leis').checked;
    if (g('ia-chave')) cfg.chaves[cfg.provedor] = g('ia-chave').value.trim();
    if (g('ia-modelo')) cfg.modelos[cfg.provedor] = g('ia-modelo').value.trim();
    if (g('ia-base')) cfg.bases.custom = g('ia-base').value.trim();
    PG.ia.salvar();
  }
  function acaoProporDisponivel(G) {
    var ids = PG.acoes.disponiveis(G).map(function (a) { return a.id; });
    return ['propor_gov', 'propor_area', 'propor'].filter(function (x) { return ids.indexOf(x) >= 0; })[0] || null;
  }

  function cliqueExtra(a, el, v, G) {
    var p = G && G.jogador, m = UI.modal;
    switch (a) {
      case 'recado': { var r = PG.bast.responderRecado(G, el.dataset.id, v, el.dataset.i); PG.jogo.salvar(G);
        if (r.msg && r.msg.indexOf('entrevista:') === 0) { var jn = r.msg.slice(11), cc = G.paises[G.jogador.pais], JJ = PG.imprensa.jornaisPais(cc.id), lst = (JJ.nacional || []).concat(PG.imprensa.regionais(cc.id, G.jogador.base)).concat(PG.JORNAIS.intl.slice(0, 3)); var ix = lst.map(function (x) { return x.nome; }).indexOf(jn); UI.modal = { tipo: 'entrevista', etapa: 'escolher' }; if (ix >= 0 && PG.ia.usa('mestre')) { render(); cliqueMestre('entJornal', el, String(ix), G); return true; } if (!PG.ia.usa('mestre')) { UI.modal = null; PG.mestre.aplicar(G, { fama: 3, pop: U.rint(-3, 4) }, 'Entrevista'); toast('Entrevista dada. Com a IA ligada, você responde as perguntas de verdade.'); } render(); return true; }
        toast(r.erro || r.msg, !!r.erro); render(); return true; }
      case 'negociar': UI.modal = { tipo: 'neg', npc: v, bill: UI.negBill != null ? UI.negBill : undefined, sentido: 'favor', ofertas: [] }; UI.negBill = null; render(); return true;
      case 'negBill': m.bill = v; m.resultado = null; render(); return true;
      case 'negSentido': m.sentido = v; m.resultado = null; render(); return true;
      case 'negOferta': { var i = m.ofertas.indexOf(v); if (i >= 0) m.ofertas.splice(i, 1); else m.ofertas.push(v); m.resultado = null; m.contra = null; render(); return true; }
      case 'negEnviar': {
        if (p.pa < 1) { toast('Sem agenda este mês.', true); return true; }
        p.pa -= 1;
        var res = PG.bast.negociar(G, m.npc, m.bill || null, m.ofertas, m.sentido);
        m.resultado = res.erro || res.msg; m.ok = !!res.ok; m.contra = res.contra || null;
        PG.jogo.salvar(G); render(); return true; }
      case 'negociarBill': UI.negBill = v; UI.modal = { tipo: 'escolherNpc', bill: v }; render(); return true;
      case 'conversa': UI.modal = { tipo: 'conversa', npc: v, hist: [], cobrou: false }; render(); return true;
      case 'chatEnviar': {
        var ta = document.getElementById('chat-msg'), txt = ta ? ta.value.trim() : '';
        if (!txt) return true;
        if (!m.cobrou) { if (p.pa < 1) { toast('Sem agenda este mês para essa reunião.', true); return true; } p.pa -= 1; m.cobrou = true; }
        var hist = m.hist.slice(); m.hist.push({ de: 'jogador', txt: txt }); m.aguardando = true; ta.value = ''; render();
        PG.bast.conversar(G, m.npc, hist, txt).then(function (r) {
          m.aguardando = false; m.hist.push({ de: 'npc', txt: r.fala });
          if (r.acordo) toast('Acordo fechado' + (r.bill ? ' sobre "' + r.bill + '"' : '') + '.');
          if (r.denuncia) toast('Ele(a) foi à imprensa denunciar a conversa.', true);
          PG.jogo.salvar(G); if (UI.modal === m) render();
        }, function (e) { m.aguardando = false; m.hist.push({ de: 'npc', txt: '(Sem resposta: ' + (e && e.message || 'erro na IA') + ')' }); if (UI.modal === m) render(); });
        return true; }
      case 'redigir': UI.modal = { tipo: 'lei', acao: acaoProporDisponivel(G) }; render(); return true;
      case 'leiAnalisar': {
        var g = function (id) { return document.getElementById(id); };
        var f = { titulo: g('lei-titulo').value.trim(), texto: g('lei-texto').value.trim(), area: g('lei-area').value, instrumento: g('lei-instr').value, intensidade: +g('lei-int').value, custo: +g('lei-custo').value || 0, constitucional: g('lei-pec').checked,
          ganha: PG.GRUPOS.filter(function (x) { return g('ganha-' + x.id).checked; }).map(function (x) { return x.id; }), perde: PG.GRUPOS.filter(function (x) { return g('perde-' + x.id).checked; }).map(function (x) { return x.id; }) };
        if (!f.titulo) { toast('Dê um nome à lei.', true); return true; }
        f.executivo = false;
        m.analisando = true; render();
        PG.leisCustom.criar(G, f, p.nome).then(function (pol) { m.analisando = false; m.pol = pol; PG.jogo.salvar(G); if (UI.modal === m) render(); });
        return true; }
      case 'leiApresentar': executar(m.acao, { pol: m.pol.id, revogar: false }); return true;
      case 'ia': m2 = ''; UI.modal = { tipo: 'ia' }; render(); return true;
      case 'iaProv': lerIA(); PG.ia.cfg.provedor = v; PG.ia.salvar(); render(); return true;
      case 'iaSalvar': lerIA(); UI.modal = null; toast('IA: ' + PG.ia.rotulo()); render(); return true;
      case 'iaTestar': lerIA(); m2 = 'Testando…'; render(); PG.ia.testar().then(function () { m2 = 'Funcionou.'; render(); }, function (e) { m2 = 'Falhou: ' + (e && e.message || e); render(); }); return true;
      case 'impEscopo': UI.impEscopo = v; render(); return true;
      case 'verTodos': UI.verTodos = !UI.verTodos; render(); return true;
    }
    return false;
  }

  // ================= Mapa eleitoral =================
  function mapaHTML(G, c, m, opts) {
    opts = opts || {};
    if (!m || !m.regs || !m.regs.length) return '';
    var geo = m.regs.some(function (r) { var d = PG.mapa.regioes(c).filter(function (x) { return x.id === r.id; })[0]; return d && d.col != null; });
    var defs = {}; PG.mapa.regioes(c).forEach(function (x) { defs[x.id] = x; });
    var podeCamp = opts.campanha;
    var tiles = m.regs.map(function (r) {
      var cand = m.cands[r.v], d = defs[r.id];
      var forte = U.clamp(0.35 + r.mg / 30, 0.35, 1);
      var camp = podeCamp && G.jogador.campRegiao ? (G.jogador.campRegiao[r.id] || 0) : 0;
      var tip = r.nome + ': ' + m.cands.map(function (x, i) { return x.sigla + ' ' + U.fmt(r.sh[i], 1) + '%'; }).join(' · ') + (r.ev ? ' · ' + r.ev + ' delegados' : '');
      var st = 'background:color-mix(in srgb, ' + cand.cor + ' ' + Math.round(forte * 100) + '%, var(--surface));' + (geo ? 'grid-column:' + (d.col + 1) + ';grid-row:' + (d.lin + 1) + ';' : '');
      var tag = podeCamp ? 'button' : 'div';
      return '<' + tag + ' class="tile' + (geo ? '' : ' larga') + (r.mg < 4 ? ' pendulo' : '') + '"' + (podeCamp ? ' data-a="campReg" data-v="' + r.id + '"' : '') + ' style="' + st + '" title="' + esc(tip) + '"><b>' + esc(geo ? r.id : r.nome) + '</b>' + (r.ev ? '<span>' + r.ev + '</span>' : '<span>' + U.fmt(r.pct, 0) + '%</span>') + (camp ? '<i>' + camp + '</i>' : '') + '</' + tag + '>';
    }).join('');
    var leg = '<div class="legenda">' + m.cands.map(function (x, i) {
      var nReg = m.regs.filter(function (r) { return r.v === i; }).length;
      return '<span><i style="background:' + x.cor + '"></i>' + esc(x.nome) + ' (' + esc(x.sigla) + ')' + (x.jogador ? ' ★' : '') + ' <b class="num">' + U.fmt(x.pct, 1) + '%</b>' + (m.ev ? ' · <b class="num">' + m.ev[i] + '</b> delegados' : ' · ' + nReg + ' regiões') + '</span>';
    }).join('') + '</div>';
    var pend = m.regs.filter(function (r) { return r.mg < 4; }).map(function (r) { return r.nome; });
    return '<div class="mapa' + (geo ? ' geo' : '') + '">' + tiles + '</div>' + leg + (m.ev ? '<p class="small">Precisa de <b>270</b> dos 538 delegados. Quem vence o estado leva todos os delegados dele.</p>' : '') +
      (pend.length ? '<p class="small muted">Disputa apertada (menos de 4 pontos) em: ' + esc(pend.join(', ')) + '.</p>' : '');
  }

  function secaoMapa(G) {
    var p = G.jogador, c = G.paises[p.pais];
    if (!PG.mapa.regioes(c)) return '';
    var modo = UI.mapaModo || 'proj', h = '';
    var proj = PG.mapa.projecao(G, c), up = c.ultimaPres, ul = c.ultimaEleicaoLeg;
    var opts = [['proj', 'Pesquisa de hoje'], up && up.mapa ? ['pres', 'Última presidencial'] : null, up && up.mapa2 ? ['pres2', '2º turno'] : null, ul && ul.mapa ? ['leg', 'Última legislativa'] : null].filter(Boolean);
    var campanha = PG.acoes.disponiveis(G).some(function (a) { return a.id === 'campanha_regional'; });
    h += '<section class="card"><div class="row between"><h3>Mapa eleitoral</h3><div class="row">' + opts.map(function (o) { return '<button class="btn sm' + (modo === o[0] ? ' primary' : '') + '" data-a="mapaModo" data-v="' + o[0] + '">' + o[1] + '</button>'; }).join('') + '</div></div>';
    if (modo === 'proj' && proj) h += '<p class="small muted">' + esc(proj.cargo) + ' · eleição em ' + U.dataLonga(proj.t) + '. Projeção com as intenções de voto de hoje' + (proj.cands.some(function (x) { return x.jogador; }) ? '' : '; você ainda não é candidato(a)') + '.</p>' + (campanha ? '<p class="small"><b>Campanha aberta:</b> toque numa região para fazer campanha lá (1 pt de agenda e 40 mil). O número no canto mostra sua presença.</p>' : '') + mapaHTML(G, c, proj, { campanha: campanha });
    else if (modo === 'pres' && up) h += '<p class="small muted">' + esc(up.cargo || 'Presidencial') + ' de ' + U.dataLonga(up.t) + (up.mapa2 ? ' · 1º turno' : '') + '.</p>' + mapaHTML(G, c, up.mapa);
    else if (modo === 'pres2' && up) h += '<p class="small muted">2º turno de ' + U.dataLonga(up.t) + '.</p>' + mapaHTML(G, c, up.mapa2);
    else if (modo === 'leg' && ul) h += '<p class="small muted">Partido mais votado em cada região na eleição para o(a) ' + esc(ul.cargo) + ' de ' + U.dataLonga(ul.t) + '.</p>' + mapaHTML(G, c, ul.mapa);
    return h + '</section>';
  }

  // ================= Mesa de orçamento =================
  function modalOrc(G, m) {
    var p = G.jogador, c = G.paises[p.pais], v = m.valores, r = PG.orc.calcular(v), ch = PG.orc.chanceAprovar(G, c, v);
    var E = c.eco;
    function linha(a, tipo) {
      var s = +v[a.id] || 0;
      return '<div class="orc-linha"><span class="small"><b>' + esc(a.nome) + '</b><br><span class="muted tiny">' + (tipo === 'g' ? '≈ ' + U.fmt(a.peso, 1) + '% do PIB' : 'arrecada ≈ ' + U.fmt(a.peso, 1) + '% do PIB') + '</span></span>' +
        '<div class="row" style="flex-wrap:nowrap;gap:4px"><button class="btn sm" data-a="orcPasso" data-k="' + a.id + '" data-v="-1"' + (s <= -4 ? ' disabled' : '') + '>−</button><span class="num orc-v ' + (s > 0 ? 'up' : s < 0 ? 'down' : '') + '">' + (s > 0 ? '+' : '') + s * 5 + '%</span><button class="btn sm" data-a="orcPasso" data-k="' + a.id + '" data-v="1"' + (s >= 4 ? ' disabled' : '') + '>+</button></div></div>';
    }
    var gr = PG.GRUPOS.filter(function (g) { return Math.abs(r.gr[g.id] || 0) >= 1; }).map(function (g) { var x = r.gr[g.id]; return '<span class="pill ' + (x > 0 ? 'good' : 'bad') + '">' + esc(g.nome) + ' ' + U.sinal(x, 0) + '</span>'; }).join(' ');
    var corpo = '<div class="grid g2"><div class="stack"><span class="eyebrow">Despesas</span>' + PG.orc.AREAS.map(function (a) { return linha(a, 'g'); }).join('') + '</div><div class="stack"><span class="eyebrow">Receitas</span>' + PG.orc.RECEITAS.map(function (a) { return linha(a, 'r'); }).join('') +
      '<div class="card flat" style="margin-top:8px"><span class="eyebrow">Efeito estimado</span><span class="small">Déficit hoje: <b class="num">' + U.fmt(E.deficit, 1) + '%</b> do PIB → mudança de <b class="num ' + (r.def > 0 ? 'down' : r.def < 0 ? 'up' : '') + '">' + U.sinal(r.def, 2) + '</b> ponto(s)</span>' +
      '<span class="small">Crescimento de longo prazo: <b class="num">' + U.sinal(r.pib, 2) + '</b> · inflação: <b class="num">' + U.sinal(r.inf, 2) + '</b></span>' +
      '<span class="small">Mercado: ' + (r.def > 0.3 ? 'reage mal ao aumento do déficit' : r.def < -0.3 ? 'aplaude o ajuste' : 'neutro') + '</span><div class="row" style="gap:4px">' + (gr || '<span class="small muted">Sem mudanças para os grupos.</span>') + '</div>' +
      '<span class="small">Chance de aprovação no(a) ' + esc(c.def.camara.nome) + ': <b class="num">' + U.fmt(ch * 100, 0) + '%</b> (base de ' + PG.mundo.cadeirasCoal(c) + ' de ' + c.def.camara.total + ' cadeiras)</span></div></div></div>';
    return modalBase('Orçamento de ' + (U.ano(G.t) + 1), 'Cada passo muda 5% do gasto da área ou da arrecadação do tributo. Prazo legal: ' + U.MESES_LONGOS[{ br: 7, us: 1 }[c.id] != null ? { br: 7, us: 1 }[c.id] : 9] + '.', corpo,
      '<button class="btn" data-a="orcZerar">Manter como está</button><button class="btn primary" data-a="orcEnviar"' + (p.pa < 2 ? ' disabled' : '') + '>Enviar ao Parlamento (2 pt)</button>');
  }

  function cliqueExtra2(a, el, v, G) {
    var m = UI.modal;
    switch (a) {
      case 'mapaModo': UI.mapaModo = v; render(); return true;
      case 'campReg': executar('campanha_regional', v); return true;
      case 'orcPasso': { var k = el.dataset.k; m.valores[k] = U.clamp((+m.valores[k] || 0) + (+v), -4, 4); render(); return true; }
      case 'orcZerar': m.valores = {}; render(); return true;
      case 'orcEnviar': executar('orcamento', m.valores); return true;
    }
    return false;
  }

  // ================= Ajustes (IA e jogo) =================
  function camposIA() {
    var cfg = PG.ia.cfg, P = PG.ia.PROV, pv = P[cfg.provedor], sug = PG.ia.SUGESTOES[cfg.provedor] || [];
    var h = '<label class="chk grande"><input type="checkbox" id="ia-ativo"' + (cfg.ativo ? ' checked' : '') + '> <b>Usar IA no jogo</b></label>';
    h += '<div class="stack"><b class="small">1. Provedor</b><div class="cedula">' + Object.keys(P).map(function (k) {
      var dis = k === 'pagina' && !PG.ia.paginaDisponivel();
      return '<button data-a="iaProv" data-v="' + k + '" aria-pressed="' + (cfg.provedor === k) + '"' + (dis ? ' disabled' : '') + '><b class="small">' + esc(P[k].nome) + '</b><span class="tiny muted">' + ({ pagina: dis ? 'só dentro do claude.ai' : 'sem chave, usa sua conta Claude', anthropic: 'chave paga', gemini: 'tem cota gratuita', openai: 'chave paga', openrouter: 'vários modelos', groq: 'tem cota gratuita, rápido', ollama: 'no seu PC, não funciona no APK', custom: 'endereço próprio (HTTPS)' }[k] || '') + '</span></button>';
    }).join('') + '</div></div>';
    if (cfg.provedor !== 'pagina') {
      var site = { anthropic: 'console.anthropic.com', gemini: 'aistudio.google.com/apikey', openai: 'platform.openai.com/api-keys', openrouter: 'openrouter.ai/keys', groq: 'console.groq.com/keys' }[cfg.provedor];
      if (!(pv.semChave && cfg.provedor !== 'custom')) h += '<label class="f">2. Chave de API' + (site ? ' <small>Crie em ' + site + '. Fica salva só neste aparelho.</small>' : '') + '<input type="password" id="ia-chave" autocomplete="off" placeholder="' + esc(pv.dica || 'opcional') + '" value="' + esc(cfg.chaves[cfg.provedor] || '') + '"></label>';
      h += '<label class="f">3. Modelo <small>Deixe em branco para usar ' + esc(pv.modelo || 'o padrão') + '.</small><input type="text" id="ia-modelo" list="ia-modelos" placeholder="' + esc(pv.modelo || '') + '" value="' + esc(cfg.modelos[cfg.provedor] || '') + '"><datalist id="ia-modelos">' + sug.map(function (m) { return '<option value="' + esc(m) + '">'; }).join('') + '</datalist></label>';
      if (cfg.provedor === 'custom') h += '<label class="f">Endereço da API<input type="text" id="ia-base" placeholder="https://meu-servidor/v1" value="' + esc(cfg.bases.custom || '') + '"></label>';
      if (cfg.provedor === 'anthropic' && location.protocol === 'file:') h += '<p class="small down">Aberto direto do arquivo, o Claude pela chave não carrega. Use o APK, o link do claude.ai ou "npm start".</p>';
    }
    var u = cfg.usos || {};
    h += '<div class="stack"><b class="small">O que a IA faz</b>' + [['mestre', 'Mestre do jogo: acontecimentos e recados novos todo mês, ação livre, entrevistas e discursos'], ['conversa', 'Conversas livres com políticos (Bastidores)'], ['jornais', 'Jornais reescrevem manchetes com a linha editorial de cada um'], ['repercussao', 'Repercussão: falas de políticos, reação de grupos e desdobramentos'], ['leis', 'Análise das leis que você escreve'], ['leisNPC', 'Governos criam leis novas fora do catálogo']].map(function (x) {
      return '<label class="chk"><input type="checkbox" id="ia-uso-' + x[0] + '"' + (u[x[0]] !== false ? ' checked' : '') + '> ' + x[1] + '</label>';
    }).join('') + '</div>';
    h += '<label class="f">Limite de chamadas por mês do jogo <small>Controla o gasto. 0 = sem limite.</small><input type="number" id="ia-limite" min="0" max="200" value="' + (cfg.limiteMes || 0) + '"></label>';
    h += '<div class="row"><button class="btn" data-a="iaTestar">Testar conexão</button><button class="btn primary" data-a="iaSalvar">Salvar</button><span class="small">' + esc(m2 || '') + '</span></div>';
    h += '<p class="small muted">Estado: <b>' + esc(PG.ia.rotulo()) + '</b>' + (PG.G ? ' · chamadas neste mês: ' + PG.ia.usoMes() : '') + (PG.ia.ultimoErro() ? '<br><span class="down">Último erro: ' + esc(PG.ia.ultimoErro()) + '</span>' : '') + '</p>';
    return h;
  }

  function abaAjustes(G) {
    var h = '<h2>Ajustes</h2><section class="card"><h3>Inteligência artificial</h3>' + camposIA() + '</section>';
    h += '<section class="card"><h3>Jogo</h3><div class="row"><button class="btn" data-a="salvar">Salvar agora</button><button class="btn" data-a="exportar">Exportar ou importar carreira</button><button class="btn" data-a="tema">Alternar tema claro/escuro</button><button class="btn bad" data-a="novo">Começar nova carreira</button></div><p class="small muted">O jogo salva sozinho a cada mês, neste aparelho.</p></section>';
    h += '<section class="card"><h3>Sobre os políticos</h3><p class="small">O jogo começa com políticos reais nos cargos que ocupavam em 2025 (o que mudou em 2026 é simulado). Eles envelhecem, se aposentam e são substituídos por personagens fictícios. Por respeito a pessoas reais, o jogo nunca lhes atribui crimes, propinas, delações, escândalos ou impeachment inventados: isso só acontece com personagens fictícios. Partidos, jornais, instituições e leis são reais.</p></section>';
    return h;
  }

  // ================= Ministério =================
  function modalMinisterio(G, m) {
    var p = G.jogador, c = G.paises[p.pais];
    if (!m.area) {
      return modalBase('Seu ministério', 'Escolha a pasta. Cada nomeação gasta 1 ponto de agenda.', '<div class="opcao-lista">' + c.gov.ministros.map(function (mm) {
        var pa = mm.partido ? U.byId(c.partidos, mm.partido) : null;
        return '<button class="opcao" data-a="minArea" data-v="' + mm.area + '"><span class="tt"><span>' + esc(PG.AREAS[mm.area]) + '</span><span class="row" style="gap:4px">' + (pa ? chipPartido(pa) : '<span class="pill">técnico</span>') + '</span></span><span class="small muted">Hoje: ' + esc(mm.nome) + (mm.real ? ' (pessoa real)' : '') + '</span></button>';
      }).join('') + '</div>', '');
    }
    var cands = PG.elenco.candidatosMinistro(G, c).slice(0, 25);
    return modalBase('Ministro(a) de ' + PG.AREAS[m.area], 'Partido de fora da base pode recusar. Nos EUA, o Senado sabatina.', '<div class="opcao-lista"><button class="opcao" data-a="minNomear" data-v="tecnico"><span class="tt"><span>Nome técnico, sem partido</span><span class="pill">mercado +</span></span><span class="small muted">Competência e credibilidade; a base reclama de perder espaço.</span></button>' +
      cands.map(function (n) { var pa = U.byId(c.partidos, n.partido), base = c.gov.coal.indexOf(n.partido) >= 0; return '<button class="opcao" data-a="minNomear" data-v="' + n.id + '"><span class="tt"><span>' + esc(n.nome) + ' ' + chipPartido(pa) + (n.real ? ' <span class="pill">real</span>' : '') + '</span><span class="row" style="gap:4px"><span class="pill ' + (base ? 'good' : 'warn') + '">' + (base ? 'da base' : 'fora da base') + '</span><span class="pill">' + n.influencia + ' votos</span>' + relPill(n.rel) + '</span></span><span class="small muted">' + esc(n.cargo) + '</span></button>'; }).join('') + '</div>', '');
  }

  // ================= Perfil do político =================
  function modalPerfil(G, m) {
    var p = G.jogador, c = G.paises[p.pais], n = U.byId(c.politicos, m.npc);
    if (!n) return '';
    var pa = U.byId(c.partidos, n.partido), f = n.faccao ? U.byId(c.faccoes, n.faccao) : null;
    var papel = n.papel || (n.presidente ? 'pres_' + (n.presidente === 'camara' ? 'camara' : 'senado') : n.liderBancada ? 'lider_bancada' : n.liderFaccao ? 'lider_bancada' : 'figura');
    var funcoes = [n.cargo];
    if (pa && pa.lider === n.nome) funcoes.push('Líder do ' + pa.sigla);
    if (c.gov.chefe === n.nome) funcoes.push(c.def.chefeGov);
    if (c.gov.vice === n.nome) funcoes.push('Vice');
    c.gov.ministros.forEach(function (mm) { if (mm.nome === n.nome) funcoes.push('Ministro(a) de ' + PG.AREAS[mm.area]); });
    if (f && n.cargo.indexOf(f.nome) < 0) funcoes.push((n.liderFaccao ? 'Coordena a ' : 'Integra a ') + f.nome);
    var corpo = '<div class="row">' + (pa ? chipPartido(pa) : '') + (n.real ? '<span class="pill accent">pessoa real</span>' : '<span class="pill">personagem fictício</span>') + '<span class="pill">' + PG.elenco.idade(G, n) + ' anos</span><span class="pill">move ~' + n.influencia + ' votos</span>' + relPill(n.rel) + '</div>' +
      '<div class="stack"><b class="small">Funções</b>' + funcoes.filter(function (x, i, a) { return x && a.indexOf(x) === i; }).map(function (x) { return '<span class="small">• ' + esc(x) + '</span>'; }).join('') + '</div>' +
      '<p class="small"><b>O que o cargo permite:</b> ' + esc(PG.FUNCOES[papel] || PG.FUNCOES.figura) + '</p>' +
      (n.real ? '' : '<p class="small muted">Perfil: ganância ' + Math.round(n.ganancia * 100) + '% · lealdade ' + Math.round(n.lealdade * 100) + '% · ambição ' + Math.round(n.ambicao * 100) + '%</p>') +
      '<p class="small muted">Aposentadoria: a chance cresce depois dos 70 anos; quem sai é substituído por um sucessor do mesmo partido.</p>' +
      '<div class="stack"><b class="small">O que ele(a) lembra de você</b>' + (n.memoria.length ? n.memoria.map(function (x) { return '<span class="small">' + U.data(x.t) + ' · ' + esc(x.txt) + '</span>'; }).join('') : '<span class="small muted">Nada ainda.</span>') + '</div>';
    return modalBase(n.nome, esc(n.cargo), corpo, '<button class="btn" data-a="conversa" data-v="' + n.id + '">Conversar</button><button class="btn primary" data-a="negociar" data-v="' + n.id + '">Negociar</button>');
  }

  function lerIA2() {
    var cfg = PG.ia.cfg, g = function (id) { return document.getElementById(id); };
    if (g('ia-ativo')) cfg.ativo = g('ia-ativo').checked;
    if (g('ia-chave')) cfg.chaves[cfg.provedor] = g('ia-chave').value.trim();
    if (g('ia-modelo')) cfg.modelos[cfg.provedor] = g('ia-modelo').value.trim();
    if (g('ia-base')) cfg.bases.custom = g('ia-base').value.trim();
    if (g('ia-limite')) cfg.limiteMes = Math.max(0, +g('ia-limite').value || 0);
    cfg.usos = cfg.usos || {};
    ['mestre', 'conversa', 'jornais', 'repercussao', 'leis', 'leisNPC'].forEach(function (k) { var el = g('ia-uso-' + k); if (el) cfg.usos[k] = el.checked; });
    cfg.leisNPC = cfg.usos.leisNPC !== false;
    PG.ia.salvar();
  }

  function cliqueExtra3(a, el, v, G) {
    var m = UI.modal;
    switch (a) {
      case 'iaProv': if (!PG.G) lerForm(); lerIA2(); PG.ia.cfg.provedor = v; PG.ia.cfg.ativo = true; PG.ia.salvar(); m2 = ''; render(); return true;
      case 'iaSalvar': lerIA2(); if (UI.modal && UI.modal.tipo === 'ia') UI.modal = null; m2 = 'Salvo.'; toast('IA: ' + PG.ia.rotulo()); render(); return true;
      case 'iaTestar': lerIA2(); m2 = 'Testando…'; render(); PG.ia.testar().then(function () { m2 = 'Funcionou: a IA respondeu.'; render(); }, function (e) { m2 = 'Falhou: ' + (e && e.message || e); render(); }); return true;
      case 'ia': if (!PG.G) lerForm(); if (PG.G) { UI.aba = 'ajustes'; UI.modal = null; render(); window.scrollTo(0, 0); } else { UI.iaInicio = !UI.iaInicio; render(); } return true;
      case 'perfil': UI.modal = { tipo: 'perfil', npc: v }; render(); return true;
      case 'minArea': m.area = v; render(); return true;
      case 'minNomear': executar('ministerio', { area: m.area, npc: v }); return true;
    }
    return false;
  }

  // ================= Mestre do jogo (IA) =================
  function painelMestre(G) {
    var p = G.jogador, h = '', ia = PG.ia.usa('mestre');
    var acs = (G.acontecimentos || []).filter(function (a) { return !a.resolvido || a.resolvidoEm === G.t; });
    if (G.mestreCarregando === G.t) h += '<section class="card"><span class="eyebrow">Acontecimentos do mês</span><p class="small">A IA está preparando o que vai acontecer com você este mês…</p></section>';
    acs.forEach(function (a) {
      if (a.resolvido) { h += '<section class="card"><span class="eyebrow">' + esc(a.titulo) + ' · resolvido</span><p class="small"><b>Você:</b> ' + esc(a.escolha || '') + '</p><p>' + esc(a.resultado || '') + '</p>' + (a.efeitos ? '<p class="tiny muted">' + esc(a.efeitos) + '</p>' : '') + '</section>'; return; }
      var res = UI.livreRes && UI.livreRes.ac === a.id ? UI.livreRes : null;
      h += '<section class="card alert"><span class="eyebrow">Acontecimento · ' + U.data(a.t) + (a.ia ? ' · criado pela IA' : '') + '</span><h2>' + esc(a.titulo) + '</h2><p>' + esc(a.texto) + '</p><div class="opcao-lista">' +
        a.opcoes.map(function (o, i) { return '<button class="opcao" data-a="acEscolher" data-id="' + a.id + '" data-v="' + i + '"><span class="tt">' + esc(o.txt) + '</span></button>'; }).join('') + '</div>' +
        (a.evId ? '<p class="tiny muted">Cada escolha tem mais de um desfecho possível; reputação, prestígio, notoriedade e sorte pesam.</p>' : '') +
        (PG.ia.usa('mestre') ? '' : '<!--sem-ia-->') + '<div class="stack"' + (PG.ia.usa('mestre') ? '' : ' hidden') + '><label class="f">Ou responda do seu jeito<textarea id="ac-livre-' + a.id + '" rows="2" placeholder="Escreva o que você faz ou diz"></textarea></label><div class="row"><button class="btn sm primary" data-a="acLivre" data-id="' + a.id + '"' + (UI.mestreOcupado ? ' disabled' : '') + '>' + (UI.mestreOcupado === a.id ? 'Pensando…' : 'Responder') + '</button></div></div></section>';
    });
    var ult = UI.livreRes && !UI.livreRes.ac ? UI.livreRes : null;
    h += '<section class="card"><div class="row between"><h3>Agir</h3><span class="small muted">' + (ia ? 'A IA narra o resultado dentro do que o seu cargo permite.' : 'Precisa de IA ligada (aba Ajustes).') + '</span></div>' +
      (ia ? '<label class="f">O que você quer fazer este mês? <small>Ex.: "Chamar o líder do PL para um café e oferecer apoio na reforma em troca da relatoria do projeto de saneamento."</small><textarea id="acao-livre" rows="3" placeholder="Descreva a ação, com quem, onde e o que oferece"></textarea></label>' +
        '<div class="row"><button class="btn primary" data-a="acaoLivre"' + (UI.mestreOcupado || p.pa < 1 ? ' disabled' : '') + '>' + (UI.mestreOcupado === 'livre' ? 'Pensando…' : 'Fazer (1 a 3 pt)') + '</button><button class="btn" data-a="entrevista">Dar entrevista</button><button class="btn" data-a="discurso">Fazer discurso</button></div>' +
        (ult ? '<div class="card flat"><b class="small">' + (ult.permitido === false ? 'Não deu certo' : 'O que aconteceu') + '</b><p class="small">' + esc(ult.narracao) + '</p>' + (ult.efeitos ? '<p class="tiny muted">' + esc(ult.efeitos) + (ult.custo ? ' · ' + ult.custo + ' pt de agenda' : '') + '</p>' : '') + '</div>' : '')
        : '<div class="row"><button class="btn primary" data-a="ia">Ligar a IA</button></div>') + '</section>';
    return h;
  }

  function modalEntrevista(G, m) {
    var p = G.jogador, c = G.paises[p.pais];
    if (m.etapa === 'escolher') {
      var J = PG.imprensa.jornaisPais(c.id), lista = (J.nacional || []).concat(PG.imprensa.regionais(c.id, p.base)).concat(PG.JORNAIS.intl.slice(0, 3));
      return modalBase('Dar entrevista', 'Escolha o veículo. Jornais de linha oposta à sua fazem perguntas mais duras. Gasta 1 ponto de agenda.', '<div class="opcao-lista">' + lista.map(function (j, i) {
        return '<button class="opcao" data-a="entJornal" data-v="' + i + '"><span class="tt"><span>' + esc(j.nome) + '</span><span class="pill">' + (j.lean < -0.3 ? 'esquerda' : j.lean > 0.3 ? 'direita' : 'centro') + '</span></span></button>';
      }).join('') + '</div>', '');
    }
    if (m.etapa === 'carregando') return modalBase('Entrevista ao ' + m.jornal.nome, 'Preparando as perguntas…', '<p class="small">O repórter está chegando.</p>', '');
    if (m.etapa === 'perguntas') return modalBase('Entrevista ao ' + m.jornal.nome, 'Repórter: ' + esc(m.reporter || '—') + '. Responda com suas palavras; evasivas custam caro.', m.perguntas.map(function (q, i) {
      return '<label class="f">' + (i + 1) + '. ' + esc(q) + '<textarea id="ent-r' + i + '" rows="3"></textarea></label>';
    }).join(''), '<button class="btn primary" data-a="entEnviar"' + (m.enviando ? ' disabled' : '') + '>' + (m.enviando ? 'O jornal está fechando a edição…' : 'Encerrar a entrevista') + '</button>');
    var r = m.resultado;
    return modalBase('Saiu no ' + m.jornal.nome, '', '<h3>' + esc(r.manchete || '') + '</h3><p class="small muted">' + esc(r.linha || '') + '</p>' + (r.corpo ? '<p class="corpo">' + esc(r.corpo) + '</p>' : '') + '<p>' + esc(r.avaliacao || '') + '</p><p class="tiny muted">' + esc(r.efeitos || '') + '</p>', '<button class="btn primary" data-a="fechar">Fechar</button>');
  }

  function modalDiscurso(G, m) {
    if (m.resultado) return modalBase('Reação ao discurso', esc(m.plateia), '<p>' + esc(m.resultado.reacao || '') + '</p><p class="tiny muted">' + esc(m.resultado.efeitos || '') + '</p>', '<button class="btn primary" data-a="fechar">Fechar</button>');
    var plateias = ['Plenário, na tribuna', 'Comício na sua base eleitoral', 'Convenção do partido', 'Ato de trabalhadores', 'Almoço com empresários', 'Culto religioso', 'Universidade, para estudantes', 'Rede nacional de rádio e TV'];
    return modalBase('Fazer discurso', 'Escreva o discurso (ou os pontos principais). Gasta 1 ponto de agenda.', '<label class="f">Para quem<select id="disc-plateia">' + plateias.map(function (x) { return '<option>' + esc(x) + '</option>'; }).join('') + '</select></label><label class="f">Discurso<textarea id="disc-texto" rows="7" placeholder="Senhoras e senhores…"></textarea></label>',
      '<button class="btn primary" data-a="discEnviar"' + (m.enviando ? ' disabled' : '') + '>' + (m.enviando ? 'A plateia está reagindo…' : 'Discursar') + '</button>');
  }

  function cliqueMestre(a, el, v, G) {
    var p = G && G.jogador, m = UI.modal;
    function erro(e) { UI.mestreOcupado = null; toast((e && e.message) || 'A IA não respondeu.', true); render(); }
    switch (a) {
      case 'acEscolher': { var r = PG.mestre.escolher(G, el.dataset.id, +v); PG.jogo.salvar(G); toast(r.erro || r.msg, !!r.erro); render(); return true; }
      case 'acLivre': {
        var ta = document.getElementById('ac-livre-' + el.dataset.id), txt = ta && ta.value.trim(); if (!txt) { toast('Escreva sua resposta.', true); return true; }
        if (!PG.ia.usa('mestre')) { toast('Ligue a IA em Ajustes.', true); return true; }
        UI.mestreOcupado = el.dataset.id; render();
        PG.mestre.livre(G, txt, el.dataset.id).then(function (r) { UI.mestreOcupado = null; UI.livreRes = r; UI.livreRes.ac = null; PG.jogo.salvar(G); render(); }, erro);
        return true; }
      case 'acaoLivre': {
        var ta2 = document.getElementById('acao-livre'), t2 = ta2 && ta2.value.trim(); if (!t2) { toast('Descreva o que você quer fazer.', true); return true; }
        if (p.pa < 1) { toast('Sem agenda este mês.', true); return true; }
        UI.mestreOcupado = 'livre'; ta2.value = ''; render();
        PG.mestre.livre(G, t2, null).then(function (r) { UI.mestreOcupado = null; UI.livreRes = r; PG.jogo.salvar(G); render(); }, erro);
        return true; }
      case 'entrevista': if (!PG.ia.usa('mestre')) { UI.aba = 'ajustes'; render(); toast('Ligue a IA para dar entrevistas.', true); return true; } UI.modal = { tipo: 'entrevista', etapa: 'escolher' }; render(); return true;
      case 'entJornal': {
        if (p.pa < 1) { toast('Sem agenda este mês.', true); return true; }
        var c = G.paises[p.pais], J = PG.imprensa.jornaisPais(c.id), lista = (J.nacional || []).concat(PG.imprensa.regionais(c.id, p.base)).concat(PG.JORNAIS.intl.slice(0, 3));
        m.jornal = lista[+v]; m.etapa = 'carregando'; p.pa -= 1; render();
        PG.mestre.entrevistaPerguntas(G, m.jornal).then(function (r) { m.perguntas = (r.perguntas || []).slice(0, 4).map(String); m.reporter = r.reporter; m.etapa = 'perguntas'; if (UI.modal === m) render(); }, function (e) { UI.modal = null; erro(e); });
        return true; }
      case 'entEnviar': {
        var resp = m.perguntas.map(function (q, i) { var x = document.getElementById('ent-r' + i); return x ? x.value.trim() : ''; });
        m.enviando = true; render();
        PG.mestre.entrevistaAvaliar(G, m.jornal, m.perguntas, resp).then(function (r) { m.resultado = r; m.etapa = 'fim'; PG.jogo.salvar(G); if (UI.modal === m) render(); }, function (e) { m.enviando = false; erro(e); });
        return true; }
      case 'discurso': if (!PG.ia.usa('mestre')) { UI.aba = 'ajustes'; render(); toast('Ligue a IA para discursar com texto livre.', true); return true; } UI.modal = { tipo: 'discurso' }; render(); return true;
      case 'discEnviar': {
        var tx = document.getElementById('disc-texto').value.trim(), pl = document.getElementById('disc-plateia').value;
        if (tx.length < 20) { toast('Escreva um pouco mais.', true); return true; }
        if (p.pa < 1) { toast('Sem agenda este mês.', true); return true; }
        p.pa -= 1; m.enviando = true; m.plateia = pl; render();
        PG.mestre.discurso(G, tx, pl).then(function (r) { m.resultado = r; PG.jogo.salvar(G); if (UI.modal === m) render(); }, function (e) { m.enviando = false; erro(e); });
        return true; }
    }
    return false;
  }

  // ================= ações do usuário =================
  function executar(id, arg) {
    var G = PG.G, r = PG.acoes.executar(G, id, arg);
    UI.modal = null;
    if (r.erro) toast(r.erro, true); else toast(r.msg);
    PG.jogo.salvar(G);
    render();
  }

  function encerrar() {
    var G = PG.G, p = G.jogador;
    if (G.cartaPendente) { UI.aba = 'gabinete'; render(); toast('Antes de encerrar o mês, decida sobre: ' + U.byId(PG.CARTAS, G.cartaPendente).titulo, true); return; }
    var c = G.paises[p.pais], casa = K.casaDoJogador(p);
    var falta = casa ? c.projetos.filter(function (b) { return b.estado === 'tramitando' && b.proxVotacao === G.t && casaBill(c, b) === casa && !b.votoJogador[b.etapa]; }).length : 0;
    if (falta && !UI.confirmouFalta) { UI.confirmouFalta = true; toast('Você tem ' + falta + ' votação(ões) sem voto. Isso conta como falta. Clique de novo para encerrar assim mesmo.', true); return; }
    UI.confirmouFalta = false;
    var r = PG.jogo.avancar(G);
    PG.jogo.salvar(G);
    UI.modal = { tipo: 'resumo', r: r };
    render();
  }

  function onClick(e) {
    var el = e.target.closest('[data-a]'); if (!el) return;
    var a = el.dataset.a, v = el.dataset.v, G = PG.G;
    if (a === 'fechar-fundo') { if (e.target === el) { UI.modal = null; render(); } return; }
    if (cliqueMestre(a, el, v, G) || cliqueExtra3(a, el, v, G) || cliqueExtra(a, el, v, G) || cliqueExtra2(a, el, v, G)) return;
    switch (a) {
      case 'nj': NJ[el.dataset.k] = v; lerForm();
        if (el.dataset.k === 'pais') { var d = PG.PAISES.filter(function (x) { return x.id === v; })[0]; NJ.partido = d.partidos[0].id; NJ.ideo = d.partidos[0].ideo; NJ.base = d.bases[0]; if (NJ.inicio !== 'nenhum') NJ.inicio = d.cargos.filter(function (c) { return c.tipo === 'leg_local'; })[0].id; }
        if (el.dataset.k === 'partido') { var d2 = PG.PAISES.filter(function (x) { return x.id === NJ.pais; })[0]; NJ.ideo = d2.partidos.filter(function (x) { return x.id === v; })[0].ideo; }
        render(); break;
      case 'comecar': lerForm(); if (!NJ.nome.trim()) { toast('Escreva o nome do seu personagem.', true); document.getElementById('nj-nome').focus(); return; }
        NJ.idade = U.clamp(+NJ.idade || 30, 18, 70);
        PG.jogo.novo({ nome: NJ.nome.trim(), idade: NJ.idade, pais: NJ.pais, partido: NJ.partido, ideo: NJ.ideo, formacao: NJ.formacao, inicio: NJ.inicio, base: NJ.base });
        PG.jogo.salvar(PG.G); UI.aba = 'gabinete'; render(); window.scrollTo(0, 0); break;
      case 'continuar': if (PG.jogo.carregar()) render(); else toast('Não foi possível carregar o jogo salvo.', true); break;
      case 'aba': UI.aba = v; UI.modal = null; render(); window.scrollTo(0, 0); break;
      case 'encerrar': encerrar(); break;
      case 'acao': abrirAcao(v); break;
      case 'arg': {
        var m = UI.modal, val; try { val = JSON.parse(v); } catch (err) { val = v; }
        if (typeof val === 'number') val = String(val);
        if (val && val.passo2) { if (m.acao === 'pleitear') { UI.modal = { tipo: 'arg', acao: m.acao, passo: 2, alvo: val.alvo }; } else { UI.modal = { tipo: 'arg', acao: m.acao, passo: 2, bill: val.bill, sentido: 'favor' }; } render(); return; }
        executar(m.acao, val); break; }
      case 'sentido': UI.modal.sentido = v; render(); break;
      case 'fechar': UI.modal = null; render(); break;
      case 'votar': K.votar(G, el.dataset.id, v); PG.jogo.salvar(G); toast('Voto registrado: ' + v.toUpperCase()); render(); break;
      case 'sancao': K.decidirSancao(G, el.dataset.id, v === '1'); PG.jogo.salvar(G); toast(v === '1' ? 'Projeto sancionado.' : 'Projeto vetado.'); render(); break;
      case 'carta': { var msg = K.resolveCarta(G, +v); PG.jogo.salvar(G); toast(msg || 'Decisão tomada.'); render(); break; }
      case 'casa': UI.casa = v; render(); break;
      case 'filtroN': UI.filtroNoticias = v; render(); break;
      case 'enc': UI.encArea = v; render(); break;
      case 'polArea': UI.polArea = v; render(); break;
      case 'candidatar': executar('candidatar', v); break;
      case 'salvar': toast(PG.jogo.salvar(G) ? 'Jogo salvo neste navegador.' : 'Este navegador não permite salvar.', !PG.jogo.salvar(G)); break;
      case 'exportar': {
        var cod = PG.jogo.exportar(G);
        UI.modal = { tipo: 'texto', titulo: 'Exportar ou importar carreira', html: '<p class="small">Copie este código para continuar em outro aparelho. Para importar, cole um código e confirme.</p><textarea id="cod-save" rows="6" style="font-family:var(--f-mono);font-size:.7rem">' + esc(cod) + '</textarea><div class="row"><button class="btn" data-a="copiar">Copiar</button><button class="btn primary" data-a="importar">Importar código colado</button></div>' };
        render(); break; }
      case 'copiar': { var ta = document.getElementById('cod-save'); try { navigator.clipboard.writeText(ta.value).then(function () { toast('Código copiado.'); }, function () { ta.select(); toast('Selecionado: copie com Ctrl+C.'); }); } catch (err) { ta.select(); } break; }
      case 'importar': try { PG.jogo.importar(document.getElementById('cod-save').value); PG.jogo.salvar(PG.G); UI.modal = null; render(); toast('Carreira importada.'); } catch (err) { toast('Código inválido.', true); } break;
      case 'tema': { var rt = document.documentElement, at = rt.getAttribute('data-theme'); var escuro = at ? at === 'dark' : window.matchMedia('(prefers-color-scheme: dark)').matches; rt.setAttribute('data-theme', escuro ? 'light' : 'dark'); try { localStorage.setItem('pg_tema', rt.getAttribute('data-theme')); } catch (err) { /* ok */ } break; }
      case 'novo': if (!UI.confirmaNovo) { UI.confirmaNovo = true; toast('Clique de novo em "Novo jogo" para abandonar esta carreira.', true); setTimeout(function () { UI.confirmaNovo = false; }, 4000); return; }
        UI.confirmaNovo = false; PG.G = null; NJ = null; render(); break;
    }
  }
  function lerForm() {
    var n = document.getElementById('nj-nome'); if (n) NJ.nome = n.value;
    var i = document.getElementById('nj-idade'); if (i) NJ.idade = +i.value;
    var b = document.getElementById('nj-base'); if (b) NJ.base = b.value;
  }
  function onChange(e) {
    if (e.target.id === 'eco-pais') { UI.ecoPais = e.target.value; render(); }
    if (e.target.id === 'imp-pais') { UI.impPais = e.target.value; render(); }
  }
  var buscaTimer;
  function onInput(e) {
    if (e.target.id === 'pol-busca') {
      clearTimeout(buscaTimer); var v = e.target.value;
      buscaTimer = setTimeout(function () { UI.polBusca = v; render(); var el = document.getElementById('pol-busca'); if (el) { el.focus(); el.setSelectionRange(v.length, v.length); } }, 250);
    }
  }

  function render() {
    var vals = {}, foco = document.activeElement && document.activeElement.id, sel = null;
    if (raiz) raiz.querySelectorAll('input[id], textarea[id], select[id]').forEach(function (el) { vals[el.id] = el.type === 'checkbox' ? el.checked : el.value; });
    if (foco && document.activeElement.setSelectionRange && document.activeElement.selectionStart != null) sel = document.activeElement.selectionStart;
    if (!PG.G) telaInicio(); else telaJogo();
    if (!PG.G) return;
    for (var id in vals) { var el = document.getElementById(id); if (!el || id === 'eco-pais' || id === 'imp-pais' || id === 'pol-busca') continue; if (el.type === 'checkbox') el.checked = vals[id]; else if (vals[id] !== '' || el.tagName !== 'SELECT') el.value = vals[id]; }
    if (foco) { var f = document.getElementById(foco); if (f) { f.focus(); if (sel != null && f.setSelectionRange) try { f.setSelectionRange(sel, sel); } catch (e) { /* ok */ } } }
  }

  function iniciar(el) {
    raiz = el;
    PG.ia.aoMudar(function () { var b = document.querySelector('[data-a="ia"]'); if (b && PG.G) b.textContent = PG.ia.pronto() ? (PG.ia.ocupada() ? 'trabalhando… ' : '') + PG.ia.PROV[PG.ia.cfg.provedor].nome : 'desligada · ligar'; });
    try { var t = localStorage.getItem('pg_tema'); if (t) document.documentElement.setAttribute('data-theme', t); } catch (e) { /* ok */ }
    // APK (Capacitor): botão voltar do Android e salvamento ao sair
    var cap = window.Capacitor && window.Capacitor.Plugins;
    if (cap && cap.App) {
      cap.App.addListener('backButton', function () {
        if (UI.modal) { UI.modal = null; render(); }
        else if (PG.G && UI.aba !== 'gabinete') { UI.aba = 'gabinete'; render(); }
        else cap.App.exitApp();
      });
      cap.App.addListener('pause', function () { if (PG.G) PG.jogo.salvar(PG.G); });
    }
    document.addEventListener('click', onClick);
    document.addEventListener('change', onChange);
    document.addEventListener('input', onInput);
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && UI.modal) { UI.modal = null; render(); }
      if (e.key === 'Enter' && !e.shiftKey && e.target.id === 'chat-msg') { e.preventDefault(); cliqueExtra('chatEnviar', e.target, '', PG.G); }
    });
    render();
  }

  return { iniciar: iniciar, render: render, UI: UI };
})();
