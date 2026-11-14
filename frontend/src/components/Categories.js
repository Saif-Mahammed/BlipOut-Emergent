import { motion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import { Parallax } from "@/components/Motion";
import { useShop } from "@/context/ShopContext";

export const SectionHead = ({ eyebrow, title, action }) => (
  <Parallax speed={24} className="mb-8 flex items-end justify-between gap-4">
    <div>
      <div className="text-xs font-bold uppercase tracking-[0.2em] text-primary">{eyebrow}</div>
      <h2 className="mt-2 text-2xl font-extrabold tracking-tight sm:text-3xl lg:text-4xl">{title}</h2>
    </div>
    {action}
  </Parallax>
);

export default function Categories() {
  const { categories, goShop } = useShop();
  return (
    <section data-testid="category-grid" className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
      <SectionHead eyebrow="Shop by category" title={<>Everything, <span className="font-serif-i font-normal text-electric">around the corner</span></>} />
      <div className="grid grid-cols-3 gap-3 sm:gap-5 lg:grid-cols-6">
        {categories.map((c, i) => (
          <Parallax key={c.id} speed={[18, 40, 26, 48, 22, 36][i % 6]}>
          <motion.button data-testid={`category-tile-${c.id}`} onClick={() => goShop(c.id)}
            initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.05 }}
            whileHover={{ y: -4 }} className="group text-left">
            <div className="relative aspect-[4/5] overflow-hidden rounded-3xl border bg-secondary">
              <img src={c.image} alt={c.name} loading="lazy" className="h-full w-full object-cover group-hover:scale-110 transition-transform duration-700" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/0 to-transparent" />
              <div className="absolute bottom-2.5 left-3 right-3 font-display text-xs font-bold leading-tight text-white sm:text-base">{c.name}</div>
              <div className="absolute right-2 top-2 grid h-7 w-7 place-items-center rounded-full bg-white/90 text-black opacity-0 group-hover:opacity-100 transition-opacity">
                <ArrowUpRight className="h-4 w-4" />
              </div>
            </div>
          </motion.button>
          </Parallax>
        ))}
      </div>
    </section>
  );
}
