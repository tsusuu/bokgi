// 앱이 없을 때 보는 한 사람의 전적(/player#닉네임, open.js가 넘긴다). 로그인 없이 앱의 닉네임 검색과 같은 서버를 쓴다
import { packer, info } from './pack.js';
import { MAPS } from './review.js';
import { onPC } from './move.js';

const $ = (id) => document.getElementById(id), name = location.hash.slice(1), told = $('told'), more = $('more'), STEP = 10;
const MODES = { squad: '스쿼드 TPP', 'squad-fpp': '스쿼드 FPP', duo: '듀오 TPP', 'duo-fpp': '듀오 FPP', solo: '솔로 TPP', 'solo-fpp': '솔로 FPP' }, TYPES = { competitive: '경쟁전', official: '일반전', custom: '커스텀' };
const el = (tag, cls, ...kids) => { const x = document.createElement(tag); x.className = cls; x.append(...kids); return x; };
const num = (v, unit) => el('span', 'n', el('b', '', v.toLocaleString('ko-KR')), el('small', '', unit));
const post = (path, body) => fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).then((r) => r.json());
const when = new Intl.DateTimeFormat('ko-KR', { month: 'numeric', day: 'numeric', hour: 'numeric', minute: '2-digit' });

function row(match, account) {
  const i = info(packer(match).finish(), [account]);
  return el('div', `m${i.rank === 1 ? ' win' : ''}`, el('div', 'go', el('b', 'rank', i.rank ? `#${i.rank}` : '-'),
    el('span', 'what', el('b', '', (MAPS[i.map] ?? [i.map])[0], el('small', '', `${TYPES[i.type] ?? ''} ${MODES[i.mode] ?? i.mode}`)), el('span', 'turn', el('small', '', when.format(i.at)), el('small', '', i.names.join(', ')))), num(i.kills, '킬'), num(i.dmg, '딜량')));
}
async function season(id) {
  const s = await post(`/app/tier/${id}`, {});
  if (s.busy || s.wait) { const n = Math.max(5, s.wait ?? 60); $('season').textContent = `시즌 기록 조회 한도, ${n}초 후 다시 불러옴`; setTimeout(() => season(id).catch(console.error), n * 1000); return; }
  $('season').textContent = s.rounds ? `${MODES[s.mode] ?? s.mode} · ${s.tier} ${s.rp.toLocaleString('ko-KR')}점 · ${s.rounds}판 ${s.wins}승 · 평균 딜량 ${s.dmg} · KDA ${s.kda ?? '-'}` : s.failed || s.error ? `시즌 기록 불러오기 실패${s.code ? `, 오류 코드 ${s.code}` : ''}` : '이번 시즌 경쟁전 기록 없음';
}
async function start() {
  const r = await post('/app/search', { name });
  if (r.wait) { told.textContent = `검색 한도, ${r.wait}초 후 다시 불러옴`; setTimeout(run, Math.max(3, r.wait) * 1000); return; }
  if (!r.id) { told.textContent = r.none ? '없는 닉네임 (스팀만)' : r.hidden ? '매치 기록 비공개' : `불러오기 실패${r.code ? `, 오류 코드 ${r.code}` : ''}`; return; }
  if (r.clan) $('name').append(el('span', 'clan', r.clan.tag || r.clan.name || '클랜'));
  season(r.id).catch(console.error);
  const ids = [...r.matches]; let lost = 0;
  more.onclick = async () => {
    more.hidden = true; told.hidden = false; told.textContent = '불러오는 중';
    if (!ids.length) { told.textContent = '최근 14일 매치 없음'; return; }
    const next = ids.slice(0, STEP), got = await post('/app/matches', next).catch((e) => (console.error(e), {}));
    if (!Array.isArray(got)) { told.textContent = got.wait ? '조회 한도, 1분 후 다시' : '매치를 불러오지 못함'; more.hidden = false; return; }
    ids.splice(0, STEP); const rows = got.filter(Boolean).map((m) => row(m, r.id)); lost += got.length - rows.length;
    $('list').append(...rows); more.hidden = !ids.length; told.hidden = !lost; told.textContent = `매치 ${lost}개를 불러오지 못함`;
  };
  await more.onclick();
}
const run = () => start().catch((e) => { console.error(e); told.hidden = false; told.textContent = '불러오기 실패, 인터넷 연결 확인'; });

if (/^[\w-]{2,30}$/.test(name)) {
  $('name').textContent = name; document.title = `${name} · Pluno`; $('app').href = `bokgi://open/p-${name}`; if (!onPC()) $('app').remove();
  run();
} else { $('app').remove(); told.textContent = '없는 닉네임 (스팀만)'; }
