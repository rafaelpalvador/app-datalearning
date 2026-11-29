/* Acontecimentos. Nada é determinístico:
   - o texto sorteia nomes, cidades, valores e empresas a cada vez ({cidade}, {npc}, {valor}...);
   - cada opção tem vários desfechos possíveis; o peso de cada desfecho muda com reputação, prestígio, notoriedade,
     popularidade e relação com o partido (mods) e com a sorte;
   - alguns desfechos agendam desdobramentos meses depois (seguir: [id, meses]).
   Papéis: qualquer · mandato · leg · exec · chefe · ministro · local · candidato · oposicao · governo · sem
   Tokens só de personagens fictícios: {npc} {empresa} {prefeito}. {rival} e {aliado} podem ser pessoas reais, por isso nunca aparecem em crimes. */
(function () {
  function E(o) { return o; }
  function O(txt, res) { return { txt: txt, res: res }; }
  function R(peso, mods, txt, ef, seguir) { return { peso: peso, mods: mods || {}, txt: txt, ef: ef || {}, seguir: seguir || null }; }

  PG.EVENTOS = [
    // ===================== ECONOMIA =====================
    E({ id: 'caminhoneiros', tema: 'economia', papeis: ['mandato'], peso: 2, titulo: 'Greve dos caminhoneiros',
      texto: 'Caminhoneiros bloqueiam rodovias em {n} estados contra o preço do diesel. Postos de {cidade} já estão sem combustível e supermercados racionam produtos, como na greve de 2018.',
      opcoes: [
        O('Defender subsídio ao diesel', [R(5, { prest: 1 }, 'Os bloqueios perdem força e você vira referência da categoria, mas economistas criticam o custo.', { grupos: { trab: 4, merc: -6, agro: 3 }, fama: 3, mercado: -3 }), R(3, {}, 'O governo ignora a proposta e a greve continua; você fica sem resultado concreto.', { fama: 1, pop: -1 })]),
        O('Exigir desbloqueio imediato das estradas', [R(4, { rep: 1 }, 'A classe média aplaude a firmeza; caminhoneiros te chamam de traidor nas redes.', { grupos: { media: 4, trab: -5 }, fama: 3 }), R(3, {}, 'A polícia desbloqueia à força, há confronto e imagens fortes rodam o país.', { pop: -3, rep: -2, noticia: { txt: 'Confronto em desbloqueio de rodovia gera críticas a {nome}.', valencia: -1 } })]),
        O('Propor mesa de negociação com o setor', [R(5, { prest: 1.5 }, 'Você media um acordo provisório e sai fortalecido.', { prest: 4, fama: 4, grupos: { trab: 2, empr: 2 }, noticia: { txt: '{nome} costura acordo que encerra bloqueios em rodovias.', valencia: 1 } }), R(3, {}, 'As lideranças não reconhecem sua mediação e a greve segue.', { prest: -1 })])
      ] }),
    E({ id: 'dolar', tema: 'economia', papeis: ['mandato'], peso: 1.5, cond: function (G, p, c) { return c.eco.conf < 55 || c.eco.inf > c.par.meta + 1; }, titulo: 'Dólar dispara e mercado entra em pânico',
      texto: 'O câmbio sobe {pct}% em uma semana e os juros futuros disparam depois de dúvidas sobre as contas públicas. Analistas falam em "crise de confiança".',
      opcoes: [
        O('Defender corte de gastos imediato', [R(5, { prest: 1 }, 'O mercado se acalma um pouco; servidores e movimentos sociais reagem mal.', { mercado: 6, grupos: { merc: 6, serv: -5, pobres: -3 } }), R(2, {}, 'A fala é vista como oportunismo e não muda nada no câmbio.', { rep: -2 })]),
        O('Culpar a especulação financeira', [R(4, {}, 'A base aplaude; o mercado piora e colunistas econômicos te criticam.', { grupos: { trab: 4, pobres: 2, merc: -6 }, mercado: -4, fama: 3 }), R(3, { rep: 1 }, 'O discurso pega e vira bandeira de quem critica os juros altos.', { pop: 3, fama: 4 })]),
        O('Ficar em silêncio e esperar', [R(6, {}, 'Ninguém nota sua ausência.', {}), R(2, {}, 'Jornalistas cobram sua posição e você parece perdido.', { fama: -1, prest: -1 })])
      ] }),
    E({ id: 'fabrica', tema: 'economia', papeis: ['mandato'], peso: 2, titulo: 'Fábrica fecha e demite {mil} mil',
      texto: 'A {empresa}, maior empregadora de {cidade}, anuncia o fechamento da fábrica e a transferência da produção para o exterior. São {mil} mil demissões.',
      opcoes: [
        O('Propor incentivo fiscal para a empresa ficar', [R(4, { prest: 1 }, 'A empresa aceita negociar e mantém metade da produção.', { grupos: { trab: 5, empr: 4 }, pop: 3, fama: 3 }), R(3, {}, 'A empresa pega o incentivo de outro estado e vai embora mesmo assim.', { pop: -2, grupos: { trab: -2 } }), R(1, {}, 'O incentivo vira escândalo: a empresa tinha dívidas bilionárias com o fisco.', { rep: -4, noticia: { txt: 'Incentivo defendido por {nome} beneficiaria empresa devedora.', valencia: -1 } })]),
        O('Liderar protesto com os metalúrgicos', [R(5, {}, 'A imagem de você no portão da fábrica viraliza.', { grupos: { trab: 7, empr: -4 }, fama: 5 }), R(2, {}, 'Os trabalhadores acham que você está usando a tragédia deles.', { grupos: { trab: -2 }, rep: -2 })]),
        O('Propor programa de requalificação profissional', [R(5, { prest: 1 }, 'A proposta é bem recebida, mas leva meses para sair do papel.', { prest: 2, grupos: { trab: 2, jovens: 2 } }), R(2, {}, 'Os demitidos dizem que curso não paga aluguel.', { pop: -2 })])
      ] }),
    E({ id: 'inflacao_comida', tema: 'economia', papeis: ['mandato'], peso: 1.5, cond: function (G, p, c) { return c.eco.inf > c.par.meta; }, titulo: 'Preço do arroz e do feijão explode',
      texto: 'O preço da cesta básica sobe {pct}% em três meses em {cidade}. Supermercados limitam compras por cliente e a reportagem de capa mostra famílias trocando proteína por ovo.',
      opcoes: [
        O('Defender estoques reguladores públicos', [R(5, {}, 'Movimentos sociais apoiam; o agronegócio reclama de intervenção.', { grupos: { pobres: 5, agro: -5 }, fama: 2 }), R(2, { prest: 1 }, 'A ideia ganha força e entra na pauta do Congresso.', { prest: 3, grupos: { pobres: 4 } })]),
        O('Defender corte de impostos sobre alimentos', [R(5, {}, 'Proposta popular, apoiada por quase todos os partidos.', { pop: 3, grupos: { pobres: 3, media: 3 } }), R(2, {}, 'A Fazenda diz que a conta não fecha e seus colegas te chamam de populista.', { prest: -2, mercado: -2 })]),
        O('Atacar os supermercados nas redes', [R(3, {}, 'O vídeo bomba e a associação de supermercados ameaça processar.', { fama: 6, grupos: { empr: -4, pobres: 3 } }), R(3, {}, 'Ninguém liga e o vídeo some no algoritmo.', {})])
      ] }),
    E({ id: 'privatizar_agua', tema: 'economia', papeis: ['mandato'], peso: 1, titulo: 'Leilão da companhia de água',
      texto: 'O governo de {estado} quer vender a companhia de saneamento. A {empresa} é a favorita. Sindicatos prometem greve; investidores dizem que só assim o esgoto chega às periferias.',
      opcoes: [
        O('Apoiar a privatização com metas de universalização', [R(5, {}, 'O mercado e parte da imprensa aplaudem; o sindicato te declara inimigo.', { grupos: { merc: 5, empr: 4, serv: -6 }, prest: 1 }), R(2, {}, 'Meses depois a empresa aumenta a tarifa em 30% e a conta cai no seu colo.', { pop: -4 }, ['tarifa_agua', 6])]),
        O('Defender a empresa pública', [R(5, {}, 'Os servidores fazem ato em sua homenagem.', { grupos: { serv: 6, merc: -4 }, fama: 2 }), R(2, {}, 'Você é lembrado de que a estatal não leva esgoto a 40% da cidade.', { prest: -2 })]),
        O('Propor plebiscito', [R(4, { fama: 1 }, 'A ideia agrada a quase todos e adia a decisão.', { pop: 3, prest: 1 }), R(3, {}, 'O governo diz que é manobra protelatória e a proposta morre.', { prest: -1 })])
      ] }),
    E({ id: 'tarifa_agua', tema: 'economia', papeis: ['mandato'], peso: 0, titulo: 'Conta de água sobe 30%',
      texto: 'Depois da privatização que você apoiou, a nova operadora reajusta a tarifa em 30% em {cidade}. A oposição lembra seus discursos.',
      opcoes: [
        O('Cobrar a agência reguladora', [R(5, { rep: 1 }, 'A agência abre processo contra a empresa.', { pop: 2, rep: 2 }), R(3, {}, 'A agência diz que o reajuste está no contrato.', { pop: -2 })]),
        O('Defender o contrato', [R(4, {}, 'Coerente, mas impopular.', { pop: -4, grupos: { merc: 3 } }), R(2, {}, 'Investidores elogiam sua firmeza.', { prest: 2, pop: -2 })])
      ] }),

    // ===================== DESASTRES =====================
    E({ id: 'enchente', tema: 'desastre', papeis: ['mandato'], peso: 1.5, titulo: 'Enchente em {cidade}',
      texto: 'Uma chuva de {mm} mm em 24 horas deixa {mil} mil desabrigados em {cidade}. A Defesa Civil está sem barcos e voluntários improvisam resgates com jet-skis.',
      opcoes: [
        O('Ir ao local e ajudar nos resgates', [R(5, { rep: 1 }, 'As imagens de você com água na cintura emocionam o país.', { pop: 5, fama: 5, pa: -1 }), R(2, {}, 'Moradores te acusam de fazer palanque em cima da tragédia.', { pop: -2, fama: 3, pa: -1 })]),
        O('Destinar emendas e cobrar verba federal', [R(5, { prest: 1 }, 'O dinheiro chega em semanas e os prefeitos agradecem.', { pop: 3, prest: 2, grupos: { pobres: 3 } }), R(2, {}, 'A burocracia trava o repasse por meses.', { pop: -1 })]),
        O('Cobrar responsabilidade por falta de prevenção', [R(4, {}, 'A crítica pega: o plano de drenagem estava parado havia anos.', { fama: 4, prest: 2 }), R(3, {}, 'Dizem que não é hora de política.', { pop: -3 })])
      ] }),
    E({ id: 'queimadas', tema: 'desastre', papeis: ['mandato'], peso: 1.2, titulo: 'Fumaça das queimadas cobre o país',
      texto: 'Focos de incêndio batem recorde e a fumaça escurece o céu de {cidade}. Pesquisadores apontam fogo criminoso para abrir pasto; o agronegócio fala em seca.',
      opcoes: [
        O('Exigir punição dos incendiários', [R(5, {}, 'Ambientalistas e jovens aplaudem; a bancada ruralista te isola.', { grupos: { verdes: 7, jovens: 3, agro: -6 } }), R(2, { prest: 1 }, 'Sua proposta vira operação conjunta e prende grileiros.', { prest: 3, grupos: { verdes: 6 } })]),
        O('Defender os produtores e culpar a seca', [R(5, {}, 'O agro agradece; a imprensa internacional te cita negativamente.', { grupos: { agro: 7, verdes: -7 }, prest: -1 }), R(2, {}, 'Satélites mostram fogo em área de grilagem e você fica exposto.', { rep: -4 })]),
        O('Propor brigadas permanentes de combate ao fogo', [R(6, {}, 'Proposta de consenso, aprovada em comissão.', { prest: 2, grupos: { verdes: 3, agro: 1 } }), R(1, {}, 'Fica no papel.', {})])
      ] }),
    E({ id: 'apagao', tema: 'desastre', papeis: ['mandato'], peso: 1, titulo: 'Apagão atinge {n} estados',
      texto: 'Uma falha numa linha de transmissão deixa milhões sem luz por {h} horas. Hospitais funcionam com geradores e o metrô de {cidade} para.',
      opcoes: [
        O('Cobrar a agência reguladora e as concessionárias', [R(5, {}, 'A investigação aponta falta de manutenção.', { prest: 2, fama: 3 }), R(2, {}, 'A causa foi um raio; sua cobrança soa precipitada.', { prest: -1 })]),
        O('Propor CPI do setor elétrico', [R(4, {}, 'A CPI ganha assinaturas e você ganha holofote.', { fama: 5, prest: 2 }, ['cpi_eletrica', 3]), R(3, {}, 'Faltam assinaturas e a CPI não sai.', { prest: -1 })]),
        O('Defender investimento em energia descentralizada', [R(5, {}, 'A proposta agrada ambientalistas e o setor solar.', { grupos: { verdes: 4, empr: 2 } }), R(2, {}, 'Críticos dizem que não resolve o problema.', {})])
      ] }),
    E({ id: 'cpi_eletrica', tema: 'legislativo', papeis: ['leg'], peso: 0, titulo: 'CPI do setor elétrico ouve executivos',
      texto: 'A CPI que você ajudou a criar convoca diretores da {empresa}. Um deles chega com 12 advogados.',
      opcoes: [
        O('Fazer perguntas duras ao vivo', [R(4, { prest: 1 }, 'Seu corte viraliza e o executivo se contradiz.', { fama: 6, prest: 3 }), R(3, {}, 'Ele responde tecnicamente e você parece despreparado.', { fama: 2, prest: -2 })]),
        O('Pedir quebra de sigilo da empresa', [R(4, {}, 'Aprovada: aparecem contratos superfaturados.', { prest: 4, rep: 2, noticia: { txt: 'CPI encontra superfaturamento em contratos de transmissão.', valencia: 1 } }), R(3, {}, 'O pedido é derrubado por aliados da empresa.', { prest: -1 })])
      ] }),
    E({ id: 'dengue', tema: 'saude', papeis: ['mandato'], peso: 1.2, titulo: 'Epidemia de dengue lota hospitais',
      texto: '{cidade} decreta emergência com {mil} mil casos de dengue. Faltam leitos e a fila no pronto-socorro passa de oito horas.',
      opcoes: [
        O('Pedir vacinação em massa', [R(5, {}, 'A proposta é popular, mas faltam doses.', { pop: 3, grupos: { pobres: 3 } }), R(2, { prest: 1 }, 'O Ministério antecipa um lote extra.', { pop: 4, prest: 2 })]),
        O('Organizar mutirão contra criadouros', [R(5, {}, 'Mobiliza voluntários e a imprensa local cobre.', { pop: 3, fama: 2, pa: -1 }), R(2, {}, 'Pouca gente aparece e o mutirão vira piada.', { pop: -1, pa: -1 })]),
        O('Culpar a gestão local', [R(3, {}, 'Pega bem entre opositores do prefeito.', { fama: 3, grupos: { media: 2 } }), R(4, {}, 'Soa oportunista no meio da emergência.', { pop: -3 })])
      ] }),

    // ===================== SEGURANÇA =====================
    E({ id: 'rebeliao', tema: 'seguranca', papeis: ['mandato'], peso: 1.2, titulo: 'Rebelião em presídio de {estado}',
      texto: 'Presos tomam um presídio superlotado e fazem agentes reféns. A facção que controla o pavilhão divulga vídeo com exigências.',
      opcoes: [
        O('Defender intervenção imediata da polícia', [R(4, {}, 'A retomada é rápida, mas termina com mortos.', { grupos: { media: 3, relig: 2, jovens: -3 }, rep: -1, noticia: { txt: 'Retomada de presídio termina com mortos; {nome} defendeu a ação.', valencia: -0.5 } }), R(3, {}, 'A retomada sem vítimas é celebrada.', { pop: 3, grupos: { media: 4 } })]),
        O('Defender negociação para salvar os reféns', [R(5, { prest: 1 }, 'Os reféns são libertados após 30 horas.', { pop: 2, prest: 2 }), R(2, {}, 'A negociação se arrasta e você é acusado de fraqueza.', { grupos: { media: -3, relig: -2 } })]),
        O('Propor mutirão judicial contra a superlotação', [R(4, {}, 'Juristas apoiam; parte do eleitorado vê como "soltar bandido".', { grupos: { jovens: 3, media: -3 }, prest: 1 }), R(3, {}, 'A proposta passa despercebida.', {})])
      ] }),
    E({ id: 'chacina', tema: 'seguranca', papeis: ['mandato'], peso: 1.2, titulo: 'Operação policial termina com {n} mortos',
      texto: 'Uma operação contra o tráfico numa comunidade de {cidade} termina com {n} mortos. Moradores dizem que havia inocentes entre eles; a polícia diz que todos reagiram.',
      opcoes: [
        O('Defender a polícia', [R(5, {}, 'Policiais e eleitores conservadores agradecem.', { grupos: { relig: 4, media: 3, jovens: -5, pobres: -3 }, fama: 2 }), R(2, {}, 'Perícia mostra tiros pelas costas e sua fala volta a circular.', { rep: -5 })]),
        O('Cobrar investigação independente', [R(5, {}, 'Organizações de direitos humanos te apoiam; a bancada da bala te ataca.', { grupos: { jovens: 4, pobres: 3, relig: -3 } }), R(2, {}, 'Sindicatos de policiais pedem sua cassação nas redes.', { fama: 4, pop: -2 })]),
        O('Visitar as famílias das vítimas', [R(4, { rep: 1 }, 'O gesto comove e vira reportagem.', { pop: 3, rep: 2, pa: -1 }), R(3, {}, 'É hostilizado por parte dos moradores.', { pa: -1, pop: -1 })])
      ] }),
    E({ id: 'hacker', tema: 'seguranca', papeis: ['mandato'], peso: 0.8, titulo: 'Ataque hacker vaza dados de milhões',
      texto: 'Um grupo criminoso invade sistemas do governo e vaza dados de {mil} milhões de cidadãos, incluindo os seus. Pede resgate em criptomoedas.',
      opcoes: [
        O('Propor lei de cibersegurança', [R(5, { prest: 1 }, 'Especialistas elogiam e o projeto ganha apoio.', { prest: 3 }), R(2, {}, 'Big techs fazem lobby e o texto é desidratado.', { prest: 1 })]),
        O('Cobrar o ministro responsável', [R(5, {}, 'A cobrança tem eco na imprensa.', { fama: 3 }), R(2, {}, 'O governo diz que o vazamento veio de uma terceirizada contratada em gestão anterior.', {})])
      ] }),
    E({ id: 'faccao', tema: 'seguranca', papeis: ['mandato'], peso: 0.8, titulo: 'Ameaça de facção criminosa',
      texto: 'Seu gabinete recebe um bilhete anônimo: se você continuar falando de uma facção que domina bairros de {cidade}, "vai ter troco".',
      opcoes: [
        O('Denunciar publicamente e pedir proteção', [R(5, {}, 'Recebe escolta e solidariedade de todos os partidos.', { fama: 5, pop: 3, rep: 2 }), R(2, {}, 'A escolta atrasa e você passa semanas com medo.', { fama: 3, pa: -1 })]),
        O('Moderar o discurso em silêncio', [R(5, {}, 'As ameaças param.', {}), R(2, {}, 'Um jornalista descobre e insinua que você cedeu.', { rep: -3 })]),
        O('Intensificar a cobrança', [R(3, { rep: 1 }, 'Vira referência nacional no combate ao crime organizado.', { fama: 7, prest: 3, grupos: { media: 4 } }), R(2, {}, 'Seu escritório regional é alvo de tiros durante a madrugada. Ninguém se fere.', { fama: 6, pop: 3, pa: -1 })])
      ] }),

    // ===================== SOCIAL =====================
    E({ id: 'professores', tema: 'social', papeis: ['mandato'], peso: 1.2, titulo: 'Greve de professores chega ao 40º dia',
      texto: 'Professores da rede estadual de {estado} estão em greve há 40 dias por reajuste. Pais reclamam e o ano letivo está ameaçado.',
      opcoes: [
        O('Apoiar a greve', [R(5, {}, 'Os professores te aplaudem em assembleia.', { grupos: { serv: 6, jovens: 3, media: -3 } }), R(2, {}, 'Pais te acusam de não se importar com as crianças.', { grupos: { media: -4 } })]),
        O('Defender reposição das aulas e fim da greve', [R(5, {}, 'Pais aprovam; o sindicato te critica.', { grupos: { media: 3, serv: -5 } }), R(2, { prest: 1 }, 'Sua proposta de calendário vira base do acordo.', { prest: 3, grupos: { serv: 1, media: 3 } })]),
        O('Mediar com o governo estadual', [R(4, { prest: 1.5 }, 'Acordo fechado com reajuste escalonado.', { prest: 4, fama: 3 }), R(3, {}, 'Nenhum dos lados confia em você.', { prest: -2 })])
      ] }),
    E({ id: 'ocupacao', tema: 'social', papeis: ['mandato'], peso: 1, titulo: 'Ocupação de terra em {estado}',
      texto: 'Um movimento de sem-terra ocupa uma fazenda de {valor} mil hectares que dizem ser improdutiva. O fazendeiro pede reintegração de posse e fala em "invasão".',
      opcoes: [
        O('Apoiar a reforma agrária na área', [R(5, {}, 'Os movimentos sociais te recebem como aliado.', { grupos: { pobres: 4, agro: -7 } }), R(2, {}, 'Um laudo mostra que a fazenda era produtiva e você fica exposto.', { rep: -3, grupos: { agro: -4 } })]),
        O('Defender a reintegração de posse', [R(5, {}, 'A bancada ruralista te agradece.', { grupos: { agro: 7, pobres: -4 } }), R(2, {}, 'A reintegração termina em conflito e feridos.', { rep: -2, pop: -2 })]),
        O('Propor mesa de conciliação com o Incra', [R(5, { prest: 1 }, 'As famílias são assentadas em outra área, sem conflito.', { prest: 3, grupos: { pobres: 2, agro: 1 } }), R(2, {}, 'Nenhum dos lados aceita.', {})])
      ] }),
    E({ id: 'indigenas', tema: 'social', papeis: ['mandato'], peso: 1, paises: ['br'], titulo: 'Indígenas acampam em Brasília',
      texto: 'Milhares de indígenas acampam na Esplanada contra o marco temporal das terras. A bancada ruralista quer votar a tese esta semana.',
      opcoes: [
        O('Ir ao acampamento e se posicionar contra o marco', [R(5, {}, 'Ambientalistas e a imprensa internacional te destacam.', { grupos: { verdes: 6, jovens: 3, agro: -6 }, fama: 3 }), R(2, {}, 'Vira alvo de campanha da bancada ruralista.', { grupos: { agro: -6 }, fama: 4 })]),
        O('Defender o marco temporal', [R(5, {}, 'O agro te apoia; ONGs te denunciam no exterior.', { grupos: { agro: 7, verdes: -7 } }), R(2, {}, 'O Supremo decide contra o marco e você fica do lado derrotado.', { prest: -2 })]),
        O('Defender indenização aos produtores e demarcação', [R(4, { prest: 1 }, 'A proposta de meio-termo ganha apoio no centro.', { prest: 3 }), R(3, {}, 'Os dois lados rejeitam.', { prest: -1 })])
      ] }),
    E({ id: 'protesto_jovens', tema: 'social', papeis: ['mandato'], peso: 1, titulo: 'Jovens tomam as ruas',
      texto: 'Um aumento de R$ 0,{cent} na tarifa de ônibus de {cidade} vira protesto com {mil} mil pessoas, que logo passa a pedir "tudo": saúde, educação, fim da corrupção. Lembra junho de 2013.',
      opcoes: [
        O('Ir às ruas com os manifestantes', [R(4, {}, 'É bem recebido e aparece no meio da multidão.', { grupos: { jovens: 7 }, fama: 4 }), R(3, {}, 'É vaiado: "nenhum partido nos representa".', { grupos: { jovens: -3 }, fama: 4 })]),
        O('Propor tarifa zero financiada pelo estado', [R(4, {}, 'A proposta vira bandeira do movimento.', { grupos: { jovens: 6, pobres: 3, merc: -3 } }), R(3, {}, 'Técnicos mostram que a conta não fecha.', { prest: -2 })]),
        O('Condenar o vandalismo', [R(4, {}, 'Comerciantes e a classe média concordam.', { grupos: { media: 4, jovens: -5 } }), R(3, {}, 'A polícia reprime com violência e sua fala envelhece mal.', { rep: -3 })])
      ] }),
    E({ id: 'racismo', tema: 'social', papeis: ['mandato'], peso: 0.8, titulo: 'Caso de racismo em supermercado',
      texto: 'Um homem negro é espancado até a morte por seguranças de um supermercado em {cidade}. O vídeo comove o país.',
      opcoes: [
        O('Propor lei que responsabiliza empresas pela segurança terceirizada', [R(5, {}, 'A proposta ganha apoio amplo.', { prest: 3, pop: 3 }), R(2, {}, 'Empresas fazem lobby e o texto é engavetado.', { prest: 1 })]),
        O('Ir ao velório e acompanhar a família', [R(5, { rep: 1 }, 'O gesto é lembrado com respeito.', { pop: 3, rep: 3, pa: -1 }), R(2, {}, 'Parte da família pede que políticos se afastem.', { pa: -1 })])
      ] }),

    // ===================== CORRUPÇÃO DE TERCEIROS (sempre fictícios) =====================
    E({ id: 'aliado_preso', tema: 'corrupcao', papeis: ['mandato'], peso: 1.5, titulo: 'Aliado seu é preso',
      texto: '{npc}, ex-assessor que trabalhou na sua campanha, é preso na Operação {operacao} acusado de cobrar propina de empresas de ônibus de {cidade}.',
      opcoes: [
        O('Romper publicamente com ele', [R(5, { rep: 1 }, 'A imprensa registra sua rapidez.', { rep: 3, partido: -2 }), R(2, {}, 'Ele se sente traído e ameaça "contar tudo".', { rep: 1, risco: 0.03 }, ['assessor_delacao', 4])]),
        O('Defender a presunção de inocência', [R(4, {}, 'Juristas concordam; seus adversários dizem que você protege corrupto.', { rep: -3 }), R(3, {}, 'Ele é solto por falta de provas e agradece seu apoio.', { rep: 1 })]),
        O('Dizer que mal o conhecia', [R(3, {}, 'A versão cola.', {}), R(4, {}, 'Fotos de vocês juntos em churrascos aparecem nas redes.', { rep: -5, fama: 3, noticia: { txt: 'Fotos desmentem {nome} sobre ex-assessor preso.', valencia: -1.2 } })])
      ] }),
    E({ id: 'assessor_delacao', tema: 'corrupcao', papeis: ['mandato'], peso: 0, titulo: 'Ex-assessor negocia delação',
      texto: '{npc}, preso há meses, negocia delação premiada. Advogados dizem que ele "vai citar políticos".',
      opcoes: [
        O('Abrir suas contas espontaneamente à Justiça', [R(6, { rep: 1 }, 'Sua transparência desarma a delação.', { rep: 4 }), R(1, {}, 'O gesto é lido como confissão por adversários.', { pop: -2 })]),
        O('Contratar advogado e esperar', [R(5, {}, 'A delação não te cita.', { fundos: -50 }), R(2, { rep: -1 }, 'Você é citado sem provas; o caso vai para a primeira página.', { fundos: -50, rep: -5, pop: -3 })])
      ] }),
    E({ id: 'propina_oferta', tema: 'corrupcao', papeis: ['leg', 'exec', 'ministro'], peso: 1.2, titulo: 'Um envelope na mesa',
      texto: 'Num almoço, {npc}, representante da {empresa}, empurra um envelope pela mesa: "Uma ajuda para a campanha. Só precisamos que o edital de {cidade} saia como combinado."',
      opcoes: [
        O('Aceitar o envelope', [R(5, {}, 'Ninguém viu. Por enquanto.', { fundos: 180, risco: 0.15, rep: -3 }), R(2, {}, 'O garçom filmou tudo com o celular.', { fundos: 180, risco: 0.2, rep: -5 }, ['video_envelope', 2])]),
        O('Recusar e encerrar o almoço', [R(6, {}, 'A empresa procura outro político.', { rep: 2 }), R(1, {}, 'Dias depois, a {empresa} aparece numa operação e você fica aliviado por ter recusado.', { rep: 4 })]),
        O('Gravar a conversa e entregar à polícia', [R(4, { rep: 1 }, 'A polícia prende o lobista; você vira notícia nacional.', { rep: 8, fama: 7, noticia: { txt: '{nome} entrega à polícia gravação de tentativa de suborno.', valencia: 1.5 } }), R(3, {}, 'A gravação é anulada por falta de autorização judicial.', { rep: 3, fama: 3 })])
      ] }),
    E({ id: 'video_envelope', tema: 'corrupcao', papeis: ['mandato'], peso: 0, titulo: 'O vídeo do envelope',
      texto: 'Um vídeo de você recebendo um envelope num restaurante circula num grupo de mensagens. Um jornal pede sua versão.',
      opcoes: [
        O('Dizer que eram documentos', [R(3, {}, 'Parte do público acredita.', { rep: -4, pop: -3 }), R(4, {}, 'O garçom dá entrevista e conta o que ouviu.', { rep: -10, pop: -6, risco: 0.1 })]),
        O('Admitir e devolver o dinheiro', [R(5, {}, 'A franqueza reduz o estrago, mas a investigação começa.', { rep: -5, fundos: -180, risco: 0.05 })])
      ] }),
    E({ id: 'nepotismo2', tema: 'corrupcao', papeis: ['exec', 'ministro', 'leg'], peso: 0.8, titulo: 'Seu primo quer um cargo',
      texto: 'Seu primo, desempregado há um ano, pede um cargo comissionado de R$ {valor} mil no seu gabinete. A família toda está de olho na sua resposta.',
      opcoes: [
        O('Contratar mesmo assim', [R(4, {}, 'Ninguém percebe por meses.', { risco: 0.05 }), R(3, {}, 'Um repórter descobre e o caso vira manchete.', { rep: -6, fama: 3, noticia: { txt: 'Primo de {nome} é nomeado em cargo no gabinete.', valencia: -1 } })]),
        O('Indicar para um amigo empresário', [R(5, {}, 'O amigo contrata e o assunto morre.', { risco: 0.02 }), R(2, {}, 'O amigo depois pede um favor na prefeitura.', { risco: 0.04 })]),
        O('Recusar', [R(6, {}, 'A família fica magoada, mas você dorme em paz.', { rep: 1 })])
      ] }),

    // ===================== IMPRENSA E REDES =====================
    E({ id: 'deepfake', tema: 'midia', papeis: ['qualquer'], peso: 1.2, cond: function (G, p) { return p.fama > 15; }, titulo: 'Vídeo falso feito com IA',
      texto: 'Um vídeo feito com inteligência artificial mostra você "confessando" que vai acabar com {programa}. Tem {mil} milhões de visualizações.',
      opcoes: [
        O('Pedir remoção na Justiça Eleitoral', [R(5, {}, 'O vídeo sai do ar, mas cópias continuam circulando.', { pop: -1, fundos: -30 }), R(2, {}, 'A decisão demora e o estrago está feito.', { pop: -4, fundos: -30 })]),
        O('Gravar vídeo desmentindo com humor', [R(4, { fama: 1 }, 'O desmentido viraliza mais que o fake.', { pop: 3, fama: 5 }), R(3, {}, 'Pouca gente vê o desmentido.', { pop: -2 })]),
        O('Ignorar', [R(3, {}, 'O assunto morre sozinho.', {}), R(4, {}, 'O boato vira "verdade" em grupos de família.', { pop: -5 })])
      ] }),
    E({ id: 'audio_vazado', tema: 'midia', papeis: ['mandato'], peso: 1, cond: function (G, p) { return p.fama > 25; }, titulo: 'Áudio vazado de reunião interna',
      texto: 'Um áudio de uma reunião fechada vaza: você chama {grupo_nome} de "atrasados" ao comentar uma pesquisa. Você não lembra de ter dito isso daquele jeito.',
      opcoes: [
        O('Pedir desculpas publicamente', [R(5, { rep: 1 }, 'A desculpa encerra o assunto em poucos dias.', { pop: -1, rep: 1 }), R(2, {}, 'A desculpa é vista como insincera.', { pop: -3 })]),
        O('Dizer que o áudio foi editado', [R(3, {}, 'A perícia confirma edição e você vira vítima.', { pop: 3, rep: 2 }), R(4, {}, 'A perícia diz que o áudio é íntegro.', { rep: -6, pop: -4 })]),
        O('Descobrir quem vazou', [R(4, {}, 'Era um assessor ligado a um rival interno. Você o demite.', { partido: -2 }), R(3, {}, 'A caça ao traidor vira notícia e piora tudo.', { pop: -2, fama: 2 })])
      ] }),
    E({ id: 'podcast', tema: 'midia', papeis: ['qualquer'], peso: 1.2, titulo: 'Convite para o maior podcast do país',
      texto: 'O podcast mais ouvido do país te convida para uma conversa de três horas, sem roteiro. Já derrubou e já elegeu candidatos.',
      opcoes: [
        O('Ir e falar de tudo', [R(4, { fama: 1 }, 'Você é espontâneo e ganha milhões de visualizações.', { fama: 9, pop: 3, grupos: { jovens: 4 } }), R(3, {}, 'Um trecho de dez segundos tirado de contexto vira polêmica.', { fama: 7, pop: -3 })]),
        O('Ir com respostas ensaiadas', [R(5, {}, 'Seguro e sem surpresas.', { fama: 4 }), R(2, {}, 'Os ouvintes te acham robótico.', { fama: 3, grupos: { jovens: -2 } })]),
        O('Recusar', [R(6, {}, 'Seu adversário vai no seu lugar.', { fama: -1 })])
      ] }),
    E({ id: 'reportagem_bens', tema: 'midia', papeis: ['mandato'], peso: 0.8, titulo: 'Reportagem sobre seu patrimônio',
      texto: 'O {jornal} prepara reportagem sobre a compra de um apartamento de R$ {valor}00 mil em seu nome e pede explicações em 48 horas.',
      opcoes: [
        O('Mostrar toda a documentação', [R(6, { rep: 1 }, 'A reportagem sai com sua explicação e o assunto morre.', { rep: 3 }), R(1, {}, 'O jornal publica mesmo assim, com título ambíguo.', { pop: -2 })]),
        O('Não responder', [R(3, {}, 'A matéria sai com "não respondeu".', { rep: -4 }), R(3, {}, 'O jornal desiste da pauta.', {})]),
        O('Atacar o jornal nas redes', [R(4, {}, 'Sua base engaja e você ganha seguidores.', { fama: 5, grupos: { relig: 2 }, rep: -2 }), R(3, {}, 'Associações de imprensa te criticam.', { rep: -4 })])
      ] }),

    // ===================== PARTIDO =====================
    E({ id: 'rebeliao_bancada', tema: 'partido', papeis: ['leg'], peso: 1.2, titulo: 'Rebelião na bancada',
      texto: 'Metade da bancada do {partido} quer votar contra a orientação da direção em "{projeto}". {aliado} te procura para saber de que lado você fica.',
      opcoes: [
        O('Ficar com a direção', [R(5, {}, 'A direção te agradece.', { partido: 6, aliadoRel: -5 }), R(2, {}, 'A direção perde a votação e você fica do lado derrotado.', { partido: 2, prest: -2 })]),
        O('Liderar a rebelião', [R(3, { prest: 1 }, 'Vocês vencem e você vira nome forte na bancada.', { prest: 5, partido: -8, aliadoRel: 10 }), R(3, {}, 'A rebelião fracassa e a direção te pune.', { partido: -12, prest: -2 })]),
        O('Se abster e mediar', [R(4, { prest: 1 }, 'Você costura um acordo e evita o racha.', { prest: 3, partido: 3 }), R(3, {}, 'Os dois lados te acham em cima do muro.', { prest: -1 })])
      ] }),
    E({ id: 'convite_partido', tema: 'partido', papeis: ['mandato'], peso: 0.8, titulo: 'Convite de outro partido',
      texto: '{rival} te convida para mudar de partido: promete legenda para {cargo_alvo}, tempo de TV e fundo eleitoral generoso.',
      opcoes: [
        O('Negociar em segredo', [R(4, {}, 'A conversa avança e você ganha uma carta na manga.', { rivalRel: 10 }), R(3, {}, 'Seu partido descobre e te chama de traidor.', { partido: -10, rivalRel: 5 })]),
        O('Recusar e contar ao seu partido', [R(5, {}, 'Seu partido valoriza sua lealdade.', { partido: 8, rivalRel: -8 }), R(2, {}, 'O outro partido vaza a conversa para te queimar.', { partido: 3, pop: -1 })]),
        O('Usar o convite para pressionar seu partido', [R(4, { prest: 1 }, 'A direção te oferece mais espaço.', { partido: 2, prest: 3 }), R(3, {}, 'A direção paga para ver e te isola.', { partido: -8 })])
      ] }),
    E({ id: 'previas', tema: 'partido', papeis: ['mandato'], peso: 0.8, titulo: 'Prévias do partido',
      texto: 'O {partido} vai fazer prévias para escolher seu candidato em {estado}. {aliado} já se lançou e tem apoio da máquina.',
      opcoes: [
        O('Se lançar contra a máquina', [R(3, { pop: 1, fama: 1 }, 'Você surpreende e vence as prévias.', { prest: 6, fama: 6, partido: 3 }), R(4, {}, 'Perde, mas sai maior do que entrou.', { fama: 4, partido: -3 })]),
        O('Apoiar o candidato da máquina em troca de espaço', [R(5, {}, 'Recebe a promessa de uma secretaria no futuro governo.', { partido: 6, aliadoRel: 12 }), R(2, {}, 'Depois da vitória, a promessa é esquecida.', { partido: 2 })]),
        O('Ficar neutro', [R(6, {}, 'Ninguém se ofende, ninguém te deve nada.', {})])
      ] }),

    // ===================== LEGISLATIVO =====================
    E({ id: 'jabuti', tema: 'legislativo', papeis: ['leg'], peso: 1.2, titulo: 'Um "jabuti" no projeto',
      texto: 'Na véspera da votação de "{projeto}", alguém enfia no texto um artigo que perdoa R$ {valor} bilhões em multas ambientais. Nos corredores, chamam isso de "jabuti".',
      opcoes: [
        O('Denunciar o jabuti no plenário', [R(5, { rep: 1 }, 'O artigo é retirado e você ganha destaque.', { rep: 3, fama: 4, grupos: { verdes: 4, agro: -3 } }), R(2, {}, 'A maioria mantém o artigo e você fica isolado.', { fama: 2, partido: -2 })]),
        O('Votar o texto como está', [R(5, {}, 'O projeto passa; ambientalistas descobrem depois.', { grupos: { verdes: -4, agro: 3 } }), R(2, {}, 'Seu voto é exposto numa lista dos "amigos do desmatamento".', { rep: -3, grupos: { verdes: -6 } })]),
        O('Pedir destaque para votar o artigo separado', [R(4, { prest: 1 }, 'O destaque é aprovado e o artigo cai.', { prest: 3 }), R(3, {}, 'O pedido é rejeitado por manobra regimental.', {})])
      ] }),
    E({ id: 'quorum', tema: 'legislativo', papeis: ['leg'], peso: 1, titulo: 'Sessão esvaziada',
      texto: 'É véspera de feriado e o plenário está vazio. A oposição quer derrubar o quórum para impedir a votação de "{projeto}".',
      opcoes: [
        O('Ficar e ajudar a garantir o quórum', [R(5, {}, 'A votação acontece e a liderança anota sua presença.', { partido: 4, pa: -1 }), R(2, {}, 'Mesmo assim falta quórum.', { pa: -1 })]),
        O('Viajar para sua base', [R(5, {}, 'Sua base gosta de te ver.', { pop: 2, partido: -2 }), R(2, {}, 'Sua ausência é decisiva e a liderança te cobra.', { partido: -6 })])
      ] }),
    E({ id: 'relatoria_oferecida', tema: 'legislativo', papeis: ['leg'], peso: 1, titulo: 'Relatoria oferecida',
      texto: '{rival} te oferece a relatoria de "{projeto}", o projeto mais disputado do semestre. Em troca, quer que você inclua uma emenda de interesse da bancada dele.',
      opcoes: [
        O('Aceitar o acordo', [R(5, {}, 'Você ganha protagonismo e cumpre o combinado.', { prest: 4, fama: 4, rivalRel: 10 }), R(2, {}, 'A emenda dele vira polêmica e respinga em você.', { prest: 2, rep: -3 })]),
        O('Aceitar a relatoria sem a emenda', [R(3, { prest: 1 }, 'Ele aceita, contrariado.', { prest: 4, rivalRel: -5 }), R(4, {}, 'Ele retira a oferta.', { rivalRel: -8 })]),
        O('Recusar', [R(6, {}, 'Outro deputado fica com a relatoria.', {})])
      ] }),

    // ===================== EXECUTIVO =====================
    E({ id: 'ministro_gafe', tema: 'governo', papeis: ['chefe'], peso: 1.2, titulo: 'Ministro comete gafe grave',
      texto: 'Seu ministro {npc} diz numa entrevista que "{frase}". A frase vira meme e a oposição pede a demissão dele.',
      opcoes: [
        O('Demitir o ministro', [R(5, {}, 'A crise acaba rápido; o partido dele fica irritado.', { aprovGov: 2, partido: -2 }), R(2, {}, 'O partido dele ameaça deixar a base.', { aprovGov: 1, prest: -2 })]),
        O('Manter o ministro e pedir desculpas em nome do governo', [R(4, {}, 'A crise se arrasta por semanas.', { aprovGov: -3 }), R(3, {}, 'O assunto esfria e o ministro te fica leal.', { aprovGov: -1 })]),
        O('Mudar de assunto com um anúncio', [R(4, { prest: 1 }, 'O anúncio domina o noticiário.', { aprovGov: 1 }), R(3, {}, 'Ninguém cai na manobra.', { aprovGov: -2 })])
      ] }),
    E({ id: 'cupula', tema: 'internacional', papeis: ['chefe'], peso: 1, titulo: 'Cúpula internacional tensa',
      texto: 'Na cúpula do G20, o presidente de {paisx} critica publicamente a política ambiental do seu país diante das câmeras.',
      opcoes: [
        O('Responder à altura', [R(4, {}, 'Sua base adora a firmeza; diplomatas lamentam.', { pop: 3, prest: -1, grupos: { agro: 3 } }), R(3, {}, 'A troca de farpas ameaça um acordo comercial.', { mercado: -3 })]),
        O('Responder com dados e serenidade', [R(5, { prest: 1 }, 'A imprensa internacional elogia.', { prest: 4 }), R(2, {}, 'Em casa, dizem que você foi fraco.', { pop: -1 })]),
        O('Propor uma reunião bilateral', [R(5, {}, 'Vocês saem com um comunicado conjunto.', { prest: 3, mercado: 2 }), R(2, {}, 'Ele recusa a reunião.', { prest: -1 })])
      ] }),
    E({ id: 'refugiados', tema: 'internacional', papeis: ['chefe', 'exec'], peso: 0.8, titulo: 'Chegada de refugiados',
      texto: 'Milhares de refugiados de uma crise no país vizinho chegam pela fronteira em {estado}. Abrigos estão lotados.',
      opcoes: [
        O('Abrir operação de acolhida', [R(5, {}, 'Organismos internacionais elogiam.', { prest: 3, grupos: { jovens: 3, relig: 2, media: -2 } }), R(2, {}, 'Moradores da fronteira protestam.', { pop: -2 })]),
        O('Fechar a fronteira temporariamente', [R(4, {}, 'Parte do eleitorado aprova; a ONU critica.', { grupos: { media: 3, relig: 2, jovens: -4 }, prest: -2 }), R(3, {}, 'A Justiça manda reabrir.', { prest: -3 })]),
        O('Interiorizar os refugiados com apoio a municípios', [R(5, { prest: 1 }, 'Prefeitos recebem verba e o plano funciona.', { prest: 3 }), R(2, {}, 'Prefeitos recusam e o plano trava.', {})])
      ] }),

    // ===================== CAMPANHA =====================
    E({ id: 'debate_tv', tema: 'campanha', papeis: ['candidato'], peso: 2, titulo: 'Debate na TV',
      texto: 'No debate da emissora líder, {rival} te acusa de ter votado contra {programa}. Você tem 30 segundos de resposta.',
      opcoes: [
        O('Rebater com dados', [R(5, { prest: 1 }, 'Você vence o confronto segundo a imprensa.', { pop: 4, fama: 4 }), R(2, {}, 'Os dados são técnicos demais e o público não entende.', { pop: -1 })]),
        O('Contra-atacar com o passado dele', [R(4, {}, 'O corte vira o momento da noite.', { fama: 6, pop: 2, rivalRel: -15 }), R(3, {}, 'Soa agressivo e você perde pontos entre mulheres e idosos.', { pop: -3, grupos: { apos: -3 } })]),
        O('Fazer piada', [R(3, { fama: 1 }, 'O público ri e o ataque perde força.', { pop: 4, fama: 5 }), R(4, {}, 'A piada não funciona e vira meme contra você.', { pop: -3, fama: 4 })])
      ] }),
    E({ id: 'pesquisa_ruim', tema: 'campanha', papeis: ['candidato'], peso: 1.5, titulo: 'Pesquisa te mostra caindo',
      texto: 'Uma pesquisa de um grande instituto te mostra {pct} pontos atrás do primeiro colocado. Doadores começam a sumir.',
      opcoes: [
        O('Mudar o marqueteiro', [R(4, {}, 'A nova campanha tem mais energia.', { pop: 2, fundos: -60 }), R(3, {}, 'A troca vira sinal de desespero.', { pop: -2, fundos: -60 })]),
        O('Apostar no corpo a corpo', [R(5, {}, 'Você recupera terreno na periferia.', { pop: 3, pa: -1 }), R(2, {}, 'Não dá tempo de virar.', { pa: -1 })]),
        O('Atacar o instituto de pesquisa', [R(3, {}, 'Sua base engaja.', { fama: 3 }), R(4, {}, 'Soa como choro de perdedor.', { pop: -2, rep: -1 })])
      ] }),
    E({ id: 'doacao_campanha', tema: 'campanha', papeis: ['candidato'], peso: 1, titulo: 'Doador quer garantias',
      texto: 'Um empresário do setor de {setor} oferece R$ {valor}00 mil para sua campanha, declarados, mas quer um almoço para "conversar sobre o futuro".',
      opcoes: [
        O('Aceitar doação e almoço', [R(5, {}, 'O dinheiro ajuda na reta final.', { fundos: 120, grupos: { empr: 3 } }), R(2, {}, 'Depois da eleição, ele começa a cobrar favores.', { fundos: 120 }, ['cobranca_doador', 5])]),
        O('Aceitar só a doação, sem compromisso', [R(4, {}, 'Ele doa mesmo assim.', { fundos: 120 }), R(3, {}, 'Ele desiste da doação.', {})]),
        O('Recusar', [R(6, {}, 'Sua campanha segue mais magra, mas limpa.', { rep: 1 })])
      ] }),
    E({ id: 'cobranca_doador', tema: 'corrupcao', papeis: ['mandato'], peso: 0, titulo: 'O doador volta a ligar',
      texto: 'O empresário que financiou sua campanha quer que você apoie uma mudança de zoneamento que favorece um empreendimento dele em {cidade}.',
      opcoes: [
        O('Apoiar a mudança', [R(4, {}, 'O empreendimento sai do papel.', { grupos: { empr: 4 }, risco: 0.05 }), R(3, {}, 'Uma ONG descobre a ligação entre doação e voto.', { rep: -5, fama: 3 })]),
        O('Dizer não', [R(5, {}, 'Ele promete nunca mais doar.', { grupos: { empr: -2 } }), R(2, {}, 'Ele passa a financiar seu adversário.', { grupos: { empr: -3 } })])
      ] }),

    // ===================== LOCAL =====================
    E({ id: 'obra_parada', tema: 'local', papeis: ['local', 'exec'], peso: 1.5, titulo: 'Obra parada há dois anos',
      texto: 'A construção de uma creche em {cidade} está abandonada. A empreiteira {empresa} faliu e o dinheiro sumiu.',
      opcoes: [
        O('Retomar a obra com recurso próprio', [R(5, {}, 'A creche é inaugurada em oito meses.', { pop: 4, grupos: { pobres: 3 }, fundos: -40 }), R(2, {}, 'A nova licitação também atrasa.', { pop: -1, fundos: -40 })]),
        O('Cobrar na Justiça a empreiteira', [R(4, { rep: 1 }, 'A Justiça bloqueia bens dos donos.', { rep: 2, prest: 2 }), R(3, {}, 'O processo vai levar anos.', {})]),
        O('Culpar a gestão anterior', [R(4, {}, 'Faz sentido para o eleitor.', { pop: 1 }), R(3, {}, 'O eleitor quer a creche, não culpados.', { pop: -2 })])
      ] }),
    E({ id: 'buracos', tema: 'local', papeis: ['local', 'exec'], peso: 1.5, titulo: 'Cidade esburacada',
      texto: 'Depois das chuvas, {cidade} tem mais de {mil} mil buracos. Um motoboy morre num acidente e a família culpa a prefeitura.',
      opcoes: [
        O('Mutirão de asfalto em 30 dias', [R(5, {}, 'As ruas melhoram e a aprovação sobe.', { pop: 4, fundos: -30 }), R(2, {}, 'O asfalto de má qualidade derrete na próxima chuva.', { pop: -2, fundos: -30 })]),
        O('Visitar a família do motoboy', [R(5, { rep: 1 }, 'O gesto é lembrado.', { pop: 2, rep: 2 }), R(2, {}, 'A família te recebe com hostilidade diante das câmeras.', { pop: -2 })])
      ] }),

    // ===================== SEM MANDATO =====================
    E({ id: 'convite_secretaria', tema: 'carreira', papeis: ['sem'], peso: 1.5, titulo: 'Convite para uma secretaria',
      texto: 'O prefeito de {cidade}, do {partido}, te convida para a Secretaria de {area}. O salário é baixo, mas o cargo dá visibilidade.',
      opcoes: [
        O('Aceitar', [R(5, {}, 'Você ganha experiência de gestão e vira nome conhecido na cidade.', { prest: 6, fama: 6, partido: 4 }), R(2, {}, 'A secretaria é um vespeiro e você sai desgastado.', { prest: 2, pop: -2 })]),
        O('Recusar para focar na próxima eleição', [R(6, {}, 'Você ganha tempo para militar.', { partido: -1 })])
      ] }),
    E({ id: 'artigo', tema: 'carreira', papeis: ['sem', 'qualquer'], peso: 1, titulo: 'Convite para escrever no {jornal}',
      texto: 'O {jornal} te oferece uma coluna quinzenal de opinião.',
      opcoes: [
        O('Aceitar e escrever sobre economia', [R(5, {}, 'Seus textos circulam entre formadores de opinião.', { prest: 3, fama: 3, grupos: { merc: 2 } }), R(2, {}, 'Um texto mal escrito vira motivo de chacota.', { prest: -1, fama: 2 })]),
        O('Aceitar e escrever sobre temas sociais', [R(5, {}, 'Movimentos sociais compartilham seus textos.', { fama: 3, grupos: { pobres: 2, jovens: 2 } }), R(2, {}, 'Leitores do jornal reclamam da coluna.', { fama: 2 })]),
        O('Recusar', [R(6, {}, 'Sem compromisso.', {})])
      ] }),

    // ===================== PESSOAL =====================
    E({ id: 'saude', tema: 'pessoal', papeis: ['qualquer'], peso: 0.6, titulo: 'Exame preocupante',
      texto: 'Um exame de rotina mostra pressão alta e o médico manda você reduzir o ritmo por algumas semanas.',
      opcoes: [
        O('Seguir a orientação médica', [R(6, {}, 'Você perde um pouco de agenda, mas se recupera bem.', { pa: -1 }), R(1, {}, 'O afastamento vira boato de doença grave.', { pa: -1, pop: -1 })]),
        O('Ignorar e manter o ritmo', [R(4, {}, 'Nada acontece.', {}), R(3, {}, 'Você passa mal num evento público e é levado ao hospital.', { pa: -2, fama: 4, pop: 2 })])
      ] }),
    E({ id: 'familia', tema: 'pessoal', papeis: ['mandato'], peso: 0.6, titulo: 'Seu filho numa polêmica',
      texto: 'Seu filho, de 19 anos, é filmado numa festa fazendo piada ofensiva sobre {grupo_nome}. O vídeo chega à imprensa.',
      opcoes: [
        O('Pedir desculpas em nome da família', [R(5, { rep: 1 }, 'A imprensa considera o assunto encerrado.', { pop: -1 }), R(2, {}, 'Dizem que você só se desculpou porque é político.', { pop: -2 })]),
        O('Dizer que é assunto privado', [R(3, {}, 'Seus apoiadores concordam.', { fama: 2 }), R(4, {}, 'A recusa em comentar prolonga a crise.', { pop: -3 })])
      ] })
  ];

  PG.EV_TOKENS = {
    empresas: ['Construtora Horizonte', 'Metalúrgica Vale Forte', 'Transportes Rota Sul', 'Grupo Aurora Alimentos', 'Energia Pampa', 'Saneamento Atlântico', 'TecnoLog Sistemas', 'Têxtil Serra Azul', 'Mineração Pico Verde', 'Agro Cerrado Vivo'],
    programas: ['o programa de transferência de renda', 'a gratuidade dos remédios', 'o reajuste do salário mínimo', 'o seguro-desemprego', 'o passe livre estudantil', 'as aposentadorias rurais'],
    frases: ['quem é pobre precisa trabalhar mais', 'a inflação é coisa da cabeça do povo', 'o desemprego é bom para o mercado', 'professor ganha demais para o que faz', 'fila de hospital sempre existiu'],
    setores: ['construção civil', 'agronegócio', 'transportes', 'mineração', 'varejo', 'tecnologia', 'saúde privada'],
    paises: ['França', 'Alemanha', 'Estados Unidos', 'Noruega', 'Canadá', 'Reino Unido', 'Japão'],
    cidades: {
      br: ['Campinas', 'Feira de Santana', 'Juiz de Fora', 'Caruaru', 'Londrina', 'Santarém', 'Mossoró', 'Pelotas', 'Anápolis', 'Sobral', 'Uberlândia', 'Joinville'],
      pt: ['Braga', 'Guimarães', 'Setúbal', 'Leiria', 'Viseu', 'Faro', 'Évora', 'Aveiro'], us: ['Toledo', 'Fresno', 'Tucson', 'Akron', 'Spokane', 'Savannah', 'Macon', 'Erie'],
      fr: ['Lille', 'Nantes', 'Toulouse', 'Rennes', 'Amiens', 'Metz', 'Perpignan'], de: ['Dortmund', 'Leipzig', 'Chemnitz', 'Kassel', 'Bremen', 'Rostock'],
      es: ['Valladolid', 'Málaga', 'Zaragoza', 'Vigo', 'Murcia', 'Badajoz'], it: ['Bari', 'Brescia', 'Catania', 'Pádua', 'Taranto', 'Verona'],
      uk: ['Leeds', 'Sheffield', 'Bristol', 'Hull', 'Cardiff', 'Glasgow'], ar: ['Rosário', 'La Plata', 'Mar del Plata', 'Neuquén', 'Corrientes'], mx: ['Monterrey', 'León', 'Querétaro', 'Mérida', 'Tijuana', 'Toluca']
    }
  };
})();
