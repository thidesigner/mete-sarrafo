// Botão "Pescaria" na tela inicial: aparece, leva para a ponta do píer do mar e o botão de pescar já aparece.
// Uso: na raiz do repositório, rode `python3 -m http.server 8767` e depois `node ferramentas/teste/teste-botao-pescaria.js <pasta-para-fotos>`.
const { chromium } = require('playwright'); const fs = require('fs'); const T = '/home/user/mete-sarrafo/ferramentas/teste/';
(async () => { const S = process.argv[2]; const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const ctx = await b.newContext({ viewport: { width: 390, height: 780 }, deviceScaleFactor: 2 });
  await ctx.route('**/peerjs.min.js', r => r.fulfill({ body: fs.readFileSync(T + 'mockpeer.js'), contentType: 'application/javascript' }));
  await ctx.route('**/three.min.js', r => r.fulfill({ body: fs.readFileSync(T + 'vendor/three.min.js'), contentType: 'application/javascript' }));
  await ctx.route(u => u.pathname.endsWith('/avisos.json'), r => r.fulfill({ contentType: 'application/json', body: '{"avisos":[]}' }));
  const pg = await ctx.newPage(); const errs = []; pg.on('pageerror', e => errs.push(e.message));
  await pg.goto('http://localhost:8767/teste/'); { const ab = await pg.$('#abertura'); if (ab) await ab.click(); }
  await pg.evaluate(() => { window.PRACA_HORA_TESTE = 12; G.perfil = "Andre"; G.historias = { vistas: historiasAgora().map(h => h.id) }; salvar(); ir("lobby"); }); await pg.waitForTimeout(600);
  await pg.screenshot({ path: S + '/bp-lobby.png' }); const r = {};
  r.botao = await pg.evaluate(() => { const e = document.querySelector('[data-a="pescaria"]'); if (!e) return null; const q = e.getBoundingClientRect(); return { txt: e.textContent.trim(), dentro: q.right <= innerWidth && q.bottom <= innerHeight }; });
  await pg.evaluate(() => { window.PESCA_INICIO_TESTE = "pier"; }); await pg.click('[data-a="pescaria"]'); await pg.waitForTimeout(1800);
  r.lugar = await pg.evaluate(() => ({ x: PRACA.eu.x, z: +PRACA.eu.z.toFixed(1), acao: $("pr-acao").hidden ? null : $("pr-acao").textContent }));
  await pg.screenshot({ path: S + '/bp-pier.png' }); r.errs = errs; console.log(JSON.stringify(r, null, 1)); await b.close(); })();
