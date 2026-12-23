// 실패 안내의 문의 링크(/contact#오류 코드): 코드를 보이고 메일과 신고 글의 제목에 넣는다
const code = /^#([ABW]-[\w-]{1,20})$/.exec(location.hash)?.[1], title = encodeURIComponent(`[Pluno] ${code ? `오류 코드 ${code}` : '문의'}`);
if (code) { const at = document.getElementById('code'); at.querySelector('b').textContent = code; at.hidden = false; }
document.getElementById('mail').href += `?subject=${title}`; document.getElementById('bug').href += `?title=${title}`;
