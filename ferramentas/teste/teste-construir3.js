// Construir 3 (setas do Studio, objetos, desfazer das formas, céu e sombras). Uso: python3 -m http.server 8767 na raiz e node ferramentas/teste/teste-construir3.js <pasta-para-fotos>
const { chromium } = require('playwright'); const fs = require('fs'); const T = '/home/user/mete-sarrafo/ferramentas/teste/';
(async () => { const S = process.argv[2]; const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const ctx = await b.newContext({ viewport: { width: 390, height: 780 }, deviceScaleFactor: 1 });
  await ctx.route('**/peerjs.min.js', r => r.fulfill({ body: fs.readFileSync(T + 'mockpeer.js'), contentType: 'application/javascript' }));
  await ctx.route('**/three.min.js', r => r.fulfill({ body: fs.readFileSync(T + 'vendor/three.min.js'), contentType: 'application/javascript' }));
  await ctx.route(u => u.pathname.endsWith('/avisos.json'), r => r.fulfill({ contentType: 'application/json', body: '{"avisos":[]}' }));
  const errs = []; const pg = await ctx.newPage(); pg.on('pageerror', e => errs.push(e.message)); pg.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await pg.goto('http://localhost:8767/teste/'); { const ab = await pg.$('#abertura'); if (ab) await ab.click(); }
  await pg.evaluate(() => { const n = 'Andre'; G.perfil = n; G.mundos = {}; render(); ir('mundos'); });
  await pg.waitForTimeout(400); await pg.fill('#mb-nome', 'Teste'); await pg.click('[data-a="mundoNovo"] button'); await pg.waitForTimeout(1500);
  const r = await pg.evaluate(() => {
    mbPorPronto && (MB.pronto = 0); mbPorPronto([-4, 0, -6]);
    const objs = ['sofa', 'mesa', 'cadeira', 'palmeira', 'carro', 'poste', 'arbusto', 'flor', 'telhado', 'degraus', 'arco', 'cogumelo'];
    objs.forEach((k, i) => formaPor(k, [-6 + (i % 6) * 2.4, 0, 2 + Math.floor(i / 6) * 3], i % 16));
    const f = formaPor('esfera', [3, 0, -3], 2); MB.sel = f; MB.ferr = 'mover'; mbSelBarra();
    MB.eu.x = 0; MB.eu.z = 9; MB.yaw = 0; MB.alt = .45;
    return { formas: MB.formas.length, sombras: MB.sombras, cats: [...document.querySelectorAll('#mb-paleta [data-cat]')].map(b => b.dataset.cat) };
  });
  await pg.waitForTimeout(800); await pg.screenshot({ path: S + '/mundo1.png' });
  // arrastar a seta vermelha (+X)
  const drag = await pg.evaluate(() => { const A = MB.alcas, s = A.setas.find(x => x.i === 0 && x.s === 1); const v = new THREE.Vector3(); s.g.children[1].getWorldPosition(v); const p = mbTela(v), b = MB.r.domElement.getBoundingClientRect(); return { x: p.x + b.left, y: p.y + b.top, antes: MB.sel.p.slice() }; });
  await pg.mouse.move(drag.x, drag.y); await pg.mouse.down(); await pg.mouse.move(drag.x + 60, drag.y, { steps: 6 }); await pg.mouse.up(); await pg.waitForTimeout(300);
  const depois = await pg.evaluate(() => ({ p: MB.sel && MB.sel.p.slice(), desf: MB.desf.length }));
  await pg.evaluate(() => mbDesfazer()); const desfeito = await pg.evaluate(() => MB.formas.find(f => f.s === 'esfera').p.slice());
  await pg.click('#mb-paleta [data-cat="objetos"]'); await pg.waitForTimeout(300);
  const objBtns = await pg.$$eval('#mb-paleta [data-f]', l => l.length);
  await pg.screenshot({ path: S + '/mundo2.png' });
  await pg.evaluate(() => mbMudarModo('jogar')); await pg.waitForTimeout(800); await pg.screenshot({ path: S + '/mundo3.png' });
  console.log(JSON.stringify({ r, drag, depois, desfeito, objBtns, errs: errs.slice(0, 6) })); await b.close(); })();
