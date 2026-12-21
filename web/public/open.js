// 디스코드 버튼이 여는 주소(/open#판). 디스코드 버튼에는 https 주소만 넣을 수 있어 여기서 PC 앱(bokgi://)으로 넘기고, 앱이 없으면 웹으로 간다
const spot = location.hash.slice(1), web = `/#${spot}`, link = `bokgi://open/${spot}`, ua = navigator.userAgent;
document.getElementById('web').href = web; document.getElementById('app').href = link;
// 앱은 윈도우와 맥에만 있다. 아이패드는 자기를 맥이라고 하지만 화면을 만질 수 있다
if (!/Windows/.test(ua) && !(/Macintosh/.test(ua) && !navigator.maxTouchPoints)) location.replace(web);
else {
  // 앱이 있는지는 브라우저가 알려 주지 않는다. 앱이나 확인 창이 앞으로 나오면 이 창이 초점을 잃는 것으로 안다
  const timer = setTimeout(() => location.replace(web), 2000);
  addEventListener('blur', () => clearTimeout(timer)); document.addEventListener('visibilitychange', () => { if (document.hidden) clearTimeout(timer); });
  const frame = document.createElement('iframe'); frame.hidden = true; frame.src = link; document.body.append(frame); // 앱이 없을 때 오류 화면으로 넘어가지 않게 숨은 창에서
}
