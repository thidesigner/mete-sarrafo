// Praça de Trocas: vender (o outro compra e as moedas passam), comprar recusado, doar peixe e moedas, e os peixes novos dos eventos.
// Uso: na raiz do repositório, rode `python3 -m http.server 8767` e depois `node ferramentas/teste/teste-feira.js <pasta-para-fotos>`.
const { chromium } = require('playwright'); const fs = require('fs'); const T = '/home/user/mete-sarrafo/ferramentas/teste/';
(async () => { const S = process.argv[2]; const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const ctx = await b.newContext({ viewport: { width: 390, height: 780 }, deviceScaleFactor: 1 });
  await ctx.route('**/peerjs.min.js', r => r.fulfill({ body: fs.readFileSync(T + 'mockpeer.js'), contentType: 'application/javascript' }));
  await ctx.route('**/three.min.js', r => r.fulfill({ body: fs.readFileSync(T + 'vendor/three.min.js'), contentType: 'application/javascript' }));
  await ctx.route(u => u.pathname.endsWith('/avisos.json'), r => r.fulfill({ contentType: 'application/json', body: '{"avisos":[]}' }));
  const errs = [], abrir = async (nome, banco, skin, ex) => { const pg = await ctx.newPage(); pg.on('pageerror', e => errs.push(nome + ': ' + e.message));
    await pg.goto('http://localhost:8767/teste/'); { const ab = await pg.$('#abertura'); if (ab) await ab.click(); }
    await pg.evaluate(([n, bb, sk, ex]) => { G.perfil = n; G.banco[n] = bb; G.inv = G.inv || {}; G.inv[n] = G.inv[n] || { vidas: 0 }; if (sk) { G.inv[n].skins = [sk]; G.inv[n].skin = sk; } if (ex) G.evRank = { sem: semanaEvento().id, j: ex }; G.historias = { vistas: historiasAgora().map(h => h.id) }; salvar(); ir("lobby"); }, [nome, banco, skin, ex]); await pg.waitForTimeout(300); return pg; };
  const a = await abrir("Andre", 900, "sol"); await a.click('[data-a="praca"]'); await a.waitForTimeout(1500);
  const m = await abrir("Maria", 400, "lua"); await m.click('[data-a="praca"]'); await m.waitForTimeout(2000);
  const r = {};
  // Andre põe um atum à venda por 2x o valor
  r.venda = await a.evaluate(() => { mochilaDe("Andre").push({ k: "atum", tam: 150, esp: null, v: 30 }, { k: "palhaco", tam: 10, esp: null, v: 5 }); FE.aba = "vender"; abrirPainelPraca("🔁 Praça de Trocas", feiraHTML);
    acoes.feiraVender({ dataset: { i: "0", m: "2" } }); return minhasOfertas(); });
  await a.evaluate(() => { const e = PRACA.eu; e.x = FEIRA.x * .82; e.z = FEIRA.z * .82; PRACA.yaw = Math.atan2(-FEIRA.x, -FEIRA.z); PRACA.alt = .25; fecharPainelPraca(); }); await a.waitForTimeout(700);
  r.botaoFeira = await a.evaluate(() => $("pr-acao").hidden ? null : $("pr-acao").textContent); await a.screenshot({ path: S + '/fe-barraca.png' });
  await m.waitForTimeout(1200);
  r.mariaVe = await m.evaluate(() => pessoasNaPraca().map(g => [g.nome, g.of.map(o => o.k + ":" + o.preco)]));
  await m.evaluate(() => { FE.aba = "comprar"; abrirPainelPraca("🔁 Praça de Trocas", feiraHTML); }); await m.waitForTimeout(300); await m.screenshot({ path: S + '/fe-comprar.png' });
  await m.click('[data-a="feiraComprar"]'); await m.waitForTimeout(1500);
  r.depoisCompra = { maria: await m.evaluate(() => ({ moedas: G.banco.Maria, peixes: mochilaDe("Maria").map(x => x.k) })), andre: await a.evaluate(() => ({ moedas: G.banco.Andre, peixes: mochilaDe("Andre").map(x => x.k), ofertas: minhasOfertas().length })) };
  // comprar de novo a mesma oferta (já vendida): volta o dinheiro
  r.recusa = await m.evaluate(async () => { const m0 = G.banco.Maria; acoes.feiraComprar({ dataset: { id: "h", fid: "naoexiste", p: "20" } }); await new Promise(r => setTimeout(r, 1500)); return { antes: m0, depois: G.banco.Maria }; });
  // Maria doa o atum de volta e 50 moedas para o Andre
  r.doacao = await m.evaluate(async () => { FE.para = "h"; const i = mochilaDe("Maria").findIndex(x => x.k === "atum"); acoes.feiraDoarPeixe({ dataset: { i: String(i) } }); acoes.feiraDoarMoedas({ dataset: { v: "50" } }); await new Promise(r => setTimeout(r, 1200)); return { moedas: G.banco.Maria, peixes: mochilaDe("Maria").map(x => x.k) }; });
  await a.waitForTimeout(500); r.andreFinal = await a.evaluate(() => ({ moedas: G.banco.Andre, peixes: mochilaDe("Andre").map(x => x.k) }));
  await m.evaluate(() => { FE.aba = "doar"; FE.para = "h"; abrirPainelPraca("🔁 Praça de Trocas", feiraHTML); }); await m.waitForTimeout(300); await m.screenshot({ path: S + '/fe-doar.png' });
  r.peixesEvento = await a.evaluate(() => { const ev = {}; for (const p of PEIXES) if (p.evento) ev[p.evento] = (ev[p.evento] || 0) + 1; return { ev, semArte: PEIXES.filter(p => !ARTE_PEIXE[p.k] && !ARTE_OUTROS[p.k] && p.k !== "enguia").map(p => p.k) }; });
  r.errs = errs; console.log(JSON.stringify(r, null, 1)); await b.close(); })();
