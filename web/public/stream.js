// 판 기록 파일(JSON 배열)을 흘려 읽으며 기록 하나(앞의 {"_T":" 는 뺀 글자)씩 take에 넘긴다. 전체를 한 번에 읽으면 메모리(128MB)를 넘을 수 있다.
export async function eachEvent(stream, take) {
  let buf = ','; // 첫 기록 앞은 [{ 라서 ,{ 로 맞춘다
  for await (const chunk of stream.pipeThrough(new TextDecoderStream())) {
    const parts = (buf + chunk).split(/,\[?\{"_T":"/);
    buf = parts.pop();
    parts.forEach(take);
  }
  take(buf.trim().replace(/\]$/, ''));
}
