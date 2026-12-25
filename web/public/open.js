// 디스코드 버튼이 여는 주소(/open#판, /open#p-닉네임). 디스코드 버튼에는 https 주소만 넣을 수 있어 여기서 PC 앱(bokgi://)으로 넘기고, 앱이 없으면 웹으로 간다
import { onPC } from './move.js';
const spot = location.hash.slice(1), who = /^p-([\w-]+)$/.exec(spot)?.[1], web = who ? `/player#${who}` : `/#${spot}`, link = `bokgi://open/${spot}`; // 사람 전적은 웹에서 player.js가 보인다
document.getElementById('web').href = web; document.getElementById('app').href = link;
if (!onPC()) { document.querySelector('.hop').classList.add('bare'); location.replace(web); } // 휴대폰에는 앱이 없어 웹이 뜰 때까지 로고만 보인다
else {
  // 앱이 있는지는 브라우저가 알려 주지 않는다. 앱이나 확인 창이 앞으로 나오면 이 창이 초점을 잃는 것으로 안다
  const timer = setTimeout(() => location.replace(web), 2000);
  addEventListener('blur', () => clearTimeout(timer)); document.addEventListener('visibilitychange', () => { if (document.hidden) clearTimeout(timer); });
  const frame = document.createElement('iframe'); frame.hidden = true; frame.src = link; document.body.append(frame); // 앱이 없을 때 오류 화면으로 넘어가지 않게 숨은 창에서
}
