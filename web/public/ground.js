// 지도 그림을 화면과 따로(Worker) 풀어 준다. mortar.js의 ground가 띄운다. 4096픽셀 그림을 푸는 데 0.1초가 넘게 걸려 화면에서 풀면 그만큼 멈춘다
// 받는 것: { url, part(한 조각의 픽셀. 없으면 줄인 그림 한 장) }. 답: { size, list: [{ x, y, pic }] }
onmessage = async ({ data: { url, part } }) => {
  try {
    const r = await fetch(url); if (!r.ok) throw new Error(`${url} ${r.status}`);
    const all = await createImageBitmap(await r.blob()), size = all.width, list = [];
    if (!part) list.push({ x: 0, y: 0, pic: await createImageBitmap(all, { resizeWidth: Math.min(2048, size), resizeHeight: Math.min(2048, size), resizeQuality: 'high' }) });
    // 조각은 2픽셀씩 겹쳐 이음매가 보이지 않게 한다
    else for (let y = 0; y < size; y += part) for (let x = 0; x < size; x += part) list.push({ x, y, pic: await createImageBitmap(all, x, y, Math.min(part + 2, size - x), Math.min(part + 2, size - y)) });
    all.close(); postMessage({ size, list }, list.map((t) => t.pic));
  } catch (e) { postMessage({ error: String(e) }); }
};
