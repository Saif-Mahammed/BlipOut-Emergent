import { useState } from "react";
import { toast } from "sonner";
import { ChevronRight } from "lucide-react";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { api, asList, errorMessage } from "@/lib/api";
import { toDispute, toOrder, inr } from "@/lib/normalize";
import useLoad from "@/lib/useLoad";
import { Badge, Btn, EmptyState, ErrorState } from "@/components/Primitives";
import { Panel, ListSkeleton, when } from "@/components/Dash";
import { OrderBody } from "@/components/admin/OrderMonitor";
import { ProofViewer } from "@/components/OrderParts";
import { Skeleton } from "@/components/ui/skeleton";

const TONE = { open: "amber", pending: "amber", resolved: "emerald", refunded: "emerald", rejected: "rose" };

const Detail = ({ d, onResolved }) => {
  const order = useLoad(() => api.order(d.orderId).then((x) => toOrder(x.order || x)), [d.orderId], !!d.orderId);
  const [busy, setBusy] = useState(null);
  const amount = d.amount ?? order.data?.total ?? null;
  const resolve = async (resolution) => {
    setBusy(resolution);
    try {
      await api.resolveDispute(d.id, { resolution, amount });
      toast.success(resolution === "razorpay_refund" ? "Refund approved" : "Wallet credited");
      onResolved();
    } catch (e) { toast.error(errorMessage(e)); }
    setBusy(null);
  };
  const closed = !["open", "pending"].includes(d.status);
  return (
    <div className="space-y-5">
      <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
        <div className="flex flex-wrap items-center gap-2"><span className="text-sm font-semibold text-slate-900">{d.reason}</span>{d.refundRequested && <Badge tone="rose">Refund requested</Badge>}</div>
        <p data-testid="dispute-complaint" className="mt-2 whitespace-pre-wrap text-sm text-slate-700">{d.description || "No description provided."}</p>
        <p className="mt-2 text-xs text-slate-400">{when(d.createdAt)}{d.customer && ` · ${d.customer}`}</p>
      </div>
      {order.loading ? <Skeleton className="h-64 rounded-xl bg-slate-200/70" /> : order.error ? <ErrorState message={order.error} onRetry={order.reload} />
        : order.data ? <OrderBody o={{ ...order.data, proofUrl: order.data.proofUrl || d.proofUrl }} /> : <ProofViewer url={d.proofUrl} />}
      <div className="grid gap-2">
        <Btn data-testid="approve-refund-btn" disabled={closed || !!busy} onClick={() => resolve("razorpay_refund")}>{busy === "razorpay_refund" ? "Processing…" : `Approve Razorpay Refund${amount != null ? ` · ${inr(amount)}` : ""}`}</Btn>
        <Btn data-testid="credit-wallet-btn" variant="secondary" disabled={closed || !!busy} onClick={() => resolve("wallet_credit")}>{busy === "wallet_credit" ? "Processing…" : "Credit Customer Wallet"}</Btn>
      </div>
    </div>
  );
};

export default function DisputesQueue() {
  const disputes = useLoad(() => api.adminDisputes().then((d) => asList(d, "disputes").map(toDispute)), []);
  const [open, setOpen] = useState(null);
  return (
    <Panel testid="disputes-queue" title="Disputes & refunds" meta={disputes.data && `${disputes.data.filter((d) => ["open", "pending"].includes(d.status)).length} open`}>
      {disputes.loading ? <ListSkeleton h="h-14" /> : disputes.error ? <div className="p-4"><ErrorState testid="disputes-error" message={disputes.error} onRetry={disputes.reload} /></div>
        : !disputes.data?.length ? <div className="p-4"><EmptyState testid="disputes-empty" title="No disputes" text="Customer issues will appear here." /></div> : (
          <ul className="divide-y divide-slate-100">
            {disputes.data.map((d) => (
              <li key={d.id}>
                <button data-testid={`dispute-row-${d.id}`} onClick={() => setOpen(d)} className="flex w-full items-center gap-3 px-4 py-3.5 text-left hover:bg-slate-50 sm:px-5">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5"><span className="text-sm font-medium text-slate-900">{d.reason}</span><Badge tone={TONE[d.status] || "slate"}>{d.status}</Badge>{d.refundRequested && <Badge tone="rose">Refund</Badge>}</div>
                    <p className="mt-1 truncate text-xs text-slate-500">{[d.storeName, d.customer, when(d.createdAt)].filter(Boolean).join(" · ")}</p>
                  </div>
                  {d.amount != null && <span className="text-sm font-semibold tabular-nums text-slate-900">{inr(d.amount)}</span>}
                  <ChevronRight className="h-4 w-4 text-slate-400" />
                </button>
              </li>
            ))}
          </ul>
        )}
      <Sheet open={!!open} onOpenChange={(v) => !v && setOpen(null)}>
        <SheetContent data-testid="dispute-drawer" className="w-full overflow-y-auto border-slate-200 sm:max-w-md">
          <SheetHeader className="mb-5 text-left">
            <SheetTitle className="text-lg font-semibold tracking-tight">Dispute review</SheetTitle>
            <SheetDescription>Check the order, proof and complaint before resolving.</SheetDescription>
          </SheetHeader>
          {open && <Detail d={open} onResolved={() => { setOpen(null); disputes.reload(); }} />}
        </SheetContent>
      </Sheet>
    </Panel>
  );
}
