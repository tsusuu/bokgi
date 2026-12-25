// 프로 감도 제보 창(feel.js)과 편의기능의 프로·스트리머 탭(계정 제보). 관리자가 승인해야 나온다
import { SENS, fits } from './sens.js';
import { SITE } from './move.js';
import * as veil from './veil.js';

const day = (t) => new Date(t).toLocaleDateString('ko-KR', { month: 'numeric', day: 'numeric' }), WHY = { name: '이름 확인', link: 'https:// 주소만', v: '감도 확인', own: '본인이 직접 등록한 선수' };
// 물어보기와 내 제보 목록. acts: [내 제보 읽기, 지우기], one(r): 한 줄의 [이름, 덧붙일 글], out: 로그인이 풀렸을 때
function desk({ h, find, trouble, login }, acts, one, out = () => {}) {
  const say = h('small', { role: 'alert' }), list = h('.sent');
  const act = async (what, more) => { const r = await find.ask(what, more); if (r.none) { out(); login(); return null; } if (r.wait) { say.textContent = '요청이 많음, 1분 뒤 다시'; return null; } if (r.failed !== undefined) { say.replaceChildren(...trouble('제보 처리 실패', 29, r)); return null; } return r; };
  const mine = (l) => list.replaceChildren(...(l.length ? [h('h3', {}, '내 제보'), ...l.map((r) => { const [name, more] = one(r), del = h('button.quiet', { type: 'button', onclick: async () => { if (!del.dataset.on) { del.dataset.on = 1; del.textContent = '한 번 더 누르면 삭제'; return; } del.disabled = true; if (await act(acts[1], { id: r.id })) mine(l.filter((x) => x !== r)); else del.disabled = false; }, onblur: () => { delete del.dataset.on; del.textContent = '삭제'; } }, '삭제'); return h('.one', {}, h('span', {}, `${name} `, h(`em.is-${r.state}`, {}, { wait: '검토 중', yes: '반영됨', no: '반영 안 됨' }[r.state]), h('small', {}, `${more} · ${day(r.at)}`)), del); })] : []));
  return { say, list, act, load: () => act(acts[0]).then((r) => { if (r?.mine) mine(r.mine); }) };
}
// 제보 창의 틀. put({ act, close, say, send }): 폼, own: 내 제보도 창에 보일지
function sheet(ui, title, acts, put, one, own = true) {
  const { h, find, login, blank } = ui; if (!find.linked()) return login();
  const { say, list, act, load } = desk(ui, acts, one, () => box.close()), send = h('button.btn.main', {}, '보내기');
  const box = h('dialog.settings.linking.report', { 'aria-label': title, onclose: () => box.remove(), ...blank(() => box.close()) }, h('header', {}, h('h2', {}, title), h('button.x', { type: 'button', 'aria-label': '닫기', onclick: () => box.close() }, '×')), h('div', {}, put({ act, say, send, close: () => box.close() }), list));
  document.body.append(box); box.showModal(); box.querySelector('input').focus(); if (own) load();
}
export const report = (ui, pros) => sheet(ui, '프로 감도 제보', ['feels', 'unfeel'], ({ act, close, say, send }) => {
  const { h, toast } = ui, name = h('input', { maxlength: 30, required: true, list: 'feel-names', autocomplete: 'off' }), link = h('input', { type: 'url', maxlength: 300, required: true, placeholder: 'https://', autocomplete: 'off' });
  const dials = SENS.map((f) => { const el = h('input', { type: 'text', inputmode: 'decimal', maxlength: 6, 'aria-label': f[1], oninput: () => el.setAttribute('aria-invalid', !ok()) }), read = () => (el.value.trim() ? Number(el.value.replace(',', '.')) : null), ok = () => read() === null || fits(f, read()); return { f, el, read, ok }; });
  return h('form.write', { onsubmit: async (e) => {
    e.preventDefault(); say.textContent = ''; const wrong = dials.find((d) => !d.ok()), v = Object.fromEntries(dials.filter((d) => d.read() !== null).map((d) => [d.f[0], d.read()]));
    if (wrong) { const [, label, min, max, dot] = wrong.f; wrong.el.focus(); say.textContent = `${label} ${min}~${max}${dot ? `, 소수 ${dot}자리` : ''}`; return; } if (!Object.keys(v).length) { dials[0].el.focus(); say.textContent = '감도 입력'; return; }
    send.disabled = true; const r = await act('feel', { name: name.value, link: link.value, v }); send.disabled = false; if (!r) return;
    if (!r.ask) { say.textContent = r.full ? `하루 ${r.full}번까지` : WHY[r.bad] ?? '입력 확인'; return; } toast('제보 보냄'); close();
  } }, h('label', {}, h('span', {}, '이름'), name, h('datalist', { id: 'feel-names' }, pros.map((p) => h('option', { value: p.name })))), h('label', {}, h('span', {}, '본인이 공개한 주소'), link), h('.dials', {}, dials.map((d) => h('label', {}, h('span', {}, d.f[1]), d.el))),
  h('small', {}, '관리자 확인 뒤 표시 ', h('a', { href: `${SITE}/privacy#feel`, target: '_blank', rel: 'noreferrer' }, '자세히')), h('.send', {}, say, send));
}, (r) => [r.name, SENS.filter(([k]) => r.v[k] !== undefined).map(([k, n]) => `${n} ${r.v[k]}`).join(', ')]);

const KIND = { pro: 'Pro', stream: 'Streamer' }, FIX = { nick: '배그 닉네임 확인', who: '이름 확인', team: '팀 확인', live: '방송 플랫폼 선택', link: 'http:// 또는 https:// 주소만', listed: '이미 명단에 있음' }, PROS = ['pros', 'unpro'], line = (r) => [veil.who(r.nick), KIND[r.kind]];
const tell = (ui, sent) => sheet(ui, '프로·스트리머 계정 제보', PROS, ({ act, close, say, send }) => {
  const { h, seg, toast } = ui, text = (max, more) => h('input', { maxlength: max, autocomplete: 'off', ...more }), nick = text(30, { required: true, pattern: '[A-Za-z0-9_\\-]{2,30}', spellcheck: 'false' }), who = text(40, { required: true }), team = text(40), link = text(300, { type: 'url', required: true, placeholder: 'https://' });
  const live = h('select', {}, [['', '선택'], ['soop', 'SOOP'], ['chzzk', '치지직'], ['twitch', 'Twitch'], ['youtube', 'YouTube']].map(([v, t]) => h('option', { value: v }, t))), row = (label, el) => h('label', {}, h('span', {}, label), el), where = h('div');
  let kind = 'pro'; const draw = () => { live.required = kind === 'stream'; where.replaceChildren(kind === 'pro' ? row('팀 (없으면 비움)', team) : row('방송 플랫폼', live)); }; draw();
  return h('form.write', { onsubmit: async (e) => {
    e.preventDefault(); say.textContent = ''; send.disabled = true; const r = await act('pro', { nick: nick.value, who: who.value, kind, team: team.value, live: live.value, link: link.value }); send.disabled = false; if (!r) return;
    if (!r.ask) { say.textContent = r.full ? `하루 ${r.full}번까지` : FIX[r.bad] ?? '입력 확인'; return; } toast('제보 보냄'); close(); sent();
  } }, row('배그 닉네임', nick), seg('구분', Object.entries(KIND), kind, (k) => { kind = k; draw(); }), row('이름', who), where, row('본인이나 팀이 공개한 주소', link),
  h('small', {}, '본인이나 팀이 공개한 계정만 제보 ', h('a', { href: `${SITE}/privacy#pro`, target: '_blank', rel: 'noreferrer' }, '자세히')), h('.send', {}, say, h('button.btn', { type: 'button', onclick: close }, '취소'), send));
}, line, false);
export function screen(at, ui) {
  const { h, find } = ui, { say, list, load } = desk(ui, PROS, line);
  at.append(h('.tell', {}, h('button.btn.main', { onclick: () => tell(ui, load) }, '프로·스트리머 계정 제보'), say, list)); if (find.linked()) load();
}
