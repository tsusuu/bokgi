// 용어 카드: 올리거나 누르면 그 카드만 장면을 돌리고, 노란 점이 있는 카드는 끌어 볼 수 있다
import { PLAYS, TRY } from './words.js';
import { W, H, ground, scene, stops } from './scene.js';

const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches, clamp = (v, a, b) => Math.max(a, Math.min(b, v)); let live = null, seen = null;
export const halt = () => { live?.(); live = null; };
const watch = () => { if (seen) return seen; document.addEventListener('visibilitychange', () => { if (document.hidden) halt(); }); return seen = new IntersectionObserver((l) => { for (const e of l) if (!e.isIntersecting) { seen.unobserve(e.target); if (e.target.classList.contains('live')) halt(); } }); };

export function wordCard([name, mean, pic], { h, svg, draw }) {
  const still = draw(pic), stage = h('.stage', {}, still), card = h('figure', { tabindex: 0 }, stage, h('figcaption', {}, h('b', {}, name), h('small', {}, mean))); let film = null;
  const play = () => {
    if (calm() || card.classList.contains('live') || card.classList.contains('held')) return; halt(); film ??= scene(svg, PLAYS[name]); stage.append(film.el); film.play(); card.classList.add('live'); watch().observe(card);
    live = () => { film.stop(); film.el.remove(); card.classList.remove('live'); };
  };
  const stop = () => { if (card.classList.contains('live')) halt(); };
  card.onpointerenter = (e) => { if (e.pointerType === 'mouse') play(); }; card.onpointerleave = (e) => { if (e.pointerType === 'mouse') { stop(); card.classList.remove('held'); } };
  card.onclick = (e) => { if (e.pointerType === 'mouse' || card.classList.contains('held')) return; if (card.classList.contains('live')) halt(); else play(); }; // 휴대폰은 누를 때마다
  card.onfocus = () => { if (card.matches(':focus-visible')) play(); }; card.onblur = stop;
  if (TRY[name]) stage.append(trial(name, pic, { h, svg, still, card }));
  return card;
}
// 끌어 보는 점. 그림 위에 얹고, 처음 잡을 때부터 총알이 닿는지, 원 밖인지 보인다
function trial(name, pic, { h, svg, still, card }) {
  const { foe, walls, ring, slope } = TRY[name], i = pic.findIndex((q) => q[0] === 'me'), dot = still.children[i], [, x0, y0] = pic[i]; let at = [x0, y0];
  const grip = h('button.grip', { 'aria-label': `${name}: 나, 방향키로 옮기기` }), line = svg('path', { class: 'line' }), hp = svg('rect', { width: 18, height: 3, class: 'life' }), bar = svg('g', { class: 'bar' }, svg('rect', { width: 18, height: 3, class: 'track' }), hp); let ebb = null;
  const put = () => {
    const [x, y] = at, k = `translate(${x.toFixed(1)} ${y.toFixed(1)})`; dot.setAttribute('transform', k); grip.style.left = `${x / W * 100}%`; grip.style.top = `${y / H * 100}%`; if (!card.classList.contains('held')) return;
    if (foe) { const wall = stops(foe, at, walls, slope), to = wall ?? at; line.setAttribute('d', `M${foe}L${to.map((v) => v.toFixed(1))}`); card.classList.toggle('hurt', !wall); }
    if (ring) { const out = Math.hypot(x - ring[0], y - ring[1]) > ring[2]; card.classList.toggle('hurt', out); if (ring[3]) { bar.setAttribute('transform', `translate(${x - 9} ${y - 12})`); ebb ??= hp.animate([{ transform: 'scaleX(1)' }, { transform: 'scaleX(.05)' }], { duration: 4000, fill: 'both' }); if (out && !document.hidden) ebb.play(); else ebb.pause(); } else card.classList.toggle('safe', !out); }
  };
  const hold = () => { if (card.classList.contains('held')) return; halt(); card.classList.add('held'); still.append(line, bar); put(); }, move = (x, y) => { x = clamp(x, 5, W - 5); at = slope ? [x, ground(x) - 5] : [x, clamp(y, 5, H - 5)]; put(); };
  const back = () => { ebb?.cancel(); ebb = null; line.remove(); bar.remove(); card.classList.remove('held', 'hurt', 'safe'); at = [x0, y0]; put(); };
  grip.onpointerdown = (e) => { e.preventDefault(); e.stopPropagation(); grip.setPointerCapture(e.pointerId); hold(); };
  grip.onpointermove = (e) => { if (!grip.hasPointerCapture(e.pointerId)) return; const r = still.getBoundingClientRect(); move((e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * H); };
  grip.onclick = (e) => e.stopPropagation(); grip.onkeydown = (e) => { const d = { ArrowLeft: [-3, 0], ArrowRight: [3, 0], ArrowUp: [0, -3], ArrowDown: [0, 3] }[e.key]; if (!d) return; e.preventDefault(); hold(); move(at[0] + d[0], at[1] + d[1]); };
  card.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse' && card.classList.contains('live') === false) back(); }); grip.onblur = back; put(); return grip;
}
