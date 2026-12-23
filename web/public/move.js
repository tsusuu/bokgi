// 웹의 정식 주소. 봇·웹 Worker·화면이 모두 여기 것을 쓴다
export const SITE = 'https://gg.devsworker.com';
// 예전 주소. 이미 깔린 PC 앱이 /app/을 부르고 옛 디스코드 글의 링크가 가리켜서 계속 살려 둔다(web/wrangler.toml의 workers_dev)
export const OLD = 'pubg-review.devsworker.workers.dev';
// 브라우저의 기록은 주소마다 따로라, 예전 주소로 들어오면 보던 곳과 함께 새 주소로 들고 간다. # 뒤는 서버로 가지 않는다
const KEEP = /^(ui|pref|rp|aim|filmPos)$|^(tube|film):[\w-]{1,64}/; // 화면 설정과 VOD 싱크만. 누구나 이런 링크를 만들 수 있어 로그인 열쇠(link 등)는 받지 않는다
// http로 들어오면 로그인 쿠키가 남지 않아 https로 바꾼다
export const leave = (at, box) => (at.origin === SITE.replace('https:', 'http:') ? `${SITE}/${at.hash}` : at.host === OLD ? `${SITE}/#move=${encodeURIComponent(JSON.stringify([at.hash, Object.fromEntries(Object.entries({ ...box }).filter(([k]) => KEEP.test(k)))]))}` : null);
// 새 주소에 이미 있는 값은 두고 없는 것만 넣는다. 보던 곳(#...)을 돌려준다
export function arrive(hash, box) {
  if (!hash.startsWith('#move=')) return null;
  try {
    const [back, all] = JSON.parse(decodeURIComponent(hash.slice(6)));
    for (const [k, v] of Object.entries(all)) if (KEEP.test(k) && typeof v === 'string' && box.getItem(k) === null) box.setItem(k, v);
    return /^#./.test(back) ? back : '';
  } catch { return ''; }
}
// PC 앱을 쓸 수 있는 기기인지. 앱은 윈도우와 맥에만 있다. 아이패드는 자기를 맥이라고 하지만 화면을 만질 수 있다
export const onPC = () => /Windows/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && !navigator.maxTouchPoints);
