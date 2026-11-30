// Troca de peixes com amigos: Andre oferece um peixe, Leo escolhe outro para dar, Andre confirma. Depois uma troca recusada.
// Uso: na raiz do repositório, rode `python3 -m http.server 8765` e depois `node ferramentas/teste/teste-troca.js <pasta-para-fotos>`.
const { chromium } = require('playwright'); const fs = require('fs'); const T = '/home/user/mete-sarrafo/ferramentas/teste/';
(async () => { const S = process.argv[2] || __dirname;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader'] }); const ctx = await b.newContext({ viewport: { width: 400, height: 860 } });
  await ctx.route(u => u.pathname.endsWith('/avisos.json'), r => r.fulfill({ contentType: 'application/json', body: '{"avisos":[]}' }));
  await ctx.route('**/peerjs.min.js', r => r.fulfill({ body: fs.readFileSync(T + 'mockpeer.js'), contentType: 'application/javascript' }));
  await ctx.route('**/three.min.js', r => r.fulfill({ body: fs.readFileSync(T + 'vendor/three.min.js'), contentType: 'application/javascript' }));
  await ctx.route('https://cdnjs.cloudflare.com/**', r => r.fulfill({ body: '', contentType: 'application/javascript' }));
  const errs = [];
  const abre = async (pref, nome, peixes) => { const pg = await ctx.newPage(); pg.on('pageerror', e => errs.push(pref + e.message));
    await pg.addInitScript(p => { for (const m of ['getItem', 'setItem', 'removeItem']) { const o = Storage.prototype[m]; Storage.prototype[m] = function (k, ...r) { return o.call(this, p + k, ...r); }; } }, pref);
    await pg.goto('http://localhost:8765/teste/'); { const ab = await pg.$('#abertura'); if (ab) await ab.click(); }
    await pg.evaluate(([n, ks]) => { G.perfil = n; G.mochila = { [n]: ks.map(k => ({ k, tam: 40, esp: null, v: 10 })) }; salvar(); render(); }, [nome, peixes]); await pg.waitForTimeout(600); return pg; };
  const A = await abre('A:', 'Andre', ["tainha", "robalo"]), B = await abre('B:', 'Leo', ["piranha", "bagre"]);
  const codA = await A.evaluate(() => meuCodigoAmigo());
  await B.click('[data-a="amigos"]'); await B.fill('#am-cod', codA); await B.click('#am-cod + button'); await B.waitForTimeout(900);
  await A.click('[data-a="amigos"]'); await A.waitForTimeout(300); await A.click('[data-a="aceitarAmigo"]'); await A.waitForTimeout(900);
  await A.click('[data-a="atualizarAmigos"]'); await A.waitForTimeout(900); await A.click('[data-a="abrirConversa"]'); await A.waitForTimeout(300);
  const r = {}; r.botao = await A.evaluate(() => !!document.querySelector('[data-a="abrirTroca"]'));
  await A.click('[data-a="abrirTroca"]'); await A.waitForTimeout(300); await A.screenshot({ path: S + '/tr-escolher.png' });
  await A.click('[data-a="trocaOferecer"][data-i="1"]'); await A.waitForTimeout(1200);   // oferece o robalo
  r.aReservou = await A.evaluate(() => mochilaDe("Andre").map(x => x.k));
  r.bRecebeu = await B.evaluate(() => Object.values(G.trocas || {}).map(t => t.estado + ":" + t.dele.k));
  await B.evaluate(() => { const t = Object.values(G.trocas)[0]; AMG.trocaCom = t.com; AMG.trocaId = t.id; ir("troca"); }); await B.waitForTimeout(300); await B.screenshot({ path: S + '/tr-oferta.png' });
  await B.click('[data-a="trocaResponder"][data-i="0"]'); await B.waitForTimeout(1200);   // dá a piranha
  r.aConfirmar = await A.evaluate(() => Object.values(G.trocas).map(t => t.estado + ":" + (t.dele && t.dele.k)));
  await A.evaluate(() => { const t = Object.values(G.trocas)[0]; AMG.trocaId = t.id; ir("troca"); }); await A.waitForTimeout(300); await A.screenshot({ path: S + '/tr-confirmar.png' });
  await A.click('[data-a="trocaAceitar"]'); await A.waitForTimeout(1500);
  r.depois = { A: await A.evaluate(() => mochilaDe("Andre").map(x => x.k)), B: await B.evaluate(() => mochilaDe("Leo").map(x => x.k)) };
  await A.screenshot({ path: S + '/tr-feita.png' });
  // troca recusada: o peixe volta
  await A.evaluate(() => { AMG.trocaId = null; ir("troca"); }); await A.waitForTimeout(300); await A.click('[data-a="trocaOferecer"][data-i="0"]'); await A.waitForTimeout(1200);
  await B.evaluate(() => { const t = Object.values(G.trocas).find(x => x.estado === "escolher"); AMG.trocaCom = t.com; AMG.trocaId = t.id; ir("troca"); }); await B.waitForTimeout(200);
  await B.click('[data-a="trocaRecusar"]'); await B.waitForTimeout(1500);
  r.recusada = await A.evaluate(() => ({ mochila: mochilaDe("Andre").map(x => x.k), estados: Object.values(G.trocas).map(t => t.estado) }));
  // peixe falso não entra
  r.falso = await B.evaluate(() => limparPeixeTroca({ k: "naoexiste", tam: 9 }) === null && limparPeixeTroca({ k: "tainha", tam: 99999, v: 99999 }).v < 100);
  r.errs = errs; console.log(JSON.stringify(r, null, 1)); await b.close(); })();
