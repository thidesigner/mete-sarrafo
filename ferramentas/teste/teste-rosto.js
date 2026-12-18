// Bonequinho de blocos e rosto personalizado (tela Meu rosto, compra de peça, info da Praça). Uso: python3 -m http.server 8767 na raiz e node ferramentas/teste/teste-rosto.js <pasta-para-fotos>
const { chromium } = require('playwright'); const fs = require('fs'); const T = '/home/user/mete-sarrafo/ferramentas/teste/';
(async () => { const S = process.argv[2]; const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const ctx = await b.newContext({ viewport: { width: 390, height: 780 }, deviceScaleFactor: 1 });
  await ctx.route('**/peerjs.min.js', r => r.fulfill({ body: fs.readFileSync(T + 'mockpeer.js'), contentType: 'application/javascript' }));
  await ctx.route('**/three.min.js', r => r.fulfill({ body: fs.readFileSync(T + 'vendor/three.min.js'), contentType: 'application/javascript' }));
  await ctx.route(u => u.pathname.endsWith('/avisos.json'), r => r.fulfill({ contentType: 'application/json', body: '{"avisos":[]}' }));
  const errs = []; const pg = await ctx.newPage(); pg.on('pageerror', e => errs.push(e.message)); pg.on('console', m => { if (m.type() === 'error' && !/ERR_TUNNEL/.test(m.text())) errs.push(m.text()); });
  await pg.goto('http://localhost:8767/teste/'); { const ab = await pg.$('#abertura'); if (ab) await ab.click(); }
  await pg.evaluate(() => { const n = 'Andre'; G.perfil = n; G.banco[n] = 500; G.inv = G.inv || {}; G.inv[n] = { vidas: 0 }; render(); });
  await pg.waitForTimeout(600); await pg.screenshot({ path: S + '/r-lobby.png' });
  await pg.click('.lb-rosto'); await pg.waitForTimeout(1200); await pg.screenshot({ path: S + '/r-tela.png' });
  await pg.click('[data-a="rostoTestar"][data-cod="7.6.5.6"]'); await pg.waitForTimeout(800);
  const btn = await pg.$eval('.ro-acoes', e => e.textContent.trim());
  await pg.click('[data-a="rostoComprar"]'); await pg.waitForTimeout(500);
  const st = await pg.evaluate(() => ({ rosto: G.inv.Andre.rosto, pecas: G.inv.Andre.rostoPecas, banco: G.banco.Andre, info: meuInfoPraca().ro, ok: rostoValido('99.0.0.0'), ok2: rostoValido('7.6.5.6') }));
  await pg.screenshot({ path: S + '/r-tela2.png', fullPage: false });
  await pg.click('[data-a="rostoAba"][data-k="o"]'); await pg.waitForTimeout(500); await pg.evaluate(() => scrollTo(0, 2000)); await pg.waitForTimeout(300); await pg.screenshot({ path: S + '/r-olhos.png' });
  await pg.evaluate(() => ir('lobby')); await pg.waitForTimeout(900); await pg.screenshot({ path: S + '/r-lobby2.png' });
  console.log(JSON.stringify({ btn, st, errs: errs.slice(0, 6) })); await b.close(); })();
