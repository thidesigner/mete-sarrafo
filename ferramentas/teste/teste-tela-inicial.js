// Tela inicial nova: barra do lado, amigos em bolinhas e jogos em cartões. Confere que os botões continuam funcionando.
// Uso: python3 -m http.server 8767 na raiz e node ferramentas/teste/teste-tela-inicial.js <pasta-para-fotos>
const { chromium } = require('playwright'); const fs = require('fs'); const T = '/home/user/mete-sarrafo/ferramentas/teste/';
(async () => {
  const S = process.argv[2] || __dirname; const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const errs = [], out = {};
  for (const [nomeV, vp] of [['cel', { width: 390, height: 844 }], ['pc', { width: 1280, height: 800 }]]) {
    const ctx = await b.newContext({ viewport: vp, deviceScaleFactor: 1 });
    await ctx.route('**/peerjs.min.js', r => r.fulfill({ body: fs.readFileSync(T + 'mockpeer.js'), contentType: 'application/javascript' }));
    await ctx.route('**/three.min.js', r => r.fulfill({ body: fs.readFileSync(T + 'vendor/three.min.js'), contentType: 'application/javascript' }));
    await ctx.route(u => u.pathname.endsWith('/avisos.json'), r => r.fulfill({ contentType: 'application/json', body: '{"avisos":[]}' }));
    const pg = await ctx.newPage(); pg.on('pageerror', e => errs.push(nomeV + e.message)); pg.on('console', m => { if (m.type() === 'error' && !/ERR_TUNNEL|Failed to load resource/.test(m.text())) errs.push(nomeV + m.text()); });
    await pg.goto('http://localhost:8767/teste/'); { const ab = await pg.$('#abertura'); if (ab) await ab.click(); }
    await pg.evaluate(() => { G.perfil = 'Andre'; G.banco.Andre = 1234; G.amigos = [{ nome: 'Leo', codigo: 'AAA111', av: { i: '🦊', cor: AV_CORES[2] } }, { nome: 'Bia', codigo: 'BBB222' }, { nome: 'Gui', codigo: 'CCC333', av: { i: '🐸', cor: AV_CORES[4] } }]; AMG.online.AAA111 = true; G.tela = 'lobby'; salvar(); render(); });
    await pg.waitForTimeout(1500); await pg.screenshot({ path: `${S}/ti-${nomeV}.png` });
    await pg.screenshot({ path: `${S}/ti-${nomeV}-todo.png`, fullPage: true });
    out[nomeV] = await pg.evaluate(() => ({ mm: !!document.querySelector('section.lobby.mm'), cards: [...document.querySelectorAll('.mm-card')].map(c => c.dataset.a), amigos: document.querySelectorAll('.mm-amg').length, on: document.querySelectorAll('.mm-on').length,
      jogar: !!document.querySelector('.mm-jbts .lb-jogar'), modo: !!document.querySelector('.mm-jbts .lb-modo'), entrar: !!document.querySelector('.mm-jbts .lb-entrar'), canvas: !!document.querySelector('.mm-eu #lb-canvas'), rosto: !!document.querySelector('.mm-eu .lb-rosto'), titulo: !!document.querySelector('.mm-topo .lb-title'), sobra: document.documentElement.scrollWidth - innerWidth }));
    // botões continuam funcionando
    await pg.click('.mm-card[data-a="loja"]'); await pg.waitForTimeout(400); out[nomeV].loja = await pg.evaluate(() => G.tela);
    await pg.evaluate(() => { G.tela = 'lobby'; render(); }); await pg.waitForTimeout(300);
    await pg.click('.mm-nav [data-a="minhasSkins"]'); await pg.waitForTimeout(400); out[nomeV].skins = await pg.evaluate(() => G.tela);
    await pg.evaluate(() => { G.tela = 'lobby'; render(); }); await pg.waitForTimeout(300);
    await pg.click('.mm-jbts .lb-modo'); await pg.waitForTimeout(300); out[nomeV].modoMudou = await pg.evaluate(() => G.modo);
    await pg.evaluate(() => { G.tela = 'lobby'; render(); }); await pg.waitForTimeout(300);
    await pg.click('.mm-amg[data-c="AAA111"]'); await pg.waitForTimeout(400); out[nomeV].conversa = await pg.evaluate(() => G.tela);
    await pg.evaluate(() => { G.tela = 'lobby'; render(); }); await pg.waitForTimeout(300);
    for (let i = 0; i < 5; i++) await pg.click('.lb-title'); await pg.waitForTimeout(400); out[nomeV].adm = await pg.evaluate(() => G.tela);
    await ctx.close();
  }
  console.log(JSON.stringify(out, null, 1)); console.log('errs', JSON.stringify(errs)); await b.close();
})();
