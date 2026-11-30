import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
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
          {[["delivery", "Store-arranged", Bike], ["pickup", "Store Pickup", Store]].map(([k, l, Icon]) => (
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
    {g.legalDisclosure && <div className="mx-4 mt-3 rounded-xl bg-slate-50 p-3 text-[11px] leading-5 text-slate-600">
      <p><span className="font-semibold text-slate-800">Seller:</span> {g.legalDisclosure.legalBusinessName}</p>
      <p><span className="font-semibold text-slate-800">Address:</span> {g.legalDisclosure.registeredAddress}</p>
      <p><span className="font-semibold text-slate-800">Care:</span> {g.legalDisclosure.customerCarePhone || g.legalDisclosure.customerCareEmail || "Contact the store through its listing"}</p>
      <p>{g.legalDisclosure.returnPolicy}</p>
      <p>{g.legalDisclosure.fulfillmentTerms}</p>
    </div>}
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
      {mode === "delivery" && !g.legalDisclosure?.fulfillmentTerms && <p className="text-xs leading-5 text-slate-500">Delivery arrangements are made directly by the store.</p>}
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
  const modeOf = (g) => (g.deliveryEnabled ? modes[g.storeId] || "pickup" : "pickup");
  const orderInput = (g, paymentMethod, payment = {}) => ({
    storeId: g.storeId,
    paymentMethod,
    fulfillmentType: modeOf(g),
    ...(modeOf(g) === "delivery" && location ? {
      deliveryAddress: {
        label: location.label || location.address || "Customer-selected location",
        ...(Number.isFinite(Number(location.lat)) && { lat: Number(location.lat) }),
        ...(Number.isFinite(Number(location.lng)) && { lng: Number(location.lng) }),
        locality: location.locality,
        city: location.city,
        state: location.state,
        pincode: location.pincode,
      },
    } : {}),
    items: g.lines.map(({ product, qty }) => ({ productId: product.id, quantity: qty })),
    ...payment,
  });

  const guard = () => {
    if (!isAuthed) { setCartOpen(false); nav("/login"); return false; }
    return true;
  };

  const removePurchasedGroup = (g) => g.lines.forEach(({ product }) => setQty(product, 0));
  const done = (count) => { if (groups.length === count) clearCart(); setCartOpen(false); refreshWallet(); nav("/orders"); toast.success(count > 1 ? `${count} store orders placed` : "Order placed"); };
  const fail = (e, placed = 0) => {
    if (placed > 0) {
      done(placed);
      toast.error(`${placed} store order${placed === 1 ? " was" : "s were"} placed; the remaining items stayed in your cart. ${e.response ? errorMessage(e) : e.message}`);
      return;
    }
    if (e.message !== "Payment cancelled") toast.error(e.response ? errorMessage(e) : e.message);
  };

  const payRazorpay = async () => {
    if (!guard()) return;
    setBusy("razorpay");
    let placed = 0;
    try {
      for (const group of groups) {
        const input = orderInput(group, "gateway");
        const quote = await api.previewOrder(input);
        const order = await api.createRazorpayOrder({ amount: quote.grandTotal, storeId: group.storeId, transferAmount: quote.storePayoutAmount });
        const payment = await openRazorpay(order, { user, description: `${group.storeName} order` });
        const verified = await api.verifyStorePayment({ ...payment, storeId: group.storeId });
        await api.createOrder({
          ...input,
          gatewayOrderId: verified.gatewayOrderId,
          gatewayPaymentId: payment.razorpay_payment_id,
          gatewaySignature: payment.razorpay_signature,
          gatewayTransferId: verified.transferId,
          gatewayTransferStatus: verified.transferStatus,
        });
        placed += 1;
        removePurchasedGroup(group);
      }
      done(placed);
    } catch (e) { fail(e, placed); }
    setBusy(null);
  };

  const payWallet = async () => {
    if (!guard()) return;
    setBusy("wallet");
    let placed = 0;
    try {
      const quotes = [];
      for (const group of groups) quotes.push({ group, quote: await api.previewOrder(orderInput(group, "wallet")) });
      const amountDue = quotes.reduce((sum, entry) => sum + Number(entry.quote.grandTotal), 0);
      if (wallet !== null && wallet < amountDue) {
        toast("Not enough wallet balance — top up to continue");
        setTopupOpen(true);
        setBusy(null);
        return;
      }
      for (const { group, quote } of quotes) {
        await api.createOrder({ ...orderInput(group, "wallet"), walletAmount: Number(quote.grandTotal) });
        placed += 1;
        removePurchasedGroup(group);
      }
      done(placed);
    } catch (e) { fail(e, placed); }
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
              <p className="text-center text-[11px] text-slate-500">By placing an order, you agree to the <Link to="/terms" className="underline">Terms</Link> and <Link to="/refunds" className="underline">Refund Policy</Link>.</p>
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
