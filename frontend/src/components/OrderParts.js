import { useState } from "react";
import { Star, ImageOff, Check, Navigation, Sparkles, XCircle } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { Checkbox } from "@/components/ui/checkbox";
import { api, errorMessage } from "@/lib/api";
import { staticMap } from "@/lib/maps";
import { Btn } from "@/components/Primitives";

const STEP_OF = { pending: 0, placed: 0, new: 0, confirmed: 1, preparing: 2, ready_for_pickup: 2, out_for_delivery: 2, delivered: 3, picked_up: 3, completed: 3 };
const SUBTEXT = {
  confirmed: "The store has your order",
  preparing: "The store is packing your items",
  ready_for_pickup: "Ready at the counter",
  out_for_delivery: "The store is delivering it themselves",
};

export const Tracker = ({ order }) => {
  if (order.status === "cancelled") return (
    <div data-testid="tracker-cancelled" className="rounded-xl bg-rose-50 p-3 text-sm text-rose-700">
      <p className="font-semibold">Order cancelled{order.cancelledBy === "ai" ? " automatically by Blip AI" : order.cancelledBy === "store" ? " by the store" : ""}</p>
      {order.cancelReason && <p className="mt-0.5 text-xs">{order.cancelReason}</p>}
    </div>
  );
  const pickup = order.fulfillment === "pickup";
  const idx = STEP_OF[order.status] ?? 0;
  const steps = [
    ["placed", "Order Placed"],
    ["accepted", "Accepted by Store"],
    ["progress", pickup ? "Preparing / Ready for Pickup" : "Preparing / Out for Delivery"],
    ["completed", "Completed"],
  ];
  return (
    <ol data-testid="order-tracker" className="relative">
      {steps.map(([k, label], i) => {
        const done = i < idx || (i === idx && i === 3);
        const current = i === idx && i !== 3;
        const sub = current ? SUBTEXT[order.status] : null;
        return (
          <li key={k} data-testid={`tracker-step-${k}`} className="relative flex gap-3.5 pb-6 last:pb-0">
            {i < steps.length - 1 && <span className={`absolute left-[11px] top-6 h-[calc(100%-12px)] w-0.5 rounded-full transition-colors duration-500 ${i < idx ? "bg-slate-900" : "bg-slate-200"}`} />}
            <span className={`relative z-10 grid h-6 w-6 shrink-0 place-items-center rounded-full transition-colors duration-500 ${done || i < idx ? "bg-slate-900" : current ? "bg-white ring-2 ring-slate-900" : "bg-white ring-2 ring-slate-200"}`}>
              {done || i < idx ? <Check className="h-3.5 w-3.5 text-white" strokeWidth={3} /> : current ? <span className="live-ping absolute h-full w-full rounded-full bg-slate-900/20" /> : null}
              {current && <span className="relative h-2 w-2 rounded-full bg-slate-900" />}
            </span>
            <div className="-mt-0.5">
              <p className={`text-sm ${current ? "font-semibold text-slate-900" : i <= idx ? "font-medium text-slate-700" : "text-slate-400"}`}>{label}</p>
              {sub && <p className="mt-0.5 text-xs text-slate-500">{sub}</p>}
            </div>
          </li>
        );
      })}
    </ol>
  );
};

export const NavigateToStore = ({ order }) => {
  const dest = order.storeLat != null && order.storeLng != null ? `${order.storeLat},${order.storeLng}` : order.storeAddress ? encodeURIComponent(order.storeAddress) : null;
  if (order.fulfillment !== "pickup" || !dest) return null;
  return (
    <a data-testid="navigate-to-store-btn" href={`https://www.google.com/maps/dir/?api=1&destination=${dest}`} target="_blank" rel="noreferrer"
      className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-slate-900 text-sm font-semibold text-white hover:bg-slate-800 active:scale-[0.99] transition-[background-color,transform]">
      <Navigation className="h-4 w-4" />Navigate to Store
    </a>
  );
};

export const MapPreview = ({ order }) => {
  const src = staticMap(order.lat, order.lng);
  return (
    <div data-testid="order-map" className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-100">
      {src ? <img src={src} alt="Delivery location" className="aspect-[2/1] w-full object-cover" /> : (
        <div className="grid aspect-[2/1] place-items-center text-xs text-slate-400">Map preview unavailable</div>
      )}
      {order.addressLabel && <p className="border-t border-slate-200 bg-white px-3 py-2 text-xs text-slate-600">{order.addressLabel}</p>}
    </div>
  );
};

export const ProofViewer = ({ url }) => {
  const [open, setOpen] = useState(false);
  if (!url) return (
    <div data-testid="proof-empty" className="flex items-center gap-2 rounded-xl border border-dashed border-slate-200 p-3 text-xs text-slate-400"><ImageOff className="h-4 w-4" />Delivery photo appears here after drop-off</div>
  );
  return (
    <>
      <button data-testid="proof-thumb" onClick={() => setOpen(true)} className="flex w-full items-center gap-3 rounded-xl border border-slate-200 bg-white p-2 text-left hover:border-slate-300">
        <img src={url} alt="Delivery proof" className="h-12 w-12 rounded-lg object-cover" />
        <span className="text-sm font-medium text-slate-900">View delivery photo</span>
      </button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent data-testid="proof-viewer" className="rounded-2xl p-2 sm:max-w-2xl">
          <DialogTitle className="sr-only">Delivery photo</DialogTitle>
          <img src={url} alt="Delivery proof" className="max-h-[75vh] w-full rounded-xl object-contain" />
        </DialogContent>
      </Dialog>
    </>
  );
};

export const RatingDialog = ({ order, open, onOpenChange, onDone }) => {
  const [stars, setStars] = useState(order.rating || 0);
  const [comment, setComment] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async () => {
    setBusy(true);
    try { await api.rateOrder(order.id, { rating: stars, comment }); toast.success("Thanks for rating"); onOpenChange(false); onDone?.(); }
    catch (e) { toast.error(errorMessage(e)); }
    setBusy(false);
  };
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent data-testid="rating-modal" className="rounded-2xl sm:max-w-sm">
        <DialogHeader>
          <DialogTitle className="text-lg font-semibold tracking-tight">Rate your order</DialogTitle>
          <DialogDescription>How was order #{order.code}?</DialogDescription>
        </DialogHeader>
        <div className="flex justify-center gap-2">
          {[1, 2, 3, 4, 5].map((n) => (
            <button key={n} data-testid={`rating-star-${n}`} onClick={() => setStars(n)} aria-label={`${n} stars`}>
              <Star className={`h-8 w-8 transition-colors ${n <= stars ? "fill-slate-900 text-slate-900" : "text-slate-300"}`} />
            </button>
          ))}
        </div>
        <textarea data-testid="rating-comment" value={comment} onChange={(e) => setComment(e.target.value)} rows={3} placeholder="Anything we should know? (optional)"
          className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm outline-none focus:border-slate-400 focus:bg-white" />
        <Btn data-testid="rating-submit-btn" disabled={!stars || busy} onClick={submit} className="w-full">{busy ? "Submitting…" : "Submit rating"}</Btn>
      </DialogContent>
    </Dialog>
  );
};

const REASONS = ["Missing item", "Damaged item", "Wrong item", "Store didn't hand over", "Quality issue", "Other"];

const REFUND_TONE = { approved: "bg-emerald-50 text-emerald-800", processed: "bg-emerald-50 text-emerald-800", completed: "bg-emerald-50 text-emerald-800", rejected: "bg-rose-50 text-rose-700", escalated: "bg-amber-50 text-amber-800" };

export const AiOrderStatus = ({ order, onChanged }) => {
  const [busy, setBusy] = useState(false);
  const cancellable = ["pending", "placed", "new", "confirmed"].includes(order.status);
  const cancel = async () => {
    if (!window.confirm("Cancel this order? Blip AI will refund you automatically.")) return;
    setBusy(true);
    try { const d = await api.cancelOrder(order.id, { reason: "Cancelled by customer", by: "customer" }); toast.success(d?.refund?.amount ? `Cancelled · ₹${d.refund.amount} refund started` : "Order cancelled"); onChanged?.(); }
    catch (e) { toast.error(errorMessage(e)); }
    setBusy(false);
  };
  return (
    <>
      {order.refund && (
        <div data-testid="refund-status" className={`flex items-start gap-2.5 rounded-xl p-3 text-sm ${REFUND_TONE[order.refund.status] || "bg-slate-50 text-slate-700"}`}>
          <Sparkles className="mt-0.5 h-4 w-4 shrink-0" />
          <div><p className="font-semibold capitalize">Refund {order.refund.status} · ₹{order.refund.amount}</p>{order.refund.note && <p className="mt-0.5 text-xs opacity-90">{order.refund.note}</p>}</div>
        </div>
      )}
      {cancellable && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 p-3">
          <p data-testid="autocancel-note" className="text-xs text-slate-600">{order.autoCancelAt ? `If the store doesn't accept by ${new Date(order.autoCancelAt).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" })}, Blip AI cancels and refunds you automatically.` : "Blip AI auto-cancels and refunds if the store doesn't accept in time."}</p>
          <Btn data-testid="cancel-order-btn" variant="secondary" disabled={busy} onClick={cancel} className="h-9"><XCircle className="h-4 w-4" />{busy ? "Cancelling…" : "Cancel order"}</Btn>
        </div>
      )}
    </>
  );
};

export const IssueSheet = ({ order, open, onOpenChange, onDone }) => {
  const [result, setResult] = useState(null);
  const [reason, setReason] = useState(REASONS[0]);
  const [text, setText] = useState("");
  const [refund, setRefund] = useState(true);
  const [busy, setBusy] = useState(false);
  const submit = async () => {
    setBusy(true);
    try {
      const d = await api.aiRefund({ order_id: order.id, reason, description: text, refund_requested: refund });
      setResult({ decision: (d?.decision ?? d?.status ?? "escalated").toLowerCase(), amount: d?.amount ?? d?.refund?.amount ?? null, message: d?.message ?? d?.reply ?? null });
      setText(""); onDone?.();
    } catch (e) { toast.error(errorMessage(e)); }
    setBusy(false);
  };
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent data-testid="issue-drawer" side="bottom" className="mx-auto max-w-lg rounded-t-2xl border-slate-200">
        <SheetHeader className="text-left">
          <SheetTitle className="text-lg font-semibold tracking-tight">Report an issue · AI refunds</SheetTitle>
          <SheetDescription>Order #{order.code}</SheetDescription>
        </SheetHeader>
        {result ? (
          <div data-testid="ai-refund-result" className="mt-4 space-y-4">
            <div className={`rounded-xl p-4 ${REFUND_TONE[result.decision] || "bg-slate-50 text-slate-700"}`}>
              <p className="flex items-center gap-2 font-semibold capitalize"><Sparkles className="h-4 w-4" />Blip AI: {result.decision === "approved" ? `Refund approved${result.amount ? ` · ₹${result.amount}` : ""}` : result.decision === "rejected" ? "Refund not approved" : "Sent to our team for review"}</p>
              {result.message && <p className="mt-1 text-sm">{result.message}</p>}
            </div>
            <Btn data-testid="ai-refund-done" onClick={() => { setResult(null); onOpenChange(false); }} className="w-full">Done</Btn>
          </div>
        ) : (
        <div className="mt-4 space-y-4">
          <div className="flex flex-wrap gap-2">
            {REASONS.map((r) => (
              <button key={r} data-testid={`issue-reason-${r.toLowerCase().replace(/\s+/g, "-")}`} onClick={() => setReason(r)}
                className={`h-8 rounded-full px-3 text-xs font-medium transition-colors ${reason === r ? "bg-slate-900 text-white" : "border border-slate-200 text-slate-600 hover:border-slate-300"}`}>{r}</button>
            ))}
          </div>
          <textarea data-testid="issue-description" value={text} onChange={(e) => setText(e.target.value)} rows={4} placeholder="Tell us what happened"
            className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm outline-none focus:border-slate-400 focus:bg-white" />
          <label className="flex items-center gap-2 text-sm text-slate-700">
            <Checkbox data-testid="issue-refund-checkbox" checked={refund} onCheckedChange={(v) => setRefund(!!v)} /> Request a refund
          </label>
          <Btn data-testid="issue-submit-btn" disabled={busy || !text.trim()} onClick={submit} className="w-full">{busy ? "Blip AI is checking…" : "Submit to Blip AI"}</Btn>
          <p className="text-center text-[11px] text-slate-400">Blip AI decides most refunds instantly using your order details.</p>
        </div>
        )}
      </SheetContent>
    </Sheet>
  );
};
