import { motion } from "framer-motion";
import { Plus, Minus, Zap, Star } from "lucide-react";
import { toast } from "sonner";
import { useShop, inr } from "@/context/ShopContext";

export const QtyControl = ({ p, small }) => {
  const { cart, setQty, add } = useShop();
  const qty = cart[p.id] || 0;
  const h = small ? "h-8" : "h-9";
  if (!qty)
    return (
      <motion.button whileTap={{ scale: 0.92 }} data-testid={`add-to-cart-${p.id}`}
        onClick={() => { add(p.id); toast.success(`${p.name} added — jhakaas!`); }}
        className={`${h} rounded-full bg-primary/10 px-4 text-sm font-bold text-primary ring-1 ring-primary/30 hover:bg-primary hover:text-white transition-colors`}>
        Add
      </motion.button>
    );
  return (
    <div className={`${h} flex items-center gap-1 rounded-full bg-electric px-1 text-white shadow-electric`}>
      <button data-testid={`qty-dec-${p.id}`} onClick={() => setQty(p.id, qty - 1)} className="grid h-7 w-7 place-items-center rounded-full hover:bg-white/20"><Minus className="h-3.5 w-3.5" /></button>
      <span data-testid={`qty-value-${p.id}`} className="w-5 text-center text-sm font-bold">{qty}</span>
      <button data-testid={`qty-inc-${p.id}`} onClick={() => setQty(p.id, qty + 1)} className="grid h-7 w-7 place-items-center rounded-full hover:bg-white/20"><Plus className="h-3.5 w-3.5" /></button>
    </div>
  );
};

export default function ProductCard({ p, catName }) {
  const off = Math.round(((p.mrp - p.price) / p.mrp) * 100);
  return (
    <motion.div layout initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
      data-testid={`product-card-${p.id}`}
      className="group relative flex h-full flex-col rounded-[1.75rem] bg-card p-2.5 ring-1 ring-border/80 shadow-[0_1px_2px_rgba(0,0,0,.04)] hover:-translate-y-1.5 hover:ring-primary/40 hover:shadow-[0_28px_50px_-20px_hsl(var(--primary)/.45)] transition-[transform,box-shadow] duration-500">
      <div className="relative aspect-square overflow-hidden rounded-[1.35rem] bg-gradient-to-br from-amber-50 to-orange-100 dark:from-stone-900 dark:to-stone-800">
        <img src={p.image} alt={p.name} loading="lazy" className="h-full w-full object-cover group-hover:scale-110 transition-transform duration-700" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/25 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
        {p.badge && <span className="absolute left-2 top-2 hidden rounded-full sm:inline bg-white/90 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-stone-900 backdrop-blur">{p.badge}</span>}
        {off > 0 && <span className="absolute right-2 top-2 rounded-full bg-electric px-2 py-1 text-[10px] font-bold text-white shadow-electric">{off}% OFF</span>}
      </div>
      <div className="flex flex-1 flex-col px-1.5 pb-1">
      <div className="mt-3 flex items-center gap-2 text-[11px] font-semibold">
        <span className="flex items-center gap-1 rounded-md bg-accent px-1.5 py-0.5 text-accent-foreground"><Zap className="h-3 w-3" fill="currentColor" />{p.eta} MINS</span>
        <span className="flex items-center gap-0.5 text-muted-foreground"><Star className="h-3 w-3 fill-amber-400 text-amber-400" />{p.rating}</span>
      </div>
      {catName && <div className="mt-2 text-[11px] uppercase tracking-wider text-muted-foreground">{catName}</div>}
      <h3 className="mt-1 line-clamp-2 min-h-[2.5rem] text-sm font-semibold leading-tight">{p.name}</h3>
      <div className="text-xs text-muted-foreground">{p.size}</div>
      <div className="mt-auto flex items-end justify-between gap-2 pt-3">
        <div>
          <div data-testid={`product-price-${p.id}`} className="font-display text-lg font-bold leading-none">{inr(p.price)}</div>
          {p.mrp > p.price && <div className="text-xs text-muted-foreground line-through">{inr(p.mrp)}</div>}
        </div>
        <QtyControl p={p} />
      </div>
      </div>
    </motion.div>
  );
}
