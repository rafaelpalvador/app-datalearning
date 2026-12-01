// Roda o motor sem interface: node politica/scripts/simular.cjs [pais] [meses] [semente]
const fs = require('fs'), path = require('path'), vm = require('vm');
const raiz = path.join(__dirname, '..');
const ORDEM = ['js/motor/util.js','js/data/ideologias.js','js/data/politicas.js','js/data/paises.js','js/data/organizacoes.js','js/data/midia.js','js/data/regioes.js','js/data/politicos-reais.js','js/data/eventos.js','js/data/europa.js','js/motor/ia.js',
  'js/motor/economia.js','js/motor/legislativo.js','js/motor/mundo.js','js/motor/eleicoes.js','js/motor/imprensa.js','js/motor/bastidores.js','js/motor/leiscustom.js','js/motor/mapa.js','js/motor/elenco.js','js/motor/mestre.js','js/motor/eventos.js','js/motor/corrida.js','js/motor/sistema.js','js/motor/tramitacao.js','js/motor/judiciario.js','js/motor/crise.js','js/motor/vida.js','js/motor/meta.js','js/motor/atores.js','js/motor/geo.js','js/motor/carreira.js','js/motor/acoes.js','js/motor/jogo.js'];
const ctx = { console, Math, JSON, setTimeout, localStorage: { getItem(){return null}, setItem(){}, removeItem(){} } };
ctx.window = ctx; vm.createContext(ctx);
for (const f of ORDEM) vm.runInContext(fs.readFileSync(path.join(raiz, f), 'utf8'), ctx, { filename: f });
const PG = ctx.PG;
const pais = process.argv[2] || 'br', meses = +(process.argv[3] || 360), seed = +(process.argv[4] || 42);
const def = PG.PAISES.find(p => p.id === pais);
const inicio = def.cargos.find(c => c.tipo === 'leg_nac').id;
const G = PG.jogo.novo({ nome: 'Teste Silva', idade: 35, pais, partido: def.partidos[0].id, ideo: def.partidos[0].ideo, formacao: 'advogado', inicio, seed });
const U = PG.util; let erros = 0, evCount = 0;
for (let i = 0; i < meses; i++) {
  const p = G.jogador;
  try {
    // jogador "bot": vota em tudo, faz ações e tenta subir
    const casa = PG.carreira.casaDoJogador(p);
    if (casa) G.paises[pais].projetos.filter(b => b.estado==='tramitando' && b.proxVotacao===G.t).forEach(b => PG.carreira.votar(G, b.id, U.chance(0.6)?'sim':'nao'));
    G.paises[pais].projetos.filter(b => b.estado==='sancao').forEach(b => PG.carreira.decidirSancao(G, b.id, U.chance(0.7)));
    if (G.cartaPendente) PG.carreira.resolveCarta(G, 0);
    (G.acontecimentos || []).filter(a => !a.resolvido).forEach(a => { const r = PG.mestre.escolher(G, a.id, U.rint(0, a.opcoes.length - 1)); evCount++; if (r.erro) console.log('ev erro', r.erro); });
    (G.recados || []).filter(r => !r.resolvido).forEach(r => { const i = U.rint(0, r.opcoes.length - 1); PG.bast.responderRecado(G, r.id, r.opcoes[i].acao, i); });
    { const c0 = G.paises[pais], bs = c0.projetos.filter(b => b.estado === 'tramitando');
      if (bs.length && c0.politicos && U.chance(0.5)) { const ofs = PG.bast.ofertasDisponiveis(G, p, true); const r = PG.bast.negociar(G, U.pick(c0.politicos).id, U.pick(bs).id, [U.pick(ofs)], 'favor'); if (r.erro) console.log('neg erro', r.erro); } }
    const acs = PG.acoes.disponiveis(G);
    for (let k = 0; k < 6; k++) {
      const a = U.pick(acs); let arg;
      if (a.arg === 'grupo') arg = U.pick(PG.GRUPOS).id;
      else if (a.arg === 'partido' || a.arg === 'partido_coal') arg = U.pick(G.paises[pais].partidos).id;
      else if (a.arg === 'politica' || a.arg === 'politica_decreto') { const pol = U.pick(PG.POLITICAS); arg = { pol: pol.id, revogar: !!G.paises[pais].leis[pol.id] }; }
      else if (a.arg === 'politica_area') { const ps = PG.POLITICAS.filter(x => p.funcao && x.area === p.funcao.area); if (!ps.length) continue; const pol = U.pick(ps); arg = { pol: pol.id, revogar: !!G.paises[pais].leis[pol.id] }; }
      else if (a.arg === 'politica_ue') { const pol = U.pick(PG.POLITICAS_UE); arg = { pol: pol.id, revogar: false }; }
      else if (a.arg === 'projeto' || a.arg === 'negociacao') { const bs = G.paises[pais].projetos.filter(b => b.estado==='tramitando'); if (!bs.length) continue; arg = a.arg==='projeto' ? U.pick(bs).id : { bill: U.pick(bs).id, partido: U.pick(G.paises[pais].partidos).id, sentido: 'favor' }; }
      else if (a.arg === 'projeto_ue') { const bs = G.ue.projetos.filter(b => b.estado==='tramitando'); if (!bs.length) continue; arg = U.pick(bs).id; }
      else if (a.arg === 'local') arg = U.pick(PG.PROJETOS_LOCAIS).id;
      else if (a.arg === 'cargo_eletivo') { const cs = def.cargos.filter(c => c.acesso==='eleicao' && c.nivel >= PG.carreira.nivelMax(p)); if (!cs.length) continue; arg = U.pick(cs).id; }
      else if (a.arg === 'lei_vigente') { const bs = G.paises[pais].projetos.filter(b => b.estado === 'aprovada'); if (!bs.length) continue; arg = U.pick(bs).pol; }
      else if (a.arg === 'tema_cpi') arg = U.pick(PG.crise.TEMAS_CPI).id;
      else if (a.arg === 'npc_alvo') arg = U.pick(G.paises[pais].politicos).id;
      else if (a.arg === 'npc_dossie') arg = Object.keys(p.dossies || {})[0];
      else if (a.arg === 'ideo_partido') arg = p.ideo;
      else if (a.arg === 'vazamento') arg = { npc: Object.keys(p.dossies || {})[0], veiculo: U.pick(['tabloide', 'economico', 'referencia', 'tv', 'redes']) };
      else if (a.arg === 'politica_balao') arg = U.pick(PG.POLITICAS).id;
      else if (a.arg === 'movimento') arg = U.pick(PG.civil.movimentos(G.paises[pais])).nome;
      else if (a.arg === 'promessa') arg = U.pick(PG.sis.PROMESSAS).id;
      else if (a.arg === 'campanha') arg = U.pick(['comicio','tv','debate','porta','digital']);
      else if (a.arg === 'nomeacao') arg = { alvo: U.pick(['ministro','pres_casa','comissario']), area: U.pick(Object.keys(PG.AREAS)) };
      else if (a.arg === 'org') arg = U.pick(PG.ORGS).id;
      else if (a.arg === 'pais') arg = U.pick(PG.mundo.todos(G).filter(c => c.id !== pais)).id;
      else if (a.arg === 'orcamento') { arg = {}; PG.orc.AREAS.concat(PG.orc.RECEITAS).forEach(x => { if (U.chance(0.3)) arg[x.id] = U.rint(-3,3); }); }
      else if (a.arg === 'ministerio') { const cs = PG.elenco.candidatosMinistro(G, G.paises[pais]); arg = { area: U.pick(Object.keys(PG.AREAS)), npc: U.chance(0.2) || !cs.length ? 'tecnico' : U.pick(cs).id }; }
      else if (a.arg === 'regiao') arg = U.pick(PG.mapa.regioes(G.paises[pais])).id;
      if (['aposentar','trocar_partido','renunciar','def_delatar'].includes(a.id)) continue;
      PG.acoes.executar(G, a.id, arg);
    }
    (G.decisoes || []).filter(d => !d.feita).forEach(d => PG.crise.decidir(G, d.id, U.pick(d.opcoes).k));
    { const ct = G.paises[pais].corte; if (ct && ct.indicacao) PG.jud.indicar(G, U.rint(0, 3)); }
    PG.jogo.avancar(G);
  } catch (e) { erros++; console.log('ERRO t=' + G.t, e.stack.split('\n').slice(0,4).join(' | ')); if (erros > 5) break; }
}
const c = G.paises[pais], p = G.jogador;
console.log('\n== ' + def.nome + ' após ' + meses + ' meses (' + U.data(G.t) + ') ==');
for (const k of Object.keys(G.paises)) { const x = G.paises[k], e = x.eco; console.log(k.padEnd(3), 'cres', e.cres.toFixed(1).padStart(5), 'inf', e.inf.toFixed(1).padStart(5), 'des', e.des.toFixed(1).padStart(5), 'div', e.divida.toFixed(0).padStart(4), 'jur', e.juros.toFixed(1).padStart(5), 'def', e.deficit.toFixed(1).padStart(5), 'conf', e.conf.toFixed(0).padStart(3), 'aprov', x.aprov.toFixed(0).padStart(3), 'gov', x.gov.chefePartido, x.gov.chefe); }
for (const k of Object.keys(G.fundo)) { const x = G.fundo[k], e = x.eco; console.log(k.padEnd(3), 'cres', e.cres.toFixed(1).padStart(5), 'inf', e.inf.toFixed(1).padStart(5), 'des', e.des.toFixed(1).padStart(5), 'div', e.divida.toFixed(0).padStart(4), 'gov', x.gov.partido); }
console.log('BCE', G.global.bce.toFixed(2), 'mundo', G.global.cresMundo.toFixed(2));
console.log('Jogador:', PG.carreira.tituloAtual(p), '| pop', p.pop.toFixed(0), 'fama', p.fama.toFixed(0), 'prest', p.prest.toFixed(0), 'rep', p.rep.toFixed(0), 'lider', p.lider, 'fundos', p.fundos);
console.log('Histórico:', p.historico.map(h => PG.carreira.cargoDef(pais, h.cargo).titulo + ' ' + U.data(h.de) + '-' + U.data(h.ate)).join('; '));
console.log('Leis aprovadas do jogador:', p.leisAprovadas.length, '| leis em vigor:', Object.keys(c.leis).length, '| projetos:', c.projetos.length);
console.log('Registro (10):'); p.registro.slice(0, 10).forEach(r => console.log('  ', U.data(r.t), r.txt));
console.log('Notícias (12):'); G.noticias.slice(0, 12).forEach(n => console.log('  ', U.data(n.t), n.pais, n.txt));
console.log('Reais ainda ativos:', c.politicos.filter(n=>n.real).map(n=>n.nome+'('+PG.elenco.idade(G,n)+')').join(', '));
console.log('Governo:', c.gov.chefe, '| vice', c.gov.vice, '| ministros', c.gov.ministros.slice(0,4).map(m=>m.area+':'+m.nome).join(', '));
console.log('Políticos:', c.politicos.length, 'facções:', c.faccoes.map(f=>f.nome.slice(0,20)+':'+Math.round(f.rel)).join(', '));
console.log('Jornal (8):'); (G.jornal||[]).filter(n=>n.jogador).slice(0,8).forEach(n => console.log('  ', U.data(n.t), n.escopo, n.jornal, '|', n.manchete, '|', n.linha, n.tom));
console.log('Promessas:', (p.promessas||[]).map(x=>x.estado).join(','), '| provas', (p.provas||[]).length, '| investigação', JSON.stringify(p.investigacao));
console.log('Última eleição:', JSON.stringify(c.ultimaPres && c.ultimaPres.mapa && { cands: c.ultimaPres.mapa.cands, ev: c.ultimaPres.mapa.ev, regs: c.ultimaPres.mapa.regs.slice(0,6).map(r=>r.id+':'+r.v+':'+r.pct) }));
console.log('Orçamento:', JSON.stringify(c.orcAreas), c.orcamento);
console.log('Acontecimentos resolvidos:', evCount, '| temas recentes:', p.registro.slice(0,40).filter(r=>r.txt.includes(': ')).slice(0,6).map(r=>r.txt.slice(0,90)).join(' || '));
console.log('Acontecimentos europeus usados:', Object.keys(G.evUso||{}).filter(k=>/^(pt|fr|de|es|it|uk)_/.test(k)).join(', '));
console.log('Tamanho do save:', (JSON.stringify(G).length/1024).toFixed(0), 'KB', '| erros', erros);
console.log('Eleições arquivadas:', (G.eleicoesHist||[]).length); (G.eleicoesHist||[]).slice(0, 8).forEach(e => console.log('  ', U.data(e.t), e.titulo, '|', e.txt.slice(0, 140), e.jogador ? (e.ganhou ? '[VENCEU]' : '[PERDEU]') : ''));
console.log('Apurações guardadas:', (G.apuracoes||[]).length, (G.apuracoes||[]).map(a => a.titulo + ':' + a.frames.length + 'q').join(', '));
console.log('Corridas:', (G.corridas||[]).map(r => r.titulo + ' ' + r.modo + ' t' + r.t + ' pesq ' + r.pesq.length + (r.encerrada ? ' fim' : '')).join(' | '));
for (const k of Object.keys(G.paises)) { const m = G.paises[k].mkt; if (m) console.log('mercado', k, 'fx', m.fx.toFixed(2), 'bolsa', Math.round(m.bolsa), 'risco', Math.round(m.risco), '| protestos', Object.keys(G.paises[k].protestos||{}).length); }
console.log('Capital', Math.round(p.capital), 'cred', Math.round(p.cred), 'promessas', (p.promessasPub||[]).map(x=>x.id+':'+x.estado).join(','));
{ const ct = G.paises[pais].corte; if (ct) console.log('Corte:', ct.juizes.length, 'juízes, vagas', ct.vagas, '| decisões', ct.decisoes.map(d => d.resultado + ':' + d.nome.slice(0, 25)).slice(0, 6).join('; '), '| juízes', ct.juizes.map(z => z.nome.split(' ').slice(-1)[0] + (z.real ? '*' : '')).join(',')); }
{ const c = G.paises[pais]; console.log('CPIs:', (c.cpis||[]).map(x => x.nome.slice(0,30) + ':' + (x.resultado || (x.aberta ? 'aberta' : x.assin))).join(' | '), '| greves', (c.greves||[]).map(x=>x.grupo+':'+(x.resultado||'ativa')).join(','), '| crises', (c.crises||[]).map(x=>x.tipo+':'+(x.avaliacao||'em curso')).join(','), '| dossiês', Object.keys(p.dossies||{}).length, '| regs pendentes', Object.keys(c.leis).filter(k=>c.leis[k].reg).length); }
{ const c = G.paises[pais]; console.log('Vida:', 'líder', p.lider, '| equipe', Object.keys(p.equipe||{}).join(','), '| saúde', Math.round(p.saude||0), '| legado', JSON.stringify(PG.legado.calcula(G)).slice(0,120), '| contrato', c.contrato ? c.contrato.pontos.length + ' pontos, rompidos ' + c.contrato.rompidos.length : '-', '| partidos', c.partidos.length); }
console.log('Meta: conquistas', p.conquistas.map(x => x.id).join(','), '| relatórios', (G.relatorios||[]).length, '| marcos', (p.marcos||[]).slice(0,4).map(m=>m.txt.slice(0,50)).join(' ; '));
{ const re = /ironiza|rompe com o governo|muda de posição|não recua|compara|ataca a|chama jornalistas|insinua fraude|diz que a alta|chama a inflação|promete um corte|faz comentário|confunde dados|Ministério de .* sob/; const ns = G.noticias.filter(n => n.pais === pais && re.test(n.txt)); console.log('Atores:', ns.length, 'polêmicas no histórico |', ns.slice(0, 3).map(n => n.txt.slice(0, 110)).join(' || ')); }
