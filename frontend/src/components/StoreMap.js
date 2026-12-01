import { useEffect, useRef, useState } from "react";
import { MapPin, Radio, Store, Navigation } from "lucide-react";
import { loadMaps, MAPS_KEY } from "@/lib/maps";
import { directionsUrl, VendorBadge, OpenBadge, FavButton } from "@/components/Cards";
import { SpecialsStrip } from "@/components/Specials";

const GoogleMap = ({ center, stores, onPick }) => {
  const el = useRef(null);
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    const mapObjects = [];
    loadMaps().then((g) => {
      if (!active || !el.current) return;
      const map = new g.maps.Map(el.current, { center, zoom: 13, disableDefaultUI: true, zoomControl: true, clickableIcons: false,
        styles: [{ stylers: [{ saturation: -60 }] }, { featureType: "poi", stylers: [{ visibility: "off" }] }] });
      mapObjects.push(new g.maps.Circle({ map, center, radius: 10000, strokeColor: "#1C1915", strokeOpacity: 0.3, strokeWeight: 1, fillColor: "#F09A2A", fillOpacity: 0.05 }));
      mapObjects.push(new g.maps.Marker({ map, position: center, icon: { path: g.maps.SymbolPath.CIRCLE, scale: 7, fillColor: "#1C1915", fillOpacity: 1, strokeColor: "#fff", strokeWeight: 3 } }));
      stores.filter((s) => s.lat != null && s.lng != null).forEach((s) => {
        const m = new g.maps.Marker({ map, position: { lat: s.lat, lng: s.lng }, title: s.name,
          icon: { path: g.maps.SymbolPath.CIRCLE, scale: 11, fillColor: s.vendorType === "thela" ? "#F09A2A" : "#1C1915", fillOpacity: 1, strokeColor: "#fff", strokeWeight: 3 } });
        m.addListener("click", () => onPick(s));
        mapObjects.push(m);
        if (s.route?.length > 1) mapObjects.push(new g.maps.Polyline({ map, path: [...s.route, { lat: s.lat, lng: s.lng }], strokeColor: "#F09A2A", strokeOpacity: 0.85, strokeWeight: 3, icons: [{ icon: { path: "M 0,-1 0,1", strokeOpacity: 1, scale: 3 }, offset: "0", repeat: "12px" }] }));
      });
      setError("");
    }).catch((cause) => { if (active) setError(cause.message || "Google Maps could not load."); });
    return () => { active = false; mapObjects.forEach((object) => object.setMap(null)); };
  }, [center, stores, onPick]);
  return <><div ref={el} className="h-full w-full" />{error && <div role="alert" className="absolute inset-x-3 top-3 rounded-xl border border-rose-200 bg-white/95 px-3 py-2 text-xs leading-5 text-rose-700 shadow-card">{error}</div>}</>;
};

const Radar = ({ center, stores, onPick, picked }) => {
  const cos = Math.cos((center.lat * Math.PI) / 180);
  const pos = (s) => ({
    left: `${50 + Math.max(-46, Math.min(46, (((s.lng - center.lng) * 111.32 * cos) / 10) * 46))}%`,
    top: `${50 - Math.max(-46, Math.min(46, (((s.lat - center.lat) * 110.57) / 10) * 46))}%`,
  });
  return (
    <div className="relative h-full w-full overflow-hidden bg-[#FBF8F3]">
      <svg className="absolute inset-0 h-full w-full opacity-70" aria-hidden><defs><pattern id="radar-grid" width="48" height="48" patternUnits="userSpaceOnUse"><path d="M48 0H0V48" fill="none" stroke="#E7E0D5" /></pattern></defs><rect width="100%" height="100%" fill="url(#radar-grid)" /></svg>
      <svg className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden>
        {stores.filter((s) => s.route?.length > 1).map((s) => {
          const pts = [...s.route, s].map((p) => pos(p)).map((p) => `${p.left.replace("%", "")},${p.top.replace("%", "")}`).join(" ");
          return <svg key={s.id} viewBox="0 0 100 100" preserveAspectRatio="none" className="h-full w-full overflow-visible"><polyline data-testid={`route-${s.id}`} points={pts} fill="none" stroke="#F09A2A" strokeWidth="2.5" strokeDasharray="6 5" strokeLinecap="round" vectorEffect="non-scaling-stroke" className="route-dash" /></svg>;
        })}
      </svg>
      {stores.flatMap((s) => (s.route || []).map((p, i) => <span key={`${s.id}-${i}`} style={pos(p)} className="absolute h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-indigo-400 ring-2 ring-white" />))}
      {[92, 62, 32].map((d) => <div key={d} className="absolute left-1/2 top-1/2 aspect-square -translate-x-1/2 -translate-y-1/2 rounded-full border border-dashed border-slate-300" style={{ height: `${d}%` }} />)}
      <span className="absolute left-1/2 top-1/2 grid h-10 w-10 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-slate-900 text-white ring-[6px] ring-white shadow-card-hover"><MapPin className="h-4 w-4" /></span>
      {stores.filter((s) => s.lat != null).map((s) => (
        <button key={s.id} data-testid={`map-pin-${s.id}`} onClick={() => onPick(s)} style={pos(s)}
          className={`absolute -translate-x-1/2 -translate-y-1/2 transition-transform hover:scale-110 ${picked?.id === s.id ? "z-10 scale-110" : ""}`} aria-label={s.name}>
          <span className={`relative grid h-9 w-9 place-items-center rounded-full ring-4 ring-white shadow-card ${s.vendorType === "thela" ? "bg-indigo-400 text-slate-900" : "bg-slate-900 text-white"}`}>
            {s.vendorType === "thela" && <span className="live-ping absolute inset-0 rounded-full bg-indigo-400/50" />}
            {s.vendorType === "thela" ? <Radio className="relative h-4 w-4" /> : <Store className="h-4 w-4" />}
          </span>
        </button>
      ))}
      <span className="absolute bottom-3 left-3 rounded-full bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 shadow-card">10 km radius</span>
    </div>
  );
};

export default function StoreMap({ center, stores, onBrowse }) {
  const [picked, setPicked] = useState(null);
  const pinned = stores.filter((s) => s.lat != null).length;
  return (
    <div data-testid="store-map" className="relative overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-card">
      <div className="h-[420px] sm:h-[480px]">
        {MAPS_KEY ? <GoogleMap center={center} stores={stores} onPick={setPicked} /> : <><Radar center={center} stores={stores} onPick={setPicked} picked={picked} /><p role="alert" className="absolute inset-x-3 top-3 rounded-xl border border-amber-200 bg-white/95 px-3 py-2 text-xs leading-5 text-amber-800 shadow-card">Google Maps is not configured for this build. Add REACT_APP_GOOGLE_MAPS_KEY to the frontend build environment.</p></>}
      </div>
      {!pinned && <p className="absolute inset-x-0 top-4 mx-auto w-fit rounded-full bg-white px-3 py-1.5 text-xs font-medium text-slate-600 shadow-card">No pinned locations yet</p>}
      {picked && (
        <div data-testid="map-card" className="absolute inset-x-3 bottom-3 flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 bg-white/95 p-3.5 shadow-card-hover backdrop-blur animate-in fade-in slide-in-from-bottom-2 duration-300 sm:left-auto sm:w-96">
          {picked.image && <img src={picked.image} alt="" className="h-14 w-14 shrink-0 rounded-xl object-cover" />}
          <div className="min-w-0 flex-1">
            <p className="truncate font-semibold text-slate-900">{picked.name}</p>
            <div className="mt-1.5 flex flex-wrap gap-1.5"><VendorBadge type={picked.vendorType} /><OpenBadge open={picked.isOpen} /></div>
          </div>
          <FavButton id={picked.id} className="ring-1 ring-slate-200" />
          {picked.route?.length > 1 && <p data-testid="map-card-route" className="w-full text-xs font-medium text-indigo-700">On the move · {picked.route.length} stops today{picked.locationUpdatedAt ? ` · here since ${new Date(picked.locationUpdatedAt).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" })}` : ""}</p>}
          <div className="w-full empty:hidden"><SpecialsStrip s={picked} max={4} testid="map-card-specials" /></div>
          <div className="flex gap-2">
            <a data-testid="map-directions" href={directionsUrl(picked.lat, picked.lng)} target="_blank" rel="noreferrer" className="grid h-10 w-10 place-items-center rounded-xl bg-slate-900 text-white hover:bg-slate-800" aria-label="Get directions"><Navigation className="h-4 w-4" /></a>
            <button data-testid="map-browse" onClick={() => onBrowse(picked.id)} className="h-10 rounded-xl border border-slate-200 bg-slate-100 px-3 text-sm font-semibold text-slate-900 hover:bg-slate-200">Browse</button>
          </div>
        </div>
      )}
    </div>
  );
}
