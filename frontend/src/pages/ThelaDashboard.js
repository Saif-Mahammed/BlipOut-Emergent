import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import {
  Camera,
  CheckCircle2,
  KeyRound,
  Loader2,
  LogOut,
  MapPin,
  Minus,
  Package,
  Plus,
  RadioTower,
  Settings,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { api, errorMessage } from "@/lib/api";
import ThelaPin from "@/components/store/ThelaPin";
import AccountDeletionZone from "@/components/AccountDeletionZone";
import { ErrorState } from "@/components/Primitives";

const UNITS = ["kg", "g", "piece", "dozen", "litre", "pack"];
const CATEGORIES = ["Vegetables", "Fruits", "Groceries", "Snacks", "Beverages", "Dairy", "Other"];

export default function ThelaDashboard() {
  const { user, signOut, sessionError, retrySession } = useAuth();

  const [area, setArea] = useState("");
  const [address, setAddress] = useState("");
  const [savingArea, setSavingArea] = useState(false);

  const [items, setItems] = useState([]);
  const [loadingItems, setLoadingItems] = useState(true);
  const [addingItem, setAddingItem] = useState(false);
  const [scanningPhoto, setScanningPhoto] = useState(false);
  const [newItem, setNewItem] = useState({
    name: "",
    priceRupees: "",
    stockQty: "10",
    unit: "kg",
    category: "Vegetables",
    description: "",
    imageUrl: "",
  });

  const [reservations, setReservations] = useState([]);
  const [otpInput, setOtpInput] = useState("");
  const [otpResults, setOtpResults] = useState([]);
  const [otpBusy, setOtpBusy] = useState(false);

  const loadWorkspace = useCallback(async () => {
    try {
      const [statusRes, itemsRes, resRes] = await Promise.all([
        api.thelaStatus().catch(() => null),
        api.thelaItems().catch(() => []),
        api.thelaReservations().catch(() => []),
      ]);
      if (statusRes) {
        setArea(statusRes.area || "");
        setAddress(statusRes.address || "");
      }
      setItems(Array.isArray(itemsRes) ? itemsRes : []);
      setReservations(Array.isArray(resRes) ? resRes : []);
    } finally {
      setLoadingItems(false);
    }
  }, []);

  useEffect(() => {
    loadWorkspace();
  }, [loadWorkspace]);

  const handleSaveArea = async (e) => {
    e.preventDefault();
    if (!area.trim() && !address.trim()) {
      toast.error("Enter your area or street name.");
      return;
    }
    setSavingArea(true);
    try {
      await api.updateThelaBroadcast({
        isBroadcasting: true,
        area: area.trim(),
        address: address.trim(),
      });
      toast.success("Area saved and cart is live!");
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSavingArea(false);
    }
  };

  const handlePhotoScan = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setScanningPhoto(true);
    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = typeof reader.result === "string" ? reader.result : "";
      const base64 = dataUrl.split(",")[1];
      setNewItem((p) => ({ ...p, imageUrl: dataUrl }));
      try {
        const detected = await api.analyzeProductImage(base64, file.type || "image/jpeg");
        if (detected) {
          setNewItem((p) => ({
            ...p,
            name: detected.name || p.name,
            priceRupees: detected.price ? String(detected.price) : p.priceRupees,
            category: CATEGORIES.includes(detected.category) ? detected.category : p.category,
            unit: UNITS.includes(detected.unit) ? detected.unit : p.unit,
            description: detected.description || p.description,
          }));
          toast.success("AI filled item details from photo!");
        }
      } catch (err) {
        toast.error(errorMessage(err));
      } finally {
        setScanningPhoto(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleAddItem = async (e) => {
    e.preventDefault();
    if (!newItem.name.trim()) return toast.error("Enter an item name.");
    if (!newItem.priceRupees || Number(newItem.priceRupees) <= 0) return toast.error("Enter a valid price in ₹.");
    setAddingItem(true);
    try {
      const created = await api.createThelaItem({
        name: newItem.name.trim(),
        priceRupees: Number(newItem.priceRupees),
        stockQty: Math.max(0, Number(newItem.stockQty || 0)),
        unit: newItem.unit,
        category: newItem.category,
        description: newItem.description.trim(),
        imageUrl: newItem.imageUrl || null,
      });
      setItems((prev) => [created, ...prev]);
      setNewItem({ name: "", priceRupees: "", stockQty: "10", unit: "kg", category: "Vegetables", description: "", imageUrl: "" });
      toast.success("Item added to your cart!");
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setAddingItem(false);
    }
  };

  const handleAdjustStock = async (item, delta) => {
    const nextStock = Math.max(0, Number(item.stockQty || 0) + delta);
    try {
      const updated = await api.updateThelaItem(item.id, { stockQty: nextStock });
      setItems((prev) => prev.map((x) => (x.id === item.id ? updated : x)));
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  const handleDeleteItem = async (itemId) => {
    try {
      await api.deleteThelaItem(itemId);
      setItems((prev) => prev.filter((x) => x.id !== itemId));
      toast.success("Item removed.");
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  const handleLookupOtp = async (e) => {
    e.preventDefault();
    const clean = otpInput.trim();
    if (!/^\d{4,6}$/.test(clean)) return toast.error("Enter the 4-digit customer OTP.");
    setOtpBusy(true);
    setOtpResults([]);
    try {
      const rows = await api.lookupThelaOtp(clean);
      setOtpResults(Array.isArray(rows) ? rows : []);
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setOtpBusy(false);
    }
  };

  const handleConfirmHandover = async (reservationId) => {
    setOtpBusy(true);
    try {
      await api.verifyThelaOtp(otpInput.trim(), reservationId);
      toast.success("Reservation verified & handed over!");
      setOtpResults([]);
      setOtpInput("");
      const latest = await api.thelaReservations().catch(() => []);
      setReservations(Array.isArray(latest) ? latest : []);
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setOtpBusy(false);
    }
  };

  const activeReservations = reservations.filter((r) => r.status === "reserved");

  return (
    <div data-testid="page-thela" className="mx-auto max-w-5xl space-y-6 px-4 pb-24 pt-6 sm:px-6 sm:pt-10">
      <header className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-violet-100 bg-white px-4 py-4 shadow-card sm:px-6">
        <Link to="/thela" className="flex min-h-11 items-center gap-3 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-600">
          <span className="grid h-11 w-11 place-items-center rounded-xl bg-violet-700 text-white"><RadioTower className="h-5 w-5" aria-hidden="true" /></span>
          <span><span className="block text-xs font-semibold uppercase tracking-[0.18em] text-violet-700">BlipOut</span><span className="block text-lg font-semibold text-slate-900">Thela Workspace</span></span>
        </Link>
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="hidden text-sm font-medium text-slate-600 sm:inline">{user?.name || "Thela seller"}</span>
          <Link to="/account" className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 transition hover:border-violet-300 hover:text-violet-800">
            <Settings className="h-4 w-4" aria-hidden="true" />Settings
          </Link>
          <button type="button" onClick={() => { signOut(); window.location.assign("/"); }} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 transition hover:border-violet-300 hover:text-violet-800">
            <LogOut className="h-4 w-4" aria-hidden="true" />Sign out
          </button>
        </div>
      </header>

      <section className="overflow-hidden rounded-3xl bg-gradient-to-br from-violet-900 via-violet-800 to-indigo-800 px-5 py-7 text-white shadow-card sm:px-8 sm:py-8">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-violet-200">Street cart workspace</p>
        <h1 className="mt-2 max-w-2xl text-2xl font-bold tracking-tight sm:text-3xl">Manage your cart stock, live spot &amp; ₹5 reservations.</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-violet-100">Customers pay ₹5 to BlipOut to reserve your items and share a 4-digit OTP when you reach their doorstep.</p>
      </section>

      {/* Doorstep OTP Verification */}
      <section className="rounded-3xl border border-violet-200 bg-white p-5 shadow-card sm:p-7">
        <div className="flex items-start gap-3">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-violet-700 text-white"><KeyRound className="h-5 w-5" /></span>
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Verify Customer OTP at Doorstep</h2>
            <p className="mt-1 text-sm text-slate-600">Enter the customer&apos;s 4-digit OTP to view what they reserved and complete handover.</p>
          </div>
        </div>
        <form onSubmit={handleLookupOtp} className="mt-4 flex flex-col gap-3 sm:flex-row">
          <input
            type="text"
            inputMode="numeric"
            maxLength={6}
            value={otpInput}
            onChange={(e) => setOtpInput(e.target.value.replace(/[^\d]/g, ""))}
            placeholder="Enter 4-digit OTP"
            className="h-12 flex-1 rounded-2xl border border-slate-200 bg-slate-50 px-4 text-center text-xl font-bold tracking-[0.35em] text-slate-900 outline-none focus:border-violet-600"
          />
          <button type="submit" disabled={otpBusy} className="inline-flex h-12 items-center justify-center rounded-2xl bg-violet-700 px-6 text-sm font-semibold text-white hover:bg-violet-800 disabled:opacity-60">
            {otpBusy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
            Check OTP
          </button>
        </form>

        {otpResults.length > 0 && (
          <div className="mt-4 space-y-3">
            {otpResults.map((res) => (
              <div key={res.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-violet-200 bg-violet-50/70 p-4">
                <div>
                  <p className="text-base font-bold text-slate-900">{res.quantity} {res.item_unit} × {res.item_name}</p>
                  <p className="mt-0.5 text-sm text-slate-600">
                    Customer: <span className="font-semibold text-slate-900">{res.customer_name || "Customer"}</span>
                    {res.customer_phone ? ` · ${res.customer_phone}` : ""}
                  </p>
                  <p className="mt-1 text-xs font-semibold text-violet-700">
                    ₹5 BlipOut fee paid · Collect ₹{((Number(res.item_price_paise || 0) * Number(res.quantity || 1)) / 100).toLocaleString("en-IN")} at door
                  </p>
                </div>
                <button type="button" onClick={() => handleConfirmHandover(res.id)} disabled={otpBusy} className="inline-flex h-11 items-center gap-2 rounded-xl bg-emerald-600 px-5 text-sm font-semibold text-white hover:bg-emerald-700">
                  <CheckCircle2 className="h-4 w-4" />Confirm &amp; Handover
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* My Cart Stock + AI Photo Auto-Fill */}
      <section className="rounded-3xl border border-violet-100 bg-white p-5 shadow-card sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-violet-50 text-violet-700"><Package className="h-5 w-5" /></span>
            <div>
              <h2 className="text-lg font-semibold text-slate-900">My Cart Stock</h2>
              <p className="text-sm text-slate-600">Add items you are selling today (e.g. 10 kg Tomatoes).</p>
            </div>
          </div>
          <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border border-violet-200 bg-violet-50 px-4 text-sm font-semibold text-violet-800 hover:bg-violet-100">
            {scanningPhoto ? <Loader2 className="h-4 w-4 animate-spin" /> : <Camera className="h-4 w-4" />}
            <span>{scanningPhoto ? "AI Reading Photo…" : "AI Photo Auto-Fill"}</span>
            <Sparkles className="h-3.5 w-3.5" />
            <input type="file" accept="image/*" capture="environment" className="hidden" onChange={handlePhotoScan} />
          </label>
        </div>

        <form onSubmit={handleAddItem} className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <input
            type="text"
            value={newItem.name}
            onChange={(e) => setNewItem((p) => ({ ...p, name: e.target.value }))}
            placeholder="Item name (e.g. Tomatoes)"
            className="h-12 rounded-xl border border-slate-200 bg-slate-50 px-4 text-sm text-slate-900 outline-none focus:border-violet-600 sm:col-span-2"
          />
          <input
            type="number"
            min="1"
            step="0.5"
            value={newItem.priceRupees}
            onChange={(e) => setNewItem((p) => ({ ...p, priceRupees: e.target.value }))}
            placeholder="Price (₹)"
            className="h-12 rounded-xl border border-slate-200 bg-slate-50 px-4 text-sm text-slate-900 outline-none focus:border-violet-600"
          />
          <div className="flex gap-2">
            <input
              type="number"
              min="0"
              value={newItem.stockQty}
              onChange={(e) => setNewItem((p) => ({ ...p, stockQty: e.target.value }))}
              placeholder="Qty"
              className="h-12 w-24 rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm text-slate-900 outline-none focus:border-violet-600"
            />
            <select value={newItem.unit} onChange={(e) => setNewItem((p) => ({ ...p, unit: e.target.value }))} className="h-12 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm text-slate-900 outline-none focus:border-violet-600">
              {UNITS.map((u) => <option key={u} value={u}>{u}</option>)}
            </select>
          </div>
          <button type="submit" disabled={addingItem} className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-violet-700 px-5 text-sm font-semibold text-white hover:bg-violet-800 disabled:opacity-60 sm:col-span-2 lg:col-span-4">
            {addingItem ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
            Add Item to Cart
          </button>
        </form>

        <div className="mt-5 space-y-3">
          {loadingItems ? (
            <p className="text-sm text-slate-500">Loading your cart items…</p>
          ) : items.length === 0 ? (
            <p className="rounded-2xl bg-slate-50 p-5 text-center text-sm text-slate-500">No items added yet. Use AI Photo Auto-Fill or add an item above.</p>
          ) : (
            items.map((item) => (
              <div key={item.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4">
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-slate-900">{item.name}</p>
                  <p className="mt-0.5 text-sm text-slate-600">
                    ₹{Number(item.priceRupees || 0).toLocaleString("en-IN")} / {item.unit} ·{" "}
                    <span className={item.stockQty > 0 ? "font-semibold text-emerald-700" : "font-semibold text-rose-600"}>
                      {item.stockQty > 0 ? `${item.stockQty} ${item.unit} left` : "Out of stock"}
                    </span>
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button type="button" onClick={() => handleAdjustStock(item, -1)} className="grid h-10 w-10 place-items-center rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-violet-50" aria-label="Decrease stock"><Minus className="h-4 w-4" /></button>
                  <span className="min-w-8 text-center text-sm font-bold text-slate-900">{item.stockQty}</span>
                  <button type="button" onClick={() => handleAdjustStock(item, 1)} className="grid h-10 w-10 place-items-center rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-violet-50" aria-label="Increase stock"><Plus className="h-4 w-4" /></button>
                  <button type="button" onClick={() => handleDeleteItem(item.id)} className="ml-1 grid h-10 w-10 place-items-center rounded-xl border border-rose-200 bg-white text-rose-600 hover:bg-rose-50" aria-label="Delete item"><Trash2 className="h-4 w-4" /></button>
                </div>
              </div>
            ))
          )}
        </div>
      </section>

      {/* Live Location + Manual Area Fallback */}
      <section className="rounded-3xl border border-violet-100 bg-white p-5 shadow-card sm:p-7" aria-labelledby="thela-location-title">
        <div className="flex items-start gap-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-violet-50 text-violet-700"><MapPin className="h-5 w-5" aria-hidden="true" /></span>
          <div><h2 id="thela-location-title" className="text-lg font-semibold text-slate-900">Live location</h2><p className="mt-1 text-sm leading-6 text-slate-600">Use GPS or enter your area/street below so nearby customers can find your cart.</p></div>
        </div>
        {sessionError ? <div className="mt-5"><ErrorState testid="thela-session-error" message={sessionError} onRetry={retrySession} /></div> : <ThelaPin store={{}} />}
        <form onSubmit={handleSaveArea} className="mt-5 grid gap-3 border-t border-slate-100 pt-5 sm:grid-cols-2">
          <input type="text" value={area} onChange={(e) => setArea(e.target.value)} placeholder="Area / Locality (e.g. Main Market)" className="h-11 rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm outline-none focus:border-violet-600" />
          <div className="flex gap-2">
            <input type="text" value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Street / Landmark" className="h-11 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm outline-none focus:border-violet-600" />
            <button type="submit" disabled={savingArea} className="h-11 rounded-xl border border-violet-200 bg-violet-50 px-4 text-sm font-semibold text-violet-800 hover:bg-violet-100 disabled:opacity-60">
              {savingArea ? "Saving…" : "Save Area"}
            </button>
          </div>
        </form>
      </section>

      {/* Reservations Queue */}
      <section className="rounded-3xl border border-violet-100 bg-white p-5 shadow-card sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-semibold text-slate-900">Customer Reservations ({activeReservations.length} active)</h2>
          <span className="text-xs font-semibold text-violet-700">₹5 BlipOut reservation fee</span>
        </div>
        <div className="mt-4 space-y-3">
          {reservations.length === 0 ? (
            <p className="rounded-2xl bg-slate-50 p-5 text-center text-sm text-slate-500">No reservations yet. Once you add items and go live, nearby customers can reserve them.</p>
          ) : (
            reservations.map((res) => (
              <div key={res.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4">
                <div>
                  <p className="font-semibold text-slate-900">{res.quantity} {res.item_unit} × {res.item_name}</p>
                  <p className="mt-0.5 text-sm text-slate-600">{res.customer_name || "Customer"} · Collect ₹{((Number(res.item_price_paise || 0) * Number(res.quantity || 1)) / 100).toLocaleString("en-IN")} at door</p>
                </div>
                <span className={`rounded-full px-3 py-1 text-xs font-bold uppercase ${res.status === "fulfilled" ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"}`}>
                  {res.status}
                </span>
              </div>
            ))
          )}
        </div>
      </section>

      <AccountDeletionZone accountLabel="Thela account" />
    </div>
  );
}
