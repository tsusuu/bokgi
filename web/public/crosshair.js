// 조준선과 혈흔 색(가이드의 탭). 배그 캡처를 배경으로 놓고, 배그의 크로스헤어 항목(42.3 공식 패치노트의 이름과 차례)대로 바꿔 본다
// 배그가 수치의 범위와 선·점의 종류 이름을 공개하지 않아, 길이와 두께는 1080p 화면의 px이고 종류의 이름은 이 앱의 것이다. '각도'는 뜻을 확인하지 못해 없다
const kept = () => import('./kept.js'); // 저장소(IndexedDB)는 화면을 열 때만

export const GROUPS = { gun: '일반 무기', shotgun: '산탄총', pistol: '권총', thrown: '투척 무기' };
export const LINES = { cross: '십자', tee: 'T자', none: '없음' }, DOTS = { round: '원', square: '사각', none: '없음' };
const HEX = /^#[0-9a-f]{6}$/;
// [갈래, 열쇠, 이름, 최소, 최대, 한 칸, 단위]
export const DIALS = [['line', 'long', '길이', 1, 60, 1, 'px'], ['line', 'thick', '두께', 1, 12, .5, 'px'], ['line', 'clear', '투명도', 0, 100, 5, '%'], ['line', 'turn', '회전', 0, 90, 5, '°'], ['dot', 'turn', '회전', 0, 90, 5, '°'], ['dot', 'size', '크기', 1, 20, 1, 'px'], ['dot', 'clear', '투명도', 0, 100, 5, '%'], ['edge', 'thick', '두께', 0, 6, .5, 'px'], ['edge', 'clear', '투명도', 0, 100, 5, '%']];
const FIRST = { color: '#00ff00', line: { kind: 'cross', long: 10, thick: 2, clear: 0, turn: 0 }, dot: { kind: 'round', turn: 0, size: 3, clear: 0 }, edge: { color: '#000000', thick: 1, clear: 50 } };
/** 저장된 값이나 받은 코드를 아는 항목과 범위로만 다시 만든다 */
export function tidy(x) {
  const one = (v) => {
    const o = { color: HEX.test(v?.color) ? v.color : FIRST.color, line: { kind: Object.hasOwn(LINES, v?.line?.kind) ? v.line.kind : 'cross' }, dot: { kind: Object.hasOwn(DOTS, v?.dot?.kind) ? v.dot.kind : 'round' }, edge: { color: HEX.test(v?.edge?.color) ? v.edge.color : FIRST.edge.color } };
    for (const [a, b, , lo, hi] of DIALS) { const n = v?.[a]?.[b]; o[a][b] = Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : FIRST[a][b]; } return o;
  };
  return { ...Object.fromEntries(Object.keys(GROUPS).map((k) => [k, one(x?.[k])])), blood: HEX.test(x?.blood) ? x.blood : '#ff0000' };
}
const PACK = 'PLX1.', order = (o) => [o.color, o.line.kind, o.dot.kind, o.edge.color, ...DIALS.map(([a, b]) => o[a][b])];
export const pack = (x) => PACK + btoa(JSON.stringify([...Object.keys(GROUPS).map((k) => order(x[k])), x.blood])).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
/** 코드가 아니면 null */
export function unpack(text) {
  const t = String(text).trim(); if (!t.startsWith(PACK) || t.length > 2000) return null;
  try { const l = JSON.parse(atob(t.slice(PACK.length).replace(/-/g, '+').replace(/_/g, '/'))), keys = Object.keys(GROUPS); if (!Array.isArray(l) || l.length !== keys.length + 1 || !l.slice(0, -1).every((q) => Array.isArray(q) && q.length === 4 + DIALS.length)) return null;
    const x = { blood: l.at(-1) }; keys.forEach((k, i) => { const [color, line, dot, edge, ...n] = l[i], o = x[k] = { color, line: { kind: line }, dot: { kind: dot }, edge: { color: edge } }; DIALS.forEach(([a, b], j) => { o[a][b] = n[j]; }); }); return tidy(x);
  } catch { return null; }
}
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
/** 배그 설정의 차례대로 적은 값. 투척 무기는 색과 투명도만 있다 */
export function list(x, k) {
  const o = x[k]; if (k === 'thrown') return [['크로스헤어 컬러', rgb(o.color).join(', ')], ['투명도', `${o.line.clear}%`]];
  const by = (a) => DIALS.filter((d) => d[0] === a).map(([, b, name, , , , u]) => [name, `${o[a][b]}${u}`]), put = (head, l) => l.map(([n, v]) => [`${head} ${n}`, v]);
  return [['크로스헤어 컬러', rgb(o.color).join(', ')], ['선 종류', LINES[o.line.kind]], ...(o.line.kind === 'none' ? [] : put('선', by('line'))), ['점 종류', DOTS[o.dot.kind]], ...(o.dot.kind === 'none' ? [] : put('점', by('dot'))), ['윤곽선 색상', rgb(o.edge.color).join(', ')], ...put('윤곽선', by('edge'))];
}
/** 1080p의 가운데(0,0)에 놓을 도형: [{ d | r, turn, fill, alpha, edge }]. 화면에서는 캡처의 높이에 맞춰 키운다 */
export function shapes(o, k) {
  const GAP = 6, out = [], see = (n) => 1 - n / 100, { line, dot } = o; // 선과 가운데 사이는 배그에 항목이 없어 6px로 둔다
  if (k === 'thrown') return [{ d: 'M-1-9h2v18h-2zM-9-1h18v2h-18z', turn: 0, alpha: see(line.clear) }]; // 모양은 바꿀 수 없다
  const bar = (dx, dy) => { const a = GAP, b = GAP + line.long, t = line.thick / 2; return dx ? `M${dx > 0 ? a : -b} ${-t}h${line.long}v${t * 2}h${-line.long}z` : `M${-t} ${dy > 0 ? a : -b}h${t * 2}v${line.long}h${-t * 2}z`; };
  if (line.kind !== 'none') out.push({ d: [[1, 0], [-1, 0], [0, 1], ...(line.kind === 'tee' ? [] : [[0, -1]])].map((q) => bar(...q)).join(''), turn: line.turn, alpha: see(line.clear) });
  if (dot.kind !== 'none') out.push({ ...(dot.kind === 'round' ? { r: dot.size / 2 } : { d: `M${-dot.size / 2} ${-dot.size / 2}h${dot.size}v${dot.size}h${-dot.size}z` }), turn: dot.turn, alpha: see(dot.clear) });
  return out;
}
export const MOST = 6, WIDE = 2560, SAVES = 10; // 캡처는 여섯 장까지, 폭 2560까지 줄여 둔다(한 장 0.5MB쯤)
const DRAWN = { snow: ['설원', '#dfe7ee', '#b9c9d8', '#f4f7fa'], sand: ['사막', '#c9d3d6', '#b08a5a', '#d2ab74'], grass: ['풀숲', '#b9cad3', '#4d6238', '#6f8347'], smoke: ['연막', '#c4c8ca', '#d9dbdc', '#b3b7b9'] }; // 하늘, 언덕, 땅
const FILES = {}; // 배그 캡처를 받으면 { snow: 'aim/snow.webp', … }로 넣는다. 있는 것은 그린 그림을 대신한다
const COLORS = ['#ff0000', '#00ff00', '#00ffff', '#ff00ff', '#ffff00', '#ffffff'];
const box = (k, v) => { try { return JSON.parse(localStorage[k] ?? 'null') ?? v; } catch { return v; } };
/** 저장한 것들 [{ name, set }] */
export const cleanSaves = (l) => (Array.isArray(l) ? l.filter((s) => typeof s?.name === 'string' && s.name.trim()).slice(0, SAVES).map((s) => ({ name: s.name.trim().slice(0, 20), set: tidy(s.set) })) : []);

let group = 'gun', back = 'snow', near = false;
export function crosshair(at, { h, svg, seg, toast }) {
  let set = tidy(box('cross', null)), shots = [], gone = false; const urls = new Map(), off = new AbortController(), p = (d, more) => svg('path', { d, ...more });
  const stage = h('.sight'), thumbs = h('.shots', { role: 'group', 'aria-label': '배경' }), knobs = h('.knobs'), table = h('ul.values'), rack = h('.kept'), file = h('input', { type: 'file', accept: 'image/*', multiple: true, hidden: true, onchange: () => { add([...file.files]); file.value = ''; } });
  const now = () => set[group], keep = () => { localStorage.cross = JSON.stringify(set); }, url = (s) => { if (!urls.has(s.id)) urls.set(s.id, URL.createObjectURL(s.blob)); return urls.get(s.id); };
  const drawn = (k) => { const [, sky, far, land] = DRAWN[k]; return svg('svg', { viewBox: '0 0 160 90', preserveAspectRatio: 'xMidYMid slice', 'aria-hidden': 'true' }, svg('rect', { width: 160, height: 90, fill: sky }), p('M0 46Q30 30 62 42T120 36T160 44V90H0Z', { fill: far }), p('M0 58Q50 50 90 56T160 54V90H0Z', { fill: land })); };
  const ground = (k) => { const s = shots.find((x) => x.id === k); return s ? h('img', { src: url(s), alt: '' }) : FILES[k] ? h('img', { src: FILES[k], alt: '' }) : drawn(k); };
  function mark() {
    if (group === 'blood') return svg('g', { fill: set.blood, transform: 'scale(5)' }, p('M0-.500q-6-5-3-9 4-3 6 2 6-4 8 1 1 5-5 6 5 4 1 7-5 2-6-3-5 4-7 0-1-4 6-4z'), ...[[-11, -8, 1.4], [13, 7, 1.7], [8, -12, 1], [-8, 9, 1.1], [16, -3, .9]].map(([cx, cy, r]) => svg('circle', { cx, cy, r }))); // 맞은 자국 모양은 그린 것
    const o = now(), one = (s, more) => (s.r ? svg('circle', { r: s.r, ...more }) : p(s.d, more)), l = shapes(o, group), edge = group !== 'thrown' && o.edge.thick > 0;
    return svg('g', {}, ...(edge ? l.map((s) => svg('g', { transform: `rotate(${s.turn})`, opacity: 1 - o.edge.clear / 100 }, one(s, { fill: 'none', stroke: o.edge.color, 'stroke-width': o.edge.thick * 2 }))) : []), ...l.map((s) => svg('g', { transform: `rotate(${s.turn})`, opacity: s.alpha }, one(s, { fill: o.color }))));
  }
  // 캡처의 비율대로 놓고, 캡처의 높이를 1080으로 보고 조준선을 겹친다
  let ratio = 16 / 9; const over = svg('svg', { class: 'over', 'aria-hidden': 'true' });
  const paint = () => { over.setAttribute('viewBox', `${-540 * ratio} -540 ${1080 * ratio} 1080`); over.replaceChildren(mark()); table.replaceChildren(...(group === 'blood' ? [['혈흔 색', rgb(set.blood).join(', ')]] : list(set, group)).map(([k, v]) => h('li', {}, h('span', {}, k), h('b', {}, v)))); };
  const scene = () => { const pic = ground(back), fit = () => { ratio = pic.naturalWidth ? pic.naturalWidth / pic.naturalHeight : 16 / 9; stage.style.aspectRatio = ratio; paint(); }; if (pic.localName === 'img') pic.onload = fit; stage.replaceChildren(h('.lens', {}, pic, over), zoom); stage.classList.toggle('near', near); fit(); };
  const zoom = h('button.btn', { 'aria-pressed': near, onclick: () => { near = !near; zoom.setAttribute('aria-pressed', near); stage.classList.toggle('near', near); } }, '확대');
  const pick = (k) => { back = k; scene(); strip(); };
  const strip = () => thumbs.replaceChildren(...[...Object.keys(DRAWN).map((k) => [k, DRAWN[k][0]]), ...shots.map((s, i) => [s.id, `내 캡처 ${i + 1}`])].map(([k, name]) => h('.shot-of', {}, h('button', { 'aria-pressed': k === back, 'aria-label': name, title: name, onclick: () => pick(k) }, ground(k)), shots.some((s) => s.id === k) && h('button.x', { 'aria-label': `${name} 지우기`, onclick: () => drop(k) }, '×'))), ...(shots.length < MOST ? [h('button.btn.add', { onclick: () => file.click() }, '배그 캡처 추가')] : []));
  // 캡처는 이 PC에만 둔다. 백업에는 크기 때문에 넣지 않는다
  const store = async () => (await kept()).save('shots', shots);
  async function add(files) {
    let n = 0, bad = false; for (const f of files.filter((x) => x.type.startsWith('image/')).slice(0, MOST - shots.length)) try {
      const im = await createImageBitmap(f), k = Math.min(1, WIDE / im.width), c = new OffscreenCanvas(Math.round(im.width * k), Math.round(im.height * k)); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); im.close();
      shots = [...shots, { id: crypto.randomUUID(), blob: await c.convertToBlob({ type: 'image/webp', quality: .9 }) }]; n++;
    } catch (e) { console.error(e); bad = true; }
    if (gone) return void (n && store()); if (n) { await store(); pick(shots.at(-1).id); } else toast(shots.length >= MOST ? `캡처는 ${MOST}장까지` : bad ? '그림을 열지 못함' : '그림 파일이 아님');
  }
  function drop(id) { shots = shots.filter((s) => s.id !== id); URL.revokeObjectURL(urls.get(id)); urls.delete(id); store(); pick(back === id ? 'snow' : back); }
  addEventListener('paste', (e) => { const l = [...e.clipboardData?.files ?? []]; if (l.length) { e.preventDefault(); add(l); } }, { signal: off.signal });
  stage.ondragover = (e) => { if ([...e.dataTransfer.types].includes('Files')) { e.preventDefault(); stage.classList.add('drop'); } }; stage.ondragleave = () => stage.classList.remove('drop'); stage.ondrop = (e) => { e.preventDefault(); e.stopPropagation(); stage.classList.remove('drop'); add([...e.dataTransfer.files]); };

  const change = () => { keep(); paint(); };
  const color = (label, get, put) => { const inp = h('input', { type: 'color', value: get(), 'aria-label': label, oninput: () => set2(inp.value) }), nums = [0, 1, 2].map((i) => h('input', { type: 'number', min: 0, max: 255, 'aria-label': `${label} ${'RGB'[i]}`, value: rgb(get())[i], onchange: () => set2(`#${nums.map((n) => Math.max(0, Math.min(255, Math.round(Number(n.value) || 0))).toString(16).padStart(2, '0')).join('')}`) })), set2 = (c) => { put(c); inp.value = c; rgb(c).forEach((v, i) => { nums[i].value = v; }); change(); }; return h('.dye', {}, h('span', {}, label), inp, ...nums, h('.quick', { role: 'group', 'aria-label': '자주 쓰는 색' }, COLORS.map((c) => h('button', { style: `background:${c}`, 'aria-label': `RGB ${rgb(c).join(', ')}`, onclick: () => set2(c) })))); };
  const dial = ([a, b, name, min, max, step, u]) => { const out = h('output', {}, `${now()[a][b]}${u}`), el = h('input', { type: 'range', min, max, step, value: now()[a][b], 'aria-label': name, oninput: () => { now()[a][b] = Number(el.value); out.value = `${el.value}${u}`; fillOf(); change(); } }), fillOf = () => el.style.setProperty('--v', `${(el.value - min) / (max - min) * 100}%`); fillOf(); return h('label', {}, h('span', {}, name), el, out); };
  const kind = (a, names) => h('.sort', {}, h('span', {}, '종류'), seg('종류', Object.entries(names), now()[a].kind, (v) => { now()[a].kind = v; controls(); change(); })), dials = (a) => DIALS.filter((d) => d[0] === a).map(dial), part = (name, ...l) => h('section', {}, h('h3', {}, name), l);
  function controls() {
    if (group === 'blood') return knobs.replaceChildren(color('혈흔 색', () => set.blood, (c) => { set.blood = c; }));
    const o = now(), tint = color('크로스헤어 컬러', () => o.color, (c) => { o.color = c; }); if (group === 'thrown') return knobs.replaceChildren(tint, dial(DIALS.find((d) => d[0] === 'line' && d[1] === 'clear')));
    knobs.replaceChildren(tint, part('선', kind('line', LINES), ...(o.line.kind === 'none' ? [] : dials('line'))), part('점', kind('dot', DOTS), ...(o.dot.kind === 'none' ? [] : dials('dot'))), part('윤곽선', color('색상', () => o.edge.color, (c) => { o.edge.color = c; }), ...dials('edge')));
  }
  const redraw = () => { controls(); paint(); }, copy = (text, ok) => navigator.clipboard.writeText(text).then(() => toast(ok), () => toast('복사 실패'));
  const saves = () => cleanSaves(box('crosses', [])), hold = (l) => { localStorage.crosses = JSON.stringify(l); shelf(); };
  const name = h('input', { type: 'text', maxlength: 20, placeholder: '저장할 이름', 'aria-label': '저장할 이름' }), code = h('input', { type: 'text', placeholder: '공유 코드 붙여넣기', 'aria-label': '공유 코드', maxlength: 2000 });
  const shelf = () => { const l = saves(); rack.replaceChildren(h('form', { onsubmit: (e) => { e.preventDefault(); const n = name.value.trim(); if (!n) return name.focus(); if (l.length >= SAVES && !l.some((s) => s.name === n)) return toast(`${SAVES}개까지 저장`); hold([...l.filter((s) => s.name !== n), { name: n, set }]); name.value = ''; toast('저장됨'); } }, name, h('button.btn', {}, '저장')),
    h('form', { onsubmit: (e) => { e.preventDefault(); const x = unpack(code.value); if (!x) return toast('공유 코드가 아님'); set = x; code.value = ''; keep(); redraw(); } }, code, h('button.btn', {}, '적용')), ...(l.length ? [h('ul', {}, l.map((s) => h('li', {}, h('button', { onclick: () => { set = tidy(s.set); keep(); redraw(); } }, s.name), h('button.x', { 'aria-label': `${s.name} 지우기`, onclick: () => hold(l.filter((q) => q.name !== s.name)) }, '×'))))] : [])); };
  at.append(h('.cross', {}, seg('무기', [...Object.entries(GROUPS), ['blood', '혈흔']], group, (v) => { group = v; redraw(); }), stage, thumbs, file, h('.cols', {}, knobs, h('div', {}, table, h('.under', {}, h('button.btn', { onclick: () => copy((group === 'blood' ? [['혈흔 색', rgb(set.blood).join(', ')]] : [['', GROUPS[group]], ...list(set, group)]).map(([k, v]) => `${k} ${v}`.trim()).join('\n'), '값 복사됨') }, '값 복사'), h('button.btn', { onclick: () => copy(pack(set), '공유 코드 복사됨') }, '공유 코드 복사')), rack))));
  if (!Object.hasOwn(DRAWN, back)) back = 'snow'; scene(); strip(); controls(); shelf();
  kept().then((k) => k.load('shots')).then((l) => { if (!gone && Array.isArray(l) && l.length) { shots = l.filter((s) => s?.blob instanceof Blob).slice(0, MOST); strip(); } });
  return () => { gone = true; off.abort(); for (const u of urls.values()) URL.revokeObjectURL(u); };
}
