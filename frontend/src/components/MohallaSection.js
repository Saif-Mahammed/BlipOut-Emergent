import { useRef } from "react";
import { motion, useScroll, useTransform } from "framer-motion";
import { MessageCircle, Store, Bike } from "lucide-react";
import { Parallax } from "@/components/Motion";

const BG = "https://images.pexels.com/photos/16005658/pexels-photo-16005658.jpeg?auto=compress&cs=tinysrgb&w=1600";
const STEPS = [
  [MessageCircle, "Bolo, kya chahiye", "Search, tap, or just ask Blip AI."],
  [Store, "Dukaan packs it", "Your nearest kirana packs it in 2 minutes."],
  [Bike, "Rider goes zoom", "At your door in about 10 minutes. Simple."],
];

export default function MohallaSection() {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], ["-20%", "20%"]);
  return (
    <section ref={ref} data-testid="mohalla-section" className="relative my-16 overflow-hidden py-24 text-white sm:py-32">
      <motion.img style={{ y }} src={BG} alt="Mumbai street market at night" className="absolute inset-0 h-[140%] w-full -translate-y-[20%] object-cover" />
      <div className="absolute inset-0 bg-gradient-to-b from-black/80 via-black/60 to-black/85" />
      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Parallax speed={30}>
          <div className="text-xs font-bold uppercase tracking-[0.25em] text-amber-300">How it works</div>
          <h2 className="mt-4 max-w-3xl text-4xl font-extrabold leading-[1] tracking-tight sm:text-6xl">
            From the kirana next door to your doorstep, <span className="font-serif-i font-normal text-electric">in a blip.</span>
          </h2>
        </Parallax>
        <div className="mt-14 grid gap-4 sm:grid-cols-3">
          {STEPS.map(([Icon, title, text], i) => (
            <Parallax key={title} speed={20 + i * 18}>
              <div className="h-full rounded-[1.75rem] border border-white/15 bg-white/10 p-6 backdrop-blur-xl hover:bg-white/15 transition-colors">
                <div className="flex items-center justify-between">
                  <span className="grid h-12 w-12 place-items-center rounded-2xl bg-electric shadow-electric"><Icon className="h-5 w-5" /></span>
                  <span className="font-serif-i text-5xl text-white/30">0{i + 1}</span>
                </div>
                <h3 className="mt-6 font-display text-xl font-bold">{title}</h3>
                <p className="mt-1 text-sm text-white/70">{text}</p>
              </div>
            </Parallax>
          ))}
        </div>
      </div>
    </section>
  );
}
