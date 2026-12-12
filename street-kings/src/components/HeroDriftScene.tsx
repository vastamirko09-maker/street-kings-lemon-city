'use client';

import React, { Suspense, useEffect, useMemo, useRef, useState, useCallback } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
type SceneApi = {
  rev?: () => void;
  setMode?: (mode: string) => void;
  triggerAntilag?: () => void;
  rotate90?: () => void;
};

// Preload del modello reale
useGLTF.preload('/model/car.glb');

// Generatore audio motore + scoppi antilag (Web Audio API, zero file esterni)
function playAntilagSound() {
  if (typeof window === 'undefined') return;
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    // 1. Sgasata motore (sawtooth + filtro passa-basso)
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(65, now);
    osc.frequency.exponentialRampToValueAtTime(210, now + 0.45);
    osc.frequency.exponentialRampToValueAtTime(85, now + 1.3);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(420, now);
    filter.frequency.exponentialRampToValueAtTime(1400, now + 0.45);
    filter.frequency.exponentialRampToValueAtTime(350, now + 1.3);

    gain.gain.setValueAtTime(0.01, now);
    gain.gain.linearRampToValueAtTime(0.28, now + 0.12);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 1.4);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 1.45);

    // 2. Scoppi antilag dagli scarichi (3 botti secchi)
    [0.48, 0.65, 0.84].forEach((offset) => {
      const bufferSize = ctx.sampleRate * 0.14;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.025));
      }

      const noise = ctx.createBufferSource();
      noise.buffer = buffer;

      const popFilter = ctx.createBiquadFilter();
      popFilter.type = 'bandpass';
      popFilter.frequency.setValueAtTime(260, now + offset);

      const popGain = ctx.createGain();
      popGain.gain.setValueAtTime(0.55, now + offset);
      popGain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.14);

      noise.connect(popFilter);
      popFilter.connect(popGain);
      popGain.connect(ctx.destination);
      noise.start(now + offset);
    });
  } catch {
    // Ignora se il browser blocca l'audio prima dell'interazione
  }
}

// Particelle di fumo volumetrico dalle gomme posteriori
function TireSmoke({ active }: { active: boolean }) {
  const count = 45;
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  const particles = useMemo(() => {
    return Array.from({ length: count }, (_, i) => ({
      side: i % 2 === 0 ? -0.82 : 0.82,
      life: Math.random(),
      speed: 0.45 + Math.random() * 0.55,
      spreadX: (Math.random() - 0.5) * 0.5,
      spreadY: 0.3 + Math.random() * 0.6,
    }));
  }, []);

  useFrame((_, delta) => {
    if (!meshRef.current) return;
    particles.forEach((p, i) => {
      p.life += delta * p.speed * (active ? 1.8 : 0.55);
      if (p.life > 1) p.life = 0;

      const z = -1.45 - p.life * (active ? 3.2 : 1.4);
      const x = p.side + p.spreadX * p.life * 2.2;
      const y = 0.15 + p.life * p.spreadY * (active ? 1.5 : 0.7);
      const scale = (active ? 0.55 : 0.25) * Math.sin(p.life * Math.PI) * 1.4;

      dummy.position.set(x, y, z);
      dummy.scale.setScalar(Math.max(0.001, scale));
      dummy.rotation.set(p.life * 2, p.life * 3, 0);
      dummy.updateMatrix();
      meshRef.current!.setMatrixAt(i, dummy.matrix);
    });
    meshRef.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, count]}>
      <dodecahedronGeometry args={[0.45, 1]} />
      <meshStandardMaterial
        color="#c8b6ff"
        transparent
        opacity={active ? 0.32 : 0.12}
        roughness={1}
        depthWrite={false}
      />
    </instancedMesh>
  );
}

// Fiammate blu/viola dagli scarichi posteriori
function ExhaustFlames({ firing }: { firing: boolean }) {
  const leftFlame = useRef<THREE.Mesh>(null);
  const rightFlame = useRef<THREE.Mesh>(null);
  const lightRef = useRef<THREE.PointLight>(null);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    const flicker = firing ? 0.75 + Math.sin(t * 65) * 0.35 + Math.random() * 0.3 : 0;

    [leftFlame.current, rightFlame.current].forEach((mesh) => {
      if (!mesh) return;
      mesh.visible = firing;
      if (firing) {
        mesh.scale.set(1, 0.8 + flicker * 0.9, 1);
      }
    });

    if (lightRef.current) {
      lightRef.current.intensity = firing ? 6 + flicker * 8 : 0;
    }
  });

  return (
    <group position={[0, 0.36, -2.22]}>
      {/* Scarico sinistro */}
      <mesh ref={leftFlame} position={[-0.62, 0, -0.25]} rotation={[-Math.PI / 2, 0, 0]} visible={false}>
        <coneGeometry args={[0.11, 0.65, 12]} />
        <meshBasicMaterial color="#7c3aed" transparent opacity={0.9} />
      </mesh>
      {/* Scarico destro */}
      <mesh ref={rightFlame} position={[0.62, 0, -0.25]} rotation={[-Math.PI / 2, 0, 0]} visible={false}>
        <coneGeometry args={[0.11, 0.65, 12]} />
        <meshBasicMaterial color="#38bdf8" transparent opacity={0.9} />
      </mesh>
      <pointLight ref={lightRef} position={[0, 0.1, -0.4]} color="#8b5cf6" distance={6} intensity={0} />
    </group>
  );
}

// Modello 3D reale (/model/car.glb) auto-centrato e scalato
function CarModel({ revving, modelRotationY }: { revving: boolean; modelRotationY: number }) {
  const { scene } = useGLTF('/model/car.glb');
  const carGroup = useRef<THREE.Group>(null);

  const normalizedScene = useMemo(() => {
    const clone = scene.clone(true);

    // Abilita ombre e migliora riflessi metallizzati sulla carrozzeria
    clone.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        if (mesh.material) {
          const mat = mesh.material as THREE.MeshStandardMaterial;
          if (mat.envMapIntensity !== undefined) {
            mat.envMapIntensity = 1.6;
          }
        }
      }
    });

    // Calcola il bounding box per scalare a ~4.5m e appoggiare le ruote a y = 0
    const box = new THREE.Box3().setFromObject(clone);
    const size = new THREE.Vector3();
    box.getSize(size);

    const maxDim = Math.max(size.x, size.y, size.z) || 1;
    const targetLength = 4.5;
    const scale = targetLength / maxDim;
    clone.scale.setScalar(scale);

    // Ricalcola dopo lo scale per centrare X/Z e poggiare a y = 0
    const scaledBox = new THREE.Box3().setFromObject(clone);
    const center = new THREE.Vector3();
    scaledBox.getCenter(center);

    clone.position.x = -center.x;
    clone.position.z = -center.z;
    clone.position.y = -scaledBox.min.y;

    return clone;
  }, [scene]);

  useFrame(({ clock }) => {
    if (!carGroup.current) return;
    const t = clock.getElapsedTime();

    // Leggero ingresso in drift / assetto dinamico + vibrazione motore
    const driftAngle = revving
      ? 0.24 + Math.sin(t * 3.5) * 0.06
      : 0.18 + Math.sin(t * 0.8) * 0.03;

    carGroup.current.rotation.y = THREE.MathUtils.lerp(carGroup.current.rotation.y, driftAngle, 0.08);
    carGroup.current.position.y = revving ? Math.sin(t * 55) * 0.008 : Math.sin(t * 12) * 0.002;
    carGroup.current.rotation.z = revving ? Math.sin(t * 28) * 0.012 : 0;
  });

  return (
    <group ref={carGroup}>
      {/* Modello auto: ruotabile se il .glb originale guarda verso +X/-X/-Z */}
      <group rotation={[0, modelRotationY, 0]}>
        <primitive object={normalizedScene} />
      </group>

      {/* Neon sottoscocca viola Street Kings */}
      <pointLight position={[0, 0.22, 0]} color="#9333ea" intensity={4.5} distance={4.5} />
      <mesh position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[1.9, 3.8]} />
        <meshBasicMaterial color="#7e22ce" transparent opacity={0.28} />
      </mesh>

      <TireSmoke active={revving} />
      <ExhaustFlames firing={revving} />
    </group>
  );
}

// Camera rig con inquadratura 3/4 posteriore-laterale e micro screen shake
function CameraRig({ revving }: { revving: boolean }) {
  const { camera } = useThree();
  const basePos = useMemo(() => new THREE.Vector3(-3.6, 1.45, -4.3), []);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (revving) {
      camera.position.x = basePos.x + (Math.random() - 0.5) * 0.05;
      camera.position.y = basePos.y + (Math.random() - 0.5) * 0.04;
    } else {
      camera.position.x = THREE.MathUtils.lerp(camera.position.x, basePos.x + Math.sin(t * 0.4) * 0.18, 0.04);
      camera.position.y = THREE.MathUtils.lerp(camera.position.y, basePos.y, 0.05);
    }
  });

  return null;
}

function LoaderFallback() {
  return (
    <Html center>
      <div className="px-4 py-2 rounded-full bg-black/80 border border-purple-500/40 text-purple-300 text-xs font-mono tracking-widest uppercase animate-pulse">
        Caricamento GT-R 3D...
      </div>
    </Html>
  );
}
export type SceneApi = {
  rev?: () => void;
  setMode?: (mode: string) => void;
  triggerAntilag?: () => void;
  rotate90?: () => void;
};
export default function HeroDriftScene({
  apiRef,
  onBlast,
}: {
  apiRef?: React.MutableRefObject<SceneApi | null>;
  onBlast?: () => void;
}) {
  const [revving, setRevving] = useState(false);
  // Se il modello .glb originale punta di muso invece che di coda, cambia questo valore (0, Math.PI, Math.PI/2, -Math.PI/2)
  const [modelRotationY, setModelRotationY] = useState(0);

  const triggerAntilag = useCallback(() => {
    setRevving(true);
    playAntilagSound();
    setTimeout(() => setRevving(false), 1450);
  }, []);
useEffect(() => {
    if (!apiRef) return;
    apiRef.current = {
      rev: () => {
        triggerAntilag();
        onBlast?.();
      },
      triggerAntilag: () => {
        triggerAntilag();
        onBlast?.();
      },
      rotate90: () => setModelRotationY((r) => r + Math.PI / 2),
    };
    return () => {
      if (apiRef) apiRef.current = null;
    };
  }, [apiRef, onBlast, triggerAntilag]);
  // Attiva con barra spaziatrice
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' && document.activeElement?.tagName !== 'INPUT' && document.activeElement?.tagName !== 'TEXTAREA') {
        e.preventDefault();
        triggerAntilag();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [triggerAntilag]);

  return (
    <div className="relative w-full h-full min-h-[540px] select-none">
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{ position: [-3.6, 1.45, -4.3], fov: 40, near: 0.1, far: 100 }}
        gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.15 }}
      >
        <color attach="background" args={['#06040a']} />
        <fog attach="fog" args={['#06040a', 7, 22]} />

        {/* Luci studio notturne */}
        <ambientLight intensity={0.45} />
        <spotLight
          position={[4, 7, -4]}
          angle={0.45}
          penumbra={0.8}
          intensity={140}
          color="#e9d5ff"
          castShadow
        />
        <spotLight
          position={[-5, 4, 4]}
          angle={0.5}
          penumbra={1}
          intensity={95}
          color="#9333ea"
        />
        <directionalLight position={[0, 5, -6]} intensity={1.8} color="#38bdf8" />

        <Environment preset="night" />

        <Suspense fallback={<LoaderFallback />}>
          <CarModel revving={revving} modelRotationY={modelRotationY} />
        </Suspense>

        {/* Asfalto bagnato riflettente */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.001, 0]} receiveShadow>
          <planeGeometry args={[40, 40]} />
          <MeshReflectorMaterial
            blur={[300, 100]}
            resolution={512}
            mixBlur={1}
            mixStrength={35}
            roughness={0.28}
            depthScale={1.1}
            minDepthThreshold={0.4}
            maxDepthThreshold={1.4}
            color="#0b0812"
            metalness={0.6}
            mirror={0.65}
          />
        </mesh>

        <CameraRig revving={revving} />
        <OrbitControls
          enablePan={false}
          enableZoom={false}
          minPolarAngle={Math.PI / 3.4}
          maxPolarAngle={Math.PI / 2.15}
          target={[0, 0.65, 0]}
        />
      </Canvas>

      {/* Controlli rapidi in basso a destra */}
      <div className="absolute bottom-5 right-5 z-20 flex items-center gap-2">
        <button
          type="button"
          onClick={() => setModelRotationY((r) => r + Math.PI / 2)}
          title="Ruota orientamento modello 3D di 90°"
          className="px-3 py-2.5 rounded-xl bg-black/70 hover:bg-black/90 border border-white/15 text-xs text-zinc-300 backdrop-blur-md transition"
        >
          Ruota 90°
        </button>
        <button
          type="button"
          onClick={triggerAntilag}
          className="px-4 py-2.5 rounded-xl bg-purple-600/90 hover:bg-purple-500 border border-purple-400/40 text-xs font-bold tracking-wider uppercase text-white shadow-[0_0_25px_rgba(147,51,234,0.6)] backdrop-blur-md transition active:scale-95"
        >
          {revving ? '🔥 ANTILAG ON' : '⚡ SGASA / ANTILAG (SPAZIO)'}
        </button>
      </div>
    </div>
  );
}
