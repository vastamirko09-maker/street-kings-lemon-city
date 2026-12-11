/**
 * Motore audio: prova a caricare public/sounds/drift-intro.mp3 e rev-antilag.mp3;
 * se mancano usa la Web Audio API (oscillatori + filtri + rumore bianco).
 */
type Clip = "intro" | "rev";
const FILES: Record<Clip, string> = { intro: "/sounds/drift-intro.mp3", rev: "/sounds/rev-antilag.mp3" };
/** Istanti (s) degli scoppi dell'antilag: sincronizzano audio e fiammate. */
export const POP_TIMES = [0.35, 0.62, 0.8, 1.05, 1.22, 1.5];
const VOL = 0.9;

class SoundEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private noise: AudioBuffer | null = null;
  private buffers: Partial<Record<Clip, AudioBuffer>> = {};
  private idleNodes: { stop: () => void } | null = null;
  private listeners = new Set<() => void>();
  muted = true;

  subscribe(fn: () => void) { this.listeners.add(fn); return () => { this.listeners.delete(fn); }; }
  private emit() { this.listeners.forEach((f) => f()); }

  /** Da chiamare DENTRO un click: sblocca l'audio del browser. */
  async init(withAudio: boolean) {
    if (!this.ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AC();
      const master = ctx.createGain();
      master.connect(ctx.destination);
      const n = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
      const d = n.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      this.ctx = ctx; this.master = master; this.noise = n;
    }
    const ctx = this.ctx;
    void ctx.resume().catch(() => {});
    this.muted = !withAudio;
    this.master!.gain.value = withAudio ? VOL : 0;
    this.emit();
    const loads = (Object.keys(FILES) as Clip[]).map(async (k) => {
      try {
        const r = await fetch(FILES[k]);
        if (!r.ok) return;
        this.buffers[k] = await ctx.decodeAudioData(await r.arrayBuffer());
      } catch { /* file assente: si usa il sintetizzatore */ }
    });
    await Promise.race([Promise.all(loads), new Promise((res) => setTimeout(res, 1500))]);
  }

  toggle() {
    if (!this.ctx || !this.master) return;
    void this.ctx.resume().catch(() => {});
    this.muted = !this.muted;
    this.master.gain.setTargetAtTime(this.muted ? 0 : VOL, this.ctx.currentTime, 0.05);
    this.emit();
  }

  private play(clip: Clip) {
    const b = this.buffers[clip];
    if (!this.ctx || !b) return false;
    const s = this.ctx.createBufferSource(); s.buffer = b; s.connect(this.master!); s.start();
    return true;
  }

  private skid(dur: number) {
    const c = this.ctx!, t = c.currentTime;
    const s = c.createBufferSource(); s.buffer = this.noise; s.loop = true;
    const bp = c.createBiquadFilter(); bp.type = "bandpass"; bp.Q.value = 9;
    bp.frequency.setValueAtTime(2600, t); bp.frequency.linearRampToValueAtTime(1500, t + dur);
    const g = c.createGain();
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.2, t + 0.3);
    g.gain.setValueAtTime(0.2, t + dur - 0.5); g.gain.linearRampToValueAtTime(0, t + dur);
    s.connect(bp); bp.connect(g); g.connect(this.master!); s.start(t); s.stop(t + dur + 0.1);
  }

  /** Rombo: due oscillatori che salgono di giri (f0→f1) e ridiscendono (→f2). */
  private tone(f0: number, f1: number, f2: number, up: number, total: number, vol: number) {
    const c = this.ctx!, t = c.currentTime;
    const lp = c.createBiquadFilter(); lp.type = "lowpass"; lp.Q.value = 4;
    lp.frequency.setValueAtTime(300, t); lp.frequency.linearRampToValueAtTime(1400, t + up); lp.frequency.linearRampToValueAtTime(400, t + total);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.15); g.gain.linearRampToValueAtTime(0.0001, t + total);
    [1, 2].forEach((m, i) => {
      const o = c.createOscillator(); o.type = i ? "square" : "sawtooth"; o.detune.value = i * 7;
      o.frequency.setValueAtTime(f0 * m, t); o.frequency.linearRampToValueAtTime(f1 * m, t + up); o.frequency.linearRampToValueAtTime(f2 * m, t + total);
      o.connect(lp); o.start(t); o.stop(t + total + 0.05);
    });
    lp.connect(g); g.connect(this.master!);
  }

  pop() {
    if (!this.ctx) return;
    const c = this.ctx, t = c.currentTime;
    const s = c.createBufferSource(); s.buffer = this.noise;
    const hp = c.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 700;
    const g = c.createGain(); g.gain.setValueAtTime(0.9, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
    s.connect(hp); hp.connect(g); g.connect(this.master!); s.start(t, Math.random()); s.stop(t + 0.16);
    const o = c.createOscillator(); o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(40, t + 0.12);
    const og = c.createGain(); og.gain.setValueAtTime(0.7, t); og.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
    o.connect(og); og.connect(this.master!); o.start(t); o.stop(t + 0.16);
  }

  playIntro() {
    if (!this.ctx || this.play("intro")) return;
    this.skid(2.5);
    this.tone(55, 170, 60, 2.3, 3.2, 0.35);
  }

  /** Sgasata + scoppi. `cb(i)` viene chiamata a ogni scoppio (per le fiammate). */
  revSequence(cb: (i: number) => void) {
    if (this.ctx && !this.play("rev")) this.tone(70, 260, 70, 1.2, 1.8, 0.4);
    POP_TIMES.forEach((t, i) => setTimeout(() => { if (!this.buffers.rev) this.pop(); cb(i); }, t * 1000));
  }

  startIdle() {
    if (!this.ctx || this.idleNodes) return;
    const c = this.ctx, t = c.currentTime;
    const lp = c.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 380;
    const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.16, t + 1);
    const lfo = c.createOscillator(); lfo.frequency.value = 14;
    const lg = c.createGain(); lg.gain.value = 0.06; lfo.connect(lg); lg.connect(g.gain);
    const oscs = [0, 1].map((i) => {
      const o = c.createOscillator(); o.type = i ? "square" : "sawtooth"; o.frequency.value = 38 * (i + 1); o.detune.value = i * 6;
      o.connect(lp); o.start(); return o;
    });
    lfo.start(); lp.connect(g); g.connect(this.master!);
    this.idleNodes = { stop: () => { oscs.forEach((o) => o.stop()); lfo.stop(); g.disconnect(); } };
  }

  stopIdle() { this.idleNodes?.stop(); this.idleNodes = null; }
}

export const soundEngine = new SoundEngine();
