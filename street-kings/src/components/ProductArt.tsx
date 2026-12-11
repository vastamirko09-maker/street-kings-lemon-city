import { Car, EyeOff, Gauge, Wind, Zap } from "lucide-react";
import type { Product } from "@/lib/types";

export default function ProductArt({ p }: { p: Product }) {
  if (p.image) return /* eslint-disable-next-line @next/next/no-img-element */ <img src={p.image} alt={p.name} className="h-full w-full object-cover" />;
  const n = p.name.toLowerCase();
  const Icon = p.category === "Veicoli" ? Car : n.includes("flipper") ? EyeOff : n.includes("nos") ? Zap : n.includes("drift") ? Wind : Gauge;
  return (
    <div className="relative h-full w-full bg-[radial-gradient(circle_at_50%_60%,rgba(168,85,247,.45),#0D0D12_70%)] grid place-items-center overflow-hidden">
      <div className="absolute inset-0 opacity-40 bg-[linear-gradient(rgba(168,85,247,.3)_1px,transparent_1px),linear-gradient(90deg,rgba(168,85,247,.3)_1px,transparent_1px)] bg-[size:28px_28px]" />
      <Icon size={72} strokeWidth={1.4} className="relative text-white drop-shadow-[0_0_20px_#A855F7]" />
    </div>
  );
}
