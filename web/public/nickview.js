// 유저 지명: 집 모양과 지도에서 부르는 이름. 값은 nicks.js와 그 뒤에 고친 것(find.nicks). 지도의 지명은 핀을 옮겨 수정 요청을 보낸다(src/nicks.js)
import { SITE } from './move.js';
import { base64, shrink } from './photo.js';
import { HOUSE, NICK_MAPS, NICKS, PHOTOS, clear, merge, seek } from './nicks.js';

// 집 그림(가로 160, 세로 96): [종류, 길]. w 벽, v 옆 벽, b 벽돌, r 지붕, g 초록 띠, o 창과 열린 입구, d 문, l 난간과 선. 모양을 확인한 집만 있다
const boxes = (xs, ys, w, h) => ys.flatMap((y) => xs.map((x) => `M${x} ${y}h${w}v${h}h-${w}z`)).join(''), rail = (x, y, w, n) => `M${x} ${y}h${w}${Array.from({ length: n + 1 }, (_, i) => `M${x + w / n * i} ${y}v8`).join('')}`;
const PICS = {
  honey: [['w', 'M14 40H146V86H14Z'], ['r', 'M8 42L24 24H64L80 42ZM80 42L96 24H136L152 42Z'], ['l', 'M80 42V86'], ['o', boxes([22, 60, 90, 128], [48, 68], 8, 8) + boxes([41, 109], [48], 8, 8)], ['d', boxes([40, 108], [68], 11, 18)]],
  bighouse: [['w', 'M22 34H138V86H22Z'], ['r', 'M14 36L32 14H128L146 36Z'], ['o', boxes([32, 58, 92, 118], [41], 10, 9) + boxes([32, 54, 96, 118], [68], 10, 9)], ['d', boxes([75], [40, 67], 11, 19)], ['v', 'M12 59H148V63H12Z'], ['l', `${rail(12, 51, 136, 17)}M14 63V86M146 63V86`]],
  oneroom: [['w', 'M58 54L102 48V86H58Z'], ['r', 'M53 51L107 43V48L53 56Z'], ['d', boxes([73], [64], 13, 22)]],
  sushi: [['v', 'M8 62H36V86H8Z'], ['w', 'M34 50H152V86H34Z'], ['g', 'M34 42H152V54H34Z'], ['r', 'M30 43Q93 4 156 43Z'], ['o', boxes([42, 62, 98, 118, 136], [62], 9, 9)], ['d', boxes([80], [66], 12, 20) + boxes([16], [69], 10, 17)]],
  octagon: [['v', 'M58 54H70V86H58ZM90 54H102V86H90Z'], ['w', 'M70 54H90V86H70Z'], ['v', 'M44 30H62V56H44ZM98 30H116V56H98Z'], ['w', 'M62 30H98V56H62Z'], ['o', boxes([49, 74, 103], [38], 9, 9)], ['d', boxes([75], [67], 10, 19)], ['l', rail(44, 22, 72, 8)], ['v', 'M116 52H122V60H129V68H136V76H143V86H135V82H128V74H121V66H116Z']],
  garage: [['w', 'M20 30H92V86H20Z'], ['v', 'M92 58H148V86H92Z'], ['l', rail(20, 22, 72, 9) + rail(92, 50, 56, 7)], ['o', boxes([30, 51, 72], [38], 10, 9) + boxes([30, 72], [66], 10, 9)], ['d', boxes([50], [67], 12, 19)], ['o', 'M101 65H140V86H101Z'], ['l', 'M101 72H140M101 79H140']],
  veranda: [['w', 'M40 40H112V86H40Z'], ['r', 'M33 42L76 14L119 42Z'], ['o', boxes([50, 71, 92], [47], 10, 9) + boxes([50, 92], [68], 10, 9)], ['d', boxes([70], [67], 12, 19)], ['v', 'M112 60H146V64H112Z'], ['l', `${rail(112, 52, 34, 5)}M144 64V86`]],
  apartment: [['b', 'M16 26H80V86H16Z'], ['v', 'M80 26H144V86H80Z'], ['l', rail(16, 18, 128, 16)], ['o', boxes([23, 43, 63, 88, 108, 128], [32, 50], 10, 9) + boxes([23, 63, 88, 128], [69], 10, 9)], ['d', boxes([43, 108], [68], 11, 18)]],
  warehouse: [['b', 'M26 42L80 18L134 42V86H26Z'], ['r', 'M20 45L80 14L140 45L137 49L80 20L23 49Z'], ['o', 'M54 50H106V86H54Z']],
  honeywarehouse: [['b', 'M24 42H136V86H24Z'], ['v', 'M36 24H72V42H36Z'], ['l', rail(72, 34, 64, 8)], ['o', `M60 56H104V86H60Z${boxes([34, 116], [50], 11, 8)}`]],
};
const day = (t) => { const d = new Date(t); return `${d.getMonth() + 1}/${d.getDate()}`; }, num = (v) => Math.round(v).toLocaleString('ko-KR');

let tab = HOUSE, map = NICK_MAPS[0], yard = NICK_MAPS[0]; // map: 지도의 맵, yard: 집 모양의 맵
export function screen(at, ui) {
  const { h, svg, seg, camera, places, find } = ui; let all = NICKS, q = '', picked = null, pins = [], scale = 0, drag = null, gone = false, work = null; // work: 지도에서 쓰는 수정 요청
  const input = h('input', { type: 'search', placeholder: '이름 검색', 'aria-label': '이름 검색', maxlength: 20, oninput: () => { q = input.value; if (picked && !seek([picked], q).length) picked = null; draw(); } });
  const body = h('.nicks'), list = h('.nick-list', { 'aria-live': 'polite' }), card = h('.nick-one', { 'aria-live': 'polite' }), maps = h('.maps', { role: 'group', 'aria-label': '맵' }), yards = h('.maps', { role: 'group', 'aria-label': '집이 있는 맵' }), tabs = h('div');
  const world = svg('g', {}), layer = svg('svg', { role: 'img' }, world), field = h('.field.dropmap.zonemap', {}, layer), side = () => places[map].side;
  const cam = camera(field, () => { const { w, h: hh } = cam.size(), { x, y } = cam.v, s = cam.side() / 1000; world.style.transform = `translate(${w / 2 - x * s * 1000}px, ${hh / 2 - y * s * 1000}px) scale(${s})`; layer.style.setProperty('--k', .76 / (s || 1)); if (s !== scale) { scale = s; labels(); } });
  // 배율이 바뀔 때만 겹치는 이름표를 다시 고른다. 고른 이름이 먼저
  function labels() { const l = pins.toSorted((a, b) => (b.n === picked) - (a.n === picked)), on = clear(l.map(({ n }) => [n.x * scale * 1000, n.y * scale * 1000, n.name.length * 14 + 6])); l.forEach((p, i) => p.text.toggleAttribute('hidden', !on[i])); }
  const fix = (n) => h('button.quiet', { 'aria-label': `${n.name} 수정 요청`, onclick: () => fixing(n) }, '수정 요청'), fresh = () => h('button.btn', { onclick: () => fixing(null) }, '없는 이름 추가');
  // 집은 창으로, 지도의 지명은 지도 옆에서 핀과 함께
  function fixing(n) {
    if (!find.linked()) return ui.login(); if (n ? n.map === HOUSE : tab === HOUSE) return dialog(ui, n);
    work = request(ui, n, map, { moved: () => paint(), close: () => { work = null; draw(); field.blur(); } }); tab = 'map'; draw(); if (n && placed(n)) cam.go({ x: n.x, y: n.y, z: Math.max(cam.v.z, 4) }); work.first.focus({ preventScroll: true }); field.scrollIntoView({ block: 'start' });
  }
  const facts = (n) => [h('b', {}, n.name), n.also.length > 0 && h('span', {}, n.also.join(', ')), n.official && h('small', {}, `게임 표기 ${n.official}`), n.line && h('small', {}, n.line)];
  const row = (n) => h('button', { 'aria-pressed': n === picked, onclick: () => pick(n) }, h('b', {}, n.name), h('small', {}, [...n.also, n.official].filter(Boolean).join(', ') || n.line));
  const group = (name, l) => (l.length ? [h('h3', {}, name), ...l.map(row)] : []);
  const placed = (n) => n.x !== null && !!places[n.map]?.pic;
  function pick(n) {
    if (n.map === HOUSE) { tab = HOUSE; picked = null; if (!n.maps?.includes(yard)) yard = n.maps?.[0] ?? yard; return draw(); }
    tab = 'map'; picked = n; if (n.map && n.map !== map && places[n.map]?.pic) map = n.map; draw(); if (placed(n)) cam.go({ x: n.x, y: n.y, z: Math.max(cam.v.z, 2.5) });
  }
  const others = (l, skip) => [...NICK_MAPS, ''].filter((m) => m !== skip).flatMap((m) => group(m || '맵 확인 안 됨', l.filter((n) => n.map === m)));
  function draw() {
    const l = seek(all, q), houses = l.filter((n) => n.map === HOUSE), onMap = tab !== HOUSE; at.classList.toggle('landing', onMap); at.classList.toggle('guide', !onMap);
    tabs.replaceChildren(seg('보기', [[HOUSE, HOUSE], ['map', '지도']], tab, (v) => { tab = v; draw(); }));
    if (!onMap) {
      if (body.parentNode !== at) at.replaceChildren(body);
      const lots = NICK_MAPS.filter((m) => all.some((n) => n.maps?.includes(m))), here = houses.filter((n) => n.maps?.includes(yard));
      yards.replaceChildren(...lots.map((m) => h('button', { 'aria-pressed': m === yard, onclick: () => { yard = m; draw(); } }, m)));
      list.replaceChildren(...(q.trim() ? [...lots.filter((m) => m !== yard).flatMap((m) => group(`${HOUSE} · ${m}`, houses.filter((n) => !here.includes(n) && n.maps?.includes(m)))), ...others(l)] : []));
      return keep(() => body.replaceChildren(tabs, yards, input, h('.words', {}, here.map((n) => h('figure', {}, PHOTOS.includes(n.id) ? h('img', { src: `nicks/${n.id}.webp`, width: 640, height: 384, alt: `${n.name} 사진`, loading: 'lazy' }) : PICS[n.id] && svg('svg', { viewBox: '0 0 160 96', 'aria-hidden': 'true' }, svg('path', { d: 'M0 86H160V96H0Z', class: 'e' }), ...PICS[n.id].map(([k, d]) => svg('path', { d, class: k }))), h('figcaption', {}, facts(n), fix(n)))), !l.length && h('.none', {}, '검색 결과 없음')), list, fresh()));
    }
    const side = work ? 'work' : 'list'; if (field.parentNode !== at || at.dataset.side !== side) { at.dataset.side = side; keep(() => at.replaceChildren(field, maps, h('.controls', {}, ...(work ? [work.el] : [tabs, input, card, list, fresh()])))); }
    const here = l.filter((n) => n.map === map), { pic } = places[map]; cam.show(pic); layer.setAttribute('aria-label', `${map} 유저 지명`);
    maps.replaceChildren(h('a', { href: '#tools', 'aria-label': '편의기능' }, '←'), ...NICK_MAPS.filter((m) => places[m]?.pic && all.some((n) => n.map === m)).map((m) => h('button', { 'aria-pressed': m === map, onclick: () => { if (m === map) return; map = m; picked = null; if (work) work = null; cam.set({ x: .5, y: .5, z: 1 }); draw(); } }, m)));
    pins = here.filter(placed).map((n) => { const text = svg('text', { class: 'rate', y: -11 }, n.name); return { n, text, el: svg('g', { transform: `translate(${(n.x * 1000).toFixed(2)} ${(n.y * 1000).toFixed(2)})`, class: n === picked ? 'on' : '' }, svg('g', { class: 'fix' }, svg('circle', { r: 5, class: 'peak' }), text)) }; });
    paint(); labels();
    card.replaceChildren(...(picked ? [...facts(picked), !placed(picked) && h('small', {}, '위치 확인 안 됨'), fix(picked)].filter(Boolean) : []));
    list.replaceChildren(...group(map, here.filter(placed)), ...group('위치 확인 안 됨', here.filter((n) => !placed(n))), ...(q.trim() ? [...group(HOUSE, houses), ...others(l, map)] : group('맵 확인 안 됨', l.filter((n) => !n.map))), ...(l.length ? [] : [h('.none', {}, '검색 결과 없음')]));
  }
  // 핀. 수정 요청 중이면 다른 핀은 흐리게, 옮길 핀은 노랗게
  function paint() {
    const p = work?.spot(); layer.classList.toggle('fixing', !!work); field.toggleAttribute('tabindex', !!work); if (work) field.tabIndex = 0;
    world.replaceChildren(...pins.toSorted((a, b) => (a.n === picked) - (b.n === picked)).map((x) => x.el), ...(p ? [svg('g', { transform: `translate(${(p[0] * 1000).toFixed(3)} ${(p[1] * 1000).toFixed(3)})`, class: 'pin' }, svg('g', { class: 'fix' }, svg('path', { d: 'M0 0C-3-7-10-11-10-19A10 10 0 0 1 10-19C10-11 3-7 0 0Z' }), svg('circle', { cy: -19, r: 3.5 })))] : []));
  }
  // 검색창을 옮겨 붙이면 초점이 풀린다
  const keep = (run) => { const on = document.activeElement === input; run(); if (on) input.focus(); };
  field.onpointerdown = (e) => { if (e.button) return; cam.halt(); field.setPointerCapture(e.pointerId); const p = work?.spot(), at0 = cam.at(e), [x, y] = cam.toMap(at0); drag = { from: at0, v: cam.v, pin: !!p && Math.abs(p[0] - x) * cam.side() < 18 && (p[1] - y) * cam.side() > -12 && (p[1] - y) * cam.side() < 36 && [p[0] - x, p[1] - y] }; };
  field.onpointermove = (e) => { if (!drag) return; const p = cam.at(e), dx = p[0] - drag.from[0], dy = p[1] - drag.from[1]; if (!drag.moved && Math.hypot(dx, dy) < 5) return; drag.moved = true; if (drag.pin) { const [x, y] = cam.toMap(p); work.put([x + drag.pin[0], y + drag.pin[1]]); return; } field.classList.add('grab'); cam.set({ z: cam.v.z, x: drag.v.x - dx / cam.side(), y: drag.v.y - dy / cam.side() }); };
  field.onpointerup = (e) => {
    const d = drag; drag = null; field.classList.remove('grab'); if (!d || d.moved) return;
    const [x, y] = cam.toMap(cam.at(e)); if (work) { if (!d.pin) work.put([x, y]); return; } const far = (p) => Math.hypot(p.n.x - x, p.n.y - y) * cam.side(), hit = pins.filter((p) => far(p) < 24).sort((a, b) => far(a) - far(b))[0]; picked = hit?.n ?? null; draw();
  };
  field.onpointercancel = () => { drag = null; field.classList.remove('grab'); };
  // 화살표로 핀을 10m씩, Shift와 함께 100m씩
  field.onkeydown = (e) => { const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!work || !d) return; e.preventDefault(); e.stopPropagation(); const [x, y] = work.spot() ?? [cam.v.x, cam.v.y], step = (e.shiftKey ? 100 : 10) / side(); work.put([x + d[0] * step, y + d[1] * step]); };
  if (!places[map]?.pic) map = NICK_MAPS.find((m) => places[m]?.pic);
  draw(); cam.watch();
  find.nicks().then((r) => { if (gone || !r?.edits?.length) return; all = merge(r.edits); picked = picked && (all.find((n) => n.id === picked.id) ?? null); if (!work) draw(); });
  return () => { gone = true; work?.end(); cam.end(); };
}

// 수정 요청을 쓰는 칸. n: 고칠 이름, null이면 없는 이름. on: 맵이나 HOUSE. moved: 핀이 바뀐 때, close: 닫을 때
function request({ h, find, trouble, toast, login, places }, n, on, { moved = () => {}, close }) {
  const was = n && n.x !== null ? [n.x, n.y] : null, side = places[on]?.side; let spot = null, shot = null, turn = 0;
  const say = h('small', { role: 'alert' }), send = h('button.btn.main', {}, '보내기'), list = h('.sent'), text = h('textarea', { maxlength: 300, rows: 2 }), name = h('input', { maxlength: 20, required: true, value: n?.name ?? '' }), off = h('input', { type: 'checkbox', onchange: () => { form.classList.toggle('dropping', off.checked); name.disabled = off.checked; if (off.checked) put(null); } });
  const where = h('.at'), put = (p) => { spot = p && !off.checked ? p.map((v) => Math.max(0, Math.min(1, v))) : null; tell(); moved(); };
  const tell = () => { const far = spot && was ? Math.round(Math.hypot(spot[0] - was[0], spot[1] - was[1]) * side) : null; where.replaceChildren(...(side ? [h('span', {}, '위치'), h('small', {}, !spot ? (was ? '그대로' : '지도에서 고르기') : far !== null ? `${num(far)}m 옮김` : `왼쪽에서 ${num(spot[0] * side)}m · 위에서 ${num(spot[1] * side)}m`), ...(spot ? [h('button.quiet', { type: 'button', onclick: () => put(null) }, '되돌리기')] : [])] : [])); };
  const empty = () => h('span', {}, '사진 선택 또는 붙여넣기'), frame = h('.photo', {}, empty()), file = h('input', { type: 'file', accept: 'image/*', 'aria-label': '사진', onchange: () => { if (file.files[0]) take(file.files[0]); file.value = ''; } });
  const drop = h('button.quiet', { type: 'button', hidden: true, onclick: () => { turn++; shot = null; drop.hidden = true; frame.replaceChildren(empty()); } }, '사진 지우기');
  const take = async (f) => { const my = ++turn; say.textContent = ''; let r = null; try { r = await shrink(f); } catch (e) { console.error(e); } if (my !== turn) return; if (!r) { say.textContent = '사진을 읽지 못함'; return; } shot = r.blob; r.canvas.setAttribute('role', 'img'); r.canvas.setAttribute('aria-label', '보낼 사진'); frame.replaceChildren(r.canvas); drop.hidden = false; };
  const paste = (e) => { const f = [...e.clipboardData.files].find((x) => x.type.startsWith('image/')); if (f) { e.preventDefault(); take(f); } };
  const end = () => { turn++; removeEventListener('paste', paste); }, shut = () => { end(); close(); };
  const act = async (what, more) => { const r = await find.ask(what, more); if (r.none) { shut(); login(); return null; } if (r.wait) { say.textContent = '요청이 많음, 1분 뒤 다시'; return null; } if (r.failed !== undefined) { say.replaceChildren(...trouble('요청 처리 실패', 28, r)); return null; } return r; };
  const form = h('form.write', { onsubmit: async (e) => {
    e.preventDefault(); say.textContent = ''; const fresh = name.value.trim(); if (!fresh && !off.checked) { name.focus(); say.textContent = '이름 입력'; return; } if (!off.checked && !text.value.trim() && !spot && !shot && (!n || fresh === n.name)) { say.textContent = n ? '바뀐 것이 없음' : side ? '위치나 내용 필요' : '내용이나 사진 필요'; return; }
    send.disabled = true; const r = await act('nick', { ...(n ? { nick: n.id } : {}), ...(off.checked ? { off: true } : { name: fresh }), map: on, text: text.value, ...(spot ? { x: spot[0], y: spot[1] } : {}), ...(shot ? { pic: await base64(shot) } : {}) }); send.disabled = false; if (!r) return;
    if (!r.ask) { say.textContent = r.full ? `하루 ${r.full}번까지` : r.packed ? '사진함이 가득 참, 사진 없이 보내기' : r.bad === 'pic' ? '사진을 읽지 못함' : '입력 확인'; return; } toast(r.ask.state === 'yes' ? '반영됨' : '요청 보냄'); shut();
  } }, h('label', {}, h('span', {}, '이름'), name), where, h('label', {}, h('span', {}, '내용 (선택)'), text), h('label.shot-in', {}, h('span', {}, '사진 (선택)'), frame, file), drop, n && h('label.off', {}, off, h('span', {}, '이 이름 지우기')),
  h('small', {}, '관리자만 봄 · 처리 30일 뒤 삭제 ', h('a', { href: `${SITE}/privacy#nick`, target: '_blank', rel: 'noreferrer' }, '자세히')), h('.send', {}, say, send));
  const what = (r) => [r.off ? '지우기' : [r.want && `이름 ${r.want}`, r.spot && '위치', r.size > 0 && '사진', r.text].filter(Boolean).join(', '), r.map, day(r.at)].filter(Boolean).join(' · ');
  const mine = (l) => list.replaceChildren(...(l.length ? [h('h3', {}, '내 요청'), ...l.map((r) => { const del = h('button.quiet', { type: 'button', onclick: async () => { if (!del.dataset.on) { del.dataset.on = 1; del.textContent = '한 번 더 누르면 삭제'; return; } del.disabled = true; if (await act('unnick', { id: r.id })) mine(l.filter((x) => x !== r)); else del.disabled = false; }, onblur: () => { delete del.dataset.on; del.textContent = '삭제'; } }, '삭제'); return h('.one', {}, h('span', {}, `${r.name} `, h(`em.is-${r.state}`, {}, { wait: '검토 중', yes: '반영됨', no: '반영 안 됨' }[r.state]), h('small', {}, what(r))), del); })] : []));
  const title = n ? `${n.name} 수정 요청` : '없는 이름 추가', x = h('button.x', { type: 'button', 'aria-label': '닫기', onclick: shut }, '×'), head = h('header', {}, h('h2', {}, title), x), body = h('div', {}, form, list);
  tell(); addEventListener('paste', paste); act('nicks').then((r) => { if (r?.mine) mine(r.mine); });
  return { title, head, body, el: h('.report.linking.inmap', {}, head, body), first: name, spot: () => spot ?? (off.checked ? null : was), put, end };
}
function dialog(ui, n) {
  const w = request(ui, n, HOUSE, { close: () => box.close() }), box = ui.h('dialog.settings.linking.report', { 'aria-label': w.title, onclose: () => { w.end(); box.remove(); }, ...ui.blank(() => box.close()) }, w.head, w.body); document.body.append(box); box.showModal();
}
