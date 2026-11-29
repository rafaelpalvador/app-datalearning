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
  var ABAS = [['gabinete', 'Gabinete'], ['plenario', 'Plenário'], ['economia', 'Economia'], ['mundo', 'Mundo'], ['carreira', 'Carreira'], ['noticias', 'Notícias'], ['enciclopedia', 'Enciclopédia']];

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
    var h = '<div class="app"><aside class="side">' + ficha(G) + '</aside><div class="main">';
    h += '<div class="topbar"><span class="data">' + U.MESES_LONGOS[U.mes(G.t)] + ' ' + U.ano(G.t) + '</span><span>' + c.def.bandeira + '</span><span class="small muted esconder-sm">' + esc(c.def.nome) + '</span><span class="spacer"></span>' +
      '<span class="small muted agenda-txt">Agenda ' + p.pa + '/' + p.paMax + '</span><button class="btn primary" data-a="encerrar">Encerrar mês →</button></div>';
    h += '<nav class="tabs" role="tablist">' + ABAS.map(function (a) { return '<button role="tab" data-a="aba" data-v="' + a[0] + '" aria-selected="' + (UI.aba === a[0]) + '">' + a[1] + (a[0] === 'plenario' && pend ? ' <span class="badge">' + pend + '</span>' : '') + (a[0] === 'gabinete' && G.cartaPendente ? ' <span class="badge">!</span>' : '') + '</button>'; }).join('') + '</nav>';
    h += '<div class="content">' + ({ gabinete: abaGabinete, plenario: abaPlenario, economia: abaEconomia, mundo: abaMundo, carreira: abaCarreira, noticias: abaNoticias, enciclopedia: abaEnciclopedia }[UI.aba])(G) + '</div>';
    h += '</div></div>';
    h += '<nav class="bottomnav">' + ABAS.map(function (a) { return '<button data-a="aba" data-v="' + a[0] + '" aria-selected="' + (UI.aba === a[0]) + '">' + a[1] + (a[0] === 'plenario' && pend ? '<span class="badge">' + pend + '</span>' : '') + '</button>'; }).join('') + '</nav>';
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
    if (p.candidatura) L.push({ s: p.candidatura.t - G.t <= 3 ? 'pend' : '', tag: 'campanha', txt: 'Eleição para ' + K.cargoDef(p.pais, p.candidatura.cargo).titulo + ' em ' + U.dataLonga(p.candidatura.t) + '. Campanha nos últimos 3 meses.' });
    return L;
  }

  function abaGabinete(G) {
    var p = G.jogador, c = G.paises[p.pais], h = '';
    if (G.cartaPendente) {
      var k = U.byId(PG.CARTAS, G.cartaPendente);
      h += '<section class="card alert"><span class="eyebrow">Decisão</span><h2>' + esc(k.titulo) + '</h2><p>' + esc(k.texto) + '</p><div class="opcao-lista">' +
        k.opcoes.map(function (o, i) { return '<button class="opcao" data-a="carta" data-v="' + i + '"><span class="tt">' + esc(o.txt) + '</span></button>'; }).join('') + '</div></section>';
    }
    if (p.ultimoResultado && G.t - p.ultimoResultado.t <= 1) {
      var r = p.ultimoResultado;
      h += '<section class="card" style="border-color:' + (r.ganhou ? 'var(--good)' : 'var(--bad)') + '"><span class="eyebrow">Resultado da eleição</span><h2>' + (r.ganhou ? 'Eleito(a): ' : 'Derrota: ') + esc(r.cargo) + '</h2><p class="muted">' + esc(r.detalhe || '') + '</p></section>';
    }
    h += '<div class="grid g2"><section class="card"><div class="row between"><h3>Obrigações do cargo</h3><span class="pill">' + esc(K.tituloAtual(p).split(' · ')[0]) + '</span></div>' +
      obrigacoes(G).map(function (o) { return '<div class="dever ' + o.s + '"><b>' + esc(o.tag) + '</b><span>' + esc(o.txt) + (o.ir ? ' <button class="btn sm ghost" data-a="aba" data-v="' + o.ir + '">abrir</button>' : '') + '</span></div>'; }).join('') + '</section>';
    h += '<section class="card"><div class="row between"><h3>' + c.def.bandeira + ' ' + esc(c.def.nome) + ' agora</h3><span class="pill ' + (c.aprov >= 45 ? 'good' : c.aprov < 30 ? 'bad' : '') + '">governo ' + Math.round(c.aprov) + '% aprovação</span></div>' +
      '<p class="small">' + esc(c.def.chefeGov) + ': <b>' + esc(c.gov.chefe) + '</b> (' + esc(U.byId(c.partidos, c.gov.chefePartido).sigla) + ')' + (c.def.sistema !== 'presidencial' && c.gov.chefeEstado ? ' · ' + esc(c.def.chefeEstado) + ': ' + esc(c.gov.chefeEstado) : '') + '</p>' +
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
    var casa = casaBill(c, b), sim = 0, tot = 0;
    c.partidos.forEach(function (pa) { var n = casa === 'senado' ? pa.sen : pa.cad; tot += n; sim += n * PG.leg.apoioPartido(G, c, pa, b); });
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
      card('Juros básicos', E.juros, '%', c.hist.juros, null, (c.euro ? 'definidos pelo BCE' : esc(d.bc || 'banco central')) + (c.bcAutonomo ? ' · autônomo' : ' · sem autonomia'), false) +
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
    if (!a.arg) { executar(id, null); return; }
    UI.modal = { tipo: 'arg', acao: id, passo: 1 };
    render();
  }

  function modalHTML(G) {
    var m = UI.modal, p = G.jogador, c = G.paises[p.pais];
    if (m.tipo === 'resumo') return resumoHTML(G, m);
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
    var lista = PG.POLITICAS.filter(function (x) {
      if (area && x.area !== area) return false;
      if (UI.polArea !== 'todas' && !area && x.area !== UI.polArea) return false;
      if (UI.polBusca && (x.nome + ' ' + x.exemplo).toLowerCase().indexOf(UI.polBusca.toLowerCase()) < 0) return false;
      return true;
    });
    var h = '';
    if (!area) h += '<div class="row"><input type="text" id="pol-busca" placeholder="Buscar política ou exemplo (ex.: Bolsa Família, NHS)" value="' + esc(UI.polBusca) + '" style="flex:1;min-width:200px"></div><div class="row">' + ['todas'].concat(Object.keys(PG.AREAS)).map(function (k) { return '<button class="btn sm' + (UI.polArea === k ? ' primary' : '') + '" data-a="polArea" data-v="' + k + '">' + (k === 'todas' ? 'Todas' : esc(PG.AREAS[k])) + '</button>'; }).join('') + '</div>';
    else h += '<p class="small">Sua pasta: <b>' + esc(PG.AREAS[area]) + '</b>.</p>';
    h += lista.map(function (x) {
      var rev = !!c.leis[x.id];
      var opts = { executivo: a.id !== 'propor', area: area };
      var err = PG.leg.validar(G, c, x.id, rev, opts);
      if (!err && a.id === 'mp') { if (c.def.leg.mp && x.pec && x.pec.indexOf(c.id) >= 0) err = 'Medida provisória não trata de matéria constitucional.'; if (!c.def.leg.mp && !x.decreto) err = 'Exige lei: não pode ser feito por ' + c.def.leg.decreto + '.'; }
      var ap = PG.eco.apoioPublico(x, rev), al = PG.leg.alinhamento(x.pos, p.pos, rev);
      var pec = x.pec && x.pec.indexOf(c.id) >= 0;
      return '<button class="opcao" data-a="arg" data-v="' + esc(JSON.stringify({ pol: x.id, revogar: rev })) + '"' + (err ? ' disabled' : '') + '><span class="tt"><span>' + (rev ? 'Revogar: ' : '') + esc(x.nome) + '</span><span class="row" style="gap:4px"><span class="pill ' + (ap >= 55 ? 'good' : ap < 45 ? 'bad' : '') + '">' + U.fmt(ap, 0) + '% a favor</span><span class="pill ' + (al > 0.2 ? 'good' : al < -0.2 ? 'bad' : '') + '">' + (al > 0.2 ? 'você apoia' : al < -0.2 ? 'contra suas ideias' : 'neutra p/ você') + '</span>' + (pec ? '<span class="pill warn">emenda constitucional</span>' : '') + '</span></span>' +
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
      '<div class="news">' + (novas.length ? novas.map(function (n) { var pc = PG.mundo.pais(G, n.pais); return '<div class="news-item' + (n.tipo === 'jogador' ? ' jogador' : '') + '"><span class="d">' + (pc ? pc.def.bandeira : n.pais === 'ue' ? 'UE' : '🌐') + '</span><span>' + esc(n.txt) + '</span></div>'; }).join('') : '<p class="empty">Um mês tranquilo.</p>') + '</div></div><div class="modal-f"><button class="btn primary" data-a="fechar">Continuar</button></div></div></div>';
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
  }
  var buscaTimer;
  function onInput(e) {
    if (e.target.id === 'pol-busca') {
      clearTimeout(buscaTimer); var v = e.target.value;
      buscaTimer = setTimeout(function () { UI.polBusca = v; render(); var el = document.getElementById('pol-busca'); if (el) { el.focus(); el.setSelectionRange(v.length, v.length); } }, 250);
    }
  }

  function render() { if (!PG.G) telaInicio(); else telaJogo(); }

  function iniciar(el) {
    raiz = el;
    try { var t = localStorage.getItem('pg_tema'); if (t) document.documentElement.setAttribute('data-theme', t); } catch (e) { /* ok */ }
    document.addEventListener('click', onClick);
    document.addEventListener('change', onChange);
    document.addEventListener('input', onInput);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && UI.modal) { UI.modal = null; render(); } });
    render();
  }

  return { iniciar: iniciar, render: render, UI: UI };
})();
