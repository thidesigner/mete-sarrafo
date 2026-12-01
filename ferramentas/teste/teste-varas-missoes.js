// Varas caprichadas (enfeites no 3D, vara na mão na Pescaria, 3 varas novas), barra de itens e missões com Guie-me (seta e distância).
// Uso: na raiz do repositório, rode `python3 -m http.server 8767` e depois `node ferramentas/teste/teste-varas-missoes.js <pasta-para-fotos>`.
const { chromium } = require('playwright'); const fs = require('fs'); const T = '/home/user/mete-sarrafo/ferramentas/teste/';
(async () => { const S = process.argv[2]; const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const ctx = await b.newContext({ viewport: { width: 390, height: 780 }, deviceScaleFactor: 1 });
  await ctx.route('**/peerjs.min.js', r => r.fulfill({ body: fs.readFileSync(T + 'mockpeer.js'), contentType: 'application/javascript' }));
  await ctx.route('**/three.min.js', r => r.fulfill({ body: fs.readFileSync(T + 'vendor/three.min.js'), contentType: 'application/javascript' }));
  await ctx.route(u => u.pathname.endsWith('/avisos.json'), r => r.fulfill({ contentType: 'application/json', body: '{"avisos":[]}' }));
  const pg = await ctx.newPage(); const errs = []; pg.on('pageerror', e => errs.push(e.message)); pg.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push('console: ' + m.text()); });
  await pg.goto('http://localhost:8767/teste/'); { const ab = await pg.$('#abertura'); if (ab) await ab.click(); }
  await pg.evaluate(() => { window.PRACA_HORA_TESTE = 12; window.PESCA_CLIMA_TESTE = "sol"; window.PESCA_CHEFE_TESTE = "nenhum"; window.EVENTO_TESTE = "nenhum"; window.MONSTRO_TESTE = null; window.ANUNCIADO_TESTE = "nenhum"; G.perfil = "Andre"; G.banco.Andre = 50000; G.pescaXp = { Andre: xpPara(12) }; G.historias = { vistas: historiasAgora().map(h => h.id) }; salvar(); ir("lobby"); });
  await pg.click('[data-a="pescaria"]'); await pg.waitForTimeout(2000); const r = {};
  r.naMao = await pg.evaluate(() => !!(PRACA.eu.m.vara && PRACA.eu.m.vara.visible));
  r.itens = await pg.evaluate(() => !$("pr-itens").hidden && document.querySelectorAll('#pr-itens button').length);
  // compra e usa as varas novas e algumas antigas e tira foto de perto
  for (const k of ["sombria", "tempestade", "magma", "cristal"]) {
    r[k] = await pg.evaluate(k => { acoes.pescaVara({ dataset: { k } }); const inv = invPesca("Andre"); if (inv.vara !== k) { inv.varas.push(k); inv.vara = k; } return inv.vara; }, k);
    await pg.evaluate(() => { PRACA.yaw = Math.PI * .85; PRACA.alt = .1; }); await pg.waitForTimeout(800);
    r[k + "Enfeite"] = await pg.evaluate(() => (PRACA.eu.m.vara && PRACA.eu.m.vara.userData.k) + ":" + (PRACA.eu.m.vara ? PRACA.eu.m.vara.children.length : 0));
    await pg.screenshot({ path: `${S}/vm-${k}.png` }); }
  // barra de itens: missões e Guie-me
  r.erroMiss = await pg.evaluate(() => { try { return missoesPesca().length; } catch (e) { return e.stack.slice(0, 300); } }); console.log(r.erroMiss);
  await pg.click('#pr-itens [data-k="missoes"]'); await pg.waitForTimeout(400); r.missoes = await pg.$$eval('#pr-painel [data-a="guiar"]', l => l.length); await pg.screenshot({ path: S + '/vm-missoes.png' });
  await pg.click('#pr-painel [data-a="guiar"][data-i="0"]'); await pg.waitForTimeout(800);
  r.guia = await pg.evaluate(() => ({ txt: PRACA.guia && PRACA.guia.txt, seta: !!(PRACA.bosque.seta && PRACA.bosque.seta.visible), hud: $("pr-guia").textContent }));
  await pg.evaluate(() => { PRACA.yaw = 0; PRACA.alt = .35; }); await pg.waitForTimeout(500); await pg.screenshot({ path: S + '/vm-guia.png' });
  r.chegou = await pg.evaluate(async () => { const g = PRACA.guia, e = PRACA.eu; e.x = g.x + 1; e.z = g.z + 1; await new Promise(r => setTimeout(r, 900)); return PRACA.guia === null; });
  await pg.click('#pr-itens [data-k="livro"]'); await pg.waitForTimeout(400); r.livro = await pg.evaluate(() => $("pr-painel").textContent.slice(0, 40)); await pg.evaluate(() => fecharPainelPraca());
  r.errs = errs; console.log(JSON.stringify(r, null, 1)); await b.close(); })();
