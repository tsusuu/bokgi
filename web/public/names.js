// 앱 이름. HTML 제목·안내 글과 desktop/package.json에는 따로 적혀 있다
export const NAME = 'Pluno';
// 배그 기록의 총·소모품 이름. 봇과 화면이 같이 쓴다. 이름과 값은 items.js에 있다
import ITEMS from './items.js';
const names = (l, ids) => Object.fromEntries(l.flatMap((x) => ids(x).map((id) => [id, x.name])));
export const WEAPONS = names(ITEMS.guns, (g) => [g.id, ...(g.weap ? [g.weap] : []), ...(g.skins ?? [])]);
// 소모품(회복·부스트·투척). '미사용 소모품'은 여기 있는 것만 센다
export const USE = names([...ITEMS.heals, ...ITEMS.throws], (x) => [x.id]);
const any = (l) => new RegExp(`^(${l.map((x) => x.id).join('|')})`);
export const THROW = any(ITEMS.throws), NADE = any(ITEMS.throws.filter((x) => x.nade)); // 던지는 것 모두, 그중 적에게 던지는 것(nade)
// 지금 게임에 있는 것인지. log의 끝이 +이거나 log가 없으면 있다
export const live = (x) => !x.log || x.log.split(' ').at(-1)[0] === '+';
