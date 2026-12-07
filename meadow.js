// The navy meadow from getawa.app's last section, for the last slide: swaying stems with seeds,
// a few seeds drifting off, and stems that bend when the pointer brushes them.
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const P300 = '#B2D4FF', P500 = '#65A0FE', P700 = '#4073CC';
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
function rng(seed){ return () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; }; }

export function meadow(canvas, slide, o = {}){
  const seed = o.seed || 21, step = o.step || 34, rad0 = o.rad || 6.5, drift = o.drift !== false, brushOn = o.brush !== false;
  const range = o.range || (() => [0.22, 0.77]);
  const W = 1600, H = 900, dpr = Math.min(devicePixelRatio || 1, 2);
  canvas.width = W * dpr; canvas.height = H * dpr;
  const ctx = canvas.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const r = rng(seed), stems = [];
  for (let x = 20; x < W; x += step * (0.75 + r() * 0.5)){
    const n = 1 + Math.floor(r() * 3), bad = r() < 0.27 ? 1 + Math.floor(r() * n) : 0, dots = [];
    for (let j = 0; j < bad; j++) dots.push(P700);
    for (let j = 0; j < n - bad; j++) dots.push([P300, P500, '#ffffff'][Math.floor(r() * 3)]);
    const [lo, hi] = range(x / W);
    stems.push({x, len: H * (lo + r() * (hi - lo)), dots, ph: r() * 6.28, sp: 0.6 + r() * 0.6, rad: rad0, bend: 0, bv: 0});
  }
  let floaters = [], t = 0, last = 0, ptr = null;
  const spawn = (x, y, c) => floaters.push({x, y, vx: .2 + Math.random() * .5, vy: -.25 - Math.random() * .35, ph: Math.random() * 6, life: 0, max: 380 + Math.random() * 260, c, r: 3 + Math.random() * 1.5});
  function stem(s){
    const amp = still ? 0 : .045, a = Math.sin(t * s.sp + s.ph) * amp + s.bend, L = s.len;
    const tx = s.x + Math.sin(a) * L, ty = H - Math.cos(a) * L;
    ctx.strokeStyle = 'rgba(178,212,255,.35)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(s.x, H); ctx.quadraticCurveTo(s.x, H - L * .5, tx, ty); ctx.stroke();
    const dx = Math.sin(a), dy = -Math.cos(a), gap = s.rad * 2 + 3;
    s.dots.forEach((c, k) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(tx + dx * (s.rad + k * gap), ty + dy * (s.rad + k * gap), s.rad, 0, 6.283); ctx.fill(); });
    s.top = {x: tx + dx * (s.rad * 2 + (s.dots.length - 1) * gap), y: ty + dy * (s.rad * 2 + (s.dots.length - 1) * gap)};
  }
  function draw(){
    ctx.clearRect(0, 0, W, H);
    stems.forEach(stem);
    floaters.forEach(f => {
      ctx.globalAlpha = Math.max(0, 1 - f.life / f.max); ctx.fillStyle = f.c; ctx.strokeStyle = f.c; ctx.lineWidth = .8;
      ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, 6.283); ctx.fill();
      for (let k = -1; k <= 1; k++){ ctx.beginPath(); ctx.moveTo(f.x, f.y); ctx.lineTo(f.x + k * 4, f.y - 6); ctx.stroke(); }
      ctx.globalAlpha = 1;
    });
  }
  if (!still && brushOn) slide.addEventListener('pointermove', e => {
    const b = canvas.getBoundingClientRect(), x = (e.clientX - b.left) * W / b.width, y = (e.clientY - b.top) * H / b.height, now = performance.now();
    ptr = {x, y, vx: ptr && now - ptr.at < 80 ? x - ptr.x : 0, at: now};
  });
  function brush(now){
    const fresh = ptr && now - ptr.at < 60;
    stems.forEach(s => {
      if (fresh && ptr.vx){
        const h = H - ptr.y;
        if (h > -10 && h < s.len + 24){
          const d = Math.abs(ptr.x - (s.x + Math.sin(s.bend) * Math.max(0, h)));
          if (d < 26) s.bv += clamp(ptr.vx * .0045 * (1 - d / 26) * (.4 + h / s.len), -.08, .08);
        }
      }
      s.bv += -s.bend * .05; s.bv *= .9; s.bend = clamp(s.bend + s.bv, -.5, .5);
    });
  }
  draw();
  if (still) return;
  (function frame(now){
    requestAnimationFrame(frame);
    if (!slide.classList.contains('on')) return;
    t = now / 1000; brush(now);
    if (drift && now - last > 900){ const s = stems[Math.floor(Math.random() * stems.length)]; if (s.top) spawn(s.top.x, s.top.y, s.dots[s.dots.length - 1]); last = now; }
    floaters.forEach(f => { f.life++; f.x += f.vx; f.y += f.vy + Math.sin(f.life / 30 + f.ph) * .3; });
    floaters = floaters.filter(f => f.life < f.max && f.x < W + 20 && f.y > -20);
    draw();
  })(performance.now());
}
