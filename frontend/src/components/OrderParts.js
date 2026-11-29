import { useState } from "react";
import { Star, ImageOff } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { Checkbox } from "@/components/ui/checkbox";
import { api, errorMessage } from "@/lib/api";
import { staticMap } from "@/lib/maps";
import { Btn } from "@/components/Primitives";

const DELIVERY = ["confirmed", "preparing", "ready_for_pickup", "out_for_delivery", "delivered"];
const PICKUP = ["confirmed", "preparing", "ready_for_pickup", "picked_up"];
const LABEL = { confirmed: "Confirmed", preparing: "Preparing", ready_for_pickup: "Ready for pickup", out_for_delivery: "Out for delivery", delivered: "Delivered", picked_up: "Picked up" };

export const Tracker = ({ order }) => {
  const steps = order.fulfillment === "pickup" ? PICKUP : DELIVERY;
  const idx = ["pending", "placed", "new"].includes(order.status) ? 0 : steps.indexOf(order.status);
  if (order.status === "cancelled") return <p data-testid="tracker-cancelled" className="rounded-xl bg-rose-50 p-3 text-sm font-medium text-rose-700">This order was cancelled.</p>;
  return (
    <ol data-testid="order-tracker" className="relative space-y-0">
      {steps.map((s, i) => {
        const done = i <= idx;
        const current = i === idx;
        return (
          <li key={s} data-testid={`tracker-step-${s}`} className="relative flex gap-3 pb-5 last:pb-0">
            {i < steps.length - 1 && <span className={`absolute left-[9px] top-5 h-full w-px ${i < idx ? "bg-slate-900" : "bg-slate-200"}`} />}
            <span className={`relative z-10 mt-0.5 grid h-[19px] w-[19px] shrink-0 place-items-center rounded-full border-2 ${done ? "border-slate-900 bg-slate-900" : "border-slate-200 bg-white"}`}>
              {done && <span className="h-1.5 w-1.5 rounded-full bg-white" />}
            </span>
            <span className={`text-sm ${current ? "font-semibold text-slate-900" : done ? "text-slate-700" : "text-slate-400"}`}>{LABEL[s]}</span>
          </li>
        );
      })}
    </ol>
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

const REASONS = ["Missing item", "Damaged item", "Wrong item", "Late delivery", "Quality issue", "Other"];

export const IssueSheet = ({ order, open, onOpenChange }) => {
  const [reason, setReason] = useState(REASONS[0]);
  const [text, setText] = useState("");
  const [refund, setRefund] = useState(true);
  const [busy, setBusy] = useState(false);
  const submit = async () => {
    setBusy(true);
    try {
      await api.createDispute({ order_id: order.id, reason, description: text, refund_requested: refund });
      toast.success("Issue reported. We'll get back to you shortly.");
      onOpenChange(false); setText("");
    } catch (e) { toast.error(errorMessage(e)); }
    setBusy(false);
  };
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent data-testid="issue-drawer" side="bottom" className="mx-auto max-w-lg rounded-t-2xl border-slate-200">
        <SheetHeader className="text-left">
          <SheetTitle className="text-lg font-semibold tracking-tight">Report an issue</SheetTitle>
          <SheetDescription>Order #{order.code}</SheetDescription>
        </SheetHeader>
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
          <Btn data-testid="issue-submit-btn" disabled={busy || !text.trim()} onClick={submit} className="w-full">{busy ? "Submitting…" : "Submit"}</Btn>
        </div>
      </SheetContent>
    </Sheet>
  );
};
