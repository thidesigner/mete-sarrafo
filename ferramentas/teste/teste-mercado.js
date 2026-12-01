// Mercado de Trocas: cada um pega a sua barraca no deque do Porto, ela mostra o nome e os peixes à venda; o outro chega na barraca, compra e doa.
// Uso: na raiz do repositório, rode `python3 -m http.server 8767` e depois `node ferramentas/teste/teste-mercado.js <pasta-para-fotos>`.
const { chromium } = require('playwright'); const fs = require('fs'); const T = '/home/user/mete-sarrafo/ferramentas/teste/';
(async () => { const S = process.argv[2]; const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const ctx = await b.newContext({ viewport: { width: 390, height: 780 }, deviceScaleFactor: 1 });
  await ctx.route('**/peerjs.min.js', r => r.fulfill({ body: fs.readFileSync(T + 'mockpeer.js'), contentType: 'application/javascript' }));
  await ctx.route('**/three.min.js', r => r.fulfill({ body: fs.readFileSync(T + 'vendor/three.min.js'), contentType: 'application/javascript' }));
  await ctx.route(u => u.pathname.endsWith('/avisos.json'), r => r.fulfill({ contentType: 'application/json', body: '{"avisos":[]}' }));
  const errs = [], abrir = async (nome, banco, skin, ex) => { const pg = await ctx.newPage(); pg.on('pageerror', e => errs.push(nome + ': ' + e.message));
    await pg.goto('http://localhost:8767/teste/'); { const ab = await pg.$('#abertura'); if (ab) await ab.click(); }
    await pg.evaluate(([n, bb, sk, ex]) => { G.perfil = n; G.banco[n] = bb; G.inv = G.inv || {}; G.inv[n] = G.inv[n] || { vidas: 0 }; if (sk) { G.inv[n].skins = [sk]; G.inv[n].skin = sk; } if (ex) G.evRank = { sem: semanaEvento().id, j: ex }; G.historias = { vistas: historiasAgora().map(h => h.id) }; salvar(); ir("lobby"); }, [nome, banco, skin, ex]); await pg.waitForTimeout(300); return pg; };
  const a = await abrir("Andre", 900, "sol"); await a.evaluate(() => { window.PESCA_CHEFE_TESTE = "nenhum"; window.EVENTO_TESTE = "nenhum"; window.PRACA_HORA_TESTE = 12; }); await a.click('[data-a="pescaria"]'); await a.waitForTimeout(1800);
  const m = await abrir("Maria", 400, "lua"); await m.evaluate(() => { window.PESCA_CHEFE_TESTE = "nenhum"; window.EVENTO_TESTE = "nenhum"; window.PRACA_HORA_TESTE = 12; }); await m.click('[data-a="pescaria"]'); await m.waitForTimeout(2200);
  const r = {}, botao = pg => pg.evaluate(() => $("pr-acao").hidden ? null : $("pr-acao").textContent);
  const naFrente = (pg, i) => pg.evaluate(i => { const b = BANCAS[i], e = PRACA.eu; e.x = b.x; e.z = b.z + (b.rot ? -1.8 : 1.8); e.y = .2; e.vy = 0; PRACA.yaw = b.rot ? Math.PI : 0; PRACA.alt = .3; }, i);
  r.chao = await a.evaluate(() => ({ livre: pracaLivre(-92, -54), agua: naAgua(-92, -54), nado: regiaoNado(-92, -54), altura: alturaChaoPraca(-92, -54, 0) }));
  await naFrente(a, 0); await a.waitForTimeout(600); r.livreA = await botao(a);
  r.pegou = await a.evaluate(() => { acoes.pegarBanca({ dataset: { i: "0" } }); fecharPainelPraca(); mochilaDe("Andre").push({ k: "atum", tam: 150, esp: null, v: 30 }, { k: "palhaco", tam: 10, esp: null, v: 5 }, { k: "tubarao", tam: 250, esp: null, v: 80 });
    acoes.feiraVender({ dataset: { i: String(mochilaDe("Andre").length - 3), m: "2" } }); acoes.feiraVender({ dataset: { i: String(mochilaDe("Andre").length - 1), m: "1" } }); return { minha: FE.minha, ofertas: minhasOfertas().length }; });
  await a.waitForTimeout(800); r.minhaA = await botao(a);
  await naFrente(m, 0); await m.waitForTimeout(1800); r.mariaBotao = await botao(m); await m.screenshot({ path: S + '/me-barraca-andre.png' });
  await m.evaluate(() => { const e = PRACA.eu; e.x = -95; e.z = -54; PRACA.yaw = Math.PI / 2; PRACA.alt = .5; }); await m.waitForTimeout(900); await m.screenshot({ path: S + '/me-mercado.png' });
  r.mariaPegaMesma = await m.evaluate(() => { acoes.pegarBanca({ dataset: { i: "0" } }); return FE.minha; });
  await naFrente(m, 0); await m.waitForTimeout(500); await m.click('#pr-acao', { force: true }); await m.waitForTimeout(400); await m.screenshot({ path: S + '/me-painel.png' });
  r.ofertasVistas = await m.$$eval('#pr-painel [data-a="feiraComprar"]', l => l.length);
  await m.click('#pr-painel [data-a="feiraComprar"]'); await m.waitForTimeout(1500);
  r.compra = { maria: await m.evaluate(() => ({ moedas: G.banco.Maria, peixes: mochilaDe("Maria").map(x => x.k) })), andre: await a.evaluate(() => ({ moedas: G.banco.Andre, ofertas: minhasOfertas().length })) };
  r.doa = await m.evaluate(async () => { acoes.feiraDoarMoedas({ dataset: { v: "10" } }); await new Promise(r => setTimeout(r, 900)); return G.banco.Maria; }); await a.waitForTimeout(400); r.andreMoedas = await a.evaluate(() => G.banco.Andre);
  r.errs = errs; console.log(JSON.stringify(r, null, 1)); await b.close(); })();
