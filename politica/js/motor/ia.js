/* Camada de IA. Sem IA o jogo funciona com o motor procedural; com IA, jornais, políticos e leis reagem com texto e
   decisões geradas na hora. Provedores:
   - "Claude desta página": recurso sample do artifact no claude.ai (sem chave, pede permissão ao jogador)
   - Claude (Anthropic) pelo SDK oficial, Gemini, ChatGPT, OpenRouter, Groq, Ollama ou API compatível com a OpenAI,
     com a chave do próprio jogador, guardada só neste navegador. */
PG.ia = (function () {
  var CH = 'pg_ia_cfg_v1';
  var PROV = {
    pagina: { nome: 'Claude desta página', semChave: true },
    anthropic: { nome: 'Claude (Anthropic)', tipo: 'anthropic', modelo: 'claude-opus-5-5', dica: 'sk-ant-...' },
    gemini: { nome: 'Gemini (Google)', tipo: 'gemini', modelo: 'gemini-2.5-flash', dica: 'AIza...' },
    openai: { nome: 'ChatGPT (OpenAI)', tipo: 'openai', base: 'https://api.openai.com/v1', modelo: 'gpt-4o-mini', dica: 'sk-...' },
    openrouter: { nome: 'OpenRouter', tipo: 'openai', base: 'https://openrouter.ai/api/v1', modelo: 'google/gemini-2.5-flash', dica: 'sk-or-...' },
    groq: { nome: 'Groq', tipo: 'openai', base: 'https://api.groq.com/openai/v1', modelo: 'llama-3.3-70b-versatile', dica: 'gsk_...' },
    ollama: { nome: 'Ollama (local)', tipo: 'openai', base: 'http://localhost:11434/v1', modelo: 'llama3.1', semChave: true },
    custom: { nome: 'Outra API compatível com OpenAI', tipo: 'openai', base: '', modelo: '', semChave: true }
  };
  var cfg = { ativo: false, provedor: 'pagina', chaves: {}, modelos: {}, bases: {}, leisNPC: true, usos: { mestre: true, conversa: true, jornais: true, leis: true, repercussao: true, leisNPC: true }, limiteMes: 40 };
  try { var s = localStorage.getItem(CH); if (s) { var o = JSON.parse(s); for (var k in o) cfg[k] = o[k]; } } catch (e) { /* sem armazenamento */ }
  cfg.usos = cfg.usos || { conversa: true, jornais: true, leis: true, repercussao: true, leisNPC: cfg.leisNPC !== false };
  if (cfg.usos.mestre == null) cfg.usos.mestre = true;
  if (cfg.limiteMes === 30) cfg.limiteMes = 40;
  function salvar() { try { localStorage.setItem(CH, JSON.stringify(cfg)); } catch (e) { /* ok */ } }

  var samplePromessa = null, sampleNegado = false;
  function sample() {
    if (!window.claude || !window.claude.use) return Promise.resolve(null);
    if (!samplePromessa) samplePromessa = window.claude.use('sample').catch(function () { return null; });
    return samplePromessa;
  }
  var paginaDisponivel = false;
  sample().then(function (s) {
    paginaDisponivel = !!s;
    var salvo = null; try { salvo = localStorage.getItem(CH); } catch (e) { /* ok */ }
    if (s && !salvo) { cfg.ativo = true; cfg.provedor = 'pagina'; }
    if (PG.ui && PG.G) PG.ui.render();
  });

  function pronto() {
    if (!cfg.ativo) return false;
    var p = PROV[cfg.provedor]; if (!p) return false;
    if (cfg.provedor === 'pagina') return paginaDisponivel && !sampleNegado;
    if (cfg.provedor === 'custom' && !cfg.bases.custom) return false;
    return p.semChave || !!cfg.chaves[cfg.provedor];
  }
  var ultimoErro = '', usoMes = { t: -1, n: 0 };
  function usa(k) { return pronto() && (!cfg.usos || cfg.usos[k] !== false); }
  function rotulo() { if (!pronto()) return 'IA desligada'; var p = PROV[cfg.provedor]; return p.nome + (cfg.modelos[cfg.provedor] ? ' · ' + cfg.modelos[cfg.provedor] : ''); }

  var SISTEMA = 'Você é o motor narrativo de um simulador político realista chamado Mandato. Responda sempre em português (use o idioma e o estilo de cada jornal ou político quando pedido, mas o JSON é sempre válido). ' +
    'Seja fiel ao funcionamento real da política de cada país, a interesses de grupos, a linhas editoriais e ao comportamento verossímil de políticos. Não invente fatos sobre pessoas reais: todos os políticos do jogo são fictícios. ' +
    'Responda SOMENTE com um objeto JSON válido, sem texto antes ou depois.';

  function extrairJSON(t) {
    if (!t) throw new Error('vazio');
    try { return JSON.parse(t); } catch (e) { /* segue */ }
    var m = t.match(/```(?:json)?\s*([\s\S]*?)```/); if (m) { try { return JSON.parse(m[1]); } catch (e2) { /* segue */ } }
    var i = t.indexOf('{'), j = t.lastIndexOf('}');
    if (i >= 0 && j > i) return JSON.parse(t.slice(i, j + 1));
    throw new Error('A IA não devolveu JSON.');
  }

  // fila: uma chamada por vez, para não estourar limites
  var fila = Promise.resolve(), emAndamento = 0, ouvintes = [];
  function avisar() { ouvintes.forEach(function (f) { try { f(emAndamento); } catch (e) { /* ok */ } }); }
  function aoMudar(f) { ouvintes.push(f); }

  function json(prompt, opts) {
    opts = opts || {};
    if (!pronto()) return Promise.reject(new Error('IA desligada'));
    var t = PG.G ? PG.G.t : 0; if (usoMes.t !== t) usoMes = { t: t, n: 0 };
    if (cfg.limiteMes && usoMes.n >= cfg.limiteMes) return Promise.reject(new Error('Limite de ' + cfg.limiteMes + ' chamadas de IA por mês do jogo atingido (mude em Ajustes).'));
    usoMes.n++;
    emAndamento++; avisar();
    var tarefa = fila.then(function () { return chamar(prompt, opts); });
    fila = tarefa.catch(function () { /* mantém a fila viva */ });
    return tarefa.then(function (tx) { emAndamento--; avisar(); ultimoErro = ''; return extrairJSON(tx); }, function (e) { emAndamento--; ultimoErro = (e && e.message) || String(e); avisar(); throw e; });
  }

  function chamar(prompt, opts) {
    var id = cfg.provedor, p = PROV[id];
    if (id === 'pagina') {
      return sample().then(function (s) {
        if (!s) throw new Error('IA da página indisponível');
        return s(SISTEMA + '\n\n' + prompt, { modelTier: opts.rapido ? 'quick' : 'default', cache: false }).then(function (r) { return r.text; }, function (e) {
          if (e && (e.code === 'not_granted' || e.code === 'sampling_disabled')) { sampleNegado = true; }
          throw new Error(e && e.code ? 'IA: ' + e.code : 'Falha na IA');
        });
      });
    }
    var modelo = cfg.modelos[id] || p.modelo;
    if (p.tipo === 'anthropic') return chamarAnthropic(modelo, prompt);
    if (p.tipo === 'gemini') {
      return fetch('https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(modelo) + ':generateContent', {
        method: 'POST', headers: { 'content-type': 'application/json', 'x-goog-api-key': cfg.chaves.gemini },
        body: JSON.stringify({ systemInstruction: { parts: [{ text: SISTEMA }] }, contents: [{ role: 'user', parts: [{ text: prompt }] }], generationConfig: { responseMimeType: 'application/json' } })
      }).then(resposta).then(function (j) { return ((j.candidates || [])[0] || {}).content.parts.map(function (x) { return x.text || ''; }).join(''); });
    }
    var base = (id === 'custom' ? cfg.bases.custom : p.base).replace(/\/+$/, '');
    var h = { 'content-type': 'application/json' }; if (cfg.chaves[id]) h.authorization = 'Bearer ' + cfg.chaves[id];
    return fetch(base + '/chat/completions', { method: 'POST', headers: h, body: JSON.stringify({ model: modelo, messages: [{ role: 'system', content: SISTEMA }, { role: 'user', content: prompt }] }) })
      .then(resposta).then(function (j) { return j.choices[0].message.content; });
  }
  function resposta(r) { if (!r.ok) return r.text().then(function (t) { throw new Error('Erro ' + r.status + ' do provedor de IA. ' + t.slice(0, 160)); }); return r.json(); }

  // Claude pelo SDK oficial da Anthropic (o mesmo que o Datum usa, em vendor/)
  var sdk = null;
  var COM_FALLBACK = /^claude-(fable-5-[12]|mythos-5-[12]|opus-5(-5)?|sonnet-5-5)$/;
  function chamarAnthropic(modelo, prompt) {
    if (!sdk) sdk = import(new URL('../vendor/anthropic-sdk.js', document.baseURI).href);
    return sdk.then(function (m) {
      var Anthropic = m.Anthropic || m.default;
      var cliente = new Anthropic({ apiKey: cfg.chaves.anthropic, dangerouslyAllowBrowser: true });
      var req = { model: modelo, max_tokens: 16000, system: SISTEMA, output_config: { effort: 'low' }, messages: [{ role: 'user', content: prompt }] };
      if (COM_FALLBACK.test(modelo)) { req.betas = ['server-side-fallback-2026-07-01']; req.fallbacks = 'default'; }
      return cliente.beta.messages.create(req).then(function (r) {
        if (r.stop_reason === 'refusal') throw new Error('O modelo recusou este pedido.');
        return r.content.filter(function (b) { return b.type === 'text'; }).map(function (b) { return b.text; }).join('');
      }, function (e) {
        if (e instanceof Anthropic.AuthenticationError) throw new Error('Chave da Anthropic inválida.');
        if (e instanceof Anthropic.RateLimitError) throw new Error('Limite de uso da Anthropic atingido. Aguarde.');
        if (e instanceof Anthropic.APIConnectionError) throw new Error('Sem conexão com a Anthropic.');
        if (e instanceof Anthropic.APIError) throw new Error('Erro ' + (e.status || '?') + ' da API da Anthropic.');
        throw e;
      });
    });
  }

  function testar() { return json('Responda com {"ok": true}', { rapido: true }); }

  var SUGESTOES = { anthropic: ['claude-opus-5-5', 'claude-sonnet-5-5', 'claude-haiku-5-5'], gemini: ['gemini-2.5-flash', 'gemini-2.5-pro', 'gemini-2.5-flash-lite'], openai: ['gpt-4o-mini', 'gpt-4.1-mini', 'gpt-4.1'],
    openrouter: ['google/gemini-2.5-flash', 'anthropic/claude-sonnet-4.5', 'openai/gpt-4o-mini', 'meta-llama/llama-3.3-70b-instruct'], groq: ['llama-3.3-70b-versatile', 'openai/gpt-oss-120b'], ollama: ['llama3.1', 'qwen2.5'], custom: [] };
  return { SUGESTOES: SUGESTOES, usa: usa, ultimoErro: function () { return ultimoErro; }, usoMes: function () { return usoMes.n; }, PROV: PROV, cfg: cfg, salvar: salvar, pronto: pronto, rotulo: rotulo, json: json, testar: testar, aoMudar: aoMudar,
    paginaDisponivel: function () { return paginaDisponivel; }, ocupada: function () { return emAndamento; } };
})();
