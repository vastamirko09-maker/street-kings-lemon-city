"use client";
import { motion } from "framer-motion";
import Logo from "./Logo";
const rules = [
  ["Rispetto interno", "Tra membri non ci si tradisce. I problemi si risolvono nel garage, non in strada."],
  ["Niente informazioni", "Quello che succede nella crew resta nella crew. Con le forze dell'ordine parla solo il tuo avvocato."],
  ["Si corre pulito", "Le gare si vincono con l'auto e con la guida, non con scorciatoie o exploit."],
  ["Colori sempre addosso", "Rappresenti gli Street Kings ogni volta che sei in strada. Comportati di conseguenza."],
  ["Roleplay sempre", "Fair play e regole del server Lemon City valgono anche per noi. Niente metagaming."],
];
export default function Rules() {
  return (
    <section id="regole" className="max-w-4xl mx-auto px-5 py-24">
      <motion.h2 initial={{ opacity: 0, y: 40 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.7 }} className="font-display font-black text-5xl md:text-7xl">Regole della Crew</motion.h2>
      <div className="mt-10 space-y-3">
        {rules.map(([t, d], i) => (
          <motion.div key={t} initial={{ opacity: 0, x: -30 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.08 }} className="glass glow-card rounded-2xl p-5">
            <h3 className="font-display font-extrabold text-2xl">{t}</h3><p className="text-steel text-sm mt-1">{d}</p>
          </motion.div>
        ))}
      </div>
      <footer className="mt-24 flex flex-col items-center gap-3 text-steel text-sm"><Logo size={48} /><p>Street Kings · Lemon City. Progetto di roleplay, nessuna attività reale.</p></footer>
    </section>
  );
}
