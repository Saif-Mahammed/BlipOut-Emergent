import { useState } from "react";
import { toast } from "sonner";
import { Navigation, Camera, Phone } from "lucide-react";
import { api, errorMessage } from "@/lib/api";
import { inr } from "@/lib/normalize";
import { StatusBadge, EmptyState, ErrorState, Btn } from "@/components/Primitives";
import { KindBadge, SubTabs, ListSkeleton, when } from "@/components/Dash";

const NEW = ["pending", "placed", "new", "confirmed"];
const BUCKETS = {
  new: (s) => NEW.includes(s),
  preparing: (s) => s === "preparing",
  moving: (s) => s === "out_for_delivery" || s === "ready_for_pickup",
  done: (s) => ["delivered", "picked_up", "completed", "cancelled"].includes(s),
};
const NEXT = {
  delivery: { new: ["preparing", "Accept Order"], preparing: ["out_for_delivery", "Sent Out (my delivery)"], out_for_delivery: ["completed", "Mark Completed"] },
  pickup: { new: ["preparing", "Accept Order"], preparing: ["ready_for_pickup", "Mark Ready for Pickup"], ready_for_pickup: ["completed", "Mark Picked Up"] },
};

const OrderCard = ({ o, onChanged }) => {
  const [busy, setBusy] = useState(false);
  const [photo, setPhoto] = useState(null);
  const kind = o.fulfillment === "pickup" ? "pickup" : "delivery";
  const next = NEXT[kind][NEW.includes(o.status) ? "new" : o.status];
  const needsProof = false;

  const advance = async () => {
    setBusy(true);
    try {
      if (needsProof) await api.uploadProof(o.id, photo);
      await api.updateOrderStatus(o.id, next[0]);
      toast.success(`Order #${o.code} updated`);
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
      {o.status === "cancelled" && o.cancelReason && <p className="text-xs text-rose-700">Cancelled{o.cancelledBy === "ai" ? " by Blip AI" : ""}: {o.cancelReason}</p>}
      <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
        <span className="text-slate-600">{o.items.map((i) => `${i.qty}× ${i.name}`).join(", ") || "—"}</span>
        <span className="font-semibold tabular-nums text-slate-900">{inr(o.total)}</span>
      </div>
      {(o.customerName || o.customerPhone || o.addressLabel) && (
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
          {o.customerName && <span>{o.customerName}</span>}
          {o.customerPhone && <a href={`tel:${o.customerPhone}`} className="inline-flex items-center gap-1 hover:text-slate-900"><Phone className="h-3 w-3" />{o.customerPhone}</a>}
          {kind === "delivery" && o.addressLabel && <span className="truncate">{o.addressLabel}</span>}
        </p>
      )}
      {next && (
        <div className="flex flex-wrap items-center gap-2">
          {kind === "delivery" && o.status === "out_for_delivery" && o.lat != null && (
            <a data-testid={`maps-link-${o.id}`} target="_blank" rel="noreferrer" href={`https://www.google.com/maps/dir/?api=1&destination=${o.lat},${o.lng}`}
              className="inline-flex h-10 items-center gap-2 rounded-xl border border-slate-200 bg-slate-100 px-4 text-sm font-semibold text-slate-900 hover:bg-slate-200">
              <Navigation className="h-4 w-4" />Open Customer Location in Google Maps
            </a>
          )}
          {needsProof && (
            <label className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-xl border border-dashed border-slate-300 px-4 text-sm font-medium text-slate-700 hover:border-slate-900">
              <Camera className="h-4 w-4" /><span className="max-w-[160px] truncate">{photo ? photo.name : "Add proof photo"}</span>
              <input data-testid={`proof-input-${o.id}`} type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => setPhoto(e.target.files?.[0] || null)} />
            </label>
          )}
          {NEW.includes(o.status) && (
            <Btn data-testid={`decline-${o.id}`} variant="secondary" disabled={busy} className="h-10" onClick={async () => {
              setBusy(true);
              try { const d = await api.cancelOrder(o.id, { reason: "Declined by store", by: "store" }); toast.success(d?.refund ? "Declined — customer auto-refunded" : "Order declined"); onChanged(); }
              catch (e) { toast.error(errorMessage(e)); }
              setBusy(false);
            }}>Decline</Btn>
          )}
          <Btn data-testid={`advance-${o.id}`} disabled={busy || (needsProof && !photo)} onClick={advance} className="h-10">{busy ? "Updating…" : next[1]}</Btn>
        </div>
      )}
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
        tabs={[["new", "New", count("new")], ["preparing", "Preparing", count("preparing")], ["moving", "Out for Delivery / Ready", count("moving")], ["done", "Completed", count("done")]]} />
      <div className="rounded-2xl border border-slate-200 bg-white shadow-card">
        {orders.loading ? <ListSkeleton /> : orders.error ? <div className="p-4"><ErrorState testid="queue-error" message={orders.error} onRetry={orders.reload} /></div>
          : !shown.length ? <div className="p-4"><EmptyState testid="queue-empty" title="Nothing here right now" text="New orders appear automatically." /></div>
          : <ul className="divide-y divide-slate-100">{shown.map((o) => <OrderCard key={o.id} o={o} onChanged={orders.reload} />)}</ul>}
      </div>
    </div>
  );
}
