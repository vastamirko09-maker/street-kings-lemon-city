"use client";
import { useEffect, useState } from "react";
import { AnimatePresence } from "framer-motion";
import Navbar from "@/components/Navbar";
import Hero from "@/components/Hero";
import Bento from "@/components/Bento";
import Shop from "@/components/Shop";
import Rules from "@/components/Rules";
import CartDrawer from "@/components/CartDrawer";
import Ignition from "@/components/Ignition";
import { soundEngine } from "@/lib/soundEngine";

export default function Home() {
  const [phase, setPhase] = useState<"gate" | "run">("gate");
  useEffect(() => { document.body.style.overflow = phase === "gate" ? "hidden" : ""; return () => { document.body.style.overflow = ""; }; }, [phase]);
  const start = async (audio: boolean) => { await soundEngine.init(audio); setPhase("run"); };
  return (
    <main>
      <Navbar /><Hero started={phase === "run"} /><Bento /><Shop /><Rules /><CartDrawer />
      <AnimatePresence>{phase === "gate" && <Ignition key="gate" onStart={start} />}</AnimatePresence>
    </main>
  );
}
