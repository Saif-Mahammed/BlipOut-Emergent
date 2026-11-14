import { useRef } from "react";
import { Link } from "react-router-dom";
import { motion, useScroll, useTransform } from "framer-motion";
import { ArrowRight, Sparkles, Instagram, Twitter, Youtube, Heart } from "lucide-react";
import { Logo } from "@/components/Header";
import { useShop, LOCATIONS } from "@/context/ShopContext";

const BG = "https://images.unsplash.com/photo-1486548730767-5c679e8eda6b?crop=entropy&cs=srgb&fm=jpg&q=80&w=1600";

const Col = ({ title, children }) => (
  <div>
    <p className="text-xs font-bold uppercase tracking-[0.2em] text-muted-foreground">{title}</p>
    <ul className="mt-4 space-y-2.5 text-sm">{children}</ul>
  </div>
);
const linkCls = "font-medium hover:text-primary transition-colors";

export default function Footer() {
  const { categories, goShop, setChatOpen } = useShop();
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], ["-15%", "15%"]);
  return (
    <footer data-testid="footer" className="relative overflow-hidden">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div ref={ref} className="relative overflow-hidden rounded-[2rem] px-6 py-16 text-white sm:px-14 sm:py-20">
          <motion.img style={{ y }} src={BG} alt="Colourful spices" className="absolute inset-0 h-[130%] w-full -translate-y-[15%] object-cover" />
          <div className="absolute inset-0 bg-gradient-to-r from-black/85 via-black/60 to-black/30" />
          <div className="relative max-w-xl">
            <h2 className="text-4xl font-extrabold leading-[1] sm:text-6xl">Bhook lagi?<br /><span className="font-serif-i font-normal text-electric">Order karo.</span></h2>
            <p className="mt-4 text-white/80">Masala to mobile chargers, sab kuch bas ek blip door.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <button data-testid="footer-shop-btn" onClick={() => goShop("all")} className="group inline-flex h-12 items-center gap-2 rounded-full bg-electric px-6 font-semibold shadow-electric hover:-translate-y-0.5 transition-transform">
                Start shopping <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
              </button>
              <button data-testid="footer-ai-btn" onClick={() => setChatOpen(true)} className="inline-flex h-12 items-center gap-2 rounded-full border border-white/30 bg-white/10 px-6 font-semibold backdrop-blur hover:bg-white/20 transition-colors">
                <Sparkles className="h-4 w-4" /> Ask Blip AI
              </button>
            </div>
          </div>
        </div>

        <div className="grid gap-10 py-16 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <div>
            <Logo />
            <p className="mt-4 max-w-xs text-sm text-muted-foreground">Hyperlocal shopping from the dukaans in your mohalla, delivered in minutes.</p>
            <div className="mt-5 flex gap-2">
              {[Instagram, Twitter, Youtube].map((Icon, i) => (
                <span key={i} className="grid h-10 w-10 place-items-center rounded-full border bg-card hover:border-primary hover:text-primary transition-colors"><Icon className="h-4 w-4" /></span>
              ))}
            </div>
          </div>
          <Col title="Shop">
            {categories.map((c) => <li key={c.id}><button data-testid={`footer-cat-${c.id}`} onClick={() => goShop(c.id)} className={linkCls}>{c.name}</button></li>)}
          </Col>
          <Col title="Explore">
            {[["/", "Home"], ["/shop", "All products"], ["/deals", "Golden hour deals"]].map(([to, l]) => <li key={to}><Link to={to} data-testid={`footer-link-${l.toLowerCase().replace(/\s+/g, "-")}`} className={linkCls}>{l}</Link></li>)}
          </Col>
          <Col title="Delivering in">
            {[...new Set(LOCATIONS.map((l) => l.city))].map((c) => <li key={c} className="font-medium">{c}</li>)}
          </Col>
        </div>

        <div className="flex flex-col gap-2 border-t py-6 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <p>© 2026 Blipout · Prototype — products, checkout and delivery are simulated.</p>
          <p className="flex items-center gap-1">Made with <Heart className="h-3.5 w-3.5 fill-primary text-primary" /> <span className="font-serif-i text-sm text-foreground">pyaar</span> in India</p>
        </div>
      </div>
      <div aria-hidden className="pointer-events-none select-none px-2 pb-8 text-center font-display text-[22vw] font-extrabold leading-[0.9] text-electric opacity-90">blip<span className="font-serif-i font-normal">out</span></div>
    </footer>
  );
}
