import {toQR} from './vendor/toqr.mjs';

// The two links shown as QR codes on the last slide. Paste the TestFlight public link here when it exists.
const LINKS = {
  site: 'https://getawa.app',
  testflight: 'https://testflight.apple.com/join/CNtmHU6g',
};

// QR codes, drawn as SVG
function qrSvg(text){
  const m = toQR(text, 0), n = Math.sqrt(m.length), q = 2;   // ECLevel.M, 2-module quiet zone inside the white tile
  let d = '';
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (m[y * n + x]) d += `M${x + q} ${y + q}h1v1h-1z`;
  return `<svg viewBox="0 0 ${n + q * 2} ${n + q * 2}" shape-rendering="crispEdges" role="img" aria-label="QR code for ${text}"><path d="${d}" fill="#1F4080"/></svg>`;
}
document.querySelectorAll('.qr').forEach(el => {
  const url = LINKS[el.dataset.link];
  if (url) el.innerHTML = qrSvg(url);
  else { el.classList.add('empty'); el.textContent = 'TestFlight link coming soon'; }
});

// Slides: arrows, space, Page Up/Down (presentation clickers), click, swipe. F = full screen.
const slides = [...document.querySelectorAll('.slide')], stage = document.getElementById('stage');
let i = Math.min(slides.length - 1, Math.max(0, (parseInt(location.hash.slice(1)) || 1) - 1));
function show(k){
  const was = slides[i];
  i = Math.max(0, Math.min(slides.length - 1, k));
  // arriving on the demo slide restarts the app from its first screen, with its opening animation
  if (was !== slides[i] && slides[i].classList.contains('s-demo')) document.querySelectorAll('#phone iframe[data-src]').forEach(f => { f.src = 'about:blank'; f.src = f.dataset.src; });
  slides.forEach((s, j) => { s.classList.toggle('on', j === i); s.setAttribute('aria-hidden', j !== i); });
  document.getElementById('phone').classList.toggle('on', slides[i].hasAttribute('data-phone'));
  document.body.classList.toggle('dark', slides[i].classList.contains('s-dark'));
  document.getElementById('progress').style.width = ((i + 1) / slides.length * 100) + '%';
  document.getElementById('count').textContent = `${i + 1} / ${slides.length}`;
  history.replaceState(null, '', '#' + (i + 1));
}
function fit(){ stage.style.setProperty('--k', Math.min(innerWidth / 1600, innerHeight / 900)); }
addEventListener('resize', fit); fit(); show(i);

addEventListener('keydown', e => {
  if (['ArrowRight', 'ArrowDown', 'PageDown', ' ', 'Enter'].includes(e.key)){ e.preventDefault(); show(i + 1); }
  else if (['ArrowLeft', 'ArrowUp', 'PageUp', 'Backspace'].includes(e.key)){ e.preventDefault(); show(i - 1); }
  else if (e.key === 'Home') show(0);
  else if (e.key === 'End') show(slides.length - 1);
  else if (e.key === 'f' || e.key === 'F'){ document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.(); }
});
addEventListener('click', e => { if (slides[i].hasAttribute('data-noclick')) return; show(i + (e.clientX > innerWidth / 3 ? 1 : -1)); });

// The live app: load it straight away so it is ready by the demo. While you tap in the phone, the keys go to the app;
// when the mouse leaves the phone, the deck takes the keys back, so the clicker works again.
document.querySelectorAll('iframe[data-src]').forEach(f => { f.src = f.dataset.src; });
document.querySelectorAll('.phone').forEach(p => p.addEventListener('mouseleave', () => { if (document.activeElement && document.activeElement.tagName === 'IFRAME') document.activeElement.blur(); window.focus(); }));

// "How it's built": lines between the tools, with small coloured dots travelling along them (as in the portfolio)
const loop = document.querySelector('.loop');
function drawLoop(){
  if (!loop) return;
  const slide = loop.closest('.slide'), sr = slide.getBoundingClientRect(), k = sr.width / 1600;
  const at = (id, side) => { const r = document.querySelector(`[data-node="${id}"]`).getBoundingClientRect();
    const x = side === 'left' ? r.left : side === 'right' ? r.right : r.left + r.width / 2, y = side === 'top' ? r.top : side === 'bottom' ? r.bottom : r.top + r.height / 2;
    return {x: (x - sr.left) / k, y: (y - sr.top) / k}; };
  const conns = [['figma','bottom','claude','top','v'],['sheet','bottom','claude','top','v'],['claude','bottom','expo','top','v'],['claude','bottom','supa','top','v'],['expo','bottom','eas','top','v'],['supa','bottom','eas','top','v'],['eas','right','phone','left','h'],['phone','top','claude','right','loop']];
  const PAL = ['#65A0FE','#4073CC','#FF9E7D','#E57E73','#72B172','#B2D4FF'], reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let html = '';
  conns.forEach(([f, fs, t, ts, kind], n) => {
    const a = at(f, fs), b = at(t, ts); let d;
    if (kind === 'loop'){ const q = 90; d = `M${a.x} ${a.y} C${a.x} ${a.y - 40} ${b.x + q * 2} ${b.y} ${b.x} ${b.y}`; }
    else if (kind === 'h'){ const dx = Math.max((b.x - a.x) * .5, 40); d = `M${a.x} ${a.y} C${a.x + dx} ${a.y} ${b.x - dx} ${b.y} ${b.x} ${b.y}`; }
    else { const my = (a.y + b.y) / 2; d = `M${a.x} ${a.y} C${a.x} ${my} ${b.x} ${my} ${b.x} ${b.y}`; }
    html += `<path id="lp${n}" d="${d}"/>`;
    if (reduce) return;
    [PAL[n % 6], PAL[(n + 3) % 6]].forEach((col, j) => { html += `<circle r="5" fill="${col}"><animateMotion dur="${4 + n % 3}s" begin="${-j * 2}s" repeatCount="indefinite"><mpath href="#lp${n}"/></animateMotion></circle>`; });
  });
  loop.innerHTML = html;
}
addEventListener('resize', drawLoop); document.fonts.ready.then(drawLoop);
let x0 = null;
addEventListener('touchstart', e => { x0 = e.touches[0].clientX; }, {passive: true});
addEventListener('touchend', e => { if (x0 === null) return; const dx = e.changedTouches[0].clientX - x0; if (Math.abs(dx) > 40) show(i + (dx < 0 ? 1 : -1)); x0 = null; });
