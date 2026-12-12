"use client";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { Flame } from "lucide-react";
type SceneApi = {
  rev?: () => void;
  setMode?: (mode: string) => void;
  triggerAntilag?: () => void;
  rotate90?: () => void;
};

const Scene = dynamic(() => import("./HeroDriftScene"), { ssr: false });

export default function Hero({ started }: { started: boolean }) {
  const api = useRef<SceneApi | null>(null);
  const sec = useRef<HTMLElement>(null);
  const [slam, setSlam] = useState(false);

  const onBlast = useCallback(() => {
    setSlam(true);
    const el = sec.current; if (!el) return;
    el.classList.remove("shake"); void el.offsetWidth; el.classList.add("shake");
    setTimeout(() => el.classList.remove("shake"), 600);
  }, []);

  useEffect(() => {
    if (!started) return;
    const k = (e: KeyboardEvent) => {
      if (e.code !== "Space") return;
      const t = e.target as HTMLElement;
      if (["INPUT", "TEXTAREA", "SELECT", "BUTTON"].includes(t.tagName) || window.scrollY > window.innerHeight * 0.7) return;
      e.preventDefault(); api.current?.rev();
    };
    window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k);
  }, [started]);

  return (
    <section id="top" ref={sec} className="relative min-h-screen overflow-hidden bg-ink">
      {started && <Scene apiRef={api} onBlast={onBlast} />}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_40%,rgba(7,7,9,.85)_100%)]" />
      <div className="pointer-events-none absolute bottom-0 inset-x-0 h-40 bg-gradient-to-t from-ink to-transparent" />
      <div className="relative z-10 flex min-h-screen flex-col justify-start px-[6vw] pt-[17vh] md:pt-[24vh]">
        <motion.h1 initial={false} animate={slam ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 1.8 }} transition={{ type: "spring", stiffness: 700, damping: 26 }}
          data-text="STREET KINGS" className={`glitch ${slam ? "glitch-on" : ""} w-min font-display font-black text-[clamp(4.5rem,15vw,12rem)] origin-left`}>STREET KINGS</motion.h1>
        <motion.div initial={false} animate={slam ? { opacity: 1, y: 0 } : { opacity: 0, y: 20 }} transition={{ delay: 0.35 }} className="mt-5 max-w-md">
          <p className="font-display text-2xl tracking-[0.3em] text-neon">LEMON CITY</p>
          <p className="mt-3 text-steel">L'asfalto è nostro. Il mercato clandestino pure.</p>
          <div className="pointer-events-auto mt-7 flex flex-wrap gap-3">
            <a href="#shop" className="btn btn-primary">Entra nel Black Market</a>
            <a href="#chi-siamo" className="btn btn-ghost">Scopri la Crew</a>
          </div>
        </motion.div>
        <motion.div initial={false} animate={slam ? { opacity: 1 } : { opacity: 0 }} transition={{ delay: 0.8 }} className="pointer-events-auto mt-auto pb-10 flex flex-col items-center gap-2">
          <button onClick={() => api.current?.rev()} className="btn btn-ghost font-display text-xl tracking-widest"><Flame size={18} className="text-neon" />SGASA / ANTILAG</button>
          <span className="text-xs text-steel">oppure premi SPAZIO</span>
        </motion.div>
      </div>
    </section>
  );
}
