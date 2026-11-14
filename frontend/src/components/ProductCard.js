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
        onClick={() => { add(p.id); toast.success(`${p.name} added to cart`); }}
        className={`${h} rounded-full border-2 border-primary px-4 text-sm font-bold text-primary hover:bg-primary hover:text-white transition-colors`}>
        Add
      </motion.button>
    );
  return (
    <div className={`${h} flex items-center gap-1 rounded-full bg-primary px-1 text-white`}>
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
      className="group flex flex-col rounded-2xl border bg-card p-3 hover:-translate-y-1 hover:shadow-xl hover:shadow-primary/10 transition-[transform,box-shadow] duration-300">
      <div className="relative aspect-square overflow-hidden rounded-xl bg-secondary">
        <img src={p.image} alt={p.name} loading="lazy" className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-500" />
        {p.badge && <span className="absolute left-2 top-2 hidden rounded-full sm:inline bg-foreground px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-background">{p.badge}</span>}
        {off > 0 && <span className="absolute right-2 top-2 rounded-full bg-primary px-2 py-1 text-[10px] font-bold text-white">{off}% OFF</span>}
      </div>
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
    </motion.div>
  );
}
