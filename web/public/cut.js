// 녹화 파일을 읽고 새 영상을 만든다. 영상 화면에서 쓸 때만 불러온다. 읽기와 쓰기는 bunny.js(Mediabunny), 풀고 묶는 것은 브라우저의 WebCodecs가 한다
// 넓은 파일을 통째로 읽지 않고, 만든 것은 앱(desktop/film.cjs)에 조금씩 넘겨 바로 적는다
import { AudioSampleSink, AudioSampleSource, BlobSource, CanvasSource, CustomSource, EncodedAudioPacketSource, EncodedPacketSink, EncodedVideoPacketSource, Input, MATROSKA, MP4, MkvOutputFormat, Mp4OutputFormat, Output, QTFF, StreamTarget, VideoSampleSink, WEBM, WebMOutputFormat, canEncodeAudio, canEncodeVideo } from './bunny.js';
import { SET, advised } from './film.js';
import { gif } from './gif.js';
import { fcpxml, real, snap, srt, steady, xmeml } from './project.js';
const HZ = 100, PIECE = 4 << 20, CACHE = 48 << 20, box = globalThis.desktop?.film, even = (v) => Math.max(2, Math.round(v / 2) * 2);
export class Trouble extends Error { constructor(code, text) { super(text); this.code = code; } } // 사람에게 이유를 알려 줄 수 있는 실패

// reel: { name, size, file(끌어다 놓은 것) | id(폴더에서 찾은 것), steam }. 시각은 파일에 적힌 그대로이고 <video>의 시각과 같다
export async function open(reel) {
  const far = (n, size) => new CustomSource({ getSize: () => size, maxCacheSize: CACHE, prefetchProfile: 'fileSystem', read: async (a, b) => { const r = await fetch(`film/${reel.id}/${n}`, { headers: { Range: `bytes=${a}-${b - 1}` } }); if (r.status !== 206) throw new Error(`녹화 읽기 ${r.status}`); return new Uint8Array(await r.arrayBuffer()); } });
  const read = (source) => new Input({ source, formats: [MP4, QTFF, MATROSKA, WEBM] }), ins = reel.file ? [read(new BlobSource(reel.file, { maxCacheSize: CACHE }))] : reel.steam ? reel.steam.map((t, n) => read(far(n, t.sizes.reduce((a, b) => a + b, 0)))) : [read(far(0, reel.size))];
  const close = () => { for (const i of ins) i.dispose(); };
  try {
    const video = await ins[0].getPrimaryVideoTrack(), audios = (await Promise.all(ins.map((i) => i.getAudioTracks()))).flat(); if (!video) throw new Trouble('none', '영상이 없는 파일');
    const dur = reel.steam ? Math.max(...reel.steam.map((t) => t.end)) : await ins[0].getDurationFromMetadata() ?? await ins[0].computeDuration();
    return { reel, video, audios, dur, from: reel.steam?.[0].starts[0] ?? Math.max(0, await video.getFirstTimestamp()), close }; // from: 0초가 아닌 때부터 시작하는 녹화도 있다
  } catch (e) { close(); throw e; }
}
// 품질 한 줄에 쓸 값
export async function probe(o) {
  const { video, audios, reel } = o, w = await video.getDisplayWidth(), h = await video.getDisplayHeight(), fps = (await video.computePacketStats(300)).averagePacketRate, tags = await video.input.getMetadataTags().catch(() => ({})), made = tags.creationTime ?? tags.date;
  return { w, h, fps, bits: reel.size * 8 / (o.dur - o.from), want: advised(w, h, fps), codec: await video.getCodec(), decodes: await video.canDecode(), made: made ? +made : null, tracks: await Promise.all(audios.map(async (a, i) => ({ name: await a.getName() || `소리 ${i + 1}`, codec: await a.getCodec() }))) };
}
// 소리를 한 번 훑어 총성 찾기(hits: 10ms마다 높은 소리가 갑자기 커진 정도)와 소리 큰 순간(level: 0.1초마다 dB)에 쓸 값을 낸다. rest: 가끔 불러 쉬거나 그만두게 한다. only: 들을 구간(초)
export async function listen(o, track, rest, on = () => {}, only = null) {
  const a = o.audios[track]; if (!a) return null; if (!await a.canDecode()) throw new Trouble('sound', '풀 수 없는 소리 형식');
  const from = Math.max(o.from, only?.[0] ?? 0), to = Math.min(o.dur, only?.[1] ?? o.dur), n = Math.ceil((to - from) * HZ) + 1, sharp = new Float32Array(n), loud = new Float32Array(n); let last = 0, buf = new Float32Array(0), other = buf, k = 0;
  for await (const s of new AudioSampleSink(a).samples(from, to)) {
    const { numberOfFrames: c, sampleRate: r } = s, t0 = (s.timestamp - from) * r, step = r / HZ; if (buf.length < c) { buf = new Float32Array(c); other = new Float32Array(c); }
    s.copyTo(buf.subarray(0, c), { planeIndex: 0, format: 'f32-planar' }); if (s.numberOfChannels > 1) { s.copyTo(other.subarray(0, c), { planeIndex: 1, format: 'f32-planar' }); for (let i = 0; i < c; i++) buf[i] = (buf[i] + other[i]) / 2; }
    s.close(); for (let i = 0; i < c; i++) { const v = buf[i], d = v - last, at = Math.floor((t0 + i) / step); last = v; if (at >= 0 && at < n) { sharp[at] += d * d; loud[at] += v * v; } }
    if (++k % 400 === 0) { await rest(); on((t0 / r) / (to - from)); }
  }
  const hits = new Float32Array(n), log = sharp.map((v) => Math.log10(v + 1e-5)); for (let i = 4; i < n; i++) hits[i] = Math.max(0, log[i] - (log[i - 1] + log[i - 2] + log[i - 3] + log[i - 4]) / 4);
  const per = await a.getSampleRate() / 10, level = Float32Array.from({ length: Math.floor(n / 10) }, (_, i) => { let v = 0; for (let j = 0; j < 10; j++) v += loud[i * 10 + j]; return 10 * Math.log10(v / per + 1e-7); });
  return { hits, hz: HZ, from, level };
}

// ── 내보내기 ──
const FORMAT = { mp4: () => new Mp4OutputFormat({ fastStart: false }), mkv: () => new MkvOutputFormat(), webm: () => new WebMOutputFormat() };
export const able = (codec, [width, height], frameRate, bitrate) => canEncodeVideo(codec, { width, height, frameRate, bitrate }).catch(() => false); // 이 PC가 그 크기와 초당 장수로 만들 수 있는지
// 결과의 크기. src: 원본 크기, n: 시점 수
export function sizeOf(shape, src, n, ext) {
  let [w, h] = shape === 'only' ? [SET.only.size, SET.only.size] : shape === 'multi' ? [2560, n > 2 ? 1440 : 720] : src, k = Math.min(1, 3840 / Math.max(w, h)); if (ext === 'gif') k = Math.min(1, SET.gif.wide / Math.max(w, h)); return [even(w * k), even(h * k)];
}
// 한 장을 그린다. pics: 시점마다의 그림(없으면 null), still(cv, t): 그때의 지도, t: 매치 시각
function painter(shape, W, H, still, names, read) {
  const cv = new OffscreenCanvas(W, H), g = cv.getContext('2d', { alpha: false, willReadFrequently: read }), maps = new Map();
  const map = (x, y, w, h, t) => { const k = `${w}x${h}`; if (!maps.has(k)) maps.set(k, new OffscreenCanvas(w, h)); const c = maps.get(k); still(c, t); g.drawImage(c, x, y); };
  const put = (p, x, y, w, h) => { if (!p) return; const a = p.displayWidth, b = p.displayHeight, k = Math.min(w / a, h / b); p.draw(g, x + (w - a * k) / 2, y + (h - b * k) / 2, a * k, b * k); };
  const label = (s, x, y, size, align = 'center') => { g.font = `600 ${size}px 'UI Sans', 'Pretendard Variable', sans-serif`; g.textAlign = 'left'; g.textBaseline = 'middle'; const w = g.measureText(s).width + size * 1.1, l = align === 'center' ? x - w / 2 : x; g.fillStyle = 'rgb(9 13 20 / .72)'; g.beginPath(); g.roundRect(l, y - size * 0.85, w, size * 1.7, size * 0.35); g.fill(); g.fillStyle = '#fff'; g.fillText(s, l + size * 0.55, y + size * 0.05); };
  return { cv, g, draw(pics, t, said) {
    g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
    if (shape === 'only') map(0, 0, W, H, t);
    else if (shape === 'multi') { const rows = pics.length > 2 ? 2 : 1, w = W / 2, h = H / rows; pics.forEach((p, i) => { const x = i % 2 * w, y = (i >> 1) * h; put(p, x, y, w, h); label(names[i], x + h * 0.03, y + h * 0.05, h * 0.035, 'left'); }); if (pics.length === 3) map(w, h, w, h, t); } // 셋이면 남는 칸에 지도
    else { put(pics[0], 0, 0, W, H); if (shape === 'map') { const s = even(H * 0.34), e = Math.round(H * 0.02); map(e, e, s, s, t); g.strokeStyle = 'rgb(255 255 255 / .5)'; g.lineWidth = Math.max(1, H / 540); g.strokeRect(e, e, s, s); } }
    if (said) label(said, shape === 'multi' ? W / 4 : W / 2, (shape === 'multi' && pics.length > 2 ? H / 2 : H) * 0.8, Math.max(11, Math.min(W, H) * 0.034));
  } };
}
// 앞으로만 가며 그때의 그림을 준다
function follow(o, start) {
  const it = new VideoSampleSink(o.video).samples(Math.max(o.from, start)); let cur = null, next, end = false;
  const pull = async () => { const r = await it.next(); next = r.done ? null : r.value; end = !!r.done; };
  return { async at(s) { if (next === undefined) await pull(); while (next && next.timestamp <= s + 1e-4) { cur?.close(); cur = next; await pull(); } return cur && !(end && s > cur.timestamp + cur.duration + 0.5) ? cur : null; }, async close() { cur?.close(); next?.close(); await it.return(); } };
}
// job: { shape, ext, spans: [[초, 초]](지도만이면 매치의 초), views: [{ o, offset, name }], copy, codec, bits, still, captions, rate, name, size }, rest: 쉬거나 그만두기, on(끝난 몫). 답: 적은 파일 이름
export async function make(job, rest, on) {
  const { shape, ext, spans, views, still, rate = 1 } = job, total = spans.reduce((n, [a, b]) => n + b - a, 0) / rate, main = views[0]?.o;
  const file = await box.save({ name: job.name, ext, size: job.size, ...(job.into && { into: job.into }) }); if (file.full) throw new Trouble('full', '디스크 공간 부족');
  let out = null, done = false;
  try {
    let pos = 0; const add = async (b) => { for (let i = 0; i < b.length; i += PIECE) { const p = b.slice(i, i + PIECE); await box.write(file.id, pos, p); pos += p.length; } };
    if (ext !== 'gif') out = new Output({ format: FORMAT[ext](), target: new StreamTarget(new WritableStream({ write: (c) => box.write(file.id, c.position, c.data) }), { chunked: true, chunkSize: PIECE }) });
    const sounds = out && main ? await sound(out, main, job.into) : null;
    if (job.copy) job.cut = await copy(out, main, sounds, spans, rest, (s) => on(s / total));
    else {
      const [W, H] = sizeOf(shape, main ? [await main.video.getDisplayWidth(), await main.video.getDisplayHeight()] : [], views.length, ext), p = painter(shape, W, H, still, views.map((v) => v.name), ext === 'gif'), fps = job.fps ?? (ext === 'gif' ? SET.gif.fps : SET.only.fps), even2 = ext === 'gif' || !!job.fps; // even2: 초당 장수를 고르게
      for (const v of views) if (!await v.o.video.canDecode()) throw new Trouble('codec', `${(await v.o.video.getCodec())?.toUpperCase() ?? ''} 영상을 풀 수 없는 PC. 원본 그대로만 가능`);
      let src = null, pics = null; if (ext === 'gif') { pics = gif(W, H); await add(pics.head()); } else { const framerate = main && !job.fps ? Math.min(SET.fps, Math.round((await main.video.computePacketStats(300)).averagePacketRate)) : fps; src = new CanvasSource(p.cv, { codec: job.codec, bitrate: job.bits, keyFrameInterval: 2, onEncoderConfig: (c) => { c.framerate = framerate; } }); out.addVideoTrack(src); sounds?.add(); await out.start(); } // 초당 장수를 알려 주지 않으면 30장으로 보고 용량이 두 배가 된다
      let base = 0, due = 0; // base: 앞 구간들의 길이
      for (const [a, b] of spans) {
        const subs = views.slice(even2 ? 0 : 1).map((v) => ({ v, f: follow(v.o, a + (views[0].offset - v.offset) / 10) })), long = (b - a) / rate;
        const matchAt = (s) => (main ? s * 10 + views[0].offset : s * 10), others = async (s) => { const l = []; for (const { v, f } of subs) l.push(await f.at(s + (views[0].offset - v.offset) / 10)); return l; };
        const put = async (s, at, d, pic) => { // at: 결과에서의 초, d: 보이는 초
          p.draw(pic ? [pic, ...await others(s)] : await others(s), matchAt(s), job.captions?.(matchAt(s)));
          if (pics) await add(pics.frame(p.g.getImageData(0, 0, W, H).data, Math.round((at + d) * 100) - Math.round(at * 100))); else { await sounds?.upto(a, at - base, base, b); await src.add(at, d); }
          if (performance.now() > due) { due = performance.now() + 200; await rest(); on((at + d) / total); }
        };
        try {
          if (even2 || !main) { for (let i = 0; i / fps < long - 1e-6; i++) await put(a + i / fps * rate, base + i / fps, Math.min(1 / fps, long - i / fps)); await sounds?.upto(a, long, base, b); }
          else { // 원본의 장마다 원래 시각 그대로(가변 프레임에서도 소리와 밀리지 않게). 초당 장수가 상한을 넘으면 건너뛴다
            let was = null, seen = -1; const flush = async (end) => { if (!was) return; const { s, pic } = was; was = null; try { await put(s, base + s - a, end - s, pic); } finally { pic.close(); } };
            for await (const pic of new VideoSampleSink(main.video).samples(a, b)) { const s = Math.max(a, pic.timestamp); if (s >= b || (s - seen < 0.75 / SET.fps && was)) { pic.close(); continue; } try { await flush(s); } catch (e) { pic.close(); throw e; } was = { s, pic }; seen = s; }
            await flush(b); await sounds?.upto(a, long, base, b);
          }
        } finally { for (const { f } of subs) await f.close(); }
        base += long;
      }
      if (pics) await add(pics.tail);
    }
    await out?.finalize(); const name = await box.done(file.id); done = true; on(1); return name;
  } finally { if (!done) { await out?.cancel().catch(() => {}); await box.drop(file.id); } }
}
// 소리는 다시 묶지 않고 원래 조각을 그대로 옮긴다. 그 형식에 담을 수 없는 소리(WebM의 AAC 등)만 다시 묶는다. 트랙이 여럿이면 모두. upto(a, long, base, b): 구간 a~b의 앞 long초까지를 결과의 base초부터
async function sound(out, o, edit) {
  const ok = out.format.getSupportedAudioCodecs().filter((c) => !edit || c === 'aac' || c.startsWith('pcm')), l = [];
  for (const a of o.audios) { const codec = await a.getCodec(); if (!ok.includes(codec)) { l.push(await remix(a, ok)); continue; } l.push({ sink: new EncodedPacketSink(a), src: new EncodedAudioPacketSource(codec), name: await a.getName(), meta: { decoderConfig: await a.getDecoderConfig() }, last: -1, a: null, it: null, held: null }); }
  return {
    add: () => { for (const t of l) out.addAudioTrack(t.src, t.name ? { name: t.name } : {}); },
    async upto(a, long, base, b) {
      for (const t of l) {
        if (t.a !== a) { t.a = a; await t.it?.return(); if (t.pcm) t.held?.close(); if (t.pcm) { t.it = t.sink.samples(a, b); t.held = null; } else { const first = await t.sink.getPacket(a) ?? await t.sink.getFirstPacket(); t.it = first ? t.sink.packets(first) : null; t.held = null; } }
        for (; t.it;) {
          const p = t.held ?? (await t.it.next()).value; if (!p) { t.it = null; break; } const s = p.timestamp; if (s >= Math.min(b, a + long)) { t.held = p; break; } t.held = null;
          const at = Math.max(0, base + s - a); if (s + p.duration / 2 < a || at <= t.last) { if (t.pcm) p.close(); continue; } // 경계에 걸린 조각은 반 넘게 든 것만
          t.last = at; if (t.pcm) { p.setTimestamp(at); await t.src.add(p); p.close(); } else await t.src.add(p.clone({ timestamp: at }), t.meta);
        }
      }
    },
  };
}
async function remix(a, ok) {
  const numberOfChannels = await a.getNumberOfChannels(), sampleRate = await a.getSampleRate(), bitrate = 96_000 * Math.min(2, numberOfChannels); if (!await a.canDecode()) throw new Trouble('sound', '풀 수 없는 소리 형식');
  for (const codec of ['aac', 'opus']) if (ok.includes(codec) && await canEncodeAudio(codec, { numberOfChannels, sampleRate, bitrate })) return { pcm: true, sink: new AudioSampleSink(a), src: new AudioSampleSource({ codec, bitrate }), name: await a.getName(), last: -1, a: null, it: null, held: null };
  throw new Trouble('sound', '이 형식의 소리를 만들 수 없는 PC');
}
// 다시 인코딩하지 않는 자르기. 그림은 키프레임에서만 시작할 수 있어 조금 앞에서 시작한다
async function copy(out, o, sounds, spans, rest, on) {
  const sink = new EncodedPacketSink(o.video), src = new EncodedVideoPacketSource(await o.video.getCodec()), meta = { decoderConfig: await o.video.getDecoderConfig() }; out.addVideoTrack(src); sounds.add(); await out.start(); let base = 0, due = 0, past = -1; const cuts = [];
  for (const [a0, b] of spans) {
    let p = await sink.getKeyPacket(a0, { verifyKeyPackets: true }) ?? await sink.getFirstKeyPacket(); if (!p) continue;
    if (p.timestamp < past) { p = await sink.getNextKeyPacket(p); if (!p) continue; } // 앞 구간에 이미 든 그림은 되풀이하지 않는다
    const a = p.timestamp; let end = a, held = [];
    for (; p; p = await sink.getNextPacket(p)) {
      const s = p.timestamp; if (s >= b && (p.type === 'key' || s > b + 1)) break; if (s < a) continue; // 키프레임보다 앞에 보일 그림은 앞 조각이 있어야 풀린다
      held.push(p); if (s >= b) continue; // b 뒤에 보일 그림은 b 앞의 그림이 그것을 보고 풀릴 때만 넣는다
      for (const q of held) { end = Math.max(end, q.timestamp + q.duration); await src.add(q.clone({ timestamp: base + q.timestamp - a }), meta); } held = []; await sounds.upto(a, s - a, base, b);
      if (performance.now() > due) { due = performance.now() + 200; await rest(); on(base + s - a); }
    }
    await sounds.upto(a, end - a, base, end); base += end - a; past = end; cuts.push([a, end]);
  }
  return cuts; // 실제로 담은 구간
}

// ── 편집용 ── 장면마다 게임 영상과 지도 영상을 따로 만들고, 자막과 프로젝트 파일을 한 폴더에 둔다. 두 영상은 시작과 길이가 같다
// job: { name, clips: [{ name, span: [초, 초] }], view: { o, offset }, copy, codec, bits, mapBits, still, end(매치 끝), lines: [[시작, 끝, 글]](매치 시각) }. 답: 폴더 이름
export async function edit(job, rest, on) {
  const { o, offset } = job.view, w = await o.video.getDisplayWidth(), h = await o.video.getDisplayHeight(), own = (await o.video.computePacketStats(300)).averagePacketRate, sum = job.clips.reduce((n, c) => n + c.span[1] - c.span[0], 0);
  let copy = job.copy; if (copy) for (const { span: [a, b] } of job.clips) { const sink = new EncodedPacketSink(o.video), l = []; for await (const p of sink.packets(await sink.getPacket(a) ?? undefined, undefined, { metadataOnly: true })) { if (p.timestamp > b) break; l.push(p.timestamp); } await rest(); if (!steady(l, own)) { copy = false; break; } }
  const rate = snap(copy ? own : Math.min(SET.fps, own)), fps = real(rate), size = SET.only.size, dims = copy ? [w, h] : sizeOf('plain', [w, h], 1, 'mp4');
  for (const [c, wh, bits] of [[job.codec, dims, job.bits], ['avc', [size, size], job.mapBits]].slice(copy ? 1 : 0)) if (!await able(c, wh, fps, bits)) throw new Trouble('codec', '이 PC에서 만들 수 없는 크기나 초당 장수');
  const set = await box.folder(job.name), clips = [], subs = []; let past = 0, at = 0, done = false;
  try {
    for (const [i, { name, span: [a, b] }] of job.clips.entries()) {
      const no = `${String(i + 1).padStart(2, '0')} ${name}`, part = b - a, step = (from) => (v) => on((past + part * (from + v / 2)) / sum), len = Math.round(part * fps);
      const x = { shape: 'plain', ext: 'mp4', spans: [[a, copy ? b : a + len / fps]], views: [{ o, offset, name: '' }], copy, codec: job.codec, bits: job.bits, name: no, size: part * job.bits / 8, into: set.id, ...(!copy && { fps }) }, game = await make(x, rest, step(0));
      const [from, to] = x.cut?.[0] ?? [a, a + len / fps], all = Math.max(1, Math.round((to - from) * fps)), lead = Math.max(0, Math.min(all - 1, Math.round((a - from) * fps))), t0 = from + offset / 10;
      const still = (cv, t) => job.still(cv, Math.max(0, Math.min(job.end, t))), map = await make({ shape: 'only', ext: 'mp4', spans: [[t0, t0 + all / fps]], views: [], codec: 'avc', bits: job.mapBits, still, name: `${no} 지도`, size: part * job.mapBits / 8, into: set.id, fps }, rest, step(0.5));
      const clip = { game, map, lead, all, len: Math.min(len, all - lead) }, s0 = (from + lead / fps) * 10 + offset, s1 = s0 + clip.len / fps * 10; clips.push(clip);
      for (const [p, q, text] of job.lines) if (q > s0 && p < s1) subs.push([at + (Math.max(p, s0) - s0) / 10, at + (Math.min(q, s1) - s0) / 10, text]);
      at += clip.len / fps; past += part;
    }
    const tall = dims[1], p = { name: set.name, w: dims[0], h: tall, rate, hz: o.audios.length ? await o.audios[0].getSampleRate() : 48000, sounds: await Promise.all(o.audios.map((x) => x.getNumberOfChannels())), map: { size, at: Math.round(tall * 0.02), side: even(tall * 0.34) }, clips };
    await box.note(set.id, [{ name: '프리미어', ext: 'xml', text: xmeml(p) }, { name: '파이널컷', ext: 'fcpxml', text: fcpxml(p) }, ...(subs.length ? [{ name: '자막', ext: 'srt', text: srt(subs) }] : [])]); done = true; on(1); return set.name;
  } finally { if (!done) await box.undo(set.id); }
}
