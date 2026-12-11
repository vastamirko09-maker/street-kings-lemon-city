import Navbar from "@/components/Navbar";
import Hero from "@/components/Hero";
import Bento from "@/components/Bento";
import Shop from "@/components/Shop";
import Rules from "@/components/Rules";
import CartDrawer from "@/components/CartDrawer";

export default function Home() {
  return (<main><Navbar /><Hero /><Bento /><Shop /><Rules /><CartDrawer /></main>);
}
