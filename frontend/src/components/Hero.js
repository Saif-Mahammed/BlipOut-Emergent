import { motion, useScroll, useTransform } from "framer-motion";
import { ArrowRight, Sparkles, Zap, Star, Bike } from "lucide-react";
import { useShop } from "@/context/ShopContext";

const HERO_IMG = "https://images.unsplash.com/photo-1542838132-92c53300491e?crop=entropy&cs=srgb&fm=jpg&q=80&w=1200";
const up = (d) => ({ initial: { opacity: 0, y: 24 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.6, delay: d, ease: [0.22, 1, 0.36, 1] } });

export default function Hero() {
  const { location, goShop, setChatOpen } = useShop();
  const { scrollY } = useScroll();
  const imgY = useTransform(scrollY, [0, 700], [0, 90]);
  const cardY = useTransform(scrollY, [0, 700], [0, -60]);
  const textY = useTransform(scrollY, [0, 700], [0, 50]);
  return (
    <section id="top" data-testid="hero-section" className="relative overflow-hidden">
      <div className="absolute inset-0 glow-bg" />
      <div className="absolute inset-0 grid-bg opacity-70" />
      <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 pb-16 pt-10 sm:px-6 lg:grid-cols-[1.1fr_1fr] lg:px-8 lg:pb-24 lg:pt-16">
        <motion.div style={{ y: textY }}>
          <motion.span {...up(0)} className="inline-flex items-center gap-2 rounded-full border bg-card px-3 py-1.5 text-xs font-semibold shadow-sm">
            <span className="h-2 w-2 rounded-full bg-emerald-500 blink" /> Delivering now in {location.area} · <i className="font-serif-i text-sm">bas</i> {location.eta} min!
          </motion.span>
          <motion.h1 {...up(0.08)} className="mt-6 text-4xl font-extrabold leading-[1.02] tracking-tight sm:text-5xl lg:text-7xl">
            Your whole<br /><span className="font-serif-i font-normal">mohalla,</span><br /><span className="text-electric">delivered in a </span><span className="font-serif-i font-normal text-electric">blip.</span>
          </motion.h1>
          <motion.p {...up(0.16)} className="mt-6 max-w-lg text-base text-muted-foreground sm:text-lg">
            Sabzi, snacks, gadgets, daily essentials — <em className="font-serif-i text-lg text-foreground sm:text-xl">sab kuch</em> from the dukaans around you, at your door before your chai goes thandi.
          </motion.p>
          <motion.div {...up(0.24)} className="mt-8 flex flex-wrap gap-3">
            <button data-testid="hero-shop-now-btn" onClick={() => goShop("all")}
              className="group inline-flex h-12 items-center gap-2 rounded-full bg-electric px-7 font-semibold text-white shadow-electric hover:-translate-y-0.5 transition-transform">
              Chalo, shop karein <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
            </button>
            <button data-testid="hero-ask-ai-btn" onClick={() => setChatOpen(true)}
              className="inline-flex h-12 items-center gap-2 rounded-full border bg-card px-6 font-semibold hover:bg-accent transition-colors">
              <Sparkles className="h-4 w-4 text-primary" /> Ask Blip AI
            </button>
          </motion.div>
          <motion.div {...up(0.32)} className="mt-10 flex flex-wrap gap-8 text-sm">
            {[["10 min", "avg. delivery"], ["5,000+", "local products"], ["4.8★", "app rating"]].map(([a, b]) => (
              <div key={b}><div className="font-display text-2xl font-extrabold">{a}</div><div className="text-muted-foreground">{b}</div></div>
            ))}
          </motion.div>
        </motion.div>

        <motion.div initial={{ opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.8, delay: 0.1 }} style={{ y: cardY }} className="relative">
          <div className="relative aspect-[4/4.2] overflow-hidden rounded-[2rem] border shadow-2xl shadow-primary/10">
            <motion.img style={{ y: imgY, scale: 1.18 }} src={HERO_IMG} alt="Fresh groceries" className="h-full w-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />
            <div className="absolute bottom-5 left-5 right-5 text-white">
              <div className="text-xs font-semibold uppercase tracking-widest opacity-80">Today's flash deal</div>
              <div className="font-display text-2xl font-bold">Up to 40% off fresh produce</div>
            </div>
          </div>
          <motion.div animate={{ y: [0, -8, 0] }} transition={{ repeat: Infinity, duration: 4 }}
            className="absolute -left-3 top-8 flex items-center gap-3 rounded-2xl border bg-card/90 p-3 shadow-xl backdrop-blur-xl sm:-left-8">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-primary text-white"><Bike className="h-5 w-5" /></span>
            <div><div className="text-xs text-muted-foreground">Rider arriving</div><div className="font-display font-bold">in {location.eta - 3} mins</div></div>
          </motion.div>
          <motion.div animate={{ y: [0, 8, 0] }} transition={{ repeat: Infinity, duration: 5 }}
            className="absolute -right-2 top-1/2 flex items-center gap-2 rounded-2xl border bg-card/90 px-3 py-2 shadow-xl backdrop-blur-xl sm:-right-6">
            <Star className="h-4 w-4 fill-amber-400 text-amber-400" /><span className="text-sm font-bold">4.9</span>
            <span className="text-xs text-muted-foreground">Alphonso</span>
          </motion.div>
          <div className="absolute -bottom-4 right-8 flex items-center gap-1.5 rounded-full bg-foreground px-4 py-2 text-xs font-bold text-background shadow-xl">
            <Zap className="h-3.5 w-3.5 text-primary" fill="currentColor" /> FREE delivery over ₹499
          </div>
        </motion.div>
      </div>
      <div className="relative overflow-hidden border-y bg-foreground py-3 text-background">
        <div className="marquee flex w-max gap-10 whitespace-nowrap font-display text-sm font-semibold">
          {[0, 1].map((k) => (
            <div key={k} className="flex gap-10" aria-hidden={k === 1}>
              {["Ekdum fresh sabzi", "Bas 10 minute, boss", "Paisa vasool deals", "Free delivery above ₹499", "Jhakaas gadgets", "Blip AI se poocho"].map((t) => (
                <span key={t} className="flex items-center gap-10"><span className="font-serif-i text-lg font-normal">{t}</span><Zap className="h-3.5 w-3.5 text-primary" fill="currentColor" /></span>
              ))}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
