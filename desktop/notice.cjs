// 윈도우·맥 알림: 뒤에 두고 연 매치의 분석이 끝났을 때, 배그가 14일 뒤 지우는 매치가 하루 남았을 때. 방해금지 시간에는 알리지 않는다. 시계만 보고 게임은 보지 않는다. 모두 끄면 타이머도 없다
const fs = require('node:fs'), path = require('node:path');
const DAY = 86_400_000, TOGETHER = DAY / 2, LIFE = 14 * DAY; // TOGETHER: 이 안에 이어서 사라질 매치는 한 번에 알린다
const time = (t, or) => (/^([01]\d|2[0-3]):[0-5]\d$/.test(t) ? t : or);
const clean = (x) => ({ done: x?.done === true, soon: x?.soon === true, sound: x?.sound !== false, quiet: { on: x?.quiet?.on === true, from: time(x?.quiet?.from, '20:00'), to: time(x?.quiet?.to, '01:00') } });
// 방해금지가 끝나는 때(ms). 지금이 그 시간이 아니면 0. 자정을 넘기는 시간도 된다
function until({ on, from, to }, now) {
  if (!on || from === to) return 0;
  const at = (hm, day) => { const d = new Date(now), [h, m] = hm.split(':'); d.setDate(d.getDate() + day); d.setHours(h, m, 0, 0); return +d; };
  for (const day of [-1, 0]) { const end = at(to, day + (from > to ? 1 : 0)); if (now >= at(from, day) && now < end) return end; }
  return 0;
}
// pop({ title, body, spot, sound }): 알림을 띄우는 일
function notice({ dir, pop }) {
  const file = path.join(dir, 'notice.json'); let old = null; try { old = JSON.parse(fs.readFileSync(file, 'utf8')); } catch { /* 처음 */ }
  let now = clean(old), told = Number(old?.told) || 0, list = [], timer = null; // told: 알린 매치 중 가장 늦게 한 것의 때, list: 상세 전적을 아직 받지 않은 매치를 한 때
  const save = () => { fs.writeFileSync(`${file}.new`, JSON.stringify({ ...now, told })); fs.renameSync(`${file}.new`, file); };
  const plan = () => {
    clearTimeout(timer); timer = null; if (!now.soon) return;
    const t = Date.now(), left = list.filter((at) => at > told && at + LIFE > t); if (!left.length) return;
    const due = Math.max(left[0] + LIFE - DAY, until(now.quiet, t)); if (due > t) { timer = setTimeout(plan, Math.min(due - t, DAY)); return; }
    const all = left.filter((at) => at + LIFE - DAY <= t + TOGETHER); told = all.at(-1); save();
    pop({ title: `곧 사라질 매치 ${all.length}개`, body: '열어 두면 이 PC에 계속 남음', spot: '', sound: now.sound }); plan();
  };
  return {
    state: () => now,
    set(x) { now = clean({ ...now, ...x, quiet: { ...now.quiet, ...x?.quiet } }); save(); plan(); return now; },
    soon(l) { list = Array.isArray(l) ? l.filter((t) => Number.isSafeInteger(t) && t > 0).sort((a, b) => a - b) : []; plan(); },
    done(text, spot) { if (now.done && !until(now.quiet, Date.now())) pop({ title: '분석 완료', body: String(text).slice(0, 80), spot: String(spot), sound: now.sound }); },
  };
}
module.exports = { notice, until };
