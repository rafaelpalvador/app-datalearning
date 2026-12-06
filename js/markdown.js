// Renderizador de Markdown mínimo para os cards de teoria.
// Suporta: títulos, parágrafos, listas, tabelas, citações (dicas), blocos de código (``` ou ~~~),
// `código`, **negrito** e *itálico*.
import { icon } from './icons.js';

export function esc(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

export function inline(text) {
  return String(text ?? '')
    .split(/(`[^`]+`)/g)
    .map((part) => {
      if (part.startsWith('`') && part.endsWith('`') && part.length > 1) {
        return `<code>${esc(part.slice(1, -1).replace(/\\\|/g, '|'))}</code>`;
      }
      return esc(part)
        .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
        .replace(/(^|[^*])\*([^*\s][^*]*?)\*/g, '$1<em>$2</em>');
    })
    .join('');
}

function splitRow(line) {
  const cells = [];
  let cur = '';
  let inCode = false;
  const body = line.trim().replace(/^\|/, '').replace(/\|$/, '');
  for (let i = 0; i < body.length; i++) {
    const ch = body[i];
    if (ch === '\\' && body[i + 1] === '|') { cur += '\\|'; i++; continue; }
    if (ch === '`') inCode = !inCode;
    if (ch === '|' && !inCode) { cells.push(cur.trim()); cur = ''; continue; }
    cur += ch;
  }
  cells.push(cur.trim());
  return cells;
}

const SQL_KW = 'SELECT|FROM|WHERE|AND|OR|NOT|IN|IS|NULL|AS|ON|JOIN|INNER|LEFT|RIGHT|FULL|OUTER|CROSS|GROUP|BY|ORDER|HAVING|LIMIT|OFFSET|DISTINCT|CASE|WHEN|THEN|ELSE|END|WITH|RECURSIVE|UNION|ALL|INSERT|INTO|VALUES|UPDATE|SET|DELETE|CREATE|TABLE|VIEW|INDEX|PRIMARY|KEY|REFERENCES|DEFAULT|CHECK|BETWEEN|LIKE|ILIKE|EXISTS|OVER|PARTITION|ROWS|PRECEDING|FOLLOWING|CURRENT|ROW|UNBOUNDED|ASC|DESC|BEGIN|COMMIT|ROLLBACK|EXPLAIN|QUERY|PLAN|INTERVAL|INTERSECT|EXCEPT|ANALYZE|RETURNING|CONFLICT|DO|NOTHING|ALTER|DROP|TRIGGER|FUNCTION|LANGUAGE|RETURNS|MATERIALIZED|VACUUM|EXPLAIN';
const PY_KW = 'import|from|as|def|return|if|elif|else|for|while|in|not|and|or|is|None|True|False|try|except|finally|raise|with|lambda|class|pass|break|continue|yield|print';

export function highlight(code, lang) {
  const src = String(code ?? '');
  const l = String(lang || '').toLowerCase();
  if (l === 'tableau') return highlightTableau(src);
  const isSql = l === 'sql' || l === 'pg' || l === 'postgres' || l === 'postgresql' || l === 'sqlite';
  const isPy = l === 'python' || l === 'py';
  if (!isSql && !isPy) return esc(src);
  const tokenRe = isSql
    ? new RegExp(`(--[^\\n]*)|('(?:[^'\\\\]|\\\\.)*'|"(?:[^"\\\\]|\\\\.)*")|\\b(${SQL_KW})\\b|\\b(\\d+(?:\\.\\d+)?)\\b`, 'g')
    : new RegExp(`(#[^\\n]*)|('(?:[^'\\\\]|\\\\.)*'|"(?:[^"\\\\]|\\\\.)*")|\\b(${PY_KW})\\b|\\b(\\d+(?:\\.\\d+)?)\\b`, 'g');
  let out = '';
  let last = 0;
  let m;
  while ((m = tokenRe.exec(src))) {
    out += esc(src.slice(last, m.index));
    if (m[1]) out += `<span class="tk-com">${esc(m[1])}</span>`;
    else if (m[2]) out += `<span class="tk-str">${esc(m[2])}</span>`;
    else if (m[3]) out += `<span class="tk-kw">${esc(m[3])}</span>`;
    else out += `<span class="tk-num">${esc(m[4])}</span>`;
    last = tokenRe.lastIndex;
  }
  return out + esc(src.slice(last));
}

export function renderMarkdown(src) {
  const lines = String(src ?? '').replace(/^\n+/, '').replace(/\s+$/, '').split('\n');
  let html = '';
  let i = 0;
  const isSpecial = (l) => /^(```|~~~|#{1,4} |\s*[-*] |\d+\. |\||> )/.test(l);

  while (i < lines.length) {
    const l = lines[i];
    if (/^(```|~~~)/.test(l)) {
      const fence = l.slice(0, 3);
      const lang = l.slice(3).trim();
      const code = [];
      i++;
      while (i < lines.length && !lines[i].startsWith(fence)) code.push(lines[i++]);
      i++;
      html += `<pre class="code"><code>${highlight(code.join('\n'), lang)}</code></pre>`;
    } else if (/^#{1,4} /.test(l)) {
      const n = l.match(/^#+/)[0].length;
      html += `<h${n + 2}>${inline(l.slice(n + 1))}</h${n + 2}>`;
      i++;
    } else if (/^\s*[-*] /.test(l)) {
      html += '<ul>';
      while (i < lines.length && /^\s*[-*] /.test(lines[i])) html += `<li>${inline(lines[i++].replace(/^\s*[-*] /, ''))}</li>`;
      html += '</ul>';
    } else if (/^\d+\. /.test(l)) {
      html += '<ol>';
      while (i < lines.length && /^\d+\. /.test(lines[i])) html += `<li>${inline(lines[i++].replace(/^\d+\. /, ''))}</li>`;
      html += '</ol>';
    } else if (l.startsWith('|')) {
      const rows = [];
      while (i < lines.length && lines[i].startsWith('|')) rows.push(lines[i++]);
      const body = rows.filter((r) => !/^\|[\s|:-]+\|?$/.test(r)).map(splitRow);
      const [head, ...rest] = body;
      if (!head) continue;
      html += '<div class="table-wrap"><table><thead><tr>' + head.map((c) => `<th>${inline(c)}</th>`).join('') + '</tr></thead><tbody>'
        + rest.map((r) => '<tr>' + r.map((c) => `<td>${inline(c)}</td>`).join('') + '</tr>').join('') + '</tbody></table></div>';
    } else if (l.startsWith('> ')) {
      const quote = [];
      while (i < lines.length && lines[i].startsWith('> ')) quote.push(lines[i++].slice(2));
      html += `<div class="tip">${icon('lightbulb', 18)}<div>${inline(quote.join(' '))}</div></div>`;
    } else if (!l.trim()) {
      i++;
    } else {
      const para = [];
      while (i < lines.length && lines[i].trim() && !isSpecial(lines[i])) para.push(lines[i++]);
      html += `<p>${inline(para.join(' '))}</p>`;
    }
  }
  return html;
}


// Destaque para a linguagem de cálculos do Tableau: palavras-chave, funções, [campos], textos e // comentários.
function highlightTableau(code) {
  const re = /(\/\/[^\n]*)|("(?:[^"]|"")*"|'(?:[^']|'')*')|(\[[^\]]*\])|(#[^#\n]*#)|\b(IF|THEN|ELSEIF|ELSE|END|CASE|WHEN|AND|OR|NOT|IN|FIXED|INCLUDE|EXCLUDE|TRUE|FALSE|NULL)\b|\b([A-Z_]{2,})(?=\()|\b(\d+(?:\.\d+)?)\b/gi;
  let out = ''; let last = 0; let m;
  while ((m = re.exec(code))) {
    out += esc(code.slice(last, m.index));
    if (m[1]) out += `<span class="tk-com">${esc(m[1])}</span>`;
    else if (m[2] || m[4]) out += `<span class="tk-str">${esc(m[2] || m[4])}</span>`;
    else if (m[3]) out += `<span class="tk-field">${esc(m[3])}</span>`;
    else if (m[5]) out += `<span class="tk-kw">${esc(m[5])}</span>`;
    else if (m[6]) out += `<span class="tk-fn">${esc(m[6])}</span>`;
    else out += `<span class="tk-num">${esc(m[7])}</span>`;
    last = re.lastIndex;
  }
  return out + esc(code.slice(last));
}
