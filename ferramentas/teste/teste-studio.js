// Mega Studio (Central de Criadores, Explorer, Propriedades, Scripts com blocos, Caixa de ferramentas).
// Uso: python3 -m http.server 8767 na raiz e node ferramentas/teste/teste-studio.js <pasta-para-fotos>
const { chromium } = require('playwright'); const fs = require('fs'); const T = '/home/user/mete-sarrafo/ferramentas/teste/';
(async () => { const S = process.argv[2] || '/tmp'; const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const ctx = await b.newContext({ viewport: { width: 390, height: 780 }, deviceScaleFactor: 1 });
  await ctx.route('**/peerjs.min.js', r => r.fulfill({ body: fs.readFileSync(T + 'mockpeer.js'), contentType: 'application/javascript' }));
  await ctx.route('**/three.min.js', r => r.fulfill({ body: fs.readFileSync(T + 'vendor/three.min.js'), contentType: 'application/javascript' }));
  await ctx.route(u => u.pathname.endsWith('/avisos.json'), r => r.fulfill({ contentType: 'application/json', body: '{"avisos":[]}' }));
  const errs = []; const pg = await ctx.newPage(); pg.on('pageerror', e => errs.push(e.message)); pg.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await pg.goto('http://localhost:8767/teste/'); { const ab = await pg.$('#abertura'); if (ab) await ab.click(); }
  await pg.evaluate(() => { G.perfil = 'Andre'; G.mundos = {}; G.modelos = {}; render(); });
  await pg.waitForTimeout(400);
  const card = await pg.$('.mm-card[data-a="criadores"]');
  await pg.evaluate(() => ir('criadores')); await pg.waitForTimeout(300); await pg.screenshot({ path: S + '/studio1.png', fullPage: true });
  const central = await pg.evaluate(() => ({ h1: (document.querySelector('.cc-hero h1') || {}).textContent, abas: document.querySelectorAll('.cc-abas [data-a]').length, menu: menuMMHTML().includes('data-a="criadores"') }));
  await pg.click('.cc-comecar'); await pg.waitForTimeout(1500);
  const r1 = await pg.evaluate(() => {
    const out = { on: MB.on, explorer: !!document.getElementById('mb-explorer') };
    const el = formaPor('placa', [2, 0, -3], 3); el.e = [2, .5, 2]; formaRefazer(el);
    const tr = formaPor('placa', [-3, 0, -3], 5); const vid = formaPor('esfera', [0, 1, -6], 7);
    // propriedades pela tela
    MB.sel = el; mbSelBarra(); out.botoes = [...document.querySelectorAll('#mb-sel [data-stp]')].map(b => b.textContent);
    document.querySelector('#mb-sel [data-stp="1"]').click();
    out.painel = MB.painel;
    const clica = (st, v) => { const b = [...document.querySelectorAll(`#mb-painel-c [data-st="${st}"]`)].find(x => v === undefined || x.dataset.v === String(v)); if (!b) throw new Error('sem ' + st + ' ' + v); b.click(); };
    clica('nome', 6); clica('mt', 1); clica('scPronto', 0);   // Elevador
    MB.stF = tr; mbPainel('🔧 Propriedades', mbPropsHTML(tr)); clica('scNovo'); clica('evEsc', 1); clica('acEsc', 15); clica('acVal', 3); clica('acFim');
    MB.stF = vid; mbPainel('🔧 Propriedades', mbPropsHTML(vid)); clica('mt', 2); clica('tr', 2); clica('at', 1);
    out.scripts = document.querySelectorAll('.sc-bloco').length;
    mbFecharPainel();
    out.fx = JSON.parse(JSON.stringify(MB.mundo.fx));
    // explorer
    document.getElementById('mb-explorer').click(); out.exItens = document.querySelectorAll('#mb-painel-c .ex-it').length; mbFecharPainel();
    return out;
  });
  await pg.waitForTimeout(400); await pg.screenshot({ path: S + '/studio2.png' });
  await pg.evaluate(() => { MB.sel = MB.formas[0]; stAbrirProps(MB.formas[0], true); }); await pg.waitForTimeout(300); await pg.screenshot({ path: S + '/studio3.png' });
  await pg.evaluate(() => mbFecharPainel());
  // jogar: o elevador sobe e o trampolim joga para cima
  const r2 = await pg.evaluate(async () => {
    const el = MB.formas[0], tr = MB.formas[1]; const y0 = el.p[1];
    mbMudarModo('jogar'); const on = SCR.on, n = SCR.l.length;
    await new Promise(r => setTimeout(r, 1800)); const ySub = el.p[1];
    MB.eu.x = tr.p[0]; MB.eu.z = tr.p[2]; MB.eu.y = tr.p[1] + .5; MB.eu.vy = 0;
    await new Promise(r => setTimeout(r, 150)); const vy = MB.eu.vy, alto = MB.eu.y;
    mbMudarModo('construir'); return { on, n, y0, ySub, vy, alto, volta: el.p[1], scrOn: SCR.on };
  });
  // caixa de ferramentas e meus modelos
  const r3 = await pg.evaluate(() => {
    MB.cat = 'prontos'; mbPaleta(); const prontos = document.querySelectorAll('#mb-paleta [data-pr]').length, cat = [...document.querySelectorAll('#mb-paleta [data-cat]')].map(b => b.textContent).join('|');
    mbPor(1, 0, -4, 0, 2); mbPor(1, 1, -4, 0, 2); MB.eu.x = 0; MB.eu.z = -4; const nb = MB.blocos.size, nf = MB.formas.length;
    document.querySelector('#mb-paleta [data-mdg]').click(); const mod = modelosDe('Andre').length;
    const p = [12, 0, 12]; stPorModelo(p);
    return { prontos, cat, mod, modelo: MB.modelo, blocosAntes: nb, blocosDepois: MB.blocos.size, formasAntes: nf, formasDepois: MB.formas.length, fxNova: !!(MB.formas[MB.formas.length - 1].x) };
  });
  await pg.waitForTimeout(300); await pg.screenshot({ path: S + '/studio4.png' });
  // sair, publicar e conferir que o fx vai junto e volta limpo
  const r4 = await pg.evaluate(() => {
    const m = MB.mundo; mundoFechar(); const pergunta = MB.perguntaPub === m.id;
    publicarMundo(m); const e = pubDe(m, 'Andre'); const env = mundoPubParaEnviar(e);
    const lim = mbExtrasLimpos({ f: [1, 2], fx: [{ n: 99, mt: 7, at: 1, sc: [[1, 0, [[15, 3], [99, 1], [0, 7]]], [9, 0, []]] }, { sc: [[4, 3, [[7, 2]]]] }] });
    return { pergunta, fxPub: !!(e && e.fx), fxEnv: !!(env && env.fx), lim };
  });
  await pg.evaluate(() => { CC.aba = 'mundos'; ir('criadores'); }); await pg.waitForTimeout(300);
  const r5 = await pg.evaluate(() => (document.querySelector('.cc-lista') || {}).textContent.replace(/\s+/g, ' ').slice(0, 200));
  await pg.screenshot({ path: S + '/studio5.png', fullPage: true });
  console.log(JSON.stringify({ card: !!card, central, r1, r2, r3, r4, r5, errs: errs.slice(0, 6) }, null, 1)); await b.close(); })();
