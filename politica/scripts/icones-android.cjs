// Gera os ícones e a tela de abertura do APK do Mandato em politica/android-res/ (rode localmente com Playwright).
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const raiz = path.join(__dirname, '..', '..'), res = path.join(raiz, 'android/app/src/main/res'), out = path.join(__dirname, '..', 'android-res');
const AZUL = '#1c2f8f';
function desenhar(tam, modo, w, h) {
  // modo: icone (quadrado cheio) | redondo | frente (só o símbolo, fundo transparente) | fundo | splash
  return `(() => { const c = document.createElement('canvas'); c.width = ${w}; c.height = ${h}; const g = c.getContext('2d');
    const W = ${w}, H = ${h}, modo = '${modo}';
    if (modo !== 'frente') { g.fillStyle = '${AZUL}'; if (modo === 'redondo') { g.beginPath(); g.arc(W/2, H/2, W/2, 0, 7); g.fill(); } else g.fillRect(0, 0, W, H); }
    if (modo === 'fundo') return c.toDataURL();
    const s = Math.min(W, H) * (modo === 'splash' ? 0.32 : modo === 'frente' ? 0.62 : 0.78), cx = W/2, cy = H/2 + s*0.18;
    const linhas = 4, cores = ['#ff6b5e', '#ffd166', '#ffffff', '#8fb3ff'];
    for (let l = 0; l < linhas; l++) { const r = s*(0.24 + l*0.085), n = 5 + l*3;
      for (let k = 0; k < n; k++) { const a = Math.PI - k*Math.PI/(n-1); const fr = k/(n-1);
        g.fillStyle = fr < 0.3 ? cores[0] : fr < 0.5 ? cores[1] : fr < 0.7 ? cores[2] : cores[3];
        g.beginPath(); g.arc(cx + Math.cos(a)*r, cy - Math.sin(a)*r, s*0.032, 0, 7); g.fill(); } }
    g.fillStyle = '#ffffff'; g.font = '900 ' + Math.round(s*0.3) + 'px Arial'; g.textAlign = 'center'; g.fillText('M', cx, cy + s*0.02);
    return c.toDataURL(); })()`;
}
(async () => {
  const b = await chromium.launch(); const pg = await b.newPage();
  const tamanhos = { ldpi: 36, mdpi: 48, hdpi: 72, xhdpi: 96, xxhdpi: 144, xxxhdpi: 192 };
  async function salvar(arq, w, h, modo) { const url = await pg.evaluate(desenhar(0, modo, w, h)); fs.mkdirSync(path.dirname(arq), { recursive: true }); fs.writeFileSync(arq, Buffer.from(url.split(',')[1], 'base64')); }
  for (const [d, t] of Object.entries(tamanhos)) {
    const dir = path.join(out, 'mipmap-' + d);
    await salvar(path.join(dir, 'ic_launcher.png'), t, t, 'icone');
    await salvar(path.join(dir, 'ic_launcher_round.png'), t, t, 'redondo');
    await salvar(path.join(dir, 'ic_launcher_foreground.png'), t, t, 'frente');
    await salvar(path.join(dir, 'ic_launcher_background.png'), t, t, 'fundo');
  }
  // telas de abertura com o mesmo tamanho das do app original
  for (const dir of fs.readdirSync(res).filter(x => x.startsWith('drawable'))) {
    const f = path.join(res, dir, 'splash.png'); if (!fs.existsSync(f)) continue;
    const buf = fs.readFileSync(f), w = buf.readUInt32BE(16), h = buf.readUInt32BE(20);
    await salvar(path.join(out, dir, 'splash.png'), w, h, 'splash');
  }
  await salvar(path.join(__dirname, '..', 'desktop', 'icon.png'), 512, 512, 'redondo');
  await b.close(); console.log('ícones gerados em', out);
})();
