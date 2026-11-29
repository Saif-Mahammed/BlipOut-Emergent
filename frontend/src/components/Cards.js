import { Star, Clock, Navigation, Store as StoreIcon } from "lucide-react";
import { Img, Badge, Stepper } from "@/components/Primitives";
import { inr } from "@/lib/normalize";
import { useShop } from "@/context/ShopContext";

export const FulfillmentBadge = ({ deliveryEnabled, testid }) => (
  <Badge tone="slate" testid={testid}>{deliveryEnabled ? "Delivery & Pickup" : "Store Pickup Only"}</Badge>
);

export const directionsUrl = (lat, lng) => `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;

export const StoreCard = ({ s, active, onBrowse }) => {
  const hasCoords = s.lat != null && s.lng != null;
  return (
    <div data-testid={`store-card-${s.id}`}
      className={`flex w-72 shrink-0 flex-col overflow-hidden rounded-2xl border bg-white transition-[border-color,box-shadow] sm:w-80 ${active ? "border-slate-900 shadow-[0_0_0_1px_#0F172A]" : "border-slate-200 hover:shadow-sm"}`}>
      <Img src={s.image} name={s.name} className="aspect-[16/9] w-full" />
      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-start justify-between gap-2">
          <p className="truncate font-semibold tracking-tight text-slate-900">{s.name}</p>
          <Badge tone={s.isOpen ? "emerald" : "rose"} testid={`store-open-${s.id}`}>{s.isOpen ? "Open" : "Closed"}</Badge>
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
          {s.distance != null && <span data-testid={`store-distance-${s.id}`} className="font-medium text-slate-700">{s.distance.toFixed(1)} km away</span>}
          {s.eta != null && <span className="flex items-center gap-1"><Clock className="h-3.5 w-3.5" />{s.eta} min</span>}
          {s.rating != null && <span className="flex items-center gap-1"><Star className="h-3.5 w-3.5 fill-slate-900 text-slate-900" />{s.rating.toFixed(1)}</span>}
        </div>
        <div className="mt-3"><FulfillmentBadge deliveryEnabled={s.deliveryEnabled} testid={`store-fulfillment-${s.id}`} /></div>
        <div className="mt-4 grid grid-cols-2 gap-2 pt-1">
          {hasCoords ? (
            <a data-testid={`store-directions-${s.id}`} href={directionsUrl(s.lat, s.lng)} target="_blank" rel="noreferrer"
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-slate-900 text-sm font-semibold text-white hover:bg-slate-800 transition-colors">
              <Navigation className="h-4 w-4" />Get Directions
            </a>
          ) : (
            <span data-testid={`store-directions-${s.id}`} aria-disabled className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-slate-900/40 text-sm font-semibold text-white">
              <Navigation className="h-4 w-4" />Get Directions
            </span>
          )}
          <button data-testid={`store-browse-${s.id}`} onClick={onBrowse}
            className={`inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border text-sm font-semibold transition-colors ${active ? "border-slate-900 bg-slate-100 text-slate-900" : "border-slate-200 bg-slate-100 text-slate-900 hover:bg-slate-200"}`}>
            <StoreIcon className="h-4 w-4" />{active ? "Browsing" : "Browse Store"}
          </button>
        </div>
      </div>
    </div>
  );
};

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
