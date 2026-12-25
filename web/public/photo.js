// 보낼 사진: 줄이고 새로 그려 촬영 위치 같은 메타데이터를 남기지 않는다(서버도 한 번 더 뺀다)
const BIG = 195_000, SIDE = 1280;
// 사진을 JPEG으로 다시 만든다. 크기에 들 때까지 화질, 그다음 폭을 줄인다. { blob, canvas } 또는 null
export async function shrink(file) {
  const pic = await createImageBitmap(file), cv = document.createElement('canvas'), g = cv.getContext('2d');
  for (let side = SIDE; side >= 320; side *= .75) {
    const k = Math.min(1, side / Math.max(pic.width, pic.height)); cv.width = Math.max(1, Math.round(pic.width * k)); cv.height = Math.max(1, Math.round(pic.height * k)); g.drawImage(pic, 0, 0, cv.width, cv.height);
    for (const q of [.82, .7, .55]) { const blob = await new Promise((ok) => cv.toBlob(ok, 'image/jpeg', q)); if (blob?.type === 'image/jpeg' && blob.size <= BIG) { pic.close(); return { blob, canvas: cv }; } }
  }
  pic.close(); return null;
}
export const base64 = async (blob) => { const b = new Uint8Array(await blob.arrayBuffer()); let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); return btoa(s); };
