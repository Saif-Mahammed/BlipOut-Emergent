import { Star, Clock, Navigation, Store as StoreIcon, Bike, Heart, MapPin, Radio } from "lucide-react";
import { Img, Badge, Stepper, LiveDot } from "@/components/Primitives";
import { inr } from "@/lib/normalize";
import { useShop } from "@/context/ShopContext";
import { SpecialsStrip } from "@/components/Specials";
import { useEffect, useState } from "react";
import StoreReviews, { RatingChip } from "@/components/StoreReviews";
import { api, errorMessage } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { toast } from "sonner";

export const FavButton = ({ id, className = "" }) => {
  const { favs, toggleFav } = useShop();
  const on = favs.includes(id);
  return (
    <button data-testid={`fav-btn-${id}`} aria-label={on ? "Remove favourite" : "Save favourite"} aria-pressed={on} onClick={(e) => { e.stopPropagation(); toggleFav(id); }}
      className={`grid h-9 w-9 place-items-center rounded-full bg-white/90 shadow-card backdrop-blur transition-transform hover:scale-110 active:scale-90 ${className}`}>
      <Heart className={`h-4 w-4 transition-colors ${on ? "fill-rose-500 text-rose-500" : "text-slate-700"}`} />
    </button>
  );
};

export const FulfillmentBadge = ({ deliveryEnabled, testid }) => (
  <Badge tone={deliveryEnabled ? "slate" : "amber"} testid={testid}>
    {deliveryEnabled ? <Bike className="h-3 w-3" /> : <StoreIcon className="h-3 w-3" />}
    {deliveryEnabled ? "Store delivery · Pickup" : "Store pickup only"}
  </Badge>
);

export const VendorBadge = ({ type, testid }) =>
  type === "thela" ? (
    <span data-testid={testid} className="inline-flex items-center gap-1.5 rounded-full bg-slate-900 px-2 py-0.5 text-[11px] font-semibold text-indigo-300"><LiveDot color="bg-indigo-400" />Street Cart · Live Location</span>
  ) : (
    <span data-testid={testid} className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700 ring-1 ring-inset ring-slate-200"><StoreIcon className="h-3 w-3" />Shop</span>
  );

export const OpenBadge = ({ open, testid }) => (
  <span data-testid={testid} className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ring-inset ${open ? "bg-emerald-50 text-emerald-700 ring-emerald-600/20" : "bg-rose-50 text-rose-700 ring-rose-600/20"}`}>
    {open ? <LiveDot /> : <span className="h-1.5 w-1.5 rounded-full bg-rose-500" />}
    {open ? "Open Now" : "Closed"}
  </span>
);

const COVERS = [
  "from-slate-900 via-slate-700 to-indigo-700",
  "from-slate-800 via-slate-700 to-emerald-600",
  "from-indigo-950 via-slate-800 to-slate-600",
  "from-emerald-900 via-slate-800 to-slate-700",
  "from-slate-700 via-indigo-800 to-slate-900",
  "from-slate-900 via-emerald-800 to-indigo-900",
];
const hash = (s = "") => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
const initials = (n = "") => n.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase() || "B";

const StoreCover = ({ s }) => {
  const h = hash(s.id || s.name);
  return (
    <div className={`relative aspect-[16/9] w-full overflow-hidden bg-gradient-to-br ${COVERS[h % COVERS.length]}`}>
      <div className="absolute -right-8 -top-12 h-40 w-40 rounded-full border border-white/10" style={{ transform: `translateX(${-(h % 40)}px)` }} />
      <div className="absolute -bottom-20 left-6 h-44 w-44 rounded-full border border-white/10" style={{ transform: `translateX(${h % 60}px)` }} />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_10%,rgba(255,255,255,.14),transparent_55%)]" />
      <svg className="absolute inset-0 h-full w-full opacity-[0.07]" aria-hidden><defs><pattern id={`g-${h}`} width="22" height="22" patternUnits="userSpaceOnUse"><path d="M22 0H0V22" fill="none" stroke="white" /></pattern></defs><rect width="100%" height="100%" fill={`url(#g-${h})`} /></svg>
    </div>
  );
};

export const directionsUrl = (lat, lng) => `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;

export const StoreCard = ({ s, active, onBrowse }) => {
  const hasCoords = s.lat != null && s.lng != null;
  const [reviews, setReviews] = useState(false);
  const [asking, setAsking] = useState(false);
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [askingBusy, setAskingBusy] = useState(false);
  const [following, setFollowing] = useState(false);
  const [thelaBusy, setThelaBusy] = useState(false);
  const { isAuthed } = useAuth();
  const { location } = useShop();
  const askStore = async () => {
    if (!isAuthed) { toast.error("Sign in to ask this store a question."); return; }
    setAskingBusy(true);
    try {
      const result = await api.createStoreInquiry(s.id, { question, latitude: location?.lat ?? location?.latitude, longitude: location?.lon ?? location?.lng ?? location?.longitude });
      setAnswer(result.ai_reply || "Your question was sent to the store.");
      setQuestion("");
    } catch (error) { toast.error(errorMessage(error)); }
    finally { setAskingBusy(false); }
  };
  const toggleThelaFollow = async () => {
    if (!isAuthed) { toast.error("Sign in to follow a street cart."); return; }
    const userId = s.thelaUserId || s.id;
    setThelaBusy(true);
    try {
      if (following) await api.unfollowThela(userId);
      else await api.followThela(userId);
      setFollowing(!following);
      toast.success(following ? "Street cart unfollowed" : "Street cart followed");
    } catch (error) { toast.error(errorMessage(error)); }
    finally { setThelaBusy(false); }
  };
  const requestThelaStop = () => {
    if (!isAuthed) { toast.error("Sign in to request a nearby street cart stop."); return; }
    if (!navigator.geolocation) { toast.error("Location isn't available on this device"); return; }
    setThelaBusy(true);
    navigator.geolocation.getCurrentPosition(async ({ coords }) => {
      try {
        await api.requestThelaStop(s.thelaUserId || s.id, { latitude: coords.latitude, longitude: coords.longitude });
        toast.success("Stop request sent to the street cart");
      } catch (error) { toast.error(errorMessage(error)); }
      finally { setThelaBusy(false); }
    }, () => {
      setThelaBusy(false);
      toast.error("Allow location access to request a stop nearby.");
    }, { enableHighAccuracy: true, timeout: 15000, maximumAge: 30000 });
  };
  return (
    <div data-testid={`store-card-${s.id}`}
      className={`group flex w-72 shrink-0 flex-col overflow-hidden rounded-2xl border bg-white shadow-card transition-[border-color,box-shadow,transform] duration-300 hover:-translate-y-0.5 hover:shadow-card-hover sm:w-80 ${active ? "border-slate-900" : "border-slate-200"}`}>
      <div className="relative">
        <Img src={s.image} name={s.name} className="aspect-[16/9] w-full" fallback={<StoreCover s={s} />} />
        <span className="notranslate absolute -bottom-6 left-4 grid h-12 w-12 place-items-center rounded-xl border-[3px] border-white bg-slate-900 text-sm font-bold tracking-tight text-white shadow-card">{initials(s.name)}</span>
        <span className="absolute right-3 top-3"><OpenBadge open={s.isOpen} testid={`store-open-${s.id}`} /></span>
        <FavButton id={s.id} className="absolute left-3 top-3" />
      </div>
      <div className="flex flex-1 flex-col p-4 pt-8">
        <p className="truncate text-[15px] font-semibold tracking-tight text-slate-900">{s.name}</p>
        <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
          {s.distance != null && <span data-testid={`store-distance-${s.id}`} className="font-medium text-slate-700">{s.distance.toFixed(1)} km away</span>}
          {s.eta != null && <span className="flex items-center gap-1"><Clock className="h-3.5 w-3.5" />{s.eta} min</span>}
          <RatingChip s={s} onClick={() => setReviews(true)} />
          {s.vendorType === "thela" && s.route.length > 1 && <span data-testid={`store-route-${s.id}`} className="font-medium text-indigo-700">{s.route.length} stops today</span>}
        </div>
        <div className="mt-3 flex flex-wrap gap-1.5">
          <VendorBadge type={s.vendorType} testid={`store-vendor-${s.id}`} />
          <FulfillmentBadge deliveryEnabled={s.deliveryEnabled} testid={`store-fulfillment-${s.id}`} />
          {s.isSponsored && <span data-testid={`store-sponsored-${s.id}`} className="inline-flex items-center rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700 ring-1 ring-inset ring-indigo-600/15">Sponsored</span>}
        </div>
        <div className="mt-2">
          <button type="button" onClick={() => setAsking((value) => !value)} className="text-xs font-semibold text-indigo-700 hover:underline">{asking ? "Close store question" : "Ask the store"}</button>
          {asking && <div className="mt-2 space-y-2">
            <textarea value={question} onChange={(event) => setQuestion(event.target.value)} maxLength={1000} rows={2} placeholder="Ask about stock, hours, or store details" className="w-full rounded-lg border border-slate-200 bg-white p-2 text-xs outline-none focus:border-slate-400" />
            <button type="button" disabled={askingBusy || question.trim().length < 3} onClick={askStore} className="h-8 rounded-lg bg-slate-900 px-3 text-xs font-semibold text-white disabled:opacity-50">{askingBusy ? "Sending…" : "Send question"}</button>
            {answer && <p className="rounded-lg bg-indigo-50 p-2 text-xs text-slate-700">{answer}</p>}
          </div>}
        </div>
        {s.vendorType === "thela" && <div className="mt-2 grid grid-cols-2 gap-2">
          <button type="button" data-testid={`thela-follow-${s.id}`} disabled={thelaBusy} onClick={toggleThelaFollow} className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2 text-xs font-semibold text-slate-700 disabled:opacity-50">
            <Radio className="h-3.5 w-3.5" />{following ? "Following" : "Follow cart"}
          </button>
          <button type="button" data-testid={`thela-stop-${s.id}`} disabled={thelaBusy} onClick={requestThelaStop} className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-indigo-50 px-2 text-xs font-semibold text-indigo-700 disabled:opacity-50">
            <MapPin className="h-3.5 w-3.5" />Request a stop
          </button>
        </div>}
        <SpecialsStrip s={s} testid={`store-specials-${s.id}`} />
        <div className="mt-auto grid pt-4 grid-cols-2 gap-2">
          {hasCoords ? (
            <a data-testid={`store-directions-${s.id}`} href={directionsUrl(s.lat, s.lng)} target="_blank" rel="noreferrer"
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-slate-900 text-sm font-semibold text-white hover:bg-slate-800 active:scale-[0.98] transition-[background-color,transform]">
              <Navigation className="h-4 w-4" />Get Directions
            </a>
          ) : (
            <span data-testid={`store-directions-${s.id}`} aria-disabled className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-slate-900/40 text-sm font-semibold text-white">
              <Navigation className="h-4 w-4" />Get Directions
            </span>
          )}
          <button data-testid={`store-browse-${s.id}`} onClick={onBrowse}
            className={`inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border text-sm font-semibold active:scale-[0.98] transition-[background-color,transform] ${active ? "border-slate-900 bg-slate-900/5 text-slate-900" : "border-slate-200 bg-slate-100 text-slate-900 hover:bg-slate-200"}`}>
            <StoreIcon className="h-4 w-4" />{active ? "Browsing" : "Browse Store"}
          </button>
        </div>
      </div>
      {reviews && <StoreReviews store={s} open={reviews} onOpenChange={setReviews} />}
    </div>
  );
};

export const ProductCard = ({ p, store }) => {
  const { cart, setQty } = useShop();
  const qty = cart[p.id]?.qty || 0;
  const stockQty = Math.max(0, Math.floor(Number(p.stockQty) || 0));
  useEffect(() => {
    if (qty > stockQty) setQty(p, stockQty, store);
  }, [p, qty, setQty, stockQty, store]);
  return (
    <div data-testid={`product-card-${p.id}`} className="group flex flex-col rounded-2xl border border-slate-200 bg-white p-2.5 shadow-card transition-[box-shadow,transform] duration-300 hover:-translate-y-0.5 hover:shadow-card-hover">
      <Img src={p.image} name={p.name} className="aspect-square w-full rounded-xl" />
      <div className="flex flex-1 flex-col px-1 pt-3">
        <p className="line-clamp-2 min-h-[2.5rem] text-sm font-medium leading-5 text-slate-900">{p.name}</p>
        {p.unit && <p className="mt-0.5 text-xs text-slate-500">{p.unit}</p>}
        <p data-testid={`product-stock-${p.id}`} className={`mt-1 text-xs ${stockQty > 0 ? "text-slate-500" : "font-medium text-rose-700"}`}>
          {stockQty > 0 ? `${stockQty} available` : "Out of stock"}
        </p>
        <div className="mt-auto flex items-end justify-between gap-2 pt-3">
          <div>
            <p data-testid={`product-price-${p.id}`} className="text-sm font-semibold tabular-nums text-slate-900">{inr(p.price)}</p>
            {p.mrp > p.price && <p className="text-[11px] tabular-nums text-slate-400 line-through">{inr(p.mrp)}</p>}
          </div>
          <Stepper qty={Math.min(qty, stockQty)} maxQty={stockQty} disabled={!p.inStock || stockQty < 1} onChange={(q) => setQty(p, q, store)} testid={`product-${p.id}`} />
        </div>
      </div>
    </div>
  );
};
