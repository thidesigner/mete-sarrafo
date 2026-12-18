// Pessoas na Praça: ➕ Amizade (pedido pela rede da Praça, aceitar em Amigos), 🚩 e 🚫 Bloquear com confirmação.
// Uso: python3 -m http.server 8767 na raiz e node ferramentas/teste/teste-pessoas.js <pasta-para-fotos>
const { chromium } = require('playwright'); const fs = require('fs'); const T = '/home/user/mete-sarrafo/ferramentas/teste/';
(async () => {
  const S = process.argv[2] || __dirname; const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const ctx = await b.newContext({ viewport: { width: 390, height: 820 }, deviceScaleFactor: 1 });
  await ctx.route('**/peerjs.min.js', r => r.fulfill({ body: fs.readFileSync(T + 'mockpeer.js'), contentType: 'application/javascript' }));
  await ctx.route('**/three.min.js', r => r.fulfill({ body: fs.readFileSync(T + 'vendor/three.min.js'), contentType: 'application/javascript' }));
  await ctx.route(u => u.pathname.endsWith('/avisos.json'), r => r.fulfill({ contentType: 'application/json', body: '{"avisos":[]}' }));
  const errs = [];
  const abre = async (pref, nome) => {
    const pg = await ctx.newPage(); pg.on('pageerror', e => errs.push(pref + e.message)); pg.on('console', m => { if (m.type() === 'error' && !/ERR_TUNNEL|Failed to load resource/.test(m.text())) errs.push(pref + m.text()); });
    await pg.addInitScript(p => { for (const m of ['getItem', 'setItem', 'removeItem']) { const o = Storage.prototype[m]; Storage.prototype[m] = function (k, ...r) { return o.call(this, p + k, ...r); }; } }, pref);
    await pg.goto('http://localhost:8767/teste/'); { const ab = await pg.$('#abertura'); if (ab) await ab.click(); }
    await pg.evaluate(n => { G.perfil = n; G.banco[n] = 100; G.inv = G.inv || {}; G.inv[n] = { vidas: 0 }; G.historias = { vistas: historiasAgora().map(h => h.id) }; G.tela = 'lobby'; salvar(); render(); }, nome); await pg.waitForTimeout(500);
    return pg;
  };
  const A = await abre('A:', 'Andre'), L = await abre('L:', 'Leo'), M = await abre('M:', 'Mia');
  for (const p of [A, L, M]) { await p.evaluate(() => acoes.praca()); await p.waitForTimeout(1500); }
  await A.waitForTimeout(2000); const r = {};
  await A.click('#pr-gente'); await A.waitForTimeout(500); await A.screenshot({ path: S + '/pessoas-lista.png' });
  r.linhas = await A.$$eval('#pr-painel .ps-pessoa', l => l.map(e => e.querySelector('b').textContent + ':' + [...e.querySelectorAll('button')].map(x => x.textContent.trim()).join('|')));
  await A.click('#pr-painel [data-a="psAmizade"][data-n="Leo"]'); await A.waitForTimeout(1500);
  r.leoPedido = await L.evaluate(() => pedidos().map(p => p.nome + ':' + !!p.pr));
  r.andreEspera = await A.$$eval('#pr-painel .ps-esp', l => l.length);
  await L.evaluate(() => acoes.aceitarAmigo({ dataset: { c: pedidos()[0].codigo } })); await L.waitForTimeout(2500);
  r.amigos = { andre: await A.evaluate(() => amigos().map(a => a.nome)), leo: await L.evaluate(() => amigos().map(a => a.nome)) };
  await A.evaluate(() => atualizarPainelPraca()); await A.waitForTimeout(300);
  r.tag = await A.$$eval('#pr-painel .ps-tag', l => l.map(e => e.textContent));
  // bloquear a Mia: 1º toque pergunta, 2º bloqueia
  await A.click('#pr-painel [data-a="psBloquear"][data-n="Mia"]'); await A.waitForTimeout(300);
  r.pergunta = await A.$eval('#pr-painel [data-a="psBloquear"][data-n="Mia"]', e => e.textContent);
  await A.click('#pr-painel [data-a="psBloquear"][data-n="Mia"]'); await A.waitForTimeout(500);
  r.bloq = await A.evaluate(() => G.bloq.map(b => b.k)); await A.screenshot({ path: S + '/pessoas-bloq.png' });
  // pedido da Mia (bloqueada) é ignorado
  await M.click('#pr-gente'); await M.waitForTimeout(400); await M.click('#pr-painel [data-a="psAmizade"][data-n="Andre"]'); await M.waitForTimeout(1500);
  r.pedidoBloqueado = await A.evaluate(() => pedidos().length);
  // resposta falsa de quem eu não pedi é ignorada
  r.falsa = await A.evaluate(() => { const id = [...PRACA.outros.keys()][0]; feiraRecebe({ t: 'feira', acao: 'amzOk', c: 'ZZZ999', de: id }); return amigos().length; });
  console.log(JSON.stringify(r)); console.log('errs', JSON.stringify(errs)); await b.close();
})();
