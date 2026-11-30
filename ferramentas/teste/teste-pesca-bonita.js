// Pescaria mais bonita: mar com ondas, espuma, nuvens e sol, barrinha nova, vara entortando, peixe levantado e o quadro de avisos compacto.
// Uso: na raiz do repositório, rode `python3 -m http.server 8767` e depois `node ferramentas/teste/teste-pesca-bonita.js <pasta-para-fotos>`.
const { chromium } = require('playwright'); const fs = require('fs'); const T = '/home/user/mete-sarrafo/ferramentas/teste/';
(async () => { const S = process.argv[2]; const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const ctx = await b.newContext({ viewport: { width: 390, height: 780 }, deviceScaleFactor: 2 });
  await ctx.route('**/peerjs.min.js', r => r.fulfill({ body: fs.readFileSync(T + 'mockpeer.js'), contentType: 'application/javascript' }));
  await ctx.route('**/three.min.js', r => r.fulfill({ body: fs.readFileSync(T + 'vendor/three.min.js'), contentType: 'application/javascript' }));
  await ctx.route(u => u.pathname.endsWith('/avisos.json'), r => r.fulfill({ contentType: 'application/json', body: '{"avisos":[]}' }));
  const pg = await ctx.newPage(); const errs = []; pg.on('pageerror', e => errs.push(e.message)); pg.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push('console: ' + m.text()); });
  await pg.goto('http://localhost:8767/teste/'); { const ab = await pg.$('#abertura'); if (ab) await ab.click(); }
  await pg.evaluate(() => { window.PRACA_HORA_TESTE = 15; window.PESCA_CLIMA_TESTE = "sol"; window.PESCA_CHEFE_TESTE = "jacarerei"; window.EVENTO_TESTE = "cacada"; G.perfil = "Andre"; G.historias = { vistas: historiasAgora().map(h => h.id) }; salvar(); ir("lobby"); });
  await pg.evaluate(() => { window.PESCA_INICIO_TESTE = "pier"; }); await pg.click('[data-a="pescaria"]'); await pg.waitForTimeout(2200); const r = {};
  r.mar = await pg.evaluate(() => ({ segs: PRACA.bosque.mar.geometry.attributes.position.count, ondaY: +PRACA.bosque.mar.geometry.attributes.position.array[5].toFixed(3), nuvens: PRACA.bosque.visual.nuvens.filter(n => n.visible).length, sol: PRACA.bosque.visual.sol.visible }));
  r.aviso = await pg.evaluate(() => ({ html: $("pr-eventos").innerHTML.slice(0, 80), mais: !!document.querySelector('[data-pe]') }));
  await pg.evaluate(() => { PRACA.yaw = .5; PRACA.alt = .25; }); await pg.waitForTimeout(500); await pg.screenshot({ path: S + '/pb-pier.png' });
  if (r.aviso.mais) { await pg.click('[data-pe]'); await pg.waitForTimeout(300); r.painel = await pg.evaluate(() => document.querySelectorAll('.pe-linha').length); await pg.screenshot({ path: S + '/pb-avisos.png' }); await pg.evaluate(() => fecharPainelPraca()); }
  await pg.evaluate(() => { window.PESCA_CHEFE_TESTE = "nenhum"; comecarPesca(); const P = PRACA.pesca; P.vara = varaDe("Andre"); P.alvo = new THREE.Vector3(PRACA.eu.x, .06, PRACA.eu.z - 3); P.fase = "espera"; morderPeixe(P); }); await pg.waitForTimeout(700);
  await pg.screenshot({ path: S + '/pb-briga.png' }); r.vara = await pg.evaluate(() => +PRACA.eu.m.vara.children[1].rotation.x.toFixed(2));
  await pg.evaluate(() => { const P = PRACA.pesca; P.prog = 1.2; }); await pg.waitForTimeout(700); await pg.evaluate(() => { const p = $("pp-pegou"); if (p) p.hidden = true; }); await pg.waitForTimeout(200);
  r.trofeu = await pg.evaluate(() => ({ ativo: !!PRACA.trofeu, braco: +PRACA.eu.m.bracoE.rotation.x.toFixed(1) })); await pg.screenshot({ path: S + '/pb-trofeu.png' });
  await pg.evaluate(() => { PRACA.eu.x = CAIS_PIER.x; PRACA.eu.z = CAIS_PIER.z; entrarBarco({ x: BARCO_PIER.x, z: BARCO_PIER.z, r: 0 }); const i = ILHAS.porto, e = PRACA.eu; e.x = i.x + 4; e.z = i.z + i.r + 9; e.r = 0; PRACA.yaw = .3; PRACA.alt = .3; }); await pg.waitForTimeout(900);
  await pg.screenshot({ path: S + '/pb-barco.png' });
  r.errs = errs; console.log(JSON.stringify(r, null, 1)); await b.close(); })();
