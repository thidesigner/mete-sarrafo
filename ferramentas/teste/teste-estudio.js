// Estúdio: pintar roupa, mandar para o ADM aprovar, aprovar, comprar (moedas vão para quem criou), recusar, acessório de peças.
// Três celulares com conexão imitada: Andre (cria), Pai (ADM) e Leo (compra).
// Uso: python3 -m http.server 8767 na raiz e node ferramentas/teste/teste-estudio.js <pasta-para-fotos>
const { chromium } = require('playwright'); const fs = require('fs'); const T = '/home/user/mete-sarrafo/ferramentas/teste/';
(async () => {
  const S = process.argv[2] || __dirname; const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const ctx = await b.newContext({ viewport: { width: 390, height: 820 }, deviceScaleFactor: 1 });
  let roupasJSON = '{"roupas":[]}';
  await ctx.route('**/peerjs.min.js', r => r.fulfill({ body: fs.readFileSync(T + 'mockpeer.js'), contentType: 'application/javascript' }));
  await ctx.route('**/three.min.js', r => r.fulfill({ body: fs.readFileSync(T + 'vendor/three.min.js'), contentType: 'application/javascript' }));
  await ctx.route(u => u.pathname.endsWith('/avisos.json'), r => r.fulfill({ contentType: 'application/json', body: '{"avisos":[]}' }));
  await ctx.route(u => u.pathname.endsWith('/roupas.json'), r => r.fulfill({ contentType: 'application/json', body: roupasJSON }));
  const errs = [];
  const abre = async (pref, nome, banco) => {
    const pg = await ctx.newPage(); pg.on('pageerror', e => errs.push(pref + e.message)); pg.on('console', m => { if (m.type() === 'error' && !/ERR_TUNNEL|Failed to load resource/.test(m.text())) errs.push(pref + m.text()); });
    pg.on('dialog', d => d.accept());
    await pg.addInitScript(p => { for (const m of ['getItem', 'setItem', 'removeItem']) { const o = Storage.prototype[m]; Storage.prototype[m] = function (k, ...r) { return o.call(this, p + k, ...r); }; } }, pref);
    await pg.goto('http://localhost:8767/teste/'); { const ab = await pg.$('#abertura'); if (ab) await ab.click(); }
    await pg.evaluate(([n, bc]) => { G.perfil = n; G.banco[n] = bc; G.inv = G.inv || {}; G.inv[n] = { vidas: 0 }; salvar(); render(); }, [nome, banco]); await pg.waitForTimeout(500);
    return pg;
  };
  const P = await abre('P:', 'Pai', 0), A = await abre('A:', 'Andre', 500), L = await abre('L:', 'Leo', 100);
  await P.evaluate(() => { ajustesAbertos = true; ADM.aba = 'roupas'; ir('adm'); }); await P.waitForTimeout(800);
  // Andre pinta uma roupa
  await A.click('.lb-estudio'); await A.waitForTimeout(700); await A.screenshot({ path: S + '/es-estudio.png' });
  await A.click('[data-a="esNovaRoupa"]'); await A.waitForTimeout(800);
  await A.click('[data-a="rpCor"][data-i="18"]'); await A.click('[data-a="rpFerr"][data-k="balde"]');
  await (await A.$('#rp-grade')).click({ position: { x: 5, y: 5 } });   // pinta a frente toda de azul
  await A.click('[data-a="rpCor"][data-i="10"]'); await A.click('[data-a="rpFerr"][data-k="pincel"]');
  const g2 = await A.$('#rp-grade'), b2 = await g2.boundingBox(), cel = b2.width / 16;
  for (let y = 4; y < 14; y++) await g2.click({ position: { x: 7.5 * cel, y: (y + .5) * cel } });   // listra amarela
  for (let x = 4; x < 12; x++) await g2.click({ position: { x: (x + .5) * cel, y: 8.5 * cel } });
  await A.click('[data-a="rpParte"][data-k="pf"]'); await A.waitForTimeout(200); await A.click('[data-a="rpCor"][data-i="4"]'); await A.click('[data-a="rpFerr"][data-k="balde"]');
  await (await A.$('#rp-grade')).click({ position: { x: 5, y: 5 } });
  await A.click('[data-a="rpParte"][data-k="m"]'); await A.waitForTimeout(200); await A.click('[data-a="rpCor"][data-i="18"]');
  await (await A.$('#rp-grade')).click({ position: { x: 5, y: 5 } });
  await A.click('[data-a="rpParte"][data-k="f"]'); await A.waitForTimeout(900); await A.evaluate(() => scrollTo(0, 0)); await A.screenshot({ path: S + '/es-pintar.png' });
  await A.fill('#rp-nome', 'Super Azul'); await A.click('[data-a="esPreco"][data-v="25"]'); await A.fill('#rp-nome', 'Super Azul');
  await A.click('[data-a="esGuardar"][data-usar="1"]'); await A.waitForTimeout(900); await A.screenshot({ path: S + '/es-minhas.png' });
  const r1 = await A.evaluate(() => ({ n: criacoes()[0].n, cor: (criacoes()[0].px.match(/[0-9a-v]/g) || []).length, uso: G.inv.Andre.roupaUso === criacoes()[0].id, rpInfo: meuInfoPraca().rp }));
  // manda para o ADM
  await A.click('[data-a="esMandarPai"]'); await A.waitForTimeout(400); await A.evaluate(() => rpEntregarFila()); await A.waitForTimeout(1500);
  const fila = await P.evaluate(() => roupasFila().map(r => r.n)), estA = await A.evaluate(() => criacoes()[0].est);
  await P.evaluate(() => render()); await P.waitForTimeout(800); await P.screenshot({ path: S + '/es-adm.png', fullPage: true });
  // o ADM aprova (sem chave: monta o arquivo); o site passa a ter a roupa
  await P.click('[data-a="admRoupaSim"]'); await P.waitForTimeout(500);
  roupasJSON = await P.evaluate(() => ADM.rpJSON);
  await A.evaluate(() => buscarRoupas()); await L.evaluate(() => buscarRoupas()); await A.waitForTimeout(500);
  const estA2 = await A.evaluate(() => criacoes()[0].est);
  // Leo compra
  await L.click('.lb-estudio'); await L.waitForTimeout(400); await L.click('[data-a="esAba"][data-k="loja"]'); await L.waitForTimeout(900); await L.screenshot({ path: S + '/es-loja.png' });
  await L.click('[data-a="esComprar"]'); await L.waitForTimeout(400);
  const leo = await L.evaluate(() => ({ banco: G.banco.Leo, uso: G.inv.Leo.roupaUso, pend: (G.vendasPend || []).length, info: meuInfoPraca().rp }));
  await L.evaluate(() => rpEntregarVendas()); await L.waitForTimeout(1500);
  const andreBanco = await A.evaluate(() => G.banco.Andre), leoPend = await L.evaluate(() => (G.vendasPend || []).length);
  await L.evaluate(() => rpEntregarVendas()); await L.waitForTimeout(800); const andreBanco2 = await A.evaluate(() => G.banco.Andre);   // não conta duas vezes
  // a roupa passa na Praça só se estiver aprovada
  const praca = await L.evaluate(() => [prInfoLimpa({ nome: 'X', rp: criacoes().length ? 'x' : ROUPAS_SITE.lista[0].id }).rp, prInfoLimpa({ nome: 'X', rp: 'rnaoaprovada1' }).rp]);
  // segunda roupa: o ADM recusa
  await A.evaluate(() => { acoes.esNovaRoupa(); RP.edit.px = RP.edit.px.replace(/^\.{10}/, '6666666666'); RP.edit.n = 'Feia'; guardarCriacao(RP.edit); RP.edit = null; ir('estudio'); });
  await A.evaluate(() => { const c = criacoes()[0]; c.est = 'fila'; salvar(); return rpEntregarFila(); }); await A.waitForTimeout(1500);
  await P.evaluate(() => render()); await P.waitForTimeout(300); await P.click('[data-a="admRoupaNao"]'); await P.waitForTimeout(300);
  await P.evaluate(() => rpEntregarAvisos()); await P.waitForTimeout(1500);
  const recusa = await A.evaluate(() => criacoes().find(c => c.n === 'Feia').est);
  // acessório de peças: monta, publica e chega no Leo
  await A.evaluate(() => ir('estudio')); await A.waitForTimeout(300); await A.click('[data-a="esNovoAcess"]'); await A.waitForTimeout(700);
  await A.click('[data-a="acForma"][data-v="3"]'); await A.click('[data-a="acTam"][data-v="6,1"]'); await A.click('[data-a="acTam"][data-v="6,1"]'); await A.click('[data-a="acMover"][data-v="3,1"]');
  await A.click('[data-a="acMais"]'); await A.click('[data-a="acCor"][data-i="10"]'); await A.click('[data-a="acMover"][data-v="3,1"]'); await A.click('[data-a="acMover"][data-v="3,1"]');
  await A.click('[data-a="acNome"][data-v="2"]'); await A.waitForTimeout(900); await A.screenshot({ path: S + '/es-acess.png' });
  await A.click('[data-a="esGuardar"][data-usar="1"]'); await A.waitForTimeout(500);
  await A.click('[data-a="esPublicar"]'); await A.waitForTimeout(300);
  const acRede = await A.evaluate(() => acessPorIdPub(acessPubIndice()[0][0]));
  const chegou = await L.evaluate(a => { acRecebe({ t: 'acw', a }, () => {}); return acessCat().map(x => AC_NOMES[x.n]); }, acRede);
  const falso = await L.evaluate(() => acValido({ id: 'axxxxxxx', n: 0, a: 'x', o: 0, p: [[9, 0, 0, 0, 0, 1, 1, 1, 0, 0]], pr: 10, lj: 'abcdefgh' }));
  await A.evaluate(() => ir('lobby')); await A.waitForTimeout(1200); await A.screenshot({ path: S + '/es-lobby.png' });
  await L.evaluate(() => ir('lobby')); await L.waitForTimeout(1200); await L.screenshot({ path: S + '/es-lobby-leo.png' });
  console.log(JSON.stringify({ r1, fila, estA, estA2, leo, andreBanco, leoPend, andreBanco2, praca, recusa, chegou, falso, errs: errs.slice(0, 8) }, null, 1));
  await b.close();
})();
