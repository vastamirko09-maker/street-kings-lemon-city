"use client";
import { useEffect, useRef } from "react";
import { motion } from "framer-motion";
import Logo from "./Logo";

function Embers() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current!; const ctx = cv.getContext("2d")!; let raf = 0;
    const fit = () => { cv.width = cv.offsetWidth; cv.height = cv.offsetHeight; }; fit(); addEventListener("resize", fit);
    const ps = Array.from({ length: 70 }, () => ({ x: Math.random(), y: Math.random(), r: Math.random() * 2 + 0.5, v: Math.random() * 0.0012 + 0.0004 }));
    const loop = () => {
      ctx.clearRect(0, 0, cv.width, cv.height);
      for (const p of ps) {
        p.y -= p.v; if (p.y < 0) { p.y = 1; p.x = Math.random(); }
        ctx.beginPath(); ctx.arc(p.x * cv.width, p.y * cv.height, p.r, 0, 7);
        ctx.fillStyle = `rgba(192,132,252,${0.2 + p.y * 0.7})`; ctx.shadowColor = "#A855F7"; ctx.shadowBlur = 12; ctx.fill();
      }
      raf = requestAnimationFrame(loop);
    };
    loop(); return () => { cancelAnimationFrame(raf); removeEventListener("resize", fit); };
  }, []);
  return <canvas ref={ref} className="absolute inset-0 w-full h-full" />;
}

const Word = ({ text, delay }: { text: string; delay: number }) => (
  <span className="flex justify-center overflow-hidden">
    {text.split("").map((c, i) => (
      <motion.span key={i} initial={{ y: "110%" }} animate={{ y: 0 }} transition={{ delay: delay + i * 0.06, duration: 0.7, ease: [0.2, 0.8, 0.2, 1] }} className="inline-block">{c}</motion.span>
    ))}
  </span>
);

export default function Hero() {
  return (
    <section id="top" className="relative min-h-screen flex items-center justify-center overflow-hidden pt-24">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_35%,rgba(139,92,246,.28),transparent_60%)]" />
      <div className="absolute bottom-0 inset-x-0 h-[55%] overflow-hidden"><div className="grid-floor absolute inset-x-[-30%] inset-y-0" /></div>
      <Embers />
      <div className="relative text-center px-5">
        <motion.div initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 1, ease: "easeOut" }} className="flex justify-center mb-4 drop-shadow-[0_0_40px_rgba(168,85,247,.8)]"><Logo size={120} /></motion.div>
        <h1 className="font-display font-black leading-[0.82] text-[clamp(4.5rem,17vw,13rem)] tracking-tight">
          <Word text="STREET" delay={0.3} />
          <span className="bg-gradient-to-b from-white to-neon bg-clip-text text-transparent block"><Word text="KINGS" delay={0.7} /></span>
        </h1>
        <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.5 }} className="font-display text-2xl md:text-3xl tracking-[0.3em] text-neon mt-3">LEMON CITY</motion.p>
        <motion.p initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.7 }} className="max-w-xl mx-auto mt-6 text-steel text-lg">
          L'asfalto è nostro. Il mercato clandestino pure. Corse, tuning e componenti che nessun concessionario ti venderà mai.
        </motion.p>
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.9 }} className="mt-9 flex flex-wrap gap-3 justify-center">
          <a href="#shop" className="btn btn-primary">Entra nel Black Market</a>
          <a href="#chi-siamo" className="btn btn-ghost">Scopri la Crew</a>
        </motion.div>
      </div>
    </section>
  );
}
