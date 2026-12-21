// 유튜브 재생 창을 <video>처럼 다룬다. 유튜브 스크립트를 이 사이트에서 돌리지 않으려고 창과 메시지만 주고받는다.
const HOST = 'https://www.youtube-nocookie.com';
// 주소에서 영상 번호와 시작 시각(초). 유튜브 주소가 아니면 null
export function tubeId(text) {
  let u; try { u = new URL(/^https?:/i.test(text = text.trim()) ? text : `https://${text}`); } catch { return null; }
  if (!/^((www|m|music)\.)?(youtube\.com|youtube-nocookie\.com|youtu\.be)$/.test(u.hostname)) return null;
  const id = u.hostname === 'youtu.be' ? u.pathname.slice(1) : u.searchParams.get('v') ?? u.pathname.match(/^\/(?:live|shorts|embed)\/([^/]+)/)?.[1];
  if (!/^[\w-]{11}$/.test(id ?? '')) return null;
  const at = (u.searchParams.get('t') ?? u.searchParams.get('start') ?? '').match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?$/);
  return { id, start: at ? (at[1] ?? 0) * 3600 + (at[2] ?? 0) * 60 + Number(at[3] ?? 0) : 0 };
}

export class Tube extends EventTarget {
  #at = 0; #when = 0; #state = -1; #rate = 1; #aim = 0; #hold = 0; #want = false; #begun = false; #late = false; #timer; #off = new AbortController();
  duration = 0; max = 2; // 유튜브는 2배까지만
  constructor({ id, start = 0 }) {
    super();
    this.#at = start;
    const el = this.el = document.createElement('iframe');
    Object.assign(el, { title: '유튜브 영상', allow: 'autoplay; encrypted-media; picture-in-picture; fullscreen', allowFullscreen: true, referrerPolicy: 'strict-origin', src: `${HOST}/embed/${id}?enablejsapi=1&playsinline=1&rel=0&start=${start}&origin=${encodeURIComponent(location.origin)}` });
    // 답이 올 때까지 듣고 있다고 알린다
    const hello = setInterval(() => this.#post({ event: 'listening', id: 1, channel: 'widget' }), 250);
    this.#off.signal.addEventListener('abort', () => { clearInterval(hello); clearTimeout(this.#timer); });
    addEventListener('message', (e) => {
      if (e.origin !== HOST || e.source !== el.contentWindow) return;
      let d; try { d = JSON.parse(e.data); } catch { return; }
      if (d.event === 'initialDelivery' || d.event === 'onReady') { clearInterval(hello); this.#send('addEventListener', 'onError'); }
      if (d.event === 'onError') this.dispatchEvent(new Event('error'));
      if (d.info && typeof d.info === 'object') this.#take(d.info);
    }, { signal: this.#off.signal });
  }
  #post(d) { this.el.contentWindow?.postMessage(JSON.stringify(d), HOST); }
  #send(func, ...args) { this.#post({ event: 'command', func, args, id: 1, channel: 'widget' }); }
  #take(i) {
    const now = performance.now();
    if (i.duration && i.duration !== this.duration) { const first = !this.duration; this.duration = i.duration; if (first) this.dispatchEvent(new Event('loadedmetadata')); }
    // 틀기 전에 오는 시각은 0일 수 있어 믿지 않는다(그때 싱크하면 어긋난다)
    if (typeof i.currentTime === 'number' && this.#begun && !this.#late && (now > this.#hold || Math.abs(i.currentTime - this.#aim) < 0.7)) { // 옮긴 직후에 오는 옛 시각은 버린다
      const jump = Math.abs(i.currentTime - this.currentTime) > 0.7;
      this.#at = i.currentTime; this.#when = now;
      if (jump && this.paused) this.dispatchEvent(new Event('seeked'));
    }
    // -1은 재생을 준비하며 잠깐 지나가는 상태
    if (typeof i.playerState === 'number' && i.playerState !== -1 && i.playerState !== this.#state) {
      this.#at = this.currentTime; this.#when = now;
      const was = this.paused; this.#state = i.playerState;
      if (!this.paused) { this.#begun = true; if (this.#late) this.#go(); }
      if (was !== this.paused) { this.#want = !this.paused; this.dispatchEvent(new Event(this.paused ? 'pause' : 'play')); }
    }
  }
  #go() { this.#late = false; this.#hold = performance.now() + 1500; this.#send('seekTo', this.#aim, true); }
  get paused() { return this.#state !== 1 && this.#state !== 3; }
  get ended() { return this.#state === 0; }
  get currentTime() { return this.#state === 1 ? this.#at + (performance.now() - this.#when) / 1000 * this.#rate : this.#at; }
  set currentTime(s) {
    this.#at = this.#aim = s; this.#when = performance.now(); this.#hold = this.#when + 1500;
    if (!this.#begun) { this.#late = true; return; } // 한 번도 틀지 않은 창을 옮기면 검은 화면이 남아서 첫 재생 때 옮긴다
    clearTimeout(this.#timer); // 끄는 동안에는 멈춘 자리로만 옮긴다
    this.#timer = setTimeout(() => { this.#send('seekTo', s, true); if (!this.#want) this.#send('pauseVideo'); }, 120);
  }
  set playbackRate(r) { r = Math.min(r, this.max); if (r === this.#rate) return; this.#at = this.currentTime; this.#when = performance.now(); this.#rate = r; this.#send('setPlaybackRate', r); }
  async play() { if (this.#want && !this.paused) return; this.#want = true; if (this.#late) this.#go(); this.#send('playVideo'); }
  pause() { if (!this.#want && this.paused) return; this.#want = false; this.#send('pauseVideo'); }
  close() { this.#off.abort(); this.el.remove(); }
}
