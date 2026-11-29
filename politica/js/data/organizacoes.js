/* Organizações internacionais: cargos, requisitos (inclusive convenções informais reais) e o que cada cargo pode fazer. */
PG.ORGS = [
  { id: 'onu', sigla: 'ONU', nome: 'Organização das Nações Unidas', cargo: 'Secretário(a)-Geral da ONU', mandato: 60, prest: 80,
    req: ['chefe_gov', 'chefe_ambos', 'chefe_estado', 'ministro'], reqArea: null,
    convencao: 'Por convenção, não pode ser cidadão de um dos 5 membros permanentes do Conselho de Segurança. Indicado pelo Conselho (sujeito a veto) e nomeado pela Assembleia Geral.',
    bloqueio: function (pais) { return pais.p5; },
    acoes: ['onu_resolucao', 'onu_mediar', 'onu_paz', 'onu_cop'],
    funcao: 'Dirige o Secretariado, leva ameaças à paz ao Conselho de Segurança (art. 99 da Carta) e faz "bons ofícios" de mediação. Não tem exército nem poder de impor decisões.' },
  { id: 'otan', sigla: 'OTAN', nome: 'Organização do Tratado do Atlântico Norte', cargo: 'Secretário(a)-Geral da OTAN', mandato: 60, prest: 75,
    req: ['chefe_gov', 'chefe_ambos', 'ministro'],
    convencao: 'Tradicionalmente um europeu (o comandante militar, SACEUR, é americano). Escolhido por consenso dos aliados.',
    bloqueio: function (pais) { return !pais.otan || pais.id === 'us'; },
    acoes: ['otan_gasto', 'otan_dissuasao', 'otan_adesao'],
    funcao: 'Preside o Conselho do Atlântico Norte e busca consenso entre 32 aliados. Decisões são por unanimidade.' },
  { id: 'fmi', sigla: 'FMI', nome: 'Fundo Monetário Internacional', cargo: 'Diretor(a)-Geral do FMI', mandato: 60, prest: 75,
    req: ['ministro', 'chefe_gov', 'chefe_ambos'], reqArea: 'fazenda',
    convencao: 'Desde 1946 o cargo vai a um europeu, num acordo informal com os EUA, que indicam o presidente do Banco Mundial.',
    bloqueio: function (pais) { return !pais.ue; },
    acoes: ['fmi_resgate', 'fmi_alerta', 'fmi_cotas'],
    funcao: 'Empresta a países em crise de balanço de pagamentos com condições de ajuste (condicionalidade) e supervisiona a economia mundial.' },
  { id: 'bm', sigla: 'BIRD', nome: 'Banco Mundial', cargo: 'Presidente do Banco Mundial', mandato: 60, prest: 70,
    req: ['ministro', 'chefe_gov', 'chefe_ambos'],
    convencao: 'Por acordo informal, sempre um americano indicado pela Casa Branca.',
    bloqueio: function (pais) { return pais.id !== 'us'; },
    acoes: ['bm_infra', 'bm_clima'],
    funcao: 'Financia projetos de desenvolvimento e combate à pobreza em países de renda baixa e média.' },
  { id: 'omc', sigla: 'OMC', nome: 'Organização Mundial do Comércio', cargo: 'Diretor(a)-Geral da OMC', mandato: 48, prest: 65,
    req: ['ministro', 'chefe_gov', 'chefe_ambos'], reqArea: 'comercio',
    convencao: 'Escolhido por consenso dos 166 membros. Já foi ocupado por um brasileiro (Roberto Azevêdo, 2013–2020).',
    bloqueio: function () { return false; },
    acoes: ['omc_rodada', 'omc_painel'],
    funcao: 'Administra os acordos comerciais e o sistema de solução de controvérsias. Decide por consenso.' },
  { id: 'oms', sigla: 'OMS', nome: 'Organização Mundial da Saúde', cargo: 'Diretor(a)-Geral da OMS', mandato: 60, prest: 65,
    req: ['ministro', 'chefe_gov', 'chefe_ambos'], reqArea: 'saude',
    convencao: 'Eleito pela Assembleia Mundial da Saúde. Normalmente um ex-ministro da Saúde.',
    bloqueio: function () { return false; },
    acoes: ['oms_emergencia', 'oms_vacina'],
    funcao: 'Coordena a resposta a epidemias, pode declarar Emergência de Saúde Pública de Importância Internacional e define padrões sanitários.' }
];

/* Eventos mundiais aleatórios. prob = chance por mês. */
PG.EVENTOS_MUNDO = [
  { id: 'petroleo', nome: 'Choque do petróleo', prob: 0.008, dur: 10, pib: -0.5, inf: 1.5, exportadores: { sa: 1.2, ru: 0.8, br: 0.2, mx: 0.2, ca: 0.4 },
    txt: 'Tensão no Golfo Pérsico faz o barril passar de US$ 120. Lembra os choques de 1973 e 1979.' },
  { id: 'crise_fin', nome: 'Crise financeira global', prob: 0.004, dur: 14, pib: -2.2, inf: -0.6, conf: -20,
    txt: 'Quebra de um grande banco de investimento contamina mercados, como em 2008 com o Lehman Brothers.' },
  { id: 'pandemia', nome: 'Pandemia', prob: 0.0015, dur: 16, pib: -3.5, inf: 0.5, conf: -10, des: 2.5,
    txt: 'Um novo vírus respiratório se espalha por dezenas de países. A OMS avalia declarar emergência internacional.' },
  { id: 'guerra_comercial', nome: 'Guerra comercial', prob: 0.006, dur: 12, pib: -0.4, inf: 0.6,
    txt: 'EUA e China trocam novas rodadas de tarifas sobre centenas de bilhões de dólares em produtos.' },
  { id: 'commodities', nome: 'Boom de commodities', prob: 0.006, dur: 14, pib: 0.1, inf: 0.3, exportadores: { br: 0.9, ar: 0.9, au: 0.7, cl: 0.8, co: 0.6, za: 0.6 },
    txt: 'Demanda asiática leva soja, minério e cobre a preços recordes, como no superciclo de 2003–2011.' },
  { id: 'ia', nome: 'Salto de produtividade com IA', prob: 0.004, dur: 24, pib: 0.4, inf: -0.2, des: 0.3,
    txt: 'Nova geração de modelos de IA acelera automação em serviços. Economistas debatem impacto no emprego.' },
  { id: 'recuperacao', nome: 'Recuperação global', prob: 0.008, dur: 10, pib: 0.5, inf: 0.2, conf: 8,
    txt: 'Juros em queda e comércio aquecido levam o FMI a revisar para cima o crescimento mundial.' }
];

/* Cartas de decisão do jogador. cond recebe (G, jogador, pais). */
PG.CARTAS = [
  { id: 'lobby_agro', titulo: 'Proposta da bancada ruralista', prob: 0.05,
    cond: function (G, p) { return PG.carreira.ehLegislador(p); },
    texto: 'Representantes do agronegócio oferecem apoio na próxima campanha se você se comprometer a votar contra a ampliação de áreas de proteção ambiental.',
    opcoes: [
      { txt: 'Aceitar o compromisso', ef: { fundos: 120, grupos: { agro: 15, verdes: -15 }, rep: -3 } },
      { txt: 'Recusar e defender a fiscalização', ef: { grupos: { agro: -10, verdes: 12 }, rep: 3, prest: 1 } },
      { txt: 'Negociar uma agenda de crédito rural sem mexer no ambiental', ef: { grupos: { agro: 5 }, prest: 2, pa: -1 } }
    ] },
  { id: 'empreiteira', titulo: 'Doação "por fora"', prob: 0.035,
    cond: function (G, p) { return !!(p.mandato || p.funcao); },
    texto: 'O diretor de uma grande construtora oferece uma doação não declarada à sua campanha em troca de "boa vontade" em uma licitação. Esquemas assim foram o centro da Operação Lava Jato (2014–2021).',
    opcoes: [
      { txt: 'Aceitar (caixa dois)', ef: { fundos: 400, risco: 0.35, rep: -12 } },
      { txt: 'Recusar', ef: { rep: 4 } },
      { txt: 'Recusar e denunciar ao Ministério Público', ef: { rep: 10, fama: 6, partido: -6, prest: 2 } }
    ] },
  { id: 'greve', titulo: 'Greve nacional', prob: 0.03,
    cond: function (G, p) { return !!p.mandato || !!p.funcao; },
    texto: 'Centrais sindicais convocam greve geral contra a política econômica. Rodovias bloqueadas e transporte parado nas capitais.',
    opcoes: [
      { txt: 'Apoiar os grevistas publicamente', ef: { grupos: { trab: 14, serv: 8, empr: -12, media: -4 }, fama: 3 } },
      { txt: 'Condenar os bloqueios e pedir ordem', ef: { grupos: { trab: -12, empr: 10, media: 5 }, fama: 3 } },
      { txt: 'Oferecer-se como mediador', ef: { prest: 3, fama: 2, pa: -1 } }
    ] },
  { id: 'enchente', titulo: 'Tragédia climática', prob: 0.025,
    cond: function (G, p) { return PG.carreira.ehExecutivo(p); },
    texto: 'Chuvas extremas deixam cidades submersas e milhares de desabrigados, como nas enchentes do Rio Grande do Sul (2024) ou de Valência (2024).',
    opcoes: [
      { txt: 'Decretar calamidade e liberar verba emergencial', ef: { pop: 6, prest: 2, def: 0.15 } },
      { txt: 'Ir ao local e coordenar a resposta pessoalmente', ef: { pop: 8, fama: 5, pa: -2 } },
      { txt: 'Manter a agenda e delegar à Defesa Civil', ef: { pop: -10, fama: 2 } }
    ] },
  { id: 'fake', titulo: 'Notícia falsa viraliza', prob: 0.03,
    cond: function (G, p) { return p.fama > 25; },
    texto: 'Um vídeo editado atribui a você uma frase que nunca disse. Já tem milhões de visualizações.',
    opcoes: [
      { txt: 'Processar os autores e pedir remoção', ef: { rep: 2, fundos: -40, pop: 2 } },
      { txt: 'Responder com um vídeo explicando', ef: { pop: 3, fama: 3, pa: -1 } },
      { txt: 'Ignorar', ef: { pop: -5 } }
    ] },
  { id: 'convite_tv', titulo: 'Convite para debate na TV', prob: 0.04,
    cond: function (G, p) { return p.fama > 10; },
    texto: 'Um programa de entrevistas no horário nobre convida você para debater com um adversário duro.',
    opcoes: [
      { txt: 'Aceitar e preparar-se bem', ef: { fama: 8, pop: 'sorte', pa: -1 } },
      { txt: 'Recusar', ef: { fama: -1 } }
    ] },
  { id: 'nepotismo', titulo: 'Pedido de emprego', prob: 0.03,
    cond: function (G, p) { return PG.carreira.ehExecutivo(p) || PG.carreira.tem(p, 'ministro'); },
    texto: 'Um parente pede um cargo comissionado no seu gabinete. No Brasil, a Súmula Vinculante 13 do STF proíbe nepotismo.',
    opcoes: [
      { txt: 'Nomear mesmo assim', ef: { rep: -10, risco: 0.25, partido: 2 } },
      { txt: 'Recusar', ef: { rep: 3 } }
    ] },
  { id: 'base_pede', titulo: 'Sua base cobra resultados', prob: 0.05,
    cond: function (G, p) { return !!p.mandato; },
    texto: 'Lideranças da sua base eleitoral reclamam que você aparece pouco e cobram uma obra prometida.',
    opcoes: [
      { txt: 'Destinar emenda para a obra', ef: { pop: 4, grupos: { pobres: 4 }, pa: -1 } },
      { txt: 'Fazer uma maratona de visitas', ef: { pop: 3, fama: 2, pa: -2 } },
      { txt: 'Explicar que a pauta nacional tem prioridade', ef: { pop: -3, prest: 1 } }
    ] },
  { id: 'imprensa', titulo: 'Reportagem investigativa', prob: 0.025,
    cond: function (G, p) { return p.rep < 55 && !!(p.mandato || p.funcao); },
    texto: 'Um grande jornal prepara reportagem sobre gastos do seu gabinete e pede sua versão.',
    opcoes: [
      { txt: 'Abrir todos os dados', ef: { rep: 6, pop: 1 } },
      { txt: 'Responder só por nota', ef: { pop: -2 } },
      { txt: 'Atacar o jornal nas redes', ef: { grupos: { relig: 3, media: -6 }, rep: -3, fama: 4 } }
    ] },
  { id: 'partido_pressao', titulo: 'Seu partido pressiona', prob: 0.04,
    cond: function (G, p) { return p.partidoRel < 40; },
    texto: 'A direção partidária avisa que suas posições têm incomodado e ameaça abrir processo disciplinar.',
    opcoes: [
      { txt: 'Prometer alinhamento', ef: { partido: 12, coer: -4 } },
      { txt: 'Manter sua independência', ef: { partido: -8, coer: 4, fama: 2 } }
    ] },
  { id: 'cupula', titulo: 'Convite internacional', prob: 0.03,
    cond: function (G, p) { return PG.carreira.nivelMax(p) >= 4; },
    texto: 'Você é convidado para falar no Fórum Econômico Mundial, em Davos.',
    opcoes: [
      { txt: 'Ir e defender sua agenda', ef: { prest: 4, fama: 3, grupos: { merc: 5, trab: -2 }, pa: -1 } },
      { txt: 'Recusar para ficar com a base', ef: { grupos: { trab: 3 } } }
    ] }
];
