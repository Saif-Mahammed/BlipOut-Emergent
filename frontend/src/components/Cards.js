import { Star, Clock } from "lucide-react";
import { Img, Badge, Stepper } from "@/components/Primitives";
import { inr } from "@/lib/normalize";
import { useShop } from "@/context/ShopContext";

export const FulfillmentBadge = ({ deliveryEnabled, testid }) => (
  <Badge tone="slate" testid={testid}>{deliveryEnabled ? "Delivery & Pickup" : "Store Pickup Only"}</Badge>
);

export const StoreCard = ({ s, active, onClick }) => (
  <button data-testid={`store-card-${s.id}`} onClick={onClick}
    className={`group w-64 shrink-0 overflow-hidden rounded-2xl border bg-white text-left transition-[border-color,box-shadow] sm:w-72 ${active ? "border-slate-900 shadow-[0_0_0_1px_#0F172A]" : "border-slate-200 hover:border-slate-300 hover:shadow-sm"}`}>
    <Img src={s.image} name={s.name} className="aspect-[16/9] w-full" />
    <div className="p-4">
      <div className="flex items-start justify-between gap-2">
        <p className="truncate font-semibold tracking-tight text-slate-900">{s.name}</p>
        <Badge tone={s.isOpen ? "emerald" : "rose"}>{s.isOpen ? "Open" : "Closed"}</Badge>
      </div>
      <div className="mt-2 flex items-center gap-3 text-xs text-slate-500">
        {s.eta != null && <span className="flex items-center gap-1"><Clock className="h-3.5 w-3.5" />{s.eta} min</span>}
        {s.rating != null && <span className="flex items-center gap-1"><Star className="h-3.5 w-3.5 fill-slate-900 text-slate-900" />{s.rating.toFixed(1)}</span>}
        {s.distance != null && <span>{s.distance.toFixed(1)} km</span>}
      </div>
      <div className="mt-3"><FulfillmentBadge deliveryEnabled={s.deliveryEnabled} testid={`store-fulfillment-${s.id}`} /></div>
    </div>
  </button>
);

export const ProductCard = ({ p, store }) => {
  const { cart, setQty } = useShop();
  const qty = cart[p.id]?.qty || 0;
  return (
    <div data-testid={`product-card-${p.id}`} className="flex flex-col rounded-2xl border border-slate-200 bg-white p-2.5 transition-shadow hover:shadow-[0_8px_24px_-12px_rgba(15,23,42,.18)]">
      <Img src={p.image} name={p.name} className="aspect-square w-full rounded-xl" />
      <div className="flex flex-1 flex-col px-1 pt-3">
        <p className="line-clamp-2 min-h-[2.5rem] text-sm font-medium leading-5 text-slate-900">{p.name}</p>
        {p.unit && <p className="mt-0.5 text-xs text-slate-500">{p.unit}</p>}
        <div className="mt-auto flex items-end justify-between gap-2 pt-3">
          <div>
            <p data-testid={`product-price-${p.id}`} className="text-sm font-semibold tabular-nums text-slate-900">{inr(p.price)}</p>
            {p.mrp > p.price && <p className="text-[11px] tabular-nums text-slate-400 line-through">{inr(p.mrp)}</p>}
          </div>
          <Stepper qty={qty} disabled={!p.inStock} onChange={(q) => setQty(p, q, store)} testid={`product-${p.id}`} />
        </div>
      </div>
    </div>
  );
};
