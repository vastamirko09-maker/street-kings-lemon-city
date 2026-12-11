import type { Metadata } from "next";
import { Big_Shoulders_Display, Manrope } from "next/font/google";
import "./globals.css";
import { StoreProvider } from "@/lib/store";
import SmoothScroll from "@/components/SmoothScroll";
import Cursor from "@/components/Cursor";

const display = Big_Shoulders_Display({ subsets: ["latin"], weight: ["700", "800", "900"], variable: "--font-display" });
const body = Manrope({ subsets: ["latin"], variable: "--font-body" });

export const metadata: Metadata = {
  title: "STREET KINGS | Lemon City",
  description: "Corse clandestine, tuning estremo e Black Market. Il sito ufficiale degli Street Kings su Lemon City.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="it" className={`${display.variable} ${body.variable}`}>
      <body className="bg-ink min-h-screen overflow-x-hidden">
        <StoreProvider><SmoothScroll /><Cursor />{children}</StoreProvider>
      </body>
    </html>
  );
}
