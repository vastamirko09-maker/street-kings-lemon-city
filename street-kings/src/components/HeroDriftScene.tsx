"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import type { RefObject } from "react";
import * as THREE from "three";
import { Canvas, useFrame } from "@react-three/fiber";
import { Environment, Lightformer, MeshReflectorMaterial } from "@react-three/drei";
import { Bloom, EffectComposer, SMAA, ToneMapping, Vignette } from "@react-three/postprocessing";
import { ToneMappingMode } from "postprocessing";
import { soundEngine } from "@/lib/soundEngine";

export interface SceneApi { rev: () => void }
interface Props { apiRef: React.MutableRefObject<SceneApi | null>; onBlast: () => void }

/* ───────── tuning ───────── */
const T = 3.2;                 // durata drift (s)
const X0 = 18, XF = 1.1;       // x di ingresso / di arresto
const Z0 = -3.5, ZF = 0.6;     // z di ingresso / di arresto
const FOCUS = new THREE.Vector3(0.5, 0.6, 0.3);
const CAM_OFFSET = new THREE.Vector3(-3.0, 0.65, 8.3); // camera bassa, 3/4 anteriore
const ss = (a: number, b: number, x: number) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
const V1 = new THREE.Vector3(), V2 = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
const SKID_W = 44, SKID_H = 24, SKID_PX = 40;

/* ───────── carrozzeria: loft di sezioni superellittiche ───────── */
interface St { x: number; yb: number; yt: number; hw: number }
const loft = (st: St[], n: number, seg = 36) => {
  const pos: number[] = [], idx: number[] = [];
  for (const s of st) {
    const cy = (s.yb + s.yt) / 2, hh = (s.yt - s.yb) / 2;
    for (let j = 0; j < seg; j++) {
      const a = (j / seg) * Math.PI * 2, c = Math.cos(a), sn = Math.sin(a);
      pos.push(s.x, cy + hh * Math.sign(sn) * Math.pow(Math.abs(sn), 2 / n), s.hw * Math.sign(c) * Math.pow(Math.abs(c), 2 / n));
    }
  }
  for (let i = 0; i < st.length - 1; i++) for (let j = 0; j < seg; j++) {
    const a = i * seg + j, b = i * seg + ((j + 1) % seg), c = (i + 1) * seg + j, d = (i + 1) * seg + ((j + 1) % seg);
    idx.push(a, c, b, b, c, d);
  }
  const c0 = pos.length / 3, f = st[0], l = st[st.length - 1], off = (st.length - 1) * seg;
  pos.push(f.x, (f.yb + f.yt) / 2, 0, l.x, (l.yb + l.yt) / 2, 0);
  for (let j = 0; j < seg; j++) { idx.push(c0, j, (j + 1) % seg); idx.push(c0 + 1, off + ((j + 1) % seg), off + j); }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  return g;
};
const LOWER: St[] = [
  { x: -2.36, yb: .34, yt: .56, hw: .5 }, { x: -2.28, yb: .28, yt: .78, hw: .78 }, { x: -2.1, yb: .24, yt: .94, hw: .92 },
  { x: -1.6, yb: .22, yt: 1.0, hw: .97 }, { x: -.6, yb: .2, yt: .97, hw: .95 }, { x: .5, yb: .2, yt: .93, hw: .93 },
  { x: 1.3, yb: .2, yt: .85, hw: .95 }, { x: 1.85, yb: .2, yt: .72, hw: .88 }, { x: 2.2, yb: .22, yt: .58, hw: .74 },
  { x: 2.34, yb: .27, yt: .48, hw: .54 }, { x: 2.4, yb: .32, yt: .42, hw: .3 },
];
const CABIN: St[] = [
  { x: -1.25, yb: .9, yt: 1.0, hw: .74 }, { x: -1.05, yb: .9, yt: 1.2, hw: .72 }, { x: -.6, yb: .9, yt: 1.37, hw: .68 },
  { x: 0, yb: .9, yt: 1.39, hw: .68 }, { x: .45, yb: .9, yt: 1.26, hw: .72 }, { x: .85, yb: .9, yt: 1.02, hw: .82 }, { x: .95, yb: .9, yt: .96, hw: .8 },
];

/* ───────── texture procedurali (nessun file esterno) ───────── */
const carbonTex = () => {
  const c = document.createElement("canvas"); c.width = c.height = 64;
  const g = c.getContext("2d")!; g.fillStyle = "#0a0a0c"; g.fillRect(0, 0, 64, 64);
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
    g.fillStyle = (x + y) % 2 ? "#1d1d23" : "#111115"; g.fillRect(x * 8, y * 8, 8, 8);
    g.fillStyle = "rgba(255,255,255,.07)"; g.fillRect(x * 8, y * 8 + ((x + y) % 2 ? 0 : 4), 8, 2);
  }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(5, 5); t.colorSpace = THREE.SRGBColorSpace; return t;
};
const glowTex = () => {
  const c = document.createElement("canvas"); c.width = c.height = 128;
  const g = c.getContext("2d")!, r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, "rgba(190,110,255,1)"); r.addColorStop(.45, "rgba(139,60,246,.4)"); r.addColorStop(1, "rgba(139,60,246,0)");
  g.fillStyle = r; g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
};

/* ───────── particelle GPU (fumo volumetrico + fiamme) ───────── */
const VERT = `
attribute float aAge; attribute float aSize; attribute float aSeed; attribute float aKind;
uniform float uScale; varying float vAge; varying float vSeed; varying float vKind;
void main(){
  if(aSize<=0.){ gl_Position=vec4(2.,2.,2.,1.); gl_PointSize=0.; return; }
  vAge=aAge; vSeed=aSeed; vKind=aKind;
  vec4 mv=modelViewMatrix*vec4(position,1.);
  #ifdef FIRE
    float s=aSize*(1.-.5*aAge);
  #else
    float s=aSize*(1.+2.2*aAge);
  #endif
  gl_PointSize=min(s*uScale/-mv.z,420.);
  gl_Position=projectionMatrix*mv;
}`;
const FRAG = `
varying float vAge; varying float vSeed; varying float vKind;
float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
void main(){
  vec2 uv=gl_PointCoord-.5; float r=length(uv)*2.;
  if(r>1.) discard;
  #ifdef FIRE
    float core=smoothstep(.7,0.,r);
    vec3 c=vKind<.5?vec3(.3,.55,1.):(vKind<1.5?vec3(.66,.33,.97):vec3(1.,.55,.15));
    c=mix(c*2.2,vec3(3.),core*(1.-vAge));
    gl_FragColor=vec4(c,smoothstep(1.,.1,r)*(1.-vAge));
  #else
    float cs=cos(vSeed*6.283),sn=sin(vSeed*6.283);
    vec2 q=mat2(cs,-sn,sn,cs)*uv*3.2+vSeed*17.;
    float cl=n(q)*.55+n(q*2.1)*.3+n(q*4.4)*.15;
    float a=smoothstep(1.,.25,r)*smoothstep(.25,.75,cl+(1.-r)*.45);
    a*=(1.-vAge)*smoothstep(0.,.06,vAge)*.5;
    vec3 c=mix(vec3(.9,.88,.95),vec3(.62,.42,1.),step(.6,fract(vSeed*7.)));
    gl_FragColor=vec4(c*(.55+.6*cl),a);
  #endif
}`;
const makeMat = (fire: boolean) => new THREE.ShaderMaterial({
  vertexShader: VERT, fragmentShader: FRAG, uniforms: { uScale: { value: 800 } }, defines: fire ? { FIRE: 1 } : {},
  transparent: true, depthWrite: false, blending: fire ? THREE.AdditiveBlending : THREE.NormalBlending,
});

class Pool {
  geo = new THREE.BufferGeometry();
  p: Float32Array; v: Float32Array; age: Float32Array; life: Float32Array; base: Float32Array;
  aAge: Float32Array; aSize: Float32Array; aSeed: Float32Array; aKind: Float32Array; head = 0;
  constructor(public n: number) {
    this.p = new Float32Array(n * 3); this.v = new Float32Array(n * 3);
    this.age = new Float32Array(n); this.life = new Float32Array(n); this.base = new Float32Array(n);
    this.aAge = new Float32Array(n); this.aSize = new Float32Array(n); this.aSeed = new Float32Array(n); this.aKind = new Float32Array(n);
    this.geo.setAttribute("position", new THREE.BufferAttribute(this.p, 3).setUsage(THREE.DynamicDrawUsage));
    this.geo.setAttribute("aAge", new THREE.BufferAttribute(this.aAge, 1).setUsage(THREE.DynamicDrawUsage));
    this.geo.setAttribute("aSize", new THREE.BufferAttribute(this.aSize, 1).setUsage(THREE.DynamicDrawUsage));
    this.geo.setAttribute("aSeed", new THREE.BufferAttribute(this.aSeed, 1));
    this.geo.setAttribute("aKind", new THREE.BufferAttribute(this.aKind, 1));
    this.geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1000);
  }
  emit(x: number, y: number, z: number, vx: number, vy: number, vz: number, life: number, size: number, kind: number) {
    const i = this.head; this.head = (i + 1) % this.n;
    this.p.set([x, y, z], i * 3); this.v.set([vx, vy, vz], i * 3);
    this.age[i] = 0; this.life[i] = life; this.base[i] = size; this.aSeed[i] = Math.random(); this.aKind[i] = kind;
    this.geo.attributes.aSeed.needsUpdate = true; this.geo.attributes.aKind.needsUpdate = true;
  }
  step(dt: number, drag: number, lift: number) {
    const k = Math.exp(-drag * dt);
    for (let i = 0; i < this.n; i++) {
      if (this.age[i] >= this.life[i]) { this.aSize[i] = 0; continue; }
      this.age[i] += dt;
      const j = i * 3; this.v[j] *= k; this.v[j + 1] = this.v[j + 1] * k + lift * dt; this.v[j + 2] *= k;
      this.p[j] += this.v[j] * dt; this.p[j + 1] += this.v[j + 1] * dt; this.p[j + 2] += this.v[j + 2] * dt;
      this.aAge[i] = this.age[i] / this.life[i]; this.aSize[i] = this.base[i];
    }
    this.geo.attributes.position.needsUpdate = true; this.geo.attributes.aAge.needsUpdate = true; this.geo.attributes.aSize.needsUpdate = true;
  }
}

/* ───────── cerchio sportivo ───────── */
interface WP { x: number; z: number; spin: RefObject<THREE.Group>; steer?: RefObject<THREE.Group>; disc: RefObject<THREE.MeshStandardMaterial> }
function Wheel({ x, z, spin, steer, disc }: WP) {
  const o = Math.sign(z);
  const spokes = useMemo(() => Array.from({ length: 10 }, (_, i) => (i * Math.PI * 2) / 10), []);
  return (
    <group position={[x, 0.34, z]} ref={steer}>
      <group ref={spin}>
        <mesh scale={[1, 1, 1.7]}><torusGeometry args={[0.27, 0.08, 18, 48]} /><meshStandardMaterial color="#0b0b0d" roughness={0.85} /></mesh>
        <mesh position={[0, 0, o * 0.12]}><torusGeometry args={[0.235, 0.022, 12, 40]} /><meshStandardMaterial color="#2a2a33" metalness={1} roughness={0.2} /></mesh>
        {spokes.map((a) => (
          <group key={a} rotation-z={a}><mesh position={[0.15, 0, o * 0.125]}><boxGeometry args={[0.2, 0.05, 0.03]} /><meshStandardMaterial color="#2b2b35" metalness={1} roughness={0.2} /></mesh></group>
        ))}
        <mesh rotation-x={Math.PI / 2} position={[0, 0, o * 0.13]}><cylinderGeometry args={[0.06, 0.06, 0.04, 16]} /><meshBasicMaterial color={[2, 0.7, 4]} toneMapped={false} /></mesh>
        <mesh rotation-x={Math.PI / 2} position={[0, 0, -o * 0.05]}><cylinderGeometry args={[0.2, 0.2, 0.03, 32]} /><meshStandardMaterial ref={disc} color="#585860" metalness={1} roughness={0.35} emissive="#ff5a1a" emissiveIntensity={0} /></mesh>
      </group>
      <mesh position={[0.02, 0.14, -o * 0.05]} rotation-z={0.1}><boxGeometry args={[0.2, 0.1, 0.07]} /><meshBasicMaterial color={[2.2, 0.6, 4]} toneMapped={false} /></mesh>
    </group>
  );
}

/* ───────── sfondo: città + insegne al neon (si riflettono sull'asfalto) ───────── */
function City() {
  const items = useMemo(() => {
    const r = (s: number) => { const x = Math.sin(s * 91.7) * 43758.5; return x - Math.floor(x); };
    const b: { p: [number, number, number]; s: [number, number, number] }[] = [];
    const neon: { p: [number, number, number]; s: [number, number, number]; c: [number, number, number] }[] = [];
    const cols: [number, number, number][] = [[4, 1, 7], [6, 1, 4], [1.5, 3, 6], [5, 2, 7]];
    for (let i = 0; i < 34; i++) {
      const w = 3 + r(i) * 5, h = 6 + r(i + 40) * 20, x = -34 + i * 2 + r(i + 90) * 3, z = -16 - r(i + 7) * 8;
      b.push({ p: [x, h / 2, z], s: [w, h, 3] });
      if (i % 2 === 0) neon.push({ p: [x + (r(i + 3) - 0.5) * w * 0.6, 1.5 + r(i + 11) * h * 0.7, z + 1.6], s: [0.12, 1.5 + r(i + 5) * 5, 0.12], c: cols[i % 4] });
    }
    return { b, neon };
  }, []);
  return (
    <group>
      {items.b.map((b, i) => (<mesh key={i} position={b.p} scale={b.s}><boxGeometry /><meshStandardMaterial color="#09060f" roughness={0.9} /></mesh>))}
      {items.neon.map((n, i) => (<mesh key={i} position={n.p} scale={n.s}><boxGeometry /><meshBasicMaterial color={n.c} toneMapped={false} /></mesh>))}
    </group>
  );
}

/* ───────── scena + regia ───────── */
function World({ apiRef, onBlast }: Props) {
  const blast = useRef(onBlast); blast.current = onBlast;
  const carRef = useRef<THREE.Group>(null), bodyRef = useRef<THREE.Group>(null);
  const spins = [useRef<THREE.Group>(null), useRef<THREE.Group>(null), useRef<THREE.Group>(null), useRef<THREE.Group>(null)];
  const steers = [useRef<THREE.Group>(null), useRef<THREE.Group>(null)];
  const discs = [useRef<THREE.MeshStandardMaterial>(null), useRef<THREE.MeshStandardMaterial>(null), useRef<THREE.MeshStandardMaterial>(null), useRef<THREE.MeshStandardMaterial>(null)];
  const exMat = useRef<THREE.MeshStandardMaterial>(null), glowMat = useRef<THREE.MeshBasicMaterial>(null);
  const underLight = useRef<THREE.PointLight>(null), fireLight = useRef<THREE.PointLight>(null);
  const S = useRef({ tl: 0, fr: 0, started: false, auto: false, dead: false, spin: 0, heat: 0, rev: 0, flame: 0, shake: 0, mx: 0, my: 0, tmx: 0, tmy: 0, prev: [null, null] as (THREE.Vector3 | null)[] });
  const reduce = useMemo(() => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches, []);

  const carbon = useMemo(carbonTex, []), glow = useMemo(glowTex, []);
  const lower = useMemo(() => loft(LOWER, 3), []), cabin = useMemo(() => loft(CABIN, 2.6), []);
  const skid = useMemo(() => { const c = document.createElement("canvas"); c.width = SKID_W * SKID_PX; c.height = SKID_H * SKID_PX; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return { c, g: c.getContext("2d")!, t }; }, []);
  const smoke = useMemo(() => new Pool(640), []), fire = useMemo(() => new Pool(420), []);
  const smokeMat = useMemo(() => makeMat(false), []), fireMat = useMemo(() => makeMat(true), []);
  const spotT = useMemo(() => [new THREE.Object3D(), new THREE.Object3D()], []);

  const emitFlames = (n: number) => {
    const car = carRef.current; if (!car) return;
    car.updateMatrixWorld(true);
    const dir = V1.set(-1, 0, 0).transformDirection(car.matrixWorld);
    for (const zs of [-0.32, 0.32]) {
      const o = V2.set(-2.42, 0.38, zs); car.localToWorld(o);
      for (let i = 0; i < n; i++) {
        const r = Math.random(), sp = 6 + Math.random() * 10;
        fire.emit(o.x, o.y, o.z, dir.x * sp + (Math.random() - 0.5) * 1.6, dir.y * sp + (Math.random() - 0.2) * 1.2, dir.z * sp + (Math.random() - 0.5) * 1.6, 0.12 + Math.random() * 0.25, 0.35 + Math.random() * 0.5, r < 0.35 ? 0 : r < 0.75 ? 1 : 2);
      }
    }
  };
  const rev = (force: boolean) => {
    const s = S.current; if (s.dead || (!force && s.tl < T)) return;
    s.rev = 1; s.heat = 1;
    soundEngine.revSequence((i) => { if (s.dead) return; emitFlames(24); s.flame = 1; s.shake = 1; s.heat = 1; if (i === 0) blast.current(); });
  };

  useEffect(() => {
    const s = S.current; s.dead = false; if (reduce) { s.tl = T + 1; s.auto = true; }
    apiRef.current = { rev: () => rev(false) };
    const mv = (e: MouseEvent) => { s.tmx = (e.clientX / window.innerWidth) * 2 - 1; s.tmy = (e.clientY / window.innerHeight) * 2 - 1; };
    window.addEventListener("mousemove", mv);
    const idle = window.setTimeout(() => soundEngine.startIdle(), reduce ? 400 : (T + 1.8) * 1000);
    return () => { s.dead = true; apiRef.current = null; window.removeEventListener("mousemove", mv); clearTimeout(idle); soundEngine.stopIdle(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useFrame((state, raw) => {
    const s = S.current, car = carRef.current, body = bodyRef.current; if (!car || !body) return;
    const dt = Math.min(raw, 0.05), cam = state.camera as THREE.PerspectiveCamera;
    if (++s.fr < 3) return; // assorbe la compilazione degli shader
    if (!s.started) { s.started = true; if (!reduce) soundEngine.playIntro(); else window.setTimeout(() => blast.current(), 300); }
    s.tl += dt; const t = s.tl, u = Math.min(t / T, 1);
    if (t >= T && !s.auto) { s.auto = true; rev(true); }

    // traiettoria + imbardata del drift
    const e = 1 - Math.pow(1 - u, 3), sm = u * u * (3 - 2 * u);
    const x = X0 + (XF - X0) * e, z = Z0 + (ZF - Z0) * sm;
    const vx = u < 1 ? (3 * Math.pow(1 - u, 2) * (XF - X0)) / T : 0, vz = u < 1 ? ((ZF - Z0) * 6 * u * (1 - u)) / T : 0;
    const speed = Math.hypot(vx, vz);
    const slide = u < 1 ? Math.pow(1 - u, 0.8) * ss(0, 0.1, u) : 0;
    const yaw = 0.15 + 0.8 * ss(0, 0.35, u) - 0.43 * ss(0.55, 1, u) + (u < 1 ? 0.07 * Math.sin(t * 6) * (1 - u) : 0);
    car.position.set(x, 0, z); car.rotation.y = Math.PI + yaw;

    s.rev = Math.max(0, s.rev - dt / 1.7); s.flame = Math.max(0, s.flame - dt * 3.5); s.shake = Math.max(0, s.shake - dt * 3); s.heat = Math.max(0, s.heat - dt * 0.35);
    const pitch = (u < 1 ? 0.04 * ss(0.55, 0.95, u) : 0.04 * Math.max(0, 1 - (t - T) / 0.8)) - 0.015 * s.rev;
    body.rotation.set(0.06 * slide, 0, -pitch);
    const vib = (t > T ? 0.6 : 0.3) + s.rev * 3 + s.shake * 4;
    body.position.set((Math.random() - 0.5) * vib * 0.008, (Math.random() - 0.5) * vib * 0.006, (Math.random() - 0.5) * vib * 0.008);

    // ruote, sterzo (controsterzo), dischi incandescenti
    s.spin += (speed / 0.34 + s.rev * 42) * dt;
    spins.forEach((r) => { if (r.current) r.current.rotation.z = -s.spin; });
    steers.forEach((r) => { if (r.current) r.current.rotation.y = -0.55 * slide; });
    discs.forEach((r) => { if (r.current) r.current.emissiveIntensity = s.heat * 7; });
    if (exMat.current) exMat.current.emissiveIntensity = s.heat * 4;

    // luci
    const pl = 0.8 + 0.2 * Math.sin(t * 4.5);
    if (underLight.current) underLight.current.intensity = 14 * pl * (1 + s.rev * 0.5);
    if (glowMat.current) glowMat.current.opacity = 0.6 * pl;
    if (fireLight.current) { fireLight.current.intensity = s.flame * 70; fireLight.current.color.setHex(Math.random() < 0.5 ? 0xa855f7 : 0xff8a2a); }

    // fumo + scie dalle ruote posteriori
    car.updateMatrixWorld(true);
    [-0.96, 0.96].forEach((zs, k) => {
      const w = car.localToWorld(V2.set(-1.35, 0.05, zs).clone());
      const emit = (u < 1 && u > 0.02 ? 2 : 0) + (s.rev > 0.3 && s.fr % 2 ? 1 : 0);
      for (let i = 0; i < emit; i++) smoke.emit(w.x, w.y + 0.1, w.z, vx * 0.25 + (Math.random() - 0.5) * 1.5, 0.6 + Math.random() * 0.8, vz * 0.25 + (Math.random() - 0.5) * 1.5, 1.6 + Math.random(), 0.9 + Math.random() * 0.9, 0);
      const prev = s.prev[k];
      if (prev && u < 0.97 && slide > 0.05) {
        const g = skid.g; g.lineCap = "round"; g.lineWidth = 11; g.strokeStyle = "rgba(0,0,0,.85)";
        g.beginPath(); g.moveTo((prev.x + SKID_W / 2) * SKID_PX, (prev.z + SKID_H / 2) * SKID_PX); g.lineTo((w.x + SKID_W / 2) * SKID_PX, (w.z + SKID_H / 2) * SKID_PX); g.stroke();
        skid.t.needsUpdate = true;
      }
      s.prev[k] = w;
    });
    if (s.rev > 0.5 && Math.random() < 0.5) emitFlames(1);
    smoke.step(dt, 0.6, 0.15); fire.step(dt, 3.5, 0.5);
    const sc = (state.size.height * state.gl.getPixelRatio()) / (2 * Math.tan(THREE.MathUtils.degToRad(cam.fov) / 2));
    smokeMat.uniforms.uScale.value = sc; fireMat.uniforms.uScale.value = sc;

    // camera: bassa da strada, segue l'auto, orbita col mouse, trema con le sgasate
    s.mx += (s.tmx - s.mx) * 0.05; s.my += (s.tmy - s.my) * 0.05;
    const asp = state.size.width / state.size.height, dist = (asp < 1 ? 1.9 : asp < 1.4 ? 1.25 : 1) * (1 + 0.25 * (1 - sm));
    const target = V2.set(x, 0.6, z).lerp(FOCUS, ss(0.5, 1, u)).clone();
    const off = V1.copy(CAM_OFFSET).multiplyScalar(dist).applyAxisAngle(UP, s.mx * 0.28); off.y += s.my * -0.45;
    cam.position.copy(target).add(off);
    cam.position.x += (Math.random() - 0.5) * s.shake * 0.05; cam.position.y += (Math.random() - 0.5) * s.shake * 0.05;
    cam.lookAt(target);
  });

  return (
    <>
      <color attach="background" args={["#070709"]} />
      <fog attach="fog" args={["#070709", 14, 50]} />
      <ambientLight intensity={0.15} color="#8b5cf6" />
      <directionalLight position={[-6, 6, -8]} intensity={1.2} color="#a855f7" />
      <Environment resolution={256}>
        <Lightformer form="rect" intensity={4} color="#a855f7" position={[-6, 4, 3]} scale={[10, 2, 1]} rotation-y={Math.PI / 2.5} />
        <Lightformer form="rect" intensity={3} color="#8b5cf6" position={[6, 3, -4]} scale={[8, 1.5, 1]} rotation-y={-Math.PI / 2.5} />
        <Lightformer form="ring" intensity={2.5} color="#ffffff" position={[0, 6, 0]} rotation-x={Math.PI / 2} scale={3} />
        <Lightformer form="rect" intensity={2} color="#f0abfc" position={[0, 2, -8]} scale={[14, 1, 1]} />
      </Environment>
      <City />

      {/* asfalto bagnato riflettente + scie di gomma */}
      <mesh rotation-x={-Math.PI / 2}>
        <planeGeometry args={[90, 60]} />
        <MeshReflectorMaterial blur={[300, 100]} resolution={512} mixBlur={1} mixStrength={45} roughness={0.9} depthScale={1.1} minDepthThreshold={0.4} maxDepthThreshold={1.4} color="#0a0a10" metalness={0.5} mirror={0} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position-y={0.006} renderOrder={1}>
        <planeGeometry args={[SKID_W, SKID_H]} />
        <meshBasicMaterial map={skid.t} transparent depthWrite={false} toneMapped={false} polygonOffset polygonOffsetFactor={-2} />
      </mesh>

      <group ref={carRef}>
        <mesh rotation-x={-Math.PI / 2} position-y={0.012}>
          <planeGeometry args={[7.4, 3.8]} />
          <meshBasicMaterial ref={glowMat} map={glow} transparent blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
        </mesh>
        <pointLight ref={underLight} position={[0, 0.12, 0]} color="#a855f7" intensity={14} distance={6} decay={2} />
        <pointLight ref={fireLight} position={[-3, 0.45, 0]} color="#a855f7" intensity={0} distance={9} decay={2} />
        {[-0.5, 0.5].map((zs, i) => (
          <group key={zs}>
            <primitive object={spotT[i]} position={[9, 0.1, zs]} />
            <spotLight position={[2.1, 0.55, zs]} target={spotT[i]} angle={0.5} penumbra={0.9} intensity={60} distance={20} color="#e4d4ff" />
          </group>
        ))}

        <group ref={bodyRef}>
          <mesh geometry={lower}><meshPhysicalMaterial color="#08080c" metalness={0.85} roughness={0.22} clearcoat={1} clearcoatRoughness={0.05} envMapIntensity={1.7} /></mesh>
          <mesh geometry={cabin}><meshPhysicalMaterial color="#020205" metalness={1} roughness={0.04} clearcoat={1} envMapIntensity={1.8} /></mesh>
          {/* carbonio: splitter, diffusore, alettone GT */}
          <mesh position={[2.28, 0.19, 0]}><boxGeometry args={[0.55, 0.04, 1.9]} /><meshStandardMaterial map={carbon} metalness={0.4} roughness={0.35} /></mesh>
          <mesh position={[-2.25, 0.24, 0]}><boxGeometry args={[0.5, 0.07, 1.5]} /><meshStandardMaterial map={carbon} metalness={0.4} roughness={0.35} /></mesh>
          <mesh position={[-2.12, 1.28, 0]}><boxGeometry args={[0.36, 0.045, 1.85]} /><meshStandardMaterial map={carbon} metalness={0.4} roughness={0.3} /></mesh>
          {[-0.45, 0.45].map((zs) => (<mesh key={zs} position={[-2.05, 1.1, zs]}><boxGeometry args={[0.07, 0.34, 0.05]} /><meshStandardMaterial map={carbon} metalness={0.4} roughness={0.35} /></mesh>))}
          {[-0.93, 0.93].map((zs) => (<mesh key={zs} position={[-2.12, 1.26, zs]}><boxGeometry args={[0.42, 0.2, 0.03]} /><meshStandardMaterial map={carbon} metalness={0.4} roughness={0.3} /></mesh>))}
          <mesh position={[2.36, 0.4, 0]}><boxGeometry args={[0.05, 0.14, 1.0]} /><meshStandardMaterial color="#010102" roughness={0.6} /></mesh>
          {/* neon sottoscocca + fari LED + fanali */}
          {[-0.9, 0.9].map((zs) => (<mesh key={zs} position={[0, 0.23, zs]}><boxGeometry args={[2.6, 0.03, 0.04]} /><meshBasicMaterial color={[2.5, 0.8, 6]} toneMapped={false} /></mesh>))}
          <mesh position={[0, 0.2, 0]}><boxGeometry args={[4.2, 0.02, 1.6]} /><meshBasicMaterial color={[1.6, 0.5, 4]} toneMapped={false} /></mesh>
          {[-0.58, 0.58].map((zs) => (
            <group key={zs}>
              <mesh position={[2.12, 0.54, zs]} rotation-y={Math.sign(zs) * -0.35}><boxGeometry args={[0.05, 0.055, 0.44]} /><meshBasicMaterial color={[5, 5, 6]} toneMapped={false} /></mesh>
              <mesh position={[2.14, 0.47, zs]} rotation-y={Math.sign(zs) * -0.35}><boxGeometry args={[0.04, 0.02, 0.4]} /><meshBasicMaterial color={[3, 0.9, 6]} toneMapped={false} /></mesh>
            </group>
          ))}
          <mesh position={[-2.33, 0.7, 0]}><boxGeometry args={[0.04, 0.07, 1.5]} /><meshBasicMaterial color={[5, 0.6, 1.6]} toneMapped={false} /></mesh>
          {[-0.32, 0.32].map((zs) => (
            <mesh key={zs} position={[-2.38, 0.38, zs]} rotation-z={Math.PI / 2}>
              <cylinderGeometry args={[0.075, 0.09, 0.2, 20]} />
              <meshStandardMaterial ref={zs < 0 ? exMat : undefined} color="#3b3b44" metalness={1} roughness={0.3} emissive="#ff6a1f" emissiveIntensity={0} />
            </mesh>
          ))}
        </group>

        {/* ruote: fuori dalla parte che rolla, così restano a terra */}
        <Wheel x={1.35} z={-0.98} spin={spins[0]} steer={steers[0]} disc={discs[0]} />
        <Wheel x={1.35} z={0.98} spin={spins[1]} steer={steers[1]} disc={discs[1]} />
        <Wheel x={-1.35} z={-0.98} spin={spins[2]} disc={discs[2]} />
        <Wheel x={-1.35} z={0.98} spin={spins[3]} disc={discs[3]} />
        {[1.35, -1.35].flatMap((x) => [-0.905, 0.905].map((z) => (
          <mesh key={`${x}${z}`} position={[x, 0.36, z]} rotation-x={Math.PI / 2}><cylinderGeometry args={[0.42, 0.42, 0.03, 32]} /><meshStandardMaterial color="#010103" roughness={0.9} /></mesh>
        )))}
      </group>

      <points geometry={smoke.geo} material={smokeMat} frustumCulled={false} renderOrder={2} />
      <points geometry={fire.geo} material={fireMat} frustumCulled={false} renderOrder={3} />

      <EffectComposer multisampling={0}>
        <Bloom mipmapBlur intensity={1.1} luminanceThreshold={0.85} luminanceSmoothing={0.2} />
        <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
        <Vignette eskil={false} offset={0.2} darkness={0.75} />
        <SMAA />
      </EffectComposer>
    </>
  );
}

export default function HeroDriftScene({ apiRef, onBlast }: Props) {
  const wrap = useRef<HTMLDivElement>(null);
  const [on, setOn] = useState(true);
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setOn(e.isIntersecting)); io.observe(wrap.current!);
    return () => io.disconnect();
  }, []);
  return (
    <div ref={wrap} className="absolute inset-0" aria-hidden>
      <Canvas frameloop={on ? "always" : "never"} dpr={[1, 1.6]} gl={{ antialias: false, powerPreference: "high-performance" }} camera={{ fov: 36, near: 0.1, far: 120, position: [-3, 0.9, 9] }}>
        <World apiRef={apiRef} onBlast={onBlast} />
      </Canvas>
    </div>
  );
}
