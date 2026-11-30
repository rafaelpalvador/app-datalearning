/* Utilitários comuns: namespace global, RNG com semente, nomes, formatação. */
var PG = window.PG = window.PG || {};

PG.util = (function () {
  // RNG determinístico (mulberry32). O estado fica em G.rng para o save ser reprodutível.
  function rand() {
    var G = PG.G;
    var s = (G && G.rng != null) ? G.rng : (Math.random() * 4294967296) >>> 0;
    s = (s + 0x6D2B79F5) >>> 0;
    var t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    var r = ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    if (G) G.rng = s;
    return r;
  }
  function rint(a, b) { return a + Math.floor(rand() * (b - a + 1)); }
  function pick(arr) { return arr[Math.floor(rand() * arr.length)]; }
  function chance(p) { return rand() < p; }
  function gauss() { // Box-Muller
    var u = 1 - rand(), v = rand();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  }
  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  function sigmoid(x) { return 1 / (1 + Math.exp(-x)); }
  function sum(arr, f) { var s = 0; for (var i = 0; i < arr.length; i++) s += f ? f(arr[i]) : arr[i]; return s; }
  function byId(arr, id) { for (var i = 0; i < arr.length; i++) if (arr[i].id === id) return arr[i]; return null; }
  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(rand() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }

  var MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  var MESES_LONGOS = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  var ANO0 = 2027;
  function ano(t) { return ANO0 + Math.floor(t / 12); }
  function mes(t) { return ((t % 12) + 12) % 12; }
  function data(t) { return MESES[mes(t)] + ' ' + ano(t); }
  function dataLonga(t) { return MESES_LONGOS[mes(t)] + ' de ' + ano(t); }
  function tDe(anoN, mesN) { return (anoN - ANO0) * 12 + mesN; }

  function fmt(x, d) { if (x == null || isNaN(x)) return '–'; return x.toLocaleString('pt-BR', { minimumFractionDigits: d || 0, maximumFractionDigits: d || 0 }); }
  function pct(x, d) { return fmt(x, d == null ? 1 : d) + '%'; }
  function sinal(x, d) { return (x > 0 ? '+' : '') + fmt(x, d == null ? 1 : d); }
  function bi(x) { return x >= 1000 ? 'US$ ' + fmt(x / 1000, 2) + ' tri' : 'US$ ' + fmt(x, 0) + ' bi'; }

  var NOMES = {
    pt: [['Ana', 'Carlos', 'Mariana', 'João', 'Fernanda', 'Paulo', 'Beatriz', 'Ricardo', 'Luíza', 'Marcos', 'Helena', 'Rafael', 'Cláudia', 'Eduardo', 'Patrícia', 'Sérgio', 'Tereza', 'Gustavo', 'Renata', 'Otávio'],
      ['Moura', 'Albuquerque', 'Teixeira', 'Barros', 'Campos', 'Duarte', 'Freitas', 'Guimarães', 'Lacerda', 'Macedo', 'Nogueira', 'Pacheco', 'Rezende', 'Sampaio', 'Tavares', 'Vasconcelos', 'Coutinho', 'Brandão', 'Aragão', 'Peixoto']],
    ptpt: [['Joana', 'Miguel', 'Inês', 'Tiago', 'Catarina', 'Rui', 'Sofia', 'Nuno', 'Marta', 'Duarte', 'Leonor', 'Gonçalo', 'Teresa', 'Vasco'],
      ['Ferreira', 'Sousa', 'Lopes', 'Marques', 'Carvalho', 'Pires', 'Correia', 'Mendes', 'Antunes', 'Fonseca', 'Matos', 'Seixas', 'Quintela', 'Valente']],
    en: [['Sarah', 'Michael', 'Emily', 'James', 'Rachel', 'Daniel', 'Laura', 'Thomas', 'Megan', 'Robert', 'Olivia', 'Brian', 'Grace', 'Henry'],
      ['Whitaker', 'Hollis', 'Brennan', 'Caldwell', 'Mercer', 'Prescott', 'Lowell', 'Fairbanks', 'Sutton', 'Garrity', 'Halloran', 'Ashford', 'Pembrook', 'Callahan']],
    fr: [['Claire', 'Julien', 'Camille', 'Antoine', 'Élodie', 'Mathieu', 'Sophie', 'Nicolas', 'Margaux', 'Laurent', 'Hélène', 'Bastien'],
      ['Dufresne', 'Morel', 'Lefèvre', 'Garnier', 'Rousseau', 'Chevalier', 'Marchand', 'Vasseur', 'Boucher', 'Delaunay', 'Perrin', 'Aubert']],
    de: [['Anna', 'Jonas', 'Katrin', 'Lukas', 'Miriam', 'Stefan', 'Julia', 'Matthias', 'Sabine', 'Florian', 'Petra', 'Tobias'],
      ['Brandt', 'Köhler', 'Hartmann', 'Vogel', 'Krause', 'Engel', 'Winter', 'Seidel', 'Brückner', 'Albrecht', 'Neumann', 'Kessler']],
    es: [['Lucía', 'Javier', 'Carmen', 'Diego', 'Elena', 'Álvaro', 'Marta', 'Sergio', 'Pilar', 'Andrés', 'Nuria', 'Íñigo'],
      ['Navarro', 'Ortega', 'Castillo', 'Romero', 'Serrano', 'Molina', 'Delgado', 'Vidal', 'Herrera', 'Cabrera', 'Aranda', 'Soler']],
    it: [['Giulia', 'Marco', 'Chiara', 'Luca', 'Francesca', 'Alessandro', 'Elena', 'Davide', 'Sara', 'Matteo', 'Paola', 'Stefano'],
      ['Ferrante', 'Bianchi', 'Galli', 'Lombardi', 'Marchetti', 'Rinaldi', 'Testa', 'Fabbri', 'Moretti', 'De Santis', 'Caruso', 'Pellegrini']],
    esla: [['Valentina', 'Martín', 'Florencia', 'Santiago', 'Camila', 'Joaquín', 'Ximena', 'Emiliano', 'Guadalupe', 'Rodrigo', 'Lorena', 'Facundo'],
      ['Aguirre', 'Benítez', 'Cárdenas', 'Quiroga', 'Villalobos', 'Echeverría', 'Montenegro', 'Salazar', 'Rivadeneira', 'Peralta', 'Ibarra', 'Zamora']],
    zh: [['Wei', 'Li Na', 'Jun', 'Mei', 'Hao', 'Xin'], ['Zhang', 'Liu', 'Chen', 'Zhao', 'Huang', 'Zhou']],
    ru: [['Dmitri', 'Olga', 'Sergei', 'Irina', 'Pavel', 'Yelena'], ['Volkov', 'Sokolova', 'Morozov', 'Lebedev', 'Kozlova', 'Orlov']],
    ja: [['Haruto', 'Yui', 'Kenji', 'Aiko', 'Takeshi', 'Naomi'], ['Sato', 'Tanaka', 'Watanabe', 'Kobayashi', 'Yamamoto', 'Nakamura']],
    hi: [['Arjun', 'Priya', 'Rahul', 'Ananya', 'Vikram', 'Kavita'], ['Sharma', 'Iyer', 'Reddy', 'Mehta', 'Nair', 'Joshi']],
    ko: [['Min-jun', 'Ji-woo', 'Seo-yeon', 'Hyun-woo', 'Eun-ji'], ['Kim', 'Park', 'Choi', 'Jung', 'Kang']],
    tr: [['Emre', 'Elif', 'Murat', 'Zeynep', 'Kerem'], ['Yılmaz', 'Demir', 'Şahin', 'Aydın', 'Kaya']],
    ar: [['Faisal', 'Nora', 'Khalid', 'Layla', 'Omar'], ['Al-Harbi', 'Al-Qahtani', 'Al-Otaibi', 'Al-Shammari', 'Al-Dosari']],
    sv: [['Erik', 'Anna', 'Lars', 'Karin', 'Johan', 'Maria', 'Anders', 'Sara', 'Oskar', 'Elin'], ['Andersson', 'Johansson', 'Karlsson', 'Nilsson', 'Eriksson', 'Larsson', 'Lindqvist', 'Berg']],
    el: [['Giorgos', 'Maria', 'Nikos', 'Eleni', 'Kostas', 'Katerina', 'Dimitris', 'Sofia', 'Yannis', 'Anna'], ['Papadopoulos', 'Pappas', 'Nikolaidis', 'Georgiou', 'Oikonomou', 'Karagiannis', 'Vlachos', 'Makris']],
    hu: [['László', 'Katalin', 'István', 'Zsófia', 'Gábor', 'Eszter', 'Péter', 'Anna', 'Balázs', 'Réka'], ['Nagy', 'Kovács', 'Tóth', 'Szabó', 'Horváth', 'Varga', 'Kiss', 'Molnár']],
    no: [['Ole', 'Ingrid', 'Lars', 'Kari', 'Jonas', 'Silje', 'Magnus', 'Nora', 'Henrik', 'Ida'], ['Hansen', 'Johansen', 'Olsen', 'Larsen', 'Andersen', 'Pedersen', 'Nilsen', 'Berg']],
    pl: [['Tomasz', 'Agnieszka', 'Piotr', 'Katarzyna', 'Marek'], ['Nowak', 'Wiśniewski', 'Kowalczyk', 'Zieliński', 'Szymańska']],
    nl: [['Sanne', 'Daan', 'Femke', 'Bram', 'Lotte'], ['de Vries', 'Jansen', 'Bakker', 'Visser', 'Smit']],
    uk: [['Oleksandr', 'Oksana', 'Taras', 'Iryna', 'Andriy'], ['Kovalenko', 'Bondarenko', 'Tkachenko', 'Shevchuk', 'Melnyk']],
    af: [['Thabo', 'Naledi', 'Sipho', 'Lerato', 'Pieter'], ['Dlamini', 'Nkosi', 'Botha', 'Mokoena', 'van Wyk']]
  };
  function nome(lang) {
    var L = NOMES[lang] || NOMES.en;
    return pick(L[0]) + ' ' + pick(L[1]);
  }

  function uid(prefix) { var G = PG.G; G.seq = (G.seq || 0) + 1; return (prefix || 'x') + G.seq; }

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  return {
    rand: rand, rint: rint, pick: pick, chance: chance, gauss: gauss, clamp: clamp, sigmoid: sigmoid,
    sum: sum, byId: byId, shuffle: shuffle, ano: ano, mes: mes, data: data, dataLonga: dataLonga, tDe: tDe,
    MESES: MESES, MESES_LONGOS: MESES_LONGOS, ANO0: ANO0,
    fmt: fmt, pct: pct, sinal: sinal, bi: bi, nome: nome, uid: uid, esc: esc
  };
})();
