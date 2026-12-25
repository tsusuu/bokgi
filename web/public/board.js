// 게시판: 건의, 분석 조건. 건의는 내 것만 보인다. 분석 조건의 목록은 서버가 10분마다 만든 것이고, 내가 쓴 글은 로그인했을 때 따로 받아 겹쳐 보인다. 화면 조각은 tools.js가 넘겨준다
import { BOARD, FIELDS, MAY, SHARED, STATES, USUAL, clean, may } from './posts.js';
import { sayCond } from './cond.js';

const day = (t) => { const d = new Date(t); return `${d.getMonth() + 1}/${d.getDate()}`; };
// 모두의 목록에 내 글을 겹친다. 막 쓴 글은 목록에 아직 없고, 내 것은 내가 받은 것이 더 새것이다. gone: 방금 지운 글
export function blend(all, mine, gone, kind) {
  const own = new Set(mine.map((p) => p.id)); return [...mine, ...(SHARED.includes(kind) ? all.filter((p) => !own.has(p.id)) : [])].filter((p) => p.kind === kind && !gone.has(p.id)).sort((a, b) => b.id - a.id);
}

let kind = 'idea', begun = false; const draft = {}; // 쓰다 만 글은 화면을 나갔다 와도 남는다(앱을 끄면 사라짐)
// 내 통계에서 고른 조건으로 글쓰기를 연다. 쓰던 글이 있으면 조건만 바꾼다
export function begin(cond) { kind = 'cond'; begun = true; (draft.cond ??= {}).cond = cond; }
export function screen(at, { h, seg, find, trouble, toast, login, run }) {
  let all = [], mine = [], writing = begun, shut = false, said = '불러오는 중'; begun = false; const gone = new Set(), list = h('.posts'), top = h('.board-top');
  // 로그인이 필요한 일. 실패는 짧게 알린다. 되면 답을, 아니면 null
  const act = async (name, more, fail) => {
    if (!find.linked()) { login(); return null; }
    const r = await find.ask(name, more); if (r.none) { login(); return null; } if (r.wait) { toast('요청이 많음, 1분 뒤 다시'); return null; }
    if (r.failed !== undefined) { toast(...trouble(fail, 21, r)); return null; } return r;
  };
  const put = (p) => { mine = [p, ...mine.filter((x) => x.id !== p.id)]; };
  async function load() {
    const [r, own] = await Promise.all([find.posts(), find.linked() ? find.ask('posts') : null]); if (shut) return;
    if (own?.mine) mine = own.mine; all = r.posts ?? []; said = r.posts ? '' : trouble('불러오기 실패', 20, r); draw();
  }
  // 한 번 더 물어보고 하는 버튼
  const twice = (text, sure, run) => { const b = h('button.quiet', { onclick: () => { if (b.dataset.on) { b.disabled = true; run().finally(() => { b.disabled = false; }); return; } b.dataset.on = 1; b.textContent = sure; }, onblur: () => { delete b.dataset.on; b.textContent = text; } }, text); return b; };
  const chips = (l) => h('ul.cond', {}, l.map(([k, v]) => h('li', {}, h('small', {}, k), v)));
  // 남에게 허용할 것 셋. 열람을 끄면 나만 보여 나머지는 고를 수 없다
  const allow = (bits, set) => h('.mays', { role: 'group', 'aria-label': '다른 사람에게 허용' }, h('small', {}, '다른 사람에게 허용'), [['see', '열람'], ['take', '실행'], ['edit', '재편집']].map(([k, name]) => h('button', { type: 'button', 'aria-pressed': k === 'see' ? !!(bits & MAY.see) : may(bits, k), disabled: k !== 'see' && !(bits & MAY.see), onclick: () => set(bits ^ MAY[k]) }, name)));
  // 글의 내용을 서버에서 받는다. 허용됐는지는 서버가 그때 확인한다
  const take = async (p, how) => { const r = await act('take', { id: p.id, how }, '불러오기 실패'); if (r?.shut) toast('작성자가 허용하지 않음'); return r?.post; };
  const remake = async (p) => { const x = await take(p, 'edit'); if (!x) return; draft[p.kind] = { title: x.title, ...Object.fromEntries(FIELDS[p.kind].map(([k]) => [k, x[k]]).filter(([, v]) => v !== undefined)), cond: x.cond, from: p.id }; writing = true; draw(); at.scrollIntoView({ block: 'start' }); list.querySelector('input')?.focus(); };
  function row(p) {
    const own = mine.some((x) => x.id === p.id), shared = SHARED.includes(p.kind), edit = async (more) => { const r = await act('edit', { id: p.id, ...more }, '저장 실패'); if (r?.done) { put({ ...p, ...more }); draw(); } };
    const acts = h('.acts', {}, h('small', {}, day(p.at)),
      p.kind === 'cond' && (own || may(p.may, 'take')) && h('button.quiet', { onclick: async () => { const x = await take(p); if (x) run(x.cond); } }, '내 통계에서 실행'),
      shared && (own || may(p.may, 'edit')) && h('button.quiet', { onclick: () => remake(p) }, '고쳐서 새 글'),
      own ? twice('삭제', '한 번 더 누르면 삭제', async () => { const r = await act('unpost', { id: p.id }, '삭제 실패'); if (r) { gone.add(p.id); draw(); } }) : twice('신고', '한 번 더 누르면 신고', async () => { if (await act('flag', { id: p.id }, '신고 실패')) toast('신고됨'); }));
    return h('article', { 'data-post': p.id }, h('h2', {}, p.title, shared ? !(p.may & MAY.see) && h('em', {}, '나만 보기') : h(`em.s${p.state}`, {}, STATES[p.state])), p.text && h('p', {}, p.text),
      p.kind === 'cond' && chips(p.say ?? sayCond(p.cond)), p.from && h('p', {}, h('small', {}, '원본'), titleOf(p.from)), own && shared && allow(p.may, (may) => edit({ may })), acts);
  }
  const titleOf = (id) => [...mine, ...all].find((x) => x.id === id && !gone.has(id))?.title ?? '지워졌거나 비공개';
  const mays = (old) => { const el = allow(old.may ?? USUAL, (v) => { old.may = v; el.replaceWith(mays(old)); }); return el; };
  function form() {
    const old = (draft[kind] ??= {}), els = {}, shared = SHARED.includes(kind), note = h('small', { role: 'alert' }), send = h('button.btn.main', {}, shared ? '올리기' : '보내기');
    const label = (k, name, el, must) => { els[k] = el; el.oninput = () => { old[k] = el.value; el.removeAttribute('aria-invalid'); }; if (old[k] !== undefined) el.value = old[k]; return h('label', {}, h('span', {}, name, !must && h('small', {}, '선택')), el); };
    const f = h('form.write', { onsubmit: async (e) => {
      e.preventDefault(); const o = Object.fromEntries(FIELDS[kind].map(([k]) => [k, els[k].value])); if (shared) Object.assign(o, { may: old.may ?? USUAL, from: old.from, cond: old.cond });
      const wrong = (k) => { els[k]?.setAttribute('aria-invalid', true); els[k]?.focus(); note.textContent = k === 'from' ? '원본의 재편집이 막힘' : '입력 확인'; }, bad = clean(kind, o).bad; if (bad) return wrong(bad);
      send.disabled = true; const r = await act('post', { kind, post: o }, '올리기 실패'); send.disabled = false; if (!r) return; if (r.bad) return wrong(r.bad); if (r.full) { note.textContent = `하루 ${r.full}개까지`; return; }
      draft[r.post.kind] = {}; put(r.post); writing = false; draw(); toast(shared ? '올림. 다른 사람에게는 10분 안에 보임' : '보냄');
    } }, FIELDS[kind].map(([k, name, max, lines, must]) => label(k, name, h(lines ? 'textarea' : 'input', { maxlength: max, rows: lines ? 3 : null }), must)),
      kind === 'cond' && h('.two.pickcond', {}, chips(sayCond(old.cond)), h('button.btn', { type: 'button', onclick: () => run(old.cond) }, '통계에서 바꾸기')),
      shared && mays(old), old.from && h('small', {}, `원본 · ${titleOf(old.from)}`),
      h('.send', {}, note, h('button.btn', { type: 'button', onclick: () => { if (old.from) delete draft[kind]; writing = false; draw(); } }, '닫기'), send));
    return f;
  }
  function draw() {
    const l = blend(all, mine, gone, kind);
    top.replaceChildren(...(writing ? [] : kind === 'cond' && !draft.cond?.cond ? [h('button.btn.main', { onclick: () => run() }, '내 통계에서 조건 고르기')] : [h('button.btn.main', { onclick: () => { if (!find.linked()) return login(); writing = true; draw(); list.querySelector('input')?.focus(); } }, `${BOARD[kind]} 쓰기`)]));
    list.replaceChildren(...(writing ? [form()] : []), ...(l.length ? l.map(row) : [h('p.none', {}, said || '글 없음')]));
  }
  at.append(h('.board', {}, seg('게시판 종류', Object.entries(BOARD), kind, (k) => { kind = k; writing = false; draw(); }), top, list)); draw(); load();
  return () => { shut = true; };
}
