// 건물 높이 지도(maps/<맵>_b.webp, 만드는 법은 learn/houses.py). N x N칸, 칸마다 건물 꼭대기를 땅에서 잰 높이(0.5m 단위), 0은 건물 없음
const N = 2040;

// buf: unpack한 파일, size: 맵 한 변(m). top(p): 그 자리 건물의 높이(m). 실제보다 낮게 잡은 값이고, 건물이 없거나 맵 밖이면 0
export function houses(buf, size) {
  const h = new Uint8Array(buf), k = N / size;
  if (h.length !== N * N) throw new Error('건물 파일의 크기가 다릅니다');
  return { top: ({ x, y }) => (x >= 0 && y >= 0 && x < size && y < size ? h[Math.floor(y * k) * N + Math.floor(x * k)] / 2 : 0) };
}
