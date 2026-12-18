// Tela inicial 2: "Continuar" (jogos e mundos de outros jogadores), Menu ☰ e tela Avatar (Mercado e Personalizar).
// Uso: python3 -m http.server 8767 na raiz e node ferramentas/teste/teste-avatar-menu.js <pasta-para-fotos>
const { chromium } = require('playwright'); const fs = require('fs'); const T = '/home/user/mete-sarrafo/ferramentas/teste/';
(async () => {
  const S = process.argv[2] || __dirname; const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const errs = [], out = {};
  for (const [nomeV, vp] of [['hz', { width: 844, height: 390 }], ['cel', { width: 390, height: 844 }]]) {
    const ctx = await b.newContext({ viewport: vp, deviceScaleFactor: 1 });
    await ctx.route('**/peerjs.min.js', r => r.fulfill({ body: fs.readFileSync(T + 'mockpeer.js'), contentType: 'application/javascript' }));
    await ctx.route('**/three.min.js', r => r.fulfill({ body: fs.readFileSync(T + 'vendor/three.min.js'), contentType: 'application/javascript' }));
    await ctx.route(u => u.pathname.endsWith('/avisos.json'), r => r.fulfill({ contentType: 'application/json', body: '{"avisos":[]}' }));
    const pg = await ctx.newPage(); pg.on('pageerror', e => errs.push(nomeV + e.message + (process.env.PILHA ? e.stack : ''))); pg.on('console', m => { if (m.type() === 'error' && !/ERR_TUNNEL|Failed to load resource/.test(m.text())) errs.push(nomeV + m.text()); });
    await pg.goto('http://localhost:8767/teste/'); { const ab = await pg.$('#abertura'); if (ab) await ab.click(); }
    await pg.evaluate(() => { G.perfil = 'Andre'; G.banco.Andre = 900; G.inv = G.inv || {}; G.inv.Andre = { vidas: 0 }; G.tela = 'lobby'; salvar(); render(); });
    await pg.waitForTimeout(600);
    // joga coisas: um mundo publicado de outra pessoa, a Pescaria e Esportes
    const r = await pg.evaluate(() => {
      receberMundoPub({ a: 'Leo', id: 'mx1', em: Date.now(), v: 7, b: [[0, 0, 0, 1, 3], [1, 0, 0, 1, 3]], f: [], modo: 'livre', tempo: 60 });
      jogarPub(acharPub('Leo', 'mx1')); mundoFechar(true);
      acoes.esportes(); G.tela = 'lobby'; render();
      return recentesDe('Andre').map(x => x.k);
    });
    await pg.waitForTimeout(800);
    await pg.waitForTimeout(3500); await pg.evaluate(() => document.querySelectorAll('.aviso-adm').forEach(e => e.remove()));   // presente de poder dos Esportes
    out[nomeV] = { recentes: r, cont: await pg.$$eval('.mm-cont', l => l.map(e => e.textContent.replace(/\s+/g, ' ').trim().slice(0, 40))) };
    await pg.evaluate(() => document.querySelector('.mm-main').scrollTop = document.querySelector('.mm-cont') ? document.querySelector('.mm-cont').offsetTop - 60 : 0); await pg.waitForTimeout(300);
    await pg.screenshot({ path: `${S}/am-${nomeV}-cont.png` });
    // Menu
    await pg.click('.mm-menu-bt'); await pg.waitForTimeout(400); await pg.screenshot({ path: `${S}/am-${nomeV}-menu.png` });
    out[nomeV].menu = await pg.$$eval('.mmn-it b', l => l.map(e => e.textContent));
    await pg.click('.mmn-it[data-a="ajuda"]'); await pg.waitForTimeout(300); out[nomeV].ajuda = await pg.evaluate(() => G.tela);
    await pg.evaluate(() => { G.tela = 'lobby'; render(); }); await pg.waitForTimeout(300);
    // continuar o mundo do Leo
    await pg.click('.mm-cont[data-i="1"]'); await pg.waitForTimeout(500); out[nomeV].abriuMundo = await pg.evaluate(() => !!(MB.mundo && MB.mundo.pubChave)); await pg.evaluate(() => mundoFechar(true));
    // Avatar
    await pg.evaluate(() => { G.tela = 'lobby'; render(); }); await pg.waitForTimeout(300);
    await pg.click('.mm-nav [data-a="avatar"]'); await pg.waitForTimeout(1500); await pg.screenshot({ path: `${S}/am-${nomeV}-avatar.png` });
    out[nomeV].pers = await pg.$$eval('.av-item b', l => l.length);
    await pg.click('[data-a="avModo"][data-k="merc"]'); await pg.waitForTimeout(1500); await pg.screenshot({ path: `${S}/am-${nomeV}-mercado.png` });
    out[nomeV].merc = await pg.$$eval('.av-item', l => l.length);
    // compra uma skin barata (2 toques = confirma)
    const k = await pg.evaluate(() => { const s = SKINS.find(s => !s.secreto && !s.codigo && !s.adm && !s.variante && !temSkin('Andre', s.k) && naVenda(s) && s.preco <= 900); return s && s.k; });
    await pg.click(`.av-item[data-s="${k}"]`); await pg.waitForTimeout(200); await pg.click(`.av-item[data-s="${k}"]`); await pg.waitForTimeout(400);
    out[nomeV].comprou = await pg.evaluate(k => [temSkin('Andre', k), skinDe('Andre') === k, G.banco.Andre, G.tela], k);
    await pg.click('[data-a="avCat"][data-k="pets"]'); await pg.waitForTimeout(800); out[nomeV].pets = await pg.$$eval('.av-item', l => l.length);
    await pg.click('[data-a="avModo"][data-k="pers"]'); await pg.click('[data-a="avCat"][data-k="rostos"]'); await pg.waitForTimeout(500);
    const rostoCod = await pg.$eval('.av-item[data-a="avRosto"]:not(.on)', e => e.dataset.c); await pg.click(`.av-item[data-c="${rostoCod}"]`); await pg.waitForTimeout(300);
    out[nomeV].rosto = await pg.evaluate(c => G.inv.Andre.rosto === c, rostoCod);
    // gira arrastando
    const cv = await pg.$('#av-cv'), bb = await cv.boundingBox(); const g0 = await pg.evaluate(() => AVT.giro);
    await pg.mouse.move(bb.x + bb.width / 2, bb.y + bb.height / 2); await pg.mouse.down(); await pg.mouse.move(bb.x + bb.width / 2 + 80, bb.y + bb.height / 2, { steps: 5 }); await pg.mouse.up();
    out[nomeV].girou = (await pg.evaluate(() => AVT.giro)) !== g0;
    await pg.click('[data-a="avCat"][data-k="todas"]'); await pg.waitForTimeout(1200); await pg.screenshot({ path: `${S}/am-${nomeV}-avatar2.png` });
    out[nomeV].sobra = await pg.evaluate(() => [document.documentElement.scrollWidth - innerWidth]);
    await ctx.close();
  }
  console.log(JSON.stringify(out)); console.log('errs', JSON.stringify(errs)); await b.close();
})();
