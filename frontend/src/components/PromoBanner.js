import { useRef } from "react";
import { motion, useScroll, useTransform } from "framer-motion";
import { ArrowRight, Leaf } from "lucide-react";
import { useShop } from "@/context/ShopContext";

const IMG = "https://images.unsplash.com/photo-1601493700631-2b16ec4b4716?crop=entropy&cs=srgb&fm=jpg&q=80&w=1600";

export default function PromoBanner() {
  const { goShop } = useShop();
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], ["-18%", "18%"]);
  const textY = useTransform(scrollYProgress, [0, 1], [60, -60]);
  return (
    <section ref={ref} data-testid="promo-banner" className="relative mx-auto my-10 max-w-7xl px-4 sm:px-6 lg:px-8">
      <div className="relative h-[380px] overflow-hidden rounded-[2rem] sm:h-[440px]">
        <motion.img style={{ y }} src={IMG} alt="Mango season" className="absolute inset-0 h-[136%] w-full -translate-y-[18%] object-cover" />
        <div className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/45 to-transparent" />
        <motion.div style={{ y: textY }} className="relative flex h-full max-w-xl flex-col justify-center p-8 text-white sm:p-14">
          <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-bold uppercase tracking-widest backdrop-blur">
            <Leaf className="h-3.5 w-3.5" /> Aam ka season aa gaya!
          </span>
          <h2 className="mt-5 text-4xl font-extrabold leading-[0.95] sm:text-6xl">Sun-ripened.<br /><span className="font-serif-i font-normal text-electric">Door-delivered.</span></h2>
          <p className="mt-4 max-w-sm text-sm text-white/80 sm:text-base">Ratnagiri Alphonsos picked this week, at your door in about 12 minutes.</p>
          <button data-testid="promo-shop-btn" onClick={() => goShop("fresh")}
            className="group mt-7 inline-flex h-12 w-fit items-center gap-2 rounded-full bg-white px-6 font-semibold text-black hover:-translate-y-0.5 transition-transform">
            Shop fresh <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
          </button>
        </motion.div>
      </div>
    </section>
  );
}
