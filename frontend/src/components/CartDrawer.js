import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { Store, Bike, Lock } from "lucide-react";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { useShop } from "@/context/ShopContext";
import { useAuth } from "@/context/AuthContext";
import { api, errorMessage } from "@/lib/api";
import { openRazorpay } from "@/lib/razorpay";
import { inr } from "@/lib/normalize";
import { Btn, Img, Stepper, EmptyState } from "@/components/Primitives";
import { FulfillmentBadge } from "@/components/Cards";

const Group = ({ g, setQty, mode, setMode }) => (
  <div data-testid={`cart-group-${g.storeId}`} className="rounded-2xl border border-slate-200 bg-white shadow-card">
    <div className="flex items-center justify-between gap-2 border-b border-slate-100 px-4 py-3">
      <span className="flex min-w-0 items-center gap-2 text-sm font-semibold text-slate-900"><Store className="h-4 w-4 shrink-0 text-slate-400" /><span className="truncate">{g.storeName}</span></span>
      <FulfillmentBadge deliveryEnabled={g.deliveryEnabled} testid={`cart-group-badge-${g.storeId}`} />
    </div>
    <div className="px-4 pt-3">
      {g.deliveryEnabled ? (
        <div className="grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1">
          {[["delivery", "Home Delivery", Bike], ["pickup", "Store Pickup", Store]].map(([k, l, Icon]) => (
            <button key={k} data-testid={`fulfillment-${g.storeId}-${k}`} onClick={() => setMode(k)}
              className={`flex h-9 items-center justify-center gap-1.5 rounded-lg text-xs font-medium transition-colors sm:text-sm ${mode === k ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-900"}`}>
              <Icon className="h-4 w-4" />{l}
            </button>
          ))}
        </div>
      ) : (
        <div data-testid={`fulfillment-${g.storeId}-locked`} className="flex h-11 items-center gap-2 rounded-xl bg-slate-100 px-3 text-sm font-medium text-slate-700">
          <Lock className="h-3.5 w-3.5 text-slate-400" /> Store Pickup
        </div>
      )}
    </div>
    <ul className="divide-y divide-slate-100">
      {g.lines.map(({ product: p, qty }) => (
        <li key={p.id} data-testid={`cart-line-${p.id}`} className="flex items-center gap-3 px-4 py-3">
          <Img src={p.image} name={p.name} className="h-12 w-12 shrink-0 rounded-xl" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-slate-900">{p.name}</p>
            <p className="text-xs tabular-nums text-slate-500">{qty} × {inr(p.price)}</p>
          </div>
          <Stepper qty={qty} onChange={(q) => setQty(p, q)} testid={`cart-${p.id}`} />
        </li>
      ))}
    </ul>
    <div className="space-y-1 border-t border-slate-100 px-4 py-3 text-sm">
      <div className="flex justify-between text-slate-500"><span>{mode === "delivery" ? "Delivery fee" : "Pickup fee"}</span><span className="tabular-nums">₹0</span></div>
      <div className="flex justify-between font-semibold text-slate-900"><span>Subtotal</span><span data-testid={`cart-group-subtotal-${g.storeId}`} className="tabular-nums">{inr(g.subtotal)}</span></div>
    </div>
  </div>
);

export default function CartDrawer() {
  const { cartOpen, setCartOpen, groups, total, setQty, clearCart, location, wallet, setTopupOpen, refreshWallet } = useShop();
  const { isAuthed, user } = useAuth();
  const [modes, setModes] = useState({});
  const [busy, setBusy] = useState(null);
  const nav = useNavigate();
  const modeOf = (g) => (g.deliveryEnabled ? modes[g.storeId] || "delivery" : "pickup");
  const anyDelivery = groups.some((g) => modeOf(g) === "delivery");

  const payload = () => {
    const kinds = [...new Set(groups.map(modeOf))];
    return {
      groups: groups.map((g) => ({
        store_id: g.storeId,
        fulfillment_type: modeOf(g),
        delivery_fee: 0,
        items: g.lines.map((l) => ({ product_id: l.product.id, quantity: l.qty })),
      })),
      items: groups.flatMap((g) => g.lines.map((l) => ({ product_id: l.product.id, store_id: l.product.storeId, quantity: l.qty, fulfillment_type: modeOf(g) }))),
      fulfillment_type: kinds.length === 1 ? kinds[0] : "mixed",
      address: anyDelivery && location ? { label: location.label, lat: location.lat, lng: location.lng } : null,
      amount: total,
    };
  };

  const guard = () => {
    if (!isAuthed) { setCartOpen(false); nav("/login"); return false; }
    if (anyDelivery && !location) { toast.error("Set a delivery location first"); return false; }
    return true;
  };

  const done = () => { clearCart(); setCartOpen(false); refreshWallet(); nav("/orders"); toast.success("Order placed"); };
  const fail = (e) => { if (e.message !== "Payment cancelled") toast.error(e.response ? errorMessage(e) : e.message); };

  const payRazorpay = async () => {
    if (!guard()) return;
    setBusy("razorpay");
    const body = payload();
    try {
      await api.saveCart({ items: body.items }).catch(() => null);
      const order = await api.createRazorpayOrder(body);
      const pay = await openRazorpay(order, { user, description: "BlipOut order" });
      const verified = await api.verifyRazorpay({ ...pay, ...body });
      if (!(verified?.order || verified?.order_id)) await api.createOrder({ ...body, payment_method: "razorpay", ...pay });
      done();
    } catch (e) { fail(e); }
    setBusy(null);
  };

  const payWallet = async () => {
    if (!guard()) return;
    if (wallet !== null && wallet < total) { toast("Not enough wallet balance — top up to continue"); setTopupOpen(true); return; }
    setBusy("wallet");
    try { await api.createOrder({ ...payload(), payment_method: "wallet" }); done(); } catch (e) { fail(e); }
    setBusy(null);
  };

  return (
    <Sheet open={cartOpen} onOpenChange={setCartOpen}>
      <SheetContent data-testid="cart-drawer" className="flex w-full flex-col gap-0 border-slate-200 bg-slate-50 p-0 sm:max-w-md">
        <SheetHeader className="border-b border-slate-200 bg-white px-5 py-4 text-left">
          <SheetTitle className="text-lg font-semibold tracking-tight text-slate-900">Cart</SheetTitle>
          <SheetDescription className="text-slate-500">{groups.length ? `${groups.length} ${groups.length === 1 ? "store" : "stores"}` : "No items yet"}</SheetDescription>
        </SheetHeader>
        {!groups.length ? (
          <div className="flex flex-1 flex-col justify-center p-5"><EmptyState testid="cart-empty" title="Your cart is empty" text="Add products from stores near you." /></div>
        ) : (
          <>
            <div className="flex-1 space-y-3 overflow-y-auto p-4">
              {groups.map((g) => <Group key={g.storeId} g={g} setQty={setQty} mode={modeOf(g)} setMode={(m) => setModes((s) => ({ ...s, [g.storeId]: m }))} />)}
            </div>
            <div className="space-y-2.5 border-t border-slate-200 bg-white p-4">
              <div className="flex items-center justify-between text-sm">
                <span className="text-slate-500">Total</span>
                <span data-testid="cart-total" className="text-lg font-semibold tabular-nums text-slate-900">{inr(total)}</span>
              </div>
              <Btn data-testid="pay-razorpay-btn" disabled={!!busy} onClick={payRazorpay} className="w-full">{busy === "razorpay" ? "Opening Razorpay…" : `Pay ${inr(total)} with Razorpay`}</Btn>
              <Btn data-testid="pay-wallet-btn" variant="secondary" disabled={!!busy} onClick={payWallet} className="w-full">
                {busy === "wallet" ? "Placing order…" : <>Pay with Wallet{isAuthed && wallet !== null && <span className="font-normal text-slate-500">· {inr(wallet)}</span>}</>}
              </Btn>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
