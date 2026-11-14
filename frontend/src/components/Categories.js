import { motion } from "framer-motion";
import { useShop } from "@/context/ShopContext";

export const SectionHead = ({ eyebrow, title, action }) => (
  <div className="mb-8 flex items-end justify-between gap-4">
    <div>
      <div className="text-xs font-bold uppercase tracking-[0.2em] text-primary">{eyebrow}</div>
      <h2 className="mt-2 text-2xl font-extrabold tracking-tight sm:text-3xl lg:text-4xl">{title}</h2>
    </div>
    {action}
  </div>
);

export default function Categories() {
  const { categories, goShop } = useShop();
  return (
    <section data-testid="category-grid" className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
      <SectionHead eyebrow="Shop by category" title="Everything, around the corner" />
      <div className="grid grid-cols-3 gap-3 sm:gap-5 lg:grid-cols-6">
        {categories.map((c, i) => (
          <motion.button key={c.id} data-testid={`category-tile-${c.id}`} onClick={() => goShop(c.id)}
            initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.05 }}
            whileHover={{ y: -4 }} className="group text-left">
            <div className="aspect-square overflow-hidden rounded-2xl border bg-secondary">
              <img src={c.image} alt={c.name} loading="lazy" className="h-full w-full object-cover group-hover:scale-110 transition-transform duration-500" />
            </div>
            <div className="mt-2 text-xs font-semibold sm:text-sm">{c.name}</div>
          </motion.button>
        ))}
      </div>
    </section>
  );
}
