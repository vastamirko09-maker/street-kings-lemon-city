"use client";
import { useEffect, useRef } from "react";
import { soundEngine } from "@/lib/soundEngine";

export interface SceneApi { rev: () => void }
interface Props { apiRef: React.MutableRefObject<SceneApi | null>; onBlast: () => void }
interface P { x: number; y: number; vx: number; vy: number; life: number; max: number; size: number; k: number }
interface B { x: number; w: number; h: number; i: number }

const sprite = (rgb: string, size = 128) => {
  const c = document.createElement("canvas"); c.width = c.height = size;
  const g = c.getContext("2d")!;
  const r = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  r.addColorStop(0, `rgba(${rgb},1)`); r.addColorStop(0.4, `rgba(${rgb},.45)`); r.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = r; g.fillRect(0, 0, size, size);
  return c;
};
const rnd = (s: number) => { const x = Math.sin(s * 127.1) * 43758.5453; return x - Math.floor(x); };
const city = (n: number, seed: number, hMin: number, hMax: number): B[] => {
  const a: B[] = []; let x = -0.1;
  for (let i = 0; i < n; i++) { const w = 0.03 + rnd(seed + i) * 0.05; a.push({ x, w, h: hMin + rnd(seed + i * 3) * (hMax - hMin), i }); x += w + rnd(seed + i * 5) * 0.01; }
  return a;
};
const FAR = city(40, 1, 0.08, 0.28), NEAR = city(26, 9, 0.05, 0.2);

/** Motore Canvas 2.5D: nessun modello esterno, nessuna dipendenza extra. */
export default function HeroDriftScene({ apiRef, onBlast }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  const blast = useRef(onBlast);
  blast.current = onBlast;

  useEffect(() => {
    const cv = ref.current!, ctx = cv.getContext("2d")!;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let W = 0, H = 0, dpr = 1, raf = 0, dead = false, visible = true;
    const fit = () => { dpr = Math.min(window.devicePixelRatio || 1, 2); W = cv.clientWidth; H = cv.clientHeight; cv.width = W * dpr; cv.height = H * dpr; };
    fit();
    const ro = new ResizeObserver(fit); ro.observe(cv);
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; }); io.observe(cv);

    const sB = sprite("90,150,255"), sV = sprite("168,85,247"), sO = sprite("255,140,40"), sW = sprite("255,255,255");
    const smW = sprite("235,230,245"), smV = sprite("180,130,255");
    const flameSp = [sB, sV, sO];

    let tmx = 0, tmy = 0, mx = 0, my = 0;
    const onMove = (e: MouseEvent) => { tmx = (e.clientX / window.innerWidth) * 2 - 1; tmy = (e.clientY / window.innerHeight) * 2 - 1; };
    window.addEventListener("mousemove", onMove);

    const smoke: P[] = [], flames: P[] = [];
    const marks: { x: number; y: number }[][] = [[], []];
    let carX = 0, sxv = 1, kxv = 0, sc = 1, gy = 0, spin = 0, pl = 1;
    let shake = 0, flameLevel = 0, revLevel = 0;
    const offset = reduce ? 4.5 : 0;
    const t0 = performance.now(); let last = t0;
    const timers: ReturnType<typeof setTimeout>[] = [];

    const loc = (lx: number, ly: number) => ({ x: carX + (sxv * lx + kxv * ly) * sc, y: gy + ly * sc });
    const puff = (x: number, y: number, size: number, vx: number) =>
      smoke.push({ x, y, vx, vy: -(20 + Math.random() * 40), life: 0, max: 1.2 + Math.random() * 1.1, size, k: Math.random() < 0.4 ? 1 : 0 });

    const pop = () => {
      const e = loc(-236, -30);
      for (let n = 0; n < 28; n++) {
        const r = Math.random();
        flames.push({ x: e.x, y: e.y, vx: -(250 + Math.random() * 650) * sc, vy: (Math.random() - 0.5) * 160 * sc, life: 0, max: 0.16 + Math.random() * 0.3, size: (16 + Math.random() * 26) * sc, k: r < 0.35 ? 0 : r < 0.75 ? 1 : 2 });
      }
      for (let n = 0; n < 4; n++) puff(e.x, e.y, 40 * sc, -60 - Math.random() * 80);
      flameLevel = 1; shake = 1;
    };
    const rev = (force = false) => {
      if (dead || (!force && (performance.now() - t0) / 1000 + offset < 2.5)) return;
      revLevel = 1;
      soundEngine.revSequence((i) => { if (dead) return; pop(); if (i === 0) blast.current(); });
    };
    apiRef.current = { rev: () => rev() };
    if (reduce) timers.push(setTimeout(() => blast.current(), 300));
    else {
      timers.push(setTimeout(() => soundEngine.playIntro(), 60));
      timers.push(setTimeout(() => rev(true), 2500));
    }
    timers.push(setTimeout(() => soundEngine.startIdle(), reduce ? 300 : 4300));

    const drawCar = (refl: boolean, spinA: number) => {
      // neon sottoscocca
      ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha *= 0.55 * pl;
      ctx.drawImage(sV, -270, -48, 540, 70);
      ctx.globalCompositeOperation = "source-over"; ctx.globalAlpha = refl ? 0.16 : 1;
      // carrozzeria nero opaco
      const bg = ctx.createLinearGradient(0, -135, 0, -20); bg.addColorStop(0, "#1c1c25"); bg.addColorStop(1, "#06060a");
      ctx.fillStyle = bg; ctx.beginPath();
      ctx.moveTo(-226, -22); ctx.lineTo(-234, -52); ctx.quadraticCurveTo(-236, -76, -206, -80); ctx.lineTo(-160, -86);
      ctx.quadraticCurveTo(-110, -100, -84, -124); ctx.quadraticCurveTo(-60, -134, -10, -133); ctx.quadraticCurveTo(52, -132, 96, -96);
      ctx.quadraticCurveTo(110, -88, 150, -82); ctx.quadraticCurveTo(212, -74, 234, -52); ctx.lineTo(232, -26); ctx.lineTo(240, -20);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = "rgba(200,170,255,.35)"; ctx.lineWidth = 1.5; ctx.stroke();
      // vetri oscurati
      const wg = ctx.createLinearGradient(-150, -130, 90, -90); wg.addColorStop(0, "#050508"); wg.addColorStop(1, "#22123f");
      ctx.fillStyle = wg; ctx.beginPath(); ctx.moveTo(-150, -90); ctx.quadraticCurveTo(-106, -102, -82, -122);
      ctx.quadraticCurveTo(-58, -130, -10, -129); ctx.quadraticCurveTo(46, -128, 88, -97); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = "#000"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-18, -129); ctx.lineTo(-24, -92); ctx.stroke();
      // alettone
      ctx.fillStyle = "#08080b"; ctx.fillRect(-244, -108, 52, 6); ctx.fillRect(-222, -102, 4, 22); ctx.fillRect(-206, -102, 4, 22);
      // minigonna neon
      ctx.save(); ctx.strokeStyle = "#A855F7"; ctx.lineWidth = 2.5; ctx.lineCap = "round";
      if (!refl) { ctx.shadowColor = "#A855F7"; ctx.shadowBlur = 14; }
      ctx.globalAlpha = (refl ? 0.16 : 1) * (0.6 + 0.4 * pl); ctx.beginPath(); ctx.moveTo(-185, -27); ctx.lineTo(185, -27); ctx.stroke(); ctx.restore();
      // ruote
      for (const cx of [-145, 150]) {
        ctx.save(); ctx.translate(cx, -34);
        ctx.fillStyle = "#010102"; ctx.beginPath(); ctx.arc(0, 0, 39, 0, 7); ctx.fill();
        ctx.fillStyle = "#0b0b0f"; ctx.beginPath(); ctx.arc(0, 0, 34, 0, 7); ctx.fill();
        ctx.rotate(spinA); ctx.strokeStyle = "#c9c6d6"; ctx.lineWidth = 5;
        for (let i = 0; i < 5; i++) { ctx.rotate(1.2566); ctx.beginPath(); ctx.moveTo(4, 0); ctx.lineTo(23, 0); ctx.stroke(); }
        ctx.strokeStyle = "#A855F7"; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(0, 0, 24, 0, 7); ctx.stroke();
        ctx.restore();
      }
      ctx.fillStyle = "#6b6878"; for (const ey of [-34, -26]) { ctx.beginPath(); ctx.arc(-236, ey, 4, 0, 7); ctx.fill(); }
      if (refl) return;
      // fari LED viola + fascio, fanale
      ctx.fillStyle = "#e9d5ff"; ctx.beginPath(); ctx.moveTo(206, -70); ctx.lineTo(232, -58); ctx.lineTo(228, -54); ctx.lineTo(204, -62); ctx.closePath(); ctx.fill();
      ctx.globalCompositeOperation = "lighter";
      ctx.globalAlpha = pl; ctx.drawImage(sV, 190, -100, 80, 80);
      const bm = ctx.createLinearGradient(230, 0, 520, 0); bm.addColorStop(0, "rgba(168,85,247,.22)"); bm.addColorStop(1, "rgba(168,85,247,0)");
      ctx.globalAlpha = pl * 0.8; ctx.fillStyle = bm; ctx.beginPath(); ctx.moveTo(230, -62); ctx.lineTo(520, -120); ctx.lineTo(520, -10); ctx.closePath(); ctx.fill();
      ctx.globalAlpha = 0.9; ctx.drawImage(sV, -262, -82, 50, 50);
      ctx.globalAlpha = flameLevel * 0.8; ctx.drawImage(sO, -270, -62, 70, 70);
      ctx.globalCompositeOperation = "source-over"; ctx.globalAlpha = 1;
    };
    const placeCar = (refl: boolean, rot: number, vx: number, vy: number) => {
      ctx.save();
      if (refl) { ctx.translate(0, 2 * gy); ctx.scale(1, -1); ctx.globalAlpha = 0.16; }
      ctx.translate(carX + vx, gy + vy); ctx.rotate(rot); ctx.transform(sxv * sc, 0, kxv * sc, sc, 0, 0);
      drawCar(refl, spin); ctx.restore();
    };
    const layer = (arr: B[], off: number, hz: number, col: string, win: boolean) => {
      ctx.fillStyle = col;
      for (const b of arr) {
        const bx = b.x * W + off, bh = b.h * H, bw = b.w * W;
        ctx.fillRect(bx, hz - bh, bw, bh);
        if (win) {
          ctx.fillStyle = "rgba(168,85,247,.5)";
          for (let r = 0; r < bh / 16; r++) for (let c = 0; c < bw / 12; c++) if ((b.i * 7 + r * 3 + c * 5) % 5 === 0) ctx.fillRect(bx + c * 12 + 3, hz - bh + r * 16 + 4, 4, 6);
          ctx.fillStyle = col;
        }
      }
    };

    const frame = (ts: number) => {
      raf = requestAnimationFrame(frame);
      const t = (ts - t0) / 1000 + offset, dt = Math.min((ts - last) / 1000, 0.05); last = ts;
      if (!visible) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = "source-over";
      mx += (tmx - mx) * 0.06; my += (tmy - my) * 0.06;
      sc = Math.min(W / 820, H / 600);
      const narrow = W < 760, xf = narrow ? W * 0.5 : W * 0.66, hz = H * 0.58 - my * 5;
      gy = narrow ? H * 0.84 : H * 0.8;

      const p = Math.min(t / 2.5, 1), e = 1 - Math.pow(1 - p, 3), x0 = -260 * sc;
      carX = x0 + (xf - x0) * e;
      const speed = p < 1 ? (3 * Math.pow(1 - p, 2) * (xf - x0)) / 2.5 : 0;
      const slide = p < 1 ? Math.pow(1 - p, 1.4) : 0;
      sxv = 1 - 0.2 * slide; kxv = 0.16 * slide;
      revLevel = Math.max(0, revLevel - dt / 1.7); flameLevel = Math.max(0, flameLevel - dt * 3.5); shake = Math.max(0, shake - dt * 3);
      const pitch = (t < 2.5 ? 0.04 * Math.min(1, Math.max(0, (t - 1.6) / 0.9)) : 0.04 * Math.max(0, 1 - (t - 2.5) / 0.8)) - 0.012 * revLevel;
      const rot = pitch + Math.sin(t * 7) * 0.025 * slide;
      const vib = (t > 2.5 ? 0.8 : 0) + revLevel * 3 + shake * 4;
      const vx = (Math.random() - 0.5) * vib * sc, vy = (Math.random() - 0.5) * vib * 0.6 * sc;
      spin += (speed / (34 * sc) + revLevel * 38) * dt;
      pl = 0.75 + 0.25 * Math.sin(t * 4.5) + (revLevel > 0 ? (Math.random() - 0.5) * 0.2 : 0);

      // emissione
      if (p < 1 && p > 0.02) {
        const r = loc(-145, -6);
        for (let n = 0; n < 2; n++) puff(r.x, r.y, (45 + Math.random() * 30) * sc, (Math.random() - 0.5) * 60);
        if (smoke.length < 220) for (let d = 0; d < 2; d++) {
          const m = marks[d]; m.push({ x: r.x, y: gy + (4 + d * 11) * sc + Math.sin(carX * 0.012 + d * 2) * 9 * sc * slide });
          if (m.length > 700) m.shift();
        }
      }
      if (revLevel > 0.3) { const r = loc(-145, -6); puff(r.x, r.y, 50 * sc, (Math.random() - 0.5) * 60); }
      if (revLevel > 0.5 && Math.random() < 0.5) { const q = loc(-236, -30); flames.push({ x: q.x, y: q.y, vx: -300 * sc, vy: (Math.random() - 0.5) * 60 * sc, life: 0, max: 0.14, size: 14 * sc, k: 1 }); }
      for (const arr of [smoke, flames]) for (let i = arr.length - 1; i >= 0; i--) {
        const q = arr[i]; q.life += dt; q.x += q.vx * dt; q.y += q.vy * dt; q.vx *= arr === smoke ? 0.985 : 0.96;
        if (arr === smoke) q.vy *= 0.99;
        if (q.life >= q.max) arr.splice(i, 1);
      }

      // ---- disegno ----
      const sky = ctx.createLinearGradient(0, 0, 0, hz); sky.addColorStop(0, "#070709"); sky.addColorStop(1, "#1d0c38");
      ctx.fillStyle = sky; ctx.fillRect(0, 0, W, hz + 2);
      layer(FAR, mx * 3, hz, "#120a22", false);
      layer(NEAR, mx * 7, hz, "#0a0614", true);
      const fl = ctx.createLinearGradient(0, hz, 0, H); fl.addColorStop(0, "#14091f"); fl.addColorStop(0.35, "#0a0a10"); fl.addColorStop(1, "#040406");
      ctx.fillStyle = fl; ctx.fillRect(0, hz, W, H - hz);
      const st = ctx.createLinearGradient(0, hz, 0, H); st.addColorStop(0, "rgba(168,85,247,.2)"); st.addColorStop(1, "rgba(168,85,247,0)");
      ctx.fillStyle = st; for (const b of NEAR) if (b.i % 3 === 0) ctx.fillRect(b.x * W + mx * 7 + b.w * W * 0.3, hz, b.w * W * 0.4, H - hz);

      ctx.save(); ctx.translate(mx * 10, 0);
      ctx.lineCap = "round"; ctx.lineJoin = "round";
      for (const [w, col] of [[7 * sc, "rgba(0,0,0,.65)"], [1.4, "rgba(168,85,247,.22)"]] as const) {
        ctx.lineWidth = w; ctx.strokeStyle = col;
        for (const m of marks) { if (m.length < 2) continue; ctx.beginPath(); ctx.moveTo(m[0].x, m[0].y); for (const q of m) ctx.lineTo(q.x, q.y); ctx.stroke(); }
      }
      placeCar(true, rot, vx, vy);
      placeCar(false, rot, vx, vy);
      if (flameLevel > 0.02) {
        const q = loc(-236, 0); ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = flameLevel * 0.6;
        ctx.drawImage(sV, q.x - 260 * sc, gy - 40 * sc, 420 * sc, 90 * sc); ctx.globalAlpha = flameLevel * 0.4; ctx.drawImage(sO, q.x - 120 * sc, gy - 20 * sc, 200 * sc, 50 * sc);
        ctx.globalCompositeOperation = "source-over";
      }
      for (const q of smoke) {
        const k = q.life / q.max, s = q.size * (1 + 2 * k);
        ctx.globalAlpha = (1 - k) * 0.35 * Math.min(1, k * 8); ctx.drawImage(q.k ? smV : smW, q.x - s / 2, q.y - s / 2, s, s);
      }
      ctx.globalCompositeOperation = "lighter";
      for (const q of flames) {
        const k = q.life / q.max, s = q.size * (1.1 - 0.7 * k);
        ctx.globalAlpha = 1 - k * 0.6; ctx.drawImage(flameSp[q.k], q.x - s, q.y - s, s * 2, s * 2);
        ctx.globalAlpha = 1 - k; ctx.drawImage(sW, q.x - s * 0.4, q.y - s * 0.4, s * 0.8, s * 0.8);
      }
      ctx.restore();
    };
    raf = requestAnimationFrame(frame);

    return () => {
      dead = true; cancelAnimationFrame(raf); ro.disconnect(); io.disconnect();
      window.removeEventListener("mousemove", onMove);
      timers.forEach(clearTimeout); apiRef.current = null; soundEngine.stopIdle();
    };
  }, [apiRef]);

  return <canvas ref={ref} className="absolute inset-0 h-full w-full" aria-hidden />;
}
