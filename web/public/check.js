import { board } from './keys.js';
// 게임 전 점검: 마우스 가속, 주사율, 배그 설정 파일과 조작키를 보여 주고(읽기만) 누르면 지역별 핑을 잰다. 읽는 일은 앱(desktop/check.cjs)이 한다
const MODES = ['전체 화면', '테두리 없는 창', '창'], size = (m) => `${m.w}×${m.h}`;
// 줄마다 [이름, 값, 고칠 곳이 있으면 그 설명]
export function rows(s) {
  const out = [];
  if (s.win) out.push(['마우스 가속', s.mouse ? (s.mouse.boost ? '켜짐' : '꺼짐') : '읽지 못함', s.mouse?.boost && '제어판 → 마우스 → 포인터 옵션 → 포인터 정확도 향상']);
  s.screens.forEach((d, i) => out.push([s.screens.length > 1 ? `모니터 ${i + 1}` : '모니터', `${size(d)} ${d.hz}Hz`, d.top > d.hz + 1 && `${d.top}Hz까지 가능. 윈도우 설정 → 디스플레이 → 고급 디스플레이`]));
  if (s.win) out.push(['배그 화면', s.game?.w && s.game.h ? [size(s.game), MODES[s.game.mode]].filter(Boolean).join(' ') : '설정 파일 없음']);
  if (s.game && s.game.vsync !== null) out.push(['배그 수직 동기화', s.game.vsync ? '켜짐' : '꺼짐']);
  return out;
}
export function screen(at, { h, seg, trouble, toast }) {
  const list = h('dl.checks'), again = h('button.btn', { onclick: () => load() }, '다시 읽기'), said = h('p.dim', { role: 'status' }), table = h('table.pings', { hidden: true }), pad = h('section.kb-pane', { hidden: true }), shown = {}, stop = new AbortController(), go = h('button.btn.main', { onclick: () => measure() }, '측정'); let gone = false;
  at.append(h('.pre', {}, h('section', {}, h('header', {}, h('h2', {}, '설정'), again), list), h('section', {}, h('header', {}, h('h2', {}, '핑 측정', h('small', {}, '아마존 AWS')), go), said, table), pad));
  async function load() {
    again.disabled = true; pads(); const s = await desktop.check().catch((e) => (console.error(e), null)); if (gone) return; again.disabled = false;
    list.replaceChildren(...(s ? rows(s).map(([k, v, fix]) => h(`div${fix ? '.fix' : ''}`, {}, h('dt', {}, k), h('dd', {}, h('b', {}, v), fix && h('small', {}, fix)))) : [h('div', {}, h('dd', {}, trouble('읽지 못함', 25, {})))]));
  }
  // 파일만 읽어 금방 끝나므로 위의 설정(윈도우에 묻는다)을 기다리지 않는다
  async function pads() {
    if (!desktop.keys) return; const [text, game] = await Promise.all([desktop.keys(), desktop.game()]).catch((e) => (console.error(e), [])); if (gone) return; const now = JSON.stringify([text, game?.rest, game?.mark]); if (now === shown.now) return; shown.now = now;
    pad.hidden = text === null && !/Windows/.test(navigator.userAgent); if (!pad.hidden) pad.replaceChildren(h('header', {}, h('h2', {}, '배그 조작키')), board(h, seg, text, game, choose, shown)); // 배그가 없는 맥에서는 숨긴다
  }
  async function choose() { const r = await desktop.keys(true).catch((e) => (console.error(e), false)); if (gone) return; if (r === false) return toast('배그 설정 파일이 아님'); load(); }
  // 배그에서 키를 바꾸면 다시 그린다. 이 창을 보고 있을 때만 읽는다(게임 중에는 배그가 앞에 있다)
  const look = () => { if (document.hasFocus()) pads(); }, tick = setInterval(look, 3000); addEventListener('focus', look, { signal: stop.signal });
  async function measure() {
    go.disabled = true; said.textContent = '측정 중'; const l = await desktop.pings().catch((e) => (console.error(e), null)); if (gone) return; go.disabled = false; said.textContent = l?.some((x) => x.ms) ? '' : '측정 실패. 인터넷 연결 확인'; if (!l) return;
    table.hidden = false; const cell = (v, bad) => h(`td${bad ? '.foe' : ''}`, {}, v);
    table.replaceChildren(h('tr', {}, ['지역', '핑', '흔들림', '손실'].map((x) => h('th', {}, x))), ...l.map((x) => h('tr', {}, h('th', {}, x.name), ...(x.ms ? [cell(`${Math.round(x.ms)}ms`), cell(`${Math.round(x.sway)}ms`), cell(`${Math.round(x.lost / x.of * 100)}%`, x.lost > 0)] : [cell('-'), cell('-'), cell(x.failed ? '-' : '100%', !x.failed)]))));
  }
  load(); return () => { gone = true; clearInterval(tick); stop.abort(); };
}
