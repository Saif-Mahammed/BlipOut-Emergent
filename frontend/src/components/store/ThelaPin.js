import { useState } from "react";
import { toast } from "sonner";
import { LocateFixed, MapPin } from "lucide-react";
import { api, errorMessage } from "@/lib/api";
import { directionsUrl } from "@/components/Cards";
import { when } from "@/components/Dash";

export default function ThelaPin({ storeId, store, onPinned }) {
  const [busy, setBusy] = useState(false);
  const pin = () => {
    if (!navigator.geolocation) return toast.error("Location isn't available on this device");
    setBusy(true);
    navigator.geolocation.getCurrentPosition(
      async ({ coords }) => {
        const lat = coords.latitude, lng = coords.longitude;
        try {
          const at = new Date().toISOString();
          await api.updateStore(storeId, { lat, lng, location_updated_at: at, route_point: { lat, lng, at } });
          onPinned(lat, lng);
          toast.success("Live spot updated");
        } catch (e) { toast.error(errorMessage(e)); }
        setBusy(false);
      },
      () => { setBusy(false); toast.error("Please allow location access"); },
      { enableHighAccuracy: true, timeout: 12000 }
    );
  };
  const has = store.lat != null && store.lng != null;
  return (
    <div data-testid="thela-pin-card" className="relative mt-6 overflow-hidden rounded-2xl bg-slate-900 p-5 text-white shadow-card-hover sm:p-6">
      <div className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full border border-white/10" />
      <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-indigo-300">Thela · Live Spot</p>
          <p className="mt-1.5 flex items-center gap-1.5 text-sm text-slate-300">
            <MapPin className="h-4 w-4" />
            {has ? <>{store.route?.length > 1 ? `${store.route.length} stops today · ` : ""}Pinned{store.locationUpdatedAt ? ` ${when(store.locationUpdatedAt)}` : ""} · <a href={directionsUrl(store.lat, store.lng)} target="_blank" rel="noreferrer" className="underline underline-offset-2 hover:text-white">view on map</a></> : "Not pinned yet — buyers can't find you"}
          </p>
        </div>
        <button data-testid="thela-pin-btn" onClick={pin} disabled={busy}
          className="inline-flex h-14 items-center justify-center gap-2 rounded-xl bg-indigo-400 px-6 text-base font-semibold text-slate-900 hover:bg-indigo-300 active:scale-[0.98] disabled:opacity-70 transition-[background-color,transform]">
          <LocateFixed className={`h-5 w-5 ${busy ? "animate-spin" : ""}`} />{busy ? "Pinning…" : "Pin My Current GPS Location"}
        </button>
      </div>
    </div>
  );
}
