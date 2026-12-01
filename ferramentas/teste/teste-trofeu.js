// Peixe pego do tamanho de verdade: pequeno, médio e gigante (câmera se afasta), com brilho da raridade e o nome em cima.
// Uso: na raiz do repositório, rode `python3 -m http.server 8767` e depois `node ferramentas/teste/teste-trofeu.js <pasta-para-fotos>`.
const { chromium } = require('playwright'); const fs = require('fs'); const T = '/home/user/mete-sarrafo/ferramentas/teste/';
(async () => { const S = process.argv[2]; const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const ctx = await b.newContext({ viewport: { width: 390, height: 780 }, deviceScaleFactor: 1 });
  await ctx.route('**/peerjs.min.js', r => r.fulfill({ body: fs.readFileSync(T + 'mockpeer.js'), contentType: 'application/javascript' }));
  await ctx.route('**/three.min.js', r => r.fulfill({ body: fs.readFileSync(T + 'vendor/three.min.js'), contentType: 'application/javascript' }));
  await ctx.route(u => u.pathname.endsWith('/avisos.json'), r => r.fulfill({ contentType: 'application/json', body: '{"avisos":[]}' }));
  const pg = await ctx.newPage(); const errs = []; pg.on('pageerror', e => errs.push(e.message)); pg.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push('console: ' + m.text()); });
  await pg.goto('http://localhost:8767/teste/'); { const ab = await pg.$('#abertura'); if (ab) await ab.click(); }
  await pg.evaluate(() => { window.PRACA_HORA_TESTE = 12; window.PESCA_CLIMA_TESTE = "sol"; window.PESCA_CHEFE_TESTE = "nenhum"; window.EVENTO_TESTE = "nenhum"; window.MONSTRO_TESTE = null; G.perfil = "Andre"; G.historias = { vistas: historiasAgora().map(h => h.id) }; salvar(); ir("lobby"); });
  await pg.click('[data-a="pescaria"]'); await pg.waitForTimeout(1800); const r = {};
  for (const [k, tam] of [["palhaco", 12], ["tubarao", 280], ["baleia", 1400]]) {
    await pg.evaluate(([k, tam]) => { const p = $("pp-pegou"); if (p) p.hidden = true; comecarPesca(); const P = PRACA.pesca; P.vara = varaDe("Andre"); P.fase = "briga"; P.px = PEIXES.find(x => x.k === k); P.tam = tam; P.esp = null; P.prog = 1; P.inicio = PRACA.bosque.boia.position.clone(); pegarPeixe(P); }, [k, tam]);
    await pg.waitForTimeout(250); await pg.evaluate(() => { const p = $("pp-pegou"); if (p) p.hidden = true; }); await pg.waitForTimeout(900);
    r[k] = await pg.evaluate(() => ({ W: +(PRACA.trofeu && PRACA.trofeu.W || 0).toFixed(2), camDist: +PRACA.cam.position.distanceTo(new THREE.Vector3(PRACA.eu.x, PRACA.eu.y, PRACA.eu.z)).toFixed(1) }));
    await pg.screenshot({ path: `${S}/tr-${k}.png` }); await pg.waitForTimeout(3200);
  }
  r.errs = errs; console.log(JSON.stringify(r, null, 1)); await b.close(); })();
