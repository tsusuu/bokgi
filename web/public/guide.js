// 가이드: 처음 볼 화면과 챙길 것, 용어, 조준선·혈흔, 감도. 탭마다 그리는 함수 하나이고, 화면 조각은 tools.js가 넘겨준다
import { crosshair } from './crosshair.js';
import { feel } from './feel.js';
import { WORDS, find as search } from './words.js';
import { falls, fire, from, scene, shape, still, till, walk } from './scene.js';
import { halt, wordCard } from './wordcard.js';

const FIRST = [['전적 · 복기', '닉네임 검색, 지난 매치 다시보기', (me) => (me ? `#p/${encodeURIComponent(me)}` : '#p')], ['맵 지도', '차 자리, 등산 가능한 곳, 박격포', () => `#tools/${encodeURIComponent('에란겔')}`], ['전체 통계', '무기 티어, 고티어 플레이', () => '#meta']];
// [때, 할 것, 연결된 화면(없으면 null), 장면(scene.js의 조각들), 움직임을 줄인 PC에서 세워 둘 때(0~1)]
const lob = (a, b, x, y) => ['shell', 0, [[0, x + 8, y + 40, 0], [a - .001, x + 8, y + 40, 0], ...Array.from({ length: 11 }, (_, i) => [a + (b - a) * i / 10, x + 8 + 3 * i, y + 40 - 128 * (i / 10) * (1 - i / 10)]), [b + .001, x + 38, y + 40, 0]]];
export const STEPS = [
  ['맵 지도', '차로 오를 산, 피격이 잦은 도시 확인', ['맵 지도', `#tools/${encodeURIComponent('에란겔')}`],
    [['climb', [[null, null, 1, 1, null, null], [null, 1, 2, 2, 1, 0], [2, 3, 3, 2, 1, 0], [3, 3, 2, 1, null, null], [2, 2, 1, null, null, null]], [[0, 6, 6, 0], [.08, 6, 6, 0], [.16, 6, 6], [.6, 6, 6], [.68, 6, 6, .3]]], still('town', 94, 40), walk('car', [.2, 14, 64], [.34, 20, 44], [.46, 32, 24], [.6, 62, 58]), ['hits', [6, 1, 1, 1, 2, 4, 14, 5], [[0, 94, 40, 0, .6], [.66, 94, 40, 0, .6], [.76, 94, 40]]]], .85],
  ['낙하', '비행기가 지나기 전에 내릴 곳 정하기', ['낙하지점', '#tools/drop'],
    [still('house', 88, 54), walk('plane', [0, -16, 16], [.7, 136, 16]), ['chute', 0, [[0, 44, 16, 0, .2], [.28, 44, 16, 0, .2], [.36, 50, 20, 1, 1], [.8, 88, 48], [.84, 88, 48, 0]]], ['me', 0, [[0, 44, 16, 0], [.28, 44, 16, 0], [.281, 44, 16], [.36, 50, 20], [.8, 88, 48]]]], .55],
  ['파밍', '총 2정, 방어구, 가방, 회복 아이템, 연막탄', null,
    [still('house', 36, 24), still('house', 84, 46), till('loot', 29, 21, .2), till('loot', 42, 28, .32), till('loot', 77, 43, .62), till('loot', 90, 50, .74), walk('me', [0, 8, 60], [.2, 29, 21], [.32, 42, 28], [.62, 77, 43], [.74, 90, 50])], .26],
  ['이동', '자기장이 줄기 전에 차 확보', ['차 자리', `#tools/${encodeURIComponent('에란겔')}`],
    [still('safe', 92, 34, 22), ['ring', 34, [[0, 76, 36, 1, 2.6], [.5, 76, 36, 1, 2.6], [1, 88, 34, 1, .8]]], walk('car', [0, 30, 54], [.32, 30, 54], [.72, 92, 38]), ['me', 0, [[0, 8, 20], [.28, 30, 46], [.3, 30, 46, 0]]]], .5],
  ['자기장', '다음 원 위치와 남은 시간 확인', ['생존율', '#tools/zone'],
    [['safe', 20, [[0, 82, 32, 0], [.12, 82, 32, 0], [.18, 82, 32]]], ['ring', 32, [[0, 60, 36, 1, 1.5], [.45, 60, 36, 1, 1.5], [.95, 82, 32, 1, .66]]], walk('me', [.22, 26, 54], [.6, 76, 36]), walk('pal', [.26, 18, 44], [.64, 88, 28])], .45],
  ['교전', '엄폐물 뒤에서 쏘고, 맞으면 자리 옮기기', null,
    [still('rock', 40, 22), still('rock', 40, 54), ...falls(106, 38, .9), ['me', 0, [[0, 26, 20], [.12, 30, 8], [.34, 30, 8], [.42, 24, 22], [.62, 24, 54], [.7, 30, 68]]], ...fire([30, 8], [106, 38], .14, .22), ...fire([106, 38], [30, 8], .26), ...fire([106, 38], [48, 24], .42, .52), ...fire([30, 68], [106, 38], .72, .82)], .46],
  ['박격포', '내 위치, 목표를 차례로 눌러 거리 확인', ['박격포', '#mortar/Baltic_Main'],
    [still('house', 54, 18), from('aim', 16, 58, .24, '36 -36'), from('me', 16, 58, .08), ['foe', 0, [[0, 54, 20], [.78, 54, 20], [.781, 54, 20, 0]]], from('fell', 54, 20, .78), from('say', 25, 32, .24, '312m'), from('side', 70, 16, .24), lob(.4, .78, 70, 16)], .6],
  ['기절', '적이 보는 쪽을 연막으로 가리고 부활', null,
    [still('foe', 110, 36), ['down', 0, [[0, 30, 42], [.86, 30, 42], [.861, 30, 42, 0]]], from('pal', 30, 42, .86), walk('me', [.4, 14, 18], [.52, 20, 36]), ['can', 0, [[0, 14, 18, 0], [.06, 14, 18], [.14, 42, 8], [.22, 66, 38], [.221, 66, 38, 0]]], ['smoke', 20, [[0, 66, 36, 0, .1], [.22, 66, 36, 0, .1], [.38, 66, 36, 1, 1]]], ...fire([110, 36], [86, 36], .5, .7), ['hp', 0, [[0, 21, 30, 0, [0, 1]], [.52, 21, 30, 0, [0, 1]], [.521, 21, 30, 1, [0, 1]], [.86, 21, 30, 1, [1, 1]], [.861, 21, 30, 0, [1, 1]]]]], .7],
  ['끝난 뒤', '죽은 장면 다시 보기', ['사망 통계', (me) => (me ? `#deaths/${encodeURIComponent(me)}` : '#p')],
    [still('rock', 72, 40), ['hp', 0, [[0, 6, 64, .3, [6, 1]]]], ['hp', 0, [[0, 6, 64, 1, [0, 1]], [.42, 6, 64, 1, [6, 1]], [.5, 6, 64, 1, [6, 1]], [.58, 6, 64, 1, [2, 1]], [1, 6, 64, 1, [6, 1]]]], ['me', 0, [[0, 12, 20], [.36, 40, 42], [.361, 40, 42, 0], [.579, 24, 30, 0], [.58, 24, 30], [.94, 40, 42], [.941, 40, 42, 0]]], ['fell', 0, [[0, 40, 42, 0], [.36, 40, 42, 0], [.361, 40, 42], [.55, 40, 42], [.551, 40, 42, 0], [.94, 40, 42, 0], [.941, 40, 42]]], ['foe', 0, [[0, 106, 12], [.3, 94, 24], [.5, 94, 24], [.58, 104, 14], [.88, 94, 24]]], ...fire([94, 24], [40, 42], .3, .88)], .75],
];
const TIME = 4800; // 한 단계(ms)
let tab = 'start';
export function screen(at, ui) {
  const { h, svg, seg, find, toast } = ui, me = find?.self() ?? '', body = h('div'), to = (x) => (typeof x === 'function' ? x(me) : x);
  let end = null; const p = (d, more) => svg('path', { d, ...more }), LINES = { shot: 1, go: 1 };
  const part = ([k, x, y, a, b]) => { if (!LINES[k]) return svg('g', { transform: `translate(${x} ${y})` }, shape(svg, k, a)); const t = Math.atan2(b - y, a - x), tip = (d) => `${(a - 6 * Math.cos(t + d)).toFixed(1)} ${(b - 6 * Math.sin(t + d)).toFixed(1)}`; return p(`M${x} ${y}L${a} ${b}${k === 'go' ? `M${tip(.6)}L${a} ${b}L${tip(-.6)}` : ''}`, { class: k }); };
  const draw = (shapes) => svg('svg', { viewBox: '0 0 120 72', 'aria-hidden': 'true' }, ...shapes.map(part));

  // 한 판을 차례로 보여 준다. 누르면 그 단계부터 잇고, 화면을 떠나거나 창이 숨으면 멈춘다
  function tour() {
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches, films = [], stage = h('.stage'); let now = 0, wait = 0, on = !still;
    const stop = () => { clearTimeout(wait); films[now]?.stop(); };
    const show = (i) => { stop(); now = i; const f = films[i] ??= scene(svg, STEPS[i][3], TIME); stage.replaceChildren(f.el); rows.forEach((r, k) => { r.classList.toggle('on', k === i); r.firstChild.setAttribute('aria-pressed', k === i); }); hold.textContent = on ? '멈추기' : '재생'; if (on && !document.hidden) { f.play(); wait = setTimeout(() => (stage.isConnected ? show((i + 1) % STEPS.length) : stop()), TIME); } else f.hold(STEPS[i][4]); };
    const hold = h('button.hold', { onclick: () => { on = !on; show(now); } }), rows = STEPS.map(([when, what, go], i) => h('li', {}, h('button', { onclick: () => { on = !still; show(i); } }, h('b', {}, when), h('span', {}, what)), go && h('a.btn', { href: to(go[1]) }, go[0])));
    const hide = () => show(now); document.addEventListener('visibilitychange', hide); end = () => { document.removeEventListener('visibilitychange', hide); stop(); }; show(0);
    return h('.words.tour', {}, h('div', {}, stage, !still && hold), h('ol.steps', {}, rows));
  }

  const TABS = {
    start: ['시작하기', () => [
      h('.first', {}, FIRST.map(([name, what, href], i) => h('a', { href: to(href) }, h('i', {}, i + 1), h('b', {}, name), h('small', {}, what)))),
      tour(),
    ]],
    words: ['용어', () => {
      const list = h('.words', { 'aria-live': 'polite' }), box = h('input', { type: 'search', placeholder: '용어 찾기', 'aria-label': '용어 찾기', maxlength: 20, oninput: () => fill() });
      const cards = new Map(WORDS.map((w) => [w, wordCard(w, { h, svg, draw })])), fill = () => { const l = search(box.value); halt(); list.replaceChildren(...(l.length ? l.map((w) => cards.get(w)) : [h('p.none', {}, '찾는 용어 없음')])); };
      end = halt;
      fill(); return [h('.find', {}, box), list];
    }],
    color: ['조준선·혈흔', () => { const box = h('div'); end = crosshair(box, ui); return [box]; }],
    feel: ['감도', () => { const box = h('div'); end = feel(box, ui); return [box]; }],
  };
  const show = (k) => { end?.(); end = null; tab = k; body.replaceChildren(...TABS[k][1]()); };
  at.append(h('.guide', {}, seg('가이드', Object.entries(TABS).map(([k, [name]]) => [k, name]), tab, show), body)); show(tab);
  return () => end?.();
}
