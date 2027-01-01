import { COURSES, findLesson, allLessons, TRACK_LEVELS, LEVEL_DESC, levelName, stepByRef, migrateRef } from './content/index.js';
import { INTERVIEW, INTERVIEW_SQL, INTERVIEW_PY, LEVELS } from './content/interview.js';
import { SCHEMA_DOC } from './content/datasets.js';
import { PG_SCHEMA_DOC } from './content/pg-dataset.js';
import { pgRun, pgEvaluate, pgWarm, cancelPg } from './engines/pg-client.js';
import { runTableau, avaliarTableau, formatar as fmtTab } from './engines/tableau-engine.js';
import { SUPERSTORE, TABLEAU_SCHEMA } from './content/tableau-dataset.js';
import { withVariant } from './content/helpers.js';
import * as store from './state.js';
import { careerOf, skippedLesson, trackCareer, trackCareers } from './career.js';
import { renderMarkdown, inline, esc, highlight } from './markdown.js';
import { freshDb, runQuery, evaluateSql, initSql, createDb, friendlySqlError } from './engines/sql-engine.js';
import { runPython, friendlyPyError, cancelPython } from './engines/python-engine.js';
import { dailyMissions, settleMissions, checkAchievements, ACHIEVEMENTS, MISSION_REWARD } from './gamification.js';
import { askTutor, tutorMode, contextFromStep, isDemoRuntime, PROVIDERS, PROVIDER_ORDER, keyOf, modelOf, baseUrlOf, isConfigured, listModels, pickModel, testConnection, activeLabel, tutorConfig } from './tutor.js';
import { icon } from './icons.js';
import * as platform from './platform.js';
import * as sync from './sync.js';

export const APP_NAME = 'Datum';
const app = document.getElementById('app');
const EXERCISE_TYPES = new Set(['quiz', 'order', 'fill', 'sql', 'python', 'tableau']);
const CHECKPOINT_PASS = 0.8;
const IS_DEMO = !!window.DATALINGO_DEMO;

// ─────────────────────────────────────────── utilidades de DOM
function h(tag, attrs = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === null || v === undefined || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'html') el.innerHTML = v;
    else if (k === 'style' && typeof v === 'object') {
      for (const [prop, val] of Object.entries(v)) {
        if (prop.startsWith('--')) el.style.setProperty(prop, val);
        else el.style[prop] = val;
      }
    }
    else if (k.startsWith('on')) el.addEventListener(k.slice(2).toLowerCase(), v);
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const c of children.flat()) {
    if (c === null || c === undefined || c === false) continue;
    el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }
  return el;
}
const put = (el, ...children) => el.replaceChildren(...children.flat().filter((c) => c !== null && c !== undefined && c !== false));
const ic = (name, size = 20, cls = '') => {
  const t = document.createElement('template');
  t.innerHTML = icon(name, size, cls);
  return t.content.firstChild;
};
const shuffle = (arr) => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const fmtTime = (secs) => `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`;
const pct = (a, b) => (b ? Math.round((100 * a) / b) : 0);
const trackVar = (courseId) => `var(--c-${courseId})`;
const norm = (s) => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

// ─────────────────────────────────────────── tema, feedback, toasts, diálogos
function applyTheme() {
  const t = store.getState().settings.theme || 'dark';
  document.documentElement.dataset.theme = t;
  const dark = t === 'dark' || (t === 'system' && !window.matchMedia('(prefers-color-scheme: light)').matches);
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#000000' : '#f6f5f1');
  platform.styleStatusBar(dark);
}

function feedbackFx(kind) {
  const s = store.getState().settings;
  if (s.haptics) platform.haptic(kind === 'error' ? 'error' : 'success');
  platform.sound(kind, s.sound);
}

const toastBox = h('div', { class: 'toasts', 'aria-live': 'polite' });
document.body.append(toastBox);
function toast(text, kind = '', iconName = 'check') {
  const t = h('div', { class: `toast ${kind}` }, ic(kind === 'bad' ? 'alert' : iconName, 18), h('span', {}, text));
  toastBox.append(t);
  setTimeout(() => t.classList.add('out'), 3600);
  setTimeout(() => t.remove(), 4100);
}

let keyHandler = null;
let overlayClose = null; // fecha o diálogo/gaveta aberto (Esc e botão voltar do Android)

// Navega para um endereço; se já estivermos nele, redesenha a tela mesmo assim
// (sem isso o X da lição não fazia nada quando a sessão começava na própria tela de volta).
function navigate(href) {
  if (location.hash === href || (href === '#/' && !location.hash)) route();
  else location.hash = href;
}

function askConfirm(message, { ok = 'Confirmar', danger = false } = {}) {
  return new Promise((resolve) => {
    const prevKey = keyHandler;
    const close = (v) => { ov.remove(); keyHandler = prevKey; overlayClose = null; resolve(v); };
    const okBtn = h('button', { class: `btn ${danger ? 'danger-solid' : 'primary'}`, onclick: () => close(true) }, ok);
    const ov = h('div', { class: 'modal-backdrop', onclick: (e) => { if (e.target === ov) close(false); } },
      h('div', { class: 'modal', role: 'dialog', 'aria-modal': 'true', 'aria-label': message },
        h('p', {}, message),
        h('div', { class: 'modal-actions' }, h('button', { class: 'btn ghost', onclick: () => close(false) }, 'Cancelar'), okBtn),
      ));
    keyHandler = (e) => { if (e.key === 'Escape') close(false); if (e.key === 'Enter') { e.preventDefault(); close(true); } };
    overlayClose = () => close(false);
    document.body.append(ov);
    okBtn.focus();
  });
}

function showModal(title, body, actions = []) {
  const prevKey = keyHandler;
  const close = () => { ov.remove(); keyHandler = prevKey; overlayClose = null; };
  const ov = h('div', { class: 'modal-backdrop', onclick: (e) => { if (e.target === ov) close(); } },
    h('div', { class: 'modal wide', role: 'dialog', 'aria-modal': 'true', 'aria-label': title },
      h('div', { class: 'spread' }, h('h2', {}, title), h('button', { class: 'icon-btn', 'aria-label': 'Fechar', onclick: close }, ic('x'))),
      body,
      actions.length ? h('div', { class: 'modal-actions' }, actions.map((a) => h('button', { class: `btn ${a.primary ? 'primary' : ''}`, onclick: () => { close(); a.onclick(); } }, a.label))) : null,
    ));
  keyHandler = (e) => { if (e.key === 'Escape') close(); };
  overlayClose = close;
  document.body.append(ov);
  return close;
}

// ─────────────────────────────────────────── progresso e contagens
function lessonUnlocked(course, lessonId) {
  const s = store.getState();
  const list = allLessons(course);
  const idx = list.findIndex((l) => l.id === lessonId);
  // Também libera lições que ficaram "para trás" quando a trilha ganhou lições novas no meio:
  // se o aluno já concluiu alguma lição adiante, nada antes dela fica bloqueado.
  return idx === 0 || !!s.completed[list[idx - 1]?.id] || !!s.completed[lessonId] || list.slice(idx + 1).some((l) => s.completed[l.id]);
}

function courseProgress(course) {
  const s = store.getState();
  const list = allLessons(course);
  const done = list.filter((l) => s.completed[l.id]).length;
  const skipped = list.filter((l) => s.completed[l.id] && skippedLesson(s, l.id)).length;
  const studied = done - skipped;
  // Percentual principal em TODAS as telas: lições estudadas sobre o total.
  // Lições puladas (checkpoint) aparecem separadas e não inflam o número.
  return { done, skipped, studied, total: list.length, pct: pct(studied, list.length), skippedPct: pct(skipped, list.length) };
}

// Barra de progresso da trilha: trecho sólido = estudado, trecho hachurado = pulado.
const progressBar = (p, cls = '') => h('div', { class: `progress ${cls}`, role: 'img', 'aria-label': `${p.pct}% estudado${p.skipped ? `, ${p.skipped} lições puladas` : ''}` },
  h('div', { class: 'bar', style: { width: `${p.pct}%` } }),
  p.skipped ? h('div', { class: 'bar skipped-bar', style: { width: `${p.skippedPct}%` } }) : null);

const lessonCounts = (lesson) => ({
  theory: lesson.steps.filter((s) => s.type === 'theory' || s.type === 'example').length,
  practice: lesson.steps.filter((s) => EXERCISE_TYPES.has(s.type)).length,
});

function courseCounts(course) {
  return allLessons(course).reduce((a, l) => {
    const c = lessonCounts(l);
    return { theory: a.theory + c.theory, practice: a.practice + c.practice, lessons: a.lessons + 1 };
  }, { theory: 0, practice: 0, lessons: 0 });
}

function findUnit(unitId) {
  for (const course of COURSES) {
    const unit = course.units.find((u) => u.id === unitId);
    if (unit) return { course, unit };
  }
  return null;
}

function itemFromRef(lessonId, ref) {
  const f = stepByRef(lessonId, ref);
  return f ? { step: f.step, lessonId, stepIndex: f.step.uid, courseId: f.course.id } : null;
}

// Próxima lição: segue a trilha estudada mais recentemente.
function nextLesson() {
  const s = store.getState();
  const recent = Object.entries(s.completed).sort((a, b) => (b[1]?.at || 0) - (a[1]?.at || 0))[0];
  const found = recent ? findLesson(recent[0]) : null;
  const order = found ? [found.course, ...COURSES] : COURSES;
  for (const course of order) {
    const lesson = allLessons(course).find((l) => !s.completed[l.id]);
    if (lesson) {
      const unit = course.units.find((u) => u.id === lesson.unitId);
      return { course, unit, lesson };
    }
  }
  return null;
}

// ─────────────────────────────────────────── layout
const NAV = [
  { id: 'home', href: '#/', icon: 'home', label: 'Início' },
  { id: 'practice', href: '#/praticar', icon: 'target', label: 'Praticar' },
  { id: 'interview', href: '#/entrevistas', icon: 'briefcase', label: 'Entrevistas' },
  { id: 'doubts', href: '#/duvidas', icon: 'help', label: 'Dúvidas' },
  { id: 'awards', href: '#/conquistas', icon: 'trophy', label: 'Conquistas', desktopOnly: true },
  { id: 'profile', href: '#/perfil', icon: 'user', label: 'Perfil' },
];

// Símbolo "Sinal": um eixo com um ponto de dado subindo (a curva em ciano só aparece no tamanho grande).
export function logoSvg() {
  return `<svg viewBox="0 0 64 64" aria-hidden="true"><rect class="lg-bg" width="64" height="64" rx="15"/><circle class="lg-dot" cx="42" cy="11" r="2.7"/><circle class="lg-dot" cx="42" cy="18" r="2.7"/><circle class="lg-dot" cx="21" cy="25" r="2.7"/><circle class="lg-dot" cx="28" cy="25" r="2.7"/><circle class="lg-dot" cx="35" cy="25" r="2.7"/><circle class="lg-dot" cx="42" cy="25" r="2.7"/><circle class="lg-dot" cx="14" cy="32" r="2.7"/><circle class="lg-dot" cx="42" cy="32" r="2.7"/><circle class="lg-dot" cx="14" cy="39" r="2.7"/><circle class="lg-dot" cx="42" cy="39" r="2.7"/><circle class="lg-dot" cx="14" cy="46" r="2.7"/><circle class="lg-dot" cx="42" cy="46" r="2.7"/><circle class="lg-dot" cx="21" cy="53" r="2.7"/><circle class="lg-dot" cx="28" cy="53" r="2.7"/><circle class="lg-dot" cx="35" cy="53" r="2.7"/><circle class="lg-dot" cx="42" cy="53" r="2.7"/><circle class="lg-dot" cx="52" cy="53" r="2.5"/></svg>`;
}
const wordmark = () => h('span', { class: 'brand-name' }, APP_NAME.toLowerCase(), h('span', { class: 'accent-dot' }, '.'));

function brand() {
  return h('a', { class: 'brand', href: '#/', 'aria-label': `${APP_NAME}, início` },
    h('span', { class: 'brand-mark', html: logoSvg() }), wordmark());
}

// Trilhas no menu lateral, como pastas de um projeto (estilo editor de código)
const TRACK_DIR = { sql: 'sql/', python: 'python/', stats: 'estatistica/', db: 'postgres/', tableau: 'tableau/', exp: 'experimentos/' };
function sideTracks() {
  const s = store.getState();
  return h('div', { class: 'side-tracks' }, h('span', { class: 'eyebrow' }, 'Trilhas'),
    COURSES.map((c) => h('a', { href: `#/curso/${c.id}`, class: location.hash.startsWith(`#/curso/${c.id}`) ? 'active' : '', title: c.title },
      h('span', {}, TRACK_DIR[c.id] || `${c.id}/`), h('span', { class: 'pct' }, `${courseProgress(c).pct}%`))));
}

function levelMini() {
  const s = store.getState();
  const lv = careerOf(s);
  return h('a', { class: 'side-level', href: '#/perfil' },
    h('div', { class: 'spread' }, h('span', { class: 'eyebrow' }, 'Cargo'), h('span', { class: 'small num', style: { color: 'var(--xp)' } }, `${s.xp} XP`)),
    h('div', { class: 'lvl-title' }, lv.title),
    h('div', { class: 'progress' }, h('div', { class: 'bar', style: { width: `${Math.round(lv.progress * 100)}%`, background: 'var(--xp)' } })),
    h('div', { class: 'tiny faint' }, lv.next ? `${lv.toNext} ${lv.toNext === 1 ? 'ponto' : 'pontos'} de lições para ${lv.next}` : 'Cargo máximo alcançado'),
  );
}

function sidebar(active) {
  const due = store.dueCards().length;
  return h('aside', { class: 'sidebar' },
    brand(),
    h('nav', { class: 'nav', 'aria-label': 'Navegação principal' }, NAV.map((n) => h('a', { href: n.href, class: n.id === active ? 'active' : '' },
      ic(n.icon, 19), n.label, n.id === 'practice' && due ? h('span', { class: 'badge brand' }, due) : null))),
    sideTracks(),
    levelMini(),
  );
}

function topbar() {
  const s = store.getState();
  const lv = careerOf(s);
  return h('header', { class: 'topbar' }, brand(),
    h('a', { class: 'badge', href: '#/perfil', style: { gap: '6px' }, title: lv.title }, h('span', { class: 'num' }, `Cargo ${lv.index}`), h('span', { style: { color: 'var(--xp)' }, class: 'num' }, `${s.xp} XP`)));
}

// Barra flutuante do celular: efeito baixo-relevo aprovado
// (barra-exemplo-baixo-relevo.html), com os valores de CSS, filtro SVG e
// física copiados do exemplo. Só os destinos são os reais do Datum.
// O estado físico vive fora de bottomNav porque cada tela recria a barra;
// sem isto, a bolha assentaria de repente ao trocar de tela no meio da viagem.
const navGlass = {
  bar: null, tabs: [], accent: null, pill: null, map: null, items: [], active: null,
  current: null, down: false, x: 0, v: 0, goal: 0, lift: 0, last: 0, raf: 0,
};
const navChromium = navigator.userAgent.includes('Chrome');
const navSize = () => navGlass.bar.clientWidth / navGlass.tabs.length;

function navMakeMap() {
  const w = Math.round(navSize() - 8), hgt = 56, r = hgt / 2;
  navGlass.pill.style.width = w + 'px';
  const c = document.createElement('canvas');
  c.width = w; c.height = hgt;
  const ctx = c.getContext('2d'), img = ctx.createImageData(w, hgt);
  for (let y = 0; y < hgt; y++) for (let px = 0; px < w; px++) {
    const dx = px + .5 - Math.min(Math.max(px + .5, r), w - r);
    const dy = y + .5 - r, d = Math.hypot(dx, dy) || 1;
    const k = Math.max(0, 1 - Math.max(0, r - d) / 18) ** 2;
    img.data.set([128 - dx / d * k * 127, 128 - dy / d * k * 127, 128, 255], (y * w + px) * 4);
  }
  ctx.putImageData(img, 0, 0);
  navGlass.map.setAttribute('href', c.toDataURL());
  navGlass.map.setAttribute('width', w);
  navGlass.map.setAttribute('height', hgt);
}

function navDraw(s) {
  const w = navSize() - 8;
  const sx = 1 + navGlass.lift * .18 + s, sy = 1 + navGlass.lift * .3 - s / 2;
  navGlass.pill.style.transform = `translateX(${navGlass.x + 4}px) scale(${sx}, ${sy})`;
  const left = navGlass.x + 4 - w * (sx - 1) / 2, right = navGlass.bar.clientWidth - left - w * sx;
  const top = 4 - 56 * (sy - 1) / 2;
  navGlass.accent.style.clipPath = `inset(${top}px ${right}px ${top}px ${left}px round 99px)`;
}

function navFrame(t) {
  if (!navGlass.bar?.isConnected || !navGlass.bar.clientWidth) { navGlass.raf = 0; return; }
  const dt = Math.min((t - navGlass.last) / 1000 || .016, .032); navGlass.last = t;
  navGlass.v += (320 * (navGlass.goal - navGlass.x) - 27 * navGlass.v) * dt;
  navGlass.x += navGlass.v * dt;
  const travelling = Math.abs(navGlass.goal - navGlass.x) > 3 || Math.abs(navGlass.v) > 30;
  const target = navGlass.down || travelling ? 1 : 0;
  navGlass.lift += (target - navGlass.lift) * .2;
  navGlass.pill.classList.toggle('lens', target === 1);
  const filter = target && navChromium ? 'url(#lente)' : 'none';
  if (navGlass.pill.style.backdropFilter !== filter) navGlass.pill.style.backdropFilter = filter;
  navDraw(Math.min(Math.abs(navGlass.v) / 4000, .22));
  const moving = travelling || Math.abs(target - navGlass.lift) > .01 || Math.abs(navGlass.goal - navGlass.x) > .2;
  if (!moving) { navGlass.x = navGlass.goal; navGlass.v = 0; navGlass.lift = target; navDraw(0); }
  navGlass.raf = moving ? requestAnimationFrame(navFrame) : 0;
}
function navKick() { if (!navGlass.raf) { navGlass.last = performance.now(); navGlass.raf = requestAnimationFrame(navFrame); } }
const navAt = (e) => Math.max(0, Math.min(navGlass.bar.clientWidth - navSize(),
  e.clientX - navGlass.bar.getBoundingClientRect().left - navSize() / 2));
function navSelect(n, go = true) {
  navGlass.current = n; navGlass.goal = n * navSize();
  navGlass.tabs.forEach((b, i) => b.setAttribute('aria-current', i === n ? 'page' : 'false'));
  navKick();
  if (go && navGlass.items[n] && navGlass.items[n].id !== navGlass.active) navigate(navGlass.items[n].href);
}
addEventListener('resize', () => {
  if (!navGlass.bar?.isConnected || !navGlass.bar.clientWidth || navGlass.current === null) return;
  navMakeMap(); navGlass.x = navGlass.goal = navGlass.current * navSize(); navDraw(0);
});

function bottomNav(active) {
  const items = NAV.filter((n) => !n.desktopOnly);
  const idx = Math.max(0, items.findIndex((n) => n.id === active));
  const tabs = items.map((n) => h('a', {
    href: n.href, class: n.id === active ? 'active' : '', draggable: 'false',
    'aria-current': n.id === active ? 'page' : 'false',
  }, ic(n.icon, 21), h('span', {}, n.label)));
  const accent = h('div', { class: 'nav-accent', 'aria-hidden': 'true' },
    tabs.map((b) => { const s = document.createElement('span'); s.innerHTML = b.innerHTML; return s; }));
  const pill = h('div', { class: 'nav-pill', 'aria-hidden': 'true' });
  const filterTpl = document.createElement('template');
  filterTpl.innerHTML = `<svg width="0" height="0" style="position:absolute"><filter id="lente" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB"><feImage id="mapa" x="0" y="0" result="m"/><feDisplacementMap in="SourceGraphic" in2="m" scale="22" xChannelSelector="R" yChannelSelector="G"/></filter></svg>`;
  const nav = h('nav', { class: 'bottom-nav', 'aria-label': 'Navegação' },
    tabs, accent, pill, filterTpl.content.firstChild);
  nav.onpointerdown = (e) => {
    if (e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    navGlass.down = true; nav.setPointerCapture(e.pointerId); navGlass.goal = navAt(e); navKick();
  };
  nav.onpointermove = (e) => { if (navGlass.down) { navGlass.goal = navAt(e); navKick(); } };
  nav.onpointerup = (e) => { if (navGlass.down) { navGlass.down = false; navSelect(Math.round(navAt(e) / navSize())); } };
  nav.onpointercancel = () => { navGlass.down = false; navSelect(navGlass.current, false); };
  tabs.forEach((b, n) => b.onclick = (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    if (!e.detail) navSelect(n);
  });
  // A barra só tem largura depois de entrar na tela; microtask corre antes da pintura.
  queueMicrotask(() => {
    navGlass.bar = nav; navGlass.tabs = tabs; navGlass.accent = accent;
    navGlass.pill = pill; navGlass.map = nav.querySelector('#mapa');
    navGlass.items = items; navGlass.active = active;
    if (!nav.clientWidth) { navGlass.current = idx; navGlass.x = navGlass.goal = 0; return; }
    navMakeMap();
    if (navGlass.current === null) {
      navGlass.current = idx; navGlass.x = navGlass.goal = idx * navSize();
    } else {
      // Troca de tela por fora da barra: a bolha viaja até ao novo destino.
      navGlass.current = idx; navGlass.goal = idx * navSize();
    }
    navDraw(Math.min(Math.abs(navGlass.v) / 4000, .22));
    if (navGlass.raf || navGlass.x !== navGlass.goal || navGlass.lift) navKick();
  });
  return nav;
}

function demoBar() {
  if (!IS_DEMO) return null;
  return h('div', { class: 'demo-bar' },
    h('span', {}, h('strong', {}, 'Demonstração'), ' · o progresso mostrado é de exemplo'),
    h('button', {
      class: 'link-btn',
      onclick: async () => { if (await askConfirm('Começar do zero nesta demonstração?', { ok: 'Começar do zero' })) { store.resetProgress(); location.hash = '#/'; route(); } },
    }, 'Começar do zero'));
}

function page(active, ...children) {
  store.refresh();
  app.replaceChildren(
    h('div', { class: 'shell' },
      sidebar(active),
      h('div', { class: 'main-col' }, demoBar(), topbar(), h('main', { class: 'main' }, h('div', { class: 'container' }, ...children))),
    ),
    bottomNav(active),
  );
  window.scrollTo(0, 0);
}

const pageHead = (eyebrow, title, desc) => h('div', { class: 'page-head' }, eyebrow ? h('span', { class: 'eyebrow' }, eyebrow) : null, h('h1', {}, title), desc ? h('p', { class: 'muted' }, desc) : null);

// ─────────────────────────────────────────── INÍCIO
function missionsCard() {
  return h('section', { class: 'card' },
    h('div', { class: 'card-title' }, h('h3', {}, 'Missões de hoje'), h('span', { class: 'tiny faint' }, `+${MISSION_REWARD} XP cada`)),
    dailyMissions().map((m) => h('div', { class: `mission ${m.done ? 'done' : ''}` },
      h('span', { class: 'm-icon' }, ic(m.done ? 'check' : m.icon, 16)),
      h('div', {}, h('div', { class: 'small', style: { fontWeight: 600 } }, m.text), h('div', { class: 'progress' }, h('div', { class: 'bar', style: { width: `${pct(m.value, m.target)}%`, background: m.done ? 'var(--good)' : 'var(--accent)' } }))),
      h('span', { class: 'tiny faint num' }, `${m.value}/${m.target}`),
    )),
  );
}

function trackCard(c) {
  const p = courseProgress(c);
  const n = courseCounts(c);
  return h('a', { class: 'card track-card', href: `#/curso/${c.id}`, style: { '--track': trackVar(c.id) } },
    h('div', { class: 'spread' }, h('span', { class: 'track-icon' }, ic(c.icon, 21)), h('span', { class: 'badge', title: 'Seu cargo nesta trilha' }, trackCareer(store.getState(), c.id).rank)),
    h('div', { class: 'stack', style: { gap: '4px' } }, h('h3', {}, c.title), h('p', { class: 'small muted clamp-3' }, c.description)),
    h('div', { class: 'spread tiny faint track-counts' }, h('span', {}, `${p.studied}/${p.total} lições estudadas${p.skipped ? ` · ${p.skipped} puladas` : ''}`), h('span', { class: 'num track-pct-inline' }, `${p.pct}%`)),
    h('span', { class: 'num track-pct', 'aria-hidden': 'true' }, `${p.pct}%`),
    progressBar(p),
    h('div', { class: 'track-meta' },
      h('span', {}, ic('layers', 14), `${new Set(c.units.map((u) => u.level)).size} níveis`),
      h('span', {}, ic('book', 14), `${n.lessons} lições`),
      h('span', {}, ic('reader', 14), `${n.theory} teoria`),
      h('span', {}, ic('code', 14), `${n.practice} prática`)),
  );
}

function viewHome() {
  const s = store.getState();
  const goalPct = Math.min(100, pct(s.daily.xp, s.dailyGoal));
  const due = store.dueCards().length;
  const next = nextLesson();
  const dateStr = new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });

  const totalStudied = COURSES.reduce((a, c) => a + courseProgress(c).studied, 0);
  const totalLessonsHome = COURSES.reduce((a, c) => a + courseProgress(c).total, 0);
  page('home',
    h('div', { class: 'hello' },
      h('div', { class: 'page-head' }, h('span', { class: 'eyebrow' }, `// ${dateStr}`),
        h('h1', { class: 'hello-title' }, s.xp === 0 ? 'Bem-vindo ao Datum' : 'Bom te ver de volta', h('span', { class: 'accent-dot' }, '.')),
        h('h1', { class: 'mesa-title' }, 'Hoje.'),
        h('p', { class: 'muted hello-desc' }, 'SQL, Python, estatística, bancos de dados, Tableau e experimentação: teoria completa, muita prática e correção na hora.')),
      h('div', { class: 'goal card flat', style: { padding: '12px 16px' } },
        h('div', { class: 'ring', style: { '--p': goalPct } }, h('span', {}, `${goalPct}%`)),
        h('div', {}, h('div', { class: 'small', style: { fontWeight: 600 } }, 'Meta do dia'), h('div', { class: 'small muted num' }, `${s.daily.xp} de ${s.dailyGoal} XP`))),
    ),
    h('div', { class: 'mesa-balloons' },
      h('a', { class: 'balloon', href: '#/perfil' }, h('strong', {}, `${goalPct}%`), h('span', {}, `meta do dia · ${s.daily.xp}/${s.dailyGoal} XP`)),
      h('a', { class: 'balloon', href: '#/praticar' }, h('strong', {}, due), h('span', {}, due === 1 ? 'revisão para hoje' : 'revisões para hoje')),
      h('a', { class: 'balloon', href: '#/perfil' }, h('strong', {}, `${totalStudied}/${totalLessonsHome}`), h('span', {}, 'lições estudadas'))),
    h('div', { class: 'home-grid' },
      h('div', { class: 'stack', style: { gap: '20px' } },
        next ? h('section', { class: 'card continue', style: { '--track': trackVar(next.course.id) } },
          h('div', { class: 'stack', style: { gap: '6px' } },
            h('span', { class: 'track-chip' }, h('span', { class: 'dot' }), `${next.course.title} · Nível ${next.unit.level} · ${next.unit.title}`),
            h('h2', {}, next.lesson.title),
            h('span', { class: 'small faint' }, (() => { const c = lessonCounts(next.lesson); return `${c.theory} cards de teoria · ${c.practice} exercícios`; })())),
          h('a', { class: 'btn primary', href: `#/licao/${next.lesson.id}` }, s.xp ? 'Continuar' : 'Começar', ic('chevronRight', 18)))
          : h('section', { class: 'card' }, h('h2', {}, 'Você concluiu todas as trilhas'), h('p', { class: 'muted' }, 'Use a revisão espaçada e as entrevistas para manter tudo afiado.')),
        due ? h('a', { class: 'card review-banner', href: '#/praticar' },
          h('span', { class: 'ri' }, ic('brain', 22)),
          h('div', {}, h('div', { style: { fontWeight: 600 } }, `${due} exercício${due > 1 ? 's' : ''} para revisar hoje`), h('div', { class: 'small muted' }, 'A revisão espaçada traz de volta o que você está prestes a esquecer.')),
          ic('chevronRight', 20)) : null,
        h('div', { class: 'section' },
          h('div', { class: 'section-title' }, h('h2', {}, 'Trilhas')),
          h('div', { class: 'grid-3' }, COURSES.map(trackCard))),
      ),
      h('div', { class: 'stack', style: { gap: '20px' } },
        missionsCard(),
        h('a', { class: 'card review-banner', href: '#/entrevistas' },
          h('span', { class: 'ri', style: { background: 'var(--surface-2)', color: 'var(--ink)' } }, ic('briefcase', 22)),
          h('div', {}, h('div', { style: { fontWeight: 600 } }, 'Treino para entrevistas'), h('div', { class: 'small muted' }, `${INTERVIEW_SQL.length} de SQL e ${INTERVIEW_PY.length} de Python, de Júnior a Especialista.`)),
          ic('chevronRight', 20)),
        h('a', { class: 'card review-banner', href: '#/duvidas' },
          h('span', { class: 'ri', style: { background: 'var(--surface-2)', color: 'var(--ink)' } }, ic('help', 22)),
          h('div', {}, h('div', { style: { fontWeight: 600 } }, 'Tirar dúvidas'), h('div', { class: 'small muted' }, 'Busque em toda a teoria ou pergunte ao tutor.')),
          ic('chevronRight', 20)),
      ),
    ),
  );
}

// ─────────────────────────────────────────── TRILHA (programa)
function viewCourse(courseId) {
  const course = COURSES.find((c) => c.id === courseId);
  if (!course) return viewHome();
  // Trilha PostgreSQL: já vai abrindo o banco em segundo plano enquanto o aluno escolhe a lição.
  if (course.id === 'db') pgWarm().catch(() => {});
  const s = store.getState();
  const list = allLessons(course);
  const currentId = list.find((l) => !s.completed[l.id])?.id;
  const p = courseProgress(course);
  const n = courseCounts(course);
  const unitCard = (unit, ui) => {
      const unitDone = unit.lessons.every((l) => s.completed[l.id]);
      const unitOpen = lessonUnlocked(course, unit.lessons[0].id);
      const cp = s.checkpoints[unit.id];
      const doneCount = unit.lessons.filter((l) => s.completed[l.id]).length;
      const puladas = unit.lessons.filter((l) => s.completed[l.id] && skippedLesson(s, l.id));
      return h('section', { class: 'card unit', style: { '--track': trackVar(course.id) } },
        h('div', { class: 'unit-head' },
          h('span', { class: 'unit-num' }, String(ui + 1).padStart(2, '0')),
          h('div', {}, h('h3', {}, unit.title), h('p', { class: 'small muted' }, unit.description)),
          h('span', { class: 'small faint num' }, `${doneCount - puladas.length}/${unit.lessons.length} estudadas`)),
        puladas.length ? h('div', { class: 'skip-note small' },
          ic('flag', 14),
          h('span', {}, `${puladas.length} ${puladas.length === 1 ? 'lição marcada' : 'lições marcadas'} como concluída${puladas.length === 1 ? '' : 's'} sem estudar (checkpoint aprovado${puladas.some((l) => s.completed[l.id].via === 'professor') ? ' ou "desbloquear tudo"' : ''}).`),
          h('button', { class: 'btn ghost sm', onclick: async () => {
            if (!await askConfirm(`Voltar ${puladas.length === 1 ? 'esta lição' : `estas ${puladas.length} lições`} para "pendente"? As lições que você fez de verdade continuam concluídas.`, { ok: 'Desfazer' })) return;
            store.undoCheckpoint(unit.id, puladas.map((l) => l.id));
            backgroundSync(true);
            viewCourse(course.id);
          } }, 'Desfazer')) : null,
        unit.lessons.map((lesson) => {
          const done = s.completed[lesson.id];
          const unlocked = lessonUnlocked(course, lesson.id);
          const isCurrent = lesson.id === currentId;
          const c = lessonCounts(lesson);
          return h('button', {
            class: `lesson-row ${done ? 'done' : ''} ${isCurrent ? 'current' : ''}`,
            disabled: !unlocked,
            onclick: () => { location.hash = `#/licao/${lesson.id}`; },
          },
          h('span', { class: 'l-status' }, ic(done ? 'check' : unlocked ? 'play' : 'lock', 14)),
          h('div', {}, h('div', { class: 'l-title' }, lesson.title),
            h('div', { class: 'l-meta' }, h('span', {}, `${c.theory} teoria`), h('span', {}, `${c.practice} prática`), isCurrent ? h('span', { class: 'badge brand' }, 'próxima') : null)),
          done && skippedLesson(s, lesson.id) ? h('span', { class: 'badge', title: 'Marcada pelo checkpoint, sem estudar a lição' }, 'pulada')
            : done ? h('span', { class: 'stars', 'aria-label': `${done.stars} de 3 estrelas` }, [1, 2, 3].map((i) => h('span', { class: i <= done.stars ? '' : 'off' }, ic('star', 14)))) : h('span', {}),
          h('span', { class: 'chev' }, ic('chevronRight', 18)));
        }),
        h('button', { class: 'lesson-row checkpoint-row', disabled: !unitOpen, onclick: () => startCheckpoint(unit.id) },
          h('span', { class: 'l-status' }, ic(cp ? 'check' : 'flag', 14)),
          h('div', {}, h('div', { class: 'l-title' }, 'Checkpoint da unidade'),
            h('div', { class: 'l-meta' }, h('span', {}, cp ? `aprovado com ${Math.round(cp.score * 100)}%` : unitDone ? 'teste a unidade inteira' : 'para quem já domina: acertar 80% marca TODAS as lições da unidade como concluídas'))),
          h('span', {}), h('span', { class: 'chev' }, ic('chevronRight', 18))),
      );
    };

  page('home',
    h('a', { class: 'btn ghost sm', href: '#/', style: { alignSelf: 'flex-start' } }, ic('arrowLeft', 16), 'Início'),
    h('section', { class: 'course-head', style: { '--track': trackVar(course.id) } },
      h('span', { class: 'track-icon' }, ic(course.icon, 26)),
      h('div', { class: 'stack', style: { gap: '8px' } },
        h('h1', {}, course.title),
        h('p', { class: 'muted' }, course.description),
        (() => {
          const tc = trackCareer(s, course.id);
          return h('div', { class: 'track-role' },
            h('span', { class: 'eyebrow' }, 'Seu cargo nesta trilha'),
            h('strong', {}, tc.title),
            progressBar(p),
            h('span', { class: 'tiny faint' }, `${p.pct}% das lições estudadas · ${tc.pts}/${tc.total} pontos${tc.next ? ` · faltam ${tc.toNext} ${tc.toNext === 1 ? 'ponto' : 'pontos'} para ${tc.next}` : ' · topo da trilha'}`));
        })(),
        h('div', { class: 'stat-row' },
          h('div', {}, h('strong', {}, new Set(course.units.map((u) => u.level)).size), h('span', {}, 'níveis')),
          h('div', {}, h('strong', {}, `${p.studied}/${p.total}`), h('span', {}, p.skipped ? `lições estudadas (${p.skipped} puladas)` : 'lições estudadas')),
          h('div', {}, h('strong', {}, n.theory), h('span', {}, 'cards de teoria')),
          h('div', {}, h('strong', {}, n.practice), h('span', {}, 'exercícios práticos')),
          h('div', {}, h('strong', {}, `${p.pct}%`), h('span', {}, 'estudado'))),
        progressBar(p, 'lg'),
      ),
    ),
    TRACK_LEVELS.map((lv) => {
      const units = course.units.map((u, ui) => ({ u, ui })).filter(({ u }) => u.level === lv.id);
      if (!units.length) return null;
      const lessons = units.flatMap(({ u }) => u.lessons);
      const done = lessons.filter((l) => s.completed[l.id] && !skippedLesson(s, l.id)).length;
      const skippedLv = lessons.filter((l) => s.completed[l.id] && skippedLesson(s, l.id)).length;
      return h('section', { class: 'level-section', style: { '--track': trackVar(course.id) } },
        h('div', { class: 'level-title' },
          h('span', { class: 'level-badge' }, `Nível ${lv.id}`),
          h('div', { style: { minWidth: '0' } }, h('h2', {}, levelName(course.id, lv.id)), h('p', { class: 'small muted' }, LEVEL_DESC[course.id][lv.id])),
          h('div', { class: 'level-prog' }, h('span', { class: 'small faint num' }, `${done}/${lessons.length} estudadas`), progressBar({ pct: pct(done, lessons.length), skipped: skippedLv, skippedPct: pct(skippedLv, lessons.length) }))),
        units.map(({ u, ui }) => unitCard(u, ui)));
    }),
  );
}

// ─────────────────────────────────────────── EDITOR E TABELAS
function codeEditor(value, lang, onRun) {
  const ta = h('textarea', { class: 'editor', spellcheck: 'false', autocapitalize: 'off', autocomplete: 'off', autocorrect: 'off', 'aria-label': `Editor de ${lang === 'sql' ? 'SQL' : lang === 'tableau' ? 'cálculo do Tableau' : 'Python'}` });
  ta.value = value;
  const resize = () => { ta.style.height = 'auto'; ta.style.height = Math.max(130, ta.scrollHeight + 4) + 'px'; };
  ta.addEventListener('input', resize);
  ta.addEventListener('keydown', (e) => {
    if (e.key === 'Tab') {
      e.preventDefault();
      ta.setRangeText(lang === 'python' ? '    ' : '  ', ta.selectionStart, ta.selectionEnd, 'end');
      resize();
    } else if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      onRun?.();
    }
  });
  requestAnimationFrame(resize);
  const symbols = lang === 'sql' ? ['*', ',', "'", '(', ')', '=', '<', '>', ';', '%', '_', '.']
    : lang === 'tableau' ? ['[', ']', '(', ')', '{', '}', ':', '"', ',', '=', '<', '>', '/', '*', '+', '-']
    : ['(', ')', '[', ']', '"', ':', '=', '.', '_', '{', '}', '#', '    '];
  const kb = h('div', { class: 'symbol-bar', 'aria-label': 'Símbolos' }, symbols.map((sym) => h('button', {
    type: 'button',
    onmousedown: (e) => e.preventDefault(),
    onclick: () => { ta.focus(); ta.setRangeText(sym, ta.selectionStart, ta.selectionEnd, 'end'); ta.dispatchEvent(new Event('input')); },
  }, sym === '    ' ? '⇥' : sym)));
  const wrap = h('div', { class: 'editor-wrap' }, ta, kb);
  wrap.textarea = ta;
  return wrap;
}

function resultTable(res) {
  if (!res.columns.length) return h('div', { class: 'small faint' }, 'Comando executado (sem linhas retornadas).');
  const max = 50;
  return h('div', {},
    h('div', { class: 'table-wrap' }, h('table', { class: 'result' },
      h('thead', {}, h('tr', {}, res.columns.map((c) => h('th', {}, c)))),
      h('tbody', {}, res.values.slice(0, max).map((r) => h('tr', {}, r.map((v) => h('td', { class: v === null ? 'null' : '' }, v === null ? 'NULL' : typeof v === 'number' && !Number.isInteger(v) ? String(Math.round(v * 100) / 100) : String(v)))))),
    )),
    h('div', { class: 'table-foot' }, `${res.values.length} linha(s)${res.values.length > max ? ` · mostrando ${max}` : ''}`),
  );
}

const hintBox = (html) => h('div', { class: 'hint-box' }, ic('lightbulb', 18), h('div', { html }));

function schemaPanel(engine = 'sqlite') {
  const doc = engine === 'pg' ? PG_SCHEMA_DOC : SCHEMA_DOC;
  return h('details', { class: 'panel' },
    h('summary', {}, ic('database', 16), engine === 'pg' ? 'Esquema do banco (PostgreSQL 18)' : 'Esquema do banco'),
    h('div', { class: 'panel-body' }, h('ul', {}, doc.map((t) => h('li', {}, h('code', {}, t.tabela), ' ', t.colunas)))),
  );
}

// Mostra o resultado de uma execução no PostgreSQL (tabela, plano de execução ou erro).
function pgOutput(out, res) {
  if (!res.ok && (res.error || res.reason)) {
    const msg = typeof res.error === 'string' ? res.error : res.reason;
    put(out, h('pre', { class: 'error' }, `Erro: ${msg}`), res.hint ? hintBox(res.hint) : null);
    return;
  }
  const conjunto = (r) => (r.columns?.length === 1 && r.columns[0] === 'QUERY PLAN'
    ? h('pre', { class: 'stdout plan' }, r.values.map((x) => x[0]).join('\n'))
    : resultTable(r));
  if (res.sets?.length > 1) {
    put(out, ...res.sets.map((r, i) => h('div', { class: 'stack', style: { gap: '6px' } },
      h('div', { class: 'tiny faint' }, `Resultado ${i + 1} de ${res.sets.length}`), conjunto(r))));
  } else if (res.columns?.length) put(out, conjunto(res));
  else put(out, h('div', { class: 'small faint' }, `Comando executado${res.affected ? ` (${res.affected} linha(s) afetada(s))` : ''}. Nada foi gravado: cada execução começa do banco original.`));
  if (res.ms !== undefined) out.append(h('div', { class: 'tiny faint' }, `${res.ms} ms no PostgreSQL deste aparelho`));
}

// ─────────── Tableau: painel de dados, cenário da visualização e resultado
function tableauDataPanel() {
  const dims = TABLEAU_SCHEMA.filter((c) => c.papel === 'dimensão');
  const meds = TABLEAU_SCHEMA.filter((c) => c.papel === 'medida');
  const lista = (cs) => h('ul', {}, cs.map((c) => h('li', {}, h('code', {}, `[${c.campo}]`), ' ', c.tipo)));
  return h('details', { class: 'panel' },
    h('summary', {}, ic('table', 16), 'Painel de Dados · Superstore Brasil'),
    h('div', { class: 'panel-body' },
      h('p', { class: 'small muted' }, 'Fonte: Pedidos (≈ 4 mil itens de pedido, 2022 a 2025). Em cálculos, campos vão entre colchetes.'),
      h('p', { class: 'small', style: { fontWeight: 600, color: 'var(--c-sql)' } }, 'Dimensões (azuis)'), lista(dims),
      h('p', { class: 'small', style: { fontWeight: 600, color: 'var(--good)' } }, 'Medidas (verdes)'), lista(meds)));
}

function tableauScenario(step) {
  const itens = [];
  if (step.dims === 'linha') itens.push(['Nível', 'cada linha da base (cálculo de nível de linha)']);
  else itens.push(['Linhas', step.dims?.length ? step.dims.map((d) => `[${d}]`).join(' › ') : '(nenhuma dimensão: um único total)']);
  for (const [k, v] of Object.entries(step.campos || {})) itens.push(['Campo já criado', `[${k}] = ${v}`]);
  if (step.filtro) itens.push([step.filtro.contexto ? 'Filtro de contexto' : 'Filtro de dimensão', step.filtro.expr]);
  if (step.particao?.length) itens.push(['Calcular usando', `reinicia a cada [${step.particao.join('], [')}]`]);
  else if (step.dims !== 'linha' && /RUNNING_|WINDOW_|LOOKUP|RANK|INDEX|TOTAL|FIRST|LAST|SIZE/.test(step.solution || step.code || '')) itens.push(['Calcular usando', 'Tabela (para baixo)']);
  if (step.ordenar) itens.push(['Ordenação', `${step.ordenar.expr}, ${step.ordenar.asc ? 'crescente' : 'decrescente'}`]);
  if (step.filtroTabela) itens.push(['Filtro de cálculo de tabela', step.filtroTabela]);
  if (step.usuario) itens.push(['Usuário conectado', `${step.usuario.login}${step.usuario.grupos?.length ? ` · grupos: ${step.usuario.grupos.join(', ')}` : ''}`]);
  return h('div', { class: 'tab-scenario' }, itens.map(([k, v]) => h('div', {}, h('span', { class: 'tiny faint' }, k), h('code', {}, v))));
}

function tableauTable(res, max = 40) {
  const linhas = res.values.slice(0, max);
  const ultima = res.columns.length - 1;
  const nums = res.values.map((r) => r[ultima]).filter((v) => typeof v === 'number');
  const maxAbs = nums.length ? Math.max(...nums.map(Math.abs)) || 1 : 0;
  return h('div', {},
    h('div', { class: 'table-wrap' }, h('table', { class: 'result tab-result' },
      h('thead', {}, h('tr', {}, res.columns.map((c, i) => h('th', { class: i === ultima ? 'tab-measure' : 'tab-dim' }, c)))),
      h('tbody', {}, linhas.map((r) => h('tr', {}, r.map((v, i) => {
        if (i !== ultima || typeof v !== 'number' || !maxAbs) return h('td', { class: v === null ? 'null' : '' }, fmtTab(v));
        return h('td', { class: 'tab-bar-cell' }, h('span', { class: 'tab-bar', style: { width: `${Math.round((Math.abs(v) / maxAbs) * 100)}%`, background: v < 0 ? 'var(--bad)' : 'var(--c-tableau)' } }), h('span', { class: 'num' }, fmtTab(v)));
      })))))),
    res.values.length > max ? h('div', { class: 'tiny faint' }, `Mostrando ${max} de ${res.values.length} ${res.linhas ? 'linhas' : 'marcas'}.`) : h('div', { class: 'tiny faint' }, `${res.values.length} ${res.linhas ? 'linhas' : res.values.length === 1 ? 'marca' : 'marcas'}${res.agregado ? ` · o Tableau agregou o cálculo de linha com ${res.agregado}()` : ''}`));
}

function tableauRun(out, step, calc) {
  try {
    put(out, tableauTable(runTableau({ dados: SUPERSTORE(), calc, nome: step.nome || 'Cálculo', dims: step.dims ?? [], campos: step.campos || {}, filtro: step.filtro || null, particao: step.particao || [], mostrar: step.mostrar || [], usuario: step.usuario || null, ordenar: step.ordenar || null, filtroTabela: step.filtroTabela || null })));
  } catch (e) {
    put(out, h('pre', { class: 'error' }, e.message));
  }
}

function pythonOutput(out, res) {
  put(out);
  if (res.stdout) out.append(h('pre', { class: 'stdout' }, res.stdout));
  if (res.value?.kind === 'html') out.append(h('div', { class: 'table-wrap df', html: res.value.content }));
  if (res.value?.kind === 'text') out.append(h('pre', { class: 'stdout' }, res.value.content));
  for (const f of res.figures || []) out.append(h('img', { class: 'figure', src: `data:image/png;base64,${f}`, alt: 'Gráfico gerado pelo seu código' }));
  if (res.error) {
    out.append(h('pre', { class: 'error' }, res.error));
    const hint = friendlyPyError(res.error);
    if (hint) out.append(hintBox(hint));
  }
  if (!out.childNodes.length) out.append(h('div', { class: 'small faint' }, 'Executado sem saída. Use print() ou deixe uma expressão na última linha.'));
}

// ─────────────────────────────────────────── RENDERIZADORES DE PASSO
// Cada um devolve { el, check?, solution?, getCode?, onKey?, code? }
let footerReady = () => {};

const kindLabel = (text, extra = null) => h('div', { class: 'step-kind' }, text, extra);

const renderers = {
  theory(step) {
    return {
      el: h('div', { class: 'step theory' }, kindLabel([ic('reader', 15), 'Teoria']),
        h('div', { class: 'theory-card' }, h('div', { class: 'stack', style: { gap: '14px' } }, h('h2', {}, step.title), h('div', { class: 'md', html: renderMarkdown(step.md) })))),
    };
  },

  example(step) {
    const out = h('div', { class: 'output' });
    const isPg = step.lang === 'pg';
    const isTab = step.lang === 'tableau';
    const isSql = step.lang === 'sql' || isPg;
    const run = async () => {
      if (isTab) { tableauRun(out, step, editor.value); return; }
      put(out, h('div', { class: 'small faint loading' }, isSql ? 'Executando...' : 'Preparando o Python...'));
      if (isPg) {
        pgOutput(out, await pgRun(editor.value, (m) => put(out, h('div', { class: 'small faint loading' }, m))));
      } else if (isSql) {
        let db;
        try {
          db = await freshDb();
          put(out, resultTable(runQuery(db, editor.value)));
        } catch (e) {
          put(out, h('pre', { class: 'error' }, `Erro: ${e.message}`));
        } finally {
          db?.close();
        }
      } else {
        try { pythonOutput(out, await runPython({ setup: step.setup, code: editor.value, packages: step.packages, onStatus: (m) => put(out, h('div', { class: 'small faint loading' }, m)) })); }
        catch (e) { put(out, h('pre', { class: 'error' }, e.message)); }
      }
    };
    const wrap = codeEditor(step.code, isPg ? 'sql' : step.lang, run);
    const editor = wrap.textarea;
    if (isSql || isTab) setTimeout(() => { if (out.isConnected) run(); }, 30);
    const dataPanel = step.setup ? h('details', { class: 'panel' },
      h('summary', {}, ic('table', 16), 'Dados usados no exemplo'),
      h('div', { class: 'panel-body' }, step.setupNote ? h('p', { html: inline(step.setupNote) }) : h('pre', { class: 'code' }, h('code', { html: highlight(step.setup.trim(), 'python') })))) : null;
    return {
      el: h('div', { class: 'step theory' }, kindLabel([ic('play', 15), 'Exemplo resolvido']),
        h('div', { class: 'theory-card' }, h('div', { class: 'stack', style: { gap: '14px' } },
          h('h2', {}, step.title),
          step.md ? h('div', { class: 'md', html: renderMarkdown(step.md) }) : null,
          isTab ? tableauScenario(step) : null,
          isTab ? tableauDataPanel() : isSql ? schemaPanel(isPg ? 'pg' : 'sqlite') : dataPanel,
          wrap,
          h('div', { class: 'row' }, h('button', { class: 'btn sm', onclick: run }, ic('play', 15), isTab ? 'Ver na visualização' : isSql ? 'Executar de novo' : 'Executar exemplo'), h('span', { class: 'tiny faint' }, 'Altere o código e execute para experimentar')),
          out,
          step.after ? h('div', { class: 'md', html: renderMarkdown(step.after) }) : null))),
      code: true,
      getCode: () => editor.value,
    };
  },

  quiz(step) {
    let selected = null;
    const shuffled = shuffle(step.options.map((o, i) => ({ o, i })));
    const buttons = shuffled.map(({ o, i }, k) => h('button', {
      class: 'option',
      onclick: (e) => {
        selected = i;
        buttons.forEach((b) => b.classList.remove('selected'));
        e.currentTarget.classList.add('selected');
        footerReady(true);
      },
    }, h('span', { class: 'key' }, k + 1), h('span', { html: inline(o) })));
    const lang = step.code && /\b(import|def|print|pd\.)\b/.test(step.code) ? 'python' : 'sql';
    return {
      el: h('div', { class: 'step' },
        kindLabel([ic(step.code ? 'eye' : 'list', 15), step.code ? 'Prática · Leitura de código' : 'Prática · Questão']),
        h('h2', { html: inline(step.question) }),
        step.code ? h('pre', { class: 'code' }, h('code', { html: highlight(step.code, lang) })) : null,
        h('div', { class: 'options' }, buttons)),
      onKey: (key) => buttons[Number(key) - 1]?.click(),
      check: async () => {
        const ok = selected === step.answer;
        buttons.forEach((b, k) => {
          b.disabled = true;
          if (shuffled[k].i === step.answer) b.classList.add('correct');
          else if (shuffled[k].i === selected) b.classList.add('wrong');
        });
        return { ok, explanation: step.explanation, message: ok ? null : `Resposta correta: ${inline(step.options[step.answer])}` };
      },
    };
  },

  order(step) {
    const answer = [];
    const bank = shuffle([...step.tokens, ...step.extra].map((t, id) => ({ t, id })));
    const answerEl = h('div', { class: 'answer-line', 'aria-label': 'Sua resposta' });
    const bankEl = h('div', { class: 'bank' });
    const draw = () => {
      put(answerEl, answer.map((tok) => h('button', { class: 'chip', onclick: () => { answer.splice(answer.indexOf(tok), 1); draw(); } }, tok.t)));
      put(bankEl, bank.map((tok) => h('button', { class: 'chip', disabled: answer.includes(tok), onclick: () => { answer.push(tok); draw(); } }, tok.t)));
      footerReady(answer.length > 0);
    };
    draw();
    return {
      el: h('div', { class: 'step' }, kindLabel([ic('layers', 15), 'Prática · Montar a resposta']), h('h2', { html: inline(step.prompt) }), answerEl, bankEl),
      check: async () => {
        const ok = answer.map((a) => a.t).join(' ') === step.tokens.join(' ');
        return { ok, explanation: step.explanation, message: ok ? null : `Ordem correta: <code>${esc(step.tokens.join(' '))}</code>` };
      },
    };
  },

  fill(step) {
    const parts = step.code.split('___');
    const inputs = [];
    const code = h('pre', { class: 'code fill' });
    parts.forEach((p, i) => {
      code.append(document.createTextNode(p));
      if (i < parts.length - 1) {
        const inp = h('input', { class: 'blank', size: Math.max(4, ...step.blanks[i].map((b) => b.length)), autocapitalize: 'off', spellcheck: 'false', autocomplete: 'off', autocorrect: 'off', 'aria-label': `Lacuna ${i + 1}` });
        inp.addEventListener('input', () => footerReady(inputs.every((x) => x.value.trim())));
        inputs.push(inp);
        code.append(inp);
      }
    });
    setTimeout(() => { if (inputs[0]?.isConnected) inputs[0].focus(); }, 50);
    return {
      el: h('div', { class: 'step' }, kindLabel([ic('code', 15), 'Prática · Completar']), h('h2', { html: inline(step.prompt) }), code),
      check: async () => {
        let ok = true;
        inputs.forEach((inp, i) => {
          const good = step.blanks[i].some((b) => b.toLowerCase() === inp.value.trim().toLowerCase());
          inp.classList.add(good ? 'correct' : 'wrong');
          inp.disabled = true;
          ok = ok && good;
        });
        return { ok, explanation: step.explanation, message: ok ? null : `Resposta: ${step.blanks.map((b) => `<code>${esc(b[0])}</code>`).join(', ')}` };
      },
    };
  },

  sql(step) {
    const out = h('div', { class: 'output' });
    const isPg = step.engine === 'pg';
    const run = async () => {
      put(out, h('div', { class: 'small faint loading' }, 'Executando...'));
      if (isPg) { pgOutput(out, await pgRun(editor.value, (m) => put(out, h('div', { class: 'small faint loading' }, m)))); return; }
      let db;
      try {
        db = await freshDb();
        put(out, resultTable(runQuery(db, editor.value)));
      } catch (e) {
        const hint = friendlySqlError(e.message);
        put(out, h('pre', { class: 'error' }, `Erro: ${e.message}`), hint ? hintBox(hint) : null);
      } finally {
        db?.close();
      }
    };
    const wrap = codeEditor(step.starter, 'sql', run);
    const editor = wrap.textarea;
    editor.addEventListener('input', () => footerReady(editor.value.trim().length > 0));
    initSql();
    return {
      el: h('div', { class: 'step' },
        kindLabel([ic(step.kind === 'debug' ? 'bug' : 'database', 15), step.kind === 'debug' ? 'Prática · Encontre o bug' : isPg ? 'Prática · PostgreSQL' : 'Prática · SQL'], step.ordered ? h('span', { class: 'badge warn pill' }, 'a ordem importa') : null),
        h('h2', { html: inline(step.prompt) }),
        schemaPanel(isPg ? 'pg' : 'sqlite'),
        step.hint ? h('details', { class: 'panel' }, h('summary', {}, ic('lightbulb', 16), 'Dica'), h('div', { class: 'panel-body', html: inline(step.hint) })) : null,
        wrap,
        h('div', { class: 'row' }, h('button', { class: 'btn sm', onclick: run }, ic('play', 15), 'Executar'), h('span', { class: 'tiny faint hide-touch' }, 'Ctrl+Enter executa')),
        out),
      code: true,
      init: () => footerReady(editor.value.trim().length > 0),
      getCode: () => editor.value,
      check: async () => {
        let res;
        if (isPg) {
          res = await pgEvaluate(step, editor.value, (m) => put(out, h('div', { class: 'small faint loading' }, m)));
        } else {
          const SQL = await initSql();
          res = evaluateSql(() => createDb(SQL), step, editor.value);
        }
        if (res.error) {
          const msg = res.reason || (typeof res.error === 'string' ? res.error : 'Erro ao executar o SQL.');
          put(out, h('pre', { class: 'error' }, msg), res.hint ? hintBox(res.hint) : null);
          return { ok: false, error: true, message: msg };
        }
        put(out, h('div', { class: 'small', style: { fontWeight: 600 } }, 'Seu resultado'), resultTable(res.got));
        if (!res.ok) out.append(h('div', { class: 'small', style: { fontWeight: 600 } }, 'Resultado esperado'), resultTable(res.expected));
        return { ok: res.ok, message: res.reason, hint: res.hint };
      },
      solution: () => { editor.value = step.solution; editor.dispatchEvent(new Event('input')); },
    };
  },

  tableau(step) {
    const out = h('div', { class: 'output' });
    const run = () => tableauRun(out, step, editor.value);
    const wrap = codeEditor(step.starter, 'tableau', run);
    const editor = wrap.textarea;
    editor.addEventListener('input', () => footerReady(editor.value.trim().length > 0));
    return {
      el: h('div', { class: 'step' },
        kindLabel([ic('chart', 15), step.kind === 'debug' ? 'Prática · Corrija o cálculo' : 'Prática · Cálculo Tableau']),
        h('h2', { html: inline(step.prompt) }),
        tableauScenario(step),
        tableauDataPanel(),
        step.hint ? h('details', { class: 'panel' }, h('summary', {}, ic('lightbulb', 16), 'Dica'), h('div', { class: 'panel-body', html: inline(step.hint) })) : null,
        h('div', { class: 'tiny faint' }, `Campo calculado: ${step.nome || 'Cálculo'}`),
        wrap,
        h('div', { class: 'row' }, h('button', { class: 'btn sm', onclick: run }, ic('play', 15), 'Ver na visualização'), h('span', { class: 'tiny faint hide-touch' }, 'Ctrl+Enter executa')),
        out),
      code: true,
      init: () => footerReady(editor.value.trim().length > 0),
      getCode: () => editor.value,
      check: async () => {
        const res = avaliarTableau(step, editor.value, SUPERSTORE());
        if (res.error) {
          put(out, h('pre', { class: 'error' }, res.reason));
          return { ok: false, error: true, message: res.reason };
        }
        put(out, h('div', { class: 'small', style: { fontWeight: 600 } }, 'Sua visualização'), tableauTable(res.got));
        if (!res.ok) out.append(h('div', { class: 'small', style: { fontWeight: 600 } }, 'Visualização esperada'), tableauTable(res.expected));
        return { ok: res.ok, message: res.reason };
      },
      solution: () => { editor.value = step.solution; editor.dispatchEvent(new Event('input')); },
    };
  },

  python(step) {
    const out = h('div', { class: 'output' });
    const status = (msg) => put(out, h('div', { class: 'small faint loading' }, msg));
    const run = async () => {
      status('Preparando o Python...');
      try {
        pythonOutput(out, await runPython({ setup: step.setup, code: editor.value, packages: step.packages, onStatus: status }));
      } catch (e) {
        put(out, h('pre', { class: 'error' }, e.message));
      }
    };
    const wrap = codeEditor(step.starter, 'python', run);
    const editor = wrap.textarea;
    editor.addEventListener('input', () => footerReady(editor.value.trim().length > 0));
    const dataPanel = step.setup ? h('details', { class: 'panel' },
      h('summary', {}, ic('table', 16), 'Dados já carregados'),
      h('div', { class: 'panel-body' }, step.setupNote ? h('p', { html: inline(step.setupNote) }) : h('pre', { class: 'code' }, h('code', { html: highlight(step.setup.trim(), 'python') })))) : null;
    return {
      el: h('div', { class: 'step' },
        kindLabel([ic(step.prompt.startsWith('🐞') ? 'bug' : 'code', 15), step.prompt.startsWith('🐞') ? 'Prática · Encontre o bug' : 'Prática · Python']),
        h('h2', { html: inline(step.prompt.replace(/^🐞\s*/, '')) }),
        dataPanel,
        step.hint ? h('details', { class: 'panel' }, h('summary', {}, ic('lightbulb', 16), 'Dica'), h('div', { class: 'panel-body', html: inline(step.hint) })) : null,
        wrap,
        h('div', { class: 'row' }, h('button', { class: 'btn sm', onclick: run }, ic('play', 15), 'Executar'), h('span', { class: 'tiny faint hide-touch' }, 'Ctrl+Enter executa · a 1ª execução prepara o Python')),
        out),
      code: true,
      init: () => footerReady(editor.value.trim().length > 0),
      getCode: () => editor.value,
      check: async () => {
        status('Verificando...');
        let res;
        try {
          res = await runPython({ setup: step.setup, code: editor.value, tests: step.tests, packages: step.packages, onStatus: status });
        } catch (e) {
          put(out, h('pre', { class: 'error' }, e.message));
          return { ok: false, error: true, message: e.message };
        }
        pythonOutput(out, res);
        if (res.error) return { ok: false, error: true, message: res.error };
        if (res.testError) return { ok: false, message: esc(res.testError), hint: friendlyPyError(res.testError) };
        return { ok: true };
      },
      solution: () => { editor.value = step.solution; editor.dispatchEvent(new Event('input')); },
    };
  },
};

// Remove marcas de emoji herdadas dos enunciados (ex.: 🐞) para o visual ficar limpo.
for (const c of COURSES) for (const u of c.units) for (const l of u.lessons) for (const s of l.steps) if (s.prompt) s.prompt = s.prompt.replace(/^🐞\s*/, s.type === 'python' ? '🐞 ' : '');

// ─────────────────────────────────────────── PLAYER DE SESSÃO
// items: [{ step, lessonId, stepIndex, courseId }]
// mode: 'lesson' | 'practice' | 'review' | 'srs' | 'checkpoint' | 'interview'
let activeSession = null;

function startSession({ title, items, mode, lessonId, unitId, interview, backHref }) {
  const queue = [...items];
  const totalExercises = items.filter((it) => EXERCISE_TYPES.has(it.step.type)).length;
  const failedOnce = new Set();
  const theorySeen = new Set();
  let completedCount = 0;
  let mistakes = 0;
  let correctCount = 0;
  const startedAt = Date.now();
  let timerId = null;
  let current = null;

  const progressBar = h('div', { class: 'bar' });
  const meta = h('span', { class: 'session-meta' });
  const body = h('div', { class: 'session-body' });
  const footer = h('footer', { class: 'session-footer' });

  const exit = async () => {
    if (completedCount === 0 || await askConfirm('Sair agora? O progresso desta sessão será perdido.', { ok: 'Sair', danger: true })) {
      clearInterval(timerId);
      activeSession = null;
      navigate(backHref);
    }
  };
  activeSession = { exit, cleanup: () => clearInterval(timerId) };

  const updateHeader = () => {
    progressBar.style.width = `${pct(completedCount, items.length)}%`;
    meta.textContent = mode === 'interview' ? fmtTime(Math.round((Date.now() - startedAt) / 1000)) : `${Math.min(completedCount + 1, items.length)}/${items.length}`;
  };
  if (mode === 'interview') timerId = setInterval(updateHeader, 1000);

  const modeLabel = { lesson: null, practice: 'Prática', review: 'Revisão de erros', srs: 'Revisão espaçada', checkpoint: 'Checkpoint', interview: 'Entrevista' }[mode];
  app.replaceChildren(h('div', { class: 'session' },
    h('div', { class: 'session-top' },
      h('button', { class: 'icon-btn', 'aria-label': 'Sair', onclick: exit }, ic('x', 20)),
      h('div', { class: 'stack', style: { gap: '6px' } },
        h('div', { class: 'spread' }, h('span', { class: 'small', style: { fontWeight: 600 } }, title), modeLabel ? h('span', { class: 'tiny faint hide-sm' }, modeLabel) : null),
        h('div', { class: 'progress' }, progressBar)),
      meta,
      h('button', { class: 'btn sm', title: 'Tirar dúvida com o tutor', onclick: () => openTutorDrawer(current) }, ic('help', 16), h('span', { class: 'hide-sm' }, 'Dúvida')),
    ),
    body,
    footer,
  ));

  function showStep() {
    updateHeader();
    if (!queue.length) return finish();
    const item = queue[0];
    const r = renderers[item.step.type](item.step);
    current = { step: item.step, renderer: r, feedback: '' };
    let attempts = 0;
    let usedHelp = false;
    if (r.solution) { const show = r.solution; r.solution = () => { usedHelp = true; show(); }; }
    put(body, h('div', { class: 'step-wrap' }, r.el));
    window.scrollTo(0, 0);

    const mainBtn = h('button', { class: 'btn primary' });
    const feedback = h('div', { class: 'feedback' });
    const extra = h('div', { class: 'row' });
    footer.className = 'session-footer';
    put(footer, h('div', { class: 'footer-inner' }, feedback, h('div', { class: 'footer-actions' }, extra, mainBtn)));

    const advance = () => {
      queue.shift();
      completedCount++;
      showStep();
    };

    if (!r.check) {
      mainBtn.append('Continuar', ic('chevronRight', 18));
      footerReady = () => {};
      const go = () => {
        if (!theorySeen.has(item)) { theorySeen.add(item); store.recordTheory(); }
        advance();
      };
      mainBtn.onclick = go;
      keyHandler = (e) => { if (e.key === 'Enter') go(); };
      return;
    }

    const setMain = (label, iconName) => { put(mainBtn, label, iconName ? ic(iconName, 18) : null); };
    setMain('Verificar');
    mainBtn.disabled = true;
    footerReady = (ready) => { if (mainBtn.dataset.state !== 'done') mainBtn.disabled = !ready; };
    r.init?.();
    keyHandler = (e) => {
      const tag = document.activeElement?.tagName;
      if (r.onKey && /^[1-9]$/.test(e.key) && tag !== 'TEXTAREA' && tag !== 'INPUT') r.onKey(e.key);
      if (e.key === 'Enter' && tag !== 'TEXTAREA' && !mainBtn.disabled) { e.preventDefault(); mainBtn.click(); }
    };

    const askBtn = () => h('button', { class: 'btn ghost sm', onclick: () => openTutorDrawer(current) }, ic('help', 15), 'Perguntar ao tutor');

    const check = async () => {
      mainBtn.disabled = true;
      setMain('Verificando...');
      let res;
      try {
        res = await r.check();
      } catch (e) {
        res = { ok: false, error: true, message: e?.message || 'Erro inesperado ao verificar.' };
      }
      if (!footer.isConnected) return;
      attempts++;
      current.feedback = [res.message, res.hint].filter(Boolean).join(' ').replace(/<[^>]+>/g, '');

      if (res.error) {
        setMain('Verificar');
        mainBtn.disabled = false;
        put(feedback, h('div', { class: 'fb-title warn' }, ic('alert', 18), 'O código deu erro. Corrija e verifique de novo.'));
        put(extra, mode !== 'checkpoint' && attempts >= 2 && r.solution ? h('button', { class: 'btn ghost sm', onclick: () => { r.solution(); put(extra, askBtn()); } }, ic('eye', 15), 'Ver solução') : null, askBtn());
        return;
      }

      const firstAttempt = !failedOnce.has(item);
      if (res.ok) {
        feedbackFx('success');
        if (firstAttempt) {
          correctCount++;
          store.recordAnswer({ lessonId: item.lessonId, stepIndex: item.stepIndex, type: item.step.type, correct: true, review: ['review', 'srs'].includes(mode), courseId: item.courseId });
        }
        if (mode === 'review') store.clearMistake(item.lessonId, item.stepIndex);
        // guarda a solução escrita pelo aluno (portfólio e sincronização), se ele não viu a resposta
        if (r.getCode && ['sql', 'python', 'tableau'].includes(item.step.type) && !usedHelp) {
          const key = item.lessonId ? `${item.lessonId}#${item.stepIndex}` : interview ? `iv:${interview.id}` : null;
          store.saveSolution(key, r.getCode(), item.step.type);
        }
        footer.className = 'session-footer good';
        put(feedback,
          h('div', { class: 'fb-title' }, ic('circleCheck', 20), pick(['Correto', 'Muito bem', 'Exato', 'Perfeito'])),
          res.explanation ? h('div', { class: 'fb-text', html: inline(res.explanation) }) : null);
        put(extra);
        mainBtn.dataset.state = 'done';
        setMain('Continuar', 'chevronRight');
        mainBtn.className = 'btn good-solid';
        mainBtn.disabled = false;
        mainBtn.onclick = advance;
        keyHandler = (e) => { if (e.key === 'Enter' && document.activeElement?.tagName !== 'TEXTAREA') { e.preventDefault(); advance(); } };
        return;
      }

      feedbackFx('error');
      if (firstAttempt) store.recordAnswer({ lessonId: item.lessonId, stepIndex: item.stepIndex, type: item.step.type, correct: false, courseId: item.courseId });
      failedOnce.add(item);
      mistakes++;
      if (!['review', 'interview'].includes(mode) && item.lessonId) store.recordMistake(item.lessonId, item.stepIndex);
      footer.className = 'session-footer bad';
      put(feedback,
        h('div', { class: 'fb-title' }, ic('alert', 20), 'Ainda não'),
        res.message ? h('div', { class: 'fb-text', html: res.message }) : null,
        res.hint ? h('div', { class: 'fb-text hint-line', html: res.hint }) : null,
        res.explanation ? h('div', { class: 'fb-text', html: inline(res.explanation) }) : null);
      mainBtn.dataset.state = 'done';
      mainBtn.className = 'btn bad-solid';
      mainBtn.disabled = false;

      if (r.code) {
        put(extra, mode !== 'checkpoint' && r.solution ? h('button', {
          class: 'btn ghost sm',
          onclick: () => { r.solution(); put(extra, askBtn()); },
        }, ic('eye', 15), 'Ver solução') : null, askBtn());
        setMain(mode === 'checkpoint' ? 'Continuar' : 'Tentar de novo');
        mainBtn.onclick = mode === 'checkpoint' ? advance : () => {
          footer.className = 'session-footer';
          put(feedback);
          delete mainBtn.dataset.state;
          mainBtn.className = 'btn primary';
          setMain('Verificar');
          mainBtn.onclick = check;
        };
      } else {
        put(extra, askBtn());
        setMain('Continuar', 'chevronRight');
        // o exercício volta para o fim da fila (no checkpoint, segue em frente)
        mainBtn.onclick = mode === 'checkpoint' ? advance : () => { queue.push(queue.shift()); showStep(); };
      }
    };
    mainBtn.onclick = check;
  }

  function finish() {
    clearInterval(timerId);
    activeSession = null;
    footerReady = () => {};
    const secs = Math.round((Date.now() - startedAt) / 1000);
    const accuracy = totalExercises ? correctCount / totalExercises : 1;
    const cargoAntes = careerOf(store.getState()).index;
    const trilhaSessao = lessonId ? findLesson(lessonId)?.course?.id : unitId ? findUnit(unitId)?.course?.id : null;
    const trilhaAntes = trilhaSessao ? trackCareer(store.getState(), trilhaSessao).index : 0;
    let xp = 0;
    let stars = null;
    let headline = 'Prática concluída';
    let subline = title;
    let passed = null;
    let conceptCard = null;
    let nextAction = null;

    if (mode === 'lesson') {
      xp = 10 + totalExercises * 2 + (mistakes === 0 ? 5 : 0);
      stars = store.completeLesson(lessonId, mistakes);
      headline = 'Lição concluída';
    } else if (mode === 'checkpoint') {
      passed = accuracy >= CHECKPOINT_PASS;
      headline = passed ? 'Checkpoint aprovado' : 'Quase lá';
      subline = passed ? 'A unidade inteira foi marcada como concluída.' : `É preciso acertar ${Math.round(CHECKPOINT_PASS * 100)}%. Revise as lições e tente de novo.`;
      xp = passed ? 30 : 5 + correctCount;
      if (passed) {
        store.passCheckpoint(unitId, accuracy);
        findUnit(unitId)?.unit.lessons.forEach((l) => store.completeLesson(l.id, 1, { silent: true, via: 'checkpoint' }));
      }
    } else if (mode === 'interview') {
      const prob = interview;
      const inTime = secs <= prob.minutes * 60;
      const first = store.solveInterview(prob.id, secs);
      xp = first ? [0, 20, 30, 40, 50][prob.level] + (inTime ? 10 : 0) : 5;
      headline = inTime ? 'Resolvido dentro do tempo' : 'Problema resolvido';
      subline = `${prob.title} · tempo-alvo ${prob.minutes} min`;
      conceptCard = h('section', { class: 'card concept stack' },
        h('span', { class: 'eyebrow' }, 'Como pensar neste problema'),
        h('div', { class: 'md', html: renderMarkdown(prob.concept) }),
        h('details', { class: 'panel' }, h('summary', {}, ic('code', 16), 'Uma solução de referência'),
          h('div', { class: 'panel-body' }, h('pre', { class: 'code' }, h('code', { html: highlight(prob.step.solution, prob.step.type === 'sql' ? 'sql' : 'python') })))));
      const list = prob.step.type === 'sql' ? INTERVIEW_SQL : INTERVIEW_PY;
      const nxt = list.find((p) => p.level >= prob.level && p.id !== prob.id && !store.getState().interview[p.id]);
      if (nxt) nextAction = h('button', { class: 'btn', onclick: () => startInterview(nxt) }, 'Próximo problema', ic('chevronRight', 18));
    } else {
      xp = 5 + correctCount * 2;
    }
    store.addXp(xp);
    feedbackFx('finish');
    const missions = settleMissions();
    const awards = checkAchievements();
    backgroundSync(true);
    const lv = careerOf(store.getState());
    const leveledUp = lv.index > cargoAntes;   // promoção só por lições concluídas, nunca por XP de prática
    const tcDepois = trilhaSessao ? trackCareer(store.getState(), trilhaSessao) : null;
    const promovidoTrilha = tcDepois && tcDepois.index > trilhaAntes;

    app.replaceChildren(h('div', { class: 'finish' }, h('div', { class: 'finish-card' },
      h('span', { class: 'eyebrow' }, modeLabel || 'Lição'),
      h('h1', {}, headline),
      h('p', { class: 'muted' }, subline),
      stars ? h('div', { class: 'stars', 'aria-label': `${stars} de 3 estrelas` }, [1, 2, 3].map((i) => h('span', { class: i <= stars ? '' : 'off' }, ic('star', 26)))) : null,
      h('div', { class: 'finish-stats' },
        h('div', { class: 'fstat' }, h('span', {}, 'XP ganho'), h('strong', { style: { color: 'var(--xp)' } }, `+${xp}`)),
        h('div', { class: 'fstat' }, h('span', {}, 'Precisão'), h('strong', {}, `${Math.round(accuracy * 100)}%`)),
        h('div', { class: 'fstat' }, h('span', {}, 'Tempo'), h('strong', {}, fmtTime(secs)))),
      promovidoTrilha ? h('div', { class: 'unlock' }, ic('trend', 20), h('span', {}, 'Promoção na trilha: ', h('strong', {}, tcDepois.title))) : null,
      leveledUp ? h('div', { class: 'unlock' }, ic('trend', 20), h('span', {}, 'Promoção no cargo geral: ', h('strong', {}, lv.title))) : null,
      missions.map((m) => h('div', { class: 'unlock' }, ic('check', 18), `Missão cumprida: ${m.text} (+${MISSION_REWARD} XP)`)),
      awards.map((a) => h('div', { class: 'unlock' }, ic(a.icon, 18), h('span', {}, 'Conquista: ', h('strong', {}, a.title)))),
      conceptCard,
      h('div', { class: 'row' }, h('button', { class: 'btn primary', onclick: () => navigate(backHref) }, 'Continuar'), nextAction),
    )));
    window.scrollTo(0, 0);
    keyHandler = (e) => { if (e.key === 'Enter' && !['BUTTON', 'SUMMARY', 'A'].includes(document.activeElement?.tagName)) navigate(backHref); };
  }

  showStep();
}

function startLesson(lessonId) {
  const found = findLesson(lessonId);
  if (!found) return viewHome();
  const { course, lesson } = found;
  if (!lessonUnlocked(course, lessonId)) { location.hash = `#/curso/${course.id}`; return; }
  if (course.id === 'db') pgWarm().catch(() => {});
  const s = store.getState();
  const studied = !!s.completed[lessonId] && !skippedLesson(s, lessonId);
  const items = lesson.steps.map((step) => ({ step: studied ? withVariant(step) : step, lessonId, stepIndex: step.uid, courseId: course.id }));
  startSession({ title: lesson.title, items, mode: studied ? 'practice' : 'lesson', lessonId, backHref: `#/curso/${course.id}` });
}

async function startCheckpoint(unitId) {
  const found = findUnit(unitId);
  if (!found) return;
  const { course, unit } = found;
  const s = store.getState();
  const pendentes = unit.lessons.filter((l) => !s.completed[l.id]).length;
  if (pendentes && !await askConfirm(`O checkpoint é um teste para PULAR a unidade: se acertar 80%, as ${pendentes} lições pendentes de "${unit.title}" ficam marcadas como concluídas (aparecem como "puladas"). Para só treinar sem pular nada, use Praticar.`, { ok: 'Fazer o teste' })) return;
  const pool = unit.lessons.flatMap((l) => l.steps.map((step) => ({ step: withVariant(step), lessonId: l.id, stepIndex: step.uid, courseId: course.id })))
    .filter((it) => EXERCISE_TYPES.has(it.step.type));
  const code = shuffle(pool.filter((it) => ['sql', 'python', 'tableau'].includes(it.step.type))).slice(0, 4);
  const rest = shuffle(pool.filter((it) => !['sql', 'python', 'tableau'].includes(it.step.type))).slice(0, 10 - code.length);
  startSession({ title: `Checkpoint · ${unit.title}`, items: shuffle([...code, ...rest]), mode: 'checkpoint', unitId, backHref: `#/curso/${course.id}` });
}

function startInterview(prob) {
  startSession({ title: prob.title, items: [{ step: prob.step, courseId: prob.step.type === 'sql' ? 'sql' : 'python' }], mode: 'interview', interview: prob, backHref: `#/entrevistas/${prob.step.type === 'sql' ? 'sql' : 'python'}` });
}

function startPractice(kind) {
  const s = store.getState();
  let items = [];
  if (kind === 'review') {
    items = s.mistakes.map((m) => itemFromRef(m.lessonId, m.stepIndex)).filter(Boolean).slice(-10);
  } else if (kind === 'srs') {
    items = store.dueCards().slice(0, 10).map((c) => itemFromRef(c.lessonId, c.stepIndex)).filter(Boolean);
  } else {
    const due = store.dueCards().map((c) => itemFromRef(c.lessonId, c.stepIndex)).filter(Boolean);
    const done = Object.entries(s.completed).sort((a, b) => (b[1]?.at || 0) - (a[1]?.at || 0)).map(([id]) => id);
    const pool = [];
    for (const id of (done.length ? done : [allLessons(COURSES[0])[0].id])) {
      findLesson(id)?.lesson.steps.forEach((step) => { if (EXERCISE_TYPES.has(step.type)) pool.push(itemFromRef(id, step.uid)); });
    }
    const seen = new Set(due.map((d) => `${d.lessonId}#${d.stepIndex}`));
    items = [...due.slice(0, 4), ...shuffle(pool).filter((p) => !seen.has(`${p.lessonId}#${p.stepIndex}`))].slice(0, 8);
  }
  if (!items.length) { toast('Nada para revisar agora.'); location.hash = '#/praticar'; return; }
  items = items.map((it) => ({ ...it, step: withVariant(it.step) }));
  startSession({ title: { review: 'Revisão de erros', srs: 'Revisão espaçada' }[kind] || 'Prática rápida', items, mode: kind === 'mix' ? 'practice' : kind, backHref: '#/praticar' });
}

// ─────────────────────────────────────────── PRATICAR
function viewPractice() {
  const s = store.getState();
  const due = store.dueCards().length;
  const units = COURSES.flatMap((c) => c.units.map((u) => ({ c, u, strength: store.srsStrength(u.lessons.map((l) => l.id)), started: u.lessons.some((l) => s.completed[l.id]) }))).filter((x) => x.started);
  const card = (iconName, title, desc, onclick, disabled = false, badge = null) => h('button', { class: 'card practice-card', disabled, onclick },
    h('div', { class: 'spread', style: { width: '100%' } }, h('span', { class: 'pi' }, ic(iconName, 20)), badge),
    h('h3', {}, title), h('p', { class: 'small muted' }, desc));

  page('practice',
    pageHead('Praticar', 'Treino livre', 'Mantenha o que você aprendeu fresco. A revisão espaçada decide o que precisa voltar e quando.'),
    h('div', { class: 'practice-grid' },
      card('brain', 'Revisão espaçada', 'Os exercícios que estão na hora de relembrar.', () => startPractice('srs'), !due, due ? h('span', { class: 'badge brand' }, `${due} hoje`) : null),
      card('bolt', 'Prática rápida', '8 exercícios variados das lições que você já fez.', () => startPractice('mix')),
      card('repeat', 'Revisar erros', 'Refaça o que você errou até acertar.', () => startPractice('review'), !s.mistakes.length, s.mistakes.length ? h('span', { class: 'badge' }, s.mistakes.length) : null),
      card('terminal', 'Playground', 'SQL e Python livres, com o banco de dados completo.', () => { location.hash = '#/playground'; }),
    ),
    h('section', { class: 'card' },
      h('div', { class: 'card-title' }, h('h3', {}, 'Memória por unidade'), h('span', { class: 'tiny faint' }, 'revisão espaçada')),
      h('p', { class: 'tiny faint', style: { margin: '0 0 8px' } }, 'Quanto dos exercícios que você JÁ FEZ em cada unidade ainda está fresco na memória. Cai quando os exercícios vencem ou você erra. Não é a porcentagem concluída da unidade (essa aparece ao lado, em lições).'),
      units.length ? units.map(({ c, u, strength }) => h('div', { class: 'mastery', style: { '--track': trackVar(c.id) } },
        h('span', { class: 'track-chip', style: { color: 'var(--ink)' } }, h('span', { class: 'dot' }), u.title,
          h('span', { class: 'tiny faint', style: { marginLeft: '6px' } }, `${u.lessons.filter((l) => s.completed[l.id]).length}/${u.lessons.length} lições`)),
        h('div', { class: 'progress' }, h('div', { class: 'bar', style: { width: `${Math.round(strength * 100)}%` } })),
        h('span', { class: 'small faint num', style: { textAlign: 'right' } }, `${Math.round(strength * 100)}% fresco`)))
        : h('p', { class: 'muted small' }, 'Conclua algumas lições para ver seu domínio aqui.')),
  );
}

// ─────────────────────────────────────────── ENTREVISTAS
function viewInterviews(lang = 'sql') {
  const s = store.getState();
  const list = lang === 'python' ? INTERVIEW_PY : INTERVIEW_SQL;
  const solved = (l) => l.filter((p) => s.interview[p.id]).length;
  page('interview',
    pageHead('Entrevistas', 'Treino para entrevistas técnicas', 'Problemas no estilo dos processos seletivos para analista e cientista de dados, com cronômetro. Depois de resolver, veja como pensar no problema e uma solução de referência.'),
    h('div', { class: 'tabs', role: 'tablist' },
      h('a', { class: `tab ${lang === 'sql' ? 'active' : ''}`, href: '#/entrevistas/sql', role: 'tab' }, ic('database', 16), `SQL · ${solved(INTERVIEW_SQL)}/${INTERVIEW_SQL.length}`),
      h('a', { class: `tab ${lang === 'python' ? 'active' : ''}`, href: '#/entrevistas/python', role: 'tab' }, ic('code', 16), `Python · ${solved(INTERVIEW_PY)}/${INTERVIEW_PY.length}`)),
    LEVELS.map((lv) => {
      const probs = list.filter((p) => p.level === lv.id);
      return h('section', { class: 'card level-block' },
        h('div', { class: 'level-head' },
          h('span', { class: 'level-badge' }, `Nível ${lv.id}`),
          h('div', {}, h('h3', {}, lv.name), h('p', { class: 'small muted' }, lv.desc[lang])),
          h('span', { class: 'small faint num' }, `${solved(probs)}/${probs.length}`)),
        probs.map((p) => {
          const st = s.interview[p.id];
          return h('button', { class: 'iv-row', onclick: () => startInterview(p) },
            h('span', { class: st ? 'ok' : 'todo' }, ic(st ? 'circleCheck' : 'circle', 20)),
            h('div', {}, h('div', { class: 'iv-title' }, p.title), h('div', { class: 'tiny faint' }, st ? `melhor tempo ${fmtTime(st.bestSecs)}` : `tempo-alvo ${p.minutes} min`)),
            h('span', { class: 'chev faint' }, ic('chevronRight', 18)));
        }));
    }),
  );
}

// ─────────────────────────────────────────── DÚVIDAS (busca na teoria + tutor)
let searchIndex = null;
function buildIndex() {
  if (searchIndex) return searchIndex;
  searchIndex = [];
  for (const c of COURSES) {
    for (const u of c.units) {
      for (const l of u.lessons) {
        l.steps.forEach((s) => {
          if (s.type === 'theory') searchIndex.push({ kind: 'Teoria', title: s.title, md: s.md, courseId: c.id, where: `${c.title} · ${l.title}`, lessonId: l.id, hay: norm(`${s.title} ${s.md}`) });
          if (s.type === 'example') {
            const md = `${s.md}\n\n~~~${s.lang}\n${s.code}\n~~~\n\n${s.after}`;
            searchIndex.push({ kind: 'Exemplo', title: s.title, md, courseId: c.id, where: `${c.title} · ${l.title}`, lessonId: l.id, hay: norm(`${s.title} ${md}`) });
          }
        });
      }
    }
  }
  for (const p of INTERVIEW) {
    const lang = p.step.type === 'sql' ? 'sql' : 'python';
    searchIndex.push({ kind: 'Entrevista', title: p.title, md: p.concept, courseId: lang, where: `Entrevista ${lang === 'sql' ? 'SQL' : 'Python'} · nível ${p.level}`, problem: p, hay: norm(`${p.title} ${p.concept} ${p.step.prompt}`) });
  }
  return searchIndex;
}

function searchTheory(q) {
  const words = norm(q).split(/\s+/).filter((w) => w.length > 1);
  if (!words.length) return [];
  return buildIndex()
    .map((it) => {
      let score = 0;
      for (const w of words) {
        if (!it.hay.includes(w)) return null;
        score += norm(it.title).includes(w) ? 5 : 1;
        score += Math.min(4, it.hay.split(w).length - 1);
      }
      return { it, score };
    })
    .filter(Boolean)
    .sort((a, b) => b.score - a.score)
    .slice(0, 25)
    .map((x) => x.it);
}

function snippet(md, q) {
  const plain = md.replace(/[`*#|>~]/g, ' ').replace(/\s+/g, ' ').trim();
  const words = [...new Set(norm(q).split(/\s+/).filter((x) => x.length > 1))];
  const normPlain = norm(plain);
  const firstIdx = words.length ? normPlain.indexOf(words[0]) : -1;
  const start = Math.max(0, (firstIdx < 0 ? 0 : firstIdx) - 60);
  const slice = plain.slice(start, start + 180);
  const normSlice = norm(slice);
  // Mapeia cada caractere de normSlice de volta à posição em slice (para suportar acentos sem corromper HTML)
  const map = [];
  for (let i = 0; i < slice.length; i++) {
    const n = norm(slice[i]);
    for (let k = 0; k < n.length; k++) map.push(i);
  }
  const ranges = [];
  for (const w of words) {
    let from = 0;
    while (from < normSlice.length) {
      const idx = normSlice.indexOf(w, from);
      if (idx < 0) break;
      const s = map[idx];
      const e = (map[idx + w.length - 1] ?? s) + 1;
      ranges.push([s, e]);
      from = idx + w.length;
    }
  }
  ranges.sort((a, b) => a[0] - b[0]);
  const merged = [];
  for (const r of ranges) {
    if (!merged.length || r[0] > merged[merged.length - 1][1]) merged.push([...r]);
    else merged[merged.length - 1][1] = Math.max(merged[merged.length - 1][1], r[1]);
  }
  let out = start > 0 ? '…' : '';
  let pos = 0;
  for (const [s, e] of merged) {
    out += esc(slice.slice(pos, s)) + `<mark>${esc(slice.slice(s, e))}</mark>`;
    pos = e;
  }
  out += esc(slice.slice(pos)) + (plain.length > start + 180 ? '…' : '');
  return out;
}

function openTheory(it) {
  const actions = [];
  if (it.lessonId) actions.push({ label: 'Ir para a lição', onclick: () => { location.hash = `#/curso/${it.courseId}`; } });
  if (it.problem) actions.push({ label: 'Resolver o problema', onclick: () => startInterview(it.problem) });
  actions.push({ label: 'Perguntar ao tutor', primary: true, onclick: () => openTutorDrawer(null, `Me explique melhor: ${it.title}`) });
  showModal(it.title, h('div', { class: 'stack theory-view' }, h('span', { class: 'track-chip', style: { '--track': trackVar(it.courseId) } }, h('span', { class: 'dot' }), it.where), h('div', { class: 'md', html: renderMarkdown(it.md) })), actions);
}

const SUGGESTIONS = ['Qual a diferença entre WHERE e HAVING?', 'Quando usar LEFT JOIN?', 'Como funciona o ROW_NUMBER?', 'O que é p-valor?', 'Diferença entre loc e iloc no pandas', 'Como interpretar um intervalo de confiança?'];

function viewDoubts() {
  const resultsEl = h('div', {});
  const input = h('input', { type: 'search', placeholder: 'Buscar na teoria: JOIN, window function, groupby, p-valor...', 'aria-label': 'Buscar na teoria', autocomplete: 'off' });
  const runSearch = () => {
    const q = input.value.trim();
    if (!q) { put(resultsEl); return; }
    const res = searchTheory(q);
    put(resultsEl, h('section', { class: 'card', style: { padding: '0', overflow: 'hidden' } },
      res.length ? res.map((it) => h('button', { class: 'result', onclick: () => openTheory(it) },
        h('div', { class: 'spread' }, h('strong', {}, it.title), h('span', { class: 'badge' }, it.kind)),
        h('div', { class: 'tiny faint' }, it.where),
        h('div', { class: 'small muted', html: snippet(it.md, q) })))
        : h('div', { class: 'result', style: { cursor: 'default' } }, h('span', { class: 'muted' }, 'Nada encontrado na teoria. Pergunte ao tutor abaixo.'))));
  };
  let searchTimer = null;
  input.addEventListener('input', () => { clearTimeout(searchTimer); searchTimer = setTimeout(runSearch, 150); });

  page('doubts',
    pageHead('Dúvidas', 'Tire suas dúvidas', 'Busque em toda a teoria das trilhas e nas explicações das entrevistas, ou converse com o tutor de IA.'),
    h('div', { class: 'search' }, ic('search', 20), input),
    resultsEl,
    h('section', { class: 'card stack' },
      h('div', { class: 'card-title', style: { marginBottom: 0 } }, h('div', { class: 'row' }, ic('chat', 20), h('h3', {}, 'Tutor')), h('a', { class: 'tiny link-btn', href: '#/perfil' }, 'escolher IA')),
      chatPanel({ suggestions: SUGGESTIONS }),
    ),
  );
  setTimeout(() => { if (input.isConnected) input.focus(); }, 50);
}

// ─────────────────────────────────────────── CHAT DO TUTOR
let conversation = []; // { role, content, display? }

function chatPanel({ suggestions = [], context = '' } = {}) {
  const wrap = h('div', { class: 'chat' });
  const log = h('div', { class: 'chat-log', 'aria-live': 'polite' });
  const ta = h('textarea', { placeholder: 'Escreva sua dúvida...', rows: 2, 'aria-label': 'Sua dúvida' });
  const send = h('button', { class: 'btn primary', 'aria-label': 'Enviar' }, ic('send', 18));
  let busy = false;
  let controller = null;

  const renderLog = () => {
    put(log, conversation.map((m) => m.role === 'user'
      ? h('div', { class: 'msg user' }, m.display ?? m.content)
      : h('div', { class: 'msg bot' }, h('div', { class: 'md', html: renderMarkdown(m.content || '...') }))));
    log.scrollTop = log.scrollHeight;
  };

  const modeLine = h('div', { class: 'tiny faint' });
  const refreshModeLine = () => {
    tutorMode().then((m) => {
      if (m) put(modeLine, `Respondendo com ${activeLabel(m)} · `, h('a', { href: '#/perfil', class: 'link-btn tiny' }, 'trocar IA'));
      else put(modeLine);
    });
  };
  refreshModeLine();

  const ask = async (text) => {
    if (!text.trim() || busy) return;
    busy = true;
    send.disabled = true;
    const content = conversation.length === 0 && context ? `${context}\n\nDúvida do aluno: ${text}` : text;
    const userMsg = { role: 'user', content, display: text };
    const reply = { role: 'assistant', content: '' };
    conversation.push(userMsg, reply);
    if (conversation.length === 2) put(wrap, ...chatChildren()); // some as sugestões, mostra "Nova conversa"
    renderLog();
    const bubble = log.lastChild;
    let raf = 0;
    const myCtrl = new AbortController();
    controller = myCtrl;
    try {
      await askTutor(conversation.slice(0, -1).map(({ role, content: c }) => ({ role, content: c })), {
        signal: myCtrl.signal,
        onText: (full) => {
          if (controller !== myCtrl) return;
          reply.content = full;
          cancelAnimationFrame(raf);
          raf = requestAnimationFrame(() => {
            if (controller !== myCtrl) return;
            put(bubble, h('div', { class: 'md', html: renderMarkdown(full) }));
            log.scrollTop = log.scrollHeight;
          });
        },
      });
      cancelAnimationFrame(raf);
      if (controller !== myCtrl) return;
      renderLog();
      checkAchievements();
    } catch (e) {
      cancelAnimationFrame(raf);
      if (controller !== myCtrl) return;
      if (!reply.content) {
        const idx = conversation.indexOf(userMsg);
        if (idx >= 0) conversation.splice(idx, 2); // descarta a pergunta sem resposta
      }
      renderLog();
      if (e.code !== 'abort') {
        log.append(h('div', { class: 'msg err' }, e.message));
        log.scrollTop = log.scrollHeight;
      }
      if (e.code === 'setup') put(wrap, tutorSettings({ compact: true, onDone: () => { refreshModeLine(); put(wrap, ...chatChildren()); renderLog(); } }));
    } finally {
      cancelAnimationFrame(raf);
      if (controller === myCtrl) {
        busy = false;
        send.disabled = false;
        controller = null;
      }
    }
  };

  send.onclick = () => { const t = ta.value; ta.value = ''; ask(t); };
  ta.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send.click(); } });

  const chatChildren = () => [
    modeLine,
    conversation.length ? h('div', { class: 'spread' }, h('span', { class: 'tiny faint' }, 'As respostas podem conter erros. Confira no app.'),
      h('button', { class: 'btn ghost sm', onclick: () => { const c = controller; controller = null; c?.abort(); busy = false; send.disabled = false; conversation = []; renderLog(); put(wrap, ...chatChildren()); } }, ic('reset', 14), 'Nova conversa')) : null,
    log,
    !conversation.length && suggestions.length ? h('div', { class: 'suggestions' }, suggestions.map((sug) => h('button', { onclick: () => ask(sug) }, sug))) : null,
    h('div', { class: 'chat-input' }, ta, send),
  ];

  tutorMode().then((mode) => {
    if (!mode) put(wrap, tutorSettings({ compact: true, onDone: () => { refreshModeLine(); put(wrap, ...chatChildren()); renderLog(); } }));
    else { put(wrap, ...chatChildren()); renderLog(); }
  });
  wrap.abort = () => { const c = controller; controller = null; c?.abort(); busy = false; send.disabled = false; };
  return wrap;
}

// Painel para escolher e configurar a IA do tutor (Perfil e chat).
function tutorSettings({ onDone = null, compact = false } = {}) {
  const wrap = h('div', { class: 'stack' });
  let sel = tutorConfig().provider || 'gemini';

  const draw = () => {
    const p = PROVIDERS[sel];
    const status = h('div', { class: 'small' });
    const keyInput = p.noKey ? null : h('input', {
      type: 'password', id: `tutor-key-${sel}`, placeholder: p.optionalKey ? 'Chave (se o servidor exigir)' : p.keyHint, autocomplete: 'off',
      'aria-label': `Chave de API do ${p.name}`, value: keyOf(sel),
    });
    const baseInput = p.editableBase ? h('input', { type: 'text', id: 'tutor-base', placeholder: 'https://seu-servidor/v1', 'aria-label': 'Endereço da API', value: baseUrlOf(sel) }) : null;
    const modelInput = h('input', { type: 'text', id: `tutor-model-${sel}`, placeholder: p.defaultModel || 'escolhido automaticamente', 'aria-label': 'Modelo', value: modelOf(sel), list: `tutor-models-${sel}` });
    const modelList = h('datalist', { id: `tutor-models-${sel}` });
    const persist = () => {
      if (keyInput) store.setTutorKey(sel, keyInput.value);
      if (baseInput) store.setTutorBase(sel, baseInput.value);
      store.setTutorModel(sel, modelInput.value);
    };
    const fetchModels = async () => {
      persist();
      put(status, h('span', { class: 'loading faint' }, 'Buscando modelos...'));
      try {
        const list = await listModels(sel);
        put(modelList, list.map((m) => h('option', { value: m })));
        if (!modelInput.value) { modelInput.value = pickModel(sel, list); store.setTutorModel(sel, modelInput.value); }
        put(status, h('span', { style: { color: 'var(--good)' } }, `${list.length} modelos disponíveis. Toque no campo Modelo para escolher.`));
      } catch (e) {
        put(status, h('span', { style: { color: 'var(--bad)' } }, e.message));
      }
    };
    const activate = async () => {
      persist();
      if (!isConfigured(sel)) { put(status, h('span', { style: { color: 'var(--bad)' } }, p.editableBase ? 'Informe o endereço da API.' : 'Cole a chave de API.')); return; }
      put(status, h('span', { class: 'loading faint' }, 'Testando conexão...'));
      try {
        await testConnection(sel);
        store.setTutorProvider(sel);
        put(status, h('span', { style: { color: 'var(--good)' } }, `Conectado: ${activeLabel(sel)}`));
        toast(`Tutor ativado com ${p.name}`);
        setTimeout(() => onDone?.(), 600);
      } catch (e) {
        put(status, h('span', { style: { color: 'var(--bad)' } }, e.message));
      }
    };

    put(wrap,
      compact ? null : h('p', { class: 'small muted' }, 'Conecte a IA que você já usa. As chaves ficam salvas somente neste aparelho, são enviadas apenas ao provedor escolhido e não entram no backup. O uso é cobrado pelo provedor (o Gemini e o Groq têm cotas gratuitas).'),
      h('div', { class: 'provider-grid', role: 'radiogroup', 'aria-label': 'Provedor de IA' }, PROVIDER_ORDER.map((id) => {
        const q = PROVIDERS[id];
        return h('button', {
          class: `provider ${sel === id ? 'active' : ''}`, role: 'radio', 'aria-checked': String(sel === id),
          onclick: () => { sel = id; draw(); },
        }, h('strong', {}, q.name), h('span', { class: 'tiny faint' }, q.vendor),
          tutorConfig().provider === id && isConfigured(id) ? h('span', { class: 'badge good pill' }, 'em uso') : keyOf(id) ? h('span', { class: 'badge pill' }, 'configurado') : null);
      })),
      h('div', { class: 'stack', style: { gap: '10px' } },
        baseInput ? h('label', { class: 'field' }, h('span', { class: 'small', style: { fontWeight: 600 } }, 'Endereço da API (compatível com OpenAI)'), baseInput) : null,
        keyInput ? h('label', { class: 'field' }, h('span', { class: 'small', style: { fontWeight: 600 } }, `Chave de API do ${p.name}`), keyInput) : h('p', { class: 'small muted' }, `O ${p.name} roda no seu computador e não precisa de chave. Instale em ollama.com, baixe um modelo (ex.: ollama pull llama3.2) e permita chamadas do app: OLLAMA_ORIGINS=* ollama serve.`),
        p.keyUrl && keyInput ? h('span', { class: 'tiny faint' }, `Onde criar: ${p.keyUrl}`) : null,
        h('label', { class: 'field' }, h('span', { class: 'small', style: { fontWeight: 600 } }, 'Modelo'), h('div', { class: 'row', style: { flexWrap: 'nowrap' } }, modelInput, h('button', { class: 'btn sm', onclick: fetchModels }, ic('refresh', 14), 'Buscar modelos')), modelList),
        h('div', { class: 'row' },
          h('button', { class: 'btn primary', onclick: activate }, 'Usar esta IA'),
          keyOf(sel) ? h('button', { class: 'btn ghost sm danger', onclick: () => { store.setTutorKey(sel, ''); store.setTutorModel(sel, ''); if (tutorConfig().provider === sel) store.setTutorProvider(''); toast('Chave removida'); draw(); } }, 'Remover chave') : null),
        status),
      isDemoRuntime() ? h('p', { class: 'tiny faint' }, 'Nesta demonstração, só o Claude da página funciona (a página não pode chamar outros serviços). No app instalado, todos os provedores funcionam.') : null,
    );
  };
  draw();
  return wrap;
}

function openTutorDrawer(cur, preset = '') {
  const prevKey = keyHandler;
  conversation = [];
  const context = cur ? contextFromStep(cur.step, { code: cur.renderer?.getCode?.(), feedback: cur.feedback }) : '';
  const suggestions = cur
    ? (cur.step.type === 'theory' ? ['Pode explicar com outro exemplo?', 'Onde isso é usado no dia a dia?'] : ['Me dê uma dica sem entregar a resposta', 'Por que minha resposta está errada?', 'Explique o conceito por trás deste exercício'])
    : (preset ? [preset] : SUGGESTIONS.slice(0, 3));
  const panel = chatPanel({ suggestions, context });
  const close = () => { panel.abort?.(); ov.remove(); keyHandler = prevKey; overlayClose = null; };
  const ov = h('div', { class: 'drawer', onclick: (e) => { if (e.target === ov || e.target.classList.contains('drawer-spacer')) close(); } },
    h('div', { class: 'drawer-spacer' }),
    h('aside', { class: 'drawer-panel', role: 'dialog', 'aria-label': 'Tutor' },
      h('div', { class: 'spread' }, h('div', { class: 'row' }, ic('chat', 20), h('h3', {}, 'Tutor')), h('button', { class: 'icon-btn', 'aria-label': 'Fechar', onclick: close }, ic('x'))),
      cur ? h('div', { class: 'tiny faint' }, 'O tutor vê o enunciado e o seu código atual. Ele dá dicas antes de entregar a resposta.') : null,
      panel,
    ));
  keyHandler = (e) => { if (e.key === 'Escape') close(); };
  overlayClose = close;
  document.body.append(ov);
}

// ─────────────────────────────────────────── CONQUISTAS
function viewAchievements() {
  const s = store.getState();
  const got = ACHIEVEMENTS.filter((a) => s.achievements[a.id]).length;
  page('awards',
    pageHead('Conquistas', `${got} de ${ACHIEVEMENTS.length} desbloqueadas`, 'Marcos da sua jornada nas trilhas e nas entrevistas.'),
    h('div', { class: 'awards' }, ACHIEVEMENTS.map((a) => {
      const at = s.achievements[a.id];
      return h('div', { class: `card award ${at ? 'got' : ''}` },
        h('span', { class: 'ai' }, ic(at ? a.icon : 'lock', 20)),
        h('strong', {}, a.title),
        h('span', { class: 'small muted' }, a.desc),
        at ? h('span', { class: 'tiny', style: { color: 'var(--good)' } }, new Date(at).toLocaleDateString('pt-BR')) : null);
    })),
  );
}

// ─────────────────────────────────────────── PLAYGROUND
function viewPlayground(tab = 'sql') {
  const out = h('div', { class: 'output' });
  let editor;
  const runSql = async () => {
    let db;
    try {
      db = await freshDb();
      const results = db.exec(editor.value);
      put(out, results.length ? results.map(resultTable) : h('div', { class: 'small faint' }, 'Comando executado (sem linhas retornadas).'));
    } catch (e) {
      const hint = friendlySqlError(e.message);
      put(out, h('pre', { class: 'error' }, `Erro: ${e.message}`), hint ? hintBox(hint) : null);
    } finally {
      db?.close();
    }
  };
  const runPy = async () => {
    const status = (m) => put(out, h('div', { class: 'small faint loading' }, m));
    try {
      pythonOutput(out, await runPython({ code: editor.value, onStatus: status }));
    } catch (e) {
      put(out, h('pre', { class: 'error' }, e.message));
    }
  };
  const run = tab === 'sql' ? runSql : runPy;
  const wrap = codeEditor(tab === 'sql'
    ? "-- O banco é recriado a cada execução\nSELECT loja, ROUND(AVG(receita), 2) AS receita_media, COUNT(*) AS dias\nFROM vendas_diarias\nGROUP BY loja\nORDER BY receita_media DESC;"
    : 'import numpy as np\n\nvendas = np.array([5106, 6668, 8240])\nprint("média:", vendas.mean())\nvendas / vendas.sum()',
  tab, () => run());
  editor = wrap.textarea;

  page('practice',
    h('a', { class: 'btn ghost sm', href: '#/praticar', style: { alignSelf: 'flex-start' } }, ic('arrowLeft', 16), 'Praticar'),
    pageHead('Playground', 'Experimente à vontade', 'Sem correção e sem XP. O banco tem as tabelas da loja e os dados de estatística.'),
    h('div', { class: 'tabs' },
      h('a', { class: `tab ${tab === 'sql' ? 'active' : ''}`, href: '#/playground/sql' }, ic('database', 16), 'SQL'),
      h('a', { class: `tab ${tab === 'python' ? 'active' : ''}`, href: '#/playground/python' }, ic('code', 16), 'Python')),
    tab === 'sql' ? schemaPanel() : h('p', { class: 'small muted' }, IS_DEMO ? 'Na demonstração: NumPy, BeautifulSoup e sqlite3. No app instalado também pandas e matplotlib, offline.' : 'Disponíveis offline: pandas, NumPy, matplotlib, BeautifulSoup e sqlite3.'),
    wrap,
    h('div', { class: 'row' }, h('button', { class: 'btn primary', onclick: run }, ic('play', 16), 'Executar'), h('span', { class: 'tiny faint hide-touch' }, 'Ctrl+Enter')),
    out,
  );
}

// ─────────────────────────────────────────── PERFIL E ESTATÍSTICAS
function weeklyXp(weeks = 10) {
  const s = store.getState();
  const out = [];
  const now = new Date();
  const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - ((now.getDay() + 6) % 7));
  for (let w = weeks - 1; w >= 0; w--) {
    const start = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() - w * 7);
    let xp = 0;
    for (let d = 0; d < 7; d++) xp += s.history[store.today(new Date(start.getFullYear(), start.getMonth(), start.getDate() + d))] || 0;
    out.push({ label: start.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }), xp });
  }
  return out;
}

function barChart(data) {
  const W = 640;
  const H = 210;
  const pad = { l: 40, r: 8, t: 12, b: 28 };
  const max = Math.max(10, ...data.map((d) => d.xp));
  const step = Math.pow(10, Math.floor(Math.log10(max))) / (max / Math.pow(10, Math.floor(Math.log10(max))) > 5 ? 0.5 : 1);
  const top = Math.ceil(max / step) * step;
  const y = (v) => pad.t + (H - pad.t - pad.b) * (1 - v / top);
  const bw = (W - pad.l - pad.r) / data.length;
  const ticks = [0, top / 2, top];
  const tip = h('div', { class: 'tooltip', hidden: true });
  const svgNS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(svgNS, 'svg');
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', `XP por semana nas últimas ${data.length} semanas. ${data.map((d) => `${d.label}: ${d.xp} XP`).join('; ')}`);
  const el = (tag, attrs) => { const e = document.createElementNS(svgNS, tag); for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v); return e; };
  for (const t of ticks) {
    svg.append(el('line', { x1: pad.l, x2: W - pad.r, y1: y(t), y2: y(t), class: t === 0 ? 'axis' : 'grid' }));
    const lbl = el('text', { x: pad.l - 8, y: y(t) + 4, 'text-anchor': 'end' });
    lbl.textContent = Math.round(t);
    svg.append(lbl);
  }
  data.forEach((d, i) => {
    const x = pad.l + i * bw + bw * 0.22;
    const w = bw * 0.56;
    const yy = y(d.xp);
    const base = y(0);
    const r = Math.min(4, (base - yy) / 2, w / 2);
    if (d.xp > 0) {
      const path = el('path', { class: `bar${i === data.length - 1 ? ' hot' : ''}`, d: `M${x},${base} V${yy + r} Q${x},${yy} ${x + r},${yy} H${x + w - r} Q${x + w},${yy} ${x + w},${yy + r} V${base} Z` });
      svg.append(path);
    }
    const hit = el('rect', { x: pad.l + i * bw, y: pad.t, width: bw, height: H - pad.t - pad.b, fill: 'transparent' });
    hit.addEventListener('mouseenter', () => {
      tip.hidden = false;
      tip.textContent = `Semana de ${d.label}: ${d.xp} XP`;
      const rect = svg.getBoundingClientRect();
      tip.style.left = `${((x + w / 2) / W) * rect.width}px`;
      tip.style.top = `${(Math.min(yy, base - 2) / H) * rect.height}px`;
    });
    hit.addEventListener('mouseleave', () => { tip.hidden = true; });
    svg.append(hit);
    if (i % 2 === (data.length - 1) % 2) {
      const lbl = el('text', { x: x + w / 2, y: H - 8, 'text-anchor': 'middle' });
      lbl.textContent = d.label;
      svg.append(lbl);
    }
  });
  return h('div', { class: 'chart' }, svg, tip);
}

function settingRow(title, desc, control) {
  return h('div', { class: 'setting' }, h('div', {}, h('div', { style: { fontWeight: 600 } }, title), desc ? h('div', { class: 'small muted' }, desc) : null), control);
}

function toggle(id, label, value, onchange) {
  return h('label', { class: 'switch', for: id }, h('input', { type: 'checkbox', id, checked: value, 'aria-label': label, onchange: (e) => onchange(e.target.checked, e.target) }), h('span', {}));
}

function segmented(options, value, onchange) {
  return h('div', { class: 'tabs' }, options.map(([v, label]) => h('button', { class: `tab ${value === v ? 'active' : ''}`, onclick: () => onchange(v) }, label)));
}

const TRACK_SHORT = { sql: 'SQL', python: 'Python', stats: 'Estatística', db: 'Bancos de Dados', tableau: 'Tableau', exp: 'Experimentação' };

function viewProfile() {
  const s = store.getState();
  const lv = careerOf(s);
  const days = [];
  const todayDate = new Date();
  for (let i = 83; i >= 0; i--) {
    const d = store.today(new Date(todayDate.getFullYear(), todayDate.getMonth(), todayDate.getDate() - i));
    days.push({ d, xp: s.history[d] || 0 });
  }
  const level = (xp) => (xp === 0 ? 0 : xp < 20 ? 1 : xp < 50 ? 2 : xp < 100 ? 3 : 4);
  const totalLessons = COURSES.reduce((a, c) => a + allLessons(c).length, 0);
  const accuracy = pct(s.totals.correct, s.totals.answered);
  const r = s.reminder;
  const backupBox = h('div', { class: 'stack' });
  const weeks = weeklyXp(10);
  const ivSolved = Object.keys(s.interview).length;

  page('profile',
    pageHead('Perfil', 'Seu progresso', null),
    h('section', { class: 'card level-card' },
      h('span', { class: 'level-num' }, lv.index),
      h('div', { class: 'stack', style: { gap: '8px' } },
        h('span', { class: 'eyebrow' }, 'Cargo geral (todas as trilhas)'),
        h('div', { class: 'spread' }, h('h2', {}, lv.title), h('span', { class: 'num', style: { color: 'var(--xp)', fontWeight: 600 } }, `${s.xp} XP`)),
        h('div', { class: 'progress lg' }, h('div', { class: 'bar', style: { width: `${Math.round(lv.progress * 100)}%`, background: 'var(--xp)' } })),
        h('span', { class: 'small muted' }, lv.next ? `${lv.pts} pontos de lições estudadas · faltam ${lv.toNext} para ${lv.next}` : 'Você alcançou o cargo máximo.'),
        h('span', { class: 'tiny faint' }, 'O cargo sobe só com lições estudadas até o fim (cada uma vale o seu nível, de 1 a 5). Lições puladas por checkpoint, prática e revisão não promovem; prática e revisão dão XP.'))),
    h('section', { class: 'card' },
      h('div', { class: 'card-title' }, h('h3', {}, 'Cargo por trilha'), h('span', { class: 'tiny faint' }, 'pelo que você estudou em cada curso')),
      h('div', { class: 'role-grid' }, trackCareers(s).map((tc) => {
        const p = courseProgress(COURSES.find((c) => c.id === tc.courseId));
        return h('a', { class: 'role-card', href: `#/curso/${tc.courseId}`, style: { '--track': trackVar(tc.courseId) } },
          h('span', { class: 'eyebrow' }, tc.area),
          h('strong', {}, tc.rank),
          progressBar(p),
          h('span', { class: 'tiny faint' }, `${p.pct}% das lições estudadas · ${tc.pts}/${tc.total} pontos${tc.next ? ` · próximo: ${tc.next}` : ' · topo'}`));
      }))),
    h('div', { class: 'tiles' },
      h('div', { class: 'card tile' }, h('strong', {}, `${COURSES.reduce((a, c) => a + courseProgress(c).studied, 0)}/${totalLessons}`), h('span', {}, (() => { const n = COURSES.reduce((acc, c) => acc + courseProgress(c).skipped, 0); return n ? `lições estudadas (${n} puladas, fora da conta)` : 'lições estudadas'; })())),
      h('div', { class: 'card tile' }, h('strong', {}, s.totals.answered ? `${accuracy}%` : '—'), h('span', {}, s.totals.answered ? `de acerto em ${s.totals.answered} respostas${s.totals.answered < 20 ? ' · amostra pequena, ainda não conclua nada' : ''}` : 'de acerto · nenhuma resposta ainda')),
      h('div', { class: 'card tile' }, h('strong', {}, s.totals.theoryRead), h('span', {}, 'cards de teoria estudados')),
      h('div', { class: 'card tile' }, h('strong', {}, `${ivSolved}/${INTERVIEW.length}`), h('span', {}, 'problemas de entrevista'))),
    h('div', { class: 'grid-2' },
      h('section', { class: 'card' },
        h('div', { class: 'card-title' }, h('h3', {}, 'XP por semana'), h('span', { class: 'tiny faint' }, 'últimas 10 semanas')),
        barChart(weeks),
        h('details', { class: 'panel', style: { marginTop: '10px' } }, h('summary', {}, ic('table', 15), 'Ver como tabela'),
          h('div', { class: 'panel-body' }, h('div', { class: 'table-wrap' }, h('table', {}, h('thead', {}, h('tr', {}, h('th', {}, 'Semana de'), h('th', {}, 'XP'))), h('tbody', {}, weeks.map((w) => h('tr', {}, h('td', {}, w.label), h('td', {}, w.xp))))))))),
      h('section', { class: 'card' },
        h('div', { class: 'card-title' }, h('h3', {}, 'Progresso por trilha'), h('span', { class: 'tiny faint' }, 'lições estudadas · hachurado = puladas')),
        COURSES.map((c) => {
          const p = courseProgress(c);
          return h('div', { class: 'hbar', style: { '--track': trackVar(c.id) } },
            h('span', { class: 'track-chip', style: { color: 'var(--ink)' } }, h('span', { class: 'dot' }), TRACK_SHORT[c.id] || c.title),
            h('div', { class: 'track' }, h('div', { class: 'fillbar', style: { width: `${p.pct}%` } }), p.skipped ? h('div', { class: 'fillbar skipped-bar', style: { width: `${p.skippedPct}%` } }) : null),
            h('span', { class: 'small num', style: { textAlign: 'right' } }, `${p.pct}% · ${p.studied}/${p.total}`));
        }),
        h('div', { class: 'card-title', style: { marginTop: '18px' } }, h('h3', {}, 'Acerto nas respostas'), h('span', { class: 'tiny faint' }, 'qualidade, não quantidade')),
        h('p', { class: 'tiny faint', style: { margin: '0 0 6px' } }, 'Porcentagem de exercícios acertados na 1ª tentativa (lições, práticas e revisões). Não indica quanto do curso você concluiu.'),
        COURSES.map((c) => {
          const t = s.topics[c.id] || { correct: 0, answered: 0 };
          return h('div', { class: 'spread small', style: { padding: '3px 0' } },
            h('span', { class: 'muted' }, TRACK_SHORT[c.id] || c.title),
            h('span', { class: 'num' }, t.answered ? `${pct(t.correct, t.answered)}% de ${t.answered} respostas${t.answered < 20 ? ' · amostra pequena' : ''}` : '—'));
        }),
        h('div', { class: 'card-title', style: { marginTop: '18px' } }, h('h3', {}, 'Atividade'), h('span', { class: 'tiny faint' }, `${store.daysStudied()} dias estudados`)),
        h('div', { class: 'heatmap', role: 'img', 'aria-label': 'Atividade diária nas últimas 12 semanas' }, days.map((d) => h('div', { class: `cell l${level(d.xp)}`, title: `${d.d}: ${d.xp} XP` }))))),
    h('a', { class: 'card review-banner', href: '#/conquistas' },
      h('span', { class: 'ri', style: { background: 'color-mix(in srgb, var(--xp) 16%, transparent)', color: 'var(--xp)' } }, ic('trophy', 22)),
      h('div', {}, h('div', { style: { fontWeight: 600 } }, 'Conquistas'), h('div', { class: 'small muted' }, `${Object.keys(s.achievements).length} de ${ACHIEVEMENTS.length} desbloqueadas`)),
      ic('chevronRight', 20)),

    h('section', { class: 'card' },
      h('div', { class: 'card-title' }, h('h3', {}, 'Preferências')),
      h('div', { class: 'settings' },
        settingRow('Tema', null, segmented([['dark', 'Escuro'], ['light', 'Claro'], ['system', 'Sistema']], s.settings.theme, (v) => { store.setSetting('theme', v); applyTheme(); viewProfile(); })),
        settingRow('Meta diária', 'XP por dia', segmented([[10, '10'], [30, '30'], [50, '50'], [100, '100']], s.dailyGoal, (v) => { store.setDailyGoal(v); viewProfile(); })),
        settingRow('Sons', 'Toque curto ao acertar e errar', toggle('set-sound', 'Sons', s.settings.sound, (v) => store.setSetting('sound', v))),
        settingRow('Vibração', 'No celular', toggle('set-haptics', 'Vibração', s.settings.haptics, (v) => store.setSetting('haptics', v))),
        platform.remindersSupported() ? settingRow('Lembrete diário', platform.isAndroid() ? 'Notificação no horário escolhido' : 'Aparece com o app aberto', h('div', { class: 'row' },
          h('input', {
            type: 'time', 'aria-label': 'Horário do lembrete', value: `${String(r.hour).padStart(2, '0')}:${String(r.minute).padStart(2, '0')}`,
            onchange: async (e) => {
              if (!e.target.value) return;
              const [hh, mm] = e.target.value.split(':').map(Number);
              if (!Number.isFinite(hh) || !Number.isFinite(mm)) return;
              store.setReminder({ hour: hh, minute: mm });
              if (store.getState().reminder.enabled) await platform.scheduleReminder(store.getState().reminder);
            },
          }),
          toggle('set-reminder', 'Lembrete diário', r.enabled, async (v, inputEl) => {
            const cur = store.getState().reminder;
            const ok = await platform.scheduleReminder({ ...cur, enabled: v });
            store.setReminder({ enabled: v && ok });
            if (v && !ok) {
              if (inputEl) inputEl.checked = false;
              toast('Permita as notificações do Datum nas configurações do sistema.', 'bad');
            } else if (v) toast(`Lembrete às ${String(cur.hour).padStart(2, '0')}:${String(cur.minute).padStart(2, '0')}`, '', 'bell');
          }))) : null,
      )),

    h('section', { class: 'card' },
      h('div', { class: 'card-title' }, h('h3', {}, 'Tutor de IA'), (() => {
        const badge = h('span', { class: 'badge' }, 'inativo');
        tutorMode().then((m) => { if (m) { badge.className = 'badge good'; badge.textContent = activeLabel(m); } });
        return badge;
      })()),
      tutorSettings({ onDone: () => viewProfile() })),

    syncCard(),

    updatesCard(),

    h('section', { class: 'card stack' },
      h('div', { class: 'card-title', style: { marginBottom: 0 } }, h('h3', {}, 'Backup manual (código)')),
      h('p', { class: 'small muted' }, 'Leve seu progresso do celular para o computador (ou o contrário): exporte o código num aparelho e importe no outro. As chaves das IAs não são incluídas.'),
      h('div', { class: 'row' },
        h('button', {
          class: 'btn sm',
          onclick: async () => {
            const code = store.exportCode();
            const ta = h('textarea', { class: 'small-editor', readonly: true, 'aria-label': 'Código de backup' }, code);
            put(backupBox, ta);
            ta.select();
            try { await platform.copyText(code); toast('Código copiado. Cole no outro aparelho.', '', 'copy'); } catch { toast('Selecione e copie o código abaixo.'); }
          },
        }, ic('upload', 15), 'Exportar'),
        h('button', {
          class: 'btn sm',
          onclick: () => {
            const ta = h('textarea', { class: 'small-editor', placeholder: 'Cole aqui o código que começa com DL1:', 'aria-label': 'Código para importar' });
            put(backupBox, ta, h('button', {
              class: 'btn primary sm', style: { alignSelf: 'flex-start' },
              onclick: async () => {
                try {
                  if (!await askConfirm('Substituir o progresso deste aparelho pelo do código?', { ok: 'Substituir', danger: true })) return;
                  store.importCode(ta.value);
                  store.migrateStepRefs(migrateRef);
                  applyTheme();
                  toast('Progresso importado');
                  viewProfile();
                } catch (e) { toast(e.message, 'bad'); }
              },
            }, 'Importar progresso'));
          },
        }, ic('download', 15), 'Importar')),
      backupBox),

    h('div', { class: 'row' },
      h('button', { class: 'btn sm danger', onclick: async () => { if (await askConfirm('Apagar todo o progresso? Isso não pode ser desfeito.', { ok: 'Apagar', danger: true })) { store.resetProgress(); viewProfile(); } } }, ic('trash', 15), 'Apagar progresso'),
      h('button', { class: 'btn sm ghost', onclick: unlockAll }, 'Desbloquear tudo (modo professor)')),
    h('p', { class: 'tiny faint' }, `${APP_NAME} · ${platform.platformName()}`),
  );
}

async function unlockAll() {
  if (!await askConfirm('Marcar todas as lições como concluídas (sem XP)? Útil para explorar o conteúdo.', { ok: 'Desbloquear' })) return;
  for (const c of COURSES) for (const l of allLessons(c)) if (!store.getState().completed[l.id]) store.completeLesson(l.id, 3, { silent: true, via: 'professor' });
  location.hash = '#/';
}

// ─────────────────────────────────────────── SINCRONIZAÇÃO ENTRE APARELHOS (GitHub)
const timeAgo = (t) => {
  if (!t) return 'nunca';
  const m = Math.round((Date.now() - t) / 60000);
  return m < 1 ? 'agora há pouco' : m < 60 ? `há ${m} min` : m < 1440 ? `há ${Math.round(m / 60)} h` : `há ${Math.round(m / 1440)} dia(s)`;
};

// Sincroniza em segundo plano; se o progresso mudou e o aluno não está numa lição, redesenha a tela.
async function backgroundSync(force = false) {
  if (!sync.isConnected()) return;
  try {
    const { changed } = await sync.syncNow({ force });
    if (changed) applyTheme();
    if (changed && !activeSession && !document.querySelector('.finish, .modal-backdrop')) route();
  } catch (e) {
    if (e.code === 'auth' || e.code === 'perm') toast(e.message, 'bad');
  }
}

function syncCard() {
  const cfg = store.syncConfig();
  const box = h('div', { class: 'stack', style: { gap: '10px' } });
  const card = h('section', { class: 'card stack', id: 'sincronizacao' },
    h('div', { class: 'card-title', style: { marginBottom: 0 } }, h('h3', {}, 'Sincronizar celular e computador'),
      h('span', { class: `badge ${cfg.token ? 'good' : ''}` }, cfg.token ? 'ligada' : 'desligada')),
    box);

  if (!cfg.token) {
    const input = h('input', { type: 'password', placeholder: 'ghp_... ou github_pat_...', autocomplete: 'off', spellcheck: 'false', 'aria-label': 'Token do GitHub' });
    const btn = h('button', {
      class: 'btn primary sm',
      onclick: async () => {
        btn.disabled = true;
        put(btn, 'Conectando...');
        try {
          await sync.connect(input.value);
          toast('Sincronização ligada');
          viewProfile();
        } catch (e) {
          toast(e.message, 'bad');
          btn.disabled = false;
          put(btn, 'Conectar');
        }
      },
    }, 'Conectar');
    put(box,
      h('p', { class: 'small muted' }, 'O progresso fica num arquivo secreto da sua conta do GitHub e é atualizado sozinho nos aparelhos conectados. Não há servidor do Datum; o token fica só neste aparelho e não entra no backup.'),
      h('ol', { class: 'small', style: { paddingLeft: '18px', display: 'grid', gap: '4px' } },
        h('li', {}, 'Abra ', h('a', { href: sync.TOKEN_URL, target: '_blank', rel: 'noopener' }, 'github.com → criar token'), ' (já vem com a permissão "gist" marcada).'),
        h('li', {}, 'Escolha a validade (pode ser "No expiration"), clique em ', h('b', {}, 'Generate token'), ' e copie.'),
        h('li', {}, 'Cole abaixo e toque em Conectar. Repita no outro aparelho com o mesmo token.')),
      h('div', { class: 'row' }, input, btn));
    return card;
  }

  const status = h('span', { class: 'small muted' }, `Conectado como @${cfg.login} · última sincronização: ${timeAgo(cfg.lastSync)}`);
  const now = h('button', {
    class: 'btn sm',
    onclick: async () => {
      now.disabled = true;
      put(status, 'Sincronizando...');
      try {
        const { changed } = await sync.syncNow({ force: true });
        toast(changed ? 'Progresso atualizado com o outro aparelho' : 'Tudo sincronizado');
        viewProfile();
      } catch (e) {
        toast(e.message, 'bad');
        now.disabled = false;
        put(status, e.message);
      }
    },
  }, ic('repeat', 15), 'Sincronizar agora');
  const off = h('button', {
    class: 'btn ghost sm',
    onclick: async () => {
      if (!await askConfirm('Desligar a sincronização neste aparelho? O progresso continua salvo aqui e no GitHub.', { ok: 'Desligar' })) return;
      sync.disconnect();
      viewProfile();
    },
  }, 'Desligar');
  const prefs = h('input', { type: 'checkbox', checked: cfg.syncPrefs !== false, onchange: (e) => { store.getState().syncCfg.syncPrefs = e.target.checked; store.save(); backgroundSync(true); } });
  put(box, status,
    h('p', { class: 'small muted' }, 'Sincroniza ao abrir o app, ao voltar para ele e ao terminar cada lição.'),
    h('label', { class: 'row small', style: { gap: '8px', alignItems: 'center' } }, prefs, 'Sincronizar também as preferências (tema, som, meta diária e a IA escolhida; as chaves das IAs nunca saem do aparelho)'),
    h('div', { class: 'row' }, now, off),
    portfolioBox());
  return card;
}

function portfolioBox() {
  const s = store.getState();
  const pf = s.portfolio;
  const n = Object.keys(s.solutions).length;
  const vis = h('select', { 'aria-label': 'Visibilidade do portfólio' },
    h('option', { value: 'public', selected: pf.public !== false }, 'Público (aparece no seu perfil do GitHub)'),
    h('option', { value: 'secret', selected: pf.public === false }, 'Secreto (só quem tiver o link)'));
  const btn = h('button', {
    class: 'btn primary sm',
    disabled: !n,
    onclick: async () => {
      btn.disabled = true;
      put(btn, 'Publicando...');
      try {
        const url = await sync.publishPortfolio({ public: vis.value === 'public' });
        toast('Portfólio publicado');
        viewProfile();
        return url;
      } catch (e) {
        toast(e.message, 'bad');
        btn.disabled = false;
        put(btn, pf.gistId ? 'Atualizar portfólio' : 'Publicar portfólio');
      }
    },
  }, ic('upload', 15), pf.gistId ? 'Atualizar portfólio' : 'Publicar portfólio');
  return h('div', { class: 'stack', style: { gap: '8px', borderTop: '1px solid var(--line)', paddingTop: '12px' } },
    h('strong', { class: 'small' }, 'Portfólio no GitHub'),
    h('p', { class: 'small muted' }, n
      ? `Publica ${n === 1 ? 'a solução' : `as ${n} soluções`} de SQL e Python que você escreveu (sem ver a resposta), organizadas por trilha, mais os problemas de entrevista resolvidos. Bom para mostrar em processos seletivos.`
      : 'Resolva exercícios de SQL ou Python (sem ver a solução) e eles aparecem aqui para publicar. As soluções contam a partir desta versão.'),
    h('div', { class: 'row' }, vis, btn, pf.url ? h('a', { class: 'btn ghost sm', href: pf.url, target: '_blank', rel: 'noopener' }, 'Abrir portfólio') : null));
}

// ─────────────────────────────────────────── ATUALIZAÇÕES (app de desktop)
const fmtMB = (b) => `${(b / 1048576).toFixed(1)} MB`;

function updatesCard() {
  const up = platform.desktopUpdates();
  if (!up) return null;
  const status = h('div', { class: 'stack', style: { gap: '10px' } });
  const card = h('section', { class: 'card stack', id: 'atualizacoes' },
    h('div', { class: 'card-title', style: { marginBottom: 0 } }, h('h3', {}, 'Atualizações do app'), h('span', { class: 'badge' }, `versão ${window.datalingoDesktop?.appVersion || '?'}`)),
    h('p', { class: 'small muted' }, 'O Datum procura versões novas sozinho ao abrir. No Windows e no Linux (AppImage ou .deb), a atualização é baixada e instalada pelo próprio app, sem perder o progresso.'),
    status);

  const showInfo = (info) => {
    if (info.error) return put(status, h('p', { class: 'small', style: { color: 'var(--bad)' } }, info.error), checkBtn());
    if (!info.available) return put(status, h('p', { class: 'small' }, ic('check', 15), ` Você está na versão mais recente (${info.current}).`), checkBtn('Buscar de novo'));
    const bar = h('div', { class: 'bar', style: { width: '0%' } });
    const prog = h('div', { class: 'stack', style: { gap: '6px', display: 'none' } }, h('div', { class: 'progress' }, bar), h('span', { class: 'tiny faint' }));
    const label = info.canInstall ? 'Atualizar agora' : info.portable ? 'Baixar a versão portátil nova' : 'Abrir a página de download';
    const btn = h('button', {
      class: 'btn primary sm',
      onclick: async () => {
        btn.disabled = true;
        if (info.canInstall) {
          prog.style.display = '';
          const off = up.onProgress(({ p, got, total, stage }) => {
            bar.style.width = `${Math.round(p * 100)}%`;
            if (stage === 'senha') { prog.lastChild.textContent = 'Download concluído. Digite a sua senha na janela do sistema para instalar.'; return; }
            if (stage === 'appimage') { prog.lastChild.textContent = 'O pacote não pôde ser instalado; baixando a versão AppImage...'; return; }
            prog.lastChild.textContent = total ? `Baixando ${fmtMB(got)} de ${fmtMB(total)}` : `Baixando ${fmtMB(got)}`;
          });
          let res;
          try {
            res = await up.install();
          } catch (e) {
            res = { ok: false, message: e?.message || 'Não foi possível atualizar.' };
          } finally {
            off();
          }
          if (res.installing) { prog.lastChild.textContent = 'Instalando... o Datum vai fechar e abrir de novo na versão nova.'; return; }
          if (!res.ok) { toast(res.message || 'Não foi possível atualizar.', 'bad'); btn.disabled = false; prog.style.display = 'none'; }
        } else {
          try { await up.install(); } finally { btn.disabled = false; }
        }
      },
    }, ic('download', 15), label);
    put(status,
      h('div', { class: 'unlock', style: { margin: 0 } }, ic('spark', 18), h('span', {}, 'Nova versão disponível: ', h('strong', {}, info.latest), ` (você tem ${info.current})`)),
      info.asset?.size && info.canInstall ? h('span', { class: 'tiny faint' }, `Download de ${fmtMB(info.asset.size)}${info.plano?.motivo ? ` · ${info.plano.motivo}` : ''}`) : null,
      h('div', { class: 'row' }, btn, h('button', { class: 'btn ghost sm', onclick: () => up.openPage() }, 'Ver novidades')),
      prog);
  };
  function checkBtn(text = 'Buscar atualizações') {
    return h('div', { class: 'row' }, h('button', {
      class: 'btn sm',
      onclick: async (e) => {
        e.currentTarget.disabled = true;
        put(status, h('p', { class: 'small faint loading' }, 'Procurando versões novas...'));
        try { showInfo(await up.check()); }
        catch (err) { showInfo({ error: err?.message || 'Não foi possível verificar atualizações.' }); }
      },
    }, ic('repeat', 15), text));
  }
  put(status, checkBtn());
  if (pendingUpdate) showInfo(pendingUpdate);
  return card;
}

let pendingUpdate = null;
function setupDesktopUpdates() {
  const up = platform.desktopUpdates();
  if (!up) return;
  const openPanel = () => {
    navigate('#/perfil');
    setTimeout(() => document.getElementById('atualizacoes')?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 120);
  };
  up.onOpenPanel(openPanel);
  up.onAvailable((info) => {
    pendingUpdate = info;
    let seen = null;
    try { seen = localStorage.getItem('datum:update-avisada'); } catch { /* sem armazenamento */ }
    if (seen === info.latest) return;
    try { localStorage.setItem('datum:update-avisada', info.latest); } catch { /* sem armazenamento */ }
    const t = h('div', { class: 'toast update', role: 'status' }, ic('spark', 18),
      h('span', {}, `Datum ${info.latest} disponível. `),
      h('button', { class: 'btn sm primary', style: { marginLeft: '8px' }, onclick: () => { t.remove(); openPanel(); } }, 'Atualizar'),
      h('button', { class: 'icon-btn', 'aria-label': 'Fechar', onclick: () => t.remove() }, ic('x', 16)));
    toastBox.append(t);
  });
}

// ─────────────────────────────────────────── ROTEADOR
document.addEventListener('keydown', (e) => keyHandler?.(e));

function route() {
  cancelPython();
  cancelPg();
  activeSession?.cleanup?.();
  activeSession = null;
  overlayClose?.();
  keyHandler = null;
  footerReady = () => {};
  document.querySelectorAll('.drawer, .modal-backdrop').forEach((n) => n.remove());
  const [, view, arg] = location.hash.replace(/^#/, '').split('/');
  switch (view) {
    case 'curso': return viewCourse(arg);
    case 'licao': return startLesson(arg);
    case 'praticar': return viewPractice();
    case 'entrevistas': case 'entrevista': return viewInterviews(arg === 'python' ? 'python' : 'sql');
    case 'duvidas': return viewDoubts();
    case 'conquistas': return viewAchievements();
    case 'playground': return viewPlayground(arg === 'python' ? 'python' : 'sql');
    case 'perfil': return viewProfile();
    default: return viewHome();
  }
}

// Android: "voltar" fecha diálogos, sai da lição (com confirmação), volta de tela ou fecha o app na home.
platform.onBackButton(() => {
  if (overlayClose) return overlayClose();
  if (activeSession) return activeSession.exit();
  if (!location.hash || location.hash === '#/') return platform.exitApp();
  history.back();
});

window.matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', applyTheme);
document.documentElement.dataset.platform = platform.platformName();
applyTheme();
platform.startInAppReminderLoop(store.getState);

if (IS_DEMO && !store.getState().demoSeeded) {
  store.seedDemo(COURSES.map((c) => allLessons(c).map((l) => l.id)), INTERVIEW.map((p) => p.id));
  checkAchievements();
}

// Revisão espaçada e erros passam a usar o identificador estável dos exercícios
// (e cartões que apontavam para cards de teoria, por causa da mudança de posição, saem da fila).
store.migrateStepRefs(migrateRef);
setupDesktopUpdates();
backgroundSync(true);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') backgroundSync(); });

window.addEventListener('hashchange', route);
route();

// Prepara o SQLite e o índice de busca em segundo plano, quando o app estiver ocioso,
// para o primeiro exemplo/exercício e a primeira busca não darem um "soluço".
const whenIdle = window.requestIdleCallback || ((fn) => setTimeout(fn, 1500));
whenIdle(() => { initSql().then((SQL) => createDb(SQL).close()).catch(() => {}); });
whenIdle(() => { try { buildIndex(); } catch { /* índice é montado sob demanda */ } });
