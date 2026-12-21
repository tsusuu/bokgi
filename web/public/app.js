// 화면. 계산은 review.js가 한다.
import { Match, MAPS, PLACE, clock, fights, rotations, person, loadout, moments, upto, fightDetail, exchange, killers, ammo } from './review.js';
import { Tube, tubeId } from './tube.js';
import { JUMP, RANKS, TOP, tierOf, byRank, cut, bands, fit, same, FLOORS, METRICS, floorOf, versus } from './rp.js';

const app = document.getElementById('app'), MODES = { squad: '스쿼드 TPP', 'squad-fpp': '스쿼드 FPP', duo: '듀오 TPP', 'duo-fpp': '듀오 FPP', solo: '솔로 TPP', 'solo-fpp': '솔로 FPP' }, TYPES = { competitive: '경쟁전', official: '일반전', custom: '커스텀' };
// 대회 점수(SUPER 규정): 순위 점수 + 킬 1점
const points = (rank, kills) => (PLACE[rank - 1] ?? 0) + kills;
const C = { ours: '#ffd23f', foe: '#ff8163', blue: '#69b1ff', ink: '#edf2ee', dim: '#a3b7b5', line: '#3d545a', panel: '#223338', raise: '#2c4046' };
// 적 팀 색(등수 순). 팀이 더 많으면 돌려쓰고, 번호로 구분한다. 노랑은 보고 있는 팀, 파랑은 자기장이라 비워 둔다
const TEAMS = ['#ff6b5e', '#4fd9f0', '#7ee35a', '#ff9ff3', '#ff9a3c', '#b79bff', '#2fd6b0', '#ff5fa8', '#e4e8e6', '#d98a5b', '#a6c34c', '#d46bff', '#8fa9c4', '#f2b8a0', '#5fb878'];
const SMOKE = 400; // 연막 지속 40초(배그 관전 화면 기준)
// 아이템 그림. 같은 부착물이 크기별로 나뉜 것(소음기 SMG·AR 등) 중 그림이 없는 것은 같은 종류 그림을 쓰고, 그것도 없는 새 아이템(하이브리드 스코프 등)은 이름 글자로
const LIKE = [[/Upper_ACOG/, 'Item_Attach_Weapon_Upper_ACOG_01_C'], [/Upper_DotSight/, 'Item_Attach_Weapon_Upper_DotSight_01_C'], [/Upper_Holosight/, 'Item_Attach_Weapon_Upper_Holosight_C'], [/Upper_Aimpoint/, 'Item_Attach_Weapon_Upper_Aimpoint_C'], [/Upper_Scope3x/, 'Item_Attach_Weapon_Upper_Scope3x_C'], [/Upper_Scope6x/, 'Item_Attach_Weapon_Upper_Scope6x_C'], [/Upper_CQBSS/, 'Item_Attach_Weapon_Upper_CQBSS_C'], [/Upper_PM2/, 'Item_Attach_Weapon_Upper_PM2_01_C'],
  [/Muzzle_Suppressor/, 'Item_Attach_Weapon_Muzzle_Suppressor_Large_C'], [/Muzzle_Compensator/, 'Item_Attach_Weapon_Muzzle_Compensator_Large_C'], [/Muzzle_FlashHider/, 'Item_Attach_Weapon_Muzzle_FlashHider_Large_C'], [/Lower_AngledForeGrip/, 'Item_Attach_Weapon_Lower_AngledForeGrip_C'], [/Lower_LightweightForeGrip/, 'Item_Attach_Weapon_Lower_LightweightForeGrip_C'], [/Lower_Foregrip/, 'Item_Attach_Weapon_Lower_Foregrip_C'], [/Lower_HalfGrip/, 'Item_Attach_Weapon_Lower_HalfGrip_C'], [/Lower_ThumbGrip/, 'Item_Attach_Weapon_Lower_ThumbGrip_C'], [/Lower_LaserPointer/, 'Item_Attach_Weapon_Lower_LaserPointer_C'],
  [/Magazine_ExtendedQuickDraw/, 'Item_Attach_Weapon_Magazine_ExtendedQuickDraw_Large_C'], [/Magazine_Extended/, 'Item_Attach_Weapon_Magazine_Extended_Large_C'], [/Magazine_QuickDraw/, 'Item_Attach_Weapon_Magazine_QuickDraw_Large_C'], [/Stock_AR_Composite/, 'Item_Attach_Weapon_Stock_AR_Composite_C']];
const pic = (id) => (missing.has(id) ? LIKE.find(([re]) => re.test(id))?.[1] : id);
const icon = (x) => { const id = pic(x.id); return !id || missing.has(id) ? h('i.word', {}, x.name) : h('img', { src: `icons/${id}.webp`, alt: '', 'data-id': x.id, 'data-n': x.name, onerror: ({ target: o }) => { missing.add(o.src.match(/([^/]+)\.webp$/)[1]); o.replaceWith(icon({ id: o.dataset.id, name: o.dataset.n })); } }); }; // 화면을 다시 그리면 img를 재사용하므로 onerror는 그때의 속성으로 판단한다
const missing = new Set();
// 탈것 그림 [팀 색으로 칠할 몸통, 어둡게 칠할 창·바퀴]
const dot = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z`;
const ICONS = Object.fromEntries(Object.entries({
  car: ['M-14 4V-1.5q0-1.6 1.6-2L-8.500-4.400l3-5q.6-1 1.800-1H3.500q1.100 0 1.800.9L9.200-4.400l3.300.9q1.500.4 1.500 2V4z', `M-6.300-4.600l2.300-3.900h3.200v3.900zM.8-4.600v-3.900h2.700l3.200 3.900z${dot(-7.5, 4, 3.2)}${dot(7.5, 4, 3.2)}`],
  bike: [`${dot(-8, 3, 4.6)}${dot(8, 3, 4.6)}M-9 2l3.500-6.500h7L-.2-8.500h5.400v2.200H3.600L9 2 4 4h-8z`, dot(-8, 3, 2) + dot(8, 3, 2)],
  boat: ['M-14-1h28l-5 7.500h-18zM-5-1.500v-7h6.500l4.500 7z', 'M-3.200-3v-3.800h3.700L3-3z'],
  air: ['M0-12c1.700 0 2.400 2 2.400 4.500v2.500l11 6v2.800L2.400 1v5.500l3.200 2.600v2L0 9.800-5.600 11.100v-2l3.200-2.600V1l-11 2.800V1l11-6v-2.500c0-2.500.7-4.500 2.400-4.500z', ''],
}).map(([k, v]) => [k, v.map((d) => new Path2D(d))]));
// 글자는 모두 글자로만 넣는다(닉네임에 태그가 있어도 그대로 보이게)
function h(tag, props = {}, ...kids) {
  const [name, ...cls] = tag.split('.'), el = document.createElement(name || 'div');
  if (cls.length) el.className = cls.join(' ');
  for (const [k, v] of Object.entries(props ?? {})) if (k.startsWith('on')) el[k] = v; else if (k.startsWith('aria-') ? v !== undefined : v !== null && v !== undefined && v !== false) el.setAttribute(k, v === true && !k.startsWith('aria-') ? '' : v);
  el.append(...kids.flat(9).filter((x) => x !== null && x !== undefined && x !== false));
  return el;
}
// 재생 중 다시 그릴 때 있던 요소를 그대로 두고 달라진 것만 고친다(새로 만들면 누르는 순간 버튼이 사라져 클릭이 안 먹는다)
function redraw(box, kids) {
  kids.forEach((n, i) => {
    const o = box.childNodes[i];
    if (!o) box.append(n);
    else if (o.nodeName !== n.nodeName) o.replaceWith(n);
    else if (n.nodeType === Node.TEXT_NODE) { if (o.data !== n.data) o.data = n.data; } else {
      for (const a of [...o.attributes]) if (!n.hasAttribute(a.name)) o.removeAttribute(a.name);
      for (const a of n.attributes) if (o.getAttribute(a.name) !== a.value) o.setAttribute(a.name, a.value);
      o.onclick = n.onclick; redraw(o, [...n.childNodes]);
    }
  });
  while (box.childNodes.length > kids.length) box.lastChild.remove();
}
const svg = (tag, props, ...kids) => { const el = document.createElementNS('http://www.w3.org/2000/svg', tag); for (const [k, v] of Object.entries(props)) el.setAttribute(k, v); el.append(...kids); return el; };
const toast = (text) => { document.querySelector('.toast')?.remove(); const el = h('.toast', { role: 'status' }, text); document.body.append(el); setTimeout(() => el.remove(), 2600); };
// PC 앱(desktop/)에서는 서버 대신 내려받은 판 파일을 쓴다. 앱을 그냥 켰으면 null
const DESK = globalThis.desktop, SAVED = await DESK?.saved(), FIND = DESK?.online && !SAVED ? await import('./find.js') : null; // FIND: 앱에서 닉네임으로 찾은 판
async function api(path, opt) {
  if (SAVED && path.startsWith('tier/')) return DESK.tier(path.slice(5));
  if (SAVED) return structuredClone(SAVED.api[path] ?? { failed: 404 });
  if (FIND) return path.startsWith('tier/') ? FIND.tier(path.slice(5)) : path === 'clans' ? FIND.clans(opt.body) : path === 'rp' ? FIND.rp() : path.startsWith('level/') ? FIND.level() : { failed: 404 };
  const r = await fetch(`/api/${path}`, opt && { ...opt, headers: { 'Content-Type': 'application/json' } }), data = await r.json().catch(() => ({}));
  if (r.status === 401) { gate(); throw new Error('login'); }
  return Object.assign(data, r.ok ? {} : { failed: r.status });
}
const km = (v) => `${(v / 1000).toFixed(1)}km`, counts = (o) => Object.entries(o).sort((a, b) => b[1] - a[1]).map(([k, n]) => (n > 1 ? `${k} ${n}` : k)).join(', ');
// 탈락 연출의 글자가 켜지는 차례(1/100초)
const BLINK = [8, 26, 14, 20, 30, 10, 32, 18, 24, 12], calm = matchMedia('(prefers-reduced-motion: reduce)'), WIDE = matchMedia('(min-width: 761px)');
const m1 = (v) => `${Math.round(v)}m`, sec = (v) => `${Math.round(v)}초`, pct = (a, b) => (b ? `${Math.round(a / b * 100)}%` : '-');
const ago = (t) => new Date(t).toLocaleDateString('ko-KR', { month: 'long', day: 'numeric', weekday: 'long' });
let me = null, view = null, stop = () => {};

// ── 설정: UI 배율(이 브라우저·앱에만 남는다)과 전체화면 안내 ──
const ui = () => Math.min(1.5, Math.max(0.7, Number(localStorage.ui) || 1));
const setUi = (v) => { localStorage.ui = v; document.documentElement.style.setProperty('--ui', ui()); dispatchEvent(new Event('resize')); };
const full = () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => {});
const FULL_KEY = /Mac|iPhone|iPad/.test(navigator.platform) ? '⌃⌘F' : 'F11'; // 전체화면은 버튼 없이 키로 안내한다(앱 메뉴 보기 > 전체 화면과 같은 키)
const fullHint = () => h('span.dim', {}, `전체화면은 ${FULL_KEY}`);
// 리플레이를 열 때의 기본값. 설정창에서 바꾸고 이 브라우저·앱에만 남는다
const RATES = [1, 2, 4, 8, 16], LAYERS = [['name', '이름'], ['trail', '동선'], ['route', '전체 경로'], ['shot', '사격'], ['nade', '투척'], ['dead', '사망']];
const SHOW = { name: true, trail: true, route: false, shot: true, nade: true, dead: false };
const pref = () => { try { return JSON.parse(localStorage.pref ?? '{}'); } catch { return {}; } };
const setPref = (k, v) => { localStorage.pref = JSON.stringify({ ...pref(), [k]: v }); };
const startRate = () => (RATES.includes(pref().rate) ? pref().rate : 4), startShow = () => ({ ...SHOW, ...pref().show });
document.documentElement.style.setProperty('--ui', ui());
let updated = () => {}; // 설정창이 열려 있으면 업데이트 진행 상황을 그린다
DESK?.onUpdate?.((s) => {
  updated(s);
  if (!s.ready || document.querySelector('.newer')) return;
  const bar = h('.newer', { role: 'status' }, `새 버전 ${s.next}`, h('button.btn', { onclick: () => DESK.install() }, '다시 시작'), h('button.btn', { onclick: () => bar.remove() }, '나중에'));
  document.body.append(bar);
});
function settings() {
  const show = () => { bar.value = Math.round(ui() * 100); out.textContent = `${bar.value}%`; };
  const bar = h('input', { type: 'range', id: 'ui', min: 70, max: 150, step: 5, oninput: () => { setUi(bar.value / 100); show(); } }), out = h('output', { for: 'ui' });
  const ver = h('b', {}, ''), up = h('button.btn', { onclick: async () => {
    if (up.dataset.ready) return DESK.install();
    up.disabled = true; up.textContent = '확인 중'; updated(await DESK.update());
  } }, '업데이트 확인');
  updated = (s) => { // 앱이 보내는 진행 상황
    up.disabled = s?.percent != null; up.dataset.ready = s?.ready ? 1 : '';
    up.textContent = !s ? '확인 실패, 다시' : s.ready ? `${s.next} 업데이트하고 다시 시작` : s.failed ?? (s.percent != null ? `${s.next} 받는 중 ${s.percent}%` : s.next ? `새 버전 ${s.next}` : '최신 버전');
  };
  const box = h('dialog.settings', { 'aria-label': '설정', onclose: () => box.remove(), onclick: (e) => { if (e.target === box) box.close(); } }, h('div', {}, h('header', {}, h('h2', {}, '설정'), h('button.btn', { onclick: () => box.close() }, '닫기')),
    h('label', { for: 'ui' }, 'UI 배율'), h('.set', {}, bar, out, h('button.btn', { onclick: () => { setUi(1); show(); } }, '기본값')),
    h('label', { for: 'rate' }, '처음 재생 속도'), h('.set', {}, h('select', { id: 'rate', onchange: (e) => setPref('rate', Number(e.target.value)) }, RATES.map((r) => h('option', { value: r, selected: r === startRate() }, `${r}배`)))),
    h('p', {}, '리플레이를 열 때 켜 둘 표시'), h('.chips', {}, LAYERS.map(([k, text]) => h('button.btn', { 'aria-pressed': startShow()[k], onclick: (e) => { const show = { ...startShow(), [k]: !startShow()[k] }; setPref('show', show); e.currentTarget.setAttribute('aria-pressed', show[k]); } }, text))),
    FIND?.names().length > 0 && h('.set.line', {}, h('span', {}, '최근 검색한 닉네임 ', h('b', {}, `${FIND.names().length}개`)), h('button.btn', { onclick: (e) => { localStorage.removeItem('found'); e.currentTarget.parentNode.remove(); if (location.hash.length < 2) finder(); } }, '지우기')),
    h('.set.line', {}, fullHint()),
    DESK && h('.set.line', {}, h('span', {}, '버전 ', ver), DESK.update ? up : h('span', {}, '앱을 다시 켜면 업데이트')),
    h('a', { href: `${DESK ? 'https://pubg-review.devsworker.workers.dev' : ''}/privacy`, target: '_blank', rel: 'noreferrer' }, '개인정보 처리방침')));
  DESK?.version?.().then((v) => { ver.textContent = v; });
  if (DESK?.install) up.click(); // 1.3.0은 확인할 때마다 창이 떠서 직접 누를 때만
  show(); document.body.append(box); box.showModal();
}
// ── 끌어다 놓기: 영상 파일과 유튜브 링크는 보고 있는 매치의 VOD로, .bokgi는 앱(desktop/preload.cjs)이 받아 연다 ──
const isVideo = (f) => f.type.startsWith('video/') || /\.(mp4|m4v|mov|webm|mkv)$/i.test(f.name);
addEventListener('dragover', (e) => { e.preventDefault(); document.body.classList.add('drop'); });
addEventListener('dragleave', (e) => { if (!e.relatedTarget) document.body.classList.remove('drop'); });
document.addEventListener('drop', (e) => {
  e.preventDefault(); document.body.classList.remove('drop');
  const files = [...e.dataTransfer.files], film = files.find(isVideo), link = files.length ? '' : e.dataTransfer.getData('text/uri-list') || e.dataTransfer.getData('text/plain');
  if (files.some((f) => /\.bokgi$/i.test(f.name))) return DESK || toast('백업 파일은 PC 앱에서 열기');
  e.stopPropagation(); // 앱이 .bokgi가 아닌 파일을 열려다 오류 창을 띄우지 않게
  if (!film && !link) return files.length ? toast('영상이나 .bokgi 파일만 열 수 있음') : null;
  if (!view) return toast('매치를 먼저 열기');
  view.aside.classList.remove('shut'); view.tab = 'VOD'; view.fight = null;
  film ? view.openFile(film) : view.openTube(link.trim());
});
const gear = () => h('button.btn.wide', { onclick: settings }, '설정');

function gate() {
  stop();
  const old = location.hash === '#expired';
  if (!old && location.hash.length > 1) localStorage.back = location.hash; // 로그인하고 나면 보려던 곳으로
  app.replaceChildren(h('.gate', {}, h('h1', {}, old ? '만료된 링크' : '로그인 필요'),
    h('p', {}, '디스코드 배그 전적 채널의 ', h('b', {}, '🔑 웹 로그인'), ' 버튼 누르기 (브라우저마다 처음 한 번)')));
}

// 날짜별로 묶은 판 목록
function byDay(all) {
  const days = new Map();
  for (const g of all) { const d = ago(g.at); if (!days.has(d)) days.set(d, []); days.get(d).push(g); }
  return [...days].map(([d, l]) => [h('h2', {}, d), l.map(game)]);
}
// PC 앱 첫 화면
const profile = (name) => { location.hash = `p/${name}`; };
function finder() {
  const box = h('input', { type: 'search', placeholder: '스팀 배그 닉네임', 'aria-label': '스팀 배그 닉네임', autofocus: true, spellcheck: 'false', maxlength: 30 }), l = FIND.names();
  app.replaceChildren(h('.gate.find', {}, h('h1', {}, '배그 복기'), h('form', { onsubmit: (e) => { e.preventDefault(); if (box.value.trim()) profile(box.value.trim()); } }, box, h('button.btn.main', {}, '검색')),
    l.length > 0 && h('.chips', {}, l.map((n) => h('button.btn', { onclick: () => profile(n) }, n))), h('.chips', {}, h('button.btn', { onclick: () => DESK.open() }, '파일 열기'), gear(), h('.full', {}, fullHint()))));
  box.focus();
}
// 찾은 사람의 최근 14일 판
async function player(name, again) {
  const here = location.hash, draw = (...kids) => { if (location.hash === here) app.replaceChildren(h('.list', {}, h('header', {}, h('a.btn', { href: '#' }, '← 검색'), h('h1', {}, name), h('a.btn', { href: '#rp' }, '📈 점수 기준표'), h('button.btn', { onclick: () => player(name, true) }, '새로고침'), gear()), kids)); };
  draw(h('p.dim', {}, '불러오는 중'));
  const r = await FIND.search(name, again);
  if (!r.id) return draw(h('p', {}, r.none ? '없는 닉네임 (대소문자 구분, 스팀만)' : r.wait ? `검색 한도, ${r.wait}초 후 새로고침` : '검색 실패, 인터넷 연결 확인'));
  const rows = [], more = h('button.btn', { onclick: () => next() }, '더 보기');
  const next = async () => {
    more.disabled = true;
    rows.push(...await Promise.all(r.matches.slice(rows.length, rows.length + 20).map((id) => FIND.row(id, r.id))));
    more.disabled = false; draw(byDay(rows.filter((g) => g.at)), rows.every((g) => !g.at) && h('p.dim', {}, rows.length ? '매치를 불러오지 못함' : '최근 14일 매치 없음'), rows.length < r.matches.length && more);
  };
  await next();
}

async function list() {
  const all = await api('matches');
  app.replaceChildren(h('.list', {}, h('header', {}, h('h1', {}, '배그 복기'), h('span.dim', {}, me.name), h('a.btn', { href: '#rp' }, '📈 점수 기준표'), h('a.btn', { href: 'https://github.com/tsusuu/bokgi/releases/latest', target: '_blank', rel: 'noreferrer' }, '💻 PC 앱'), gear(), h('button.btn', { onclick: async () => { await api('logout', { method: 'POST' }); gate(); } }, '로그아웃')),
    all.length ? byDay(all) : h('p.dim', {}, '매치 없음')));
}
function game(g) {
  if (g.state !== 'ok') return h('.game', {}, h('.pic'), h('span.dim', {}, g.state === 'wait' ? '수집 중' : '기록 없음'));
  const i = g.info, [name, , pic] = MAPS[i.map] ?? [i.map];
  return h(`button.game${i.rank === 1 ? '.win' : ''}`, { onclick: () => { location.hash = g.id; }, oncontextmenu: (e) => rowMenu(e, g) }, h('.pic', { style: pic && `background-image:url(maps/${pic}_s.webp)` }),
    h('span.rank', {}, i.rank ? `#${i.rank}` : '-', h('small', {}, `/ ${i.teams}`)), h('span', {}, h('b', {}, name), ` ${MODES[i.mode] ?? i.mode} ${TYPES[i.type] ?? ''}`, h('br'), h('span.dim', {}, i.names.join(', '))),
    h('span.num', {}, `${i.rank ? `${points(i.rank, i.kills)}점, ` : ''}${i.kills}킬, 딜량 ${i.dmg.toLocaleString()}`, h('br'), h('span.dim', {}, new Date(g.at).toLocaleTimeString('ko-KR', { hour: 'numeric', minute: '2-digit' }))));
}

const SITE = 'https://pubg-review.devsworker.workers.dev';
// 판 파일(.bokgi) 내려받기. 읽는 쪽은 desktop/file.cjs. row: 목록 한 줄(앱 검색에서는 서버 목록이 없어 이것을 담는다), seen: 판 화면에서 이미 받은 것
async function saveFile(id, row, seen = {}) {
  const n = (v) => String(v).padStart(2, '0');
  try {
    const [pack, all] = await Promise.all(FIND ? [FIND.pack(id), [row ?? await FIND.row(id, FIND.who()?.id)]] : [api(`match/${id}`), api('matches')]); if (pack.failed) throw new Error('pack');
    const who = JSON.stringify(pack.players.map((p) => p.a).filter((a) => a.startsWith('account.')));
    const [habits, level, tickets, clans] = await Promise.all([seen.habits ?? (FIND ? [] : api(`habits/${id}`)), seen.level ?? api(`level/${id}`), FIND ? {} : api('tickets', { method: 'POST', body: who }),
      seen.clans ?? api('clans', { method: 'POST', body: who }).then((r) => r.names ?? {}, () => ({}))]);
    const text = JSON.stringify({ v: 1, id, api: { me: {}, [`match/${id}`]: pack, matches: all.filter((x) => x.id === id), [`habits/${id}`]: habits.failed ? [] : habits, [`level/${id}`]: level, clans: { names: clans } }, tiers: seen.tiers ?? [], tickets: tickets.failed ? {} : tickets });
    const file = await new Response(new Blob([text]).stream().pipeThrough(new CompressionStream('gzip'))).blob(), d = new Date(pack.at);
    const a = h('a', { href: URL.createObjectURL(file), download: `배그 ${(MAPS[pack.map] ?? [pack.map])[0]} ${d.getFullYear()}-${n(d.getMonth() + 1)}-${n(d.getDate())} ${n(d.getHours())}${n(d.getMinutes())}.bokgi` });
    a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60_000);
  } catch (e) { if (e.message !== 'login') { console.error(e); toast('다운로드 실패'); } }
}
// 목록에서 판을 우클릭(또는 메뉴 키)하면 뜨는 메뉴
function rowMenu(e, g) {
  e.preventDefault(); document.querySelector('.menu')?.remove(); const row = e.currentTarget;
  const close = () => { box.remove(); removeEventListener('pointerdown', away, true); removeEventListener('keydown', esc, true); removeEventListener('blur', close); };
  const away = (x) => { if (!box.contains(x.target)) close(); }, esc = (x) => { if (x.key === 'Escape') { close(); row.focus(); } };
  const pick = h('button', { role: 'menuitem', onclick: async () => { pick.disabled = true; pick.textContent = '만드는 중'; await saveFile(g.id, g); close(); } }, '매치 파일 받기 (.bokgi)');
  const box = h('.menu', { role: 'menu', 'aria-label': '매치' }, pick);
  document.body.append(box);
  const r = row.getBoundingClientRect(), x = e.clientX || r.left + 24, y = e.clientY || r.bottom - 8; // 키보드로 열면 마우스 자리가 0
  box.style.left = `${Math.min(x, innerWidth - box.offsetWidth - 8)}px`; box.style.top = `${Math.min(y, innerHeight - box.offsetHeight - 8)}px`;
  addEventListener('pointerdown', away, true); addEventListener('keydown', esc, true); addEventListener('blur', close);
  pick.focus();
}

const listHref = () => (FIND?.who() ? `#p/${FIND.who().name}` : '#');
async function open(id, at, whose, share) {
  app.replaceChildren(h('p.wait', {}, '불러오는 중'));
  const [pack, all, habits] = await Promise.all(FIND ? [FIND.pack(id), FIND.row(id, FIND.who()?.id).then((r) => [r]), []] : [api(`match/${id}`), api('matches'), api(`habits/${id}`)]);
  if (pack.failed) return app.replaceChildren(h('.gate', {}, h('h1', {}, pack.state === 'wait' ? '수집 중' : '기록 없음'), h('p', {}, pack.state === 'wait' ? '1~2분 후 새로고침' : '보관 기간(14일) 만료 또는 수집 실패'), h('p', {}, h('br'), h('a.btn', { href: listHref() }, '매치 목록'), FIND && [' ', h('a.btn', { href: `${SITE}/${location.hash}`, target: '_blank' }, '웹으로 열기')])));
  const row = all.find((x) => x.id === id), team = pack.players.find((p) => p.a === whose)?.t; // whose: 링크를 올린 쪽 팀으로 연다
  new View(new Match(pack), team === undefined ? row : { ...row, info: { ...row?.info, team } }, at, habits.failed ? [] : habits);
  if (share) view.share();
}

// 점수 기준표: 내 점수에서 등수×킬×어시스트마다 예상 등락(그래프)과, 단계별 실제 평균(단계별 비교)
const signed = (v) => (v == null ? '-' : v > 0 ? `+${v}` : `${v}`), tone = (v) => (v == null ? 'dim' : v > 0 ? 'good' : 'foe');
const upTo = (n, top, unit) => `${n}${unit}${n === top ? '+' : ''}`;
// 3D 예상도: 바닥은 등수×킬, 높이와 색은 예상 등락. 어시스트와 시작 점수를 바꾸면 지형이 움직인다. WebGL로 그린 뒤 글자를 얹는다
let relief = null;
function reliefOf() { // 그래픽 자원은 하나만 만들어 돌려 쓴다. 그래픽 카드가 자원을 잃으면 다음에 새로 만든다
  if (relief) return relief;
  const el = h('canvas'), gl = el.getContext('webgl2', { alpha: true, antialias: true, preserveDrawingBuffer: true }); if (!gl) return null;
  const VS = `#version 300 es
    in vec3 p; in vec3 n; in vec2 e; uniform vec4 rot; uniform vec4 fit; uniform vec3 size; out vec3 N; out vec3 P; out vec2 E;
    vec3 turn(vec3 q) { float x = q.x * rot.x - q.z * rot.y, w = q.x * rot.y + q.z * rot.x; return vec3(x, q.y * rot.z - w * rot.w, q.y * rot.w + w * rot.z); }
    void main() { vec3 q = turn(vec3(p.x, p.y / size.z * size.y, p.z)); float w = 1. - q.z / size.x; N = turn(n); P = p; E = e; gl_Position = vec4((q.xy - fit.xy * w) * fit.zw, -q.z / 5. * w, w); }`;
  const FS = `#version 300 es
    precision highp float; in vec3 N; in vec3 P; in vec2 E; out vec4 o;
    vec3 ramp(float v) { float t = clamp(abs(v) / 48., 0., 1.); vec3 mid = vec3(.93, .91, .84); return v > 0. ? mix(mix(mid, vec3(.36, .86, .62), smoothstep(0., .5, t)), vec3(.0, .78, .56), smoothstep(.4, 1., t)) : mix(mix(mid, vec3(1., .56, .40), smoothstep(0., .5, t)), vec3(.93, .17, .22), smoothstep(.4, 1., t)); }
    float rule(float x) { float w = fwidth(x); return (1. - smoothstep(w * .5, w * 1.5, abs(fract(x + .5) - .5))) * clamp(.35 / w, 0., 1.); }
    void main() {
      vec3 n = normalize(N), l = normalize(vec3(-.45, .75, .55)), c = ramp(E.x); float d = max(dot(n, l), 0.), s = pow(max(dot(n, normalize(l + vec3(0., 0., 1.))), 0.), 40.);
      if (E.y < .5) { float r = (P.z / 3. + .5) * 15., k = (P.x / 2.1 + .5) * 8.; c = c * (.50 + .62 * d) + s * .16; c = mix(c, c * .62, max(rule(r), rule(k)) * .6); }
      else { float t = clamp((P.y - E.x) / -60., 0., 1.); c = mix(c * .62, vec3(.12, .19, .21), smoothstep(0., .75, t)) * (.72 + .5 * d); c = mix(c, vec3(.75), rule(P.y / 20.) * .13); }
      o = vec4(c, 1.);
    }`;
  const make = (type, text) => { const s = gl.createShader(type); gl.shaderSource(s, text); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
  const prog = gl.createProgram(); gl.attachShader(prog, make(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, make(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(prog); gl.useProgram(prog); gl.enable(gl.DEPTH_TEST);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  [['p', 3, 0], ['n', 3, 12], ['e', 2, 24]].forEach(([name, n, at]) => { const i = gl.getAttribLocation(prog, name); gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 32, at); });
  const uni = (name) => gl.getUniformLocation(prog, name), [rot, fit, size] = ['rot', 'fit', 'size'].map(uni); let count = 0;
  el.addEventListener('webglcontextlost', () => { relief = null; });
  return relief = { el,
    load(points, index) { gl.bufferData(gl.ARRAY_BUFFER, points, gl.DYNAMIC_DRAW); if (index) { gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, index, gl.STATIC_DRAW); count = index.length; } },
    draw(w, t, r, f, s) { if (el.width !== w || el.height !== t) { el.width = w; el.height = t; } gl.viewport(0, 0, w, t); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.uniform4f(rot, ...r); gl.uniform4f(fit, ...f); gl.uniform3f(size, ...s); gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_INT, 0); } };
}
function surface({ value, top, picked, pick, show }) {
  const W = 860, H = 520, D = 2, NR = 240, NK = 96, K = TOP.kills, TALL = 0.72, EYE = 7, el = h('canvas.cube', { width: W * D, height: H * D, tabindex: 0, role: 'img' }), g = el.getContext('2d'), gpu = reliefOf();
  let yaw = -1, pitch = 0.46, zoom = 1, mid = [0, 0], over = null, from = null, now = null, goal = null, frame = 0;
  // shortcut: 오름·떨어짐 경계의 건너뜀(±15)은 좁은 비탈로 이어 그린다. 경계에서 1점 안쪽 칸은 높이가 실제 추정보다 낮게 보이고, 글자는 항상 추정값이다
  const drawn = (r, k) => { const v = value(r, k, picked()[2]), z = v - JUMP * Math.sign(v); return z + JUMP * Math.tanh(z / 0.8); };
  const spot = (r, k, v) => [(k / K - 0.5) * 2.1, v / top * TALL, ((r - 1) / 15 - 0.5) * 3];
  const view = ([x, y, z]) => { const c = Math.cos(yaw), s = Math.sin(yaw), a = Math.cos(pitch), b = Math.sin(pitch), w = x * s + z * c, d = y * b + w * a, f = 1 / (1 - d / EYE); return [(x * c - z * s) * f, (y * a - w * b) * f, d]; };
  const flat = (p) => { const [x, y, d] = view(p); return [W / 2 + (x - mid[0]) * zoom, H / 2 - (y - mid[1]) * zoom, d]; }, at = (...q) => flat(spot(...q));
  const id = (i, j) => i * (NK + 1) + j, rim = [...Array(NR).keys()].map((i) => [i, 0]).concat([...Array(NK).keys()].map((j) => [NR, j]), [...Array(NR).keys()].map((i) => [NR - i, NK]), [...Array(NK).keys()].map((j) => [0, NK - j]));
  const total = (NR + 1) * (NK + 1), index = () => {
    const out = []; for (let i = 0; i < NR; i++) for (let j = 0; j < NK; j++) out.push(id(i, j), id(i + 1, j), id(i, j + 1), id(i, j + 1), id(i + 1, j), id(i + 1, j + 1));
    for (let n = 0; n < rim.length; n++) { const a = total + n * 4; out.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); } return new Uint32Array(out);
  };
  const heights = () => { const out = new Float32Array(total); for (let i = 0; i <= NR; i++) for (let j = 0; j <= NK; j++) out[id(i, j)] = drawn(1 + i * 15 / NR, j * K / NK); return out; };
  function points() { // 윗면과, 바닥까지 내려오는 옆면. 한 점은 위치 3, 법선 3, 등락, 옆면인지
    const out = new Float32Array((total + rim.length * 4) * 8), up = TALL / top, dx = 2.1 / NK, dz = 3 / NR, x = (j) => (j / NK - 0.5) * 2.1, z = (i) => (i / NR - 0.5) * 3;
    for (let i = 0; i <= NR; i++) for (let j = 0; j <= NK; j++) {
      const a = Math.max(0, j - 1), b = Math.min(NK, j + 1), c = Math.max(0, i - 1), d = Math.min(NR, i + 1), v = now[id(i, j)];
      out.set([x(j), v, z(i), -(now[id(i, b)] - now[id(i, a)]) * up / ((b - a) * dx), 1, -(now[id(d, j)] - now[id(c, j)]) * up / ((d - c) * dz), v, 0], id(i, j) * 8);
    }
    rim.forEach(([i, j], n) => { const [p, q] = rim[(n + 1) % rim.length], side = i === p ? [0, 0, i ? 1 : -1] : [j ? 1 : -1, 0, 0]; [[i, j, 1], [i, j, 0], [p, q, 1], [p, q, 0]].forEach(([a, b, high], m) => { const v = now[id(a, b)]; out.set([x(b), high ? v : -top, z(a), ...side, v, 1], (total + n * 4 + m) * 8); }); });
    return out;
  }
  function paint() {
    const big = Math.min(1.45, Math.max(1, W / (el.clientWidth || W))), me = picked(); g.setTransform(D, 0, 0, D, 0, 0); g.clearRect(0, 0, W, H); g.lineJoin = g.lineCap = 'round'; g.textAlign = 'center'; g.textBaseline = 'middle';
    const box = [-1.05, 1.05].flatMap((x) => [-TALL, TALL].flatMap((y) => [-1.5, 1.5].map((z) => view([x, y, z])))), xs = box.map((p) => p[0]), ys = box.map((p) => p[1]), [l, r, d, t] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    zoom = Math.min((W - 150 * big) / (r - l), (H - 136 * big) / (t - d)); mid = [(l + r) / 2, (d + t) / 2 - 10 * big / zoom]; // 어느 쪽으로 돌려도 축 이름까지 들어오게
    const nr = Math.cos(yaw) > 0 ? 16 : 1, nk = Math.sin(yaw) > 0 ? K : 0, fr = 17 - nr, fk = K - nk, marks = [...Array(Math.floor(top / 20) * 2 + 1).keys()].map((i) => (i - Math.floor(top / 20)) * 20);
    const trace = (...p) => { g.beginPath(); p.forEach((q) => g.lineTo(q[0], q[1])); };
    trace(...[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => flat([a * 1.13, -TALL, b * 1.58]))); g.closePath(); g.shadowColor = 'rgb(0 0 0 / .45)'; g.shadowBlur = 60; g.shadowOffsetY = 28; g.fillStyle = '#223338'; g.fill(); g.shadowColor = 'transparent';
    g.lineWidth = 1; for (const v of marks) { g.strokeStyle = v ? 'rgb(163 183 181 / .16)' : 'rgb(163 183 181 / .5)'; trace(at(nr, fk, v), at(fr, fk, v), at(fr, nk, v)); g.stroke(); }
    const a = Math.cos(yaw), s = Math.sin(yaw);
    if (gpu) { gpu.draw(W * D, H * D, [a, s, Math.cos(pitch), Math.sin(pitch)], [mid[0], mid[1], zoom * 2 / W, zoom * 2 / H], [EYE, TALL, top]); g.drawImage(gpu.el, 0, 0, W, H); }
    const type = (size, bold) => { g.font = `${bold ? 700 : 500} ${size * big}px 'Pretendard Variable', sans-serif`; }, foot = at(8.5, K / 2, -top);
    const axis = (p, q, name, ticks) => { // 바닥 모서리의 화면 바깥쪽에, 앞으로 기운 지형까지 피해서 적는다
      const [a, b] = [at(...p, -top), at(...q, -top)], m = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; let n = [(a[1] - b[1]) / m, (b[0] - a[0]) / m]; if ((a[0] - foot[0]) * n[0] + (a[1] - foot[1]) * n[1] < 0) n = [-n[0], -n[1]];
      const lean = Math.max(0, ...ticks.map(([r, k]) => { const t = at(r, k, drawn(r, k)); return (t[0] - a[0]) * n[0] + (t[1] - a[1]) * n[1]; })), put = (r, k, text, gap) => { const c = at(r, k, -top), far = lean + gap * big; g.fillText(text, c[0] + n[0] * far, c[1] + n[1] * far); };
      type(13); g.fillStyle = C.dim; for (const [r, k, text] of ticks) put(r, k, text, 32); type(14, 1); g.fillStyle = C.ink; put((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, name, 62);
    };
    axis([1, nk], [16, nk], '등수', [1, 4, 8, 12, 16].map((x) => [x, nk, `${x}등`])); axis([nr, 0], [nr, K], '킬', [...Array(K + 1).keys()].map((k) => [nr, k, upTo(k, K, '')]));
    const left = at(nr, fk, 0)[0] < at(fr, nk, 0)[0] ? [nr, fk] : [fr, nk], tick = (v) => { const p = at(...left, v); return [p[0] - 24 * big, p[1]]; }; // 등락 눈금은 왼쪽 모서리
    type(13); g.fillStyle = C.dim; for (const v of marks) if (v > -top) g.fillText(signed(v), ...tick(v)); type(14, 1); g.fillStyle = C.ink; const [tx, ty] = tick(top); g.fillText('등락', tx, ty - 22 * big);
    const hidden = (r, k) => { // 눈 쪽으로 가는 길에 더 높은 지형이 있는지
      const [x, y, z] = spot(r, k, drawn(r, k)); for (let t = 0.08; t < 3.6; t += 0.04) { const i = ((z + t * a * Math.cos(pitch)) / 3 + 0.5) * NR, j = ((x + t * s * Math.cos(pitch)) / 2.1 + 0.5) * NK; if (i < 0 || j < 0 || i > NR || j > NK) return false; if (now[id(Math.round(i), Math.round(j))] / top * TALL > y + t * Math.sin(pitch) + 0.02) return true; } return false;
    };
    const pin = ([r, k], text, on) => { // 지형에 꽂은 핀과 값
      const [x, y] = at(r, k, drawn(r, k)), v = Math.round(value(r, k, me[2])), tip = y - 34 * big; g.globalAlpha = hidden(r, k) ? 0.45 : 1; g.strokeStyle = C.ink; g.lineWidth = 2 * big; trace([x, y], [x, tip]); g.stroke(); g.beginPath(); g.arc(x, y, 4.5 * big, 0, 7); g.fillStyle = on ? C.ours : C.ink; g.fill(); g.strokeStyle = '#1b292d'; g.lineWidth = 1.5 * big; g.stroke();
      type(15, 1); const say = `${text}${signed(v)}`, w = g.measureText(say).width + 20 * big, high = 28 * big; g.beginPath(); g.roundRect(Math.min(W - w - 2, Math.max(2, x - w / 2)), tip - high, w, high, high / 2); g.fillStyle = on ? C.ours : C.ink; g.fill(); g.fillStyle = '#1d2420'; g.fillText(say, Math.min(W - w / 2 - 2, Math.max(w / 2 + 2, x)), tip - high / 2 + 1); g.globalAlpha = 1;
    };
    pin(me, '', true); if (over && String(over) !== String(me)) pin(over, `${over[0]}등 ${upTo(over[1], K, '킬')} `, false);
    if (!gpu) { type(15); g.fillStyle = C.dim; g.fillText('이 기기에서는 3D를 그릴 수 없음', W / 2, H / 2); }
    show(...(over ?? me)); el.setAttribute('aria-label', `3D 예상도, ${me[0]}등 ${upTo(me[1], K, '킬')} ${upTo(me[2], TOP.assists, '어시스트')} ${signed(Math.round(value(...me)))}점`);
  }
  // 새 높이로 부드럽게 옮겨 간다
  function step() {
    frame = 0; let far = 0; for (let i = 0; i < total; i++) { const d = goal[i] - now[i]; far = Math.max(far, Math.abs(d)); now[i] += d * 0.28; } if (far < 0.3) now.set(goal);
    gpu?.load(points()); paint(); if (far >= 0.3 && el.isConnected) frame = requestAnimationFrame(step);
  }
  function fresh() {
    goal = heights(); if (!now) { now = goal.slice(); gpu?.load(points(), index()); return paint(); }
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) now.set(goal);
    show(...picked()); frame ||= requestAnimationFrame(step);
  }
  const hit = (e) => { // 화면에서 가까운 지형 점 가운데 가장 앞의 것
    const b = el.getBoundingClientRect(), x = (e.clientX - b.left) / b.width * W, y = (e.clientY - b.top) / b.height * H; let best = null;
    for (let i = 0; i <= NR; i += 4) for (let j = 0; j <= NK; j += 4) { const p = at(1 + i * 15 / NR, j * K / NK, now[id(i, j)]); if (Math.hypot(p[0] - x, p[1] - y) < 13 && (!best || p[2] > best.d)) best = { d: p[2], q: [Math.round(1 + i * 15 / NR), Math.round(j * K / NK), picked()[2]] }; }
    return best?.q ?? null;
  };
  const turn = (x, y) => { yaw += x; pitch = Math.min(1.35, Math.max(0.15, pitch + y)); paint(); };
  el.onpointerdown = (e) => { from = { x: e.clientX, y: e.clientY, far: 0 }; el.setPointerCapture(e.pointerId); };
  el.onpointermove = (e) => {
    if (from) { const x = e.clientX - from.x, y = e.clientY - from.y; from = { x: e.clientX, y: e.clientY, far: from.far + Math.abs(x) + Math.abs(y) }; if (from.far > 4) { over = null; turn(x * 0.008, y * 0.008); } return; }
    const q = hit(e); el.style.cursor = q ? 'pointer' : 'grab'; if (String(q) !== String(over)) { over = q; paint(); }
  };
  el.onpointerup = (e) => { const q = from?.far <= 4 && hit(e); from = null; if (q) { over = null; pick(q); paint(); } };
  el.onpointercancel = () => { from = null; }; el.onpointerleave = () => { if (over) { over = null; paint(); } };
  el.onkeydown = (e) => { const d = { ArrowLeft: [-0.12, 0], ArrowRight: [0.12, 0], ArrowUp: [0, -0.12], ArrowDown: [0, 0.12] }[e.key]; if (d) { e.preventDefault(); turn(...d); } };
  new ResizeObserver(() => now && paint()).observe(el);
  return { el, paint, fresh };
}
async function rpPage() {
  const all = await api('rp');
  if (all.failed) throw new Error('rp');
  const modes = [...new Set(all.map((r) => r.mode))], mine = all.find((r) => r.mine);
  let mode = mine?.mode ?? modes[0], model = fit(all.filter((r) => r.mode === mode)), tab = 'graph', sel = [6, 1, 0];
  let score = (mine ? mine.s + mine.delta : Number(localStorage.rp)) || 2500;
  const button = (label, on, go) => h('button.btn', { 'aria-pressed': on ? 'true' : 'false', onclick: () => { go(); draw(); } }, label);
  const pickScore = (v) => { score = v; localStorage.rp = v; };
  function graph() {
    if (!model) return [h('p.dim', {}, '기록이 더 쌓이면 표시')];
    const { at, exact, rows, lo, hi } = model; score = Math.min(hi, Math.max(lo, score));
    const out = h('output', { for: 'rp' }), table = h('table.heat'), line = h('.rpline'), chips = h('.chips'), read = h('.read', { 'aria-live': 'polite' });
    const cuts = [['등수', 1, 16], ['킬', 0, TOP.kills], ['어시스트', 0, TOP.assists]].map(([name, min, max], i) => { const el = h('input', { type: 'range', min, max, 'aria-label': name, oninput: () => { sel = sel.with(i, Number(el.value)); if (i === 2) solid.fresh(); else solid.paint(); } }); return { name, el }; });
    const solid = tab === 'cube' && surface({ value: (...q) => exact(score, ...q), top: Math.ceil(Math.max(exact(lo, 1, TOP.kills, TOP.assists), -exact(hi, 16, 0, 0)) / 10) * 10, picked: () => sel, pick: (q) => { sel = q; },
      show: (r, k, a) => { cuts.forEach(({ el }, i) => { el.value = sel[i]; }); const v = at(score, r, k, a); read.replaceChildren(h('span', {}, `${r}등 · ${upTo(k, TOP.kills, '킬')} · ${upTo(a, TOP.assists, '어시스트')}`), h(`b.${tone(v)}`, {}, signed(v)), h('span.dim', {}, `${score} → ${score + v}점${same(rows, r, k, a, 1).length ? '' : ' · 비슷한 기록 없음'}`)); } });
    const paint = () => { // 점수를 끄는 동안에는 그래프만 다시 그린다
      out.textContent = `${score}점 · ${tierOf(score).sub}`;
      redraw(chips, FLOORS.map(([t, f], i) => [t, Math.max(lo, f), Math.min(hi, FLOORS[i + 1]?.[1] ?? hi)]).filter(([, a, b]) => a < b).map(([t, a, b]) => h('button.btn', { 'aria-pressed': tierOf(score).tier === t ? 'true' : 'false', onclick: () => { pickScore(Math.round((a + b) / 20) * 10); bar.value = score; paint(); } }, t)));
      if (solid) return solid.fresh();
      const as = [...Array(TOP.assists + 1).keys()], ks = [...Array(TOP.kills + 1).keys()];
      redraw(table, [h('thead', {}, h('tr', {}, h('td'), as.map((a) => h('th', { scope: 'colgroup', colspan: ks.length }, upTo(a, TOP.assists, '어시')))), h('tr', {}, h('th', { scope: 'col' }, '등수'), as.map(() => ks.map((k) => h('th', { scope: 'col' }, upTo(k, TOP.kills, '킬')))))),
        h('tbody', {}, [...Array(16).keys()].map((i) => h('tr', {}, h('th', { scope: 'row' }, `${i + 1}등`), as.map((a) => ks.map((k) => {
          const v = at(score, i + 1, k, a), on = sel[0] === i + 1 && sel[1] === k && sel[2] === a;
          return h('td', {}, h(`button${same(rows, i + 1, k, a, 1).length ? '' : '.guess'}`, { style: `--v:${Math.min(100, Math.abs(v) * 1.5)}%;--c:var(--${v > 0 ? 'good' : 'foe'})`, 'aria-pressed': on ? 'true' : 'false', 'aria-label': `${i + 1}등 ${upTo(k, TOP.kills, '킬')} ${upTo(a, TOP.assists, '어시스트')} ${signed(v)}점`, onclick: () => { sel = [i + 1, k, a]; paint(); } }, signed(v)));
        })))))]);
      line.replaceChildren(h('h2', {}, `점수별 등락: ${sel[0]}등 · ${upTo(sel[1], TOP.kills, '킬')} · ${upTo(sel[2], TOP.assists, '어시스트')}`), curve());
    };
    // 고른 칸 하나를 시작 점수에 따라. 점은 실제 기록
    const curve = () => {
      const W = 860, H = 250, L = 36, T = 22, B = 26, x = (s) => L + (s - lo) / (hi - lo) * (W - L - 8), y = (v) => T + (50 - Math.max(-50, Math.min(50, v))) / 100 * (H - T - B), runs = [];
      for (let s = lo; s <= hi; s += 10) { const v = exact(s, ...sel), run = runs.at(-1); if (run && v > 0 === run.up) run.p.push([s, v]); else runs.push({ up: v > 0, p: [[s, v]] }); }
      const real = same(rows, ...sel), text = (p, t) => svg('text', p, t);
      return svg('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': `시작 점수 ${lo}점 ${signed(at(lo, ...sel))}, ${hi}점 ${signed(at(hi, ...sel))}, 실제 기록 ${real.length}판` },
        ...FLOORS.filter(([, f], i) => f < hi && (FLOORS[i + 1]?.[1] ?? Infinity) > lo).flatMap(([t, f]) => [...(f > lo ? [svg('line', { x1: x(f), x2: x(f), y1: T, y2: H - B, class: 'tier' })] : []), text({ x: Math.min(x(Math.max(f, lo)) + 5, W - 54), y: 13 }, t)]),
        ...[-40, -20, 0, 20, 40].flatMap((v) => [svg('line', { x1: L, x2: W - 8, y1: y(v), y2: y(v), class: v ? 'rule' : 'rule zero' }), text({ x: L - 6, y: y(v) + 4, 'text-anchor': 'end' }, signed(v))]),
        ...[...Array(20).keys()].map((i) => 1000 + i * 200).filter((s) => s >= lo && s <= hi).map((s) => text({ x: x(s), y: H - 8, 'text-anchor': 'middle' }, s)),
        ...real.map((r) => svg('circle', { cx: x(r.s), cy: y(r.delta), r: 4, class: r.delta > 0 ? 'up' : 'down' }, svg('title', {}, `${r.s}점에서 ${signed(r.delta)} (${r.kills}킬 ${r.assists}어시스트)`))),
        ...runs.map((run) => svg('polyline', { points: run.p.map(([s, v]) => `${x(s)},${y(v)}`).join(' '), class: run.up ? 'up' : 'down' })),
        svg('line', { x1: x(score), x2: x(score), y1: T, y2: H - B, class: 'now' }));
    };
    const bar = h('input', { type: 'range', id: 'rp', min: lo, max: hi, step: 10, oninput: () => { pickScore(Number(bar.value)); paint(); } }); bar.value = score;
    paint();
    return [h('.set', {}, h('label', { for: 'rp' }, '시작 점수'), bar, out),
      chips, solid ? [read, solid.el, h('.cuts', {}, cuts.map(({ name, el }) => h('label', {}, name, el)))] : [h('.heatbox', {}, table), line],
      h('p.dim.note', {}, `${rows.length}판으로 추정 · 오차 중간값 ${model.off}점 · 오르내림 ${Math.round(model.hit * 100)}% 일치 · 시작 점수 100점마다 ${signed(Math.round(model.per * 10) / 10)}점 · ${solid ? '끌어서 회전' : '흐린 칸은 비슷한 기록 없음 · 점은 실제 기록'}`)];
  }
  const steps = () => [h('table.rpgrid.cmp', {}, h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, '단계'), h('th', { scope: 'col' }, '판'), RANKS.map((rk) => h('th', { scope: 'col' }, rk[0])), h('th', { scope: 'col' }, '오르는 등수'))),
    h('tbody', {}, bands(all.filter((r) => r.mode === mode)).map((b) => {
      const c = cut(b.rows), whole = c.all === 'up' ? `${c.rank}등도 오름` : c.all === 'down' ? '모두 떨어짐' : `${c.rank}등까지`;
      return h('tr', {}, h('th', { scope: 'row' }, b.sub), h('td', {}, b.rows.length), byRank(b.rows).map((v) => h('td', { class: tone(v) }, signed(v))), h('td', {}, whole));
    }))), h('p.dim.note', {}, '판을 시작할 때 점수 기준 · 실제 등락 평균')];
  const draw = () => app.replaceChildren(h('.list.rp', {},
    h('header', {}, h('a.btn', { href: listHref() }, '← 매치 목록'), h('h1', {}, '점수 기준표'),
      modes.length > 1 && h('select', { 'aria-label': '모드', onchange: (e) => { mode = e.target.value; model = fit(all.filter((r) => r.mode === mode)); draw(); } }, modes.map((m) => h('option', { value: m, selected: m === mode }, MODES[m] ?? m))),
      button('등락 그래프', tab === 'graph', () => { tab = 'graph'; }), button('3D 예상도', tab === 'cube', () => { tab = 'cube'; }), button('단계별 비교', tab === 'steps', () => { tab = 'steps'; })),
    !all.length ? h('p.dim', {}, '이번 시즌 기록 없음') : tab === 'steps' ? steps() : graph()));
  draw();
}

class View {
  constructor(m, row, at, habits) {
    stop();
    Object.assign(this, { m, habits, clans: {}, rows: new Map(), outs: new Set(), fell: new Map(), open: null, pics: {}, tiers: new Map(), rps: new Map(), t: at ?? 0, rate: startRate(), playing: false, tab: '타임라인', show: startShow(), tool: null, draw: [], pick: null, follow: false, fight: null, film: null, live: new AbortController() });
    this.ours = row?.info?.team ?? m.teams[0].id; if (SAVED) this.tiers = new Map(SAVED.tiers);
    this.build(); this.setTeam(this.ours, at === undefined); this.loadClans();
    const on = { signal: this.live.signal };
    this.watch = new ResizeObserver(() => { this.fit(); this.paint(); }); this.watch.observe(this.box); this.watch.observe(this.tl); addEventListener('resize', () => { this.fit(); this.paint(); }, on);
    document.addEventListener('keydown', (e) => this.key(e), on);
    // 선수 장비 카드: 넓은 화면은 왼쪽 팀 목록 아래 빈 칸, 폰은 지도 위
    const place = () => (WIDE.matches ? this.left.append(this.card) : this.filmBox.before(this.card)); place(); WIDE.addEventListener('change', place, on);
    view = this; stop = () => { view = null; this.live.abort(); this.watch.disconnect(); cancelAnimationFrame(this.raf); this.film?.close(); stop = () => {}; };
    const tube = localStorage.getItem(`tube:${m.id}`); if (tube) this.openTube(tube);
    if (m.mapFile) { this.img = new Image(); this.img.onload = () => this.paint(); this.img.src = `maps/${m.mapFile}.webp`; }
  }
  build() {
    const { m } = this, toggle = (k, text, on) => h('button.btn', { 'aria-pressed': this.show[k], onclick: (e) => { this.show[k] = !this.show[k]; e.currentTarget.setAttribute('aria-pressed', this.show[k]); if (this.show[k]) on?.(); this.paint(); } }, text);
    const tool = (k, text) => h('button.btn', { 'data-tool': k, 'aria-pressed': false, onclick: () => this.setTool(k) }, text);
    this.cv = h('canvas', { 'aria-label': '매치 지도' }); this.tl = h('canvas', { role: 'slider', tabindex: 0, 'aria-label': '매치 시간' });
    this.box = h('.map', {}, this.cv);
    this.tools = h('.tools', {}, ...LAYERS.map(([k, text]) => toggle(k, text, k === 'route' ? () => this.wide() : undefined)), (this.followBtn = h('button.btn', { 'aria-pressed': false, onclick: () => this.setFollow(!this.follow) }, '팀 고정')), tool('pen', '그리기'), (this.wipe = h('button.btn', { hidden: true, onclick: () => { this.draw = []; this.wipe.hidden = true; this.paint(); } }, '그림 지우기')), tool('rule', '거리'), gear());
    this.card = h('.card', { hidden: true }); this.filmBox = h('.film', { hidden: true }); this.filmBar = this.filmGrip(); this.vs = h('.vs');
    this.teamsEl = h('.teams'); this.squad = h('.squad'); this.pane = h('.pane'); this.tabs = h('.tabs', { role: 'tablist' });
    const more = h('button.more-teams', { 'aria-expanded': false, onclick: () => { const on = this.left.classList.toggle('all'); more.setAttribute('aria-expanded', on); more.textContent = on ? '접기' : `${m.teams.length}팀 모두 보기`; } }, `${m.teams.length}팀 모두 보기`);
    this.left = h('.left', {}, h('header.event', {}, SAVED && !DESK.home ? h('button.back', { onclick: () => DESK.open() }, '열기') : h('a.back', SAVED ? { href: '#', onclick: (e) => { e.preventDefault(); DESK.home(); } } : { href: listHref() }, h('b', { 'aria-hidden': 'true' }, '‹'), '목록'), h('div', {}, h('small', {}, `${MODES[m.mode] ?? m.mode} ${TYPES[m.type] ?? ''} · ${new Date(m.at).toLocaleString('ko-KR', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })}`), h('h1', {}, m.mapName), !DESK && h('button.save', { onclick: (e) => this.save(e.currentTarget) }, '다운로드'), h('button.save.share', { title: '지금 장면을 디스코드 #배그전적에', onclick: () => this.share() }, '공유'))),
      h('.thead', {}, ['#', '팀', '생존', '점수', '킬', '어시', '기절'].map((x) => h('span', {}, x))), this.teamsEl, m.teams.length > 8 && more);
    this.clock = h('b'); this.phase = h('span.phase'); this.liveTeams = h('b'); this.livePlayers = h('b'); this.playBtn = h('button.btn.main', { title: 'Space 재생, ←→ 5초(Shift 30초), N/P 다음·이전 장면', onclick: () => this.play(!this.playing), 'aria-label': '재생' }, '재생');
    this.rateBtn = h('button.btn', { 'aria-label': '재생 속도', onclick: () => { this.setRate(this.rate * 2 > (this.film?.v.max ?? 16) ? 1 : this.rate * 2); this.syncFilm(); } }, `${this.rate}배`);
    this.foot = h('footer.time', {}, h('.play', {}, (this.now = h('output')), this.playBtn, this.rateBtn), this.tl);
    app.replaceChildren(h('.game-view', {}, this.box, this.left, this.vs, h('.clk', {}, this.phase, h('span', {}, '시간 ', this.clock), h('span', {}, '남은 팀 ', this.liveTeams), h('span', {}, '남은 인원 ', this.livePlayers)), (this.aside = h('aside.side', {}, this.tabs, this.pane)), this.card, this.filmBox, this.tools, this.squad, this.foot));
    this.pointer();
  }
  // 보고 있는 팀과 장면을 디스코드 전적 채널에. 앱에는 로그인이 없어 브라우저에서 이어서 한다
  async share() {
    const { m } = this, at = Math.max(0, Math.round(this.t / 10)), whose = m.players.find((p) => p.t === this.team && p.a.startsWith('account.'))?.a;
    if (DESK) return globalThis.open(`${SITE}/#${m.id}@${at}~${whose ?? ''}~share`);
    if (!confirm('디스코드 #배그전적에 지금 장면 공유')) return;
    const r = await api(`share/${m.id}`, { method: 'POST', body: JSON.stringify({ at, whose }) }).catch(() => ({ failed: 0 }));
    toast(r.failed === undefined ? '공유함' : r.failed === 429 ? '잠시 후 다시' : '공유 실패');
  }
  // PC 앱으로 여는 판 파일. 이 화면에서 본 것(습관·티어·클랜)도 담는다
  async save(btn) {
    btn.disabled = true;
    await saveFile(this.m.id, null, { habits: this.habits, level: this.level, clans: this.clans, tiers: [...this.tiers] });
    btn.disabled = false;
  }
  // 클랜 이름은 봇이 천천히 모은다. 아직이면 1분마다 다시 묻는다
  async loadClans(tries = 20) {
    const r = await api('clans', { method: 'POST', body: JSON.stringify(this.m.players.map((p) => p.a).filter((a) => a.startsWith('account.'))) }).catch(() => ({}));
    if (this.live.signal.aborted) return;
    this.clans = r.names ?? this.clans; this.paint(true);
    if (r.wait && tries) setTimeout(() => this.live.signal.aborted || this.loadClans(tries - 1), 60_000);
  }
  setTeam(id, jump = false) {
    const { m } = this;
    Object.assign(this, { team: id, mates: m.teams.find((x) => x.id === id).members, fights: fights(m, id), rots: rotations(m, id), fight: null, stats: null });
    this.mom = moments(m, id, this.fights, this.rots);
    if (jump) this.t = Math.max(0, (this.fights.find((f) => !f.small)?.t0 ?? 900) - 100);
    this.fit(); this.home(); this.side(); this.paint(true);
  }
  color(i) { return this.mates.includes(i) ? C.ours : TEAMS[(this.m.players[i].r - 1) % TEAMS.length]; }
  // ── 시간 ──
  seek(t, keep) { this.t = Math.max(0, Math.min(this.m.end, t)); if (!keep) this.syncFilm(true); this.paint(); }
  setRate(r) { this.rate = r; this.rateBtn.textContent = `${r}배`; }
  play(on) {
    this.playing = on; this.playBtn.textContent = on ? '정지' : '재생'; this.playBtn.setAttribute('aria-label', on ? '정지' : '재생'); this.last = performance.now(); this.syncFilm();
    if (on && this.t >= this.m.end) this.t = 0;
    this.paint();
  }
  key(e) {
    if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || e.metaKey || e.ctrlKey || e.altKey) return;
    if (document.querySelector('dialog[open]')) return;
    const step = e.shiftKey ? 300 : 50;
    if (e.key === 'f' && document.fullscreenEnabled) return full();
    if (e.key === ' ' && e.target.tagName !== 'BUTTON') { e.preventDefault(); this.play(!this.playing); }
    else if (e.key === 'ArrowLeft') this.seek(this.t - step); else if (e.key === 'ArrowRight') this.seek(this.t + step);
    else if ((e.key === '[' || e.key === ']' || e.key === '{' || e.key === '}') && this.film) this.nudge((e.key === '[' || e.key === '{' ? -1 : 1) * (e.shiftKey ? 10 : 1));
    else if (e.key === 'n' || e.key === 'p') { const l = this.mom.flatMap((x) => [x, ...(x.log ?? [])]).sort((a, b) => a.t - b.t).filter((x) => (e.key === 'n' ? x.t > this.t + 31 : x.t < this.t - 1)), x = e.key === 'n' ? l[0] : l.at(-1); if (x) this.seek(x.t - 30); }
  }
  paint(all) {
    if (all) this.full = true;
    this.raf ??= requestAnimationFrame((now) => {
      this.raf = null;
      if (this.playing) {
        // 영상을 맞춰 두었으면 영상 시간을 따른다
        if (this.film?.offset !== undefined && this.film.offset !== null && !this.film.v.paused) this.t = this.film.v.currentTime * 10 + this.film.offset;
        else this.t += (now - this.last) / 100 * this.rate;
        this.last = now;
        if (this.t >= this.m.end) { this.t = this.m.end; this.play(false); }
        this.paint();
      }
      this.frame();
    });
  }
  frame() {
    const s = Math.floor(this.t / 10);
    this.drawMap(); this.drawTime(); this.clock.textContent = this.now.textContent = clock(this.t);
    this.tl.setAttribute('aria-valuenow', s); this.tl.setAttribute('aria-valuemax', Math.floor(this.m.end / 10)); this.tl.setAttribute('aria-valuetext', clock(this.t));
    if (this.sec !== s || this.full) { this.sec = s; this.full = false; this.drawTeams(); this.drawVs(); this.drawSquad(); this.drawCard(); this.mark(); }
  }
  // ── 지도 ──
  fit() {
    // 1920×1080에서 보던 배치를 창 크기에 맞춰 통째로 줄이고 설정의 배율을 곱한다. 패널이 서로 겹칠 만큼은 키우지 않는다. 앱에서는 보기 > 확대가 먹도록 창의 바깥 크기로 잰다
    const [W, H] = DESK ? [outerWidth, outerHeight] : [innerWidth, innerHeight]; this.scale = innerWidth > 760 ? Math.min(innerWidth / 1000, innerHeight / 620, Math.max(0.68, Math.min(1, W / 1920, H / 1080)) * ui()) : 1;
    this.cv.closest('.game-view').style.setProperty('--z', this.scale); if (this.film) this.placeFilm(); // 배율이 바뀐 뒤에 영상 창 자리를 다시 잡는다
    const d = this.dpr = (devicePixelRatio || 1) * this.scale;
    for (const c of [this.cv, this.tl]) { const w = Math.round(c.clientWidth * d), hh = Math.round(c.clientHeight * d); if (c.width !== w || c.height !== hh) { c.width = w; c.height = hh; } }
    this.cam ??= { x: this.m.size / 2, y: this.m.size / 2, z: 0.05 };
  }
  // 그 자리가 패널에 가리지 않는 곳의 가운데에 오게 본다
  look(x, y, z) {
    const w = this.cv.clientWidth, hh = this.cv.clientHeight, a = this.left.offsetLeft + this.left.offsetWidth, b = innerWidth > 760 ? this.aside.offsetLeft : w;
    this.cam = { x: x - ((a + b) / 2 - w / 2) / z, y: y - (this.tools.offsetTop / 2 - hh / 2) / z, z };
  }
  // 지금 팀과 다음 원이 같이 보이게
  home() {
    const l = this.mates.filter((i) => this.m.alive(i, this.t)), c = this.m.center(l.length ? l : this.mates, this.t), w = this.cv.clientWidth || 600, hh = this.cv.clientHeight || 400;
    if (c) this.look(c.x, c.y, Math.min(w, hh) / 900);
  }
  // 우리 팀이 착지한 뒤 다닌 길
  path(i) { const { m } = this; return m.lives[i].map(([a, b], n) => m.tracks[i].filter((q) => q.t >= (n ? a : m.landed[i]) && q.t <= b)); }
  // 전체 경로가 다 보이게
  wide() {
    const l = this.mates.flatMap((i) => this.path(i).flat()), xs = l.map((q) => q.x), ys = l.map((q) => q.y); if (!l.length) return;
    const [a, b, c, d] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)], side = innerWidth > 760 ? this.aside.offsetLeft - this.left.offsetWidth : this.cv.clientWidth;
    this.setFollow(false); this.look((a + b) / 2, (c + d) / 2, Math.min(side / (b - a + 500), this.cv.clientHeight * 0.7 / (d - c + 500), 1));
  }
  setFollow(on) { this.follow = on; this.followBtn.setAttribute('aria-pressed', on); this.paint(); }
  setTool(k) {
    this.tool = this.tool === k ? null : k; this.rule = null;
    for (const b of this.tools.querySelectorAll('[data-tool]')) b.setAttribute('aria-pressed', b.dataset.tool === this.tool);
    this.cv.classList.toggle('tool', !!this.tool);
    if (this.tool === 'pen') this.play(false);
    this.paint();
  }
  at(e) { const { clientWidth: w, clientHeight: hh } = this.cv, r = this.cv.getBoundingClientRect(), px = (e.clientX - r.left) * w / r.width, py = (e.clientY - r.top) * hh / r.height; return { px, py, x: (px - w / 2) / this.cam.z + this.cam.x, y: (py - hh / 2) / this.cam.z + this.cam.y }; }
  zoom(f, e) { const a = this.at(e), lo = Math.min(this.cv.clientWidth, this.cv.clientHeight) / this.m.size * 0.8; this.cam.z = Math.max(lo, Math.min(6, this.cam.z * f)); const b = this.at(e); this.cam.x += a.x - b.x; this.cam.y += a.y - b.y; this.paint(); }
  pointer() {
    const { cv, tl } = this, down = new Map(); let moved = 0, pinch = 0;
    cv.addEventListener('wheel', (e) => { e.preventDefault(); this.zoom(Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0018)), e); }, { passive: false });
    cv.addEventListener('pointerdown', (e) => { cv.setPointerCapture(e.pointerId); down.set(e.pointerId, e); moved = 0; pinch = 0; const p = this.at(e); if (this.tool === 'pen' && down.size === 1) this.draw.push([Math.round(p.x), Math.round(p.y)]); if (this.tool === 'rule') this.rule = [p, p]; });
    cv.addEventListener('pointermove', (e) => {
      const was = down.get(e.pointerId);
      if (!was) return;
      down.set(e.pointerId, e); moved += Math.abs(e.clientX - was.clientX) + Math.abs(e.clientY - was.clientY);
      if (down.size === 2) { const [a, b] = [...down.values()], d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); if (pinch) this.zoom(d / pinch, { clientX: (a.clientX + b.clientX) / 2, clientY: (a.clientY + b.clientY) / 2 }); pinch = d; return; }
      const p = this.at(e);
      if (this.tool === 'pen') { const l = this.draw.at(-1), n = l.length; if (Math.hypot(l[n - 2] - p.x, l[n - 1] - p.y) * this.cam.z > 4) l.push(Math.round(p.x), Math.round(p.y)); }
      else if (this.tool === 'rule') this.rule[1] = p;
      else { if (this.follow && moved > 6) this.setFollow(false); this.cam.x -= (e.clientX - was.clientX) / this.cam.z / this.scale; this.cam.y -= (e.clientY - was.clientY) / this.cam.z / this.scale; }
      this.paint();
    });
    const up = (e) => { if (!down.delete(e.pointerId)) return; if (this.tool === 'pen') { if (this.draw.at(-1)?.length < 4) this.draw.pop(); this.wipe.hidden = !this.draw.length; } else if (!this.tool && moved < 6) this.choose(this.at(e)); this.paint(); };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    const to = (e) => { const r = tl.getBoundingClientRect(); this.seek((e.clientX - r.left) / r.width * this.m.end); };
    tl.addEventListener('pointerdown', (e) => { tl.setPointerCapture(e.pointerId); tl.drag = true; to(e); }); tl.addEventListener('pointermove', (e) => { if (tl.drag) to(e); });
    for (const k of ['pointerup', 'pointercancel']) tl.addEventListener(k, () => { tl.drag = false; });
  }
  choose(p) {
    let best = null, d = 18 / this.cam.z;
    this.m.players.forEach((_, i) => { if (!this.m.alive(i, this.t)) return; const q = this.m.pos(i, this.t), r = q && Math.hypot(q.x - p.x, q.y - p.y); if (r < d) { d = r; best = i; } });
    this.pick = best; this.drawSquad(); this.drawCard();
  }
  drawMap() {
    const { m, t, cv } = this, g = cv.getContext('2d'), d = this.dpr, w = cv.width / d, hh = cv.height / d;
    if (this.follow) { const l = this.mates.filter((i) => m.alive(i, t)), c = l.length && m.center(l, t); if (c) this.look(c.x, c.y, this.cam.z); }
    const { cam } = this, z = cam.z, X = (x) => (x - cam.x) * z + w / 2, Y = (y) => (y - cam.y) * z + hh / 2, ring = (c, r) => { g.beginPath(); g.arc(X(c.x), Y(c.y), Math.max(0, r) * z, 0, 7); };
    g.setTransform(d, 0, 0, d, 0, 0); g.fillStyle = '#0f1a1d'; g.fillRect(0, 0, w, hh);
    if (this.img?.complete && this.img.naturalWidth) g.drawImage(this.img, X(0), Y(0), m.size * z, m.size * z);
    const zone = m.zone(t);
    if (zone) {
      g.beginPath(); g.rect(0, 0, w, hh); g.moveTo(X(zone.b.x) + Math.max(0, zone.b.r) * z, Y(zone.b.y)); g.arc(X(zone.b.x), Y(zone.b.y), Math.max(0, zone.b.r) * z, 0, -7, true); g.fillStyle = 'rgb(29 73 255 / .4)'; g.fill();
      ring(zone.b, zone.b.r); g.strokeStyle = C.blue; g.lineWidth = 2.5; g.stroke();
      if (zone.w) { ring(zone.w, zone.w.r); g.strokeStyle = '#fff'; g.lineWidth = 2; g.stroke(); }
      if (zone.red) { ring(zone.red, zone.red.r); g.fillStyle = 'rgb(230 60 40 / .25)'; g.fill(); }
    }
    const text = (s, x, y, color, size = 13, align = 'center') => { g.font = `600 ${size}px 'Pretendard Variable', 'IBM Plex Sans KR', sans-serif`; g.textAlign = align; g.lineWidth = 3.5; g.lineJoin = 'round'; g.strokeStyle = 'rgb(15 26 29 / .9)'; g.strokeText(s, x, y); g.fillStyle = color; g.fillText(s, x, y); };
    // 이름표: 팀 색 바탕에 번호·이름·체력. 겹치면 우리 팀은 위로 올리고, 적은 생략한다(크게 보면 나온다)
    const boxes = [], free = (b) => !boxes.some((o) => b[0] < o[1] && b[1] > o[0] && b[2] < o[3] && b[3] > o[2]);
    const plate = (i, x, y, color, hp, down, must) => {
      g.font = "600 13.5px 'Pretendard Variable', 'IBM Plex Sans KR', sans-serif"; const s = `${m.team[i]} ${m.name(i)}`, W = Math.max(58, g.measureText(s).width + 12), H = 22, tip = y; y -= H + 6;
      const b = () => [x - W / 2 - 1, x + W / 2 + 1, y - 1, y + H + 1];
      if (!free(b()) && !must) return;
      for (let k = 0; k < 8 && !free(b()); k++) y -= H + 3;
      boxes.push(b());
      g.save(); g.shadowColor = 'rgb(0 0 0 / .75)'; g.shadowBlur = 5; g.shadowOffsetY = 1; g.fillStyle = color; g.fillRect(x - W / 2, y, W, H); g.restore(); g.strokeStyle = 'rgb(9 13 20 / .9)'; g.lineWidth = 1.5; g.strokeRect(x - W / 2, y, W, H); g.globalAlpha = 0.94; g.fillStyle = color; g.fillRect(x - W / 2, y, W, H); g.beginPath(); g.moveTo(x - 4, y + H); g.lineTo(x + 4, y + H); g.lineTo(x, Math.max(y + H + 5, tip)); g.fill(); g.globalAlpha = 1;
      g.fillStyle = '#111820'; g.textAlign = 'left'; g.fillText(s, x - W / 2 + 6, y + 13.5);
      g.fillStyle = 'rgb(9 13 20 / .55)'; g.fillRect(x - W / 2 + 3, y + H - 5, W - 6, 3); g.fillStyle = down ? '#d3170a' : '#fff'; g.fillRect(x - W / 2 + 3, y + H - 5, (W - 6) * (down ? 1 : Math.max(0, hp) / 100), 3);
    };
    for (const [at, x, y] of m.drops) if (at <= t) { g.fillStyle = '#d8483a'; g.strokeStyle = '#fff'; g.lineWidth = 1.5; g.fillRect(X(x) - 5, Y(y) - 5, 10, 10); g.strokeRect(X(x) - 5, Y(y) - 5, 10, 10); }
    if (this.show.dead) for (const k of m.kills) if (k[0] <= t) { const p = m.pos(k[3], k[0] - 1); if (!p) continue; const x = X(p.x), y = Y(p.y); g.strokeStyle = this.color(k[3]); g.lineWidth = 2; g.beginPath(); g.moveTo(x - 4, y - 4); g.lineTo(x + 4, y + 4); g.moveTo(x + 4, y - 4); g.lineTo(x - 4, y + 4); g.stroke(); }
    const after = [];
    // 전체 경로: 고른 사람이 우리 팀이면 그 사람만. 동그라미는 교전, P는 그 페이즈 서클이 나온 때
    if (this.show.route) {
      g.lineJoin = 'round';
      for (const i of this.mates.includes(this.pick) ? [this.pick] : this.mates) for (const l of this.path(i)) { g.beginPath(); l.forEach((q, k) => g[k ? 'lineTo' : 'moveTo'](X(q.x), Y(q.y))); g.strokeStyle = this.color(i); g.globalAlpha = 0.85; g.lineWidth = 2; g.stroke(); g.globalAlpha = 1; }
      const tag = (p, s, color) => { const x = X(p.x), y = Y(p.y), b = [x - 20, x + 20, y - 22, y - 6]; g.beginPath(); g.arc(x, y, 5, 0, 7); g.fillStyle = color; g.fill(); g.strokeStyle = '#14201f'; g.lineWidth = 1.5; g.stroke(); after.push(() => { if (free(b)) { boxes.push(b); text(s, x, y - 9, color); } }); };
      for (const f of this.fights) if (!f.small) tag(f.at, clock(f.t0), C.foe);
      for (const c of m.circles) { const l = this.mates.filter((i) => m.alive(i, c.t) && m.landed[i] <= c.t), p = l.length && m.center(l, c.t); if (p) tag(p, `P${c.n}`, '#ffffff'); }
    }
    if (this.show.trail) for (const i of [...this.mates, ...(this.pick !== null && !this.mates.includes(this.pick) ? [this.pick] : [])]) {
      const tr = m.tracks[i], from = Math.max(upto(tr, t - 900, (q) => q.t), 0), to = upto(tr, t, (q) => q.t);
      if (to < 1) continue;
      g.beginPath(); for (let k = from; k <= to; k++) g[k === from ? 'moveTo' : 'lineTo'](X(tr[k].x), Y(tr[k].y));
      const now = m.pos(i, t); g.lineTo(X(now.x), Y(now.y)); g.strokeStyle = this.color(i); g.globalAlpha = 0.75; g.lineWidth = 2; g.stroke(); g.globalAlpha = 1;
    }
    if (this.show.shot) {
      const span = Math.max(8, this.playing ? this.rate * 3 : 10);
      for (let k = upto(m.shots, t, (s) => s[0]); k >= 0 && m.shots[k][0] > t - span; k--) { const p = m.pos(m.shots[k][1], m.shots[k][0]); if (!p) continue; g.beginPath(); g.arc(X(p.x), Y(p.y), 13, 0, 7); g.strokeStyle = 'rgb(255 255 255 / .55)'; g.lineWidth = 1.5; g.stroke(); }
      for (let k = upto(m.dmg, t, (s) => s[0]); k >= 0 && m.dmg[k][0] > t - span; k--) { const [at, a, v] = m.dmg[k]; if (!m.foe(a, v)) continue; const p = m.pos(a, at), q = m.pos(v, at); g.beginPath(); g.moveTo(X(p.x), Y(p.y)); g.lineTo(X(q.x), Y(q.y)); g.strokeStyle = this.color(a); g.lineWidth = this.mates.includes(a) || this.mates.includes(v) ? 2.5 : 1.5; g.stroke(); }
    }
    if (this.show.nade) for (let k = upto(m.throws, t, (s) => s[0]); k >= 0 && m.throws[k][0] > t - SMOKE; k--) {
      const [at, who, item, bt, bx, by, end] = m.throws[k], id = m.strings[item], p = m.pos(who, at), span = Math.max(20, this.playing ? this.rate * 5 : 20), smoke = /Smoke/.test(id);
      if (!p || (z <= 0.25 && !this.mates.includes(who)) || t > (bt ? end + span : at + (smoke ? SMOKE : 40))) continue;
      const x = X(p.x), y = Y(p.y), u = X(bx), v = Y(by), color = /Molotov/.test(id) ? '#ff9a3c' : /Bluezone/.test(id) ? C.blue : '#ff5340';
      if (bt) { // 던진 곳 → 터진 곳(다친 사람 자리로 어림)
        const far = Math.min(1, (t - at) / Math.max(1, bt - at)); g.beginPath(); g.moveTo(x, y); g.lineTo(x + (u - x) * far, y + (v - y) * far); g.setLineDash([6, 5]); g.strokeStyle = color; g.lineWidth = 2; g.stroke(); g.setLineDash([]);
        if (t >= bt) { g.beginPath(); g.arc(u, v, Math.max(12, /Molotov/.test(id) ? 0 : 10 * z), 0, 7); g.fillStyle = `${color}40`; g.fill(); g.stroke(); }
        after.push(() => this.badge(g, id, x + (u - x) * far, y + (v - y) * far));
      } else after.push(() => this.badge(g, id, x + 16, y + 18, smoke ? 1 - (t - at) / SMOKE : null));
    }
    const order = m.players.map((_, i) => i).sort((a, b) => this.mates.includes(a) - this.mates.includes(b));
    for (const i of order) {
      const pl = m.players[i];
      if (!m.alive(i, t)) continue;
      const p = m.pos(i, t); if (!p) continue;
      const x = X(p.x), y = Y(p.y); if (x < -40 || y < -40 || x > w + 40 || y > hh + 40) continue;
      const mine = this.mates.includes(i), down = m.down(i, t), ride = down ? null : m.ride(i, t), r = ride ? 14 : mine ? 8 : 7, color = this.color(i);
      if (ride) { g.save(); g.translate(x, y); g.lineJoin = 'round'; g.strokeStyle = '#14201f'; g.lineWidth = 3.5; g.stroke(ICONS[ride][0]); g.fillStyle = color; g.fill(ICONS[ride][0]); g.fillStyle = '#14201f'; g.fill(ICONS[ride][1]); g.restore(); }
      else { g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = down ? 'rgb(15 26 29 / .85)' : color; g.fill(); g.strokeStyle = down ? color : '#14201f'; g.lineWidth = down ? 2.5 : 1.5; g.stroke(); }
      if (ride && p.hp < 100) { g.fillStyle = '#14201f'; g.fillRect(x - 13, y + 9, 26, 5); g.fillStyle = p.hp < 40 ? '#ff5340' : '#fff'; g.fillRect(x - 12, y + 10, 24 * p.hp / 100, 3); }
      else if (!down && p.hp < 100) { g.beginPath(); g.arc(x, y, r + 3.5, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * p.hp / 100); g.strokeStyle = p.hp < 40 ? '#ff5340' : '#fff'; g.lineWidth = 2; g.stroke(); }
      if (i === this.pick) { g.beginPath(); g.arc(x, y, r + 8, 0, 7); g.strokeStyle = '#fff'; g.lineWidth = 2; g.stroke(); }
      if (ride) text(m.team[i], x + 17, y + 4, color, 12, 'left');
      else if (!mine || z < 0.25) { g.font = "700 11px 'Pretendard Variable', 'IBM Plex Sans KR', sans-serif"; g.textAlign = 'center'; g.fillStyle = down ? color : '#1d2420'; g.fillText(m.team[i], x, y + 4); }
      if (this.show.name && (mine || z > 0.55 || i === this.pick)) after[mine || i === this.pick ? 'unshift' : 'push'](() => plate(i, x, y - (ride ? 13 : 10), color, p.hp, down, mine || i === this.pick));
    }
    for (const f of after) f();
    for (const p of this.draw) { g.beginPath(); for (let k = 0; k < p.length; k += 2) g[k ? 'lineTo' : 'moveTo'](X(p[k]), Y(p[k + 1])); g.strokeStyle = C.ours; g.lineWidth = 3.5; g.lineJoin = g.lineCap = 'round'; g.stroke(); }
    if (this.rule) { const [a, b] = this.rule; g.beginPath(); g.moveTo(X(a.x), Y(a.y)); g.lineTo(X(b.x), Y(b.y)); g.strokeStyle = '#fff'; g.lineWidth = 2; g.stroke(); text(m1(Math.hypot(a.x - b.x, a.y - b.y)), X(b.x), Y(b.y) - 12, '#fff', 15); }
    const unit = [50, 100, 200, 500, 1000, 2000].find((u) => u * z > 60) ?? 2000; const bx = Math.min(w, this.tools.offsetLeft + this.tools.offsetWidth) - 4, by = this.tools.offsetTop - (innerWidth > 760 ? 14 : 10); g.fillStyle = '#fff'; g.fillRect(bx - unit * z, by, unit * z, 3); text(unit >= 1000 ? `${unit / 1000}km` : `${unit}m`, bx, by - 6, '#fff', 12, 'right');
  }
  // ── 시간 막대: 위는 준 피해, 아래는 받은 피해 ──
  drawTime() {
    const { m, tl } = this, g = tl.getContext('2d'), d = this.dpr, w = tl.width / d, hh = tl.height / d, X = (t) => t / m.end * w, mid = 20 + (hh - 34) / 2, half = (hh - 34) / 2;
    if (this.wave?.team !== this.team) {
      const n = 240, up = new Float32Array(n), dn = new Float32Array(n);
      for (const f of this.fights) for (const e of f.ev) if (e.k === 'hit') (this.mates.includes(e.a) ? up : dn)[Math.min(n - 1, Math.floor(e.t / m.end * n))] += e.n;
      const ends = m.teams.map((x) => Math.max(...x.members.map((i) => m.lives[i].at(-1)[1]))).sort((a, b) => a - b);
      this.wave = { team: this.team, n, up, dn, top: Math.max(100, ...up, ...dn), ends };
    }
    const { n, up, dn, top, ends } = this.wave;
    g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, hh);
    // 남은 팀 수(뒤 배경 계단)
    g.beginPath(); g.moveTo(0, hh); let left = ends.length; g.lineTo(0, 20); for (const e of ends) { const y = (k) => hh - (hh - 20) * k / ends.length; g.lineTo(X(e), y(left)); left--; g.lineTo(X(e), y(left)); } g.lineTo(w, hh); g.fillStyle = 'rgb(255 255 255 / .08)'; g.fill();
    g.font = "500 12.5px 'Pretendard Variable', 'IBM Plex Sans KR', sans-serif"; g.textAlign = 'left';
    for (const c of m.circles) { const a = X(c.from ?? c.t), b = X(c.to ?? m.end); g.fillStyle = '#1d49ff'; if (c.from !== null) g.fillRect(a, 2, b - a, 14); g.fillStyle = '#fff'; g.fillRect(X(c.t), 2, 1.5, 14); g.fillText(c.n, X(c.t) + 5, 13); }
    for (const f of this.fights) if (!f.small) { g.fillStyle = f === this.fight ? 'rgb(255 255 255 / .2)' : 'rgb(255 255 255 / .07)'; g.fillRect(X(f.t0) - 2, 20, Math.max(4, X(f.t1) - X(f.t0) + 4), hh - 34); }
    g.fillStyle = 'rgb(255 255 255 / .3)'; g.fillRect(0, mid, w, 1);
    for (let i = 0; i < n; i++) { const x = i / n * w, bw = Math.max(1, w / n - 1); if (up[i]) { g.fillStyle = C.ours; const v = Math.max(2, Math.sqrt(up[i] / top) * half); g.fillRect(x, mid - v, bw, v); } if (dn[i]) { g.fillStyle = C.foe; const v = Math.max(2, Math.sqrt(dn[i] / top) * half); g.fillRect(x, mid + 1, bw, v); } }
    for (const k of m.kills) if (this.mates.includes(k[3])) { const x = X(k[0]), y = hh - 7; g.strokeStyle = C.foe; g.lineWidth = 2; g.beginPath(); g.moveTo(x - 3.5, y - 3.5); g.lineTo(x + 3.5, y + 3.5); g.moveTo(x + 3.5, y - 3.5); g.lineTo(x - 3.5, y + 3.5); g.stroke(); }
    g.fillStyle = '#fff'; g.fillRect(X(this.t) - 1, 0, 2, hh);
  }
  drawTeams() {
    const { m, t } = this, ph = m.phase(t), state = (i) => (!m.alive(i, t) ? '.dead' : m.down(i, t) ? '.down' : '');
    this.phase.hidden = !ph; if (ph) { this.phase.classList.toggle('move', ph.move); this.phase.replaceChildren(`페이즈 ${ph.n} `, h('b', {}, ph.left === null ? '' : clock(ph.left))); this.phase.title = ph.move ? '자기장이 멈출 때까지' : '자기장이 움직일 때까지'; }
    const hp = (i) => (!m.alive(i, t) ? 0 : m.down(i, t) ? 100 : Math.max(0, m.pos(i, t)?.hp ?? 0)), live = (l) => l.filter((i) => m.alive(i, t)).length, all = m.tally(t), kad = (l) => ['k', 'a', 'd'].map((c) => h('span', {}, all[l[0]][c] === null ? '-' : l.reduce((n, i) => n + all[i][c], 0)));
    this.liveTeams.textContent = m.teams.filter((x) => live(x.members)).length; this.livePlayers.textContent = live(m.players.map((_, i) => i));
    const rows = m.standings(t), order = rows.map((x) => x.id).join(), moved = this.order && this.order !== order && !calm.matches, was = moved && rows.map((x) => this.rows.get(x.id).getBoundingClientRect().top);
    // 재생하다가 막 탈락한 팀에만 ELIMINATED를 띄운다(시간을 건너뛴 것은 빼고)
    const near = this.playing && t >= this.seenAt && t - this.seenAt < 50 && !calm.matches, now = performance.now(); this.seenAt = t;
    for (const x of rows) {
      const out = x.out && !live(x.members);
      if (out && near && !this.outs.has(x.id)) this.fell.set(x.id, now);
      if (!out || now - this.fell.get(x.id) > 2000) this.fell.delete(x.id);
      this.outs[out ? 'add' : 'delete'](x.id);
    }
    // 팀마다 줄을 그대로 두고 차례(order)만 바꾼다. 팀을 누르면 그 팀으로 바꾸고 선수를 펼친다. 펼친 팀을 다시 누르면 접는다
    rows.forEach((x, n) => {
      const on = live(x.members), css = `${on ? '' : '.out'}${x.id === this.team ? '.me' : ''}`, style = `--c:${this.color(x.members[0])}`, open = this.open === x.id, name = m.teamName(x.id, this.clans);
      let row = this.rows.get(x.id); if (!row) { this.rows.set(x.id, row = h('.tw')); this.teamsEl.append(row); }
      row.style.order = n; row.classList.toggle('over', n > 7);
      redraw(row, [h(`button.tm${css}`, { style, title: `${name}${x.out ? ` ${x.rank}위` : ''}: ${x.members.map((i) => m.name(i)).join(', ')}`, 'aria-expanded': open, onclick: () => { this.open = open ? null : x.id; if (open || x.id === this.team) this.drawTeams(); else this.setTeam(x.id); } },
        h('span', {}, n + 1), h('span.who', {}, h('i', {}, x.id), x.id === this.ours && '★ ', name), h('span.pips', { role: 'img', 'aria-label': on ? x.members.map((i) => (!m.alive(i, t) ? '사망' : m.down(i, t) ? '기절' : `체력 ${hp(i)}`)).join(', ') : '탈락' }, on > 0 && x.members.map((i) => h(`i${state(i)}`, { style: `--h:${hp(i)}%` }))), h('span', {}, x.pts), kad(x.members),
        this.fell.has(x.id) && h('span.elim', { 'aria-hidden': 'true' }, h('b'), [...'ELIMINATED'].map((c, i) => h('i', { style: `--d:${BLINK[i]}` }, c)), h('b'))),
      ...(open ? x.members : []).map((i) => h(`button.pl${css}${state(i)}`, { style, disabled: !m.alive(i, t), 'aria-pressed': this.pick === i, onclick: () => { const p = m.pos(i, this.t); this.pick = i; this.setFollow(false); this.look(p.x, p.y, Math.max(this.cam.z, 0.4)); this.drawTeams(); this.drawSquad(); this.drawCard(); } },
        h('span', {}, m.name(i)), h('.life', {}, h('.hp', {}, h('i', { style: `width:${hp(i)}%` })), h('b', {}, !m.alive(i, t) ? '사망' : m.down(i, t) ? '기절' : hp(i))), h('span'), kad([i])))]);
    });
    this.order = order;
    // 자리가 바뀐 팀은 있던 곳에서 미끄러져 온다
    if (moved) rows.forEach((x, n) => {
      const el = this.rows.get(x.id); for (const a of el.getAnimations()) a.cancel();
      const d = was[n] - el.getBoundingClientRect().top;
      if (d) el.animate([{ transform: `translateY(${d / this.scale}px)` }, { transform: 'none' }], { duration: 500, easing: 'cubic-bezier(.2, .7, .2, 1)' });
    });
  }
  // 교전 중이면 보고 있는 팀과 상대 팀(많이 싸운 두 팀까지)의 체력과 그때까지 준 딜
  drawVs() {
    const { m, t } = this, f = this.fights.find((x) => !x.small && t >= x.t0 && t <= x.t1 + 50), hit = f ? f.ev.filter((e) => e.k === 'hit' && e.t <= t) : [];
    const card = (id, dealt) => { const l = m.teams.find((x) => x.id === id).members; return h('.vt', { style: `--c:${this.color(l[0])}` }, h('b', {}, h('i', {}, id), m.teamName(id, this.clans)), h('span', {}, l.map((i) => { const on = m.alive(i, t), down = on && m.down(i, t), hp = on ? m.pos(i, t)?.hp ?? 0 : 0; return h(`i${!on ? '.dead' : down ? '.down' : ''}`, { style: `--h:${hp}%`, role: 'img', 'aria-label': `${m.name(i)} ${!on ? '사망' : down ? '기절' : `체력 ${hp}`}` }); })), h('em', { title: '교전 딜량' }, h('small', {}, '딜'), Math.round(dealt))); }, sum = (ok) => hit.filter(ok).reduce((a, e) => a + e.n, 0);
    redraw(this.vs, f ? [card(this.team, sum((e) => this.mates.includes(e.a))), ...f.foes.filter((o) => o.first <= t).slice(0, 2).map((o) => card(o.team, sum((e) => m.team[e.a] === o.team)))] : []);
  }
  // 보고 있는 팀의 체력 막대. 누르면 그 선수를 고른다
  drawSquad() {
    const { m, t } = this;
    redraw(this.squad, this.mates.map((i) => {
      const alive = m.alive(i, t), down = alive && m.down(i, t), hp = alive ? Math.max(0, m.pos(i, t)?.hp ?? 0) : 0, state = !alive ? '사망' : down ? '기절' : hp, boost = Math.round(m.boost(i, t));
      return h(`button${alive ? '' : '.dead'}${down ? '.down' : ''}${hp < 40 ? '.low' : ''}`, { 'aria-label': `${m.name(i)} ${alive && !down ? `체력 ${hp}, 도핑 ${boost}` : state}`, 'aria-pressed': this.pick === i, disabled: !alive, onclick: () => { this.pick = this.pick === i ? null : i; this.drawSquad(); this.drawCard(); this.paint(); } }, h('span', {}, m.name(i)), h('.boost', {}, h('i', { style: `width:${boost}%` })), h('.hp', {}, h('i', { style: `width:${down ? 100 : hp}%` })), h('b', {}, state));
    }));
  }
  // 지도 위 투척물 그림. left: 남은 시간(0~1)
  badge(g, id, x, y, left = null) {
    const pic = this.pics[id] ??= Object.assign(new Image(), { onload: () => this.paint(), src: `icons/${id}.webp` });
    g.beginPath(); g.arc(x, y, 11, 0, 7); g.fillStyle = '#c3ceca'; g.fill(); g.strokeStyle = '#14201f'; g.lineWidth = 1.5; g.stroke();
    if (pic.naturalWidth) g.drawImage(pic, x - 9, y - 9, 18, 18);
    if (left !== null) { g.beginPath(); g.arc(x, y, 13, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * left); g.strokeStyle = '#fff'; g.lineWidth = 3; g.stroke(); }
  }
  drawCard() {
    const { m, t, pick: i } = this;
    this.card.hidden = i === null || !m.alive(i, t);
    if (this.card.hidden) return;
    const p = m.pos(i, t), l = loadout(m, i, t), near = m.mate(i, t);
    redraw(this.card, [h('h3', {}, h('span', { style: `color:${this.color(i)}` }, m.name(i)), h('span', {}, m.down(i, t) ? '기절' : `HP ${p.hp}`)), l.guns.map((g) => h('.gun', {}, h('b', {}, g.name), icon(g), g.parts.length > 0 && h('.parts.more', {}, g.parts.map((x) => h('span', { title: x.name, 'aria-label': x.name }, icon(x)))))), !l.guns.length && h('p.dim', {}, '무기 없음'),
      [['방어구', l.gear, (x) => x.id.match(/_Lv(\d)/)?.[1]], ['의료', l.heal, (x) => x.n], ['투척', l.nade, (x) => x.n]].map(([k, list, n]) => list.length > 0 && h('.kit.more', {}, h('b', {}, k), list.map((x) => h('span', { title: x.name, 'aria-label': `${x.name} ${n(x) ?? ''}` }, icon(x), n(x))))), h('p', {}, near === null ? '솔로' : `팀원 ${m1(near)}`), this.pick !== null && !this.mates.includes(i) && h('p', {}, h('button.btn', { onclick: () => this.setTeam(m.team[i]) }, '팀 전환'))].flat().filter(Boolean));
  }
  // ── 오른쪽 ──
  side() {
    this.tabs.replaceChildren(...['타임라인', '교전', '운영', '선수', 'VOD'].map((k) => h('button', { role: 'tab', 'aria-selected': this.tab === k, 'aria-expanded': this.tab === k ? !this.aside.classList.contains('shut') : null, onclick: () => { this.aside.classList.toggle('shut', this.tab === k && !this.fight && !this.aside.classList.contains('shut')); this.tab = k; this.fight = null; this.side(); this.paint(); } }, k)));
    this.pane.replaceChildren(...({ 타임라인: () => this.scenes(), 교전: () => (this.fight ? this.oneFight(this.fight) : this.allFights()), 운영: () => this.zones(), 선수: () => this.people(), VOD: () => this.video() }[this.tab]()).flat(9).filter(Boolean));
    this.pane.scrollTop = 0; this.mark();
  }
  mark() {
    const l = [...this.pane.querySelectorAll('.row[data-t]')], now = l.findLast((x) => Number(x.dataset.t) <= this.t + 31);
    for (const x of l) x.classList.toggle('now', x === now);
    const x = this.cursor?.el.isConnected ? this.cursor.x(this.t) : null; if (this.cursor) { this.cursor.el.setAttribute('visibility', x === null ? 'hidden' : 'visible'); if (x !== null) this.cursor.el.setAttribute('transform', `translate(${x})`); }
  }
  row(t, good, title, sub, go) { return h('button.row', { 'data-t': t, onclick: go ?? (() => this.seek(t - 30)) }, h('time', {}, clock(t)), h('span', {}, h(`b${good > 0 ? '.up' : good < 0 ? '.dn' : '.eq'}`, {}, title), h('small', {}, sub))); }
  goFight(f) { this.aside.classList.remove('shut'); this.tab = '교전'; this.fight = f; this.seek(f.t0 - 50); const c = { x: (f.at.x + f.foeAt.x) / 2, y: (f.at.y + f.foeAt.y) / 2 }; this.setFollow(false); this.look(c.x, c.y, Math.max(0.12, Math.min(2.5, Math.min(this.cv.clientWidth, this.cv.clientHeight) / (Math.max(f.dist, f.spread, 80) * 2.2)))); this.side(); this.paint(); }
  scenes() { return [this.mom.map((x) => [this.row(x.t, x.good, x.text, x.sub, x.k === 'fight' ? () => this.goFight(this.fights.find((f) => f.t0 === x.t)) : null), x.log && h('.log', {}, x.log.map((e) => this.row(e.t, e.good, e.text, e.sub)))]), !this.mom.length && h('p', {}, '교전 없음')]; }
  allFights() {
    const l = this.fights.filter((f) => !f.small), lost = l.flatMap((f) => f.lost), n = (r) => l.filter((f) => f.result === r).length;
    return [h('h2', {}, `교전 ${l.length}`), h('dl.facts', {}, [['승 / 무 / 패', `${n('승')} / ${n('무')} / ${n('패')}`], ['선타', pct(l.filter((f) => f.opened).length, l.length)], ['트레이드(10초)', pct(lost.filter((x) => x.trade !== null).length, lost.length)]].map(([k, v]) => h('div', {}, h('dt', {}, k), h('dd', {}, v)))),
      this.flank(), this.fights.length > 0 && [h('h3', {}, '팀별 딜 교환'), this.table(['팀', '준 딜', '받은 딜', '기절', '손실'], exchange(this.fights).map((x) => [this.teamName(x.team), Math.round(x.dealt), Math.round(x.taken), x.down, x.lost]))], l.length > 0 && h('h3', {}, '교전 목록'),
      l.map((f) => this.row(f.t0, { 승: 1, 패: -1 }[f.result] ?? 0, `${f.result} ${f.down}:${f.dead}, ${m1(f.dist)}`, `딜 ${f.dealt} / 피격 ${f.taken}${f.third.length ? ', 어나더' : ''}`, () => this.goFight(f)))];
  }
  table(head, rows) { return h('.scroll', {}, h('table', {}, h('tr', {}, head.map((x) => h('th', {}, x))), rows.map((r) => h('tr', {}, r.map((v) => h('td', {}, v)))))); }
  teamName(id) { const { m } = this, l = m.teams.find((x) => x.id === id).members; return h('span', { title: l.map((i) => m.name(i)).join(', '), style: `color:${this.color(l[0])}` }, `${id}팀 ${m.name(l[0])}`); }
  // 우리 팀의 최근 판 버릇(봇이 모은 기록). 다른 팀을 보고 있으면 없음
  habit() { return this.habits.find((x) => x.accounts.some((a) => this.mates.some((i) => this.m.players[i].a === a))); }
  flank() {
    const f = this.habit()?.flank; if (!f?.n) return null;
    return [h('h3', {}, `양각 (최근 ${f.games}판)`), h('dl.facts', {}, [['양각 비율', `${pct(f.fights, f.n)} (${f.fights}/${f.n})`], ...(f.third + f.same ? [['교전 시작 후', sec(f.after)], ['거리', m1(f.dist)], ['어나더 / 같은 팀', `${f.third} / ${f.same}`]] : [])].map(([k, v]) => h('div', {}, h('dt', {}, k), h('dd', {}, v)))),
      f.by.length > 0 && h('p.dim', {}, f.by.map(([a, n]) => [this.m.players.find((p) => p.a === a)?.n, n]).filter(([x]) => x).map(([x, n]) => `${x} ${n}번`).join(', '))];
  }
  canAsk(i) { return !SAVED || !!(DESK.tier && SAVED.tickets?.[this.m.players[i].a]); }
  // 동 티어 비교(경쟁전만). 등록한 친구는 그 판을 시작할 때 점수로, 다른 사람은 티어를 조회한 뒤에
  versus() {
    const { m } = this; if (m.type !== 'competitive') return null;
    if (!this.level) { this.level = {}; api(`level/${m.id}`).then((r) => { this.level = r; if (!this.live.signal.aborted && this.tab === '선수') this.side(); }).catch(() => {}); }
    if (!this.level.base?.length) return null;
    const mine = (i) => this.level.mine?.[m.players[i].a], i = this.mates.includes(this.vsWho) ? this.vsWho : this.mates.find((x) => m.players[x].a === FIND?.who()?.id) ?? this.mates.find(mine) ?? this.mates[0], p = m.players[i], own = mine(i), rp = own?.s ?? this.rps.get(i);
    const head = [h('h3', {}, '동 티어 비교'), h('.chips', {}, this.mates.map((x) => h('button.btn', { 'aria-pressed': x === i ? 'true' : 'false', onclick: () => { this.vsWho = x; this.side(); } }, m.name(x))))];
    if (rp === undefined) return this.canAsk(i) ? [head, h('button.btn', { onclick: async (e) => {
      const b = e.currentTarget; b.disabled = true; b.textContent = '조회 중';
      const r = await api(`tier/${p.a}`).catch(() => ({ failed: true }));
      if (r.rounds) this.rps.set(i, r.rp); else toast(r.busy ? '조회 한도, 1분 후 다시' : r.failed ? '조회 실패' : '이번 시즌 경쟁전 기록 없음');
      if (this.tab === '선수') this.side();
    } }, '티어 조회')] : null;
    const [tier, floor] = floorOf(rp), base = this.level.base.find((x) => x.mode === m.mode && x.floor === floor);
    if (!base) return [head, h('p.dim', {}, `${tier} 기록 없음`)];
    const show = (k, v) => (k === '생존' ? clock(v * 10) : k === '최장 킬' ? m1(v) : k === '딜량' ? Math.round(v) : Number.isInteger(v) ? v : v.toFixed(1));
    return [head, h('table.versus', {}, h('tr', {}, ['', '이번 판', ...(own ? [`최근 ${own.n}판`] : []), `${tier} ${base.n}판`].map((x) => h('th', {}, x))), METRICS.map(([k, f, low], n) => h('tr', {}, h('td', {}, k), [f(p), ...(own ? [own.avg[n]] : [])].map((v, c, l) => h('td', { class: c === l.length - 1 && ['foe', null, 'good'][versus(v, base.avg[n], low) + 1] }, show(k, v))), h('td', {}, show(k, base.avg[n]))))),
      base.n < 20 && h('p.dim', {}, '비교할 기록 적음')];
  }
  // 우리를 잡은 사람. 티어는 누를 때 봇이 배그에 물어본다(1분에 몇 번까지만 된다)
  foes() {
    const { m } = this, l = killers(m, this.team); if (!l.length) return null;
    const tier = (i) => { const s = this.tiers.get(i); return s ?? (!this.canAsk(i) ? '' : h('button.btn', { 'aria-label': `${m.name(i)} 시즌 티어 조회`, onclick: async (e) => {
      const b = e.currentTarget; b.disabled = true; b.textContent = '조회 중';
      const r = await api(`tier/${m.players[i].a}`).catch(() => ({ failed: true }));
      if (r.failed || r.busy) { b.disabled = false; b.textContent = '티어 조회'; return toast(r.busy ? '조회 한도, 1분 후 다시' : '조회 실패'); }
      this.tiers.set(i, r.rounds ? `${r.tier} ${r.rp}점, ${r.rounds}판 ${r.wins}승, 평균 딜량 ${r.dmg}, KDA ${r.kda} (${MODES[r.mode] ?? r.mode})` : '이번 시즌 경쟁전 기록 없음'); b.replaceWith(this.tiers.get(i));
    } }, '티어 조회')); };
    return [h('h3', {}, '킬러 정보'), l.map((x) => h('.killer', {}, h('div', {}, h('a', { href: `https://op.gg/pubg/user/${encodeURIComponent(m.name(x.i))}`, target: '_blank', rel: 'noreferrer', style: `color:${this.color(x.i)}` }, m.tag(x.i)), h('small', {}, `기절 ${x.knock}, 킬 ${x.kill}: ${[...x.how].join(', ')}`)), h('small.tier', {}, tier(x.i))))];
  }
  oneFight(f) {
    const { m } = this, d = fightDetail(m, this.team, this.fights, f), fact = (k, v) => h('div', {}, h('dt', {}, k), h('dd', {}, v));
    return [h('button.btn', { onclick: () => { this.fight = null; this.side(); this.paint(); } }, '교전 목록'), h('br'), h('br'), h('h2', {}, `${clock(f.t0)} 교전 ${f.result}`), h('p.dim', {}, `${sec((f.t1 - f.t0) / 10)}, vs ${f.foes.map((o) => m.tag(m.teams.find((x) => x.id === o.team).members[0])).join(', ')}`),
      h('dl.facts', {}, fact('기절 / 손실', `${f.down} / ${f.dead}`), fact('딜량', f.dealt), fact('피격', f.taken), fact('교전 거리', m1(f.dist)), fact('스플릿', m1(f.spread)), fact('고저차', `${f.high > 0 ? '+' : ''}${m1(f.high)}`)),
      f.notes.length > 0 && h('ul.says', {}, f.notes.map(([g, s]) => h(`li${g > 0 ? '.up' : '.dn'}`, {}, s))), h('h3', {}, '교전 흐름'), this.lanes(f),
      d.hits.length > 0 && [h('h3', {}, `피격 팀 ${d.hits.length}`), this.table(['팀', '시점', '방향', '거리', '피격'], d.hits.map((x) => [this.teamName(x.team), x.late ? `+${sec(x.late)}` : '먼저', x.dist < 5 ? '바로 옆' : x.dir, m1(x.dist), Math.round(x.taken)]))],
      h('h3', {}, '교전 로그'), f.log.map((x) => this.row(x.t, x.good, x.text, x.sub)),
      h('h3', {}, '소모'), h('p', {}, counts(d.used) || '없음'), h('h3', {}, '획득 (다른 팀 상자)'), h('p', {}, d.got ? counts(d.got) || '없음' : '기록 없음')];
  }
  // 교전 시간표: 팀마다 묶어 사람마다 한 줄. 막대 높이는 체력, 숫자는 그때 준 피해
  lanes(f) {
    const { m } = this, a = f.t0 - 50, b = f.t1 + 50, W = 360, L = 92, R = W - 4, X = (t) => L + (t - a) / (b - a) * (R - L), B = 14, kids = [], put = (tag, props, text) => { const el = svg(tag, props); if (text !== undefined) el.textContent = text; kids.push(el); };
    const groups = [[this.team, this.mates.filter((i) => m.alive(i, f.t0))], ...f.foes.slice(0, 3).map((o) => [o.team, [...o.who]])];
    let y = 0;
    for (const [id, who] of groups) {
      put('text', { x: 0, y: y + 13, class: 'g' }, id === this.team ? `${id}팀 (우리)` : `${id}팀`); y += 18;
      for (const i of who) {
        const color = this.color(i), top = y + 12, name = m.name(i), step = (b - a) / 130, words = [];
        put('text', { x: 0, y: top + 11, style: `fill:${color}` }, name.length > 12 ? `${name.slice(0, 11)}…` : name);
        put('rect', { x: L, y: top, width: R - L, height: B, class: 'bg' });
        // 서 있는 동안: 칸 전체를 연한 팀 색으로 깔고 그 위에 체력만큼 진하게(기절 칸과 높이가 같아 보이게)
        for (const [s0, e0] of m.lives[i]) {
          const cuts = [[s0, s0], ...m.downs[i].filter(([s, e]) => e > s0 && s < e0), [e0, e0]];
          for (let n = 1; n < cuts.length; n++) {
            const s = Math.max(a, cuts[n - 1][1]), e = Math.min(b, cuts[n][0]); if (e <= s) continue;
            put('rect', { x: X(s), y: top, width: X(e) - X(s), height: B, fill: color, opacity: 0.25 });
            let d = `M${X(s)} ${top + B}`; for (let t = s; t < e; t += step) d += `V${top + B - Math.max(0, m.pos(i, t)?.hp ?? 0) / 100 * B}H${X(Math.min(e, t + step))}`;
            put('path', { d: `${d}V${top + B}z`, fill: color, opacity: 0.75 });
          }
        }
        for (const [s, e, , end] of m.downs[i]) if (e > a && s < b) {
          const x = X(Math.max(a, s)), to = X(Math.min(b, e));
          put('rect', { x, y: top, width: Math.max(2, to - x), height: B, class: 'dn' });
          if (to - x > 24) words.push([(x + to) / 2, '기절']);
          if (end === '부활' && e < b && R - to > 24) words.push([to + 13, '부활']);
        }
        for (const [, e] of m.lives[i]) if (e > a && e < b) words.push([Math.min(R - 11, X(e) + 12), '사망']);
        for (const [x, w] of words) put('text', { x, y: top + 11, class: 'w' }, w);
        // 준 피해: 글자가 겹칠 만큼 붙어 있으면 더해서 하나로
        const hits = [];
        for (const e of f.ev) if (e.k === 'hit' && e.a === i) { const x = X(e.t), h0 = hits.at(-1); if (h0 && x - h0.x < 24) h0.n += e.n; else hits.push({ x, n: e.n }); }
        for (const q of hits) { put('path', { d: `M${q.x - 3} ${top - 3}h6l-3 4z`, class: 'hit' }); put('text', { x: Math.max(L + 8, Math.min(R - 8, q.x)), y: top - 4, class: 'n' }, Math.round(q.n)); }
        y += 30;
      }
      y += 6;
    }
    const long = (b - a) / 10, unit = [5, 10, 20, 30, 60, 120].find((u) => long / u <= 6) ?? 300;
    for (let s = 0; s * 10 <= f.t1 - f.t0; s += unit) { const x = X(f.t0 + s * 10); put('path', { d: `M${x} 18V${y}`, class: 'ax' }); put('text', { x, y: y + 12, class: 'x' }, `${s}초`); }
    this.cursor = { el: svg('path', { d: `M0 14V${y}`, class: 'now' }), x: (t) => (t >= a && t <= b ? X(t) : null) };
    const out = svg('svg', { class: 'lanes', viewBox: `0 0 ${W} ${y + 16}`, role: 'img', 'aria-label': '교전 참가자별 시간표' }, svg('pattern', { id: 'hatch', width: 6, height: 6, patternUnits: 'userSpaceOnUse', patternTransform: 'rotate(45)' }, svg('rect', { width: 6, height: 6, fill: '#b3261a' }), svg('rect', { width: 2, height: 6, fill: '#e8604f' })), ...kids, this.cursor.el);
    // 누르거나 끌면 그 시점으로
    const go = (e) => { const r = out.getBoundingClientRect(); this.seek(a + Math.max(0, Math.min(1, ((e.clientX - r.left) / r.width * W - L) / (R - L))) * (b - a)); };
    out.addEventListener('pointerdown', (e) => { if (e.button) return; if (e.pointerType === 'mouse') out.setPointerCapture(e.pointerId); go(e); });
    out.addEventListener('pointermove', (e) => { if (e.buttons & 1) go(e); });
    return out;
  }
  zones() {
    return [h('.scroll', {}, h('table', {}, h('tr', {}, [['페이즈'], ['서클까지'], ['출발', '서클 공개 후 80m 이상 이동까지'], ['인서클', '팀 전원 진입 시각'], ['여유', '전원 인서클부터 자기장 도착까지'], ['위치', '자기장 도착 시점, 서클 중심 기준'], ['자기장 딜'], ['주변 팀', '자기장 도착 시점, 300m 이내']].map(([x, title]) => h('th', { title }, x))),
      this.rots.map((r) => h('tr', { 'data-go': 1, tabindex: 0, onclick: () => { this.seek(r.t + 10); this.setFollow(false); const c = this.m.circles[r.n - 1]; this.look(c.x, c.y, Math.min(this.cv.clientWidth, this.cv.clientHeight) / (c.r * 3.2)); }, onkeydown: (e) => { if (e.key === 'Enter') e.currentTarget.click(); } }, [r.n, r.gap > 0 ? m1(r.gap) : '안', r.move ? `+${sec((r.move - r.t) / 10)}` : '-', r.last !== null ? clock(r.last) : '실패', r.spare === null ? '-' : h(`span${r.spare < 15 ? '.foe' : ''}`, {}, sec(r.spare)), r.place ?? '-', r.blue ? h(`span${r.blue >= 20 ? '.foe' : ''}`, {}, r.blue) : 0, r.near].map((x) => h('td', {}, x))))))];
  }
  people() {
    const { m } = this; this.stats ??= this.mates.map((i) => person(m, i));
    const s = this.stats, rows = [['딜량', (x) => x.dealt], ['피격', (x) => x.taken], ['킬', (x) => m.players[x.i].k], ['헤드샷 킬', (x) => m.players[x.i].hs], ['최장 킬', (x) => (m.players[x.i].lk === undefined ? '-' : m1(m.players[x.i].lk))], ['기절시킴', (x) => m.players[x.i].kn], ['기절당함', (x) => x.downs], ['명중률', (x) => pct(x.hits, x.shots)], ['헤드샷', (x) => pct(x.head, x.hits)], ['투척 딜', (x) => x.utilDmg], ['투척 사용', (x) => Object.values(x.thrown).reduce((a, b) => a + b, 0)], ['팀 간격', (x) => (x.mate === null ? '-' : m1(x.mate))], ['100m+ 이탈', (x) => pct(x.apart, 1)], ['자기장 밖', (x) => sec(x.blue)], ['힐 / 부스트', (x) => `${x.heals} / ${x.boosts}`], ['도보', (x) => km(m.players[x.i].ft)], ['차량', (x) => km(m.players[x.i].rd)], ['주운 무기', (x) => m.players[x.i].wp ?? '-']], left = this.habit(), shot = ammo(m, this.mates);
    return [this.versus(), h('.scroll', {}, h('table.even', {}, h('tr', {}, h('th'), s.map((x) => h('th', {}, m.name(x.i)))), rows.map(([k, f]) => h('tr', {}, h('td', {}, k), s.map((x) => h('td', {}, f(x))))))), this.foes(),
      shot.length > 0 && [h('h3', {}, '탄종'), this.table(['탄', ...this.mates.map((i) => m.name(i)), '합계'], shot.map((c) => [c.name, ...this.mates.map((i) => c.who[i] ?? '-'), c.n]))],
      left?.left.length > 0 && [h('h3', {}, `미사용 소모품 (최근 ${left.games}판, 판당 평균)`), this.table(['물건', '남김', '씀', '남긴 판'], left.left.map((x) => [h(`span${x.bad ? '.foe' : ''}`, {}, x.name), x.left, x.used, `${x.n}/${left.games}`]))],
      s.filter((x) => x.hits).map((x) => { const top = Math.max(1, ...x.ranges.map((r) => r.dmg)); return [h('h3', {}, m.name(x.i)), h('table', {}, h('tr', {}, ['무기', '발사', '명중', '딜량', '기절'].map((k) => h('th', {}, k))), x.guns.filter((g) => g.shots || g.hits).map((g) => h('tr', {}, [g.name, g.shots, g.hits, Math.round(g.dmg), g.knocks].map((v) => h('td', {}, v))))), h('table', {}, x.ranges.map((r) => h('tr', {}, h('td', {}, r.label), h('td', { style: 'width:60%' }, h('.bar', {}, h('i', { style: `width:${r.dmg / top * 100}%` }))), h('td', {}, r.dmg))))]; })];
  }
  // ── 영상: 유튜브 링크나 내 컴퓨터의 파일(열기만 하고 올리지 않는다) ──
  // 싱크는 세 가지: 킬로그가 뜬 순간에 영상을 멈추고 그 사건 고르기 / 지금 장면끼리 맞추기 / 맞추기 모드에서 지도만 따로 옮기기
  video() {
    const f = this.film, url = h('input', { type: 'url', name: 'tube', placeholder: '유튜브 링크', 'aria-label': '유튜브 링크', autocomplete: 'off' });
    const open = [h('form.link', { onsubmit: (e) => { e.preventDefault(); this.openTube(url.value); } }, url, h('button.btn', {}, '열기')),
      h('input', { type: 'file', accept: 'video/*', 'aria-label': '영상 파일', onchange: (e) => this.openFile(e.target.files[0]) })];
    if (!f) return open;
    const { m } = this, mine = new Set(this.mates), who = (i) => m.name(i);
    const feed = [...m.knocks.filter((k) => mine.has(k[1]) || mine.has(k[2])).map((k) => ({ t: k[0], good: mine.has(k[1]) && !mine.has(k[2]) ? 1 : -1, text: `${k[1] >= 0 ? who(k[1]) : '?'} → ${who(k[2])}`, sub: '기절' })),
      ...m.kills.filter((k) => mine.has(k[1]) || mine.has(k[3])).map((k) => ({ t: k[0], good: mine.has(k[1]) && !mine.has(k[3]) ? 1 : -1, text: `${k[1] >= 0 ? who(k[1]) : '?'} → ${who(k[3])}`, sub: '킬' }))].sort((a, b) => a.t - b.t);
    if (f.adjust) return [h('p', {}, h('b', {}, '맞추기 모드'), ' · 영상과 지도가 따로 움직임'), h('p.dim', {}, '영상은 그대로 두고 지도 시간 막대나 ←→(Shift는 크게)로 같은 장면을 찾은 뒤 고정하세요.'), h('br'),
      h('button.btn.main', { onclick: () => this.endAdjust(true) }, '이 장면으로 고정'), ' ', h('button.btn', { onclick: () => this.endAdjust(false) }, '취소')];
    return [open, h('br'), h('br'), h('button.btn', { onclick: () => this.closeFilm() }, '영상 닫기'),
      h('h3', {}, f.offset === null ? '싱크 안 됨' : '싱크됨'),
      h('p.dim', {}, '영상을 킬로그가 뜬 순간에 멈추고, 아래에서 그 사건을 누르면 맞춰집니다.'),
      h('.feed', {}, feed.map((x) => this.row(x.t, x.good, x.text, x.sub, () => this.setOffset(x.t - f.v.currentTime * 10, x.t))), !feed.length && h('p', {}, '우리 팀 킬·기절 없음')),
      h('br'), h('button.btn', { onclick: () => this.setOffset(this.t - f.v.currentTime * 10, this.t) }, '지금 화면끼리 맞추기'), ' ', h('button.btn', { onclick: () => this.startAdjust() }, '맞추기 모드'),
      f.offset !== null && [h('p.dim', { style: 'margin-top:12px' }, '미세 조정 ( [ ] 키 0.1초, Shift는 1초 )'), h('div', {}, [-10, -1, 1, 10].map((x) => [h('button.btn', { onclick: () => this.nudge(x) }, `${x > 0 ? '+' : ''}${x / 10}초`), ' ']))]];
  }
  setOffset(o, at) {
    const f = this.film; f.offset = Math.round(o); localStorage.setItem(f.key, f.offset);
    if (f.v.max < this.rate) this.setRate(f.v.max);
    if (at !== undefined) this.seek(at, true);
    this.side(); toast('싱크 완료');
  }
  nudge(x) { const f = this.film; if (!f || f.offset === null) return; f.offset += x; localStorage.setItem(f.key, f.offset); this.syncFilm(true); this.side(); toast(`지도 ${x > 0 ? '+' : ''}${x / 10}초`); }
  // 맞추는 동안에는 싱크를 풀어 둔다(영상과 지도가 서로를 옮기지 않게)
  startAdjust() { const f = this.film; this.play(false); f.v.pause(); f.adjust = { was: f.offset }; f.offset = null; this.side(); }
  endAdjust(keep) {
    const f = this.film; if (!f?.adjust) return; const { was } = f.adjust; f.adjust = null;
    if (keep) return this.setOffset(this.t - f.v.currentTime * 10);
    f.offset = was; this.syncFilm(true); this.side();
  }
  openTube(link) {
    const at = tubeId(link);
    if (!at) return toast('유튜브 링크가 아님');
    const v = new Tube(at);
    this.openFilm(v, v.el, `film:${this.m.id}:yt:${at.id}`, () => v.close(), '재생할 수 없는 영상 (비공개 또는 퍼가기 금지)');
    localStorage.setItem(`tube:${this.m.id}`, link); // 이 판을 다시 열면 같은 영상을 연다
  }
  openFile(file) {
    if (!file) return;
    const src = URL.createObjectURL(file), v = h('video', { src, controls: true, playsinline: true });
    this.openFilm(v, v, `film:${this.m.id}:${file.name}:${file.size}`, () => URL.revokeObjectURL(src), '지원하지 않는 형식 (MP4 사용)');
  }
  // v: <video>나 그것처럼 움직이는 유튜브 창
  openFilm(v, el, key, close, bad) {
    this.closeFilm();
    const saved = localStorage.getItem(key), f = this.film = { v, key, close, offset: saved === null ? null : Number(saved) }, on = (k, fn) => v.addEventListener(k, () => { if (this.film === f) fn(); });
    this.filmBox.replaceChildren(this.filmBar, el, this.filmSize); this.filmBox.hidden = false; this.placeFilm(); if (f.offset !== null && v.max < this.rate) this.setRate(v.max);
    on('error', () => toast(bad));
    // 영상 쪽 조작도 지도에 반영한다
    on('seeked', () => { if (f.offset !== null && !this.playing) this.seek(v.currentTime * 10 + f.offset, true); });
    on('play', () => { if (f.offset !== null && !this.playing) { this.setRate(1); this.play(true); } }); on('pause', () => { if (f.offset !== null && this.playing && !v.ended) this.play(false); });
    on('loadedmetadata', () => { this.syncFilm(true); this.placeFilm(this.filmPos ?? undefined); }); this.side();
  }
  // 영상 창: 위 막대를 끌면 옮기고, 모서리를 끌면 크기를 바꾼다. 자리는 판이 바뀌어도 그대로 둔다
  filmGrip() {
    const box = this.filmBox, drag = (el, move) => el.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 || e.target.closest('button') || matchMedia('(max-width: 760px)').matches) return;
      e.preventDefault(); el.setPointerCapture(e.pointerId); const r = box.getBoundingClientRect(), x0 = e.clientX, y0 = e.clientY;
      box.classList.add('moving');
      el.onpointermove = (ev) => { move(r, ev.clientX - x0, ev.clientY - y0); };
      el.onpointerup = el.onpointercancel = () => { el.onpointermove = el.onpointerup = el.onpointercancel = null; box.classList.remove('moving'); localStorage.setItem('filmPos', JSON.stringify(this.filmPos)); };
    });
    const bar = h('.film-bar', { title: '끌어서 옮기기, 두 번 눌러 처음 자리로', ondblclick: () => { localStorage.removeItem('filmPos'); this.placeFilm(); } }, h('span', {}, '⠿ 영상'), h('button', { 'aria-label': '영상 닫기', title: '영상 닫기', onclick: () => this.closeFilm() }, '✕'));
    this.filmSize = h('.film-size', { title: '끌어서 크기 바꾸기' });
    drag(bar, (r, dx, dy) => this.placeFilm({ x: r.left + dx, y: r.top + dy, w: r.width }));
    drag(this.filmSize, (r, dx) => this.placeFilm({ x: r.left, y: r.top, w: r.width + dx }));
    return bar;
  }
  // 저장한 자리가 없으면 원래처럼 지도 오른쪽 아래. 화면 밖으로는 못 나가게 한다
  placeFilm(p) {
    const box = this.filmBox, s = box.style;
    if (!p) { try { p = JSON.parse(localStorage.getItem('filmPos')); } catch { p = null; } }
    if (!p || matchMedia('(max-width: 760px)').matches) { this.filmPos = null; s.position = s.left = s.top = s.width = ''; return; }
    // 자리는 화면 픽셀로 저장하고, 화면 배율(--z)이 걸린 안쪽 단위로 바꿔 넣는다
    const z = this.scale || 1, w = Math.round(Math.max(240, Math.min(p.w, innerWidth - 16))), x = Math.round(Math.max(0, Math.min(p.x, innerWidth - w)));
    Object.assign(s, { position: 'fixed', width: `${w / z}px` });
    // 넓이를 먼저 넣고 바뀐 높이로 세로 자리를 맞춘다
    const hh = Math.min(box.offsetHeight * z, innerHeight), y = Math.round(Math.max(0, Math.min(p.y, innerHeight - hh)));
    this.filmPos = { x, y, w };
    Object.assign(s, { left: `${x / z}px`, top: `${y / z}px` });
  }
  closeFilm() { if (!this.film) return; this.film.close(); this.film = null; this.filmBox.replaceChildren(); this.filmBox.hidden = true; localStorage.removeItem(`tube:${this.m.id}`); this.side(); }
  syncFilm(jump) {
    const f = this.film; if (!f || f.offset === null) return;
    const at = (this.t - f.offset) / 10, ok = at >= 0 && at <= (f.v.duration || 0);
    if (jump && ok && Math.abs(f.v.currentTime - at) > 0.15) f.v.currentTime = at;
    f.v.playbackRate = this.rate; if (this.playing && ok) f.v.play().catch(() => {}); else f.v.pause();
  }
}

async function route() {
  stop();
  const [spot, whose, share] = location.hash.slice(1).split('~'), [id, at] = SAVED ? [SAVED.id] : spot.split('@'); // 판@초~계정~share
  if (FIND && id === 'rp') return rpPage().catch((e) => { console.error(e); app.replaceChildren(h('.gate', {}, h('h1', {}, '불러오기 실패'), h('a.btn', { href: listHref() }, '매치 목록'))); });
  if (FIND) return id === 'p' || !id ? finder() : id.startsWith('p/') ? player(decodeURIComponent(id.slice(2))) : open(id, at === undefined ? undefined : Number(at) * 10, whose);
  if (DESK && !SAVED) return app.replaceChildren(h('.gate', {}, h('h1', {}, '배그 복기'), h('button.btn.main', { onclick: () => DESK.open() }, '파일 열기')));
  if (id === 'expired') return gate();
  try {
    me ??= await api('me');
    const back = localStorage.back; localStorage.removeItem('back');
    if (!id && back) return location.replace(back);
    if (share) history.replaceState(null, '', `#${spot}${whose && `~${whose}`}`); // 새로고침하면 다시 묻지 않게
    if (id === 'rp') await rpPage(); else if (id) await open(id, at === undefined ? undefined : Number(at) * 10, whose, share); else await list();
  }
  catch (e) { if (e.message !== 'login') { console.error(e); app.replaceChildren(h('.gate', {}, h('h1', {}, '불러오기 실패'), h('p', {}, '새로고침 후에도 같으면 디스코드 건의하기'))); } }
}
// 글꼴이 늦게 받아지면 캔버스(지도·시간 막대)를 다시 그린다
document.fonts?.addEventListener('loadingdone', () => dispatchEvent(new Event('resize')));
addEventListener('hashchange', route);
route();
