// 배그 조작키를 키보드 모양에 놓고, 플루노의 전역 단축키와 겹치는지 본다. 글은 앱(desktop/check.cjs)이 GameUserSettings.ini에서 읽어 준 CustomInputSettins 한 줄
// 형식과 기본값은 공개된 실제 설정 파일들(2017~2026)로 확인했다. 게임은 바꾸지 않은 키를 파일에서 빼기도 해서, 파일에 없는 기능은 둘 이상의 파일에서 같았던 BASE의 값을 쓴다
// 기능: [이름, 쓰는 때(f 걸을 때, c 탈것, 없으면 둘 다), 기본 키들]
const BASE = {
  'MoveForward+': ['앞으로', 'f', 'W'], 'MoveForward-': ['뒤로', 'f', 'S'], 'MoveRight-': ['왼쪽', 'f', 'A'], 'MoveRight+': ['오른쪽', 'f', 'D'],
  Sprint: ['달리기', 'f', 'LeftShift'], Walk: ['걷기', 'f', 'LeftControl'], Jump: ['점프·파쿠르', 'f', 'SpaceBar'], JumpOnly: ['점프', 'f', ''], VaultOnly: ['파쿠르', 'f', ''], ToggleCrouch: ['앉기', 'f', 'C'], ToggleProne: ['엎드리기', 'f', 'Z'], ToggleAutoRun: ['자동 달리기', 'f', 'Equals NumLock'], 'MoveUp+': ['수영 위로', 'f', 'SpaceBar'], 'MoveUp-': ['수영 아래로', 'f', 'C'],
  PeekLeft: ['왼쪽 기울이기', 'f', 'Q'], PeekRight: ['오른쪽 기울이기', 'f', 'E'], Interact: ['상호작용', '', 'F'], ReleaseFollowParachute: ['낙하 따라가기 해제', 'f', 'F'], SecondaryInteraction: ['보조 상호작용', '', 'H'], HoldRotation: ['둘러보기', '', 'LeftAlt'], ToggleCamera: ['시점 전환', '', 'V'],
  Fire: ['발사', 'f', 'LeftMouseButton'], ADS: ['조준', 'f', 'RightMouseButton'], Aim: ['조준', 'f', ''], Targeting: ['조준', 'f', ''], HoldAngled: ['캔티드 조준', 'f', 'Alt+RightMouseButton'], HoldBreath: ['숨 참기', 'f', 'LeftShift'], Reload: ['장전', 'f', 'R'], ToggleFiringMode: ['발사 모드', 'f', 'B'],
  Weapon_1: ['주무기 1', 'f', 'One'], Weapon_2: ['주무기 2', 'f', 'Two'], Weapon_3: ['보조무기', 'f', 'Three'], Weapon_4: ['근접무기', 'f', 'Four'], Weapon_5: ['투척무기', 'f', 'Five'], NextWeapon: ['다음 무기', 'f', ''], PrevWeapon: ['이전 무기', 'f', ''], Unarm: ['무기 넣기', 'f', 'X'], WeaponInspection: ['무기 살펴보기', 'f', 'J'],
  ScopeZoomIn: ['배율 올리기', 'f', 'MouseScrollUp'], ScopeZoomOut: ['배율 내리기', 'f', 'MouseScrollDown'], ReticleBrightnessUp: ['조준점 밝게', 'f', 'MouseScrollUp'], ReticleBrightnessDown: ['조준점 어둡게', 'f', 'MouseScrollDown'], IncreaseZeroing: ['영점 올리기', 'f', 'PageUp'], DecreaseZeroing: ['영점 내리기', 'f', 'PageDown'], ResetZeroing: ['영점 초기화', 'f', 'MiddleMouseButton'],
  UseGrenade: ['수류탄', 'f', ''], UseSmokeBomb: ['연막탄', 'f', ''], UseFlashBang: ['섬광탄', 'f', ''], UseMolotov: ['화염병', 'f', ''], UseBluezoneGrenade: ['블루존 수류탄', 'f', ''], UseDecoyGrenade: ['디코이', 'f', ''], UseStickyBomb: ['점착폭탄', 'f', ''], UseC4: ['C4', 'f', ''], UseSpikeTrap: ['스파이크 트랩', 'f', ''], ToggleQuickThrow: ['던지는 방식', 'f', 'RightMouseButton'], StartCookingThrowable: ['핀 뽑기', 'f', 'R'], ToggleThrowableItemWheel: ['투척 휠', '', 'G F1'],
  UseMedKit: ['의료용 키트', '', 'Seven'], UseFirstAid: ['구급상자', '', 'Eight'], UseBandage: ['붕대', '', 'Nine'], UseBoostItem: ['부스트', '', 'Zero'], UseHealItem: ['회복', '', 'Hyphen'], UseEnergyDrink: ['에너지 드링크', '', ''], UsePainKiller: ['진통제', '', ''], ToggleHealItemWheel: ['회복 휠', '', 'Tilde F2'],
  ToggleInventory: ['가방', '', 'Tab I'], ItemStackCountHandling: ['수량 나누기', '', 'LeftControl'], ToggleMap: ['지도', '', 'M'], ToggleExtendedMinimap: ['미니맵 확대', '', 'N'], SetMapMarkerAtCurrentPosition: ['내 자리 핀', '', 'Insert'], DeleteMyMarker: ['핀 지우기', '', 'Delete'], SetPingAtViewingTarget: ['보는 곳 핀', '', 'Alt+MiddleMouseButton'],
  ToggleRadioMessageTextWheel: ['무전 휠', '', 'MiddleMouseButton'], RequestInventoryRadioMessage: ['가방에서 요청', '', 'MiddleMouseButton'], ToggleEmoteWheel: ['감정 표현 휠', '', 'F4'], PushToTalk: ['말하기', '', 'T'], ToggleMuteVoiceChat: ['음성 끄기', '', 'Ctrl+T'], SwitchVoiceChannel: ['음성 채널', '', 'Ctrl+Y'], ToggleDirectMessageInGame: ['채팅', '', 'Enter'],
  ToggleMuteMasterVolume: ['전체 소리 끄기', '', 'Ctrl+M'], SoundDucking: ['소리 줄이기', '', 'F7'], ToggleUI: ['화면 표시 숨김', '', 'Ctrl+U'], ToggleKeyHint: ['키 안내', '', 'Alt+K'], ToggleSpawnTool: ['훈련장 도구', '', 'Comma'],
  'VehicleMoveForward+': ['앞으로', 'c', 'W'], 'VehicleMoveForward-': ['뒤로', 'c', 'S'], 'VehicleMoveRight-': ['왼쪽', 'c', 'A'], 'VehicleMoveRight+': ['오른쪽', 'c', 'D'], Handbrake: ['핸드 브레이크', 'c', 'SpaceBar'], VehicleBoost: ['부스터', 'c', 'LeftShift'], ToggleEngine: ['시동', 'c', 'Z'], Horn: ['경적', 'c', 'LeftMouseButton'],
  ToggleVehicleRadio: ['라디오', 'c', 'F5'], VehicleRadioNextChannel: ['라디오 채널', 'c', 'F6'], VehicleRadioVolumeUp: ['라디오 크게', 'c', 'MouseScrollUp'], VehicleRadioVolumeDown: ['라디오 작게', 'c', 'MouseScrollDown'],
  'AirControlPitch+': ['차체 기울이기', 'c', 'SpaceBar'], 'AirControlPitch-': ['차체 기울이기', 'c', 'LeftControl'], 'AirControlRoll+': ['차체 기울이기', 'c', 'E'], 'AirControlRoll-': ['차체 기울이기', 'c', 'Q'], 'VehicleGroundControlPitch+': ['차체 기울이기', 'c', 'LeftShift'], 'VehicleGroundControlPitch-': ['차체 기울이기', 'c', 'LeftControl'],
  'AirVehicleThrottle+': ['글라이더 조종', 'c', 'LeftShift'], 'AirVehicleThrottle-': ['글라이더 조종', 'c', 'LeftControl'], 'AirVehiclePitch+': ['글라이더 조종', 'c', 'S'], 'AirVehiclePitch-': ['글라이더 조종', 'c', 'W'], 'AirVehicleRoll+': ['글라이더 조종', 'c', 'D'], 'AirVehicleRoll-': ['글라이더 조종', 'c', 'A'],
};
const DIGITS = ['Zero', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine'], MODS = ['Ctrl', 'Alt', 'Shift'];
for (let i = 1; i <= 10; i++) BASE[`ToVehicleSeat_${i}`] = [`${i}번 자리`, 'c', `Ctrl+${DIGITS[i % 10]}`];
for (let i = 1; i <= 8; i++) BASE[`EmoteHK${i}`] = [`감정 표현 ${i}`, '', ''];
// 관전·리플레이·메뉴·패드 조작. 걷거나 탈 때와 상관없어 뺀다
const ASIDE = /^(Observer|Replay|Widget|UI_|Spectat|Player|Report|Show|Follow|SwitchCamera|AddWay|DeleteAll|DeleteMyMarker.|BlockL3|NextPlayer|PreviousPlayer|NextTracer|OverrideVehicle|InGameMenu|ReadyOneOnOne|ParachuteVehicle)|Spectate$|Pad$|^Toggle(X-Ray|Tracer|Observer|Obsever|Player|Damage|TeamI|ViewTarget|Replay|FreeCamera|Flight|MinimapCenter|MissionList|MatchLog)/;
const typed = (s) => s.split(' ').filter(Boolean).map((k) => { const p = k.split('+'); return { key: p.at(-1), mods: p.slice(0, -1) }; });

// 기능마다 { id, name, when, keys: [{ key, mods }], base: 파일에 없어 기본값을 씀, odd: 이름을 모름 }. 모양이 다르면 null
export function binds(text) {
  if (!/ActionKeyList=/.test(text ?? '')) return null;
  const read = new Map();
  for (const [, kind, name, scale, keys] of text.matchAll(/\((ActionName|AxisName)="([^"]+)",(?:Scale=(-?[\d.]+),)?Keys=\(((?:[^()]|\([^()]*\))*)\)/g)) {
    const l = [...keys.matchAll(/\(([^()]*)\)/g)].map(([, k]) => ({ key: /(?:^|,)Key=(\w+)/.exec(k)?.[1], mods: MODS.filter((m) => k.includes(`b${m}=True`)) })).filter((k) => k.key && !/^(Gamepad|Global)_|^Mouse[XY]$|^None$/.test(k.key));
    read.set(kind === 'AxisName' ? `${name}${Number(scale ?? 1) < 0 ? '-' : '+'}` : name, l);
  }
  // 지금은 점프와 파쿠르를 나눠 정할 수도 있다. 나눠 정한 파일에는 Jump가 비어 적혀 있다
  const known = Object.entries(BASE).map(([id, [name, when, keys]]) => ({ id, name, when, keys: read.get(id) ?? typed(keys), base: !read.has(id) }));
  return [...known, ...[...read].filter(([id, l]) => l.length && !Object.hasOwn(BASE, id) && !ASIDE.test(id) && !/[+-]$/.test(id)).map(([id, keys]) => ({ id, name: id, when: '', keys, base: false, odd: true }))].filter((b) => b.keys.length);
}
const pluno = (key) => { const p = key.split('+'), last = p.at(-1); return { key: /^\d$/.test(last) ? DIGITS[last] : last, mods: p.slice(0, -1) }; };
// 켜 둔 전역 단축키마다 { rest | mark: 겹치는 기능들 }. s: desktop.game()의 답. 배그는 Ctrl 등을 함께 눌러도 그 키의 기능을 하므로, 게임 키에 필요한 것이 모두 눌리면 겹친 것이다
export function clash(list, s) {
  return Object.fromEntries(['rest', 'mark'].map((k) => {
    if (!s?.[k]?.on) return [k, []];
    const { key, mods } = pluno(s[k].key), down = k === 'mark' && !mods.length ? ['Ctrl', 'Shift'] : mods; // 순간 표시는 달리거나 앉으며 눌러도 적히게 함께 등록된다(desktop/game.cjs의 spread)
    return [k, (list ?? []).filter((b) => b.keys.some((x) => x.key === key && x.mods.every((m) => down.includes(m))))];
  }));
}

// ── 키보드 ── [배그의 키 이름, 새긴 글자, 폭]. 숫자만 있으면 빈자리. 한 줄의 폭은 모두 WIDE
export const WIDE = 15; const F = (a) => [0, 1, 2, 3].map((i) => [`F${a + i}`, `F${a + i}`]);
export const ROWS = [
  [['Escape', 'Esc'], 1, ...F(1), .5, ...F(5), .5, ...F(9)],
  [['Tilde', '`'], ...[1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map((n) => [DIGITS[n], `${n}`]), ['Hyphen', '-'], ['Equals', '='], ['BackSpace', '←', 2]],
  [['Tab', 'Tab', 1.5], ...[...'QWERTYUIOP'].map((c) => [c, c]), ['LeftBracket', '['], ['RightBracket', ']'], ['Backslash', '\\', 1.5]],
  [['CapsLock', 'Caps', 1.75], ...[...'ASDFGHJKL'].map((c) => [c, c]), ['Semicolon', ';'], ['Apostrophe', "'"], ['Enter', 'Enter', 2.25]],
  [['LeftShift', 'Shift', 2.25], ...[...'ZXCVBNM'].map((c) => [c, c]), ['Comma', ','], ['Period', '.'], ['Slash', '/'], ['RightShift', 'Shift', 2.75]],
  [['LeftControl', 'Ctrl', 1.25], 1.25, ['LeftAlt', 'Alt', 1.25], ['SpaceBar', 'Space', 6.25], ['RightAlt', 'Alt', 1.25], 2.5, ['RightControl', 'Ctrl', 1.25]],
];
// 오른쪽의 키들. 쓰는 것만 자판 아래에 따로 놓는다
const SIDE = [['Insert', 'Insert'], ['Home', 'Home'], ['PageUp', 'Page Up'], ['Delete', 'Delete'], ['End', 'End'], ['PageDown', 'Page Down'], ['Up', '↑'], ['Left', '←'], ['Down', '↓'], ['Right', '→'],
  ['NumLock', 'Num Lock'], ['Divide', '숫자판 /'], ['Multiply', '숫자판 *'], ['Subtract', '숫자판 -'], ['Add', '숫자판 +'], ['Decimal', '숫자판 .'], ...DIGITS.map((d, n) => [`NumPad${d}`, `숫자판 ${n}`])];
// 글의 폭(글자 크기의 몇 배). 화면 글꼴(UI Sans 600)에서 잰 것보다 조금 크게 잡았다. style.css의 .kb가 이것으로 키 폭에 맞는 크기(14~11px)와 자간을 정한다
// 가장 좁은 자판(style.css의 .kb-keys, 1190px)에서 이 폭의 키에 한 줄로 들어가는가. 11px에 자간 -1px까지. 아니면 띄어쓰기에서 두 줄로 나눈다
export const fits = (s, w = 1) => em(s) * 11 - [...s].length <= w * 1190 / WIDE - 17;
export const em = (s) => [...s].reduce((n, c) => n + (/[가-힣]/.test(c) ? .87 : /[·. ]/.test(c) ? .3 : .66), 0);
const MOUSE = [['LeftMouseButton', '왼쪽'], ['RightMouseButton', '오른쪽'], ['MiddleMouseButton', '휠 누르기'], ['MouseScrollUp', '휠 위'], ['MouseScrollDown', '휠 아래'], ['ThumbMouseButton', '옆 버튼 1'], ['ThumbMouseButton2', '옆 버튼 2']];
const SPOTS = new Map([...ROWS.flat().filter(Array.isArray), ...SIDE, ...MOUSE].map(([k, cap]) => [k, cap])), OWN = { rest: '게임 대기', mark: '순간 표시' };
// 파일에 Quote로 적힌 것도 같은 키다
const spot = (k) => (k === 'Quote' ? 'Apostrophe' : k), said = (k) => [...k.mods, SPOTS.get(spot(k.key)) ?? k.key].join('+');

// 화면. text: desktop.keys()의 답, game: desktop.game()의 답, pick(): 설정 파일을 직접 고른다, at: { when } 보고 있던 것
export function board(h, seg, text, game, pick, at0 = {}) {
  const list = binds(text); if (!list) return h('.line', {}, h('span', {}, text === null ? '배그 설정 파일을 찾지 못함' : '조작키를 읽지 못함'), text === null && h('button.btn', { onclick: pick }, '파일 선택'));
  const hits = clash(list, game), hot = Object.entries(hits).filter(([, l]) => l.length), mine = Object.keys(OWN).filter((k) => game?.[k]?.on), odd = list.filter((b) => b.odd).length, base = list.filter((b) => b.base).length;
  const at = h('.kb-all'), told = h('p.kb-said');
  const draw = (when) => {
    at0.when = when;
    const by = new Map(); for (const b of list) if (!b.when || b.when === when) for (const k of b.keys) { const s = spot(k.key); by.set(s, [...by.get(s) ?? [], [k, b]]); }
    const cap = ([id, name, w], style) => {
      const l = (by.get(id) ?? []).toSorted((a, b) => a[0].mods.length - b[0].mods.length), own = mine.filter((k) => pluno(game[k].key).key === id), bad = own.some((k) => hits[k].some((b) => b.keys.some((x) => spot(x.key) === id)));
      const names = [...own.map((k) => [`플루노 ${game[k].key}`, OWN[k]]), ...l.map(([k, b]) => [k.mods.length ? said(k) : '', b.name + (b.base ? ' (기본값)' : '')])].map(([k, v]) => (k ? `${k} ${v}` : v)), full = `${name}: ${names.join(', ') || '빈 키'}`, tell = () => { told.textContent = full; };
      const first = own.length ? OWN[own[0]] : l[0]?.[1].name, top = !own.length && l[0]?.[0].mods.length ? `${l[0][0].mods.join('+')}+${name}` : name, more = names.length - 1;
      return h(`${names.length ? 'button' : 'span'}.kb${bad ? '.bad' : own.length ? '.own' : l.length ? '.used' : ''}`, { style: `${style ?? ''};${first ? `--em: ${em(first).toFixed(2)}; --n: ${[...first].length}` : ''}`, ...(names.length ? { 'aria-label': full, onclick: tell, onfocus: tell, onpointerenter: tell } : { title: '빈 키' }) }, h('b', {}, top), more > 0 && h('i', {}, `+${more}`), first && h(`small${fits(first, w) ? '' : '.two'}`, {}, first));
    };
    const keys = ROWS.flatMap((row, y) => { let x = 1; return row.map((k) => { if (!Array.isArray(k)) { x += k * 4; return null; } const w = (k[2] ?? 1) * 4, el = cap(k, `grid-area: ${y + 1} / ${x} / auto / span ${w}`); x += w; return el; }).filter(Boolean); });
    const used = new Set([...by.keys(), ...mine.map((k) => pluno(game[k].key).key)]), rest = [...SIDE.filter(([k]) => used.has(k)), ...[...used].filter((k) => !SPOTS.has(k)).map((k) => [k, k])]; // 뒤는 이 배열에 없는 키(다른 나라 키보드 등)
    told.textContent = ''; at.replaceChildren(h('.kb-scroll', {}, h('.kb-keys', {}, keys)), h('.kb-mouse', {}, h('span', {}, '마우스'), MOUSE.map((k) => cap(k))), ...(rest.length ? [h('.kb-mouse', {}, h('span', {}, '그 밖의 키'), rest.map((k) => cap(k)))] : []));
  };
  draw(at0.when ?? 'f');
  return h('.kb-box', {}, ...(hot.length ? hot.map(([k, l]) => h('p.kb-hit', { role: 'status' }, h('b', {}, `${game[k].key} 겹침`), ` ${OWN[k]}, 배그 ${l.map((b) => b.name).join('·')}`)) : [h('p.dim', {}, mine.length ? '플루노 단축키와 겹치는 키 없음' : '플루노 전역 단축키 꺼짐')]),
    h('.kb-top', {}, seg('쓰는 때', [['f', '걸을 때'], ['c', '탈것']], at0.when, draw), h('.kb-key', {}, h('span.used', {}, '배그'), mine.length > 0 && h('span.own', {}, '플루노'), hot.length > 0 && h('span.bad', {}, '겹침'), h('span', {}, '빈 키'))), at, told,
    (base || odd) > 0 && h('p.dim', {}, [base && `파일에 없는 기능 ${base}개는 기본값으로 표시`, odd && `이름을 모르는 기능 ${odd}개는 파일의 이름 그대로`].filter(Boolean).join('. ')));
}
