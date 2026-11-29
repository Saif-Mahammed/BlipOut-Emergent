import { useEffect, useMemo, useState } from "react";
import { MapPin, Wifi, RefreshCw } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { useShop } from "@/context/ShopContext";
import { api, asList, errorMessage } from "@/lib/api";
import { toStore, toProduct } from "@/lib/normalize";
import { StoreCard, ProductCard } from "@/components/Cards";
import { Btn, EmptyState, ErrorState } from "@/components/Primitives";

const useDebounced = (v, ms = 300) => {
  const [d, setD] = useState(v);
  useEffect(() => { const t = setTimeout(() => setD(v), ms); return () => clearTimeout(t); }, [v, ms]);
  return d;
};

const useFetch = (fn, deps, enabled = true) => {
  const [state, setState] = useState({ loading: enabled, error: null, data: null });
  const [tick, setTick] = useState(0);
  useEffect(() => {
    if (!enabled) { setState({ loading: false, error: null, data: null }); return; }
    let live = true;
    setState((s) => ({ ...s, loading: true, error: null }));
    fn().then((data) => live && setState({ loading: false, error: null, data }))
      .catch((e) => live && setState({ loading: false, error: errorMessage(e), data: null }));
    return () => { live = false; };
  }, [...deps, tick, enabled]); // eslint-disable-line react-hooks/exhaustive-deps
  return { ...state, retry: () => setTick((t) => t + 1) };
};

const Pill = ({ active, onClick, children, testid }) => (
  <button data-testid={testid} onClick={onClick}
    className={`h-9 shrink-0 rounded-full px-4 text-sm font-medium transition-colors ${active ? "bg-slate-900 text-white" : "border border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-slate-900"}`}>
    {children}
  </button>
);

const Section = ({ title, meta, children }) => (
  <section className="mt-10">
    <div className="mb-4 flex items-baseline justify-between">
      <h2 className="text-base font-semibold tracking-tight text-slate-900 md:text-lg">{title}</h2>
      {meta && <span className="text-xs text-slate-500">{meta}</span>}
    </div>
    {children}
  </section>
);

export default function Home() {
  const { location, setLocationOpen, search } = useShop();
  const q = useDebounced(search.trim());
  const [storeId, setStoreId] = useState(null);
  const [category, setCategory] = useState("all");
  const hasLoc = location?.lat != null;

  const stores = useFetch(() => api.stores({ lat: location.lat, lng: location.lng }).then((d) => asList(d, "stores").map(toStore)), [location?.lat, location?.lng], hasLoc);
  const products = useFetch(() => api.products({ storeId: storeId || undefined, q: q || undefined }).then((d) => asList(d, "products").map(toProduct)), [storeId, q], hasLoc && stores.data?.length > 0);

  const storeMap = useMemo(() => Object.fromEntries((stores.data || []).map((s) => [s.id, s])), [stores.data]);
  const nearby = useMemo(() => (products.data || []).filter((p) => storeId || !p.storeId || !stores.data || storeMap[p.storeId]), [products.data, storeId, stores.data, storeMap]);
  const categories = useMemo(() => [...new Set(nearby.map((p) => p.category).filter(Boolean))], [nearby]);
  const visible = category === "all" ? nearby : nearby.filter((p) => p.category === category);

  useEffect(() => { setCategory("all"); }, [storeId, q]);

  return (
    <div className="mx-auto max-w-7xl px-4 pb-28 pt-8 sm:px-6 lg:px-8 lg:pb-16">
      <div className="max-w-2xl">
        <h1 className="text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl lg:text-5xl">Discover local stores around you.</h1>
        <p className="mt-3 text-sm text-slate-500 sm:text-base">Browse nearby neighborhood shops, check live availability, and get instant directions—or order for pickup and delivery.</p>
      </div>

      {!hasLoc ? (
        <div data-testid="location-required" className="mt-10 flex flex-col items-start gap-4 rounded-2xl border border-slate-200 bg-white p-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-slate-100"><MapPin className="h-5 w-5 text-slate-900" /></span>
            <div>
              <p className="font-semibold text-slate-900">Where should we deliver?</p>
              <p className="text-sm text-slate-500">Set your location to see stores near you.</p>
            </div>
          </div>
          <Btn data-testid="set-location-cta" onClick={() => setLocationOpen(true)}>Set location</Btn>
        </div>
      ) : (
        <>
          <Section title="Stores near you" meta={stores.data && `${stores.data.length} within 10 km`}>
            {stores.loading ? (
              <div className="flex gap-4 overflow-hidden">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-[300px] w-72 shrink-0 rounded-2xl bg-slate-200/70 sm:w-80" />)}</div>
            ) : stores.error || !stores.data?.length ? (
              <div data-testid="stores-offline" className="flex flex-col items-center rounded-2xl border border-slate-200 bg-white px-6 py-12 text-center">
                <span className="relative grid h-10 w-10 place-items-center rounded-full bg-slate-100"><Wifi className="h-5 w-5 text-slate-500" /></span>
                <p className="mt-4 text-sm font-semibold text-slate-900">Connecting to BlipOut stores...</p>
                <p className="mt-1 max-w-sm text-sm text-slate-500">{stores.error ? "We couldn't reach nearby stores right now." : "No stores are listed around this location yet."}</p>
                <Btn data-testid="stores-retry-btn" onClick={stores.retry} className="mt-5 h-10"><RefreshCw className="h-4 w-4" />Retry</Btn>
              </div>
            ) : (
              <div data-testid="store-list" className="no-scrollbar -mx-4 flex gap-4 overflow-x-auto px-4 pb-1 sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
                {stores.data.map((s) => <StoreCard key={s.id} s={s} active={storeId === s.id} onBrowse={() => setStoreId(storeId === s.id ? null : s.id)} />)}
              </div>
            )}
          </Section>

          {stores.data?.length > 0 && (
          <Section title={storeId ? storeMap[storeId]?.name || "Products" : q ? `Results for “${q}”` : "Products"} meta={products.data && `${visible.length} items`}>
            {categories.length > 0 && (
              <div data-testid="category-pills" className="no-scrollbar -mx-4 mb-5 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:px-0">
                <Pill testid="category-all" active={category === "all"} onClick={() => setCategory("all")}>All</Pill>
                {categories.map((c) => <Pill key={c} testid={`category-${String(c).toLowerCase().replace(/\s+/g, "-")}`} active={category === c} onClick={() => setCategory(c)}>{c}</Pill>)}
              </div>
            )}
            {products.loading ? (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-5">{Array.from({ length: 10 }).map((_, i) => <Skeleton key={i} className="aspect-[3/4] rounded-2xl bg-slate-200/70" />)}</div>
            ) : products.error ? (
              <ErrorState testid="products-error" message={products.error} onRetry={products.retry} />
            ) : !visible.length ? (
              <EmptyState testid="products-empty" title="No products found" text={q ? "Try a different search." : "This store hasn't listed products yet."} />
            ) : (
              <div data-testid="product-grid" className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-5">
                {visible.map((p) => <ProductCard key={p.id} p={p} store={storeMap[p.storeId]} />)}
              </div>
            )}
          </Section>
          )}
        </>
      )}
    </div>
  );
}
