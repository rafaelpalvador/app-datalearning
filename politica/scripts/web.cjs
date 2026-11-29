// Monta dist-mandato/ (jogo em um único HTML + SDK da Anthropic) para o APK e o app de desktop.
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const raiz = path.join(__dirname, '..', '..'), web = path.join(raiz, 'dist-mandato');
fs.rmSync(web, { recursive: true, force: true }); fs.mkdirSync(path.join(web, 'vendor'), { recursive: true });
execFileSync('node', [path.join(__dirname, 'empacotar.cjs'), path.join(web, 'index.html')], { stdio: 'inherit' });
fs.copyFileSync(path.join(raiz, 'vendor/anthropic-sdk.js'), path.join(web, 'vendor/anthropic-sdk.js'));
console.log('✅ dist-mandato pronto');
