import { useEffect, useRef, useState } from "react";
import { LocateFixed, MapPin } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { useShop } from "@/context/ShopContext";
import { loadMaps, staticMap, MAPS_KEY } from "@/lib/maps";
import { Btn } from "@/components/Primitives";

const RadiusPreview = ({ lat, lng }) => {
  const src = staticMap(lat, lng, { zoom: 11 });
  return (
    <div data-testid="radius-preview" className="relative aspect-[2/1] overflow-hidden rounded-2xl border border-slate-200 bg-slate-100">
      {src && <img src={src} alt="Delivery radius" className="h-full w-full object-cover" />}
      <div className="absolute left-1/2 top-1/2 h-[78%] aspect-square -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-dashed border-slate-900/50 bg-slate-900/5" />
      <span className="absolute bottom-2 left-2 rounded-full bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 shadow-sm">10 km delivery radius</span>
    </div>
  );
};

export default function LocationPicker() {
  const { location, setLocation, locationOpen, setLocationOpen } = useShop();
  const [draft, setDraft] = useState(location);
  const [locating, setLocating] = useState(false);
  const inputRef = useRef(null);

  useEffect(() => { if (locationOpen) setDraft(location); }, [locationOpen, location]);

  useEffect(() => {
    if (!locationOpen || !MAPS_KEY) return;
    let ac;
    const t = setTimeout(() => {
      loadMaps().then((g) => {
        if (!inputRef.current) return;
        ac = new g.maps.places.Autocomplete(inputRef.current, { componentRestrictions: { country: "in" }, fields: ["formatted_address", "geometry", "name"] });
        ac.addListener("place_changed", () => {
          const p = ac.getPlace();
          if (!p.geometry) return;
          setDraft({ label: p.name && !p.formatted_address?.startsWith(p.name) ? `${p.name}, ${p.formatted_address}` : p.formatted_address, lat: p.geometry.location.lat(), lng: p.geometry.location.lng() });
        });
      }).catch(() => toast.error("Couldn't load Google Maps"));
    }, 50);
    return () => { clearTimeout(t); if (ac) window.google?.maps.event.clearInstanceListeners(ac); };
  }, [locationOpen]);

  const useCurrent = () => {
    if (!navigator.geolocation) return toast.error("Location isn't available on this device");
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      async ({ coords }) => {
        let label = "Current location";
        try {
          const g = await loadMaps();
          const { results } = await new g.maps.Geocoder().geocode({ location: { lat: coords.latitude, lng: coords.longitude } });
          label = results?.[0]?.formatted_address || label;
        } catch { /* label stays generic without Maps */ }
        setDraft({ label, lat: coords.latitude, lng: coords.longitude });
        setLocating(false);
      },
      () => { setLocating(false); toast.error("Please allow location access"); },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const save = () => { setLocation(draft); setLocationOpen(false); toast.success("Delivery location updated"); };

  return (
    <Dialog open={locationOpen} onOpenChange={setLocationOpen}>
      <DialogContent data-testid="location-dialog" className="rounded-2xl border-slate-200 sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="text-xl font-semibold tracking-tight text-slate-900">Delivery location</DialogTitle>
          <DialogDescription className="text-slate-500">We show stores that deliver within 10 km of this address.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <label className="flex h-11 items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 focus-within:border-slate-400 focus-within:bg-white transition-colors">
            <MapPin className="h-4 w-4 text-slate-400" />
            <input ref={inputRef} data-testid="location-search-input" defaultValue={location?.label || ""}
              placeholder={MAPS_KEY ? "Search area, street or landmark" : "Address search needs Google Maps"} disabled={!MAPS_KEY}
              className="w-full bg-transparent text-sm text-slate-900 outline-none placeholder:text-slate-400 disabled:cursor-not-allowed" />
          </label>
          <button data-testid="use-current-location-btn" onClick={useCurrent} disabled={locating}
            className="flex w-full items-center gap-2 rounded-xl px-1 text-sm font-medium text-slate-900 hover:underline disabled:opacity-50">
            <LocateFixed className="h-4 w-4" /> {locating ? "Locating…" : "Use my current location"}
          </button>
          {draft?.lat != null && (
            <>
              <RadiusPreview lat={draft.lat} lng={draft.lng} />
              <p data-testid="location-draft-label" className="text-sm text-slate-600">{draft.label}</p>
            </>
          )}
          <Btn data-testid="location-save-btn" disabled={draft?.lat == null} onClick={save} className="w-full">Confirm location</Btn>
        </div>
      </DialogContent>
    </Dialog>
  );
}
