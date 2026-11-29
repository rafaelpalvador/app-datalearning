// Prepara o projeto Android para gerar o APK do Mandato (usado no GitHub Actions, numa cópia limpa do repositório).
// Reaproveita o projeto Capacitor do Datum trocando id, nome, ícones e conteúdo web. Não rode no seu clone local:
// ele altera capacitor.config.json e android/ (no CI isso é descartado ao fim do job).
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const raiz = path.join(__dirname, '..', '..'), pol = path.join(raiz, 'politica');
const ID = 'app.mandato.politica', NOME = 'Mandato';
const web = path.join(raiz, 'dist-mandato');
fs.rmSync(web, { recursive: true, force: true }); fs.mkdirSync(path.join(web, 'vendor'), { recursive: true });
execFileSync('node', [path.join(pol, 'scripts/empacotar.cjs'), path.join(web, 'index.html')], { stdio: 'inherit' });
fs.copyFileSync(path.join(raiz, 'vendor/anthropic-sdk.js'), path.join(web, 'vendor/anthropic-sdk.js'));
fs.writeFileSync(path.join(raiz, 'capacitor.config.json'), JSON.stringify({
  appId: ID, appName: NOME, webDir: 'dist-mandato', backgroundColor: '#1c2f8f',
  android: { adjustMarginsForEdgeToEdge: 'auto', allowMixedContent: false, webContentsDebuggingEnabled: false },
  plugins: { StatusBar: { overlaysWebView: false } }
}, null, 2));
const gradle = path.join(raiz, 'android/app/build.gradle');
fs.writeFileSync(gradle, fs.readFileSync(gradle, 'utf8').replace(/applicationId "[^"]+"/, 'applicationId "' + ID + '"'));
const strings = path.join(raiz, 'android/app/src/main/res/values/strings.xml');
fs.writeFileSync(strings, `<?xml version='1.0' encoding='utf-8'?>
<resources>
    <string name="app_name">${NOME}</string>
    <string name="title_activity_main">${NOME}</string>
    <string name="package_name">${ID}</string>
    <string name="custom_url_scheme">${ID}</string>
</resources>
`);
fs.cpSync(path.join(pol, 'android-res'), path.join(raiz, 'android/app/src/main/res'), { recursive: true });
console.log('✅ Projeto Android preparado para o Mandato (' + ID + ')');
