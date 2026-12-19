// Tela inicial 3: Me surpreenda, Favoritos, menu com mais itens, barra de baixo no celular e desfazer/refazer no Avatar.
// Uso: python3 -m http.server 8767 na raiz e node ferramentas/teste/teste-tela-inicial3.js <pasta-para-fotos>
const { chromium } = require('playwright'); const fs = require('fs'); const T = '/home/user/mete-sarrafo/ferramentas/teste/';
(async () => {
  const S = process.argv[2] || __dirname; const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const errs = [], out = {};
  for (const [nomeV, vp] of [['cel', { width: 390, height: 844 }], ['hz', { width: 844, height: 390 }]]) {
    const ctx = await b.newContext({ viewport: vp, deviceScaleFactor: 1 });
    await ctx.route('**/peerjs.min.js', r => r.fulfill({ body: fs.readFileSync(T + 'mockpeer.js'), contentType: 'application/javascript' }));
    await ctx.route('**/three.min.js', r => r.fulfill({ body: fs.readFileSync(T + 'vendor/three.min.js'), contentType: 'application/javascript' }));
    await ctx.route(u => u.pathname.endsWith('/avisos.json'), r => r.fulfill({ contentType: 'application/json', body: '{"avisos":[]}' }));
    const pg = await ctx.newPage(); pg.on('pageerror', e => errs.push(nomeV + e.message)); pg.on('console', m => { if (m.type() === 'error' && !/ERR_TUNNEL|Failed to load resource/.test(m.text())) errs.push(nomeV + m.text()); });
    await pg.goto('http://localhost:8767/teste/'); { const ab = await pg.$('#abertura'); if (ab) await ab.click(); }
    await pg.evaluate(() => { G.perfil = 'Andre'; G.banco.Andre = 900; G.inv = G.inv || {}; G.inv.Andre = { vidas: 0 }; G.tela = 'lobby'; salvar(); render(); });
    await pg.waitForTimeout(600);
    const o = out[nomeV] = {};
    o.surpresa = await pg.$$eval('.mm-grade .mm-card', l => l[0] && l[0].dataset.a);
    o.nav = await pg.$$eval('.mm-nav .mm-nv', l => l.filter(e => e.offsetParent !== null && !e.classList.contains('mm-logo')).map(e => e.textContent.trim()));
    await pg.screenshot({ path: `${S}/ti3-${nomeV}-inicio.png` });
    // menu: favoritos
    await pg.click('.mm-menu-bt'); await pg.waitForTimeout(300);
    o.menu = await pg.$$eval('.mmn-it b', l => l.map(e => e.textContent));
    await pg.click('.mmn-it[data-a="mmFavs"]'); await pg.waitForTimeout(200);
    await pg.click('.mmn-fav[data-k="pescaria"]'); await pg.waitForTimeout(300);
    await pg.click('.mmn-fav[data-k="esportes"]'); await pg.waitForTimeout(300);
    o.menuAberto = await pg.evaluate(() => !!document.querySelector('.mmn-box'));
    await pg.screenshot({ path: `${S}/ti3-${nomeV}-menu.png` });
    o.favs = await pg.evaluate(() => G.favs.Andre.join());
    await pg.mouse.click(vp.width - 30, vp.height / 2); await pg.waitForTimeout(300);
    o.secFav = await pg.$$eval('.mm-sec[aria-label="Favoritos"] .mm-card', l => l.map(e => e.dataset.a));
    // inventário abre o avatar em Personalizar
    await pg.click('.mm-menu-bt'); await pg.waitForTimeout(300); await pg.click('.mmn-it[data-a="mmInventario"]'); await pg.waitForTimeout(800);
    o.inv = await pg.evaluate(() => [G.tela, AVT.modo]);
    // desfazer/refazer
    await pg.evaluate(() => { darSkin ? 0 : 0; }).catch(() => {});
    const k = await pg.evaluate(() => { const s = SKINS.find(s => !s.secreto && !s.codigo && !s.adm && !s.variante && s.k !== 'classico'); G.inv.Andre.skins = [...(G.inv.Andre.skins || []), s.k]; salvar(); render(); return s.k; });
    await pg.waitForTimeout(400);
    o.desfAntes = await pg.$eval('[data-a="avDesfazer"]', e => e.disabled);
    await pg.click(`.av-item[data-a="avVestir"][data-s="${k}"]`); await pg.waitForTimeout(400);
    const rc = await pg.$eval('.av-item[data-a="avRosto"]:not(.on)', e => e.dataset.c).catch(() => null);
    if (!rc) { await pg.click('[data-a="avCat"][data-k="rostos"]'); await pg.waitForTimeout(300); }
    const rc2 = await pg.$eval('.av-item[data-a="avRosto"]:not(.on)', e => e.dataset.c); await pg.click(`.av-item[data-c="${rc2}"]`); await pg.waitForTimeout(400);
    o.vestiu = await pg.evaluate(([k, c]) => [skinDe('Andre') === k, rostoDe('Andre') === c], [k, rc2]);
    await pg.screenshot({ path: `${S}/ti3-${nomeV}-avatar.png` });
    await pg.click('[data-a="avDesfazer"]'); await pg.waitForTimeout(300);
    o.desf1 = await pg.evaluate(k => [skinDe('Andre') === k, rostoDe('Andre') === ROSTO_PADRAO || !G.inv.Andre.rosto], k);
    await pg.click('[data-a="avDesfazer"]'); await pg.waitForTimeout(300);
    o.desf2 = await pg.evaluate(() => skinDe('Andre'));
    await pg.click('[data-a="avRefazer"]'); await pg.waitForTimeout(300); await pg.click('[data-a="avRefazer"]'); await pg.waitForTimeout(300);
    o.refez = await pg.evaluate(([k, c]) => [skinDe('Andre') === k, rostoDe('Andre') === c], [k, rc2]);
    o.refazOff = await pg.$eval('[data-a="avRefazer"]', e => e.disabled);
    // me surpreenda abre alguma coisa
    await pg.evaluate(() => { G.tela = 'lobby'; render(); }); await pg.waitForTimeout(300);
    await pg.evaluate(() => { Math.random = () => 0.6; });   // cai na Praça ("jogar","praca","pescaria","esportes")
    await pg.click('.mm-surpresa'); await pg.waitForTimeout(1500);
    o.abriu = await pg.evaluate(() => [recentesDe('Andre')[0] && recentesDe('Andre')[0].k, !!document.getElementById('praca')]);
    o.sobra = await pg.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    await ctx.close();
  }
  console.log(JSON.stringify(out, null, 1)); console.log('errs', JSON.stringify(errs)); await b.close();
})();
