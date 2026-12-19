// Andar (pedido do Andre): o círculo de andar aparece onde o dedo encosta (lado esquerdo, parte de baixo), o bonequinho anda e pula com pose,
// e a barra de itens da Pescaria fica embaixo com 🛒 Loja e 📖 Livro, dentro da tela em pé e deitado.
// Uso: python3 -m http.server 8767 na raiz e node ferramentas/teste/teste-andar.js <pasta-para-fotos>
const { chromium } = require('playwright'); const fs = require('fs'); const T = '/home/user/mete-sarrafo/ferramentas/teste/';
(async () => { const S = process.argv[2] || __dirname; const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] }); const r = {}; const errs = [];
  for (const [w, h, n] of [[390, 780, 'pe'], [844, 390, 'deitado']]) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
    await ctx.route('**/peerjs.min.js', q => q.fulfill({ body: fs.readFileSync(T + 'mockpeer.js'), contentType: 'application/javascript' }));
    await ctx.route('**/three.min.js', q => q.fulfill({ body: fs.readFileSync(T + 'vendor/three.min.js'), contentType: 'application/javascript' }));
    await ctx.route(u => u.pathname.endsWith('/avisos.json'), q => q.fulfill({ contentType: 'application/json', body: '{"avisos":[]}' }));
    const pg = await ctx.newPage(); pg.on('pageerror', e => errs.push(n + ':' + e.message));
    await pg.goto('http://localhost:8767/teste/'); { const ab = await pg.$('#abertura'); if (ab) await ab.click(); }
    await pg.evaluate(() => { window.PRACA_HORA_TESTE = 12; window.PESCA_CHEFE_TESTE = "nenhum"; window.EVENTO_TESTE = "nenhum"; G.perfil = "Andre"; G.historias = { vistas: historiasAgora().map(h => h.id) }; G.novVisto = { Andre: NOVIDADES[0].id }; salvar(); ir("lobby"); }); await pg.waitForTimeout(500);
    await pg.evaluate(() => acoes.praca()); await pg.waitForTimeout(2000);
    const x0 = await pg.evaluate(() => [PRACA.eu.x, PRACA.eu.z]);
    // encosta no meio-esquerdo (fora do círculo) e arrasta para cima
    const px = Math.round(w * .3), py = Math.round(h * .55);
    await pg.mouse.move(px, py); await pg.mouse.down(); await pg.mouse.move(px, py - 50, { steps: 4 }); await pg.waitForTimeout(700);
    const meio = await pg.evaluate(() => { const j = $("pr-joy").getBoundingClientRect(); return { mov: [+PRACA.mov.x.toFixed(2), +PRACA.mov.y.toFixed(2)], joy: [Math.round(j.left + j.width / 2), Math.round(j.top + j.height / 2)], on: $("pr-joy").classList.contains("pr-joy-on"), bob: +(PRACA.eu.m.g.position.y - PRACA.eu.y).toFixed(3), braco: +PRACA.eu.m.bracoE.rotation.x.toFixed(2) }; });
    await pg.screenshot({ path: `${S}/andar-${n}.png` });
    await pg.mouse.up(); await pg.waitForTimeout(300);
    const x1 = await pg.evaluate(() => [PRACA.eu.x, PRACA.eu.z]);
    const solto = await pg.evaluate(() => ({ mov: PRACA.mov.x || PRACA.mov.y, on: $("pr-joy").classList.contains("pr-joy-on"), left: $("pr-joy").style.left }));
    await pg.evaluate(() => pularPraca()); await pg.waitForTimeout(250);
    const pulo = await pg.evaluate(() => ({ braco: +PRACA.eu.m.bracoE.rotation.x.toFixed(2), y: +PRACA.eu.y.toFixed(2) }));
    await pg.screenshot({ path: `${S}/pulo-${n}.png` });
    // olhar em volta pelo lado direito continua igual
    const yaw0 = await pg.evaluate(() => PRACA.yaw); await pg.waitForTimeout(800);
    await pg.mouse.move(Math.round(w * .75), Math.round(h * .5)); await pg.mouse.down(); await pg.mouse.move(Math.round(w * .75) - 80, Math.round(h * .5), { steps: 4 }); await pg.mouse.up();
    const yaw1 = await pg.evaluate(() => PRACA.yaw);
    // Pescaria: barra embaixo
    await pg.evaluate(() => { fecharPraca(false); acoes.pescaria(); }); await pg.waitForTimeout(2500);
    const barra = await pg.evaluate(() => { const it = $("pr-itens"), q = it.getBoundingClientRect(); const bs = [...it.querySelectorAll("button")].map(x => x.getBoundingClientRect()); const a = $("pr-acao").getBoundingClientRect();
      return { vis: !it.hidden, dentro: bs.every(x => x.left >= 0 && x.right <= innerWidth && x.bottom <= innerHeight), n: bs.length, embaixo: q.bottom > innerHeight * .6, grandes: [...it.querySelectorAll(".hi-grande")].map(x => x.textContent.trim()), acaoSobre: !$("pr-acao").hidden && a.bottom > q.top && a.top < q.bottom }; });
    await pg.screenshot({ path: `${S}/barra-${n}.png` });
    await pg.click('#pr-itens .hi-loja'); await pg.waitForTimeout(400); const loja = await pg.evaluate(() => PRACA.painel && PRACA.painel.titulo);
    r[n] = { andou: Math.hypot(x1[0] - x0[0], x1[1] - x0[1]) > .5, meio, solto, pulo, olhou: Math.abs(yaw1 - yaw0) > .2, barra, loja };
    await ctx.close(); }
  console.log(JSON.stringify(r, null, 1)); console.log('errs', JSON.stringify(errs)); await b.close(); })();
