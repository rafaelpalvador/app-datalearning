// Gera um único HTML autocontido (para publicar ou abrir offline): node scripts/empacotar.cjs saida.html [--fragmento]
const fs = require('fs'), path = require('path');
const raiz = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(raiz, 'index.html'), 'utf8');
const css = fs.readFileSync(path.join(raiz, 'css/style.css'), 'utf8');
const scripts = [...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m => m[1]);
const js = scripts.map(s => '// ---- ' + s + '\n' + fs.readFileSync(path.join(raiz, s), 'utf8')).join('\n');
const fragmento = process.argv.includes('--fragmento');
const fontes = '<link rel="preconnect" href="https://fonts.googleapis.com">\n<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..125,600..900&family=IBM+Plex+Mono:wght@400;600&family=IBM+Plex+Sans:wght@400;600;700&family=Old+Standard+TT:wght@700&family=Source+Serif+4:ital,opsz,wght@0,8..60,400;0,8..60,700;1,8..60,400&family=UnifrakturMaguntia&display=swap">';
const corpo = '<style>\n' + css + '\n</style>\n<div id="app"></div>\n<script>\n' + js.replace(/<\/script/gi, '<\\/script') + '\nPG.ui.iniciar(document.getElementById("app"));\n</script>\n';
const saida = fragmento
  ? '<title>Mandato</title>\n<meta name="claude:viewport-fit-sides" content="cover">\n' + fontes + '\n' + corpo
  : '<!doctype html>\n<html lang="pt-BR">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">\n<title>Mandato</title>\n' + fontes + '\n</head>\n<body>\n' + corpo + '</body>\n</html>\n';
fs.writeFileSync(process.argv[2] || path.join(raiz, 'mandato.html'), saida);
console.log('ok', (saida.length / 1024).toFixed(0) + ' KB');
