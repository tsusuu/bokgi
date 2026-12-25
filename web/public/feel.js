// 감도: 내 값, 프로·스트리머가 스스로 공개하거나 넣은 값(prosens.js, 서버의 src/feels.js), 동의한 이용자들의 티어별 가운데 값을 한 표에 나란히. guide.js의 탭
import { SENS, cleanSens, fits, joinFeels, spot } from './sens.js';
import { report } from './feelask.js';
import BASE from './prosens.js';
import { tierOf } from './rp.js';
import { SITE } from './move.js';

let who = '', tier = '';
export function feel(at, ui) {
  const { h, seg, find, trouble, toast } = ui; let PROS = joinFeels(BASE), own = null, all = null, gone = false; try { own = cleanSens(JSON.parse(localStorage.sens)); } catch { /* 처음 */ } own ??= {};
  const box = (k) => { try { return JSON.parse(localStorage[k]); } catch { return null; } }, num = (v) => (v === undefined || v === null ? '-' : v.toLocaleString('ko-KR'));
  // 내 이번 시즌 티어. 하루에 한 번만 묻고, 모르면 '없음'
  const mine = async () => {
    const name = find.self(), kept = box('sensTier'); if (!name) return '없음'; if (kept?.name === name && Date.now() - kept.at < 86_400_000) return kept.tier;
    const me = await find.starred(name).catch(() => null), r = me?.id && await find.tier(me.id).catch(() => null); if (!r || r.busy || r.failed !== undefined || r.error) return '없음';
    const t = r.rounds ? tierOf(r.rp).tier : '없음'; localStorage.sensTier = JSON.stringify({ name, tier: t, at: Date.now() }); return t;
  };
  const note = h('small', { role: 'status' }), table = h('table'), consent = h('.set'), say = (r) => note.replaceChildren(...(r.done ? [] : r.wait ? ['요청이 많음, 1분 뒤 다시'] : trouble('저장 실패', 22, r)));
  // 낸 뒤에 값을 고치면 낸 값도 바꾼다. 마지막 칸을 고치고 1초 뒤에 한 번
  let turn; const send = () => { clearTimeout(turn); if (find.giving('sens') && Object.keys(own).length) turn = setTimeout(async () => say(await find.give('sens', true, { tier: await mine(), v: own })), 1000); };
  const field = (f) => {
    const [k, name, min, max, dot] = f, el = h('input', { type: 'text', inputmode: 'decimal', maxlength: 6, 'aria-label': `내 ${name}`, value: own[k] ?? '' }), read = () => (el.value.trim() ? Number(el.value.replace(',', '.')) : null);
    el.oninput = () => el.setAttribute('aria-invalid', read() !== null && !fits(f, read()));
    el.onchange = () => { const v = read(); if (v !== null && !fits(f, v)) return void (note.textContent = `${name} ${min}~${max}${dot ? `, 소수 ${dot}자리` : ''}`); note.textContent = ''; if (v === null) delete own[k]; else own[k] = v; localStorage.sens = JSON.stringify(own); send(); };
    return el;
  }, inputs = SENS.map(field);
  const ask = () => consent.replaceChildren(h('span', {}, '내 감도를 익명 통계에 제공', h('small.gives', {}, '위의 값과 티어만 ', h('a', { href: `${SITE}/privacy#sens`, target: '_blank', rel: 'noreferrer' }, '자세히'))), seg('내 감도를 익명 통계에 제공', [[false, '동의 안 함'], [true, '동의']], find.giving('sens'), async (on) => {
    if (on && !Object.keys(own).length) { ask(); note.textContent = '내 값을 먼저 입력'; return; }
    clearTimeout(turn); const r = await find.give('sens', on, on ? { tier: await mine(), v: own } : {}); if (gone) return; say(r); if (r.done) toast(on ? '제공함' : '낸 값 지움'); ask();
  }));
  function draw() {
    const pro = PROS.find((p) => p.name === who) ?? PROS[0], tiers = Object.keys(all ?? {}), g = all?.[tiers.includes(tier) ? tier : tiers[0]];
    const pick = PROS.length > 0 && h('select', { 'aria-label': '프로', onchange: (e) => { who = e.target.value; draw(); } }, PROS.map((p) => h('option', { value: p.name, selected: p === pro }, p.name)));
    const group = tiers.length > 0 && h('select', { 'aria-label': '티어', onchange: (e) => { tier = e.target.value; draw(); } }, tiers.map((t) => h('option', { value: t, selected: all[t] === g }, `${t} ${all[t].n}명`)));
    table.replaceChildren(h('tr', {}, h('th', {}), h('th', { scope: 'col' }, '나'), pick && h('th', { scope: 'col' }, pick), h('th', { scope: 'col' }, group || '이용자')),
      ...SENS.map(([k, name], i) => { const l = g?.v[k]; return h('tr', {}, h('th', { scope: 'row' }, name), h('td', {}, inputs[i]), pick && h('td', {}, num(pro.v[k])), h('td', {}, l ? [num(spot(l, .5)), h('small', {}, `${num(spot(l, .25))}~${num(spot(l, .75))}`)] : '-')); }),
      ...(pro?.gear ?? []).map(([name, v]) => h('tr', {}, h('th', { scope: 'row' }, name), h('td', {}), h('td.gear', {}, v), h('td', {}))));
    from.replaceChildren(...(!pro ? [] : [...(pro.own ? [h('em', {}, '본인'), ` ${pro.seen} 수정`] : [src(pro.from, `${pro.name} 출처`), ` ${pro.seen} 확인`]), ...(pro.gearFrom && pro.gearFrom !== pro.from ? [' · ', src(pro.gearFrom, '장비 출처'), ` ${pro.gearSeen} 확인`] : [])]), ...(g ? [`${pro ? ' · ' : ''}이용자: 가운데 값과 25~75%`] : all ? [`${pro ? ' · ' : ''}이용자 표본 부족`] : []));
  }
  const src = (href, t) => h('a', { href, target: '_blank', rel: 'noreferrer' }, t), from = h('p.dim');
  const mineUrl = () => `${SITE}/streamer?${new URLSearchParams({ for: 'sens', ...own })}`, self = h('a.btn', { href: mineUrl(), target: '_blank', rel: 'noreferrer', onclick: () => { self.href = mineUrl(); } }, '프로·스트리머 본인 등록');
  at.append(h('.feel', {}, table, from, h('.adds', {}, h('button.btn', { onclick: () => report(ui, PROS) }, '프로 감도 제보'), self), consent, note)); ask(); draw();
  find.feels().then((r) => { if (gone || !r?.feels) return; PROS = joinFeels(BASE, r); draw(); });
  find.sens().then((r) => { if (gone) return; if (r.sens) { all = r.sens; draw(); } else note.replaceChildren(...trouble('이용자 감도 불러오기 실패', 23, r)); });
  return () => { gone = true; };
}
