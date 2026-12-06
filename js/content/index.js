import { SQL_COURSE } from './sql-course.js';
import { PYTHON_COURSE } from './python-course.js';
import { STATS_COURSE } from './stats-course.js';
import { DB_COURSE } from './db-course.js';
import { TABLEAU_COURSE } from './tableau-course.js';
import { EXP_COURSE } from './exp-course.js';
import { SQL_THEORY } from './theory-sql.js';
import { PY_THEORY } from './theory-python.js';
import { STATS_THEORY } from './theory-stats.js';
import { SQL_PLUS } from './sql-plus.js';
import { PY_PLUS } from './py-plus.js';
import { STATS_PLUS } from './stats-plus.js';
import { organizarEstatistica } from './stats/organizar.js';

export const COURSES = [SQL_COURSE, PYTHON_COURSE, STATS_COURSE, DB_COURSE, TABLEAU_COURSE, EXP_COURSE];

// Teoria antes da prática: os cards de aprofundamento entram logo depois da teoria
// de abertura da lição, antes do primeiro exercício. Um card com { before: n } entra
// antes do passo n (índice original), para explicar um exercício do meio da lição.
// Conteúdo adicional (*-plus.js): { examples: {lessonId: [passos]}, lessons: [{unit, after?, lesson}], units: [{after|before, unit}] }
const PLUS = { sql: SQL_PLUS, python: PY_PLUS, stats: STATS_PLUS };
for (const course of COURSES) {
  const plus = PLUS[course.id];
  if (!plus || course._plusMerged) continue;
  course._plusMerged = true;
  for (const { after, before, unit } of plus.units || []) {
    const i = course.units.findIndex((u) => u.id === (after || before));
    if (i < 0) throw new Error(`unidade de referência não encontrada: ${after || before}`);
    course.units.splice(after ? i + 1 : i, 0, unit);
  }
  for (const { unit: unitId, after, first, lesson } of plus.lessons || []) {
    const unit = course.units.find((u) => u.id === unitId);
    if (!unit) throw new Error(`unidade não encontrada: ${unitId}`);
    if (first) unit.lessons.unshift(lesson);
    else if (after) {
      const idx = unit.lessons.findIndex((l) => l.id === after);
      if (idx < 0) throw new Error(`lição de referência não encontrada: ${after}`);
      unit.lessons.splice(idx + 1, 0, lesson);
    }
    else unit.lessons.push(lesson);
  }
}
// Estatística: estrutura final em 5 níveis, com as lições profissionais (js/content/stats/)
organizarEstatistica(STATS_COURSE);

const mergeMaps = (...maps) => {
  const out = {};
  for (const m of maps) for (const [k, v] of Object.entries(m || {})) out[k] = [...(out[k] || []), ...v];
  return out;
};
// Guarda a ordem original dos passos (a das versões até a 1.4) para migrar progresso antigo.
for (const course of COURSES) for (const unit of course.units) for (const lesson of unit.lessons) lesson._legacySteps ??= lesson.steps.slice();

const EXTRA_THEORY = mergeMaps(SQL_THEORY, PY_THEORY, STATS_THEORY, SQL_PLUS.examples, PY_PLUS.examples, STATS_PLUS.examples);
for (const course of COURSES) {
  for (const unit of course.units) {
    for (const lesson of unit.lessons) {
      const extra = EXTRA_THEORY[lesson.id];
      if (!extra || lesson._theoryMerged) continue;
      const original = lesson.steps;
      const firstEx = original.findIndex((s) => s.type !== 'theory');
      const at = (card) => (card.before ?? (firstEx < 0 ? original.length : firstEx));
      const steps = [];
      original.forEach((step, i) => {
        for (const card of extra) if (at(card) === i) steps.push(card);
        steps.push(step);
      });
      for (const card of extra) if (at(card) >= original.length) steps.push(card);
      lesson.steps = steps;
      lesson._theoryMerged = true;
    }
  }
}

export function findLesson(lessonId) {
  for (const course of COURSES) {
    for (const unit of course.units) {
      const idx = unit.lessons.findIndex((l) => l.id === lessonId);
      if (idx >= 0) return { course, unit, lesson: unit.lessons[idx] };
    }
  }
  return null;
}

export function allLessons(course) {
  return course.units.flatMap((u) => u.lessons.map((l) => ({ ...l, unitId: u.id })));
}

// Níveis das trilhas (do básico ao especialista)
export const TRACK_LEVELS = [
  { id: 1, name: 'Básico' },
  { id: 2, name: 'Intermediário' },
  { id: 3, name: 'Avançado' },
  { id: 4, name: 'Especialista' },
  { id: 5, name: 'Sênior' },
];

// Nomes de nível próprios de cada trilha (quando diferem do padrão acima)
const LEVEL_NAMES = {
  db: { 1: 'Fundamentos', 2: 'SQL profissional', 3: 'Avançado', 4: 'Especialista', 5: 'Arquitetura' },
  stats: { 1: 'Descritiva', 2: 'Probabilidade', 3: 'Inferência e A/B', 4: 'Modelagem', 5: 'Sênior' },
  tableau: { 1: 'Leigo', 2: 'Básico', 3: 'Intermediário', 4: 'Avançado', 5: 'Master' },
  exp: { 1: 'Básico', 2: 'Intermediário', 3: 'Avançado', 4: 'Master' },
};
export const levelName = (courseId, levelId) => LEVEL_NAMES[courseId]?.[levelId] || TRACK_LEVELS.find((l) => l.id === levelId)?.name || `Nível ${levelId}`;

export const LEVEL_DESC = {
  sql: { 1: 'SELECT, filtros e agregações', 2: 'JOINs, subqueries e CTEs', 3: 'Window functions, datas, modelagem e transações', 4: 'Performance, análises de negócio e padrões de engenharia de dados' },
  python: { 1: 'Python essencial e NumPy', 2: 'pandas: seleção, agregação, junção e limpeza', 3: 'Séries temporais, visualização, extração de dados e estatística', 4: 'Desempenho, dados maiores que a memória e código de produção' },
  db: { 1: 'SGBD, ACID, modelagem, chaves, tipos, normalização e integridade', 2: 'SQL profissional: DML, junções, agregações avançadas, tratamento de dados e JSONB', 3: 'CTEs, window functions, objetos programáveis, MVCC, isolamento e locks', 4: 'Internals, índices, EXPLAIN, particionamento, backup, replicação e segurança', 5: 'OLAP, modelagem dimensional, NoSQL, vetores, cloud e migrations' },
  stats: { 1: 'Ler, limpar e resumir dados sem distorções: medidas robustas, gráficos, outliers, faltantes e armadilhas', 2: 'Probabilidade, Bayes, distribuições (inclusive caudas longas), TLC, amostragem e Monte Carlo', 3: 'Intervalos, testes de hipótese, não paramétricos, poder, CUPED e testes A/B em produção', 4: 'Correlação, regressão e diagnóstico, logística, GLMs, seleção de modelos e previsão de séries', 5: 'Inferência causal, bayesiana hierárquica, sobrevivência (Cox), multivariada e métricas de negócio' },
  tableau: { 1: 'Fundamentos de BI, ecossistema, interface e primeiros gráficos', 2: 'Pílulas azuis e verdes, agregação, datas, campos calculados, filtros e dashboards', 3: 'Ordem de operações, modelagem, LOD, cálculos de tabela, parâmetros, ações e Prep', 4: 'Densificação, gráficos customizados, espacial, estatística, TabPy, performance e governança', 5: 'Arquitetura enterprise, APIs, embedding, CI/CD, CoE e analytics agêntico' },
  exp: { 1: 'Causa e randomização, hipóteses, distribuições, p-valor, poder, tamanho de amostra, OEC e guardrails, z e Welch, A/A', 2: 'Unidade de randomização, SRM, peeking, múltiplas comparações, caudas longas, bootstrap, segmentos, MVT, ameaças à validade, pipeline SQL e EDD', 3: 'CUPED, Delta Method, testes sequenciais, bayesiano, efeitos de rede e switchback, DiD, controle sintético, IPW, RDD, IV e longo prazo', 4: 'Bandits, uplift e CATE, interleaving, avaliação off-policy, meta-análise, arquitetura de plataforma, governança e scorecards' },
};

export const levelOfLesson = (lessonId) => {
  const f = findLesson(lessonId);
  return f ? TRACK_LEVELS.find((l) => l.id === f.unit.level) : null;
};

// Identificador estável de cada passo: não muda quando novos cards de teoria ou exemplos
// entram na lição (antes, a revisão espaçada guardava a POSIÇÃO do passo, que mudava).
const hashStr = (str) => { let h = 5381; for (let i = 0; i < str.length; i++) h = ((h << 5) + h + str.charCodeAt(i)) | 0; return (h >>> 0).toString(36); };
for (const course of COURSES) {
  for (const unit of course.units) {
    for (const lesson of unit.lessons) {
      const seen = new Map();
      for (const step of lesson.steps) {
        if (step.uid) continue;
        const base = `${step.type[0]}${hashStr(`${step.type}|${step.prompt || step.question || step.title || ''}`)}`;
        const n = seen.get(base) || 0;
        seen.set(base, n + 1);
        step.uid = n ? `${base}-${n}` : base;
      }
    }
  }
}

const EXERCISE = new Set(['quiz', 'order', 'fill', 'sql', 'python', 'tableau']);

/** Encontra o exercício de uma lição a partir da referência guardada no progresso. */
export function stepByRef(lessonId, ref) {
  const f = findLesson(lessonId);
  if (!f) return null;
  const step = f.lesson.steps.find((s) => s.uid === ref);
  return step && EXERCISE.has(step.type) ? { ...f, step } : null;
}

/**
 * Converte referências antigas (posição numérica do passo) para o identificador estável.
 * Tenta primeiro a ordem original das lições (versões até a 1.4) e depois a atual.
 * Devolve null se a referência não aponta para um exercício (o cartão é descartado).
 */
export function migrateRef(lessonId, ref) {
  if (typeof ref === 'string' && !/^\d+$/.test(ref)) return stepByRef(lessonId, ref) ? ref : null;
  const i = Number(ref);
  const f = findLesson(lessonId);
  if (!f) return null;
  for (const list of [f.lesson._legacySteps, f.lesson.steps]) {
    const step = list?.[i];
    if (step && EXERCISE.has(step.type) && step.uid) return step.uid;
  }
  return null;
}
