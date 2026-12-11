"use client";
import { useState } from "react";
import { motion } from "framer-motion";
import { Power } from "lucide-react";
import Logo from "./Logo";

export default function Ignition({ onStart }: { onStart: (audio: boolean) => void }) {
  const [imgOk, setImgOk] = useState(true);
  const [busy, setBusy] = useState(false);
  const go = (a: boolean) => { if (busy) return; setBusy(true); onStart(a); };
  return (
    <motion.div exit={{ opacity: 0, scale: 1.08 }} transition={{ duration: 0.7 }} className="fixed inset-0 z-[100] bg-black grid place-items-center px-6">
      <div className="flex flex-col items-center gap-10">
        <motion.div animate={{ filter: ["drop-shadow(0 0 8px #8B5CF6)", "drop-shadow(0 0 45px #A855F7)", "drop-shadow(0 0 8px #8B5CF6)"] }} transition={{ duration: 2.2, repeat: Infinity }}>
          {imgOk
            // eslint-disable-next-line @next/next/no-img-element
            ? <img src="/logo.png" alt="Street Kings" onError={() => setImgOk(false)} className="h-40 w-auto max-w-[80vw] object-contain" />
            : <Logo size={150} />}
        </motion.div>
        <div className="flex flex-col items-center gap-4">
          <button onClick={() => go(true)} disabled={busy} className="btn btn-primary font-display text-3xl tracking-widest !px-10 !py-4 disabled:opacity-60"><Power size={26} />{busy ? "AVVIO..." : "ACCENDI IL MOTORE"}</button>
          <button onClick={() => go(false)} disabled={busy} className="text-sm text-steel hover:text-white underline-offset-4 hover:underline">Entra senza audio</button>
        </div>
      </div>
    </motion.div>
  );
}
