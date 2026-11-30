import { useState } from "react";
import { toast } from "sonner";
import { Phone } from "lucide-react";
import { api, errorMessage } from "@/lib/api";
import { inr } from "@/lib/normalize";
import { StatusBadge, EmptyState, ErrorState, Btn } from "@/components/Primitives";
import { KindBadge, SubTabs, ListSkeleton, when } from "@/components/Dash";

const NEW = ["pending", "placed", "new"];
const BUCKETS = {
  new: (s) => NEW.includes(s),
  preparing: (s) => ["confirmed", "preparing"].includes(s),
  moving: (s) => ["ready_for_pickup", "store_handoff"].includes(s),
  done: (s) => ["delivered", "cancelled"].includes(s),
};
const NEXT = {
  delivery: { new: ["confirmed", "Accept Order"], confirmed: ["preparing", "Start preparing"], preparing: ["ready_for_pickup", "Ready for handoff"], ready_for_pickup: ["store_handoff", "Start store delivery"] },
  pickup: { new: ["confirmed", "Accept Order"], confirmed: ["preparing", "Start preparing"], preparing: ["ready_for_pickup", "Mark Ready for Pickup"] },
};

const OrderCard = ({ o, onChanged }) => {
  const [busy, setBusy] = useState(false);
  const kind = o.fulfillment === "pickup" ? "pickup" : "delivery";
  const next = NEXT[kind][NEW.includes(o.status) ? "new" : o.status];
  const [deliveryOtp, setDeliveryOtp] = useState("");

  const advance = async () => {
    setBusy(true);
    try {
      await api.updateOrderStatus(o.id, next[0]);
      toast.success(`Order #${o.code} updated`);
      onChanged();
    } catch (e) { toast.error(errorMessage(e)); }
    setBusy(false);
  };

  const verifyOtp = async () => {
    setBusy(true);
    try {
      await api.verifyDeliveryOtp(o.id, deliveryOtp);
      toast.success("Buyer confirmed the handoff");
      setDeliveryOtp("");
      onChanged();
    } catch (e) { toast.error(errorMessage(e)); }
    setBusy(false);
  };

  return (
    <li data-testid={`queue-order-${o.id}`} className="space-y-3 p-4 sm:p-5">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm font-semibold text-slate-900">#{o.code}</span>
        <KindBadge kind={kind} />
        <StatusBadge status={o.status} />
        <span className="ml-auto text-xs text-slate-400">{when(o.createdAt)}</span>
      </div>
      {NEW.includes(o.status) && o.autoCancelAt && <p data-testid={`autocancel-${o.id}`} className="rounded-lg bg-amber-50 px-3 py-1.5 text-xs font-medium text-amber-800">Accept by {new Date(o.autoCancelAt).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" })} — Blip AI auto-cancels &amp; refunds after that</p>}
      {o.status === "cancelled" && o.cancelReason && <p className="text-xs text-rose-700">Cancelled: {o.cancelReason}</p>}
      <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
        <span className="text-slate-600">{o.items.map((i) => `${i.qty}× ${i.name}`).join(", ") || "—"}</span>
        <span className="font-semibold tabular-nums text-slate-900">{inr(o.total)}</span>
      </div>
      {(o.customerName || o.customerPhone || o.addressLabel) && (
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
          {o.customerName && <span>{o.customerName}</span>}
          {o.customerPhone && <a href={`tel:${o.customerPhone}`} className="inline-flex items-center gap-1 hover:text-slate-900"><Phone className="h-3 w-3" />{o.customerPhone}</a>}
          {kind === "delivery" && o.addressLabel && <span className="truncate">Customer location: {o.addressLabel}</span>}
        </p>
      )}
      {next && (
        <div className="flex flex-wrap items-center gap-2">
          {NEW.includes(o.status) && (
            <Btn data-testid={`decline-${o.id}`} variant="secondary" disabled={busy} className="h-10" onClick={async () => {
              setBusy(true);
              try { const d = await api.cancelOrder(o.id, { reason: "Declined by store", by: "store" }); toast.success(d?.refund ? "Declined — customer auto-refunded" : "Order declined"); onChanged(); }
              catch (e) { toast.error(errorMessage(e)); }
              setBusy(false);
            }}>Decline</Btn>
          )}
          <Btn data-testid={`advance-${o.id}`} disabled={busy} onClick={advance} className="h-10">{busy ? "Updating…" : next[1]}</Btn>
        </div>
      )}
      {((kind === "delivery" && o.status === "store_handoff") || (kind === "pickup" && o.status === "ready_for_pickup")) && o.protectionState !== "SETTLED" && <div className="flex gap-2">
        <input aria-label="Buyer handoff code" value={deliveryOtp} onChange={(e) => setDeliveryOtp(e.target.value.replace(/\D/g, "").slice(0, 4))} inputMode="numeric" autoComplete="one-time-code" placeholder="Buyer’s 4-digit code" className="h-10 min-w-0 flex-1 rounded-xl border border-slate-200 bg-white px-3 text-sm" />
        <Btn data-testid={`verify-delivery-otp-${o.id}`} disabled={busy || deliveryOtp.length !== 4} onClick={verifyOtp} className="h-10">Confirm handoff</Btn>
      </div>}
    </li>
  );
};

export default function OrderQueue({ orders }) {
  const [tab, setTab] = useState("new");
  const list = orders.data || [];
  const count = (k) => list.filter((o) => BUCKETS[k](o.status)).length;
  const shown = list.filter((o) => BUCKETS[tab](o.status));
  return (
    <div className="space-y-4">
      <SubTabs prefix="queue-tab" value={tab} onChange={setTab}
        tabs={[["new", "New", count("new")], ["preparing", "Preparing", count("preparing")], ["moving", "Ready / Handoff", count("moving")], ["done", "Delivered / Cancelled", count("done")]]} />
      <div className="rounded-2xl border border-slate-200 bg-white shadow-card">
        {orders.loading ? <ListSkeleton /> : orders.error ? <div className="p-4"><ErrorState testid="queue-error" message={orders.error} onRetry={orders.reload} /></div>
          : !shown.length ? <div className="p-4"><EmptyState testid="queue-empty" title="Nothing here right now" text="New orders appear automatically." /></div>
          : <ul className="divide-y divide-slate-100">{shown.map((o) => <OrderCard key={o.id} o={o} onChanged={orders.reload} />)}</ul>}
      </div>
    </div>
  );
}
