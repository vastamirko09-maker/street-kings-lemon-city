"use client";
import { useEffect, useRef } from "react";

export default function Cursor() {
  const ring = useRef<HTMLDivElement>(null);
  const dot = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!window.matchMedia("(pointer: fine)").matches) return;
    document.body.classList.add("cursor-on");
    let x = window.innerWidth / 2, y = window.innerHeight / 2, rx = x, ry = y, s = 1, ts = 1, raf = 0;
    const mv = (e: MouseEvent) => {
      x = e.clientX; y = e.clientY;
      ts = (e.target as HTMLElement | null)?.closest("a,button,select,input,textarea,[role=tab]") ? 1.9 : 1;
      if (dot.current) dot.current.style.transform = `translate(${x}px,${y}px)`;
      if (ring.current) ring.current.dataset.hot = ts > 1 ? "1" : "0";
    };
    const loop = () => {
      rx += (x - rx) * 0.18; ry += (y - ry) * 0.18; s += (ts - s) * 0.2;
      if (ring.current) ring.current.style.transform = `translate(${rx}px,${ry}px) scale(${s}) rotate(${(s - 1) * 50}deg)`;
      raf = requestAnimationFrame(loop);
    };
    window.addEventListener("mousemove", mv); loop();
    return () => { cancelAnimationFrame(raf); window.removeEventListener("mousemove", mv); document.body.classList.remove("cursor-on"); };
  }, []);
  return (
    <>
      <div ref={ring} data-hot="0" className="cursor-ring pointer-events-none fixed left-0 top-0 z-[200]">
        <svg width="40" height="40" viewBox="0 0 40 40" className="-ml-5 -mt-5" fill="none" stroke="#A855F7" strokeWidth="1.6">
          <circle cx="20" cy="20" r="13" />
          <path d="M20 1v8M20 31v8M1 20h8M31 20h8" strokeLinecap="round" />
        </svg>
      </div>
      <div ref={dot} className="pointer-events-none fixed left-0 top-0 z-[200] -ml-[3px] -mt-[3px] h-1.5 w-1.5 rounded-full bg-white" />
    </>
  );
}
