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
    NJ = { nome: '', idade: 32, pais: d.id, partido: d.partidos[1].id, ideo: d.partidos[1].ideo, formacao: 'advogado', inicio: 'vereador', base: d.bases[0], cenario: 'atual', dificuldade: 'normal' };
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
    }).join('') + '</div><p class="small muted">' + esc(d.camara.nome) + (d.senado ? ' e ' + esc(d.senado.nome) : '') + ' · chefe de governo: ' + esc(d.chefeGov) + ' · banco central: ' + esc(d.bc) + '</p>' + (PG.PERFIS[d.id] && PG.PERFIS[d.id].resumo ? '<details class="dossie-ini"><summary>Conheça ' + esc(d.nome) + ' antes de jogar</summary><p class="small">' + esc(PG.PERFIS[d.id].resumo) + '</p><p class="small"><b>' + esc(PG.PERFIS[d.id].sistema.tipo) + '.</b> ' + esc(PG.PERFIS[d.id].sistema.texto) + '</p><p class="small"><b>Polêmicas:</b> ' + esc(PG.PERFIS[d.id].polemicas.map(function (x) { return x[0]; }).join(' · ')) + '</p></details>' : '') + '</section>';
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
    h += '<section class="passo"><h3><span class="n">6</span> Cenário</h3><div class="cedula">' + PG.meta.CENARIOS.map(function (o) { return '<button data-a="nj" data-k="cenario" data-v="' + o.id + '" aria-pressed="' + (o.id === NJ.cenario) + '"><b class="small">' + esc(o.nome) + '</b><span class="tiny muted">' + esc(o.txt) + '</span></button>'; }).join('') + '</div></section>';
    h += '<section class="passo"><h3><span class="n">7</span> Dificuldade</h3><div class="cedula">' + PG.meta.DIFICULDADES.map(function (o) { return '<button data-a="nj" data-k="dificuldade" data-v="' + o.id + '" aria-pressed="' + (o.id === NJ.dificuldade) + '"><b class="small">' + esc(o.nome) + '</b><span class="tiny muted">' + esc(o.txt) + '</span></button>'; }).join('') + '</div></section>';
    h += '<section class="passo"><h3><span class="n">★</span> Inteligência artificial (opcional)</h3><p class="small muted">Com IA, políticos conversam com você em texto livre, jornais escrevem manchetes próprias e governos criam leis novas. Dá para configurar depois, na aba Ajustes.</p>' +
      (UI.iaInicio ? '<div class="card">' + camposIA() + '</div>' : '<div class="row"><button class="btn" data-a="ia">' + (PG.ia.pronto() ? 'IA ligada: ' + esc(PG.ia.rotulo()) + ' · alterar' : 'Configurar IA agora') + '</button></div>') + '</section>';
    h += '<section class="passo"><h3><span class="n">8</span> Quem é você</h3><div class="grid g3">' +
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
  var ABAS = [['gabinete', 'Gabinete'], ['plenario', 'Plenário'], ['bastidores', 'Bastidores'], ['eleicoes', 'Eleições'], ['imprensa', 'Imprensa'], ['economia', 'Economia'], ['mundo', 'Mundo'], ['carreira', 'Carreira'], ['enciclopedia', 'Enciclopédia'], ['ajustes', 'Ajustes']];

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

  function ficha(G) {
    var p = G.jogador, c = G.paises[p.pais], pa = U.byId(c.partidos, p.partido);
    var h = '<div class="ficha-top">' + avatar(p.nome, pa.cor, 'grande') + '<div class="stack" style="gap:2px"><span class="eyebrow">' + c.def.bandeira + ' ' + esc(c.def.nome) + ' · ' + K.idade(p, G) + ' anos</span>' +
      '<div class="ficha-nome">' + esc(p.nome) + '</div><div class="ficha-cargo small">' + esc(K.tituloAtual(p)) + '</div></div></div><div class="stack">' +
      '<div class="row">' + chipPartido(pa) + (p.lider ? '<span class="pill accent">líder do partido</span>' : '') + '<span class="pill">' + ideoNome(p.ideo) + '</span></div></div>';
    h += '<div class="stats">' + stat('Popularidade', p.pop, 100, p.pop < 30 ? 'bad' : p.pop > 60 ? 'good' : '') + stat('Notoriedade', p.fama) + stat('Prestígio', p.prest) +
      stat('Reputação', p.rep, 100, p.rep < 35 ? 'bad' : '') + stat('Relação com o partido', p.partidoRel, 100, p.partidoRel < 25 ? 'bad' : '') + stat('Coerência', p.coer, 100, p.coer < 35 ? 'bad' : '') + stat('Capital político', p.capital || 0, 100, (p.capital || 0) < 15 ? 'bad' : (p.capital || 0) > 60 ? 'good' : '') + stat('Credibilidade', p.cred != null ? p.cred : 60, 100, (p.cred || 60) < 40 ? 'bad' : '') + stat('Estresse', p.estresse || 0, 100, (p.estresse || 0) > 70 ? 'bad' : '') + '</div>';
    h += '<div class="row between"><span class="small muted">Fundos de campanha</span><span class="num">' + ({ real: 'R$', euro: '€', 'dólar': 'US$', libra: '£', peso: '$' }[c.def.moeda] || '$') + ' ' + U.fmt(p.fundos) + ' mil</span></div>';
    h += '<div class="row between"><span class="small muted">Agenda do mês</span><span class="agenda-dots">' + Array.apply(null, Array(p.paMax)).map(function (_, i) { return '<i class="' + (i < p.pa ? 'on' : '') + '"></i>'; }).join('') + '</span></div>';
    if (p.candidatura) {
      var d = K.cargoDef(p.pais, p.candidatura.cargo);
      h += '<div class="card flat" style="padding:12px"><span class="eyebrow">Candidatura</span><b class="small">' + esc(d.titulo) + '</b><span class="small muted">Eleição em ' + U.dataLonga(p.candidatura.t) + ' · campanha ' + Math.round(p.campanha) + '/100</span></div>';
    }
    if (p.investigado) h += '<span class="pill bad">Sob investigação desde ' + U.data(p.investigado) + '</span>';
    if (p.aposentado) h += '<span class="pill warn">Carreira encerrada</span>';
    h += '<div class="row between"><span class="small muted">IA</span><button class="btn sm ' + (PG.ia.pronto() ? '' : 'ghost') + '" data-a="ia">' + esc(PG.ia.pronto() ? (PG.ia.ocupada() ? 'trabalhando… ' : '') + PG.ia.PROV[PG.ia.cfg.provedor].nome : 'desligada · ligar') + '</button></div>';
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
    if (p.aposentado) { var LG = PG.legado.calcula(G); h += '<section class="card alert"><span class="eyebrow">Fim de carreira</span><h2>' + esc(p.nome) + (p.morreu ? ' (in memoriam)' : '') + '</h2><p>' + esc(LG.frase) + ' Legado: <b>' + LG.nota + '</b>/100.</p><p class="small">A política não acaba com você. Continue a história com um herdeiro político, que herda parte da sua notoriedade, dos seus aliados e dos seus inimigos.</p><div class="row">' + (p.familia && p.familia.filhos.length ? '<button class="btn primary" data-a="herdeiro" data-v="filho">Continuar com ' + esc(p.familia.filhos[0].nome) + '</button>' : '') + '<button class="btn" data-a="herdeiro" data-v="afilhado">Continuar com um afilhado político</button><button class="btn" data-a="veredito">Veredito da História</button><button class="btn ghost" data-a="novo">Novo jogo</button></div></section>'; }
    h += mesaHTML(G);
    if (c.contrato && K.ehChefeGoverno(p, c) && c.gov.coal.length > 1) h += '<section class="card"><div class="row between"><h3>Contrato de coalizão</h3><span class="pill">prazo ' + U.data(c.contrato.prazo) + '</span></div>' +
      c.contrato.pontos.map(function (pt) { var pa = U.byId(c.partidos, pt.parceiro), ok = !!c.leis[pt.pol]; return '<div class="dever ' + (ok ? 'ok' : 'pend') + '"><b>' + (ok ? 'cumprido' : 'devendo') + '</b><span class="small">Prometido ao ' + esc(pa ? pa.sigla : pt.parceiro) + ': aprovar "' + esc(PG.eco.POL[pt.pol].nome) + '"</span></div>'; }).join('') +
      c.contrato.linhas.map(function (l) { var pa = U.byId(c.partidos, l.parceiro); return '<div class="dever"><b>linha vermelha</b><span class="small">O ' + esc(pa ? pa.sigla : l.parceiro) + ' sai do governo se "' + esc(PG.eco.POL[l.pol].nome) + '" virar lei.</span></div>'; }).join('') + '</section>';
    (G.decisoes || []).filter(function (d) { return !d.feita || d.t === G.t; }).forEach(function (d) {
      if (d.feita) { h += '<section class="card"><span class="eyebrow">' + esc(d.titulo) + ' · decidido</span><p class="small"><b>Você:</b> ' + esc(d.escolha || '') + '</p>' + (d.resultado ? '<p class="small">' + esc(d.resultado) + '</p>' : '') + '</section>'; return; }
      h += '<section class="card alert crise-card"><span class="eyebrow">' + (d.tipo === 'crise' ? 'Crise · etapa ' + d.etapa + ' de ' + d.total : d.tipo === 'greve' ? 'Greve' : d.tipo === 'bc' ? 'Indicação · Tier 4' : d.tipo === 'cpi' ? 'Comissão de inquérito' : d.tipo === 'infiel' ? 'Partido · fidelidade' : d.tipo === 'conspira' ? 'Partido · conspiração' : d.tipo === 't5' ? 'Tier 5 · ' + String(d.ref).toUpperCase() : d.tipo === 'fmi' ? 'Crise cambial · FMI' : d.tipo === 'ue_deficit' ? 'União Europeia · regra fiscal' : 'Posicionamento') + '</span><h2>' + esc(d.titulo) + '</h2><p>' + esc(d.texto) + '</p><div class="opcao-lista">' + d.opcoes.map(function (o) { return '<button class="opcao" data-a="crDecidir" data-id="' + d.id + '" data-v="' + o.k + '"><span class="tt">' + esc(o.txt) + '</span>' + (o.d ? '<span class="tiny muted">' + esc(o.d) + '</span>' : '') + '</button>'; }).join('') + '</div></section>';
    });
    if (G.cartaPendente) {
      var k = U.byId(PG.CARTAS, G.cartaPendente);
      h += '<section class="card alert"><span class="eyebrow">Decisão</span><h2>' + esc(k.titulo) + '</h2><p>' + esc(k.texto) + '</p><div class="opcao-lista">' +
        k.opcoes.map(function (o, i) { return '<button class="opcao" data-a="carta" data-v="' + i + '"><span class="tt">' + esc(o.txt) + '</span>' + (o.d ? '<span class="tiny muted">' + esc(o.d) + '</span>' : '') + '</button>'; }).join('') + '</div></section>';
    }
    h += painelMestre(G);
    var minha = PG.corrida.lista(G).filter(function (r) { return r.jog && !r.encerrada; })[0] || PG.corrida.lista(G).filter(function (r) { return r.modo === 'pres' && !r.encerrada && r.pais === p.pais; })[0];
    if (minha) h += resumoCorrida(G, c, minha);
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
      (PG.PERFIS[c.id] ? '<div class="row"><button class="btn sm" data-a="dossie" data-v="' + c.id + '">Dossiê de ' + esc(c.def.nome) + ': sistema, história, polêmicas</button></div>' : '') +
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
  function resumoCorrida(G, c, r) {
    var cs = r.turno === 2 ? r.final : r.cands, tA = r.turno === 2 ? r.t2 : r.t, ml = tA - G.t, txt;
    if (r.modo === 'lista') { var x = PG.corrida.projLista(G, c, r); txt = 'Projeção: ' + U.fmt(x.votos) + ' votos, ' + x.pos + 'º na lista (o partido deve eleger ' + x.K + ').'; }
    else {
      var v = PG.corrida.verdade(G, c, r), ult = r.pesq.filter(function (q) { return (q.turno || 1) === r.turno; }).slice(-1)[0];
      txt = ult ? 'Última pesquisa (' + ult.inst + '): ' + cs.map(function (x) { var j = ult.ks.indexOf(x.k); return { n: r.modo === 'leg' ? x.sigla : x.nome, v: j >= 0 ? ult.v[j] : 0, eu: x.jogador }; }).sort(function (a, b) { return b.v - a.v; }).slice(0, 3).map(function (o) { return (o.eu ? 'você' : o.n) + ' ' + o.v + '%'; }).join(' · ') : 'As pesquisas começam no mês que vem.';
    }
    return '<section class="card faixa-corrida"><div class="row between"><div class="stack" style="gap:2px"><span class="eyebrow">' + esc(r.fase || 'Corrida eleitoral') + ' · ' + (ml === 0 ? 'votação este mês' : 'faltam ' + ml + ' ' + (ml === 1 ? 'mês' : 'meses')) + '</span><b>' + esc(r.titulo) + (r.jog ? ' — sua disputa' : '') + (r.turno === 2 ? ' (2º turno)' : '') + '</b><span class="small muted">' + esc(txt) + '</span></div><button class="btn sm" data-a="aba" data-v="eleicoes">Ver corrida</button></div></section>';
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
    if (b.estado === 'tramitando') h += comissaoHTML(G, c, b);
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
  function modalAnual(G, m) {
    var r = (G.relatorios || []).filter(function (x) { return x.ano === m.ano; })[0]; if (!r) return '';
    function d(v, l) { return '<div class="an-n"><span class="eyebrow">' + l + '</span><b class="' + (v > 0 ? 'up' : v < 0 ? 'down' : '') + '">' + U.sinal(v, 0) + '</b></div>'; }
    return '<div class="modal-bg" data-a="fechar-fundo"><div class="modal anual" role="dialog" aria-modal="true" aria-label="Seu ano"><div class="apur-h"><span class="eyebrow">Retrospectiva</span><h3>Seu ' + r.ano + ' em revista</h3><span class="small" style="opacity:.8">' + esc(r.cargo) + '</span></div><div class="modal-b">' +
      '<div class="an-grid">' + d(r.dpop, 'Popularidade') + d(r.dfama, 'Notoriedade') + d(r.dprest, 'Prestígio') + '<div class="an-n"><span class="eyebrow">Capital</span><b>' + r.capital + '</b></div><div class="an-n"><span class="eyebrow">Credibilidade</span><b>' + r.cred + '</b></div><div class="an-n"><span class="eyebrow">Governo</span><b>' + r.aprov + '%</b></div></div>' +
      '<div class="small muted">Popularidade mês a mês ' + sparkline(r.serie.pop) + '</div>' +
      '<p class="small">Economia no fim do ano: crescimento ' + U.fmt(r.eco.cres, 1) + '%, inflação ' + U.fmt(r.eco.inf, 1) + '%, desemprego ' + U.fmt(r.eco.des, 1) + '%.</p>' +
      (r.leis.length ? '<p class="small"><b>Leis suas aprovadas:</b> ' + r.leis.map(esc).join(' · ') + '</p>' : '') +
      (r.destaques.length ? '<div class="stack"><span class="eyebrow">Momentos do ano</span>' + r.destaques.map(function (x) { return '<div class="small">• ' + esc(x) + '</div>'; }).join('') + '</div>' : '') +
      '</div><div class="modal-f"><button class="btn primary" data-a="fechar">Começar ' + (r.ano + 1) + '</button></div></div></div>';
  }
  function equipeHTML(G) {
    var p = G.jogador, e = PG.equipe.lista(p);
    var h = '<section class="card" id="equipe"><div class="row between"><h3>Sua equipe</h3><span class="small muted">Folha mensal: ' + U.fmt(Object.keys(e).reduce(function (s, k) { return s + e[k].salario; }, 0)) + ' mil</span></div><div class="equipe">';
    PG.equipe.FUNCOES.forEach(function (f) {
      var x = e[f.id];
      h += '<div class="eq"><span class="eyebrow">' + esc(f.nome) + '</span>' + (x ? '<b>' + esc(x.nome) + '</b><span class="small">Nível ' + '★'.repeat(x.nivel) + '☆'.repeat(5 - x.nivel) + ' · ' + x.salario + ' mil/mês · lealdade ' + PG.sis.estima(G, x.lealdade, x.nome) + '</span><button class="btn sm ghost" data-a="eqDemitir" data-v="' + f.id + '">Demitir</button>' : '<span class="small muted">' + esc(f.efeito) + '</span><button class="btn sm" data-a="eqVer" data-v="' + f.id + '">Contratar</button>') + '</div>';
    });
    h += '</div>';
    if (UI.eqFuncao && !U.byId(PG.equipe.FUNCOES, UI.eqFuncao)) UI.eqFuncao = { gabinete: 'articulador', imprensa: 'comunicacao', advogado: 'juridico' }[UI.eqFuncao] || null;
    if (UI.eqFuncao) {
      UI.eqCands = UI.eqCands && UI.eqCands.f === UI.eqFuncao ? UI.eqCands : { f: UI.eqFuncao, lista: PG.equipe.candidatos(G, UI.eqFuncao) };
      h += '<p class="tiny muted">O dilema de sempre: técnicos brilhantes têm projeto próprio e vazam quando contrariados; gente de confiança é leal, mas enxerga menos.</p>';
      h += '<div class="opcao-lista"><span class="eyebrow">Candidatos para ' + esc(U.byId(PG.equipe.FUNCOES, UI.eqFuncao).nome.toLowerCase()) + '</span>' + UI.eqCands.lista.map(function (x, i) { return '<button class="opcao" data-a="eqContratar" data-v="' + i + '"><span class="tt">' + esc(x.nome) + ' <span class="pill">' + x.salario + ' mil/mês</span></span><span class="small muted">' + esc(x.perfil || '') + ' · nível ' + '★'.repeat(x.nivel) + '☆'.repeat(5 - x.nivel) + ' · referências dizem lealdade ' + PG.sis.estima(G, x.lealdade, x.nome) + '</span></button>'; }).join('') + '</div>';
    }
    var pa = U.byId(G.paises[p.pais].partidos, p.partido);
    if (pa) { var cr = PG.partido.correntes(pa), nomes = { pragmatica: 'Pragmática', ideologica: 'Ideológica', fisiologica: 'Fisiológica' }; h += '<div class="correntes"><span class="eyebrow">' + esc(pa.sigla) + ' por dentro · correntes</span><div class="cr-bar">' + Object.keys(cr).map(function (k) { return '<i class="cr-' + k + '" style="width:' + Math.round(cr[k] * 100) + '%" title="' + nomes[k] + '"></i>'; }).join('') + '</div><span class="tiny muted">' + Object.keys(cr).map(function (k) { return nomes[k] + ' ' + Math.round(cr[k] * 100) + '%'; }).join(' · ') + ((p.infieis || []).length ? ' · votos contra a orientação no ano: <b class="down">' + p.infieis.length + '</b> de 3' : '') + (pa.barrado ? ' · <b class="down">abaixo da cláusula de barreira</b>' : '') + '</span></div>'; }
    return h + '</section>';
  }
  function vidaHTML(G) {
    var p = G.jogador; PG.legado.inicia(G, p);
    var f = p.familia, L = PG.legado.calcula(G);
    var h = '<div class="grid g2"><section class="card"><h3>Vida pessoal</h3><div class="stat ' + (p.saude < 40 ? 'bad' : '') + '"><span class="lbl">Saúde</span><span class="val">' + Math.round(p.saude) + '</span><div class="bar"><span style="width:' + p.saude + '%"></span></div></div>' +
      '<p class="small">' + (f.conjuge ? 'Casado(a) com ' + esc(f.conjuge) + '. ' : 'Solteiro(a). ') + (f.filhos.length ? 'Filhos: ' + f.filhos.map(function (x) { return esc(x.nome) + ' (' + (U.ano(G.t) - x.nasc) + ')'; }).join(', ') + '.' : 'Sem filhos.') + '</p><p class="tiny muted">Agenda sempre lotada e idade avançada cobram da saúde.</p></section>';
    h += '<section class="card"><h3>Como a história vai lembrar de você</h3><div class="legado"><b class="num">' + L.nota + '</b><span>' + esc(L.frase) + '</span></div>' + (L.marcas.length ? '<p class="small">Marcas: ' + L.marcas.map(esc).join(' · ') + '</p>' : '') + ((G.dinastia || []).length ? '<p class="small muted">Dinastia: ' + G.dinastia.map(function (d) { return esc(d.nome) + ' (legado ' + d.nota + ')'; }).join(' → ') + ' → ' + esc(p.nome) + '</p>' : '') + '</section></div>';
    return h;
  }
  function tribunalHTML(G, c) {
    PG.jud.iniciar(G, c); var ct = c.corte; if (!ct) return '';
    var R = PG.jud.regras(c), bl = PG.jud.blocos(c);
    var h = '<section class="card tribunal"><div class="row between"><h3>' + esc(c.def.corte) + '</h3><span class="pill">' + ct.juizes.length + ' de ' + R.n + (ct.vagas ? ' · ' + ct.vagas + ' vaga(s)' : '') + '</span></div><p class="small muted">' + esc(R.txt) + '</p>';
    h += '<div class="bancada">' + ct.juizes.slice().sort(function (a, b) { return a.lean - b.lean; }).map(function (z) { var cor = z.lean < -0.25 ? '#3d6fd6' : z.lean > 0.25 ? '#c0392b' : '#8a857a'; return '<span class="toga" style="--c:' + cor + '" title="' + esc(z.nome + (z.real ? ' (real)' : '') + (z.indicado ? ' · indicado(a) por ' + z.indicado : '') + (z.ate ? ' · mandato até ' + U.data(z.ate) : ' · ' + (U.ano(G.t) - z.nasc) + ' anos')) + '"><i></i><small>' + esc(z.nome.split(' ').slice(-1)[0]) + '</small></span>'; }).join('') + '</div>';
    h += '<p class="tiny muted">Inclinação estimada: ' + bl.prog + ' progressistas/garantistas · ' + bl.centro + ' ao centro · ' + bl.cons + ' conservadores.</p>';
    if (ct.indicacao) h += '<div class="card alert"><span class="eyebrow">Indicação · prazo ' + U.dataLonga(ct.indicacao.prazo) + '</span><b>' + esc(ct.indicacao.motivo) + '</b><p class="small">Escolha quem indicar. Custa 12 de capital político e passa por sabatina.</p><div class="opcao-lista">' + ct.indicacao.opcoes.map(function (o, i) { var pf = U.byId(PG.jud.PERFIS, o.perfil); return '<button class="opcao" data-a="indicarJuiz" data-v="' + i + '"' + (o.rejeitada ? ' disabled' : '') + '><span class="tt">' + esc(o.nome) + ' · ' + esc(pf.nome) + (o.rejeitada ? ' <span class="pill bad">rejeitado(a)</span>' : '') + '</span><span class="small muted">' + esc(pf.desc) + ' Inclinação: ' + (o.lean < -0.25 ? 'progressista' : o.lean > 0.25 ? 'conservadora' : 'centro') + '.</span></button>'; }).join('') + '</div></div>';
    if (ct.pauta.length) h += '<div class="stack"><span class="eyebrow">Na pauta</span>' + ct.pauta.map(function (a) { return '<div class="small">⚖ "' + esc(a.nome) + '" — ação de ' + esc(a.autor === 'jogador' ? 'você' : a.autor) + ' · julgamento previsto para ' + U.data(a.julgarEm) + (a.liminar ? ' · <b class="down">suspensa por liminar de ' + esc(a.liminar) + '</b>' : '') + '</div>'; }).join('') + '</div>';
    if (ct.decisoes.length) h += '<details><summary>Decisões recentes (' + ct.decisoes.length + ')</summary>' + ct.decisoes.slice(0, 8).map(function (a) { return '<div class="small"><b class="' + (a.resultado === 'constitucional' ? 'up' : 'down') + '">' + a.resultado + '</b> · "' + esc(a.nome) + '" (' + a.placar + ', ' + U.data(a.julgadaEm) + ')</div>'; }).join('') + '</details>';
    return h + '</section>';
  }
  function comissaoHTML(G, c, b) {
    var h = '', com = b.com;
    if (com) {
      var rel = com.relator === 'jogador' ? 'você' : (U.byId(c.politicos || [], com.relator) || {}).nome || 'a definir';
      h += '<div class="com"><span class="eyebrow">' + esc(com.casaNome) + ' · ' + esc(com.nome) + '</span><span class="small">Relator(a): <b>' + esc(rel) + '</b> · ' + (com.parecer ? 'parecer <b>' + PG.tram.NOME_PARECER[com.parecer] + '</b>' : 'parecer até ' + U.dataLonga(com.ate)) + '</span>';
      if (com.relator === 'jogador' && !com.parecer) h += '<div class="row"><button class="btn sm good" data-a="parecer" data-id="' + b.id + '" data-v="favoravel">Parecer favorável</button><button class="btn sm" data-a="parecer" data-id="' + b.id + '" data-v="substitutivo">Substitutivo (texto mais brando)</button><button class="btn sm bad" data-a="parecer" data-id="' + b.id + '" data-v="contrario">Parecer contrário</button></div>';
      h += '</div>';
    }
    if (PG.tram.podeArticular(G, G.jogador, c, b)) {
      var ct = PG.tram.contagem(G, c, b), pct = U.clamp(ct.sim / ct.total * 100, 0, 100), alvo = ct.precisa / ct.total * 100;
      h += '<details class="painel"' + (UI.painelAberto === b.id ? ' open' : '') + '><summary>Painel de votos · ' + (ct.chance > 0.75 ? 'aprovação provável' : ct.chance > 0.45 ? 'votação apertada' : 'derrota provável') + ' (' + Math.round(ct.chance * 100) + '%)</summary>' +
        '<div class="placar-est"><div class="pe-bar"><span class="pe-faixa" style="left:' + U.clamp((ct.sim - ct.margem) / ct.total * 100, 0, 100) + '%;width:' + (ct.margem * 2 / ct.total * 100) + '%"></span><i style="width:' + pct + '%"></i><b style="left:' + alvo + '%"></b></div><span class="small">Estimativa no(a) ' + esc(ct.casaNome) + ': entre <b class="num">' + Math.max(0, ct.sim - ct.margem) + ' e ' + Math.min(ct.total, ct.sim + ct.margem) + '</b> votos a favor · precisa de <b class="num">' + ct.precisa + '</b>' + (ct.tipo !== 'simples' ? ' (' + ct.tipo + ')' : '') + (ct.traira ? ' · <span class="down">risco de traição: até ' + ct.traira + ' votos</span>' : '') + '</span></div>' +
        '<div class="pe-part">' + ct.partidos.map(function (x) { return '<span title="' + esc(x.sigla) + ': ' + x.sim + ' de ' + x.n + '"><i style="background:' + x.cor + ';opacity:' + (0.25 + x.prob * 0.75).toFixed(2) + '"></i>' + esc(x.sigla) + ' <b class="num">' + x.sim + '/' + x.n + '</b></span>'; }).join('') + '</div>' +
        (ct.indecisos.length ? '<div class="small"><b>Indecisos que valem conversa:</b> ' + ct.indecisos.map(function (n) { return '<button class="link" data-a="negociar" data-v="' + n.id + '">' + esc(n.nome) + '</button> <span class="muted">(' + esc(PG.bast.sigla(c, n.partido)) + ', ' + n.influencia + ' votos)</span>'; }).join(' · ') + '</div>' : '') +
        '<div class="taticas">' + PG.tram.taticas(G, c, b).map(function (t) { return '<button class="tat" data-a="tatica" data-id="' + b.id + '" data-v="' + t.id + '"' + (t.ok ? '' : ' disabled') + '><b>' + esc(t.nome) + (t.custo ? ' <span class="pill">' + t.custo + ' capital</span>' : '') + '</b><span class="tiny muted">' + esc(t.desc) + '</span></button>'; }).join('') + '</div>' +
        (b.jabuti ? '<p class="tiny muted">Jabuti pendurado no texto: "' + esc(b.jabuti.nome) + '".</p>' : '') + '</details>';
    }
    return h;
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
    var cps = (c.cpis || []);
    if (cps.length) h += '<section class="card"><h3>Comissões de inquérito</h3>' + cps.map(function (x) { return '<div class="dever ' + (x.aberta && !x.fim ? 'pend' : x.fim ? 'ok' : '') + '"><b>' + (x.fim ? 'encerrada' : x.aberta ? 'funcionando' : x.assin + '/' + x.nec) + '</b><span class="small"><b>' + esc(x.nome) + '</b> · sobre ' + esc(x.sobre) + ' · aberta por ' + esc(x.autor === 'jogador' ? 'você' : x.autor) + (x.blindada ? ' · esvaziada pelo governo' : '') + (x.fim ? ' · ' + esc(x.resultado || '') : x.aberta ? ' · ' + x.sessoes + ' sessões, até ' + U.data(x.ate) : '') + '</span></div>'; }).join('') + '</section>';
    if (K.tier(G, p) >= 2 || abaLiberada(G, 'mundo')) h += tribunalHTML(G, c);
    h += '<section class="card"><h3>Leis em vigor que o jogo acompanha</h3><div class="row">' + Object.keys(c.leis).map(function (id) { var pol = PG.eco.POL[id]; return pol ? '<span class="pill' + (c.leis[id].provisorio ? ' warn' : '') + '" title="' + esc(pol.exemplo) + '">' + esc(pol.nome) + (c.leis[id].provisorio ? ' (provisória)' : '') + '</span>' : ''; }).join('') + '</div></section>';
    return h;
  }

  // ----- Economia -----
  function mercadoHTML(G, c) {
    var m = c.mkt, inf = PG.sis.infoMercado(c); if (!m || !inf) return '';
    function card(l, v, d, hist, txt, bomSobe) { var cls = Math.abs(d) < 0.05 ? 'muted' : (d > 0) === bomSobe ? 'up' : 'down'; return '<div class="mk"><span class="eyebrow">' + esc(l) + '</span><b class="num">' + v + '</b><small class="' + cls + '">' + txt + '</small>' + sparkline(hist) + '</div>'; }
    var fxBomSobe = !!inf.dxy;
    return '<section class="card"><div class="row between"><h3>Mercado agora</h3><span class="small muted">Reage na hora a falas, nomeações e boatos. A economia real responde meses depois.</span></div><div class="mercado">' +
      card('Câmbio · ' + inf.moeda, U.fmt(m.fx, m.fx < 10 ? 2 : 0), m.var.fx, m.hist.fx, U.sinal(m.var.fx, 1) + '% no mês', fxBomSobe) +
      card(inf.indice, U.fmt(m.bolsa, 0), m.var.bolsa, m.hist.bolsa, U.sinal(m.var.bolsa, 1) + '% no mês', true) +
      card(inf.riscoNome, U.fmt(m.risco, 0) + ' pb', m.var.risco, m.hist.risco, U.sinal(m.var.risco, 0) + ' pb no mês', false) + '</div>' +
      '<p class="small muted">Lá fora: petróleo <b class="num">US$ ' + Math.round(G.global.petroleo || 75) + '</b> · commodities <b class="num">' + Math.round(G.global.commod || 100) + '</b> pts' + (G.global.criseEuro ? ' · <b class="down">crise do euro em curso</b>' : '') + (c.fmiAte > G.t ? ' · <b class="down">sob programa do FMI</b>' : '') + '</p>' +
      (function () { if (c.id !== G.jogador.pais) return ''; var pv = PG.equipe.previsao(G, c); return '<p class="small">Inflação em 12 meses, segundo ' + (pv.nivel ? 'seu conselheiro econômico' : 'o consenso do mercado (sem conselheiro, a faixa é larga)') + ': <b class="num">' + U.fmt(Math.max(-2, pv.centro - pv.faixa), 1) + '% a ' + U.fmt(pv.centro + pv.faixa, 1) + '%</b></p>'; })() +
      (m.motivos.length ? '<div class="small"><span class="eyebrow">O que mexeu no mercado</span>' + m.motivos.slice(0, 4).map(function (x) { return '<div><span class="' + (x.x > 0 ? 'up' : 'down') + '">' + (x.x > 0 ? '▲' : '▼') + '</span> ' + U.data(x.t) + ' · ' + esc(x.txt) + '</div>'; }).join('') + '</div>' : '') + '</section>';
  }
  function termometroHTML(G, c) {
    if (!c.blocos) return '';
    var p = G.jogador, meu = c.id === p.pais;
    return '<section class="card"><div class="row between"><h3>Termômetro social</h3><span class="small muted">Apoio ao governo, quanto cada grupo está mobilizado e radicalizado' + (meu ? ', e o que pensam de você' : '') + '.</span></div><div class="scroll-x"><table class="t termo"><tr><th>Grupo</th><th class="n">Apoio ao governo</th><th class="n">Mobilização</th><th class="n">Radicalização</th>' + (meu ? '<th class="n">Com você</th>' : '') + '</tr>' +
      PG.GRUPOS.map(function (g) { var b = c.blocos[g.id], ap = c.humor[g.id] != null ? c.humor[g.id] : 50, vc = p.grupos[g.id] || 0;
        function barra(v, ruim) { return '<span class="mini"><i style="width:' + Math.round(v) + '%" class="' + (ruim ? 'r' : '') + '"></i></span>' + Math.round(v); }
        return '<tr><td>' + esc(g.nome) + (ap < 32 && b.mob > 58 && b.rad > 38 ? ' <span class="pill bad">risco de protesto</span>' : '') + '</td><td class="n">' + barra(ap, ap < 35) + '</td><td class="n">' + barra(b.mob, b.mob > 65) + '</td><td class="n">' + barra(b.rad, b.rad > 45) + '</td>' + (meu ? '<td class="n ' + (vc > 10 ? 'up' : vc < -10 ? 'down' : '') + '">' + U.sinal(vc, 0) + '</td>' : '') + '</tr>'; }).join('') + '</table></div></section>';
  }

  function abaEconomia(G) {
    var p = G.jogador, id = UI.ecoPais || p.pais, c = PG.mundo.pais(G, id), E = c.eco, P = c.par, d = c.def;
    var h = '';
    h += mercadoHTML(G, c) + termometroHTML(G, c);
    h += '<div class="row between"><h2>' + d.bandeira + ' Economia de ' + esc(d.nome) + '</h2><select id="eco-pais" aria-label="País">' + PG.mundo.todos(G).map(function (x) { return '<option value="' + x.id + '"' + (x.id === id ? ' selected' : '') + '>' + x.def.bandeira + ' ' + esc(x.def.nome) + '</option>'; }).join('') + '</select></div>';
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
        return '<tr' + (x.id === p.pais ? ' class="me"' : '') + '><td>' + x.def.bandeira + ' ' + (PG.PERFIS[x.id] ? '<button class="link" data-a="dossie" data-v="' + x.id + '">' + esc(x.def.nome) + '</button>' : esc(x.def.nome)) + '</td><td>' + gov + '</td><td class="small">' + esc(chefe) + '</td><td class="n">' + Math.round(x.aprov) + '%</td><td class="n">' + U.fmt(x.eco.cres, 1) + '%</td><td class="n">' + U.fmt(x.eco.inf, 1) + '%</td><td class="n ' + (rel > 30 ? 'up' : rel < 0 ? 'down' : '') + '">' + rel + '</td></tr>';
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
    h += equipeHTML(G) + vidaHTML(G);
    var prs = (p.promessasPub || []).slice().reverse();
    h += '<section class="card"><div class="row between"><h3>Suas promessas públicas</h3><span class="pill ' + ((p.cred || 60) < 40 ? 'bad' : (p.cred || 60) > 70 ? 'good' : '') + '">credibilidade ' + Math.round(p.cred != null ? p.cred : 60) + '</span></div>' + (prs.length ? prs.map(function (x) { var pr = U.byId(PG.sis.PROMESSAS, x.id); return '<div class="dever ' + (x.estado === 'quebrada' ? 'pend' : x.cumpridaUma ? 'ok' : '') + '"><b>' + (x.estado === 'quebrada' ? 'quebrada' : x.cumpridaUma ? 'cumprida' : 'em pé') + '</b><span class="small">“' + esc(pr ? pr.txt : x.id) + '” — ' + U.data(x.t) + (x.estado === 'quebrada' ? ', quebrada em ' + U.data(x.quebradaEm) : '') + '</span></div>'; }).join('') : '<p class="empty">Nenhuma promessa pública ainda. Prometer rende apoio, mas fica registrado.</p>') + '</section>';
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
  // ================= Dossiê dos países =================
  function nomePaisId(id) { var d = PG.PAISES.filter(function (x) { return x.id === id; })[0] || PG.PAISES_FUNDO.filter(function (x) { return x.id === id; })[0]; return d ? d.bandeira + ' ' + d.nome : id; }
  function dossieSel(G, id) {
    var ids = Object.keys(PG.PERFIS);
    return '<div class="sec-head"><div><span class="eyebrow">Dossiê</span><h2>' + esc(nomePaisId(id)) + '</h2></div><select id="dossie-pais" class="sel-compacto" aria-label="País">' + ids.map(function (k) { return '<option value="' + k + '"' + (k === id ? ' selected' : '') + '>' + esc(nomePaisId(k)) + '</option>'; }).join('') + '</select></div>' + dossieHTML(G, id);
  }
  function dossieHTML(G, id) {
    var P = PG.PERFIS[id];
    if (!P) return '<section class="card vazio"><p class="empty">Ainda não há dossiê deste país.</p></section>';
    function pares(L) { return '<dl class="pares">' + L.map(function (x) { return '<dt>' + esc(x[0]) + '</dt><dd>' + esc(x[1]) + '</dd>'; }).join('') + '</dl>'; }
    var h = '';
    if (P.resumo) h += '<p class="dossie-lead">' + esc(P.resumo) + '</p>';
    if (P.numeros) h += '<div class="numeros">' + P.numeros.map(function (x) { return '<div><span class="eyebrow">' + esc(x[0]) + '</span><b>' + esc(x[1]) + '</b></div>'; }).join('') + '</div>';
    var c = G && PG.mundo.pais(G, id);
    if (c && c.eco) h += '<p class="small muted">No jogo, agora: crescimento ' + U.fmt(c.eco.cres, 1) + '% · inflação ' + U.fmt(c.eco.inf, 1) + '% · desemprego ' + U.fmt(c.eco.des, 1) + '% · dívida ' + U.fmt(c.eco.divida, 0) + '% do PIB · governo com ' + Math.round(c.aprov) + '% de aprovação.</p>';
    h += '<section class="card"><span class="eyebrow">Sistema de governo</span><h3>' + esc(P.sistema.tipo || 'Instituições') + '</h3><p>' + esc(P.sistema.texto) + '</p>' + (P.sistema.pecas ? pares(P.sistema.pecas) : '') + (P.sistema.regras ? '<span class="eyebrow">Regras que fazem diferença</span>' + pares(P.sistema.regras) : '') + '</section>';
    if (P.historia) h += '<section class="card"><span class="eyebrow">História</span><ol class="linha-tempo">' + P.historia.map(function (x) { return '<li><b>' + esc(x[0]) + '</b><span>' + esc(x[1]) + '</span></li>'; }).join('') + '</ol></section>';
    h += '<div class="grid g2"><section class="card"><span class="eyebrow">Economia</span><p>' + esc(P.economia.texto) + '</p>' + (P.economia.pontos ? pares(P.economia.pontos) : '') + '</section>';
    if (P.sociedade) h += '<section class="card"><span class="eyebrow">Sociedade</span><p>' + esc(P.sociedade.texto) + '</p>' + pares(P.sociedade.pontos) + '</section>';
    h += '</div><div class="grid g2"><section class="card"><span class="eyebrow">Política</span><p>' + esc(P.politica.texto) + '</p>' + (P.politica.forcas ? pares(P.politica.forcas) : '') + '</section>';
    if (P.ideologias) h += '<section class="card"><span class="eyebrow">Tradições ideológicas</span>' + pares(P.ideologias) + '</section>';
    h += '</div>';
    if (P.polemicas) h += '<section class="card"><span class="eyebrow">Polêmicas do momento</span><div class="polemicas">' + P.polemicas.map(function (x) { return '<div><b>' + esc(x[0]) + '</b><span class="small">' + esc(x[1]) + '</span></div>'; }).join('') + '</div><p class="tiny muted">Situação de referência em 2025. Muitos desses temas aparecem como acontecimentos no jogo.</p></section>';
    return h;
  }

  function abaEnciclopedia() {
    var a = UI.encArea, h = '<div class="chips">' + [['paises', 'Países'], ['ideologias', 'Ideologias'], ['conceitos', 'Conceitos e regras'], ['politicas', 'Políticas públicas'], ['locais', 'Projetos locais'], ['ue', 'Legislação da UE']].map(function (x) { return '<button class="btn sm' + (a === x[0] ? ' primary' : '') + '" data-a="enc" data-v="' + x[0] + '">' + x[1] + '</button>'; }).join('') + '</div>';
    if (a === 'paises') h += dossieSel(PG.G, UI.dossie || (PG.G ? PG.G.jogador.pais : 'pt'));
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
    if (m.tipo === 'apuracao') return modalApuracao(G, m);
    if (m.tipo === 'mais') return modalMais(G);
    if (m.tipo === 'materia') return modalMateria(G, m);
    if (m.tipo === 'anual') return modalAnual(G, m);
    if (m.tipo === 'veredito') { var V = PG.geo.veredito(G); return modalBase('Veredito da História', esc(G.jogador.nome) + ' · visto de ' + V.ano, '<div class="veredito"><span class="eyebrow">Classificação</span><div class="cls">' + esc(V.cls) + '</div><p>' + esc(V.desc) + '</p>' +
      '<div class="num-grid"><div><span class="eyebrow">Popularidade média</span><b>' + V.popMed + '</b></div><div><span class="eyebrow">Credibilidade</span><b>' + V.cred + '</b></div><div><span class="eyebrow">Economia ao sair</span><b>' + V.ecoNota + '/100</b></div><div><span class="eyebrow">PIB em 20 anos</span><b>' + U.sinal(V.pib20, 0) + '%</b></div><div><span class="eyebrow">Dívida em ' + V.ano + '</span><b>' + V.div20 + '% PIB</b></div></div>' +
      (V.leis.length ? '<span class="eyebrow">Suas leis, ' + (V.ano) + '</span><ul>' + V.leis.map(function (l) { return '<li>' + esc(l.nome) + ' (' + l.ano + '): ' + (l.dura >= 20 ? '<b class="up">ainda em vigor</b>' : '<span class="down">revogada após ' + l.dura + ' anos</span>') + '</li>'; }).join('') + '</ul>' : '<p class="small muted">Nenhuma lei nacional com o seu nome.</p>') +
      '<span class="eyebrow" style="display:block;margin-top:12px">Obituário</span><p class="obit">' + esc(V.obit) + '</p></div>'); }
    if (m.tipo === 'dossie') return '<div class="modal-bg" data-a="fechar-fundo"><div class="modal largo" role="dialog" aria-modal="true" aria-label="Dossiê"><div class="modal-h"><span class="eyebrow">Enciclopédia</span><button class="btn sm ghost" data-a="fechar">Fechar</button></div><div class="modal-b">' + dossieSel(G, m.id) + '</div></div></div>';
    if (m.tipo === 'ficha') return modalBase('Sua ficha', '', '<div class="ficha-modal">' + ficha(G) + '</div>', '<button class="btn" data-a="salvar">Salvar</button><button class="btn" data-a="exportar">Exportar</button><button class="btn ghost" data-a="tema">Tema</button>');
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
      case 'movimento': corpo = PG.civil.movimentos(c).map(function (m) { var g = U.byId(PG.GRUPOS, m.grupo), rel = p.grupos[m.grupo] || 0; return op(m.nome, esc(m.nome), 'Representa: ' + esc(g.nome.toLowerCase()) + ' · relação atual ' + U.sinal(rel, 0)); }).join(''); break;
      case 'tema_cpi': corpo = PG.crise.TEMAS_CPI.map(function (t) { return op(t.id, 'Sobre ' + esc(t.nome), 'Precisa de ' + Math.ceil(c.def.camara.total / 3) + ' assinaturas. Governo com ' + Math.round(c.aprov) + '% de aprovação: ' + (c.aprov < 40 ? 'boas chances' : 'difícil') + '.', (c.cpis || []).some(function (x) { return x.tema === t.id && !x.fim; })); }).join(''); break;
      case 'npc_alvo': corpo = (c.politicos || []).filter(function (n) { return n.partido !== p.partido || n.rel < 0; }).sort(function (a, b) { return b.influencia - a.influencia; }).slice(0, 18).map(function (n) { return op(n.id, esc(n.nome) + ' (' + esc(PG.bast.sigla(c, n.partido)) + ')', esc(n.cargo) + ' · relação ' + Math.round(n.rel) + (p.dossies && p.dossies[n.id] ? ' · já tem dossiê' : ''), !!(p.dossies && p.dossies[n.id])); }).join(''); break;
      case 'npc_dossie': corpo = Object.keys(p.dossies || {}).map(function (id) { var n = U.byId(c.politicos, id), d = p.dossies[id]; return n ? op(id, esc(n.nome), 'Material: ' + esc(d.podre) + '.') : ''; }).join(''); break;
      case 'ideo_partido': corpo = PG.IDEOLOGIAS.filter(function (x) { return x.jogavel && x.pos; }).sort(function (a, b) { return PG.eleicoes.dist(a.pos, p.pos) - PG.eleicoes.dist(b.pos, p.pos); }).slice(0, 6).map(function (x) { return op(x.id, x.nome, (x.resumo || '').slice(0, 110) + '…'); }).join('') + '<p class="tiny muted">Cláusula de barreira: ' + (PG.partido.BARREIRA[c.id] ? PG.partido.BARREIRA[c.id] + '% dos votos na eleição legislativa.' : 'não há no sistema deste país, mas o voto distrital esmaga partidos pequenos.') + '</p>'; break;
      case 'vazamento': corpo = Object.keys(p.dossies || {}).map(function (id) { var n = U.byId(c.politicos, id), d = p.dossies[id]; if (!n) return ''; return '<span class="eyebrow">' + esc(n.nome) + ': ' + esc(d.podre) + '</span>' + [['tabloide', 'Para um tabloide', 'Explode na opinião pública e derruba a influência dele(a).'], ['economico', 'Para um jornal econômico', 'Mexe com o mercado e pressiona o governo, se ele(a) for da base.'], ['referencia', 'Para um jornal de referência', 'Pode virar investigação do Ministério Público.'], ['tv', 'Para o telejornal da noite', 'Na véspera de votação, derruba votos da bancada dele(a).'], ['redes', 'Soltar nas redes por perfis anônimos', 'Difícil de rastrear; pode ser desacreditado como fake.']].map(function (x) { return op({ npc: id, veiculo: x[0] }, x[1], x[2]); }).join(''); }).join(''); break;
      case 'politica_balao': corpo = '<p class="small muted">Escolha a medida que você quer testar. Ninguém vai saber que a ideia é sua; você vê a reação antes de propor.</p>' + PG.POLITICAS.map(function (x) { var rev = !!c.leis[x.id]; return op(x.id, (rev ? 'Revogar: ' : '') + esc(x.nome), esc(PG.AREAS[x.area] || x.area)); }).join(''); break;
      case 'lei_vigente': {
        var aprov = c.projetos.filter(function (b) { return b.estado === 'aprovada' && G.t - (b.fim || b.desde) <= 36; });
        corpo = aprov.length ? aprov.map(function (b) { var al = PG.leg.alinhamento(PG.leg.polDe(b).pos, p.pos, b.revogar); var naPauta = c.corte && c.corte.pauta.some(function (x) { return x.pol === b.pol; }); return op(b.pol, esc(PG.leg.nomeProjeto(b)), 'Aprovada em ' + U.data(b.fim || b.desde) + ' · ' + (al < -0.2 ? 'contra suas ideias' : al > 0.2 ? 'você apoia' : 'neutra para você') + (naPauta ? ' · já está na corte' : ''), naPauta); }).join('') : '<p class="empty">Nenhuma lei aprovada nos últimos três anos.</p>'; break; }
      case 'promessa': {
        var vivas = (p.promessasPub || []).filter(function (x) { return x.estado === 'viva'; }).map(function (x) { return x.id; });
        corpo = '<p class="small muted">A promessa rende apoio agora. Votar ou propor o contrário depois vira notícia, derruba sua credibilidade (hoje ' + Math.round(p.cred != null ? p.cred : 60) + ') e afasta os grupos que acreditaram.</p>' + PG.sis.PROMESSAS.map(function (x) { var gr = Object.keys(x.gr).map(function (g) { var gg = U.byId(PG.GRUPOS, g); return (x.gr[g] > 0 ? '+' : '−') + ' ' + gg.nome.toLowerCase(); }).join(', '); return op(x.id, '“' + esc(x.txt) + '”', esc(gr), vivas.indexOf(x.id) >= 0); }).join(''); break; }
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
    // dossiês e balões de ensaio
    var dos = Object.keys(p.dossies || {});
    if (dos.length || (p.baloes || []).length) h += '<section class="card"><h3>Seu arquivo</h3>' + (dos.length ? '<div class="stack">' + dos.map(function (id) { var n = U.byId(c.politicos, id), d = p.dossies[id]; return n ? '<div class="small">📁 <b>' + esc(n.nome) + '</b>: ' + esc(d.podre) + ' <span class="muted">(levantado em ' + U.data(d.t) + ')</span></div>' : ''; }).join('') + '<p class="tiny muted">Use pelas ações de Bastidores no Gabinete: pressionar ou vazar.</p></div>' : '') +
      ((p.baloes || []).length ? '<span class="eyebrow">Balões de ensaio</span>' + p.baloes.map(function (b) { var pol = PG.eco.POL[b.pol]; return '<div class="small">🎈 ' + (b.rev ? 'Revogar ' : '') + esc(pol ? pol.nome : b.pol) + ': <b>' + b.ap + '% a favor</b> · ' + b.reac.map(function (r) { return esc(r[0]) + ' ' + (r[1] > 0 ? '+' : '') + r[1]; }).join(', ') + ' · mercado ' + (b.merc > 2 ? 'animado' : b.merc < -2 ? 'nervoso' : 'indiferente') + ' (' + U.data(b.t) + ')</div>'; }).join('') : '') + '</section>';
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


  // ================= Mesa do mês: briefing → agenda → arena → fechamento =================
  var PAPEIS_FASE = {
    baixo: { nome: 'Baixo clero', foco: 'Sobreviver, ganhar nome e subir no partido.', acoes: ['propor', 'relatoria', 'discurso', 'redes', 'base', 'prometer', 'articular', 'emenda_local'], mec: 'Relatorias, discursos para viralizar, emendas para sua região, disputa pelo fundo partidário.' },
    oposicao: { nome: 'Oposição e liderança', foco: 'Desgastar o governo e controlar votos.', acoes: ['obstruir', 'adi', 'cpi', 'convocar', 'impeachment_pedido', 'mocao_censura', 'bastidores', 'propor'], mec: 'Obstrução, ações no tribunal, CPIs, convocação de ministros, negociar o voto do bloco.' },
    base: { nome: 'Base do governo', foco: 'Entregar votos ao governo em troca de espaço.', acoes: ['relatoria', 'bastidores', 'pleitear', 'propor', 'emenda_local', 'discurso'], mec: 'Relatorias dos projetos do governo, cargos, emendas e a disputa por ministérios.' },
    ministro: { nome: 'Ministro(a)', foco: 'Entregar resultados sem ofuscar o chefe.', acoes: ['propor_area', 'decreto_area', 'entrevista_m', 'verba', 'bastidores'], mec: 'Orçamento da pasta, disputa por verba com a Fazenda, cuidado com a fritura na imprensa.' },
    chefe: { nome: 'Chefe de governo', foco: 'Governabilidade e legado.', acoes: ['propor_gov', 'mp', 'decreto', 'orcamento', 'ministerio', 'pronunciamento', 'bastidores', 'pressionar_bc'], mec: 'Coalizão, decretos e MPs, orçamento, indicações para tribunais e Banco Central, crises nacionais e diplomacia.' },
    intl: { nome: 'Poder internacional', foco: 'Poder indireto e pressão multilateral.', acoes: [], mec: 'Diretivas que obrigam países a mudar leis, pacotes do FMI, sanções, mediação de conflitos.' }
  };
  function faseCarreira(G) {
    var p = G.jogador, c = G.paises[p.pais], t = K.tipos(p);
    if (K.ehChefeGoverno(p, c)) return 'chefe';
    if (t.indexOf('ministro') >= 0 || t.indexOf('min_junior') >= 0) return 'ministro';
    if (t.some(function (x) { return x === 'org' || (x.indexOf('eu_') === 0 && x !== 'eu_mep'); })) return 'intl';
    var gov = c.gov.coal.indexOf(p.partido) >= 0;
    if (K.nivelMax(p) >= 3 || p.lider) return gov ? 'base' : 'oposicao';
    return 'baixo';
  }
  function alertas(G) {
    var p = G.jogador, c = G.paises[p.pais], L = [], casa = K.casaDoJogador(p);
    // votações do mês
    if (casa) c.projetos.forEach(function (b) {
      if (b.estado !== 'tramitando' || b.proxVotacao !== G.t || casaBill(c, b) !== casa || b.votoJogador[b.etapa]) return;
      var risco = (p.promessasPub || []).filter(function (x) { return x.estado === 'viva'; }).map(function (x) { return U.byId(PG.sis.PROMESSAS, x.id); }).filter(function (pr) { return pr && (pr.quebra.indexOf(b.pol) >= 0 || (pr.exige && pr.cumpre.indexOf(b.pol) >= 0)); })[0];
      L.push({ n: risco ? 3 : 2, txt: 'Votação de "' + PG.leg.nomeProjeto(b) + '" este mês.' + (risco ? ' Cuidado: o voto pode quebrar sua promessa "' + risco.txt + '".' : ''), ir: 'plenario' });
    });
    c.projetos.forEach(function (b) { if (b.estado === 'tramitando' && b.com && b.com.relator === 'jogador' && !b.com.parecer) L.push({ n: 3, txt: 'Você é relator(a) de "' + PG.leg.nomeProjeto(b) + '": parecer até ' + U.dataLonga(b.com.ate) + '.', ir: 'plenario' }); });
    c.projetos.forEach(function (b) { if (b.estado === 'tramitando' && PG.tram.podeArticular(G, p, c, b) && b.proxVotacao <= G.t + 1) { var ct = PG.tram.contagem(G, c, b); if (ct.chance < 0.5) L.push({ n: 3, txt: 'Seu articulador avisa: "' + PG.leg.nomeProjeto(b) + '" tende a perder (' + Math.round(ct.chance * 100) + '% de chance). Abra o painel de votos.', ir: 'plenario' }); } });
    if (c.projetos.some(function (b) { return b.estado === 'sancao'; }) && K.sanciona(p, c)) L.push({ n: 3, txt: 'Há projetos esperando sua sanção ou veto.', ir: 'plenario' });
    if (c.corte && c.corte.indicacao) L.push({ n: 3, txt: 'Vaga no(a) ' + c.def.corte + ' esperando sua indicação.', ir: 'plenario' });
    if (c.corte) c.corte.pauta.forEach(function (a) { var b = c.projetos.filter(function (x) { return x.pol === a.pol && x.autor.tipo === 'jogador'; })[0]; if (b) L.push({ n: 2, txt: 'Sua lei "' + a.nome + '" está sendo questionada no(a) ' + c.def.corte + (a.liminar ? ' e foi suspensa por liminar' : '') + '.', ir: 'plenario' }); });
    (G.decisoes || []).filter(function (d) { return !d.feita; }).forEach(function (d) { L.push({ n: 3, txt: 'Decisão pendente: ' + d.titulo + '.' }); });
    (c.greves || []).filter(function (x) { return !x.fim; }).forEach(function (x) { L.push({ n: 2, txt: x.nome + ' em curso (desde ' + U.data(x.desde) + ').' }); });
    (c.cpis || []).filter(function (x) { return !x.fim; }).forEach(function (x) { L.push({ n: x.aberta ? 2 : 1, txt: x.aberta ? x.nome + ' em funcionamento: ' + x.sessoes + ' sessão(ões) até agora.' : 'Coleta de assinaturas para ' + x.nome + ': ' + x.assin + ' de ' + x.nec + '.', ir: 'plenario' }); });
    var nRec = (G.recados || []).filter(function (r) { return !r.resolvido; }).length;
    if (nRec) L.push({ n: 1, txt: nRec + ' recado(s) esperando resposta nos bastidores.', ir: 'bastidores' });
    if (c.blocos) PG.GRUPOS.forEach(function (g) { var b = c.blocos[g.id], ap = c.humor[g.id]; if (ap < 32 && b.mob > 58 && b.rad > 38) L.push({ n: 2, txt: g.nome + ': clima de protesto (apoio ' + Math.round(ap) + ', mobilização ' + Math.round(b.mob) + ').', ir: 'economia' }); });
    if (c.mkt && c.mkt.risco > c.mkt.risco0 * 1.6 + 30) L.push({ n: 2, txt: 'Estresse no mercado: risco-país em ' + Math.round(c.mkt.risco) + ' pontos.', ir: 'economia' });
    if (p.investigacao) L.push({ n: 3, txt: 'Investigação "' + p.investigacao.nome + '" na fase de ' + p.investigacao.fase + '.', ir: 'bastidores' });
    if ((p.capital || 0) < 10) L.push({ n: 1, txt: 'Capital político baixo: vitórias, prestígio e promessas cumpridas o recompõem.' });
    if ((p.cred != null ? p.cred : 60) < 35) L.push({ n: 2, txt: 'Sua credibilidade está baixa: negociações ficam mais caras e eleitores desconfiam.' });
    var corr = PG.corrida.lista(G).filter(function (r) { return r.jog && !r.encerrada; })[0];
    if (corr) L.push({ n: 2, txt: 'Campanha: ' + corr.titulo + ' em ' + U.dataLonga(corr.turno === 2 ? corr.t2 : corr.t) + '.', ir: 'eleicoes' });
    return L.sort(function (a, b) { return b.n - a.n; });
  }
  function mesaHTML(G) {
    var p = G.jogador, c = G.paises[p.pais], f = PAPEIS_FASE[faseCarreira(G)], A = alertas(G);
    var capas = (G.jornal || []).filter(function (x) { return x.pais === p.pais && x.t >= G.t - 1; });
    var vist = {}, vm = {}; capas = capas.filter(function (x) { if (vist[x.jornal] || vm[x.manchete]) return false; vist[x.jornal] = 1; vm[x.manchete] = 1; return true; }).slice(0, 3);
    var m = c.mkt, inf = PG.sis.infoMercado(c);
    var h = '<section class="mesa"><div class="mesa-h"><div><span class="eyebrow ouro">Mesa de ' + U.MESES_LONGOS[U.mes(G.t)] + ' · ' + esc(f.nome) + '</span><h2>' + esc(f.foco) + '</h2></div>' +
      '<ol class="fases"><li class="on">Briefing</li><li class="' + (p.pa < p.paMax ? 'on' : '') + '">Agenda ' + p.pa + '/' + p.paMax + '</li><li>Arena</li><li>Fechamento</li></ol></div>';
    h += '<div class="mesa-grid"><div class="mesa-col"><span class="eyebrow">Capas do mês</span>' + (capas.length ? capas.map(function (x) { return '<button class="capa-mini" data-a="lerMateria" data-v="' + x.id + '"><b>' + esc(x.jornal) + '</b><span>' + esc(x.manchete) + '</span></button>'; }).join('') : '<p class="small muted">Nada relevante nos jornais.</p>') +
      (m && inf ? '<div class="mkt-mini"><span>' + esc(inf.indice) + ' <b class="' + (m.var.bolsa >= 0 ? 'up' : 'down') + '">' + U.sinal(m.var.bolsa, 1) + '%</b></span><span>Câmbio <b>' + U.fmt(m.fx, m.fx < 10 ? 2 : 0) + '</b></span><span>Risco <b>' + Math.round(m.risco) + '</b></span><span>Governo <b>' + Math.round(c.aprov) + '%</b></span></div>' : '') + '</div>';
    var vir = G.virais || [];
    if (vir.length) h += '<div class="mesa-col redes"><span class="eyebrow">Pulso das redes · peso ' + vir[0].peso + '%</span>' + vir.map(function (x) { return '<div class="viral ' + (x.sent > 0 ? 'pos' : 'neg') + '"><b>' + (x.sent > 0 ? '▲' : '▼') + ' ' + x.alcance + ' mi</b><span>' + esc(x.txt) + '</span></div>'; }).join('') + '</div>';
    h += '<div class="mesa-col"><span class="eyebrow">Seus assessores avisam</span>' + (A.length ? '<ul class="alertas">' + A.slice(0, 6).map(function (a) { return '<li class="n' + a.n + '">' + esc(a.txt) + (a.ir ? ' <button class="link" data-a="aba" data-v="' + a.ir + '">ver</button>' : '') + '</li>'; }).join('') + '</ul>' : '<p class="small muted">Mês calmo. Bom momento para tomar a iniciativa.</p>') + '</div></div>';
    h += '<p class="tiny muted">O que muda neste cargo: ' + esc(f.mec) + '</p>';
    var dc = PG.meta.dica(G); if (dc) h += '<div class="dica"><b>Dica do seu chefe de gabinete</b><span>' + esc(dc) + '</span><button class="link" data-a="semDicas">não mostrar mais dicas</button></div>';
    h += '</section>';
    return h;
  }
  // telas que o cargo ainda não destrava
  function abaLiberada(G, id) {
    var p = G.jogador, c = G.paises[p.pais];
    if (UI.verTudo || (function () { try { return localStorage.getItem('pg_ver_tudo') === '1'; } catch (e) { return false; } })()) return true;
    var t = K.tier(G, p);
    if (id === 'economia') return t >= 3;
    if (id === 'mundo') return t >= 4;
    if (id === 'plenario') return t >= 1;
    return true;
  }
  var MOTIVO_BLOQUEIO = { economia: 'Destrava no Tier 3 (ministro, governador ou prefeito): é quando o seu gabinete passa a acompanhar o painel econômico.', mundo: 'Destrava no Tier 4 (chefe de governo) ou em organismos internacionais: diplomacia é com quem governa.', plenario: 'Sem mandato, você não vota no Plenário. Volte a se eleger.' };
  var NAV_TIER = { 0: ['gabinete', 'bastidores', 'eleicoes', 'imprensa'], 1: ['gabinete', 'plenario', 'bastidores', 'imprensa'], 2: ['gabinete', 'plenario', 'bastidores', 'imprensa'], 3: ['gabinete', 'plenario', 'economia', 'imprensa'], 4: ['gabinete', 'plenario', 'economia', 'mundo'], 5: ['gabinete', 'mundo', 'bastidores', 'imprensa'] };
  var NOME_TIER = ['Tier 0 · fora do mandato', 'Tier 1 · baixo clero', 'Tier 2 · liderança', 'Tier 3 · executivo', 'Tier 4 · chefia de governo', 'Tier 5 · poder internacional'];
  function navMobile(G) {
    var p = G.jogador, t = K.tier(G, p), L = (NAV_TIER[t] || NAV_TIER[1]).slice();
    var campanha = p.candidatura && p.candidatura.t - G.t <= 8 || PG.corrida.lista(G).some(function (r) { return r.jog && !r.encerrada; });
    if (campanha && L.indexOf('eleicoes') < 0) L[L.length - 1] = 'eleicoes';
    if (L.indexOf(UI.aba) < 0 && UI.aba !== 'gabinete' && ['bastidores', 'imprensa', 'plenario', 'eleicoes'].indexOf(UI.aba) >= 0 && abaLiberada(G, UI.aba)) { /* a aba atual fica no Mais */ }
    return L;
  }

  // ================= Ícones (traço único, herdam a cor do texto) =================
  var ICONES = {
    gabinete: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 13h18"/>',
    plenario: '<path d="M3 21h18M5 21V10M9.5 21V10M14.5 21V10M19 21V10M2.5 10h19L12 3.5z"/>',
    bastidores: '<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6M16 4.6a3 3 0 0 1 0 6M21 20c0-2.6-1.6-4.8-4-5.6"/>',
    eleicoes: '<path d="M4 12h16v8H4zM8 12V4h8v8"/><path d="M10 8l1.5 1.5L14.5 6.5"/>',
    imprensa: '<path d="M4 5h13v14H6a2 2 0 0 1-2-2zM17 9h3v8a2 2 0 0 1-2 2"/><path d="M7 9h7M7 12h7M7 15h4"/>',
    economia: '<path d="M4 4v16h16"/><path d="M7.5 15l4-4 3 3 5-6"/>',
    mundo: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.7 3.8 5.7 3.8 9s-1.3 6.3-3.8 9c-2.5-2.7-3.8-5.7-3.8-9S9.5 5.7 12 3z"/>',
    carreira: '<path d="M4 20h16M6 20v-5h3v5M10.5 20v-9h3v9M15 20V6h3v14"/>',
    enciclopedia: '<path d="M5 4.5A1.5 1.5 0 0 1 6.5 3H19v15H6.5A1.5 1.5 0 0 0 5 19.5zM5 19.5A1.5 1.5 0 0 0 6.5 21H19"/><path d="M9 7h6"/>',
    ajustes: '<path d="M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1"/><circle cx="15" cy="6" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="18" r="2"/>',
    mais: '<circle cx="5" cy="12" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="19" cy="12" r="1.4"/>',
    seta: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    salvar: '<path d="M5 3h11l3 3v15H5z"/><path d="M8 3v5h7V3M8 21v-6h8v6"/>',
    exportar: '<path d="M12 3v12M7 8l5-5 5 5M5 15v5h14v-5"/>',
    tema: '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>',
    novo: '<path d="M4 12a8 8 0 1 0 2.3-5.6M4 4v4h4"/>',
    ia: '<path d="M12 3v3M12 18v3M3 12h3M18 12h3M6 6l2 2M16 16l2 2M6 18l2-2M16 8l2-2"/><circle cx="12" cy="12" r="3.5"/>'
  };
  function ico(n, cls) { return '<svg class="ico' + (cls ? ' ' + cls : '') + '" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' + (ICONES[n] || '') + '</svg>'; }
  function iniciais(nome) { var w = String(nome || '?').replace(/\(.*?\)/g, '').trim().split(/\s+/); return ((w[0] || '?')[0] + (w.length > 1 ? w[w.length - 1][0] : '')).toUpperCase(); }
  function avatar(nome, corP, cls) { return '<span class="av' + (cls ? ' ' + cls : '') + '" style="--c:' + (corP || 'var(--ink-3)') + '">' + esc(iniciais(nome)) + '</span>'; }
  var ROTULO = { gabinete: 'Gabinete', plenario: 'Plenário', bastidores: 'Bastidores', eleicoes: 'Eleições', imprensa: 'Imprensa', economia: 'Economia', mundo: 'Mundo', carreira: 'Carreira', enciclopedia: 'Enciclopédia', ajustes: 'Ajustes' };
  var NAV_MOBILE = ['gabinete', 'plenario', 'bastidores', 'eleicoes', 'imprensa'];

  function moeda(c) { return { real: 'R$', euro: '€', 'dólar': 'US$', libra: '£', peso: '$' }[c.def.moeda] || '$'; }
  function badges(G) {
    var nRec = (G.recados || []).filter(function (r) { return !r.resolvido; }).length;
    var nAc = (G.acontecimentos || []).filter(function (a) { return !a.resolvido; }).length + (G.cartaPendente ? 1 : 0);
    var corr = PG.corrida.lista(G).some(function (r) { return !r.encerrada && r.pais === G.jogador.pais; });
    return { gabinete: nAc, plenario: pendencias(G), bastidores: nRec, eleicoes: corr ? '•' : 0 };
  }
  function navBtn(id, b, cls) {
    var n = b[id];
    return '<button class="' + cls + '" data-a="aba" data-v="' + id + '" aria-current="' + (UI.aba === id ? 'page' : 'false') + '">' + ico(id) + '<span>' + ROTULO[id] + '</span>' + (n ? '<i class="badge">' + n + '</i>' : '') + '</button>';
  }

  function telaJogo() {
    var G = PG.G, p = G.jogador, c = G.paises[p.pais], pa = U.byId(c.partidos, p.partido), b = badges(G);
    if (!abaLiberada(G, UI.aba)) UI.aba = 'gabinete';
    var h = '<div class="app">';
    h += '<aside class="side"><div class="marca-mini">Mandato<span>' + c.def.bandeira + '</span></div>' + ficha(G) +
      '<nav class="nav-v" aria-label="Seções">' + ABAS.filter(function (a) { return abaLiberada(G, a[0]); }).map(function (a) { return navBtn(a[0], b, 'nav-i'); }).join('') + '</nav>' +
      '<div class="side-foot"><button class="btn sm" data-a="salvar">Salvar</button><button class="btn sm" data-a="exportar">Exportar</button><button class="btn sm ghost" data-a="tema">Tema</button><button class="btn sm ghost" data-a="novo">Novo jogo</button></div></aside>';
    h += '<div class="main"><header class="topbar">' +
      '<button class="quem" data-a="ficha" aria-label="Abrir sua ficha">' + avatar(p.nome, pa.cor) + '<span class="quem-t"><b>' + esc(p.nome) + '</b><span>' + esc(K.tituloAtual(p).split(' · ')[0]) + '</span></span></button>' +
      '<div class="quando"><span class="data">' + U.MESES_LONGOS[U.mes(G.t)] + ' <b>' + U.ano(G.t) + '</b></span><span class="onde">' + c.def.bandeira + ' ' + esc(c.def.nome) + '</span></div>' +
      '<span class="spacer"></span>' +
      '<span class="agenda-top" title="Pontos de agenda do mês"><span class="agenda-dots">' + Array.apply(null, Array(p.paMax)).map(function (_, i) { return '<i class="' + (i < p.pa ? 'on' : '') + '"></i>'; }).join('') + '</span><span class="agenda-txt">agenda</span></span>' +
      '<button class="btn sm ghost ia-top' + (PG.ia.pronto() ? ' on' : '') + '" data-a="ia" title="Configurar a IA">' + ico('ia') + '<span>' + (PG.ia.pronto() ? 'IA ligada' : 'IA desligada') + '</span></button>' +
      '<button class="btn primary encerrar" data-a="encerrar">Encerrar mês' + ico('seta') + '</button></header>';
    h += '<div class="mstats" aria-label="Seus números"><span class="chip-s data-chip"><small>' + c.def.bandeira + '</small><b>' + U.MESES[U.mes(G.t)] + ' ' + U.ano(G.t) + '</b></span>' + chipStat('Popularidade', p.pop, p.pop < 30 ? 'bad' : p.pop > 60 ? 'good' : '') + chipStat('Notoriedade', p.fama) + chipStat('Prestígio', p.prest) + chipStat('Reputação', p.rep, p.rep < 35 ? 'bad' : '') + chipStat('Capital', p.capital || 0, (p.capital || 0) < 15 ? 'bad' : '') + chipStat('Estresse', p.estresse || 0, (p.estresse || 0) > 70 ? 'bad' : '') + chipStat('Credibilidade', p.cred != null ? p.cred : 60, (p.cred || 60) < 40 ? 'bad' : '') + chipStat('Partido', p.partidoRel, p.partidoRel < 25 ? 'bad' : '') +
      '<span class="chip-s"><small>Fundos</small><b>' + moeda(c) + ' ' + U.fmt(p.fundos) + ' mil</b></span><span class="chip-s"><small>Agenda</small><b>' + p.pa + '/' + p.paMax + '</b></span></div>';
    h += '<main class="content aba-' + UI.aba + '">' + ({ gabinete: abaGabinete, plenario: abaPlenario, economia: abaEconomia, mundo: abaMundo, carreira: abaCarreira, noticias: abaImprensa, bastidores: abaBastidores, imprensa: abaImprensa, eleicoes: abaEleicoes, ajustes: abaAjustes, enciclopedia: abaEnciclopedia }[UI.aba] || abaGabinete)(G) + '</main>';
    h += '</div></div>';
    var navM = navMobile(G), outrasAtivas = navM.indexOf(UI.aba) < 0;
    h += '<nav class="bottomnav" aria-label="Seções">' + navM.map(function (id) { return navBtn(id, b, 'bn'); }).join('') +
      '<button class="bn" data-a="mais" aria-current="' + (outrasAtivas ? 'page' : 'false') + '">' + ico('mais') + '<span>' + (outrasAtivas ? ROTULO[UI.aba] || 'Mais' : 'Mais') + '</span></button></nav>';
    if (UI.modal) h += modalHTML(G);
    raiz.innerHTML = h;
    if (UI.modal && UI.modal.tipo === 'apuracao') apuracaoIniciar();
  }
  // "popularidade +3, notoriedade −2" → setas compactas; os números ficam no detalhe
  function impacto(txt) {
    if (!txt) return '';
    var partes = String(txt).split(/,\s*|\s·\s/).map(function (s) { var m = s.match(/^(.*?)\s([+−-]\d+[\d,.]*)(.*)$/); return m ? { n: m[1].trim(), v: parseFloat(m[2].replace('−', '-').replace(',', '.')), raw: s } : null; }).filter(Boolean);
    if (!partes.length) return '<p class="tiny muted">' + esc(txt) + '</p>';
    return '<details class="impacto"><summary>' + partes.slice(0, 6).map(function (x) { var n = Math.abs(x.v) >= 5 ? 2 : 1; return '<span class="imp ' + (x.v > 0 ? 'up' : 'down') + '">' + (x.v > 0 ? '▲' : '▼').repeat(n) + ' ' + esc(x.n.replace(/^relação com o /, '').slice(0, 22)) + '</span>'; }).join('') + '</summary><p class="tiny muted">' + esc(txt) + '</p></details>';
  }
  function chipStat(l, v, cls) { return '<span class="chip-s ' + (cls || '') + '"><small>' + l + '</small><b>' + Math.round(v) + '</b><i style="--v:' + U.clamp(v, 0, 100) + '%"></i></span>'; }

  function modalMais(G) {
    var navM = navMobile(G), outras = ['plenario', 'bastidores', 'eleicoes', 'imprensa', 'economia', 'mundo', 'carreira', 'enciclopedia', 'ajustes'].filter(function (id) { return navM.indexOf(id) < 0; });
    return '<div class="modal-bg sheet-bg" data-a="fechar-fundo"><div class="modal sheet" role="dialog" aria-modal="true" aria-label="Mais seções"><div class="sheet-grab"></div><span class="eyebrow">' + NOME_TIER[K.tier(G, G.jogador)] + '</span><div class="mais-grid">' +
      outras.map(function (id) { var ok = abaLiberada(G, id); return '<button class="mais-i' + (ok ? '' : ' trancada') + '" data-a="' + (ok ? 'aba' : 'bloqueada') + '" data-v="' + id + '" aria-current="' + (UI.aba === id ? 'page' : 'false') + '">' + ico(id) + '<span>' + ROTULO[id] + (ok ? '' : ' 🔒') + '</span></button>'; }).join('') +
      '<button class="mais-i" data-a="ia">' + ico('ia') + '<span>IA: ' + (PG.ia.pronto() ? 'ligada' : 'desligada') + '</span></button></div>' +
      '<div class="mais-acoes"><button class="btn" data-a="salvar">' + ico('salvar') + 'Salvar</button><button class="btn" data-a="exportar">' + ico('exportar') + 'Exportar</button><button class="btn" data-a="tema">' + ico('tema') + 'Tema</button><button class="btn ghost" data-a="novo">' + ico('novo') + 'Novo jogo</button></div></div></div>';
  }

  // ================= Eleições =================
  function nomeCal(c, k) {
    var cargos = c.def.cargos.filter(function (cg) { return cg.cal === k && cg.acesso === 'eleicao'; }).map(function (cg) { return cg.titulo.split(' (')[0].replace(/\(a\)|\(as\)/g, ''); });
    return { nome: 'Eleições ' + PG.corrida.nomeEl(k), cargos: cargos };
  }
  function abaEleicoes(G) {
    var p = G.jogador, c = G.paises[p.pais], h = '';
    var rs = PG.corrida.lista(G).filter(function (r) { return r.pais === c.id; });
    var ativas = rs.filter(function (r) { return !r.encerrada; }).sort(function (a, b) { return (b.jog ? 1 : 0) - (a.jog ? 1 : 0) || a.t - b.t; });
    h += '<div class="sec-head"><div><span class="eyebrow">' + c.def.bandeira + ' ' + esc(c.def.nome) + '</span><h2>Eleições</h2></div>' +
      (PG.acoes.disponiveis(G).some(function (a) { return a.id === 'candidatar'; }) && !p.candidatura ? '<button class="btn primary" data-a="acao" data-v="candidatar">Registrar candidatura</button>' : '') + '</div>';
    // calendário
    var cal = Object.keys(c.eleicoes).map(function (k) { return { k: k, t: c.eleicoes[k] }; });
    if (c.ue) cal.push({ k: 'europeia', t: G.ue.proxEleicao });
    cal = cal.filter(function (x) { return x.t >= G.t; }).sort(function (a, b) { return a.t - b.t; });
    h += '<section class="cal">' + cal.map(function (x) {
      var nc = x.k === 'europeia' ? { nome: 'Eleições europeias', cargos: ['Parlamento Europeu'] } : nomeCal(c, x.k), ml = x.t - G.t;
      var minha = p.candidatura && (p.candidatura.t === x.t);
      var corr = ativas.some(function (r) { return r.t === x.t || r.t2 === x.t; });
      return '<div class="cal-i' + (minha ? ' minha' : '') + (corr ? ' quente' : '') + '"><span class="cal-d"><b>' + U.MESES[U.mes(x.t)] + '</b>' + U.ano(x.t) + '</span><span class="stack" style="gap:2px"><b>' + esc(nc.nome) + '</b><span class="tiny muted">' + esc(nc.cargos.slice(0, 4).join(' · ') || '—') + '</span></span>' +
        '<span class="cal-f">' + (ml === 0 ? 'este mês' : ml === 1 ? 'mês que vem' : 'em ' + ml + ' meses') + (minha ? '<em>você concorre</em>' : corr ? '<em>campanha</em>' : '') + '</span></div>';
    }).join('') + '</section>';
    if (!ativas.length) h += '<section class="card vazio"><h3>Nenhuma corrida em andamento</h3><p class="small muted">As pré-candidaturas e as pesquisas começam 8 meses antes de cada eleição. Para disputar, registre sua candidatura (abre 14 meses antes) e faça campanha nos 3 últimos meses.</p></section>';
    ativas.forEach(function (r) { h += corridaHTML(G, c, r); });
    // apurações para rever
    var aps = (G.apuracoes || []).filter(function (a) { return a.pais === c.id; });
    if (aps.length) h += '<section class="card"><h3>Noites de apuração</h3><div class="lista-l">' + aps.map(function (a) {
      var v = a.cands.slice().sort(function (x, y) { return y.pct - x.pct; })[0];
      return '<div class="li"><span class="li-d">' + U.data(a.t) + '</span><span class="li-t"><b>' + esc(a.titulo) + (a.sub ? ' · ' + esc(a.sub) : '') + '</b><span class="small muted">' + esc(a.txt.slice(0, 140)) + '</span></span><button class="btn sm" data-a="apRever" data-v="' + a.id + '">Rever</button></div>';
    }).join('') + '</div></section>';
    h += secaoMapa(G);
    var hist = (G.eleicoesHist || []).filter(function (e) { return e.pais === c.id; });
    if (hist.length) h += '<section class="card"><h3>Resultados anteriores</h3><div class="lista-l">' + hist.slice(0, 12).map(function (e) {
      return '<div class="li"><span class="li-d">' + U.data(e.t) + '</span><span class="li-t"><b>' + esc(e.titulo) + '</b>' + (e.cands && e.cands.length ? '<span class="mini-barra">' + e.cands.slice(0, 5).map(function (x) { return '<i style="flex:' + Math.max(1, x.pct) + ';background:' + x.cor + '" title="' + esc(x.nome + ' ' + U.fmt(x.pct, 1) + '%') + '"></i>'; }).join('') + '</span>' : '') + '<span class="small muted">' + esc(e.txt.slice(0, 160)) + '</span></span>' + (e.jogador ? '<span class="pill ' + (e.ganhou ? 'good' : 'bad') + '">' + (e.ganhou ? 'venceu' : 'perdeu') + '</span>' : '') + '</div>';
    }).join('') + '</div></section>';
    return h;
  }

  // média das pesquisas por mês para os candidatos da fase atual
  function mediaPesq(r, cs) {
    var porT = {};
    r.pesq.forEach(function (q) {
      if ((q.turno || 1) !== r.turno) return;
      var o = porT[q.t] = porT[q.t] || { t: q.t, soma: cs.map(function () { return 0; }), n: cs.map(function () { return 0; }) };
      cs.forEach(function (x, i) { var j = q.ks.indexOf(x.k); if (j >= 0) { o.soma[i] += q.v[j]; o.n[i]++; } });
    });
    return Object.keys(porT).map(function (t) { var o = porT[t]; return { t: +t, v: o.soma.map(function (s, i) { return o.n[i] ? s / o.n[i] : null; }) }; }).sort(function (a, b) { return a.t - b.t; });
  }
  function grafico(serie, cs) {
    if (serie.length < 2) return '';
    var W = 640, H = 200, pl = 8, pr = 64, pt = 10, pb = 22;
    var mx = 5; serie.forEach(function (s) { s.v.forEach(function (v) { if (v != null && v > mx) mx = v; }); });
    mx = Math.ceil((mx + 4) / 10) * 10;
    var x = function (i) { return pl + i * (W - pl - pr) / (serie.length - 1); }, y = function (v) { return pt + (1 - v / mx) * (H - pt - pb); };
    var grid = ''; for (var g = 0; g <= mx; g += mx > 40 ? 20 : 10) grid += '<line x1="' + pl + '" x2="' + (W - pr) + '" y1="' + y(g) + '" y2="' + y(g) + '"/><text x="' + (W - pr + 6) + '" y="' + (y(g) + 4) + '">' + g + '%</text>';
    var ls = cs.map(function (c0, i) {
      var pts = serie.map(function (s, k) { return s.v[i] == null ? null : x(k).toFixed(1) + ',' + y(s.v[i]).toFixed(1); }).filter(Boolean);
      return '<polyline points="' + pts.join(' ') + '" style="stroke:' + c0.cor + '"' + (c0.jogador ? ' class="eu"' : '') + '/>';
    }).join('');
    var meses = serie.map(function (s, k) { return '<text class="mx" x="' + x(k) + '" y="' + (H - 6) + '">' + U.MESES[U.mes(s.t)] + '</text>'; }).join('');
    return '<svg class="graf" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Evolução das pesquisas"><g class="gr">' + grid + '</g>' + ls + meses + '</svg>';
  }
  function corridaHTML(G, c, r) {
    var p = G.jogador, cs = r.turno === 2 ? r.final : r.cands, tAlvo = r.turno === 2 ? r.t2 : r.t, ml = tAlvo - G.t;
    var h = '<section class="card corrida' + (r.jog ? ' minha' : '') + '"><div class="corr-head"><div class="stack" style="gap:2px"><span class="eyebrow">' + esc(r.fase || '') + (r.jog ? ' · sua disputa' : '') + '</span><h3>' + esc(r.titulo) + (r.local && r.modo !== 'pres' ? ' <span class="muted">· ' + esc(r.local) + '</span>' : '') + (r.turno === 2 ? ' <span class="pill accent">2º turno</span>' : '') + '</h3></div>' +
      '<span class="contagem"><b>' + (ml === 0 ? 'Este mês' : ml) + '</b>' + (ml === 0 ? '' : ml === 1 ? 'mês' : 'meses') + '</span></div>';
    h += '<ol class="etapas">' + r.agenda.filter(function (a) { return !(a.id === '2t' && r.turno !== 2 && G.t <= r.t); }).map(function (a) {
      return '<li class="' + (a.t < G.t || (a.feito && a.t !== G.t) ? 'feito' : a.t === G.t ? 'agora' : '') + '"><span>' + esc(a.txt) + '</span><small>' + U.data(a.t) + '</small></li>';
    }).join('') + '</ol>';
    if (r.modo === 'lista') return h + listaHTML(G, c, r) + diarioHTML(r) + '</section>';
    var serie = mediaPesq(r, cs), ult = serie[serie.length - 1], ant = serie[serie.length - 2];
    if (!ult) return h + '<p class="small muted">As primeiras pesquisas saem no mês que vem.</p>' + diarioHTML(r) + '</section>';
    var ord = cs.map(function (x, i) { return { x: x, v: ult.v[i] || 0, d: ant && ant.v[i] != null ? (ult.v[i] || 0) - ant.v[i] : 0 }; }).sort(function (a, b) { return b.v - a.v; });
    var mxv = Math.max(10, ord[0].v);
    h += '<div class="cands">' + ord.map(function (o) {
      var x = o.x;
      return '<div class="cand' + (x.jogador ? ' eu' : '') + '">' + avatar(r.modo === 'leg' ? x.sigla : x.nome, x.cor) + '<span class="cand-t"><b>' + esc(r.modo === 'leg' ? x.sigla : x.nome) + (x.jogador ? ' <span class="pill accent">você</span>' : '') + '</b><span class="tiny muted">' + esc(r.modo === 'leg' ? (x.lider ? 'lidera: ' + x.lider : x.nome) : x.sigla + (x.vice ? ' · vice: ' + x.vice : '') + (x.real ? ' · pessoa real' : '')) + '</span>' +
        '<span class="barra"><i style="width:' + (o.v / mxv * 100) + '%;background:' + x.cor + '"></i></span></span><span class="cand-v"><b>' + U.fmt(o.v, 0) + '%</b><small class="' + (o.d > 0.5 ? 'up' : o.d < -0.5 ? 'down' : 'muted') + '">' + (Math.abs(o.d) < 0.5 ? '=' : (o.d > 0 ? '▲' : '▼') + U.fmt(Math.abs(o.d), 0)) + '</small></span></div>';
    }).join('') + '</div><p class="tiny muted">Média das pesquisas de ' + U.dataLonga(ult.t) + '. Indecisos, brancos e nulos completam os 100%.</p>';
    h += '<div class="graf-wrap">' + grafico(serie, cs) + '<div class="legenda">' + cs.map(function (x) { return '<span><i style="background:' + x.cor + '"></i>' + esc(r.modo === 'leg' ? x.sigla : x.nome.split(' ').slice(-1)[0]) + '</span>'; }).join('') + '</div></div>';
    // pesquisas recentes
    var ps = r.pesq.filter(function (q) { return (q.turno || 1) === r.turno; }).slice(-6).reverse();
    var top = ord.slice(0, 4).map(function (o) { return o.x; });
    h += '<details class="pesq"' + (UI.pesqAberta ? ' open' : '') + '><summary>Pesquisas divulgadas (' + r.pesq.length + ')</summary><div class="scroll-x"><table class="t"><tr><th>Instituto</th><th>Mês</th>' + top.map(function (x) { return '<th class="n">' + esc(r.modo === 'leg' ? x.sigla : x.nome.split(' ').slice(-1)[0]) + '</th>'; }).join('') + '<th class="n">Indec.</th><th class="n">Margem</th></tr>' +
      ps.map(function (q) { return '<tr><td>' + esc(q.inst) + '<br><span class="tiny muted">' + U.fmt(q.n) + ' entrevistas</span></td><td>' + U.data(q.t) + '</td>' + top.map(function (x) { var j = q.ks.indexOf(x.k); return '<td class="n">' + (j >= 0 ? q.v[j] + '%' : '–') + '</td>'; }).join('') + '<td class="n">' + q.ind + '%</td><td class="n">±' + U.fmt(q.mg, 1) + '</td></tr>'; }).join('') + '</table></div></details>';
    if (r.modo === 'pres' && r.turno === 1 && r.pesq2.length) {
      var s2 = r.pesq2[r.pesq2.length - 1], A = cs.filter(function (x) { return x.k === s2.a; })[0], B = cs.filter(function (x) { return x.k === s2.b; })[0];
      if (A && B) h += '<div class="sim2"><span class="eyebrow">Simulação de 2º turno · ' + esc(s2.inst) + '</span><div class="duelo"><span style="--c:' + A.cor + '"><b>' + s2.va + '%</b>' + esc(A.nome) + '</span><span class="x">×</span><span style="--c:' + B.cor + '"><b>' + s2.vb + '%</b>' + esc(B.nome) + '</span></div></div>';
    }
    if (r.modo === 'pres' && PG.mapa.regioes(c)) {
      var mh = PG.corrida.mapaHoje(G, c, r), camp = PG.acoes.disponiveis(G).some(function (a) { return a.id === 'campanha_regional'; });
      if (mh) h += '<details class="mapa-d"' + (r.jog ? ' open' : '') + '><summary>Mapa: se a eleição fosse hoje' + (mh.ev ? ' (Colégio Eleitoral)' : '') + '</summary>' + (camp ? '<p class="small"><b>Campanha aberta:</b> toque numa região para fazer campanha lá (1 pt de agenda e 40 mil).</p>' : '') + mapaHTML(G, c, mh, { campanha: camp }) + '</details>';
    }
    if (r.jog) h += campanhaBox(G, c, r);
    return h + diarioHTML(r) + '</section>';
  }
  function campanhaBox(G, c, r) {
    var p = G.jogador, aberta = PG.acoes.disponiveis(G).some(function (a) { return a.id === 'campanha'; });
    return '<div class="camp"><div class="stat ' + (p.campanha > 60 ? 'good' : '') + '"><span class="lbl">Força da sua campanha</span><span class="val">' + Math.round(p.campanha || 0) + '/100</span><div class="bar"><span style="width:' + U.clamp(p.campanha || 0, 0, 100) + '%"></span></div></div>' +
      '<span class="small muted">Gasto até agora: ' + moeda(c) + ' ' + U.fmt(p.fundosCampanha || 0) + ' mil · em caixa: ' + moeda(c) + ' ' + U.fmt(p.fundos) + ' mil</span>' +
      (aberta ? '<div class="row"><button class="btn primary" data-a="acao" data-v="campanha">Fazer campanha</button>' + (PG.acoes.disponiveis(G).some(function (a) { return a.id === 'campanha_regional'; }) ? '<button class="btn" data-a="acao" data-v="campanha_regional">Campanha numa região</button>' : '') + '</div>' : '<span class="small">A campanha oficial abre 3 meses antes da votação. Até lá, cresça em popularidade e notoriedade.</span>') + '</div>';
  }
  function listaHTML(G, c, r) {
    var x = PG.corrida.projLista(G, c, r), p = G.jogador, pa = U.byId(c.partidos, p.partido);
    var nomes = r.lista.colegas.map(function (k, i) { return { nome: k.nome, v: x.col[i] }; }).sort(function (a, b) { return b.v - a.v; });
    var linhas = nomes.slice(); linhas.push({ nome: p.nome, v: x.votos, eu: true }); linhas.sort(function (a, b) { return b.v - a.v; });
    var h = '<div class="lista-proj"><div class="big"><span class="eyebrow">Projeção de votos</span><b>' + U.fmt(x.votos) + '</b><span class="small muted">o último eleito do ' + esc(pa.sigla) + ' deve ter ~' + U.fmt(x.corte) + '</span></div>' +
      '<div class="big"><span class="eyebrow">Sua posição na lista</span><b>' + x.pos + 'º</b><span class="small muted">o ' + esc(pa.sigla) + ' deve eleger ' + x.K + ' de ' + r.lista.N + ' vagas</span></div></div>';
    if (r.serie && r.serie.length > 1) h += '<div class="lista-tend"><span class="eyebrow">Tendência da projeção</span>' + sparkline(r.serie.map(function (s) { return s.votos; })) + '</div>';
    h += '<div class="lista-n">' + linhas.slice(0, Math.max(x.K + 3, 6)).map(function (l, i) {
      return (i === x.K ? '<div class="corte"><span>linha de corte · ' + x.K + ' vaga(s) do partido</span></div>' : '') + '<div class="ln' + (l.eu ? ' eu' : '') + '"><span class="n">' + (i + 1) + 'º</span><span>' + esc(l.nome) + (l.eu ? ' <span class="pill accent">você</span>' : '') + '</span><b class="num">' + U.fmt(l.v) + '</b></div>';
    }).join('') + '</div>';
    return h + campanhaBox(G, c, r);
  }
  function diarioHTML(r) {
    if (!r.diario.length) return '';
    return '<details class="diario"' + (UI.diarioAberto ? ' open' : '') + '><summary>Diário da campanha</summary><ol>' + r.diario.slice(0, 10).map(function (d) { return '<li><span class="tiny muted">' + U.data(d.t) + '</span> ' + esc(d.txt) + '</li>'; }).join('') + '</ol></details>';
  }

  // ================= Noite da apuração =================
  function apItem(G, m) { return (G.apuracoes || []).filter(function (a) { return a.id === m.fila[m.i]; })[0]; }
  function modalApuracao(G, m) {
    var a = apItem(G, m); if (!a) return '';
    var c = G.paises[a.pais], k = Math.min(m.k, a.frames.length), f = k ? a.frames[k - 1] : { ap: 0, sh: a.cands.map(function () { return 0; }), ev: a.colegio ? a.cands.map(function () { return 0; }) : null };
    var fim = k >= a.frames.length;
    var chamadas = {}; a.frames.slice(0, k).forEach(function (fr) { fr.novas.forEach(function (n) { chamadas[n[0]] = n[1]; }); });
    var msgs = []; a.frames.slice(0, k).forEach(function (fr) { fr.msg.forEach(function (x) { msgs.unshift(x); }); });
    var mx = Math.max.apply(null, a.cands.map(function (x) { return x.pct; }).concat([10]));
    var h = '<div class="modal-bg apur-bg"><div class="modal apur" role="dialog" aria-modal="true" aria-label="Apuração"><div class="apur-h"><span class="eyebrow">Noite da eleição · ' + U.dataLonga(a.t) + (m.fila.length > 1 ? ' · ' + (m.i + 1) + ' de ' + m.fila.length : '') + '</span><h3>' + esc(a.titulo) + (a.sub ? ' <span class="muted">· ' + esc(a.sub) + '</span>' : '') + '</h3>' +
      '<div class="apur-prog"><div class="apur-bar"><span id="ap-bar" style="width:' + f.ap + '%"></span></div><span id="ap-pct"><b>' + U.fmt(f.ap, 1) + '%</b> das urnas apuradas</span></div></div><div class="modal-b">';
    if (a.modo === 'lista') {
      h += '<div class="apur-lista"><span class="eyebrow">Seus votos</span><b id="ap-votos" class="num">' + U.fmt(fim ? a.votos : (f.votos || 0)) + '</b><span class="small muted">Vagas do partido: ' + a.K + ' de ' + a.N + '</span></div>';
    } else {
      h += '<div class="apur-cands">' + a.cands.map(function (x, i) {
        return '<div class="ac' + (x.jogador ? ' eu' : '') + '">' + avatar(a.modo === 'leg' ? x.sigla : x.nome, x.cor) + '<span class="ac-t"><b>' + esc(a.modo === 'leg' ? x.sigla : x.nome) + '</b><span class="tiny muted">' + esc(a.modo === 'leg' ? x.nome : x.sigla) + '</span><span class="barra"><i id="apb-' + i + '" style="width:' + (f.sh[i] / mx * 100) + '%;background:' + x.cor + '"></i></span></span><span class="ac-v"><b id="apv-' + i + '">' + U.fmt(f.sh[i], 1) + '%</b>' + (a.colegio ? '<small id="ape-' + i + '">' + (f.ev ? f.ev[i] : 0) + ' delegados</small>' : '') + '</span></div>';
      }).join('') + '</div>';
    }
    if (a.regs) {
      var defs = {}; (PG.mapa.regioes(c) || []).forEach(function (x) { defs[x.id] = x; });
      var geo = a.regs.some(function (r) { return defs[r.id] && defs[r.id].col != null; });
      h += '<div class="mapa' + (geo ? ' geo' : '') + ' apur-mapa">' + a.regs.map(function (r) {
        var d = defs[r.id] || {}, v = chamadas[r.id], cand = v != null ? a.cands[v] : null;
        return '<div id="apt-' + r.id + '" class="tile' + (geo ? '' : ' larga') + (cand ? '' : ' off') + '" style="' + (cand ? 'background:' + cand.cor + ';' : '') + (geo ? 'grid-column:' + (d.col + 1) + ';grid-row:' + (d.lin + 1) + ';' : '') + '" title="' + esc(r.nome) + '"><b>' + esc(geo ? r.id : r.nome) + '</b>' + (r.ev ? '<span>' + r.ev + '</span>' : '') + '</div>';
      }).join('') + '</div>';
    }
    h += '<ol class="ticker" id="ap-tick">' + msgs.slice(0, 5).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ol>';
    h += '<div id="ap-final"' + (fim ? '' : ' hidden') + '>' + apFinalHTML(G, c, a) + '</div>';
    h += '</div><div class="modal-f">' + (fim ? '' : '<button class="btn ghost" data-a="apPular">Pular para o resultado</button>') + '<button class="btn primary" data-a="apProx" id="ap-prox"' + (fim ? '' : ' hidden') + '>' + (m.i < m.fila.length - 1 ? 'Próxima apuração' : 'Continuar') + '</button></div></div></div>';
    return h;
  }
  function apFinalHTML(G, c, a) {
    var h = '';
    if (a.jogador && a.ganhou != null) h += '<div class="veredito ' + (a.ganhou ? 'good' : 'bad') + '"><b>' + (a.ganhou ? 'Você venceu' : 'Você perdeu') + '</b><span>' + esc(a.txt) + '</span>' + (a.ganhou != null ? '<span class="small">Seu discurso desta noite está no Gabinete.</span>' : '') + '</div>';
    else if (a.aindaNo2) h += '<div class="veredito warn"><b>Você está no 2º turno</b><span>' + esc(a.txt) + '</span><span class="small">A nova campanha dura um mês: apoios, debate e pesquisas.</span></div>';
    else h += '<p class="final-txt">' + esc(a.txt) + '</p>';
    if (a.modo === 'lista' && a.col) {
      var linhas = a.col.map(function (v) { return { v: v }; }); linhas.push({ v: a.votos, eu: true }); linhas.sort(function (x, y) { return y.v - x.v; });
      h += '<div class="lista-n">' + linhas.slice(0, a.K + 3).map(function (l, i) { return (i === a.K ? '<div class="corte"><span>linha de corte</span></div>' : '') + '<div class="ln' + (l.eu ? ' eu' : '') + '"><span class="n">' + (i + 1) + 'º</span><span>' + (l.eu ? esc(G.jogador.nome) : 'colega de lista') + '</span><b class="num">' + U.fmt(l.v) + '</b></div>'; }).join('') + '</div>';
    }
    if (a.modo === 'leg') {
      var cc = G.paises[a.pais];
      h += hemiciclo(cc.partidos.map(function (x) { return { id: x.id, sigla: x.sigla, cor: x.cor, n: x.cad, pos: x.pos }; }), cc.def.camara.total, G.jogador.partido) +
        '<div class="legenda">' + a.cands.map(function (x) { return '<span><i style="background:' + x.cor + '"></i>' + esc(x.sigla) + ' <b class="num">' + x.cad + '</b>' + (x.antes != null ? ' <small class="' + (x.cad - x.antes > 0 ? 'up' : x.cad - x.antes < 0 ? 'down' : 'muted') + '">' + U.sinal(x.cad - x.antes, 0) + '</small>' : '') + '</span>'; }).join('') + '</div>' +
        (a.coalizoes && a.coalizoes.length ? '<div class="stack"><span class="eyebrow">Maiorias possíveis (' + a.maioria + ' cadeiras)</span>' + a.coalizoes.map(function (k) { return '<span class="small">' + esc(k.siglas.join(' + ')) + ' <b class="num">' + k.cad + '</b></span>'; }).join('') + '</div>' : '<p class="small muted">Nenhuma combinação dos maiores partidos chega à maioria: vem aí uma negociação longa.</p>');
    }
    return h;
  }
  function apuracaoIniciar() {
    var m = UI.modal; if (!m || m.tipo !== 'apuracao') return;
    if (UI.apTimer) return;
    var a = apItem(PG.G, m); if (!a) return;
    if (m.k >= a.frames.length) return;
    UI.apTimer = setInterval(apuracaoTick, window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 120 : 520);
  }
  function apuracaoParar() { if (UI.apTimer) { clearInterval(UI.apTimer); UI.apTimer = null; } }
  function apuracaoTick() {
    var m = UI.modal, G = PG.G;
    if (!m || m.tipo !== 'apuracao' || !G) { apuracaoParar(); return; }
    var a = apItem(G, m); if (!a) { apuracaoParar(); return; }
    m.k++;
    var f = a.frames[m.k - 1], fim = m.k >= a.frames.length;
    var bar = document.getElementById('ap-bar'); if (!bar) { render(); return; }
    bar.style.width = f.ap + '%';
    document.getElementById('ap-pct').innerHTML = '<b>' + U.fmt(f.ap, 1) + '%</b> das urnas apuradas';
    var mx = Math.max.apply(null, a.cands.map(function (x) { return x.pct; }).concat([10]));
    f.sh.forEach(function (v, i) { var b = document.getElementById('apb-' + i), t = document.getElementById('apv-' + i), e = document.getElementById('ape-' + i); if (b) b.style.width = (v / mx * 100) + '%'; if (t) t.textContent = U.fmt(v, 1) + '%'; if (e && f.ev) e.textContent = f.ev[i] + ' delegados'; });
    var vt = document.getElementById('ap-votos'); if (vt) vt.textContent = U.fmt(fim ? a.votos : f.votos || 0);
    f.novas.forEach(function (n) { var t = document.getElementById('apt-' + n[0]), cand = a.cands[n[1]]; if (t && cand) { t.classList.remove('off'); t.style.background = cand.cor; t.classList.add('chamado'); } });
    var tk = document.getElementById('ap-tick');
    if (tk && f.msg.length) { f.msg.forEach(function (x) { var li = document.createElement('li'); li.textContent = x; li.className = 'novo'; tk.insertBefore(li, tk.firstChild); }); while (tk.children.length > 5) tk.removeChild(tk.lastChild); }
    if (fim) { apuracaoParar(); render(); }
  }
  function verApuracao() { try { return localStorage.getItem('pg_ver_apuracao') !== '0'; } catch (e) { return true; } }
  function apuracaoAbrir(G, ids, depois) {
    apuracaoParar();
    UI.modal = { tipo: 'apuracao', fila: ids, i: 0, k: 0, depois: depois || null };
  }
  function cliqueApuracao(a, el, v, G) {
    var m = UI.modal;
    switch (a) {
      case 'apPular': if (m && m.tipo === 'apuracao') { apuracaoParar(); var it = apItem(G, m); m.k = it ? it.frames.length : 0; render(); } return true;
      case 'apProx': {
        apuracaoParar();
        var it2 = apItem(G, m); if (it2) it2.visto = true;
        if (m.i < m.fila.length - 1) { m.i++; m.k = 0; render(); }
        else { UI.modal = m.depois ? { tipo: 'resumo', r: m.depois } : null; render(); }
        PG.jogo.salvar(G); return true; }
      case 'apRever': apuracaoAbrir(G, [v], null); render(); return true;
      case 'ficha': UI.modal = { tipo: 'ficha' }; render(); return true;
      case 'dossie': UI.modal = { tipo: 'dossie', id: v }; render(); return true;
      case 'semDicas': G.semDicas = true; render(); return true;
      case 'eqVer': UI.eqFuncao = v; render(); return true;
      case 'eqContratar': { var ce = UI.eqCands.lista[+v], rc = PG.equipe.contratar(G, UI.eqFuncao, ce); toast(rc.erro || rc.msg, !!rc.erro); if (!rc.erro) { UI.eqFuncao = null; UI.eqCands = null; } PG.jogo.salvar(G); render(); return true; }
      case 'eqDemitir': { var rdm = PG.equipe.demitir(G, v); toast(rdm.erro || rdm.msg, !!rdm.erro); PG.jogo.salvar(G); render(); return true; }
      case 'veredito': { PG.geo.veredito(G); PG.jogo.salvar(G); UI.modal = { tipo: 'veredito' }; render(); return true; }
      case 'herdeiro': { var rh = PG.legado.herdeiro(G, v); toast(rh.msg); UI.aba = 'gabinete'; PG.jogo.salvar(G); render(); return true; }
      case 'crDecidir': { var rd = PG.crise.decidir(G, el.dataset.id, v); toast(rd.erro || rd.msg || 'Decisão tomada.', !!rd.erro); PG.jogo.salvar(G); render(); return true; }
      case 'indicarJuiz': { var ri = PG.jud.indicar(G, +v); toast(ri.erro || ri.msg, !!ri.erro); PG.jogo.salvar(G); render(); return true; }
      case 'bloqueada': toast(MOTIVO_BLOQUEIO[v] || 'Ainda não disponível no seu cargo.', true); return true;
      case 'parecer': { var rp = PG.tram.parecerJogador(G, el.dataset.id, v); toast(rp.erro || rp.msg, !!rp.erro); PG.jogo.salvar(G); render(); return true; }
      case 'tatica': { UI.painelAberto = el.dataset.id; var rt = PG.tram.executar(G, el.dataset.id, v); toast(rt.erro || rt.msg, !!rt.erro); PG.jogo.salvar(G); render(); return true; }
      case 'deckPular': UI.deckI = (UI.deckI || 0) + 1; render(); return true;
      case 'deckLer': UI.deckI = (UI.deckI || 0) + 1; UI.modal = { tipo: 'materia', id: v }; render(); return true;
      case 'deckReiniciar': UI.deckI = 0; render(); return true;
      case 'lerMateria': UI.modal = { tipo: 'materia', id: v }; render(); return true;
      case 'mais': UI.modal = { tipo: 'mais' }; render(); return true;
    }
    return false;
  }

  // ================= Identidade de cada veículo =================
  // forma: tabloide (faixa colorida, títulos em caixa alta), quality (papel branco, serifa), gotica (cabeçalho gótico),
  // economico (papel salmão), revista (capa), digital (página de site), tv (tela de telejornal)
  var VEICULOS = {
    'The Sun': ['tabloide', '#d71920'], 'Daily Mirror': ['tabloide', '#e2001a'], 'Bild': ['tabloide', '#dd0000'], 'B.Z.': ['tabloide', '#e30613'], 'New York Post': ['tabloide', '#c8102e'],
    'Daily Mail': ['quality', '#0b0b0b'], 'Daily Record': ['tabloide', '#d0021b'], 'Extra': ['tabloide', '#0a4ea2'], 'O Dia': ['tabloide', '#d4111b'], 'Agora São Paulo': ['tabloide', '#e4002b'],
    'Correio da Manhã': ['tabloide', '#1b3f8f'], 'Le Parisien': ['tabloide', '#0055a4'], 'Libero': ['tabloide', '#005baa'], 'De Telegraaf': ['tabloide', '#003f87'], 'Correio': ['tabloide', '#e2231a'],
    'Tribuna do Paraná': ['tabloide', '#d7191c'], 'Birmingham Mail': ['tabloide', '#c4161c'], 'Kronen Zeitung': ['tabloide', '#d50c2f'], 'VG': ['tabloide', '#d6001c'], 'Aftonbladet': ['tabloide', '#ffd200', '#111'], 'Het Laatste Nieuws': ['tabloide', '#e30613'],
    'The New York Times': ['gotica'], 'The Washington Post': ['gotica'], 'Le Monde': ['gotica'], 'Frankfurter Allgemeine Zeitung': ['gotica'], 'The Daily Telegraph': ['gotica'], 'Los Angeles Times': ['gotica'], 'Diário de Notícias': ['gotica'], 'Hürriyet': ['quality', '#e30a17'],
    'Folha de S.Paulo': ['quality', '#0b0b0b'], 'O Globo': ['quality', '#003d79'], 'O Estado de S. Paulo': ['quality', '#0b0b0b'], 'Público': ['quality', '#0b0b0b'], 'El País': ['quality', '#0b0b0b'], 'The Guardian': ['quality', '#052962'], 'The Times': ['quality', '#0b0b0b'],
    'Le Figaro': ['quality', '#0b0b0b'], 'Libération': ['tabloide', '#e2001a'], 'Corriere della Sera': ['quality', '#0b0b0b'], 'la Repubblica': ['quality', '#0b0b0b'], 'Süddeutsche Zeitung': ['quality', '#29293a'], 'El Mundo': ['quality', '#0b0b0b'], 'ABC': ['quality', '#0b0b0b'], 'Clarín': ['tabloide', '#e2001a'], 'Página/12': ['tabloide', '#111'],
    'Financial Times': ['economico'], 'The Wall Street Journal': ['economico'], 'Valor Econômico': ['economico'], 'Les Échos': ['economico'], 'Handelsblatt': ['economico'], 'Expansión': ['economico'], 'Il Sole 24 Ore': ['economico'], 'Jornal de Negócios': ['economico'], 'El Financiero': ['economico'], 'Ámbito': ['economico'], 'Nikkei': ['economico'], 'Dagens Næringsliv': ['economico'],
    'CartaCapital': ['revista', '#c8102e'], 'Revista Oeste': ['revista', '#0b2d5b'], 'Der Spiegel': ['revista', '#e64415'], 'Die Zeit': ['revista', '#111'], 'Proceso': ['revista', '#c8102e'], 'Semana': ['revista', '#d71920'], 'The Economist': ['revista', '#e3120b'], 'Expresso': ['revista', '#0b0b0b'],
    'Metrópoles': ['digital', '#0074d9', 'metropoles.com'], 'Politico': ['digital', '#b4141b', 'politico.com'], 'elDiario.es': ['digital', '#00a8e1', 'eldiario.es'], 'El Confidencial': ['digital', '#0d4f8b', 'elconfidencial.com'], 'Infobae': ['digital', '#f28c00', 'infobae.com'],
    'Observador': ['digital', '#c7172e', 'observador.pt'], 'Ukrainska Pravda': ['digital', '#c40d1e', 'pravda.com.ua'], 'Kyiv Independent': ['digital', '#111', 'kyivindependent.com'], 'El Mostrador': ['digital', '#e30613', 'elmostrador.cl'], 'Telex': ['digital', '#e6007e', 'telex.hu'],
    'Associated Press': ['digital', '#111', 'apnews.com'], 'Reuters': ['digital', '#ff8000', 'reuters.com'], 'Bloomberg': ['digital', '#111', 'bloomberg.com'], 'Al Jazeera': ['tv', '#b8860b'],
    'BBC News': ['tv', '#bb1919'], 'Fox News': ['tv', '#003366'], 'CNews': ['tv', '#d71920'], 'ABC News': ['tv', '#111'], 'Telemadrid': ['tv', '#e30613'], 'Xinhua': ['digital', '#c8102e', 'xinhuanet.com'], 'TASS': ['digital', '#0d3b8c', 'tass.ru']
  };
  function hashStr(x) { var h = 2166136261; x = String(x); for (var i = 0; i < x.length; i++) { h ^= x.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function veiculo(nome, tipo) {
    var v = VEICULOS[nome];
    if (v) return { forma: v[0], cor: v[1] || '#0b0b0b', tinta: v[0] === 'tabloide' ? (v[2] || '#fff') : null, url: v[2] && v[0] === 'digital' ? v[2] : null };
    var h = hashStr(nome);
    if (tipo === 'popular') return { forma: 'tabloide', cor: ['#d71920', '#0a4ea2', '#111', '#c8102e'][h % 4], tinta: '#fff' };
    if (tipo === 'economico') return { forma: 'economico', cor: '#0b0b0b' };
    if (tipo === 'estatal') return { forma: 'tv', cor: '#123a7a' };
    if (tipo === 'agencia') return { forma: 'digital', cor: '#111' };
    return { forma: h % 5 === 0 ? 'gotica' : 'quality', cor: '#0b0b0b' };
  }
  function slug(nome) { return String(nome).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '').slice(0, 22) + '.com'; }

  // ================= Ilustrações editoriais (SVG desenhado no próprio jogo) =================
  function ilustra(cat, seed) {
    var s = seed % 3, ceu = ['#1d3b4a', '#2b2f45', '#3a2c2a'][s], ceu2 = ['#35606d', '#46496a', '#6b4a3a'][s];
    var base = '<defs><linearGradient id="ce' + seed + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + ceu + '"/><stop offset="1" stop-color="' + ceu2 + '"/></linearGradient><radialGradient id="lz' + seed + '" cx=".5" cy=".3" r=".7"><stop offset="0" stop-color="#ffe7a8" stop-opacity=".9"/><stop offset="1" stop-color="#ffe7a8" stop-opacity="0"/></radialGradient></defs><rect width="320" height="200" fill="url(#ce' + seed + ')"/>';
    var cidade = '<g fill="#14262e" opacity=".75"><rect x="0" y="120" width="40" height="80"/><rect x="38" y="100" width="26" height="100"/><rect x="62" y="130" width="34" height="70"/><rect x="250" y="110" width="30" height="90"/><rect x="278" y="92" width="42" height="108"/></g><g fill="#f5d27a" opacity=".7"><rect x="44" y="110" width="4" height="5"/><rect x="52" y="124" width="4" height="5"/><rect x="286" y="104" width="4" height="5"/><rect x="298" y="130" width="4" height="5"/><rect x="258" y="126" width="4" height="5"/></g>';
    var cena = {
      lei: '<g><rect x="70" y="120" width="180" height="62" fill="#c9b79a"/><path d="M60 122h200L160 78z" fill="#d8c7a6"/><rect x="146" y="44" width="28" height="36" fill="#c9b79a"/><circle cx="160" cy="46" r="22" fill="#d8c7a6"/><rect x="157" y="16" width="6" height="12" fill="#c9b79a"/>' + [0, 1, 2, 3, 4, 5, 6].map(function (i) { return '<rect x="' + (82 + i * 24) + '" y="128" width="9" height="54" fill="#efe3c8"/>'; }).join('') + '<rect x="60" y="180" width="200" height="8" fill="#b29f80"/><circle cx="160" cy="60" r="70" fill="url(#lz' + seed + ')" opacity=".35"/></g>',
      eleicao: '<g><path d="M110 112h100l-10 70H120z" fill="#e9e2d0"/><rect x="104" y="100" width="112" height="14" rx="3" fill="#f4eedf"/><rect x="146" y="102" width="28" height="6" fill="#30323b"/><g transform="rotate(-8 160 80)"><rect x="142" y="52" width="36" height="50" fill="#fffdf6"/><path d="M150 66h20M150 74h20M150 82h12" stroke="#9a8f78" stroke-width="2"/><path d="M152 90l5 5 9-11" stroke="#c8102e" stroke-width="3" fill="none"/></g><text x="160" y="150" text-anchor="middle" font-family="Archivo, sans-serif" font-weight="800" font-size="16" fill="#6d6452">VOTE</text><circle cx="160" cy="70" r="80" fill="url(#lz' + seed + ')" opacity=".35"/></g>',
      escandalo: '<g><path d="M70 40l40 0-60 150H0V140z" fill="url(#lz' + seed + ')" opacity=".55"/><rect x="40" y="150" width="240" height="50" fill="#5b3a26"/><rect x="40" y="146" width="240" height="8" fill="#7a5034"/><g transform="rotate(-6 150 140)"><rect x="104" y="112" width="92" height="38" fill="#e8dcc0"/><rect x="104" y="112" width="92" height="10" fill="#d6c7a3"/><text x="150" y="140" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-weight="700" font-size="9" fill="#a01818">CONFIDENCIAL</text></g><rect x="206" y="118" width="54" height="32" rx="4" fill="#2a1d14"/><rect x="226" y="112" width="14" height="8" rx="2" fill="none" stroke="#2a1d14" stroke-width="3"/><path d="M60 40l20-24h14l-8 26z" fill="#1f1f22"/><circle cx="84" cy="44" r="8" fill="#ffe7a8"/></g>',
      judicial: '<g><rect x="0" y="150" width="320" height="50" fill="#4a3022"/><rect x="138" y="70" width="10" height="70" fill="#b8975f"/><path d="M98 76h90" stroke="#b8975f" stroke-width="5"/><path d="M104 78l-14 34h28zM182 78l-14 34h28z" fill="none" stroke="#d9bd84" stroke-width="2"/><path d="M90 112h28a14 6 0 0 1-28 0zM168 112h28a14 6 0 0 1-28 0z" fill="#d9bd84"/><rect x="120" y="138" width="46" height="8" rx="2" fill="#b8975f"/><g transform="rotate(-25 230 140)"><rect x="200" y="124" width="56" height="20" rx="6" fill="#6b3f22"/><rect x="226" y="140" width="8" height="34" fill="#6b3f22"/></g><circle cx="150" cy="80" r="80" fill="url(#lz' + seed + ')" opacity=".3"/></g>',
      critica: '<g><path d="M40 0h40l40 200H0z" fill="url(#lz' + seed + ')" opacity=".35"/><path d="M240 0h40l40 200H200z" fill="url(#lz' + seed + ')" opacity=".35"/><path d="M110 120h100l14 80H96z" fill="#1d2430"/><rect x="104" y="112" width="112" height="12" fill="#2c3646"/>' + [0, 1, 2, 3].map(function (i) { var x = 132 + i * 18; return '<rect x="' + (x - 1) + '" y="84" width="3" height="30" fill="#111"/><rect x="' + (x - 5) + '" y="72" width="11" height="16" rx="5" fill="' + ['#c8102e', '#0a4ea2', '#f2b600', '#111'][i] + '"/>'; }).join('') + '<circle cx="160" cy="150" r="10" fill="#c9a24b"/></g>',
      geral: '<g>' + cidade + '<path d="M20 160 L80 130 L120 142 L170 96 L210 112 L280 52" stroke="#f2c14e" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M268 50l16-2-4 16" stroke="#f2c14e" stroke-width="5" fill="none" stroke-linecap="round"/><circle cx="280" cy="52" r="40" fill="url(#lz' + seed + ')" opacity=".4"/></g>',
      gabinete: '<g><rect x="34" y="18" width="120" height="110" fill="#22414a"/><path d="M94 18v110M34 70h120" stroke="#122a31" stroke-width="5"/><g fill="#0f2228" opacity=".9"><rect x="40" y="86" width="14" height="42"/><rect x="58" y="70" width="18" height="58"/><rect x="104" y="80" width="20" height="48"/><rect x="128" y="60" width="12" height="68"/></g><circle cx="134" cy="38" r="7" fill="#e9d79a" opacity=".85"/><rect x="0" y="150" width="320" height="50" fill="#3d2a1e"/><rect x="0" y="146" width="320" height="8" fill="#5a3c28"/><path d="M200 60c0-14 22-14 22 0v86h-22z" fill="#6b3b22"/><rect x="186" y="96" width="52" height="56" rx="10" fill="#7a4428"/><path d="M60 146l14-60M74 86l30-14" stroke="#1a1a1a" stroke-width="4" fill="none"/><path d="M92 62l30 10-10 18-28-10z" fill="#1d1d1f"/><path d="M112 88l60 58H60z" fill="url(#lz' + seed + ')" opacity=".55"/><rect x="104" y="132" width="44" height="14" rx="6" fill="#2a1a12"/><path d="M110 132c0-10 32-10 32 0" stroke="#2a1a12" stroke-width="6" fill="none"/><circle cx="126" cy="139" r="4" fill="#a32020"/><rect x="18" y="124" width="34" height="22" fill="#a0462c"/><rect x="18" y="124" width="34" height="5" fill="#b8573a"/></g>',
      protesto: '<g>' + cidade + '<rect x="0" y="168" width="320" height="32" fill="#2a2522"/>' + [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(function (i) { var x = 12 + i * 26 + (i % 2) * 6, y = 128 + (i % 3) * 8; return '<circle cx="' + x + '" cy="' + y + '" r="9" fill="#1a1716"/><rect x="' + (x - 11) + '" y="' + (y + 8) + '" width="22" height="40" rx="8" fill="#1a1716"/>'; }).join('') + '<rect x="70" y="72" width="76" height="34" fill="#f2efe6" transform="rotate(-4 108 89)"/><rect x="104" y="104" width="3" height="40" fill="#1a1716"/><rect x="186" y="66" width="80" height="34" fill="#c8102e" transform="rotate(5 226 83)"/><rect x="224" y="98" width="3" height="40" fill="#1a1716"/><path d="M80 86h56M80 94h40" stroke="#1a1716" stroke-width="4"/><path d="M196 80h56M196 88h36" stroke="#fff" stroke-width="4"/></g>',
      cadeira: '<g><rect x="0" y="150" width="320" height="50" fill="#3b2c24"/><rect x="40" y="20" width="240" height="96" fill="#28323c"/><path d="M40 20h240v96H40z" fill="none" stroke="#151b21" stroke-width="6"/><path d="M160 20v96" stroke="#151b21" stroke-width="5"/><circle cx="230" cy="48" r="10" fill="#e8d9a0" opacity=".8"/><path d="M124 64c0-20 72-20 72 0v84h-72z" fill="#6e3a24"/><rect x="112" y="106" width="96" height="40" rx="12" fill="#7c4329"/><rect x="104" y="98" width="18" height="52" rx="8" fill="#6a3822"/><rect x="198" y="98" width="18" height="52" rx="8" fill="#6a3822"/><rect x="122" y="150" width="6" height="22" fill="#3a2015"/><rect x="192" y="150" width="6" height="22" fill="#3a2015"/><circle cx="160" cy="90" r="90" fill="url(#lz' + seed + ')" opacity=".2"/></g>',
      mundo: '<g><circle cx="160" cy="104" r="62" fill="#2f6f7a"/><path d="M120 70c18-6 28 6 24 18s-20 8-26 22-14 4-10-10zM170 60c16 2 30 14 26 26s-18 6-22 18-16 14-18 0 2-40 14-44zM150 140c10-4 22 2 20 12s-18 8-22 0z" fill="#8bb07a"/><circle cx="160" cy="104" r="62" fill="none" stroke="#c9e3e6" stroke-opacity=".4" stroke-width="2"/><path d="M98 104h124M160 42v124" stroke="#c9e3e6" stroke-opacity=".25"/><circle cx="160" cy="80" r="90" fill="url(#lz' + seed + ')" opacity=".25"/></g>'
    }[cat] || '';
    return '<svg class="ilustra" viewBox="0 0 320 200" role="img" aria-hidden="true" preserveAspectRatio="xMidYMid slice">' + base + (cat === 'lei' || cat === 'eleicao' || cat === 'critica' ? cidade : '') + cena + '</svg>';
  }
  // cena da ilustração conforme o assunto
  function cenaDe(x, cat) {
    var t = x.manchete || '';
    if (/greve|protest|manifesta|marcha|tratores|bloqueiam|ruas/i.test(t)) return 'protesto';
    if (/aposenta|renuncia|deixa o cargo|demite|demiss|morre/i.test(t)) return 'cadeira';
    if (cat === 'geral' && /juros|infla|PIB|d[óo]lar|banco central|economia|mercado|desemprego|d[ée]ficit/i.test(t)) return 'geral';
    if (cat === 'geral' || cat === 'critica' && /assume|nomeia|telefon|acordo|reuni/i.test(t)) return 'gabinete';
    return cat;
  }
  var LEGENDA = { gabinete: ['Uma linha direta do gabinete, tarde da noite.', 'O gabinete onde as decisões são tomadas.'], protesto: ['Manifestantes ocupam o centro da cidade.', 'A rua deu o seu recado.'], cadeira: ['Uma cadeira vazia no centro do poder.', 'Quem senta aqui agora?'], lei: ['O plenário em noite de votação.', 'Corredores do poder na véspera da decisão.'], eleicao: ['A urna, ponto final de meses de campanha.', 'Eleitores na fila para votar.'], escandalo: ['Documentos obtidos pela reportagem.', 'Papéis que agora estão com os investigadores.'], judicial: ['O tribunal terá a palavra final.', 'A Justiça analisa o caso.'], critica: ['Microfones abertos para mais uma troca de acusações.', 'Entrevista coletiva tensa.'], geral: ['O impacto já aparece nos números.', 'A cidade acompanha os desdobramentos.'], mundo: ['O mundo acompanha os desdobramentos.', 'Chancelarias em alerta.'] };
  var VEREDITO = {
    pos: ['um passo na direção certa', 'merece crédito, mas o difícil começa agora', 'o país ganha com isso', 'acertou, e é bom que continue assim'],
    neg: ['o país merece explicações', 'um erro que vai custar caro', 'confiar, mas desconfiando', 'é hora de cobrar responsabilidade'],
    neu: ['cedo demais para julgar', 'confiar, mas manter a pólvora seca', 'o roteiro ainda pode virar', 'os próximos dias dirão']
  };
  var CARGO_JOR = { lei: 'Editor(a) de Política', eleicao: 'Repórter de Eleições', escandalo: 'Repórter Especial', judicial: 'Repórter de Justiça', critica: 'Colunista Político', geral: 'Editor(a) Executivo', mundo: 'Correspondente Internacional' };
  var NOMES_JOR = ['Ana Reis', 'Paulo Moreira', 'Marta Castro', 'Rui Valente', 'Clara Monteiro', 'Dave Hartley', 'Sarah Collins', 'Julien Morel', 'Claire Dubois', 'Jonas Becker', 'Lena Vogt', 'Javier Ortega', 'Lucía Prieto', 'Marco Bellini', 'Giulia Ferri', 'Emily Carter', 'Tom Whitaker', 'Diego Ferraz', 'Renata Lobo', 'Hugo Salles'];

  function catDe(x) { return x.escopo === 'internacional' ? 'mundo' : (PG.imprensa.categoria ? PG.imprensa.categoria(x.manchete) : 'geral'); }
  function frenteHTML(G, x, modo) {
    var v = veiculo(x.jornal, x.tipo), cat = catDe(x), cena = cenaDe(x, cat), h0 = hashStr(x.id || x.manchete), autor = x.autor || NOMES_JOR[h0 % NOMES_JOR.length];
    var tom = x.tom > 0.3 ? 'pos' : x.tom < -0.3 ? 'neg' : 'neu', ver = VEREDITO[tom][h0 % 4];
    var chapeu = (cat === 'mundo' ? 'Mundo' : CHAPEU[cat] || 'Geral');
    var dataTxt = U.MESES[U.mes(x.t)] + ' ' + U.ano(x.t), pc = PG.mundo.pais(G, x.origem || x.pais);
    var lead = x.corpo ? (modo === 'cheio' ? x.corpo : x.corpo.split(/(?<=\.)\s/).slice(0, 2).join(' ')) : x.linha;
    var selo = x.jogador ? '<span class="selo ' + (tom === 'pos' ? 'good' : tom === 'neg' ? 'bad' : '') + '">' + (tom === 'pos' ? 'a seu favor' : tom === 'neg' ? 'contra você' : 'neutra') + '</span>' : '';
    var st = '--marca:' + v.cor + ';' + (v.tinta ? '--tinta:' + v.tinta + ';' : '');
    if (v.forma === 'digital') {
      return '<article class="frente digital" style="' + st + '"><div class="browser"><i></i><i></i><i></i><span class="url">🔒 ' + esc(v.url || slug(x.jornal)) + '/' + (cat === 'mundo' ? 'mundo' : 'politica') + '/' + String(h0 % 99999) + '</span></div>' +
        '<header class="site"><b>' + esc(x.jornal) + '</b><span>☰</span></header><div class="site-corpo"><span class="urgente">' + (Math.abs(x.tom) > 1 ? 'Urgente' : esc(chapeu)) + '</span><h3>' + esc(x.manchete) + '</h3><p class="sub">' + esc(x.linha) + '</p>' +
        '<span class="meta">Por ' + esc(autor) + ' · atualizado há ' + (1 + h0 % 9) + ' h</span>' + ilustra(cena, h0) + '<p class="lead">' + esc(lead) + '</p><div class="share"><span>↗ Compartilhar</span><span>💬 ' + (40 + h0 % 900) + '</span></div>' + selo + '</div></article>';
    }
    if (v.forma === 'tv') {
      return '<article class="frente tv" style="' + st + '"><div class="tela">' + ilustra(cena, h0) + '<span class="bug">' + esc(x.jornal) + '</span><span class="aovivo">● AO VIVO</span><div class="gc"><span class="gc-tag">' + (Math.abs(x.tom) > 1 ? 'URGENTE' : esc(chapeu).toUpperCase()) + '</span><b>' + esc(x.manchete) + '</b></div><div class="ticker-tv"><span>' + esc(x.linha) + '</span></div></div>' +
        '<div class="tv-corpo"><p class="lead">' + esc(lead) + '</p><span class="meta">' + esc(autor) + ' · ' + esc(CARGO_JOR[cat]) + '</span>' + selo + '</div></article>';
    }
    var cls = 'frente impresso ' + v.forma;
    return '<article class="' + cls + '" style="' + st + '"><header class="cab"><span class="cab-nome">' + esc(x.jornal) + '</span></header><div class="cab-faixa"><span>' + (v.forma === 'revista' ? 'Edição ' + (1800 + h0 % 900) : 'Nº ' + U.fmt(20000 + x.t * 30 + h0 % 30)) + (pc ? ' · ' + esc(pc.def.nome) : '') + '</span><span>' + dataTxt + '</span></div>' +
      '<div class="frente-corpo"><span class="tarja">' + esc(chapeu) + '</span><h3>' + esc(x.manchete) + '</h3>' + ilustra(cena, h0) + '<p class="legenda">' + esc((LEGENDA[cena] || LEGENDA[cat])[h0 % 2]) + '</p><p class="lead">' + esc(lead) + '</p>' +
      '<span class="byline">' + esc(autor) + ' · ' + esc(CARGO_JOR[cat]) + '</span><p class="veredito-j"><b>' + esc(x.jornal) + ' diz:</b> ' + esc(ver) + '.</p>' + selo + '</div></article>';
  }

  // Briefing do mês: as capas do país, uma por vez (deslize para ler ou pular)
  function briefingHTML(G, itens) {
    var porJ = {}, lista = [];
    itens.forEach(function (x) { if (!porJ[x.jornal]) { porJ[x.jornal] = 1; lista.push(x); } });
    lista.sort(function (a, b) { return b.t - a.t || (b.jogador ? 1 : 0) - (a.jogador ? 1 : 0) || (a.escopo === 'nacional' ? -1 : 1); });
    lista = lista.slice(0, 8);
    if (!lista.length) return '';
    UI.deck = lista.map(function (x) { return x.id; });
    var i = U.clamp(UI.deckI || 0, 0, lista.length);
    if (i >= lista.length) return '<section class="briefing fim"><span class="eyebrow">Briefing do mês</span><h3>Você leu as ' + lista.length + ' capas.</h3><button class="btn" data-a="deckReiniciar">Ver de novo</button></section>';
    var x = lista[i];
    return '<section class="briefing"><div class="brief-h"><div><span class="eyebrow ouro">' + U.MESES_LONGOS[U.mes(G.t)] + ' ' + U.ano(G.t) + ' · briefing do mês</span><h2>As capas do mês</h2><span class="small muted">Deslize para a direita para ler · para a esquerda para pular</span></div><b class="cont">' + (i + 1) + ' / ' + lista.length + '</b></div>' +
      '<div class="deck"><div class="deck-sombra"></div><div class="deck-sombra s2"></div><div class="deck-card" data-id="' + x.id + '">' + frenteHTML(G, x, 'deck') + '</div></div>' +
      '<div class="deck-bts"><button class="btn" data-a="deckPular">← Pular</button><button class="btn primary" data-a="deckLer" data-v="' + x.id + '">Ler a matéria →</button></div></section>';
  }
  function modalMateria(G, m) {
    var x = (G.jornal || []).filter(function (y) { return y.id === m.id; })[0]; if (!x) return '';
    var outras = (G.jornal || []).filter(function (y) { return y.jornal === x.jornal && y.id !== x.id; }).slice(0, 3);
    return '<div class="modal-bg" data-a="fechar-fundo"><div class="modal leitura" role="dialog" aria-modal="true" aria-label="Matéria"><div class="modal-h"><span class="eyebrow">' + esc(x.jornal) + '</span><button class="btn sm ghost" data-a="fechar">Fechar</button></div><div class="modal-b">' + frenteHTML(G, x, 'cheio') +
      (outras.length ? '<div class="stack"><span class="eyebrow">Mais em ' + esc(x.jornal) + '</span>' + outras.map(function (y) { return '<button class="link" data-a="lerMateria" data-v="' + y.id + '">' + esc(y.manchete) + '</button>'; }).join('') + '</div>' : '') + '</div></div></div>';
  }
  // gestos: arrastar o cartão do briefing
  function iniciaGestos() {
    var ini = null, card = null;
    document.addEventListener('pointerdown', function (e) { var c = e.target.closest && e.target.closest('.deck-card'); if (!c) return; card = c; ini = { x: e.clientX, y: e.clientY }; c.style.transition = 'none'; });
    document.addEventListener('pointermove', function (e) { if (!card || !ini) return; var dx = e.clientX - ini.x; if (Math.abs(dx) < 6) return; card.style.transform = 'translateX(' + dx + 'px) rotate(' + (dx / 25) + 'deg)'; card.classList.toggle('ler', dx > 60); card.classList.toggle('pular', dx < -60); });
    function solta(e) {
      if (!card || !ini) return; var dx = e.clientX - ini.x, c = card; card = null; ini = null;
      c.style.transition = 'transform .25s ease, opacity .25s';
      if (dx > 90) { c.style.transform = 'translateX(120%) rotate(12deg)'; c.style.opacity = '0'; setTimeout(function () { UI.modal = { tipo: 'materia', id: c.dataset.id }; UI.deckI = (UI.deckI || 0) + 1; render(); }, 200); }
      else if (dx < -90) { c.style.transform = 'translateX(-120%) rotate(-12deg)'; c.style.opacity = '0'; setTimeout(function () { UI.deckI = (UI.deckI || 0) + 1; render(); }, 200); }
      else { c.style.transform = ''; c.classList.remove('ler', 'pular'); }
    }
    document.addEventListener('pointerup', solta); document.addEventListener('pointercancel', solta);
  }

  // ================= Imprensa (banca de jornais) =================
  var CHAPEU = { escandalo: 'Investigação', judicial: 'Justiça', lei: 'Poder', eleicao: 'Eleições', critica: 'Política', geral: 'Geral' };
  function abaImprensa(G) {
    var p = G.jogador, sel = UI.impPais || p.pais, esc0 = UI.impEscopo || 'todos';
    var opcoesP = PG.mundo.todos(G).map(function (x) { return '<option value="' + x.id + '"' + (x.id === sel ? ' selected' : '') + '>' + x.def.bandeira + ' ' + esc(x.def.nome) + '</option>'; }).join('');
    var h = '<div class="sec-head"><div><span class="eyebrow">Banca de jornais</span><h2>Imprensa</h2></div><select id="imp-pais" class="sel-compacto" aria-label="País"><option value="intl"' + (sel === 'intl' ? ' selected' : '') + '>🌐 Imprensa internacional</option>' + opcoesP + '</select></div>';
    h += '<div class="chips" role="tablist">' + [['todos', 'Capas'], ['nacional', 'Nacionais'], ['regional', 'Regionais'], ['mim', 'Sobre você'], ['agencia', 'Agência']].map(function (x) { return '<button class="chip' + (esc0 === x[0] ? ' on' : '') + '" data-a="impEscopo" data-v="' + x[0] + '">' + x[1] + '</button>'; }).join('') + '</div>';
    var itens0 = (G.jornal || []).filter(function (x) { if (esc0 === 'mim') return x.jogador; if (sel === 'intl') return x.escopo === 'internacional'; return x.pais === sel; });
    var chaveDeck = G.t + '|' + sel + '|' + esc0;
    if (UI.deckChave !== chaveDeck) { UI.deckChave = chaveDeck; UI.deckI = 0; }
    if ((esc0 === 'todos' || esc0 === 'mim') && itens0.length) { var rec0 = itens0.filter(function (x) { return x.t >= G.t - 1; }); h += briefingHTML(G, rec0.length >= 3 ? rec0 : itens0); }
    // sua imagem
    var meus = (G.jornal || []).filter(function (x) { return x.jogador && x.t >= G.t - 2; });
    var alc = PG.imprensa.alcanceJogador(G, 0), nomeAlc = ['ninguém cobre você ainda', 'só a imprensa regional', 'imprensa regional e alguns nacionais', 'grandes jornais nacionais', 'imprensa nacional e internacional'][U.clamp(alc, 0, 4)];
    var fav = meus.filter(function (x) { return x.tom > 0.3; }).length, desf = meus.filter(function (x) { return x.tom < -0.3; }).length;
    h += '<div class="imagem"><div><span class="eyebrow">Sua imagem (3 meses)</span><b>' + meus.length + ' matérias</b><span class="small muted">Alcance: ' + nomeAlc + '</span></div>' +
      '<div class="tom"><span class="t-bar">' + (meus.length ? '<i class="g" style="flex:' + fav + '"></i><i class="n" style="flex:' + (meus.length - fav - desf) + '"></i><i class="b" style="flex:' + desf + '"></i>' : '<i class="n" style="flex:1"></i>') + '</span><span class="tiny"><span class="up">' + fav + ' favoráveis</span> · ' + (meus.length - fav - desf) + ' neutras · <span class="down">' + desf + ' contra</span></span></div></div>';
    if (esc0 === 'agencia') {
      var lista = G.noticias.filter(function (n) { return sel === 'intl' ? true : n.pais === sel; }).slice(0, 120);
      return h + '<section class="card agencia"><div class="news">' + lista.map(function (n) { return '<div class="news-item' + (n.tipo === 'jogador' ? ' jogador' : '') + '"><span class="d">' + U.data(n.t) + '</span><span><span class="tag">' + esc(n.tipo) + '</span>' + esc(n.txt) + '</span></div>'; }).join('') + '</div></section>';
    }
    var itens = (G.jornal || []).filter(function (x) {
      if (esc0 === 'mim') return x.jogador;
      if (sel === 'intl') return x.escopo === 'internacional';
      if (x.pais !== sel) return false;
      if (esc0 === 'nacional') return x.escopo === 'nacional';
      if (esc0 === 'regional') return x.escopo === 'regional';
      return true;
    });
    if (!itens.length) return h + '<section class="card vazio"><p class="empty">' + (esc0 === 'mim' ? 'Você ainda não saiu em nenhum jornal. Desconhecidos não viram notícia: cresça na sua região primeiro.' : 'Nenhuma reportagem neste filtro ainda.') + '</p></section>';
    var porJornal = {};
    itens.forEach(function (x) { var k = x.jornal + '|' + (x.regiao || ''); (porJornal[k] = porJornal[k] || []).push(x); });
    var ks = Object.keys(porJornal).sort(function (a, b) { return porJornal[b][0].t - porJornal[a][0].t || porJornal[b].length - porJornal[a].length; }).slice(0, 24);
    h += '<h3 class="banca-tit">Todas as capas</h3><div class="banca">' + ks.map(function (k) {
      var xs = porJornal[k];
      return '<div class="banca-i"><div class="toca" data-a="lerMateria" data-v="' + xs[0].id + '">' + frenteHTML(G, xs[0], 'banca') + '</div>' + (xs.length > 1 ? '<div class="mais-mat"><span class="eyebrow">Também nesta edição</span>' + xs.slice(1, 4).map(function (y) { return '<button class="link" data-a="lerMateria" data-v="' + y.id + '">' + esc(y.manchete) + '</button>'; }).join('') + '</div>' : '') + '</div>';
    }).join('') + '</div>';
    return h;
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
    h += '<section class="card"><h3>Telas</h3><label class="chk grande"><input type="checkbox" id="opt-tudo"' + (abaLiberada(G, 'economia') && (function () { try { return localStorage.getItem('pg_ver_tudo') === '1'; } catch (e) { return false; } })() ? ' checked' : '') + '> Mostrar todas as telas desde o início (modo veterano)</label><p class="small muted">Normalmente, painéis como Economia e Mundo destravam quando o seu cargo passa a cuidar deles.</p></section>';
    h += '<section class="card"><h3>Eleições</h3><label class="chk grande"><input type="checkbox" id="opt-apuracao"' + (verApuracao() ? ' checked' : '') + '> Assistir à apuração na noite de cada eleição</label><p class="small muted">Desligado, o resultado aparece direto no resumo do mês. Dá para rever qualquer apuração na aba Eleições.</p></section>';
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
      (function () { PG.atores.tracos(G, c, n); var e = function (v, k) { return PG.sis.estima(G, v, n.id + k); }; return '<div class="tracos"><span>Ambição <b>' + e(n.ambicao, 'a') + '</b></span><span>Lealdade <b>' + e(n.lealdade, 'l') + '</b></span><span>Competência <b>' + e(n.competencia, 'c') + '</b></span><span>Ego <b>' + e(n.ego, 'g') + '</b></span><span>Tom <b>' + PG.atores.tomTxt(n.tom) + '</b></span><span>Escrúpulos <b>' + (n.real ? 'alta' : e(n.escrupulos, 'e')) + '</b></span></div><p class="tiny muted">Estimativas do seu gabinete. Quanto melhor sua equipe, mais confiável a leitura.</p>'; })() +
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
      if (a.resolvido) { h += '<section class="card"><span class="eyebrow">' + esc(a.titulo) + ' · resolvido</span><p class="small"><b>Você:</b> ' + esc(a.escolha || '') + '</p><p>' + esc(a.resultado || '') + '</p>' + impacto(a.efeitos) + '</section>'; return; }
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
    var aps = (G.apuracoes || []).filter(function (a) { return !a.visto && a.t === G.t - 1 && a.pais === p.pais; }).sort(function (a, b) { return (b.jogador ? 1 : 0) - (a.jogador ? 1 : 0); });
    if (aps.length && verApuracao()) apuracaoAbrir(G, aps.map(function (a) { return a.id; }), r);
    else UI.modal = { tipo: 'resumo', r: r };
    render(); window.scrollTo(0, 0);
  }

  function onClick(e) {
    var el = e.target.closest('[data-a]'); if (!el) return;
    var a = el.dataset.a, v = el.dataset.v, G = PG.G;
    if (a === 'fechar-fundo') { if (e.target === el) { UI.modal = null; render(); } return; }
    if (cliqueApuracao(a, el, v, G) || cliqueMestre(a, el, v, G) || cliqueExtra3(a, el, v, G) || cliqueExtra(a, el, v, G) || cliqueExtra2(a, el, v, G)) return;
    switch (a) {
      case 'nj': NJ[el.dataset.k] = v; lerForm();
        if (el.dataset.k === 'pais') { var d = PG.PAISES.filter(function (x) { return x.id === v; })[0]; NJ.partido = d.partidos[0].id; NJ.ideo = d.partidos[0].ideo; NJ.base = d.bases[0]; if (NJ.inicio !== 'nenhum') NJ.inicio = d.cargos.filter(function (c) { return c.tipo === 'leg_local'; })[0].id; }
        if (el.dataset.k === 'partido') { var d2 = PG.PAISES.filter(function (x) { return x.id === NJ.pais; })[0]; NJ.ideo = d2.partidos.filter(function (x) { return x.id === v; })[0].ideo; }
        render(); break;
      case 'comecar': lerForm(); if (!NJ.nome.trim()) { toast('Escreva o nome do seu personagem.', true); document.getElementById('nj-nome').focus(); return; }
        NJ.idade = U.clamp(+NJ.idade || 30, 18, 70);
        PG.jogo.novo({ nome: NJ.nome.trim(), idade: NJ.idade, pais: NJ.pais, partido: NJ.partido, ideo: NJ.ideo, formacao: NJ.formacao, inicio: NJ.inicio, base: NJ.base, cenario: NJ.cenario, dificuldade: NJ.dificuldade });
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
      case 'fechar': apuracaoParar(); if (UI.modal && UI.modal.tipo === 'resumo' && G && G.relatorioPendente) { UI.modal = { tipo: 'anual', ano: G.relatorioPendente }; G.relatorioPendente = null; } else UI.modal = null; render(); break;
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
    if (e.target.id === 'dossie-pais') { UI.dossie = e.target.value; if (UI.modal && UI.modal.tipo === 'dossie') UI.modal.id = e.target.value; render(); }
    if (e.target.id === 'opt-tudo') { try { localStorage.setItem('pg_ver_tudo', e.target.checked ? '1' : '0'); } catch (err) { /* ok */ } render(); }
    if (e.target.id === 'opt-apuracao') { try { localStorage.setItem('pg_ver_apuracao', e.target.checked ? '1' : '0'); } catch (err) { /* sem armazenamento */ } toast(e.target.checked ? 'Você vai assistir às apurações.' : 'Resultados direto no resumo do mês.'); }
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
    iniciaGestos();
    document.addEventListener('change', onChange);
    document.addEventListener('input', onInput);
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && UI.modal && UI.modal.tipo !== 'apuracao') { UI.modal = null; render(); }
      if (e.key === 'Enter' && !e.shiftKey && e.target.id === 'chat-msg') { e.preventDefault(); cliqueExtra('chatEnviar', e.target, '', PG.G); }
    });
    render();
  }

  return { iniciar: iniciar, render: render, UI: UI };
})();
