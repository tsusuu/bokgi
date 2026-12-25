// 다시보기의 VOD 탭에서 녹화 영상으로 하는 일: 폴더의 녹화 찾기, 총성으로 싱크, 장면 목록, 내보내기, 유튜브 챕터. 탭을 처음 열 때 불러온다
// 영상을 읽고 만드는 것(cut.js)은 PC 앱에서만 한다: 브라우저는 배그가 켜져 있는지 알 수 없고, 만든 것을 바로 디스크에 적지 못한다
import { MAPS, clock, rest as breathe } from './review.js';
import { alias } from './veil.js';
import { CODECS, EXTS, LOUD, SET, advised, align, bangs, battles, began, bitsFor, captions, chapters, codecFor, inFilm, kills, lateBy, lines, loudOf, part, shared, stamp } from './film.js';
const desk = globalThis.desktop?.film, wait = (ms) => new Promise((ok) => { setTimeout(ok, ms); });
let cut = null; const tool = () => cut ??= import('./cut.js').catch((e) => { cut = null; throw e; });
export const bytes = (n) => (n >= 1e9 ? `${(n / 1e9).toFixed(1)}GB` : `${Math.max(1, Math.round(n / 1e6))}MB`);
const long = (s) => (s < 60 ? `${Math.round(s)}초` : `${Math.floor(s / 60)}분 ${Math.round(s % 60)}초`), stopped = (e) => e?.name === 'AbortError';
// 화면에서 틀지 못한 영상의 이유
export async function whyNot(reel) {
  let o = null; try { const c = await tool(); o = await c.open(reel); const i = await c.probe(o); return i.decodes ? '화면에서 틀 수 없는 영상' : `이 PC에서 틀 수 없는 ${CODECS[i.codec] ?? i.codec ?? '형식의'} 영상`; }
  catch (e) { return e.code === 'none' ? e.message : '읽을 수 없는 영상 파일'; } finally { o?.close(); }
}
// 200ms마다 불린다. 게임 중이면 끝날 때까지 기다리고, 그만두라고 하면 던진다
const pacer = (signal, said = () => {}) => { let at = -Infinity; return async () => { await breathe(); signal.throwIfAborted(); if (performance.now() - at < 3000) return; for (; await desk.busy(); said(true)) { await wait(3000); signal.throwIfAborted(); } said(false); at = performance.now(); }; };

// kit: app.js의 화면 도구들. 돌려주는 top·main은 한 번 만든 자리에 내용만 바꿔 넣는다(탭을 다시 그려도 그대로)
export function vod(view, { h, seg, toast, trouble, toSink, hold, blank, me, used }) {
  const { m } = view, off = view.live.signal, top = h('.vod'), main = h('.vod'), picked = new Set(), span = [m.at, m.at + m.end * 100];
  let found = null, broken = [], dirs = null, busy = false, growing = 0, more = [], opt = null;
  const now = () => (view.film?.a ? view.film : null), synced = () => view.film && view.film.offset !== null;
  const mine = m.players.findIndex((p) => p.a === me), who = () => { const s = now()?.a.sync; return s?.sure ? s.who : view.mates.includes(mine) ? mine : view.mates.includes(view.pick) ? view.pick : view.mates[0]; };
  const fail = (text, n, e) => { if (stopped(e) || off.aborted) return; if (e.code && typeof e.code === 'string' && e.name === 'Error') return toast(e.message); console.error(e); toast(...trouble(text, n, e)); };

  // ── 폴더의 녹화 ──
  async function look() {
    dirs = await desk.folders(); tops(); if (!dirs.length || off.aborted) return;
    const r = await desk.list(...span), { open, probe } = await tool(), l = []; broken = []; ({ busy = false, growing = 0 } = r);
    for (const x of r.list) {
      if (off.aborted) return; let o; try { o = await open(x); const b = began({ ...x, dur: o.dur, made: (await probe(o)).made }), over = b && !(x.join > span[1]) ? shared(b.at + o.from * 1000, o.dur - o.from, ...span) : 0; if (over >= Math.min(60, (o.dur - o.from) / 2)) l.push({ x, over, guess: (b.at - m.at) / 100, only: part(b, o.dur, ...span) }); } catch (e) { console.error(x.name, e); broken.push([x.name, e.code === 'none' ? e.message : '읽을 수 없는 영상 파일']); } finally { o?.close(); }
    }
    found = l.sort((a, b) => b.over - a.over); if (found.length && !view.film) await show(found[0]); tops();
  }
  async function show({ x, guess, only }) {
    let v, close; if (x.steam) ({ v, close } = (await import('./strip.js')).strip(x)); else { v = h('video', { src: `film/${x.id}/0`, controls: true, playsinline: true }); close = () => { v.removeAttribute('src'); v.load(); }; }
    if (off.aborted) return close(); toSink(v); view.openFilm(v, v, `film:${m.id}:${x.name}:${x.size}`, close, () => whyNot(x)); Object.assign(view.film, { reel: x, guess, only }); if (view.film.offset === null && guess < 0) v.addEventListener('loadedmetadata', () => { if (!synced()) v.currentTime = -guess / 10; }, { once: true }); mains(); /* 긴 녹화는 싱크를 맞추기 전에도 이 매치에서 시작 */ tops();
  }
  const opened = new Set(), fold = (key, text, ...kids) => h('details', { open: opened.has(key), ontoggle: (e) => { opened[e.target.open ? 'add' : 'delete'](key); } }, h('summary', {}, text), kids); // 다시 그려도 펼친 채로
  function tops() {
    const reel = (f) => h('button', { 'aria-pressed': view.film?.reel?.id === f.x.id, title: alias('file', f.x.name), onclick: () => show(f).catch((e) => fail('영상을 열지 못함', 40, e)) }, h('b', {}, alias('file', f.x.name)), h('small', {}, `${bytes(f.x.size)} · ${long(f.over)} 겹침`));
    const on = found?.filter((f) => f.x.id === view.film?.reel?.id) ?? [], rest = found?.filter((f) => !on.includes(f)) ?? [];
    if (!desk || !dirs) return top.replaceChildren(); const add = async () => { try { const n = dirs.length; dirs = await desk.folders({ add: true }); if (dirs.length > n) { found = null; tops(); await look(); } } catch (e) { fail('녹화 폴더를 열지 못함', 42, e); } };
    top.replaceChildren(...[
      !dirs.length ? h('.line', {}, h('span', {}, '녹화 폴더'), h('button.btn', { onclick: add }, '고르기')) : busy ? h('p.dim', {}, '게임 중에는 녹화를 찾지 않음. 배그를 껐으면 몇 분 뒤 다시') : !found ? h('p.dim', {}, '녹화 찾는 중') : !found.length ? h('p.dim', {}, growing ? '녹화가 아직 저장 중' : '겹치는 녹화 없음')
        : h('.reels', { role: 'group', 'aria-label': '이 매치의 녹화' }, on.length ? [on.map(reel), rest.length > 0 && fold('reels', `다른 녹화 ${rest.length}개`, rest.map(reel))] : rest.map(reel)),
      broken.length > 0 && fold('broken', `열지 못한 녹화 ${broken.length}개`, broken.map(([name, why]) => h('p.dim', {}, `${alias('file', name)} · ${why}`))),
    ].filter(Boolean));
  }

  // ── 연 영상 살피기 ── 품질을 읽고, 소리를 한 번 훑어 총성으로 싱크를 맞춘다
  const shots = new Map(), fired = (i) => { if (!shots.has(i)) shots.set(i, m.shots.filter((s) => s[1] === i).map((s) => s[0] / 10)); return shots.get(i); };
  function fit(ear, guess, list) { // 팀원 가운데 총성이 가장 잘 맞는 사람. 어림한 때 둘레를 먼저 보고, 아니면 영상 전체에서 찾는다
    let best = null; for (const g of guess === null ? [null] : [guess, null]) { for (const i of list) { const r = fired(i).length >= SET.sync.least && align(ear, fired(i), g); if (r && (!best || r.sure > best.sure || (r.sure === best.sure && r.over > best.over))) best = { ...r, who: i }; } if (best?.sure) break; } return best;
  }
  const order = () => [...new Set([mine, view.pick, ...view.mates])].filter((i) => view.mates.includes(i));
  async function study(f) {
    const a = f.a = { stop: new AbortController(), track: 0 }, end = f.close; f.close = () => { a.stop.abort(); a.o?.close(); end(); };
    try { const c = await tool(); a.o = await c.open(f.reel); if (a.stop.signal.aborted) return a.o.close(); a.info = await c.probe(a.o); if (f.guess === undefined) { const b = began({ ...f.reel, dur: a.o.dur, made: a.info.made }); f.guess = b && shared(b.at, a.o.dur, ...span) ? (b.at - m.at) / 100 : null; f.only = f.guess === null ? null : part(b, a.o.dur, ...span); } mains(); await hear(f); }
    catch (e) { a.bad = true; if (view.film === f) { mains(); if (!f.v.error) fail('영상을 읽지 못함', 40, e); } }
  }
  async function hear(f) {
    const { a } = f, c = await tool(); a.ear = a.sync = null; a.share = 0; mains(); const bar = main.querySelector('progress');
    a.ear = await c.listen(a.o, a.track, pacer(a.stop.signal), (v) => { if (bar) bar.value = v; }, f.only); a.share = null; if (a.ear) { a.sync = fit(a.ear, f.guess, order()); a.level = a.ear.level; }
    if (view.film !== f) return; if (a.sync?.sure && f.offset === null && !f.adjust) view.setOffset(a.sync.offset); mains();
  }

  // ── 다른 시점 ── 팀원의 녹화. 저장해 둔 싱크가 있으면 그것을, 없으면 총성으로 맞춘다
  async function add(files) {
    for (const file of files.slice(0, SET.views - 1 - more.length)) {
      const reel = { name: file.name, size: file.size, file, ended: file.lastModified }, x = { reel, offset: null, who: null, wait: true }; more.push(x); mains();
      try {
        const c = await tool(); x.o = await c.open(reel); const saved = localStorage.getItem(`film:${m.id}:${reel.name}:${reel.size}`), b = began({ ...reel, dur: x.o.dur, made: (await c.probe(x.o)).made }), guess = b && shared(b.at, x.o.dur, ...span) ? (b.at - m.at) / 100 : null;
        const r = fit(await c.listen(x.o, 0, pacer(off), undefined, guess === null ? null : part(b, x.o.dur, ...span)) ?? { hits: [] }, guess, order().filter((i) => i !== who() && !more.some((y) => y.who === i))); if (r?.sure) x.who = r.who; x.offset = saved !== null ? Number(saved) : r?.sure ? Math.round(r.offset) : null;
      } catch (e) { x.o?.close(); more = more.filter((y) => y !== x); fail('영상을 읽지 못함', 40, e); }
      x.wait = false; if (x.offset === null && more.includes(x)) opened.add('views'); mains();
    }
  }
  off.addEventListener('abort', () => { for (const x of more) x.o?.close(); });

  // ── 장면 ── a, b: 영상의 초(영상이 없거나 싱크 전이면 매치의 초 또는 소리 큰 순간만). t: 매치 시각
  function scenes() {
    const f = view.film, o = synced() ? f.offset : null, dur = f?.a?.o?.dur ?? f?.v.duration ?? 0, l = [];
    if (!f || o !== null) for (const c of kills(m, who())) { const [s] = f ? inFilm([[c.from, c.to]], o, dur) : [[c.from / 10, c.to / 10]]; const one = c.log.find((x) => x.w !== '과다출혈') ?? c.log[0]; if (s) l.push({ key: `k${c.t}`, a: s[0], b: s[1], t: c.t, gun: one.w, text: c.n > 1 ? `${c.n}킬` : '킬', sub: one.dist ? `${one.dist}m` : '' }); }
    if (f?.a?.level) for (const x of bangs(f.a.level, f.a.ear.from, dur, l.map((c) => [c.a, c.b]), loudOf(localStorage.loud))) l.push({ key: `s${x.s}`, a: x.a, b: x.b, t: o === null ? null : x.s * 10 + o, text: '큰 소리', sub: `+${x.db}dB` });
    return l.sort((p, q) => p.a - q.a);
  }
  addEventListener('loud', () => mains(), { signal: off }); // 설정에서 값을 바꾸면 들어 둔 소리에서 다시 고른다
  const go = (c) => { if (c.t !== null) view.seek(c.t - 30); else view.film.v.currentTime = c.a; };
  function mains() {
    const f = view.film; if (desk && f?.reel && !f.a) return void study(f);
    if (!desk) return main.replaceChildren(...(synced() ? [h('.acts', {}, h('button.btn', { onclick: copy }, '챕터 복사'))] : []));
    const a = f?.a, i = a?.info, l = scenes(); for (const k of picked) if (!l.some((c) => c.key === k)) picked.delete(k);
    const sync = a && !a.bad && (a.share !== null ? h('.line', {}, h('span', {}, '총성 듣는 중'), h('progress', { max: 1, value: a.share ?? 0, 'aria-label': '소리 훑기' }))
      : h('.line', {}, h('span', {}, a.sync ? `총성 ${a.sync.hit}/${a.sync.of} 일치` : '견줄 총성 없음', a.sync && h('small', {}, a.sync.sure ? m.name(a.sync.who) : '확실하지 않음')),
        a.sync && f.offset !== Math.round(a.sync.offset) && h('button.btn', { onclick: () => view.setOffset(a.sync.offset) }, '총성으로 맞추기'), !a.sync?.sure && f.offset === null && f.guess !== null && h('button.btn', { onclick: () => view.setOffset(f.guess) }, '파일 시각으로')));
    main.replaceChildren(...[
      i && h('p.dim', {}, `${i.w}×${i.h} · ${Math.round(i.fps)}fps · ${CODECS[i.codec] ?? i.codec ?? ''} · ${(i.bits / 1e6).toFixed(1)}Mbps · ${bytes(f.reel.size)}`, h('br'), `유튜브 권장 비트레이트의 ${(i.bits / i.want).toFixed(1)}배`),
      sync, i?.tracks.length > 1 && h('.line', {}, h('span', {}, '듣는 소리'), h('select.guild', { 'aria-label': '들을 소리 트랙', onchange: (e) => { a.track = Number(e.target.value); hear(f).catch((x) => fail('소리를 읽지 못함', 40, x)); } }, i.tracks.map((t, k) => h('option', { value: k, selected: k === a.track }, t.name)))),
      a?.o && synced() && fold('views', more.length ? `다른 시점 ${more.length}개` : '다른 시점', more.map((x) => h('.line', {}, h('span', {}, x.who === null ? alias('file', x.reel.name) : m.name(x.who), h('small', {}, x.wait ? '총성 듣는 중' : x.offset === null ? '싱크 안 됨. 이 영상을 먼저 열어 맞추기' : alias('file', x.reel.name))), h('button.x', { 'aria-label': `${alias('file', x.reel.name)} 빼기`, onclick: () => { x.o?.close(); more = more.filter((z) => z !== x); mains(); } }, '×'))),
        more.length < SET.views - 1 && h('label.btn', {}, '팀원 녹화 추가', h('input', { type: 'file', accept: 'video/*,.mkv', multiple: true, hidden: true, onchange: (e) => add([...e.target.files]) }))),
      l.length > 0 && h('h3', {}, '장면'), l.length > 0 && h('div', {}, l.map((c) => h('.cut', {}, h('input', { type: 'checkbox', checked: picked.has(c.key), 'aria-label': `${clock(c.t ?? c.a * 10)} ${c.text} 고르기`, onchange: (e) => { picked[e.target.checked ? 'add' : 'delete'](c.key); } }), h('button', { onclick: () => go(c) }, h('time', {}, c.t === null ? stamp(c.a) : clock(c.t)), c.gun ? view.gun(c.gun) : h('span.w.wave', { 'aria-hidden': 'true' }, [5, 11, 17, 9, 13].map((v) => h('i', { style: `height:${v}px` }))), h('b', {}, c.text), h('small', {}, c.sub))))),
      h('.acts', {}, h('button.btn.main', { onclick: out }, a?.o ? '내보내기' : '지도만 내보내기'), synced() && h('button.btn', { onclick: copy }, '챕터 복사')),
    ].flat(3).filter(Boolean));
  }
  function copy() { const f = view.film, text = chapters(m, view.fights, who(), f.offset, f.a?.o?.dur ?? f.v.duration ?? 0); if (!text) return toast('챕터가 3개보다 적음'); navigator.clipboard.writeText(text).then(() => toast(`챕터 ${text.split('\n').length}개 복사됨`), () => toast('복사 실패')); }

  // ── 내보내기 창 ──
  function out() {
    view.play(false); const f = now()?.a.o ? now() : null, on = f && f.offset !== null, all = scenes(), others = more.filter((x) => x.o && x.offset !== null), was = document.activeElement;
    const here = on || !f ? view.t / 10 : f.v.currentTime; opt = { ext: 'mp4', codec: 'copy', say: false, small: false, rate: 1, ...opt, what: picked.size ? 'pick' : 'span', shape: f ? (opt?.film && opt.shape) || 'plain' : 'only', film: !!f, a: Math.max(0, here - SET.lead), b: here + SET.tail * 4 };
    const shapes = [f && ['plain', '원본'], on && ['map', '지도 넣기'], on && others.length && ['multi', '여러 시점'], (on || !f) && ['only', '지도만']].filter(Boolean); if (!shapes.some(([k]) => k === opt.shape)) opt.shape = shapes[0][0]; if (opt.ext === 'edit' && !on) opt.ext = 'mp4';
    let stop = null, free; const body = h('.export'), shift = on ? f.offset / 10 : 0, tube = !f && synced() ? view.film.offset / 10 : 0; // 매치의 초 = 영상의 초 + shift
    const box = h('dialog.settings', { 'aria-label': '영상 내보내기', 'aria-modal': true, closedby: 'closerequest', onclose: async () => { stop?.abort(); box.remove(); shade.remove(); removeEventListener('keydown', esc, true); off.removeEventListener('abort', leave); await free?.(); if (was?.isConnected) was.focus({ preventScroll: true }); } }, h('div', {}, h('header', {}, h('h2', {}, '영상 내보내기'), h('button.x', { 'aria-label': '닫기', onclick: () => box.close() }, '×')), body));
    const shade = h('.shade', blank(() => { if (!stop) box.close(); })), leave = () => box.close(), esc = (e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); if (!stop) box.close(); } }; off.addEventListener('abort', leave);
    // 이 PC가 만들 수 있는 코덱. 크기와 초당 장수마다 한 번 묻는다. 답을 듣기 전에는 undefined
    let maker = null; const known = new Map(), w = f?.a.info, mapOnly = () => opt.shape === 'only', again = () => opt.shape !== 'plain' || opt.say || opt.small;
    const cutting = () => opt.ext === 'edit', mapBits = () => advised(SET.only.size, SET.only.size, SET.fps) / 2; // 편집용: 게임 영상과 지도 영상을 따로
    const want = () => ({ only: advised(SET.only.size, SET.only.size, SET.only.fps) / 2, multi: advised(2560, others.length > 1 ? 1440 : 720, 60) }[opt.shape] ?? w.want), rate = (c) => bitsFor(c, ['plain', 'map'].includes(opt.shape) ? w : null, want(), opt.shape === 'plain' && !opt.small);
    const can = (c) => {
      if (!maker) return; const size = maker.sizeOf(opt.shape, w ? [w.w, w.h] : [], others.length + 1, opt.ext), fps = mapOnly() ? SET.only.fps : Math.min(SET.fps, Math.round(w.fps)), key = [c, ...size, fps].join();
      if (!known.has(key)) { known.set(key, undefined); maker.able(c, size, fps, rate(c)).then((ok) => { known.set(key, ok); if (!stop && box.isConnected) ask(); }); } return known.get(key);
    };
    const chosen = () => codecFor({ ext: opt.ext, codec: opt.codec, again: again(), src: w?.codec }, can);
    // 고른 대로면 만들 파일들 [{ name, spans, sec, size }]
    const plan = () => {
      const only = mapOnly(), codec = chosen(), whole = codec === 'copy', end = f ? f.a.o.dur : m.end / 10, put = (l) => (only ? l.map(([a, b]) => [Math.max(0, a + shift), Math.min(m.end / 10, b + shift)]) : l).filter(([a, b]) => b - a > 0.2);
      const day = new Date(m.at).toLocaleDateString('sv').slice(5), name = (t, text) => `${MAPS[m.map]?.[0] ?? m.mapName} ${day} ${stamp(t).replaceAll(':', '.')} ${text}`, clip = ([a, b]) => [Math.max(f?.a.o.from ?? 0, a), Math.min(end, b)];
      const list = opt.what === 'pick' ? all.filter((c) => picked.has(c.key)).map((c) => ({ name: name(c.t === null ? c.a : c.t / 10, c.text), spans: put([[c.a + tube, c.b + tube]]) })) // tube: 파일이 아닌 영상(유튜브)의 장면은 매치의 초로 바꿔 지도만 만든다
        : opt.what === 'fight' ? [{ name: name(0, '교전'), spans: put(f ? inFilm(battles(view.fights), f.offset, end) : battles(view.fights).map(([a, b]) => [Math.max(0, a / 10), b / 10])) }] : [{ name: name(opt.a, '구간'), spans: put([clip([opt.a - shift, opt.b - shift])]) }];
      const bits = (whole ? w.bits : codec ? rate(codec) : 0) + (cutting() ? mapBits() : 0); if (cutting()) list.splice(0, list.length, ...list.flatMap((x) => x.spans.map((s, i) => ({ name: x.spans.length > 1 ? `${x.name} ${i + 1}` : x.name, spans: [s] })))); return { whole, codec, bits, list: list.filter((x) => x.spans.length).map((x) => { const sec = x.spans.reduce((n, [a, b]) => n + b - a, 0) / (only ? opt.rate : 1); return { ...x, sec, size: opt.ext === 'gif' ? sec * 2.5e6 : sec * bits / 8 }; }) };
    };
    const time = (k, label) => { const el = h('input.num', { 'aria-label': label, value: stamp(opt[k]), inputmode: 'numeric', onchange: () => { const x = /^(?:(\d+):)?(\d+):(\d\d?)$/.exec(el.value.trim()); if (x) opt[k] = (x[1] ?? 0) * 3600 + x[2] * 60 + Number(x[3]); ask(); } }); return el; };
    const line = (text, ...kids) => h('.set', {}, h('span', {}, text), kids), pick = (k, label, l) => l.length > 1 && line(label, seg(label, l, opt[k], (v) => { opt[k] = v; ask(); }));
    const codecs = (now2) => {
      const l = [!mapOnly() && ['copy', '원본 그대로'], ...Object.entries(CODECS)].filter(Boolean), el = seg('코덱', l, now2, (v) => { opt.codec = v; ask(); });
      l.forEach(([c], i) => { const b = el.children[i], fits = EXTS[opt.ext].includes(c === 'copy' ? w.codec : c); b.disabled = !fits || (c === 'copy' ? again() : !can(c)); if (fits && c !== 'copy' && can(c) === false) b.append(h('small', {}, '이 PC에서 안 됨')); }); el.classList.add('codecs'); return line('코덱', el);
    };
    function ask() {
      if (cutting()) Object.assign(opt, { shape: 'plain', say: false, small: false });
      const film = opt.shape !== 'only', p = plan(), sum = p.list.reduce((n, x) => n + x.sec, 0), over = opt.ext === 'gif' && p.list.some((x) => x.sec > SET.gif.most), none = opt.ext !== 'gif' && !p.codec, at = [...body.querySelectorAll('button, input')].indexOf(document.activeElement);
      body.replaceChildren(...[
        pick('what', '무엇을', [picked.size && ['pick', `고른 장면 ${picked.size}`], (on || !f) && view.fights.some((x) => !x.small) && ['fight', '교전만'], ['span', '구간']].filter(Boolean)), opt.what === 'span' && line(on || !f ? '경기 시각' : '영상 시각', h('span.span', {}, time('a', '시작'), '~', time('b', '끝'))),
        !cutting() && pick('shape', '모양', shapes), on && film && !cutting() && pick('say', '자막', [[false, '끔'], [true, '총·거리·딜']]), pick('ext', '형식', [['mp4', 'MP4'], ['mkv', 'MKV'], ['webm', 'WebM'], ['gif', 'GIF'], on && ['edit', '편집용']].filter(Boolean)), opt.ext !== 'gif' && codecs(p.codec),
        opt.shape === 'plain' && !opt.say && opt.ext !== 'gif' && !cutting() && w.bits > w.want * 1.1 && pick('small', '용량', [[false, '그대로'], [true, '줄이기']]), !film && pick('rate', '속도', [[1, '1배'], [2, '2배'], [4, '4배'], [8, '8배']]),
        h('p.sum', {}, !p.list.length ? '내보낼 구간 없음' : none ? (known.size && ![...known.values()].includes(undefined) ? '이 PC에서 만들 수 있는 코덱 없음' : '') : over ? `GIF는 ${SET.gif.most}초까지` : `${cutting() ? `장면 ${p.list.length}개 · ` : p.list.length > 1 ? `파일 ${p.list.length}개 · ` : ''}${long(sum)} · ${opt.ext === 'gif' ? '' : `약 ${bytes(p.list.reduce((n, x) => n + x.size, 0))}`}`.replace(/ · $/, ''), p.whole && p.list.length > 0 && !cutting() && h('small', {}, '다시 인코딩하지 않아 시작이 몇 초 앞당겨질 수 있음')),
        h('.acts', {}, h('button.btn.main', { disabled: !p.list.length || over || none, onclick: () => run(p) }, '저장'), h('button.btn', { onclick: () => box.close() }, '취소')),
      ].filter(Boolean)); if (at >= 0) body.querySelectorAll('button, input')[at]?.focus();
    }
    async function run({ whole, codec, bits, list }) {
      stop = new AbortController(); used?.('#film', ''); const { signal } = stop, bar = h('progress', { max: 1, value: 0, 'aria-label': '내보내기 진행' }), said = h('p.sum', { role: 'status' }), sum = list.reduce((n, x) => n + x.sec, 0), only = opt.shape === 'only', t0 = performance.now(); let made = 0, held = 0, idle = 0;
      body.replaceChildren(h('.going', {}, bar, said), h('.acts', {}, h('button.btn', { onclick: () => stop?.abort() }, '취소')));
      const tell = (v) => { bar.value = v; const left = (performance.now() - t0 - idle) * (1 - v) / v / 1000; said.textContent = `${Math.floor(v * 100)}%${v > 0.02 ? ` · ${long(left)} 남음` : ''}`; }, rest = pacer(signal, (on2) => { if (on2) { held ||= performance.now(); said.textContent = '게임 중이라 멈춤. 배그를 껐으면 몇 분 뒤 이어짐'; } else if (held) { idle += performance.now() - held; held = 0; } }), names = [];
      try {
        const { make, edit } = await tool(), still = cutting() || ['map', 'only'].includes(opt.shape) || (opt.shape === 'multi' && others.length === 2) ? view.still() : null, main2 = f && { o: f.a.o, offset: f.offset, name: m.name(who()) };
        if (still) { const cv = new OffscreenCanvas(540, 540); still(cv, (list[0].spans[0][0] + (only ? 0 : shift)) * 10); await wait(1500); } // 자세한 지도 조각을 미리 받게 한다
        if (cutting()) names.push(await edit({ name: `${MAPS[m.map]?.[0] ?? m.mapName} ${new Date(m.at).toLocaleDateString('sv').slice(5)} 편집용`, clips: list.map((x) => ({ name: x.name.split(' ').slice(2).join(' '), span: x.spans[0] })), view: main2, copy: whole, codec: whole ? 'avc' : codec, bits: whole ? bitsFor('avc', w, want(), true) : bits - mapBits(), mapBits: mapBits(), still, end: m.end, lines: lines(m, who()) }, rest, tell));
        else for (const x of list) { names.push(await make({ shape: opt.shape, ext: opt.ext, spans: x.spans, views: only ? [] : opt.shape === 'multi' ? [main2, ...others.map((v) => ({ o: v.o, offset: v.offset, name: v.who === null ? '' : m.name(v.who) }))] : [main2], copy: whole, codec, bits, still, captions: opt.say && on && !only ? captions(m, who()) : null, rate: only ? opt.rate : 1, name: x.name, size: x.size }, rest, (v) => tell((made + v * x.sec) / sum))); made += x.sec; }
        body.replaceChildren(h('.going', {}, h('b', {}, `${names.length > 1 ? `파일 ${names.length}개 ` : ''}저장됨`), h('p.dim', {}, names.length > 1 ? '동영상/Pluno' : cutting() ? `동영상/Pluno/${names[0]}` : names[0])), h('.acts', {}, h('button.btn.main', { onclick: () => desk.show() }, '폴더 열기'), h('button.btn', { onclick: () => box.close() }, '닫기')));
      } catch (e) {
        if (!box.isConnected) return; if (stopped(e)) { toast(names.length ? `취소됨, 파일 ${names.length}개는 저장됨` : '취소됨'); stop = null; return ask(); }
        const plain = ['none', 'sound', 'full', 'codec'].includes(e.code); if (!plain) console.error(e); stop = null; ask(); body.prepend(h('p.sum', { role: 'alert' }, plain ? e.message : trouble('내보내기 실패', 41, e)));
      } finally { stop = null; }
    }
    ask(); tool().then((c) => { maker = c; if (!stop) ask(); }, (e) => fail('내보내기 준비 실패', 41, e)); document.body.append(box); box.offsetHeight; setTimeout(() => { box.before(shade); box.show(); addEventListener('keydown', esc, true); free = hold(); });
  }
  if (desk) look().catch((e) => { found = []; tops(); fail('녹화를 찾지 못함', 42, e); });
  mains(); return { top, main, draw: () => { mains(); tops(); }, add };
}

// ── 설정의 두 묶음 ── box: 채울 칸(section)
export async function rows(box, { h, seg, toast, trouble }) {
  const line = (text, ...kids) => h('.set', {}, h('span', {}, text), kids), oops = (e) => { console.error(e); toast(...trouble('저장하지 못함', 42, e)); };
  const P = globalThis.desktop?.record, tape = h('section'); let dirs = await desk.folders();
  const draw = () => {
    const change = (x) => desk.folders(x).then((r) => { dirs = r; draw(); }, oops);
    box.replaceChildren(...[h('h3', {}, '녹화 영상'), dirs.map((f, i) => line(h('span.path', { title: alias('path', f) }, alias('path', f)), h('button.quiet', { 'aria-label': `${alias('path', f)} 빼기`, onclick: () => change({ drop: i }) }, '빼기'))), dirs.length < 4 && line(['녹화 폴더', !dirs.length && h('small.gives', {}, 'OBS, 지포스, 스팀')], h('button.quiet', { onclick: () => change({ add: true }) }, '추가'))].flat().filter(Boolean));
  };
  const noise = h('section', {}, h('h3', {}, '큰 소리 장면'), [['lead', '앞', '초'], ['tail', '뒤', '초'], ['over', '소리 크기 (dB)', '']].map(([k, label, unit]) => line(label, seg(`큰 소리 장면 ${label}`, LOUD[k].map((v) => [v, `${k === 'over' ? '+' : ''}${v}${unit}`]), loudOf(localStorage.loud)[k], (v) => { localStorage.loud = JSON.stringify({ ...loudOf(localStorage.loud), [k]: v }); dispatchEvent(new Event('loud')); })))); box.after(noise);
  draw(); if (P) { noise.after(tape); const s = await P('state').catch(() => null); if (s) { tape.replaceChildren(); auto(tape, s, { P, h, seg, line, toast }); } else tape.remove(); }
}

// ── 자동 녹화 ── 앱(desktop/record.cjs)에 무엇을 하라고만 한다. 답은 { on, set, bad: 멈췄는지, rival: PubgAutoRecord가 있는지, say: 지금 상태, log: 배그 로그를 찾았는지 }
const OBS = { none: 'OBS 설정을 찾지 못함. OBS 28 이상을 한 번 켜기', off: 'OBS의 도구 → WebSocket 서버 설정에서 WebSocket 서버 사용 켜기', auth: '비밀번호가 다름. OBS를 껐다 켜기', old: 'OBS를 새 버전으로 바꾸기', slow: 'OBS가 답하지 않음', fail: 'OBS가 녹화를 시작하지 못함. OBS의 녹화 설정 확인' };
export const whyOf = (k, port) => (k === 'port' ? `OBS가 꺼져 있음. 켜져 있다면 WebSocket 서버 설정에서 포트${port ? ` ${port}` : ''}을 다른 번호로 바꾸기` : OBS[k] ?? 'OBS에 연결하지 못함');
export const saidOf = (s) => (!s.on ? '' : s.bad ? '오류 코드 A-44' : s.log === false ? '배그 로그를 찾지 못함' : { soon: '매치 접속, 곧 녹화', rec: '녹화 중', skip: '이 매치는 녹화하지 않음', off: whyOf(s.say?.why) }[s.say?.k] ?? '매치 기다리는 중');
export const slip = (delay, every) => { const [a, b] = lateBy(delay, every); return `${a ? `시작 ${a}초, ` : ''}끝 ${b}초까지 늦음`; };
// OBS에서 켜는 방법. 메뉴 이름은 OBS의 한국어 파일(ko-KR.ini) 그대로. 포트와 비밀번호는 desktop/obs.cjs가 OBS의 설정 파일에서 읽어 옮겨 적을 것이 없다
const howto = (h) => h('ol.howto', {}, [
  [['도구', ' → ', 'WebSocket 서버 설정'], h('.obs', {}, h('.obs-top', {}, '파일', h('span', {}, '편집'), h('b', {}, '도구'), '도움말'), h('.obs-drop', {}, h('b', {}, 'WebSocket 서버 설정')))],
  [['WebSocket 서버 사용', ' 켜기'], h('.obs', {}, h('.obs-top', {}, 'WebSocket 서버 설정'), h('.obs-row', {}, h('b', {}, '✓ WebSocket 서버 사용')))],
  [['서버 포트', '가 4455로 안 되면 4456처럼 바꾸기'], h('.obs', {}, h('.obs-top', {}, 'WebSocket 서버 설정'), h('.obs-row', {}, '서버 포트', h('b', {}, '4455')), h('.obs-row', {}, '서버 비밀번호', h('i', {}, '••••••')))],
  [['연결 시험', ' 누르기. 포트와 비밀번호는 OBS에서 자동으로 읽음'], h('.obs', {}, h('.obs-top', {}, 'Pluno'), h('.obs-row', {}, 'OBS 연결', h('b', {}, '연결 시험')))],
].map(([text, pic]) => h('li', {}, h('p', {}, text.map((t, i) => (i % 2 ? t : h('b', {}, t)))), h('div', { 'aria-hidden': 'true' }, pic))));
function auto(box, first, { P, h, seg, line, toast }) {
  let s = first, wait = false, told = null, how = false; const run = async (what, x) => { wait = true; draw(); try { s = await P(what, x) ?? s; } catch (e) { console.error(e); toast('자동 녹화 설정 실패'); } wait = false; draw(); };
  const test = async () => { wait = true; told = '연결하는 중'; draw(); const r = await P('test').catch(() => null); told = r?.ok ? `연결됨, OBS ${r.ok}` : whyOf(r?.why ?? r, r?.port); how = !r?.ok; wait = false; draw(); };
  function draw() {
    const set = { delay: 60, mode: 'all', every: 10, ...s.set }, pick = (k, label, l) => seg(label, l, set[k], (v) => run('set', { [k]: v })), btn = (text, f) => h('button.quiet', { disabled: wait, onclick: f }, text), was = box.contains(document.activeElement) ? document.activeElement.textContent : null;
    box.replaceChildren(...[h('h3', {}, '자동 녹화'),
      line(['매치마다 OBS 녹화', h('small.gives', { role: 'status' }, saidOf(s))], seg('매치마다 OBS 녹화', [[false, '끔'], [true, '켬']], s.on, (v) => run(v ? 'on' : 'off'))),
      line(h('small.gives', {}, '배틀그라운드의 매치 시작, 매치 종료 로그를 확인하여 OBS 자동녹화를 실행합니다. 공식적으로 허용된 방법은 아니니 주의하세요.')),
      s.on && s.rival && line(['PubgAutoRecord가 있음', h('small.gives', {}, '둘 중 하나만 켜기. 겹치지 않게 15초 늦게 시작')]),
      s.on && s.log === false && line(['배그 로그', h('small.gives', {}, 'TslGame.log를 찾지 못함')], btn('고르기', () => run('log'))),
      s.on && line('시작 지연', pick('delay', '시작 지연', [0, 30, 60, 120].map((v) => [v, `${v}초`]))), s.on && line(['추적 주기', h('small.gives', {}, slip(set.delay, set.every))], pick('every', '추적 주기', [5, 10, 30, 60].map((v) => [v, `${v}초`]))),
      s.on && line('녹화할 모드', pick('mode', '녹화할 모드', [['all', '모두'], ['battle', '배틀로얄만']])), s.on && line(['OBS 연결', h('small.gives', { role: 'status' }, told ?? '')], h('span.duo', {}, h('button.quiet', { 'aria-expanded': how, onclick: () => { how = !how; draw(); } }, '설정 방법'), btn('연결 시험', test))), s.on && how && howto(h),
    ].flat().filter(Boolean)); if (was) [...box.querySelectorAll('button')].find((b) => b.textContent === was)?.focus({ preventScroll: true });
  }
  globalThis.desktop.onRecord((x) => { if (box.isConnected && !wait) { s = x; draw(); } }); draw();
}
