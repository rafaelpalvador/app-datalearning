/* Grupos sociais e catálogo de políticas públicas.
   ef: efeitos estruturais de longo prazo quando a lei está em vigor (entram aos poucos em 12 meses)
     pib  = pontos de crescimento anual · inf = pontos de inflação · des = pontos de desemprego
     def  = déficit em % do PIB (positivo = mais gasto) · gini = pontos de Gini
   gr: reação imediata de cada grupo (−30..+30)
   pec: países onde exige emenda constitucional · iniciativa 'executivo' = só o governo propõe
   decreto: pode ser feito por ato do Executivo (medida provisória, ordem executiva) */
PG.GRUPOS = [
  { id: 'trab', nome: 'Trabalhadores formais', peso: 0.18, infl: 0.8, pos: { e: -30, s: 15 }, voz: 'centrais sindicais' },
  { id: 'pobres', nome: 'Informais e periferias', peso: 0.18, infl: 0.3, pos: { e: -50, s: 30 }, voz: 'movimentos sociais' },
  { id: 'media', nome: 'Classe média urbana', peso: 0.19, infl: 1, pos: { e: 15, s: 10 }, voz: 'associações de contribuintes' },
  { id: 'empr', nome: 'Indústria e comércio', peso: 0.04, infl: 2.5, pos: { e: 55, s: 15 }, voz: 'confederações da indústria' },
  { id: 'agro', nome: 'Agronegócio e produtores rurais', peso: 0.06, infl: 2, pos: { e: 50, s: 50 }, voz: 'bancada ruralista' },
  { id: 'apos', nome: 'Aposentados', peso: 0.12, infl: 0.8, pos: { e: -15, s: 35 }, voz: 'associações de aposentados' },
  { id: 'serv', nome: 'Funcionalismo público', peso: 0.06, infl: 1.2, pos: { e: -40, s: 0 }, voz: 'sindicatos do funcionalismo' },
  { id: 'jovens', nome: 'Jovens e estudantes', peso: 0.08, infl: 0.6, pos: { e: -10, s: -50 }, voz: 'movimento estudantil' },
  { id: 'relig', nome: 'Religiosos conservadores', peso: 0.10, infl: 1.2, pos: { e: 10, s: 75 }, voz: 'lideranças religiosas' },
  { id: 'verdes', nome: 'Progressistas urbanos e ambientalistas', peso: 0.05, infl: 1, pos: { e: -20, s: -55 }, voz: 'ONGs ambientais' },
  { id: 'merc', nome: 'Mercado financeiro', peso: 0.01, infl: 4, pos: { e: 75, s: 0 }, voz: 'bancos e investidores' },
  { id: 'seg', nome: 'Forças de segurança', peso: 0.03, infl: 1.5, pos: { e: 20, s: 55 }, voz: 'associações de policiais e militares' }
];
// pesos de cada grupo por país (multiplicam o peso base): o que decide eleição no Brasil não é o que decide na Alemanha
PG.PESOS_GRUPOS = {
  br: { pobres: 1.5, agro: 1.4, relig: 1.35, seg: 1.25, apos: 0.85 }, us: { relig: 1.4, media: 1.25, seg: 1.2, pobres: 0.8, agro: 1.1 },
  de: { apos: 1.4, trab: 1.2, verdes: 1.5, relig: 0.7 }, fr: { serv: 1.4, trab: 1.2, apos: 1.2, agro: 1.2, relig: 0.6 },
  pt: { apos: 1.4, serv: 1.3, pobres: 1.1, relig: 0.9 }, es: { jovens: 1.2, apos: 1.2, verdes: 1.15, relig: 0.8 },
  it: { apos: 1.5, relig: 1.15, pobres: 1.1 }, uk: { apos: 1.25, media: 1.2, serv: 1.15, relig: 0.6 },
  ar: { pobres: 1.6, serv: 1.2, agro: 1.35, apos: 1.1 }, mx: { pobres: 1.6, seg: 1.3, relig: 1.2, media: 0.9 }
};


PG.AREAS = {
  fazenda: 'Economia e Fazenda', social: 'Desenvolvimento Social', trabalho: 'Trabalho', saude: 'Saúde',
  educacao: 'Educação', ambiente: 'Meio Ambiente e Energia', seguranca: 'Justiça e Segurança', costumes: 'Direitos e costumes',
  comercio: 'Indústria e Comércio Exterior', defesa: 'Defesa', infra: 'Infraestrutura e Cidades', governo: 'Reforma do Estado', exterior: 'Relações Exteriores'
};

PG.POLITICAS = [
  // —— Fazenda / impostos ——
  { id: 'iva', nome: 'Reforma tributária do consumo (IVA dual)', area: 'fazenda', pos: { e: 15, s: 0, a: 0, g: 20 }, ef: { pib: 0.3, inf: 0.1 }, gr: { empr: 10, merc: 8, media: -2, agro: -4 },
    exemplo: 'Brasil, EC 132/2023 (CBS e IBS no lugar de PIS, Cofins, ICMS e ISS)', desc: 'Unifica tributos sobre consumo num IVA não cumulativo, com cobrança no destino.', pec: ['br'] },
  { id: 'fortunas', nome: 'Imposto sobre grandes fortunas', area: 'fazenda', pos: { e: -65, s: -10, a: 10, g: 0 }, ef: { pib: -0.1, def: -0.3, gini: -0.8 }, gr: { merc: -18, empr: -15, pobres: 6, trab: 6, media: 2, jovens: 5 },
    exemplo: 'França, ISF (1982–2017); Espanha, imposto de solidariedade (2022)', desc: 'Tributa anualmente patrimônios muito altos. Arrecadação costuma ser modesta e há risco de fuga de capitais.' },
  { id: 'corte_ir', nome: 'Corte amplo do imposto de renda', area: 'fazenda', pos: { e: 60, s: 10, a: 0, g: 10 }, ef: { pib: 0.3, inf: 0.2, def: 0.9, gini: 0.6 }, gr: { merc: 15, empr: 14, media: 9, pobres: -4, serv: -5 },
    exemplo: 'EUA, Economic Recovery Tax Act (Reagan, 1981) e Tax Cuts and Jobs Act (2017)', desc: 'Reduz alíquotas, principalmente as mais altas e a corporativa. Aumenta o déficit no curto prazo.' },
  { id: 'isencao_ir', nome: 'Isenção do IR para a baixa renda', area: 'fazenda', pos: { e: -25, s: 0, a: 0, g: 0 }, ef: { def: 0.2, gini: -0.3, pib: 0.05 }, gr: { media: 10, trab: 10, pobres: 3, merc: -5 },
    exemplo: 'Brasil, Lei 15.270/2025 (isenção até R$ 5 mil compensada por imposto mínimo sobre altas rendas)', desc: 'Amplia a faixa de isenção, compensando com tributação sobre altas rendas.' },
  { id: 'dividendos', nome: 'Tributação de lucros e dividendos', area: 'fazenda', pos: { e: -40, s: 0, a: 0, g: 0 }, ef: { def: -0.3, gini: -0.4, pib: -0.05 }, gr: { merc: -12, empr: -10, trab: 4, pobres: 3 },
    exemplo: 'Brasil isentou dividendos em 1995; a maioria dos países da OCDE tributa', desc: 'Volta a cobrar IR sobre dividendos distribuídos a pessoas físicas.' },
  { id: 'teto', nome: 'Teto de gastos / regra fiscal rígida', area: 'fazenda', pos: { e: 55, s: 0, a: 10, g: 15 }, ef: { def: -0.8, pib: -0.1, inf: -0.3 }, gr: { merc: 18, empr: 8, serv: -14, pobres: -8, apos: -4 }, iniciativa: 'executivo',
    exemplo: 'Brasil, EC 95/2016 (substituída pelo arcabouço fiscal, LC 200/2023); "Schuldenbremse" alemã (2009)', desc: 'Limita o crescimento da despesa à inflação. Dá credibilidade, mas aperta investimentos e programas sociais.', pec: ['br', 'de'] },
  { id: 'lrf', nome: 'Lei de Responsabilidade Fiscal', area: 'fazenda', pos: { e: 35, s: 0, a: 10, g: 10 }, ef: { def: -0.4, pib: 0.05 }, gr: { merc: 10, media: 3, serv: -4 }, iniciativa: 'executivo',
    exemplo: 'Brasil, LC 101/2000', desc: 'Limites para gasto com pessoal e endividamento, com punição a gestores.' },
  { id: 'austeridade', nome: 'Pacote de austeridade', area: 'fazenda', pos: { e: 60, s: 5, a: 10, g: 20 }, ef: { def: -1.3, pib: -0.45, des: 0.4 }, gr: { merc: 14, serv: -16, pobres: -12, apos: -8, trab: -6, jovens: -5 }, iniciativa: 'executivo',
    exemplo: 'Grécia, memorandos da troika (2010–2015); Reino Unido, governo Cameron/Osborne (2010)', desc: 'Cortes amplos de despesa e aumento de impostos para reduzir o déficit rapidamente.' },
  { id: 'bc_autonomo', nome: 'Autonomia do Banco Central', area: 'fazenda', pos: { e: 45, s: 0, a: -5, g: 25 }, ef: { inf: -0.5 }, gr: { merc: 16, empr: 3, trab: -2 }, especial: 'bc',
    exemplo: 'Brasil, LC 179/2021; Bank of England (1997); Fed', desc: 'Diretores com mandato fixo, não demissíveis pelo presidente. O BC passa a seguir só a meta de inflação.' },
  { id: 'estabilizacao', nome: 'Plano de estabilização monetária', area: 'fazenda', pos: { e: 35, s: 0, a: 10, g: 20 }, ef: { pib: 0.2 }, gr: { pobres: 12, media: 12, merc: 12, trab: 6 }, iniciativa: 'executivo', decreto: true, especial: 'desinflacao',
    exemplo: 'Plano Real (Brasil, 1994): URV e nova moeda; Lei de Conversibilidade (Argentina, 1991)', desc: 'Nova âncora monetária e fiscal para acabar com a inflação alta. Só faz sentido com inflação acima de 10% ao ano.',
    cond: function (c) { return c.eco.inf > 10; }, condTxt: 'exige inflação acima de 10%' },
  { id: 'controle_precos', nome: 'Congelamento e controle de preços', area: 'fazenda', pos: { e: -70, s: 0, a: 45, g: -20 }, ef: { inf: -1.2, pib: -0.35 }, gr: { pobres: 8, trab: 5, empr: -18, agro: -14, merc: -14 }, decreto: true,
    exemplo: 'Plano Cruzado (Brasil, 1986); "Precios Cuidados" (Argentina, 2014–2023); controle de Nixon (EUA, 1971)', desc: 'Tabela preços por decreto. Segura a inflação por alguns meses, mas gera desabastecimento e ágio.' },
  // —— Estatais ——
  { id: 'privatizacao', nome: 'Programa de privatizações', area: 'fazenda', pos: { e: 70, s: 0, a: 0, g: 30 }, ef: { pib: 0.12, def: -0.3 }, gr: { merc: 16, empr: 8, serv: -16, trab: -6 }, iniciativa: 'executivo',
    exemplo: 'Reino Unido de Thatcher (British Telecom, 1984); Brasil (Vale, 1997; Telebras, 1998; Eletrobras, 2022)', desc: 'Vende estatais e usa os recursos para abater dívida.' },
  { id: 'nacionalizacao', nome: 'Nacionalização de setores estratégicos', area: 'fazenda', pos: { e: -80, s: 0, a: 40, g: -40 }, ef: { pib: -0.25, def: 0.3 }, gr: { merc: -22, empr: -15, trab: 7, serv: 6, pobres: 3 }, iniciativa: 'executivo',
    exemplo: 'Petrobras e "O petróleo é nosso" (1953); Bolívia, hidrocarbonetos (2006); México, petróleo (1938)', desc: 'O Estado assume empresas de energia, mineração ou bancos.' },
  // —— Social ——
  { id: 'transferencia', nome: 'Programa de transferência de renda', area: 'social', pos: { e: -35, s: 0, a: 5, g: 10 }, ef: { def: 0.4, gini: -1.2, pib: 0.05 }, gr: { pobres: 22, media: -3, relig: 2, merc: -3 }, iniciativa: 'executivo',
    exemplo: 'Bolsa Família (Brasil, 2003); Progresa/Oportunidades (México, 1997)', desc: 'Renda mensal às famílias pobres com condições como frequência escolar e vacinação.' },
  { id: 'renda_basica', nome: 'Renda básica universal', area: 'social', pos: { e: -55, s: -25, a: -15, g: 10 }, ef: { def: 2.5, gini: -2, des: 0.2, inf: 0.3 }, gr: { pobres: 18, jovens: 10, trab: 3, merc: -14, media: -6, empr: -6 }, iniciativa: 'executivo',
    exemplo: 'Experimento na Finlândia (2017–2018); Lei 10.835/2004 (Brasil, nunca regulamentada)', desc: 'Pagamento a todos os cidadãos, sem condição. Custo fiscal muito alto.' },
  { id: 'saude_universal', nome: 'Sistema universal de saúde', area: 'saude', pos: { e: -50, s: -10, a: 10, g: 10 }, ef: { def: 1.5, gini: -0.8, pib: 0.05 }, gr: { pobres: 16, trab: 10, media: 6, apos: 10, empr: -5, merc: -6 }, iniciativa: 'executivo',
    exemplo: 'NHS (Reino Unido, 1948); SUS (Brasil, 1988); SNS (Portugal, 1979); proposta "Medicare for All" (EUA)', desc: 'Saúde pública gratuita e universal financiada por impostos.' },
  { id: 'previdencia', nome: 'Reforma da previdência', area: 'social', pos: { e: 50, s: 5, a: 10, g: 15 }, ef: { def: -0.7, pib: 0.1 }, gr: { apos: -16, serv: -14, trab: -12, merc: 16, empr: 6, jovens: -3 }, iniciativa: 'executivo',
    exemplo: 'Brasil, EC 103/2019 (idade mínima de 65/62); França, 2023 (62 para 64 anos via 49.3)', desc: 'Idade mínima maior e regras de cálculo mais duras para equilibrar o sistema.', pec: ['br'] },
  { id: 'salario_minimo', nome: 'Valorização real do salário mínimo', area: 'trabalho', pos: { e: -30, s: 0, a: 5, g: 0 }, ef: { inf: 0.3, des: 0.2, gini: -0.6, def: 0.2 }, gr: { trab: 14, pobres: 8, apos: 8, empr: -10, merc: -6 },
    exemplo: 'Brasil, política de valorização (2007–2019, retomada em 2023); Alemanha cria mínimo federal (2015)', desc: 'Reajuste pela inflação mais o crescimento do PIB.' },
  { id: 'educacao', nome: 'Grande investimento em educação básica', area: 'educacao', pos: { e: -20, s: -10, a: 0, g: 10 }, ef: { def: 0.5, pib: 0.15, gini: -0.4 }, gr: { jovens: 12, serv: 8, pobres: 6, media: 5 },
    exemplo: 'Fundeb permanente (Brasil, EC 108/2020); Coreia do Sul (anos 1960–1990)', desc: 'Mais verba por aluno, ensino integral e valorização docente. Ganhos de produtividade aparecem no longo prazo.' },
  { id: 'habitacao', nome: 'Programa de habitação popular', area: 'infra', pos: { e: -25, s: 0, a: 0, g: 0 }, ef: { def: 0.4, pib: 0.1, des: -0.2, gini: -0.2 }, gr: { pobres: 12, empr: 5, trab: 5 }, iniciativa: 'executivo',
    exemplo: 'Minha Casa, Minha Vida (Brasil, 2009); habitação social de Viena (desde 1920)', desc: 'Subsídio e crédito para moradia de baixa renda.' },
  // —— Trabalho ——
  { id: 'reforma_trabalhista', nome: 'Reforma trabalhista (flexibilização)', area: 'trabalho', pos: { e: 55, s: 0, a: 0, g: 15 }, ef: { des: -0.4, pib: 0.15, gini: 0.4 }, gr: { empr: 16, merc: 10, agro: 6, trab: -16, serv: -4, jovens: -3 },
    exemplo: 'Brasil, Lei 13.467/2017 (negociado sobre o legislado); Alemanha, reformas Hartz (2003–2005)', desc: 'Facilita contratação, terceirização e acordos individuais; acaba com a contribuição sindical obrigatória.' },
  { id: 'jornada', nome: 'Redução da jornada de trabalho', area: 'trabalho', pos: { e: -40, s: -10, a: 0, g: 0 }, ef: { pib: -0.15, des: -0.1, inf: 0.1 }, gr: { trab: 14, jovens: 10, empr: -16, agro: -8, merc: -8 },
    exemplo: 'França, 35 horas (leis Aubry, 1998–2000); debate do fim da escala 6x1 (Brasil, 2024–2025)', desc: 'Reduz a jornada semanal sem redução de salário.', pec: ['br'] },
  { id: 'sindical', nome: 'Fortalecimento da negociação coletiva', area: 'trabalho', pos: { e: -35, s: 0, a: 0, g: 0 }, ef: { gini: -0.3, des: 0.1 }, gr: { trab: 10, serv: 6, empr: -8 },
    exemplo: 'Acordos setoriais nórdicos; PRO Act (EUA, proposta de 2021)', desc: 'Amplia o alcance dos acordos setoriais e protege a sindicalização.' },
  // —— Meio ambiente e energia ——
  { id: 'carbono', nome: 'Taxa sobre carbono', area: 'ambiente', pos: { e: 5, s: -40, a: 10, g: 40 }, ef: { pib: -0.1, inf: 0.2, def: -0.2 }, gr: { verdes: 22, agro: -12, empr: -6, media: -4, jovens: 6 },
    exemplo: 'Suécia (1991, a mais alta do mundo); Canadá (2019); mercado de carbono europeu (2005)', desc: 'Imposto por tonelada de CO2 emitida, com parte devolvida às famílias.' },
  { id: 'desmatamento', nome: 'Plano de desmatamento zero', area: 'ambiente', pos: { e: -10, s: -35, a: 25, g: 40 }, ef: { pib: -0.05 }, gr: { verdes: 24, agro: -16, jovens: 6 }, iniciativa: 'executivo', decreto: true,
    exemplo: 'PPCDAm (Brasil, 2004): o desmatamento na Amazônia caiu mais de 80% até 2012', desc: 'Fiscalização por satélite, embargo de áreas e crédito condicionado à regularidade ambiental.' },
  { id: 'renovaveis', nome: 'Subsídios à transição energética', area: 'ambiente', pos: { e: -20, s: -30, a: 0, g: 30 }, ef: { def: 0.4, pib: 0.12, des: -0.1 }, gr: { verdes: 18, empr: 6, jovens: 6, merc: -2 },
    exemplo: 'Inflation Reduction Act (EUA, 2022); Energiewende (Alemanha, desde 2000)', desc: 'Créditos fiscais para solar, eólica, hidrogênio verde e carros elétricos.' },
  { id: 'petroleo', nome: 'Abertura de nova fronteira de petróleo', area: 'ambiente', pos: { e: 30, s: 20, a: 0, g: -10 }, ef: { pib: 0.2, def: -0.2 }, gr: { verdes: -22, empr: 8, trab: 4, merc: 6, agro: 2 }, decreto: true,
    exemplo: 'Pré-sal (Brasil, 2006); Margem Equatorial (debate de 2023–2025); "drill, baby, drill" (EUA)', desc: 'Leilões de exploração em áreas novas. Gera royalties e empregos e aumenta emissões.' },
  { id: 'nuclear', nome: 'Programa de energia nuclear', area: 'ambiente', pos: { e: 10, s: 10, a: 20, g: 0 }, ef: { def: 0.3, pib: 0.08 }, gr: { verdes: -10, empr: 8, merc: 3 }, iniciativa: 'executivo',
    exemplo: 'França (plano Messmer, 1974: ~70% da eletricidade); Alemanha desligou os últimos reatores em 2023', desc: 'Novos reatores para energia firme de baixo carbono.' },
  // —— Segurança e justiça ——
  { id: 'penal', nome: 'Endurecimento das penas', area: 'seguranca', pos: { e: 0, s: 55, a: 55, g: -10 }, ef: { def: 0.15 }, gr: { relig: 10, media: 8, apos: 6, jovens: -8, pobres: -2 },
    exemplo: 'Lei dos Crimes Hediondos (Brasil, 1990); "three strikes" (Califórnia, 1994)', desc: 'Penas maiores, menos progressão de regime. Aumenta a população carcerária.' },
  { id: 'armas', nome: 'Flexibilização do acesso a armas', area: 'seguranca', pos: { e: 25, s: 55, a: -20, g: -20 }, ef: {}, gr: { agro: 12, relig: 5, media: -4, verdes: -6, jovens: -5 }, decreto: true,
    exemplo: 'Decretos de 2019 no Brasil (revogados em 2023); Segunda Emenda (EUA)', desc: 'Facilita posse e porte por civis e o registro de CACs.' },
  { id: 'controle_armas', nome: 'Controle rigoroso de armas', area: 'seguranca', pos: { e: -10, s: -35, a: 30, g: 10 }, ef: {}, gr: { agro: -12, media: 4, jovens: 4, relig: -3 },
    exemplo: 'Estatuto do Desarmamento (Brasil, 2003); recompra australiana após Port Arthur (1996)', desc: 'Restringe porte e cria recompra de armas.' },
  { id: 'drogas', nome: 'Descriminalização do porte de drogas', area: 'seguranca', pos: { e: 0, s: -60, a: -45, g: 10 }, ef: { def: -0.05 }, gr: { jovens: 12, relig: -18, apos: -6, media: -3 },
    exemplo: 'Portugal (Lei 30/2000): porte para consumo virou infração administrativa; Uruguai regulou a maconha (2013)', desc: 'Trata o usuário como questão de saúde pública, não de polícia.' },
  { id: 'cameras', nome: 'Câmeras corporais nas polícias', area: 'seguranca', pos: { e: 0, s: -15, a: -15, g: 0 }, ef: { def: 0.03 }, gr: { jovens: 6, pobres: 4, media: 2, relig: -2 },
    exemplo: 'Programa Olho Vivo (São Paulo, 2020): queda de mortes por intervenção policial', desc: 'Câmeras obrigatórias no uniforme de policiais em serviço.' },
  { id: 'anticorrupcao', nome: 'Pacote anticorrupção e Ficha Limpa', area: 'governo', pos: { e: 0, s: 10, a: 20, g: 0 }, ef: { pib: 0.05 }, gr: { media: 10, merc: 4, jovens: 5 },
    exemplo: 'Lei da Ficha Limpa (Brasil, LC 135/2010, iniciativa popular); FCPA (EUA, 1977)', desc: 'Condenados em segunda instância ficam inelegíveis; regras de compliance para empresas.' },
  // —— Costumes ——
  { id: 'casamento', nome: 'Casamento entre pessoas do mesmo sexo', area: 'costumes', pos: { e: 0, s: -60, a: -30, g: 20 }, ef: {}, gr: { jovens: 12, relig: -20, apos: -4 },
    exemplo: 'Países Baixos (2001, o primeiro); Portugal (2010); Brasil, decisão do STF (2011) e Resolução 175/CNJ (2013)', desc: 'Garante em lei o casamento civil igualitário.' },
  { id: 'aborto', nome: 'Legalização do aborto até 12–14 semanas', area: 'costumes', pos: { e: 0, s: -75, a: -30, g: 15 }, ef: {}, gr: { jovens: 10, relig: -26, apos: -6, media: -2 },
    exemplo: 'Lei Veil (França, 1975); Portugal, referendo de 2007; Argentina, Lei 27.610 (2020)', desc: 'Interrupção voluntária da gravidez no início da gestação pelo sistema de saúde.' },
  { id: 'escola_civica', nome: 'Educação religiosa e "escola sem partido"', area: 'costumes', pos: { e: 0, s: 60, a: 30, g: -10 }, ef: {}, gr: { relig: 14, jovens: -10, serv: -6 },
    exemplo: 'Projetos "Escola sem Partido" (Brasil, 2014–2019); leis estaduais nos EUA sobre currículo', desc: 'Restringe conteúdos considerados ideológicos e amplia ensino religioso.' },
  { id: 'eutanasia', nome: 'Morte medicamente assistida', area: 'costumes', pos: { e: 0, s: -55, a: -40, g: 10 }, ef: {}, gr: { jovens: 6, relig: -16, apos: -2 },
    exemplo: 'Países Baixos (2002); Espanha (2021); Portugal (Lei 22/2023)', desc: 'Permite eutanásia a doentes terminais com sofrimento grave, com várias salvaguardas.' },
  // —— Comércio e mundo ——
  { id: 'abertura', nome: 'Abertura comercial e corte de tarifas', area: 'comercio', pos: { e: 55, s: 0, a: -10, g: 60 }, ef: { pib: 0.25, inf: -0.3, des: 0.1 }, gr: { agro: 10, merc: 10, media: 4, empr: -6, trab: -6 },
    exemplo: 'Abertura de Collor (Brasil, 1990); NAFTA (1994); adesão da China à OMC (2001)', desc: 'Reduz tarifas de importação e assina acordos de livre comércio.' },
  { id: 'tarifas', nome: 'Tarifas protecionistas', area: 'comercio', pos: { e: -10, s: 20, a: 25, g: -65 }, ef: { pib: -0.25, inf: 0.5 }, gr: { trab: 5, empr: 4, agro: -12, merc: -12, media: -5 }, decreto: true, especial: 'tarifas',
    exemplo: 'Smoot-Hawley (EUA, 1930); tarifas de 2018 e de 2025 nos EUA', desc: 'Sobretaxa importações para proteger a indústria nacional. Parceiros costumam retaliar.' },
  { id: 'imigracao_restr', nome: 'Restrição à imigração', area: 'seguranca', pos: { e: 0, s: 55, a: 45, g: -60 }, ef: { pib: -0.1, inf: 0.05 }, gr: { relig: 6, trab: 4, media: 3, empr: -8, agro: -8, jovens: -8 },
    exemplo: 'Brexit (2016) e fim da livre circulação; "Title 42" (EUA, 2020–2023)', desc: 'Cotas menores, mais deportações, fronteira mais controlada.' },
  { id: 'regularizacao', nome: 'Regularização de imigrantes', area: 'seguranca', pos: { e: 10, s: -40, a: -15, g: 35 }, ef: { pib: 0.1, def: -0.05 }, gr: { empr: 6, agro: 6, jovens: 6, relig: -4, trab: -4 },
    exemplo: 'Espanha (2005, ~600 mil regularizados); IRCA (EUA, Reagan, 1986)', desc: 'Documenta quem já vive e trabalha no país.' },
  { id: 'defesa', nome: 'Aumento do gasto militar', area: 'defesa', pos: { e: 10, s: 30, a: 40, g: 0 }, ef: { def: 0.5, pib: 0.05 }, gr: { empr: 6, relig: 3, jovens: -5, verdes: -6 }, iniciativa: 'executivo',
    exemplo: 'Meta da OTAN de 2% (2014) e de 5% até 2035 (cúpula de Haia, 2025); "Zeitenwende" alemão (2022)', desc: 'Leva o orçamento de defesa a uma fatia maior do PIB.' },
  // —— Infraestrutura e Estado ——
  { id: 'infra', nome: 'Grande plano de obras públicas', area: 'infra', pos: { e: -30, s: 0, a: 10, g: 0 }, ef: { def: 0.8, pib: 0.35, des: -0.4, inf: 0.15 }, gr: { empr: 10, trab: 8, pobres: 4, merc: -6 }, iniciativa: 'executivo',
    exemplo: 'New Deal (EUA, 1933); PAC (Brasil, 2007); Infrastructure Investment and Jobs Act (EUA, 2021)', desc: 'Investimento em estradas, ferrovias, portos e saneamento.' },
  { id: 'saneamento', nome: 'Marco do saneamento com concessões', area: 'infra', pos: { e: 40, s: 0, a: 0, g: 10 }, ef: { pib: 0.08, def: -0.05 }, gr: { empr: 8, merc: 8, pobres: 4, serv: -6 },
    exemplo: 'Brasil, Lei 14.026/2020 (meta de 99% com água e 90% com esgoto até 2033)', desc: 'Abre o saneamento a concessões privadas com metas de universalização.' },
  { id: 'reforma_adm', nome: 'Reforma administrativa', area: 'governo', pos: { e: 50, s: 0, a: 10, g: 10 }, ef: { def: -0.4, pib: 0.05 }, gr: { serv: -20, merc: 12, media: 5 }, iniciativa: 'executivo',
    exemplo: 'PEC 32/2020 (Brasil, não votada); reforma do serviço público britânico (Next Steps, 1988)', desc: 'Fim da estabilidade para novos servidores e avaliação de desempenho.', pec: ['br'] },
  { id: 'redes', nome: 'Regulação das plataformas digitais', area: 'governo', pos: { e: -10, s: -10, a: 35, g: 30 }, ef: {}, gr: { media: 3, jovens: -6, relig: -4, empr: -3 },
    exemplo: 'Digital Services Act (UE, 2022); PL 2630 (Brasil, "PL das Fake News"); Online Safety Act (Reino Unido, 2023)', desc: 'Responsabiliza plataformas por conteúdo ilegal e exige transparência de algoritmos.' },
  { id: 'transparencia', nome: 'Lei de Acesso à Informação', area: 'governo', pos: { e: 0, s: -5, a: -25, g: 10 }, ef: {}, gr: { media: 5, jovens: 4 },
    exemplo: 'Freedom of Information Act (EUA, 1966); Lei 12.527/2011 (Brasil)', desc: 'Qualquer cidadão pode pedir dados públicos sem justificar.' },
  { id: 'fundo_eleitoral', nome: 'Aumento do fundo eleitoral público', area: 'governo', pos: { e: -10, s: 0, a: 10, g: 0 }, ef: { def: 0.05 }, gr: { media: -10, jovens: -6, merc: -4, pobres: -3 }, especial: 'fundos',
    exemplo: 'Brasil, Fundo Especial de Financiamento de Campanha (2017), após o STF proibir doação empresarial (2015)', desc: 'Mais dinheiro público para campanhas. Impopular, mas reforça partidos.' }
];

/* Projetos de quem governa ou legisla numa cidade, estado ou província. */
PG.PROJETOS_LOCAIS = [
  { id: 'tarifa_zero', nome: 'Tarifa zero no ônibus', custo: 6, aprov: 6, gr: { pobres: 8, jovens: 8, trab: 5, empr: -3 }, pos: { e: -40, s: -10 }, exemplo: 'Maricá (RJ, 2014); Tallinn (Estônia, 2013); Caucaia (CE)' },
  { id: 'creches', nome: 'Ampliação de vagas em creche', custo: 4, aprov: 5, gr: { pobres: 6, trab: 6, media: 4 }, pos: { e: -20, s: 0 }, exemplo: 'Meta 1 do Plano Nacional de Educação' },
  { id: 'guarda', nome: 'Guarda municipal armada e videomonitoramento', custo: 3, aprov: 4, gr: { media: 6, relig: 4, apos: 4, jovens: -4 }, pos: { e: 10, s: 40 }, exemplo: 'Muralha Paulista e programas de câmeras em diversas capitais' },
  { id: 'centro', nome: 'Revitalização do centro histórico', custo: 4, aprov: 3, gr: { empr: 6, media: 4, pobres: -2 }, pos: { e: 20, s: 0 }, exemplo: 'Porto Maravilha (Rio, 2009); Baixa de Lisboa' },
  { id: 'comissionados', nome: 'Corte de cargos comissionados', custo: -2, aprov: 4, gr: { media: 8, serv: -6, merc: 3 }, pos: { e: 40, s: 0 }, exemplo: 'Reformas administrativas municipais' },
  { id: 'iptu', nome: 'IPTU progressivo', custo: -3, aprov: -2, gr: { pobres: 4, media: -6, empr: -4 }, pos: { e: -45, s: 0 }, exemplo: 'Estatuto da Cidade (Lei 10.257/2001)' },
  { id: 'ciclovias', nome: 'Rede de ciclovias e calçadas', custo: 2, aprov: 2, gr: { jovens: 6, verdes: 8, media: -1 }, pos: { e: -10, s: -30 }, exemplo: 'Paris (plano vélo, 2015–2026); Bogotá (Ciclovía)' },
  { id: 'ubs', nome: 'Novas unidades básicas de saúde', custo: 5, aprov: 6, gr: { pobres: 8, apos: 8, trab: 4 }, pos: { e: -25, s: 0 }, exemplo: 'Estratégia Saúde da Família' },
  { id: 'zoneamento', nome: 'Revisão do plano diretor (mais adensamento)', custo: 0, aprov: 0, gr: { empr: 10, jovens: 4, media: -5, verdes: -3 }, pos: { e: 35, s: 0 }, exemplo: 'Plano Diretor de São Paulo (2014, revisão em 2023); "YIMBY" na Califórnia' },
  { id: 'parcerias', nome: 'Parceria público-privada de iluminação e lixo', custo: -1, aprov: 2, gr: { empr: 6, merc: 4, serv: -4 }, pos: { e: 45, s: 0 }, exemplo: 'PPPs de iluminação LED em capitais brasileiras' }
];

/* Legislação da União Europeia (proposta pela Comissão, codecisão PE + Conselho). */
PG.POLITICAS_UE = [
  { id: 'ue_clima', nome: 'Meta climática de −90% até 2040', area: 'clima', pos: { e: -10, s: -40, a: 10, g: 60 }, ef: { pib: -0.08, inf: 0.1 }, gr: { verdes: 18, agro: -12, empr: -6, jovens: 6 }, exemplo: 'Pacto Ecológico Europeu (2019) e Lei Europeia do Clima (2021)' },
  { id: 'ue_cbam', nome: 'Ajuste de carbono na fronteira', area: 'comercio', pos: { e: 0, s: -20, a: 10, g: 20 }, ef: { inf: 0.05 }, gr: { verdes: 10, empr: 4, agro: -3 }, exemplo: 'Regulamento CBAM (UE 2023/956)' },
  { id: 'ue_mercosul', nome: 'Acordo comercial UE–Mercosul', area: 'comercio', pos: { e: 50, s: 0, a: 0, g: 60 }, ef: { pib: 0.1, inf: -0.05 }, gr: { empr: 8, merc: 6, agro: -16, verdes: -8 }, exemplo: 'Negociado entre 1999 e 2024; agricultores franceses protestaram em massa', externo: { br: 0.15, ar: 0.12 } },
  { id: 'ue_ia', nome: 'Regulamento de Inteligência Artificial', area: 'digital', pos: { e: -10, s: -10, a: 30, g: 40 }, ef: { pib: -0.03 }, gr: { media: 3, empr: -5, jovens: -2 }, exemplo: 'AI Act (Regulamento UE 2024/1689)' },
  { id: 'ue_defesa', nome: 'Fundo europeu de defesa com dívida comum', area: 'defesa', pos: { e: -5, s: 20, a: 35, g: 60 }, ef: { pib: 0.08, def: 0.1 }, gr: { empr: 6, verdes: -6, jovens: -3 }, exemplo: 'Plano ReArm Europe / SAFE (2025, €150 bilhões em empréstimos)' },
  { id: 'ue_divida', nome: 'Novo fundo de recuperação com dívida comum', area: 'economia', pos: { e: -30, s: 0, a: 10, g: 75 }, ef: { pib: 0.2, def: 0.1 }, gr: { trab: 4, empr: 6, merc: -2 }, exemplo: 'NextGenerationEU (2020, €750 bilhões)' },
  { id: 'ue_migracao', nome: 'Pacto sobre migração e asilo', area: 'interior', pos: { e: 0, s: 30, a: 35, g: 30 }, ef: {}, gr: { relig: 4, media: 3, jovens: -5 }, exemplo: 'Pacto em Matéria de Migração e Asilo (aprovado em 2024)' },
  { id: 'ue_salario', nome: 'Diretiva de salários mínimos adequados', area: 'emprego', pos: { e: -35, s: 0, a: 5, g: 50 }, ef: { gini: -0.3, des: 0.05 }, gr: { trab: 10, empr: -8 }, exemplo: 'Diretiva (UE) 2022/2041' },
  { id: 'ue_alargamento', nome: 'Adesão da Ucrânia e da Moldávia', area: 'alargamento', pos: { e: 10, s: 0, a: 10, g: 85 }, ef: { def: 0.05 }, gr: { agro: -10, jovens: 4 }, exemplo: 'Candidaturas aceitas em 2022; negociações abertas em 2024' },
  { id: 'ue_unanimidade', nome: 'Fim da unanimidade na política externa', area: 'institucional', pos: { e: 0, s: 0, a: 20, g: 90 }, ef: {}, gr: {}, exemplo: 'Proposta da Conferência sobre o Futuro da Europa (2022)' },
  { id: 'ue_pac', nome: 'Corte de subsídios da Política Agrícola Comum', area: 'agricultura', pos: { e: 45, s: 0, a: 0, g: 30 }, ef: { def: -0.05 }, gr: { agro: -20, merc: 4, verdes: 2 }, exemplo: 'A PAC consome cerca de 1/3 do orçamento da UE' },
  { id: 'ue_digital', nome: 'Imposto digital sobre big techs', area: 'fiscal', pos: { e: -30, s: 0, a: 10, g: 40 }, ef: { def: -0.03 }, gr: { media: 4, empr: -2 }, exemplo: 'Taxas digitais nacionais (França, 2019); Pilar 2 da OCDE (imposto mínimo global de 15%)' }
];

// reação das forças de segurança às políticas
(function () {
  var SEG = { penal: 12, armas: 9, cameras: -10, drogas: -10, controle_armas: -5, defesa: 9, reforma_adm: -6, previdencia: -7, imigracao_restr: 5, regularizacao: -4, salario_minimo: 2 };
  PG.POLITICAS.forEach(function (p) { if (SEG[p.id] != null) { p.gr = p.gr || {}; p.gr.seg = SEG[p.id]; } });
})();
