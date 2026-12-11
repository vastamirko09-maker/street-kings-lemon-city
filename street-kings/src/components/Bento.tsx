"use client";
import { motion } from "framer-motion";
import { Wrench, Ship, EyeOff, Flag } from "lucide-react";
import Counter from "./Counter";

const cards = [
  { t: "Tuning & Elaborazioni", d: "Motori spinti oltre il limite, turbo, NOS, assetti da traversi. Ogni auto esce dal nostro garage più cattiva di come è entrata.", i: Wrench, span: "md:col-span-2 md:row-span-2" },
  { t: "Import/Export Veicoli", d: "Se è su strada a Lemon City, possiamo averla. Con carte nuove e nessuna domanda.", i: Ship, span: "" },
  { t: "Forniture Illegali", d: "Flipper targa, centraline, componenti che non trovi a catalogo.", i: EyeOff, span: "" },
  { t: "Dominio Territoriale", d: "Le strade, i parcheggi, i ritrovi: il territorio si controlla con la presenza, non con le parole.", i: Flag, span: "md:col-span-2" },
];
const stats: [number, string, string][] = [[120, "+", "corse vinte"], [48, "", "auto elaborate"], [15, "", "membri attivi"]];

export default function Bento() {
  return (
    <section id="chi-siamo" className="relative max-w-6xl mx-auto px-5 py-28">
      <motion.div initial={{ opacity: 0, y: 40 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.7 }}>
        <h2 className="font-display font-black text-5xl md:text-7xl">Chi siamo</h2>
        <p className="mt-4 max-w-2xl text-steel text-lg">Gli Street Kings sono il punto di riferimento di Lemon City per le corse clandestine, il tuning estremo e il contrabbando di componenti. Se vuoi correre, elaborare o sparire dai radar, passi da noi.</p>
        <div className="mt-8 flex gap-10">
          {stats.map(([n, s, l]) => (
            <div key={l}><div className="font-display font-black text-5xl text-neon"><Counter to={n} suffix={s} /></div><div className="text-sm text-steel">{l}</div></div>
          ))}
        </div>
      </motion.div>
      <div id="cosa-facciamo" className="mt-14 grid grid-cols-1 md:grid-cols-4 auto-rows-[200px] gap-4">
        {cards.map((c, i) => (
          <motion.article key={c.t} initial={{ opacity: 0, y: 40 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.1, duration: 0.6 }}
            className={`glass glow-card rounded-3xl p-6 flex flex-col justify-between overflow-hidden relative group ${c.span}`}>
            <c.i size={34} className="text-neon group-hover:scale-110 transition-transform" />
            <div><h3 className="font-display font-extrabold text-3xl">{c.t}</h3><p className="text-steel text-sm mt-1.5">{c.d}</p></div>
            <div className="absolute -right-10 -bottom-10 h-40 w-40 rounded-full bg-volt/20 blur-3xl group-hover:bg-neon/40 transition-colors" />
          </motion.article>
        ))}
      </div>
    </section>
  );
}
