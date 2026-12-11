"use client";
import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ShoppingCart } from "lucide-react";
import { useStore } from "@/lib/store";
import { CATEGORIES, money, type Category, type Product } from "@/lib/types";
import ProductArt from "./ProductArt";

function Prices({ p }: { p: Product }) {
  return (
    <div className="flex flex-wrap gap-2">
      {p.payment !== "sporchi" && <span className="rounded-md bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 px-2 py-1 text-xs font-bold">PULITI {money(p.pricePuliti)}</span>}
      {p.payment !== "puliti" && <span className="rounded-md bg-fuchsia-500/15 text-fuchsia-300 border border-fuchsia-500/30 px-2 py-1 text-xs font-bold">SPORCHI {money(p.priceSporchi)}</span>}
    </div>
  );
}

export default function Shop() {
  const { products, add, ready } = useStore();
  const [cat, setCat] = useState<"Tutti" | Category>("Tutti");
  const list = products.filter((p) => cat === "Tutti" || p.category === cat);
  return (
    <section id="shop" className="max-w-6xl mx-auto px-5 py-24">
      <motion.h2 initial={{ opacity: 0, y: 40 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.7 }} className="font-display font-black text-5xl md:text-7xl">Black Market</motion.h2>
      <p className="text-steel mt-3">Paghi in soldi puliti o sporchi, dove accettato. Consegna a mano, a Lemon City.</p>
      <div className="mt-8 flex flex-wrap gap-2" role="tablist">
        {(["Tutti", ...CATEGORIES] as const).map((c) => (
          <button key={c} role="tab" aria-selected={cat === c} onClick={() => setCat(c)}
            className={`rounded-full px-4 py-2 text-sm font-semibold border transition ${cat === c ? "bg-neon text-white border-neon shadow-glow" : "border-white/15 text-steel hover:border-neon hover:text-white"}`}>{c}</button>
        ))}
      </div>
      <motion.div layout className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        <AnimatePresence mode="popLayout">
          {ready && list.map((p) => (
            <motion.article layout key={p.id} initial={{ opacity: 0, scale: 0.94 }} whileInView={{ opacity: 1, scale: 1 }} viewport={{ once: true, margin: "-60px" }} exit={{ opacity: 0, scale: 0.94 }}
              className={`glass glow-card rounded-3xl overflow-hidden flex flex-col ${p.available ? "" : "opacity-55 saturate-50"}`}>
              <div className="relative h-44">
                <ProductArt p={p} />
                <span className={`absolute top-3 left-3 rounded-md px-2 py-1 text-[11px] font-extrabold tracking-wider ${p.available ? "bg-emerald-500 text-black" : "bg-red-600 text-white"}`}>{p.available ? "DISPONIBILE" : "ESAURITO"}</span>
              </div>
              <div className="p-5 flex flex-col gap-3 flex-1">
                <div><p className="text-xs text-steel">{p.category}</p><h3 className="font-display font-extrabold text-2xl">{p.name}</h3></div>
                <p className="text-sm text-steel flex-1">{p.description}</p>
                <Prices p={p} />
                <button disabled={!p.available} onClick={() => add(p)} className="btn btn-primary w-full"><ShoppingCart size={16} />{p.available ? "Aggiungi al carrello" : "Non disponibile"}</button>
              </div>
            </motion.article>
          ))}
        </AnimatePresence>
      </motion.div>
      {ready && list.length === 0 && <p className="text-steel mt-10">Nessun prodotto in questa categoria al momento.</p>}
    </section>
  );
}
