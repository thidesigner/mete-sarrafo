// Desenha o ícone do Mega Mundo (planeta de blocos com o bonequinho). Uso: node ferramentas/icone.js icone
const { chromium } = require('playwright'); const fs = require('fs');
const OUT = process.argv[2];
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  await p.setContent('<canvas id="c"></canvas>');
  const fazer = async (N, cheio) => p.evaluate(([N, cheio]) => {
    const cv = document.getElementById('c'); cv.width = cv.height = N; const c = cv.getContext('2d'); const u = N / 512;
    c.clearRect(0, 0, N, N); c.save();
    if (!cheio) { const r = 112 * u; c.beginPath(); c.roundRect(0, 0, N, N, r); c.clip(); }
    // fundo: céu roxo e azul com estrelas
    let g = c.createLinearGradient(0, 0, 0, N); g.addColorStop(0, '#3b1d8f'); g.addColorStop(.55, '#1d4fc4'); g.addColorStop(1, '#0f2a6b');
    c.fillStyle = g; c.fillRect(0, 0, N, N);
    const est = [[70, 80, 5], [430, 70, 6], [455, 200, 4], [60, 230, 4], [380, 130, 3], [120, 150, 3], [250, 60, 4]];
    for (const [x, y, r] of est) { c.fillStyle = '#fff8c4'; c.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, rr = i % 2 ? r * .4 : r * 1.6; c.lineTo((x + Math.cos(a) * rr) * u, (y + Math.sin(a) * rr) * u); } c.fill(); }
    if (cheio) { c.translate(N * .11, N * .12); c.scale(.78, .78); }
    const cx = 256 * u, cy = 318 * u, R = 150 * u;
    // anel de trás
    c.lineWidth = 22 * u; c.strokeStyle = '#ffc93c';
    c.beginPath(); c.ellipse(cx, cy, R * 1.55, R * .42, -.25, Math.PI, 2 * Math.PI); c.stroke();
    // planeta
    g = c.createRadialGradient(cx - R * .4, cy - R * .45, R * .1, cx, cy, R); g.addColorStop(0, '#6fe3ff'); g.addColorStop(.7, '#1ea2e6'); g.addColorStop(1, '#0c5fa8');
    c.fillStyle = g; c.beginPath(); c.arc(cx, cy, R, 0, 7); c.fill();
    // continentes de blocos
    c.save(); c.beginPath(); c.arc(cx, cy, R, 0, 7); c.clip();
    const bl = 34 * u; const terra = [[-4,-2],[-3,-2],[-3,-1],[-2,-1],[-4,-1],[-3,0],[1,-3],[2,-3],[2,-2],[1,-2],[3,-2],[0,1],[1,1],[1,2],[2,1],[-2,2],[-1,2],[-1,3],[3,0]];
    for (const [i, j] of terra) { c.fillStyle = (i + j) % 2 ? '#3fcf5a' : '#58e06e'; c.fillRect(cx + i * bl, cy + j * bl, bl, bl); c.fillStyle = 'rgba(0,0,0,.12)'; c.fillRect(cx + i * bl, cy + j * bl + bl * .8, bl, bl * .2); }
    c.fillStyle = 'rgba(255,255,255,.18)'; c.beginPath(); c.ellipse(cx - R * .38, cy - R * .5, R * .35, R * .18, -.5, 0, 7); c.fill();
    c.restore();
    c.lineWidth = 8 * u; c.strokeStyle = '#0b1b33'; c.beginPath(); c.arc(cx, cy, R, 0, 7); c.stroke();
    // anel da frente
    c.lineWidth = 22 * u; c.strokeStyle = '#ffc93c'; c.beginPath(); c.ellipse(cx, cy, R * 1.55, R * .42, -.25, 0, Math.PI); c.stroke();
    c.lineWidth = 6 * u; c.strokeStyle = '#fff3b0'; c.beginPath(); c.ellipse(cx, cy - 4 * u, R * 1.55, R * .42, -.25, .2, Math.PI - .2); c.stroke();
    // bonequinho de blocos em cima do planeta
    const hx = 256 * u, hy = 120 * u, H = 92 * u;
    c.fillStyle = '#2b7bff'; c.strokeStyle = '#0b1b33'; c.lineWidth = 7 * u;
    c.beginPath(); c.roundRect(hx - H * .42, hy + H * .45, H * .84, H * .55, 10 * u); c.fill(); c.stroke();   // corpo
    c.fillStyle = '#ffd23f'; c.beginPath(); c.roundRect(hx - H / 2, hy - H / 2, H, H, 18 * u); c.fill(); c.stroke();   // cabeça
    c.fillStyle = '#0b1b33'; c.beginPath(); c.roundRect(hx - H * .26, hy - H * .14, H * .13, H * .2, 4 * u); c.fill(); c.beginPath(); c.roundRect(hx + H * .13, hy - H * .14, H * .13, H * .2, 4 * u); c.fill();
    c.lineWidth = 7 * u; c.lineCap = 'round'; c.beginPath(); c.arc(hx, hy + H * .08, H * .22, .3, Math.PI - .3); c.stroke();
    c.fillStyle = '#ff8fa3'; c.globalAlpha = .7; c.beginPath(); c.arc(hx - H * .32, hy + H * .14, H * .07, 0, 7); c.fill(); c.beginPath(); c.arc(hx + H * .32, hy + H * .14, H * .07, 0, 7); c.fill(); c.globalAlpha = 1;
    c.restore();
    return cv.toDataURL('image/png').split(',')[1];
  }, [N, cheio]);
  const salvar = async (nome, N, cheio) => fs.writeFileSync(OUT + '/' + nome, Buffer.from(await fazer(N, cheio), 'base64'));
  await salvar('icone-512.png', 512, false); await salvar('icone-192.png', 192, false); await salvar('icone-32.png', 32, false);
  await salvar('icone-maskable-512.png', 512, true); await salvar('icone-180.png', 180, true);
  await b.close();
})();
