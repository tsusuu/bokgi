// 화면 비율: 윈도우 해상도를 배그와 같게 맞춰 Alt+Tab 때 해상도가 바뀌지 않게 한다. 바꾸고 되돌리는 일은 앱(desktop/display.cjs)이 한다
const WAIT = 15; // display.ps1의 $Wait와 같게
// 그 비율의 해상도를 큰 것부터. 1366×768처럼 조금 어긋난 것도 같은 비율로 본다. 주사율은 지금 것, 없으면 가장 높은 것
export function fits(modes, a, b, hz) {
  const by = Object.groupBy(modes.filter((m) => m.h >= 720 && Math.abs(m.w / m.h / (a / b) - 1) < 0.01), (m) => `${m.w}x${m.h}`);
  return Object.values(by).map((l) => l.find((m) => m.hz === hz) ?? l.reduce((x, y) => (y.hz > x.hz ? y : x))).sort((x, y) => y.h - x.h || y.w - x.w);
}
// 모니터를 가장 크게 쓰는 그 비율의 해상도. 너비는 8의 배수
export const ideal = ({ w, h }, a, b) => (a / b < w / h ? { w: Math.round(h * a / b / 8) * 8, h } : { w, h: Math.round(w * b / a) });

export function screen(at, { h, seg, trouble }) {
  const box = h('.fit'), text = (m) => `${m.w}×${m.h}`, call = (what, x) => desktop.display(what, x).catch((e) => (console.error(e), { failed: 0 }));
  let s = null, ratio = [16, 10], own = false, gone = false, timer = 0, said = '', failed = false; // said: 마지막 일의 결과, failed: 그것이 실패인지
  at.append(box);
  const bad = (r, what = '바꾸지 못함') => { failed = true; said = r.code === -2 ? ['이 모니터에서 쓸 수 없는 해상도'] : trouble(what, 45, r); };
  const wait = (t) => box.replaceChildren(h('p.dim', { role: 'status' }, t));
  async function load() { const r = await call('list'); if (gone) return; if (!r.now) return void box.replaceChildren(h('p.dim', {}, trouble('해상도를 불러오지 못함', 45, r))); s = r; draw(); }
  async function change(m) {
    said = ''; wait('바꾸는 중'); const r = await call('set', m);
    if (r.code !== 0) { bad(r); return gone || load(); }
    if (gone) return call('answer', false); // 바뀌는 사이에 나갔으면 되돌린다
    const end = Date.now() + WAIT * 1000, left = h('b'), tick = () => { const n = Math.ceil((end - Date.now()) / 1000); left.textContent = `${Math.max(0, n)}초`; if (n <= 0) answer(false); };
    const answer = async (keep) => { clearInterval(timer); timer = 0; wait(keep ? '저장하는 중' : '되돌리는 중'); const { kept } = await call('answer', keep); failed = false; said = kept ? ['배그도 전체 화면 ', h('b', {}, text(m))] : keep ? ['시간이 지나 되돌림'] : ['되돌림']; if (!gone) load(); };
    box.replaceChildren(h('h2', {}, `${text(m)} 유지할까요?`), h('.answer', {}, left, h('small', {}, '뒤 되돌림')), h('p.dim', {}, !r.full && '꽉 차지 않으면 그래픽 제어판의 크기 조정을 전체 화면으로'), h('.two', {}, h('button.btn.main', { onclick: () => answer(true) }, '유지'), h('button.btn', { onclick: () => answer(false) }, '되돌리기')));
    tick(); timer = setInterval(tick, 250); box.querySelector('button').focus();
  }
  async function back() { said = ''; wait('되돌리는 중'); const r = await call('back'); if (r.code !== 0) bad(r, '되돌리지 못함'); if (!gone) load(); }
  function draw() {
    const { now, was, modes } = s, names = [[16, 9], [16, 10], [4, 3]], sizes = h('.sizes'), hint = h('p.dim');
    const show = () => {
      const [a, b] = ratio, l = a / b >= 1 && a / b <= 4 ? fits(modes, a, b, now.hz) : [], top = ideal(was ?? now, a, b), missing = l.length ? !l.some((m) => m.w === top.w && m.h === top.h) : a / b >= 1 && a / b <= 4;
      sizes.replaceChildren(...l.map((m) => { const on = m.w === now.w && m.h === now.h; return h('button.btn', { 'aria-pressed': on, disabled: on, onclick: () => change(m) }, h('b', {}, text(m)), h('small', {}, `${m.hz}Hz`)); }));
      hint.replaceChildren(...(missing ? [`${text(top)}: ${now.nv >= 0 ? '엔비디아' : '그래픽'} 제어판에서 사용자 지정 해상도로 추가하면 나옴`] : []));
    };
    const cell = (i, label) => h('input', { type: 'text', inputmode: 'numeric', maxlength: 4, 'aria-label': label, value: ratio[i], oninput: (e) => { const v = Number(e.target.value), ok = Number.isInteger(v) && v > 0; e.target.setAttribute('aria-invalid', !ok); if (ok) { ratio = ratio.with(i, v); show(); } } });
    const hand = h('.set', { hidden: !own }, cell(0, '가로 비율'), ':', cell(1, '세로 비율')), at = names.findIndex(([a, b]) => a === ratio[0] && b === ratio[1]);
    const pick = seg('비율', [...names.map((x, i) => [i, x.join(':')]), [-1, '직접 입력']], own ? -1 : at, (i) => { own = i < 0; hand.hidden = !own; if (own) hand.querySelector('input').focus(); else { ratio = names[i]; [...hand.querySelectorAll('input')].forEach((el, j) => { el.value = ratio[j]; el.setAttribute('aria-invalid', false); }); } show(); });
    box.replaceChildren(h('.current', {}, h('span', {}, '지금 ', h('b', {}, text(now)), ` ${now.hz}Hz`), was && h('button.btn.main', { onclick: back }, `원래대로 ${text(was)}`)), h(`p.said${failed ? '.foe' : ''}`, { role: 'status' }, said), pick, hand, sizes, hint);
    show();
  }
  wait('불러오는 중'); load();
  return () => { gone = true; if (timer) { clearInterval(timer); call('answer', false); } };
}
