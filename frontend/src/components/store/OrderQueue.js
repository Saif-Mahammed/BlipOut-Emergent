import { useState } from "react";
import { toast } from "sonner";
import { Phone, Clock3, Camera } from "lucide-react";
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
      if (NEW.includes(o.status)) {
        await api.updateOrderStatus(o.id, "confirmed");
        try {
          await api.updateOrderStatus(o.id, "preparing");
          toast.success(`Order #${o.code} accepted — preparation started`);
        } catch (error) {
          onChanged("preparing");
          toast.error(`Order #${o.code} was accepted, but could not move to Preparing. ${errorMessage(error)}`);
          return;
        }
        onChanged("preparing");
      } else {
        await api.updateOrderStatus(o.id, next[0]);
        toast.success(`Order #${o.code} updated`);
        onChanged();
      }
    } catch (e) { toast.error(errorMessage(e)); }
    finally { setBusy(false); }
  };

  const [proofBusy, setProofBusy] = useState(false);
  const [proofDone, setProofDone] = useState(false);
  const uploadProof = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (file.size > 8 * 1024 * 1024) return toast.error("Photo must be under 8 MB");
    setProofBusy(true);
    try { await api.uploadProof(o.id, file); setProofDone(true); toast.success("Proof photo saved to the order"); }
    catch (err) { toast.error(errorMessage(err)); }
    setProofBusy(false);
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
    <li data-testid={`queue-order-${o.id}`} className={`space-y-3 p-4 sm:p-5 ${NEW.includes(o.status) ? "bg-violet-50/50" : "bg-white"}`}>
      <div className="flex flex-wrap items-center gap-2">
        <div className="min-w-0 flex-1"><p className="text-sm font-semibold text-slate-900">Order #{o.code}</p><p className="mt-0.5 flex items-center gap-1 text-xs text-slate-500"><Clock3 className="h-3 w-3" />{when(o.createdAt)}</p></div>
        <KindBadge kind={kind} />
        <StatusBadge status={o.status} />
      </div>
      {NEW.includes(o.status) && o.autoCancelAt && <p data-testid={`autocancel-${o.id}`} className="rounded-lg bg-amber-50 px-3 py-1.5 text-xs font-medium text-amber-800">Accept by {new Date(o.autoCancelAt).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" })} — Blip AI auto-cancels &amp; refunds after that</p>}
      {o.status === "cancelled" && o.cancelReason && <p className="text-xs text-rose-700">Cancelled: {o.cancelReason}</p>}
      <div className="flex items-start justify-between gap-3 rounded-xl border border-slate-100 bg-white/80 p-3 text-sm">
        <div className="min-w-0 flex-1 space-y-1">{o.items.length ? o.items.map((i, index) => <p key={`${i.name}-${index}`} className="text-slate-700"><span className="font-medium">{i.qty} ×</span> {i.name}</p>) : <p className="text-slate-500">Order items</p>}</div>
        <div className="shrink-0 text-right"><p className="text-[11px] text-slate-500">Order total</p><p className="mt-0.5 font-semibold tabular-nums text-slate-900">{inr(o.total)}</p></div>
      </div>
      {(o.customerName || o.customerPhone || o.addressLabel) && (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-xs text-slate-600">
          {o.customerName && <span className="font-medium text-slate-800">{o.customerName}</span>}
          {o.customerPhone && <a href={`tel:${o.customerPhone}`} className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 hover:border-violet-300 hover:text-violet-700"><Phone className="h-3.5 w-3.5" />Call customer</a>}
          {kind === "delivery" && o.addressLabel && <span className="w-full break-words text-slate-500">Customer location: {o.addressLabel}</span>}
        </div>
      )}
      {next && (
        <div className="grid grid-cols-1 gap-2 sm:flex sm:flex-wrap">
          {NEW.includes(o.status) && (
            <Btn data-testid={`decline-${o.id}`} variant="secondary" disabled={busy} className="h-10" onClick={async () => {
              setBusy(true);
              try { const d = await api.cancelOrder(o.id, { reason: "Declined by store", by: "store" }); toast.success(d?.refund ? "Declined — customer auto-refunded" : "Order declined"); onChanged(); }
              catch (e) { toast.error(errorMessage(e)); }
              setBusy(false);
            }}>Decline</Btn>
          )}
          <Btn data-testid={`advance-${o.id}`} disabled={busy} onClick={advance} className="h-11 sm:min-w-48">{busy ? "Updating…" : next[1]}</Btn>
        </div>
      )}
      {((kind === "delivery" && o.status === "store_handoff") || (kind === "pickup" && o.status === "ready_for_pickup")) && o.protectionState !== "SETTLED" && <div className="grid gap-2 sm:grid-cols-[1fr_auto]">
        <input aria-label="Buyer handoff code" value={deliveryOtp} onChange={(e) => setDeliveryOtp(e.target.value.replace(/\D/g, "").slice(0, 4))} inputMode="numeric" autoComplete="one-time-code" placeholder="Buyer’s 4-digit code" className="h-11 min-w-0 rounded-xl border border-slate-200 bg-white px-3 text-sm text-center tracking-[0.3em]" />
        <Btn data-testid={`verify-delivery-otp-${o.id}`} disabled={busy || deliveryOtp.length !== 4} onClick={verifyOtp} className="h-11">Confirm handoff</Btn>
        {kind === "delivery" && (
          <label className={`inline-flex h-11 cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed px-4 text-sm font-medium sm:col-span-2 ${proofDone ? "border-emerald-300 bg-emerald-50 text-emerald-800" : "border-slate-300 text-slate-700 hover:border-slate-900"}`}>
            <Camera className="h-4 w-4" />{proofBusy ? "Uploading…" : proofDone ? "Proof photo added — add another" : "Add proof-of-delivery photo"}
            <input data-testid={`proof-input-${o.id}`} type="file" accept="image/*" capture="environment" className="hidden" disabled={proofBusy} onChange={uploadProof} />
          </label>
        )}
      </div>}
    </li>
  );
};

export default function OrderQueue({ orders }) {
  const [tab, setTab] = useState("new");
  const list = [...(orders.data || [])].sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
  const count = (k) => list.filter((o) => BUCKETS[k](o.status)).length;
  const shown = list.filter((o) => BUCKETS[tab](o.status));
  const onOrderChanged = (nextTab) => {
    if (nextTab) setTab(nextTab);
    orders.reload();
  };
  return (
    <div className="space-y-4">
      <SubTabs prefix="queue-tab" value={tab} onChange={setTab}
        tabs={[["new", "New", count("new")], ["preparing", "Preparing", count("preparing")], ["moving", "Ready / Handoff", count("moving")], ["done", "Delivered / Cancelled", count("done")]]} />
      <div className="rounded-2xl border border-slate-200 bg-white shadow-card">
        {orders.loading ? <ListSkeleton /> : orders.error ? <div className="p-4"><ErrorState testid="queue-error" message={orders.error} onRetry={orders.reload} /></div>
          : !shown.length ? <div className="p-4"><EmptyState testid="queue-empty" title="Nothing here right now" text="New orders appear automatically." /></div>
          : <ul className="divide-y divide-slate-100">{shown.map((o) => <OrderCard key={o.id} o={o} onChanged={onOrderChanged} />)}</ul>}
      </div>
    </div>
  );
}
