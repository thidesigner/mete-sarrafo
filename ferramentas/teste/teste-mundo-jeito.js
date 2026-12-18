// Criar Mundo "do seu jeito": inimigos e soco, botão e porta, portal, coração, poderes novos e regras QUANDO → ENTÃO.
// Uso: python3 -m http.server 8767 na raiz e node ferramentas/teste/teste-mundo-jeito.js <pasta-para-fotos>
const { chromium } = require('playwright'); const fs = require('fs'); const T = '/home/user/mete-sarrafo/ferramentas/teste/';
(async () => { const S = process.argv[2] || __dirname; const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const ctx = await b.newContext({ viewport: { width: 390, height: 780 }, deviceScaleFactor: 1 });
  await ctx.route('**/peerjs.min.js', r => r.fulfill({ body: fs.readFileSync(T + 'mockpeer.js'), contentType: 'application/javascript' }));
  await ctx.route('**/three.min.js', r => r.fulfill({ body: fs.readFileSync(T + 'vendor/three.min.js'), contentType: 'application/javascript' }));
  await ctx.route(u => u.pathname.endsWith('/avisos.json'), r => r.fulfill({ contentType: 'application/json', body: '{"avisos":[]}' }));
  const errs = []; const pg = await ctx.newPage(); pg.on('pageerror', e => errs.push(e.message)); pg.on('console', m => { if (m.type() === 'error' && !/ERR_TUNNEL|Failed to load/.test(m.text())) errs.push(m.text()); });
  await pg.goto('http://localhost:8767/teste/'); { const ab = await pg.$('#abertura'); if (ab) await ab.click(); }
  await pg.evaluate(() => { const n = 'Andre'; G.perfil = n; G.mundos = {}; render(); ir('mundos'); });
  await pg.waitForTimeout(400); await pg.fill('#mb-nome', 'Luta'); await pg.click('[data-a="mundoNovo"] button'); await pg.waitForTimeout(1500);
  await pg.click('#mb-paleta [data-cat="jogo"]'); await pg.waitForTimeout(200);
  const pecas = await pg.$$eval('#mb-paleta [data-t]', l => l.map(b => b.textContent.trim()));
  await pg.click('#mb-paleta [data-t="' + await pg.evaluate(() => mbIdx('botao')) + '"]'); await pg.waitForTimeout(200);
  const cores = await pg.$$eval('#mb-paleta [data-cj]', l => l.length);
  // monta: largada, 2 inimigos, botão vermelho, parede de portas vermelhas, 2 portais azuis, coração e poder gigante
  await pg.evaluate(() => {
    const I = mbIdx; mbPor(0, 0, 0, I('largada'), 0); mbPor(0, 0, -6, I('inimigo'), 0); mbPor(2, 0, -7, I('inimigo'), 0);
    mbPor(3, 0, 0, I('botao'), 0); for (let x = -2; x <= 2; x++) for (let y = 0; y < 2; y++) mbPor(x, y, 4, I('porta'), 0);
    mbPor(-4, 0, 0, I('portal'), 4); mbPor(-4, 0, 8, I('portal'), 4); mbPor(5, 0, 2, I('coracao'), 0); mbPor(6, 0, -2, I('p_gigante'), 0);
    MB.eu.x = 0; MB.eu.z = 9; MB.yaw = 0; MB.alt = .5;
  });
  await pg.waitForTimeout(600); await pg.screenshot({ path: S + '/jeito-construir.png' });
  // ajustes: lutinha, 3 vidas e uma regra QUANDO derrotar 1 → ENTÃO mostrar mensagem e ganhar pontos
  await pg.click('#mb-ajustes'); await pg.waitForTimeout(300);
  await pg.click('#mb-painel-c [data-mb="modo"][data-v="luta"]'); await pg.click('#mb-painel-c [data-mr="vida"][data-v="3"]');
  await pg.click('#mb-painel-c [data-mr="nova"]'); await pg.click('#mb-painel-c [data-mr="q"][data-v="3"]'); await pg.click('#mb-painel-c [data-mr="qv"][data-v="1"]');
  await pg.click('#mb-painel-c [data-mr="e"][data-v="10"]'); await pg.click('#mb-painel-c [data-mr="ev"][data-v="50"]'); await pg.click('#mb-painel-c [data-mr="add"]');
  await pg.click('#mb-painel-c [data-mr="nova"]'); await pg.click('#mb-painel-c [data-mr="q"][data-v="0"]'); await pg.click('#mb-painel-c [data-mr="e"][data-v="9"]'); await pg.click('#mb-painel-c [data-mr="ev"][data-v="11"]'); await pg.click('#mb-painel-c [data-mr="add"]');
  await pg.waitForTimeout(300); await pg.screenshot({ path: S + '/jeito-regras.png' });
  const regras = await pg.evaluate(() => MB.mundo.regras);
  await pg.click('#mb-fechar');
  await pg.evaluate(() => mbMudarModo('jogar')); await pg.waitForTimeout(400);
  const ini = await pg.evaluate(() => ({ inims: MB.inims.length, soco: !$('mb-soco').hidden, vidas: MB.jogo.vidas, toast: $('toast').textContent }));
  // botão abre a porta
  const porta = await pg.evaluate(async () => { const eu = MB.eu; const solida = () => !!mbSolido(0, .5, 4); const antes = solida(); eu.x = 3; eu.z = 0; eu.y = 0; await new Promise(r => setTimeout(r, 300)); return { antes, depois: solida(), aberta: MB.jogo.abertas[0] }; });
  // portal leva para o outro
  const portal = await pg.evaluate(async () => { const eu = MB.eu; eu.x = -4; eu.z = 0; eu.y = 0; await new Promise(r => setTimeout(r, 300)); return [eu.x, eu.z]; });
  // inimigo chega e machuca; soco derrota
  const luta = await pg.evaluate(async () => { const eu = MB.eu; eu.x = 0; eu.z = -3; eu.y = 0; MB.jogo.inv = 0; await new Promise(r => setTimeout(r, 1500)); const vidas = MB.jogo.vidas;
    MB.jogo.inv = 5; for (let k = 0; k < 12; k++) { const e = MB.inims.find(x => x.vivo); if (!e) break; eu.x = e.x; eu.z = e.z + 1; eu.r = 0; MB.jogo.socoCd = 0; mbSoco(); await new Promise(r => setTimeout(r, 120)); }
    await new Promise(r => setTimeout(r, 400)); return { vidas, derrot: MB.jogo.derrot, pts: MB.jogo.pts, fim: MB.jogo.fim }; });
  await pg.waitForTimeout(400); await pg.screenshot({ path: S + '/jeito-fim.png' });
  // gigante, pulo duplo e regra que aparece inimigos; mundo vai para um amigo com as regras
  const extra = await pg.evaluate(async () => { mbMudarModo('jogar'); await new Promise(r => setTimeout(r, 100)); mbDarPoder('gigante'); await new Promise(r => setTimeout(r, 600)); const esc = MB.eu.m.g.scale.x;
    mbRegraFazer(6, 3); const n = MB.inims.length; const lm = limparMundo(JSON.parse(JSON.stringify(MB.mundo)), { nome: 'X', codigo: '' }); const ruim = limparMundo({ b: [], regras: [[99, 0, 0, 0], [0, 0, 9, 500]], vida: 7 }, null);
    return { esc, n, regras: lm.regras, vida: lm.vida, ruim: [ruim.regras, ruim.vida] }; });
  await pg.waitForTimeout(500); await pg.screenshot({ path: S + '/jeito-gigante.png' });
  console.log(JSON.stringify({ pecas, cores, regras, ini, porta, portal, luta, extra, errs: errs.slice(0, 6) })); await b.close(); })();
