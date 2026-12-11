"use client";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useState } from "react";
import { Lock, ShoppingCart, Volume2, VolumeX } from "lucide-react";
import { soundEngine } from "@/lib/soundEngine";
import Logo from "./Logo";
import { useStore } from "@/lib/store";

const links = [["Chi Siamo", "#chi-siamo"], ["Cosa Facciamo", "#cosa-facciamo"], ["Black Market", "#shop"], ["Regole Crew", "#regole"]];

export default function Navbar() {
  const { count, setOpen } = useStore();
  return (
    <motion.header initial={{ y: -80, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.2, duration: 0.7, ease: "easeOut" }}
      className="fixed top-4 left-1/2 -translate-x-1/2 z-50 w-[min(1100px,94vw)]">
      <nav className="glass rounded-2xl px-4 py-2.5 flex items-center justify-between shadow-glow">
        <a href="#top" className="flex items-center gap-2"><Logo size={34} /><span className="font-display font-black text-xl tracking-wide hidden sm:block">STREET KINGS</span></a>
        <ul className="hidden md:flex gap-7 text-sm text-steel">
          {links.map(([l, h]) => <li key={h}><a href={h} className="hover:text-white transition-colors">{l}</a></li>)}
        </ul>
        <div className="flex items-center gap-2">
          <MuteButton />
          <button onClick={() => setOpen(true)} aria-label="Apri carrello" className="relative btn btn-ghost !p-2.5">
            <ShoppingCart size={18} />
            <AnimatePresence mode="popLayout">
              {count > 0 && <motion.span key={count} initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }} className="absolute -top-1.5 -right-1.5 bg-neon text-white text-[11px] font-bold rounded-full h-5 min-w-5 px-1 grid place-items-center">{count}</motion.span>}
            </AnimatePresence>
          </button>
          <Link href="/admin" aria-label="Area admin" className="btn btn-ghost !p-2.5 text-steel"><Lock size={16} /></Link>
        </div>
      </nav>
    </motion.header>
  );
}

function MuteButton() {
  const [muted, setMuted] = useState(true);
  useEffect(() => { const f = () => setMuted(soundEngine.muted); f(); return soundEngine.subscribe(f); }, []);
  return (
    <button onClick={() => soundEngine.toggle()} aria-label={muted ? "Attiva audio" : "Silenzia"} className="btn btn-ghost !p-2.5 !gap-1.5">
      <span className={`eq ${muted ? "" : "eq-on"}`}><i /><i /><i /><i /></span>
      {muted ? <VolumeX size={16} /> : <Volume2 size={16} />}
    </button>
  );
}
